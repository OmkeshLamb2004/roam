import Fuse from 'fuse.js'
import { distance } from '@turf/distance'
import { activity, type Activity, type Memory, type Options, type Place, type Trip } from './model'

export const km = (a: Pick<Place, 'lat' | 'lon'>, b: Pick<Place, 'lat' | 'lon'>) =>
  distance([a.lon, a.lat], [b.lon, b.lat], { units: 'kilometers' })
export const toMinutes = (time: string) => {
  const [h, m] = time.split(':').map(Number)
  return h * 60 + m
}
export const clock = (minutes: number) =>
  String(Math.floor(minutes / 60)).padStart(2, '0') + ':' + String(minutes % 60).padStart(2, '0')
export const slot = (p: Place) => p.duration ?? 60
export const speeds: Record<Options['transport'], number> = {
  Walking: 4,
  Bicycle: 12,
  'Motor vehicle': 25,
}
export const travel = (a: Place | undefined, b: Place, mode: Options['transport']) =>
  a ? Math.ceil((km(a, b) / speeds[mode]) * 60) : 0
export type Filters = {
  q: string
  category: string
  region: string
  tag: string
  saved: string
  visited: string
  sort: string
  radius: number
  maxDuration: number
  maxCost: string
  access: boolean
}
export const clearFilters: Filters = {
  q: '',
  category: '',
  region: '',
  tag: '',
  saved: '',
  visited: '',
  sort: 'recommended',
  radius: 0,
  maxDuration: 0,
  maxCost: '',
  access: false,
}
export const indexPlaces = (places: Place[]) =>
  new Fuse(places, {
    keys: [
      'name',
      'alternateNames',
      'locality',
      'region',
      'destinationId',
      'category',
      'indoorOutdoor',
      'tags',
      'description',
    ],
    threshold: 0.36,
    ignoreLocation: true,
  })
export function filterPlaces(
  places: Place[],
  f: Filters,
  memories: Map<string, Memory>,
  index: Fuse<Place>,
  origin?: Pick<Place, 'lat' | 'lon'>,
) {
  const base = f.q.trim() ? index.search(f.q.trim()).map((x) => x.item) : places
  const result = base.filter(
    (p) =>
      (!f.category || p.category === f.category) &&
      (!f.region || p.region === f.region) &&
      (!f.tag || p.tags.includes(f.tag)) &&
      (!f.saved || Boolean(memories.get(p.id)?.saved) === (f.saved === 'saved')) &&
      (!f.visited || (memories.get(p.id)?.status === 'Visited') === (f.visited === 'visited')) &&
      (!f.radius || !origin || km(origin, p) <= f.radius) &&
      (!f.maxDuration || (p.duration != null && p.duration <= f.maxDuration)) &&
      (f.maxCost === '' || (p.maxCost != null && p.maxCost <= Number(f.maxCost))) &&
      (!f.access || Boolean(p.accessibility || p.wheelchair)),
  )
  if (f.sort === 'name') result.sort((a, b) => a.name.localeCompare(b.name))
  if (f.sort === 'near' && origin) result.sort((a, b) => km(origin, a) - km(origin, b))
  if (f.sort === 'cost') result.sort((a, b) => (a.minCost ?? Infinity) - (b.minCost ?? Infinity))
  if (f.sort === 'duration')
    result.sort((a, b) => (a.duration ?? Infinity) - (b.duration ?? Infinity))
  return result
}
export function schedule(items: Activity[], lookup: Map<string, Place>, o: Options) {
  let t = toMinutes(o.start),
    previous = lookup.get(o.origin)
  return items.map((a, i) => {
    const p = lookup.get(a.placeId),
      transfer = p ? travel(previous, p, o.transport) : 0
    const rest = i > 0 && i % 2 === 0 ? 30 : 0
    t += transfer + rest
    const start = t
    t += a.minutes
    previous = p
    return { id: a.id, start, end: t, transfer, rest, conflict: t > toMinutes(o.end) }
  })
}
export function score(p: Place, o: Options, previous?: Place) {
  const proximity = previous ? 1 / (1 + km(previous, p) / 12) : 0.5
  const styles: Record<string, string[]> = {
    Adventure: ['adventure', 'nature'],
    Party: ['nightlife'],
    Romantic: ['beach', 'viewpoint'],
    Family: ['park', 'art', 'nature'],
    Budget: ['beach', 'park'],
    Photography: ['photography', 'viewpoint'],
    'Culture and heritage': ['heritage', 'fort', 'art'],
  }
  const styleMatch = (styles[o.style] ?? []).some((s) => p.category === s || p.tags.includes(s))
  return (
    (styleMatch ? 0.2 : 0) +
    (o.interests.includes(p.category) || p.tags.some((t) => o.interests.includes(t)) ? 0.5 : 0) +
    0.35 * proximity +
    (p.description ? 0.08 : 0) +
    (p.duration && p.duration <= 90 ? 0.04 : 0) +
    (p.maxCost != null && p.maxCost <= o.budget ? 0.03 : 0)
  )
}
export function improveRoute(points: Place[], origin?: Place) {
  const ordered = [...points]
  if (ordered.length < 3) return ordered
  const length = (route: Place[]) =>
    route.reduce((n, p, i) => n + (i ? km(route[i - 1], p) : origin ? km(origin, p) : 0), 0)
  for (let pass = 0; pass < 2; pass++) {
    for (let i = 0; i < ordered.length - 1; i++)
      for (let j = i + 1; j < ordered.length; j++) {
        const candidate = [
          ...ordered.slice(0, i),
          ...ordered.slice(i, j + 1).reverse(),
          ...ordered.slice(j + 1),
        ]
        if (length(candidate) + 0.01 < length(ordered))
          ordered.splice(0, ordered.length, ...candidate)
      }
  }
  return ordered
}
export function generate(places: Place[], o: Options) {
  const lookup = new Map(places.map((p) => [p.id, p])),
    picked = new Set<string>(),
    days: Activity[][] = [],
    warnings: string[] = []
  let spend = 0
  const matches = places.filter(
    (p) =>
      !o.excluded.includes(p.id) &&
      (!o.region || p.region === o.region || o.mandatory.includes(p.id)),
  )
  const max = { Relaxed: 2, Balanced: 3, Packed: 5 }[o.pace]
  for (let d = 0; d < o.days; d++) {
    const selected: Place[] = []
    let prev = lookup.get(o.origin)
    for (let i = 0; i < max; i++) {
      const choices = matches
        .filter((p) => !picked.has(p.id))
        .sort(
          (a, b) =>
            Number(o.mandatory.includes(b.id)) - Number(o.mandatory.includes(a.id)) ||
            score(b, o, prev) - score(a, o, prev) ||
            a.name.localeCompare(b.name),
        )
      const next = choices.find((p) => {
        if (o.budget && p.minCost != null && spend + p.minCost > o.budget) return false
        const proposed = [...selected, p].map(
          (x) => ({ id: x.id, placeId: x.id, minutes: slot(x) }) as Activity,
        )
        return !schedule(proposed, lookup, o).some((s) => s.conflict)
      })
      if (!next) break
      selected.push(next)
      picked.add(next.id)
      spend += next.minCost ?? 0
      prev = next
    }
    days.push(
      improveRoute(selected, lookup.get(o.origin)).map((p) =>
        activity(p.id, slot(p), o.mandatory.includes(p.id)),
      ),
    )
  }
  for (const id of o.mandatory)
    if (!picked.has(id))
      warnings.push(
        (lookup.get(id)?.name ?? id) + ' could not fit your time, budget or exclusions.',
      )
  if (days.some((d) => !d.length))
    warnings.push('One or more days have open time. Add stops or widen your preferences.')
  if (o.budget && [...picked].some((id) => lookup.get(id)?.maxCost == null))
    warnings.push('Some stops have unknown costs. Confirm prices before relying on the budget.')
  return { days, warnings }
}
export function progress(days: Activity[][]) {
  const stops = days.flat().filter((a) => a.status !== 'Skipped'),
    done = stops.filter((a) => a.status === 'Completed').length
  return {
    done,
    total: stops.length,
    percent: stops.length ? Math.round((done / stops.length) * 100) : 0,
  }
}
export function totals(t: Trip) {
  const sum = (kind: string) =>
      t.expenses.filter((e) => e.kind === kind).reduce((n, e) => n + e.amount, 0),
    actual = sum('Actual'),
    estimated = sum('Estimate'),
    budget = t.options.budget * t.options.travellers
  return {
    actual,
    estimated,
    budget,
    remaining: budget - actual,
    perPerson: actual / t.options.travellers,
  }
}
