import { km } from './engine'
import type { Place } from './model'
import type { Editorial } from './editorial'
export function findGems(
  places: Place[],
  groups: Editorial['groups'],
  anchors: Place[],
  interest: string,
) {
  const selected = new Set(groups.flatMap((g) => g.placeIds)),
    nearby = anchors.slice(0, 30)
  const entries = places
    .filter((p) => p.editorialSource || selected.has(p.id))
    .map((p) => {
      const reasons: string[] = []
      const group = groups.find((g) => g.placeIds.includes(p.id))
      let value = 0
      if (group) {
        value += 0.3
        reasons.push('Chosen for “' + group.title + '”.')
      }
      if (p.editorialSource) {
        value += 0.2
        reasons.push('Includes a sourced editorial note.')
      }
      if (interest && (p.category === interest || p.tags.includes(interest))) {
        value += 0.3
        reasons.unshift('Matches your interest in ' + interest + '.')
      }
      if (nearby.some((a) => a.id !== p.id && km(a, p) <= 5)) {
        value += 0.2
        reasons.unshift('Within 5 km of a saved place.')
      }
      return { p, value, reasons }
    })
    .sort((a, b) => b.value - a.value || a.p.name.localeCompare(b.p.name))
  const counts = new Map<string, number>()
  return entries
    .filter((x) => {
      const n = counts.get(x.p.category) ?? 0
      counts.set(x.p.category, n + 1)
      return n < 5
    })
    .map((x) => ({ id: x.p.id, reason: x.reasons.slice(0, 2).join(' ') }))
}
