import { describe, expect, it } from 'vitest'
import { activity, defaults, makeTrip, memory, placeSchema, type Place } from '../../src/model'
import {
  clearFilters,
  filterPlaces,
  generate,
  improveRoute,
  indexPlaces,
  km,
  progress,
  schedule,
  score,
  totals,
} from '../../src/engine'
import { importTrip } from '../../src/sharing'
const place = (id: string, lon: number, category = 'beach') =>
  placeSchema.parse({
    id,
    name: id,
    lat: 15,
    lon,
    category,
    region: 'North Goa',
    tags: ['coast'],
    source: 'https://www.openstreetmap.org/node/1',
  })
const a = place('Palolem', 74),
  b = place('Chapora', 74.1, 'fort'),
  c = place('Agonda', 74.03),
  ps: Place[] = [a, b, c]
describe('geography and discovery', () => {
  it('validates coordinates and safe source URLs', () => {
    expect(placeSchema.safeParse({ ...a, lon: 181 }).success).toBe(false)
    expect(placeSchema.safeParse({ ...a, source: 'javascript:alert(1)' }).success).toBe(false)
  })
  it('measures straight-line distance', () => {
    expect(km(a, a)).toBe(0)
    expect(km({ lat: 0, lon: 0 }, { lat: 0, lon: 1 })).toBeCloseTo(111.195, 2)
  })
  it('combines fuzzy search, category and journal filters', () => {
    const m = memory(a.id)
    m.saved = true
    const results = filterPlaces(
      ps,
      { ...clearFilters, q: 'Palolm', saved: 'saved', category: 'beach' },
      new Map([[a.id, m]]),
      indexPlaces(ps),
    )
    expect(results).toEqual([a])
  })
  it('keeps unknown prices out of a known-cost search', () => {
    expect(
      filterPlaces(ps, { ...clearFilters, maxCost: '0' }, new Map(), indexPlaces(ps)),
    ).toHaveLength(0)
  })
  it('uses stated interests and style', () => {
    expect(score(b, { ...defaults, interests: ['fort'] })).toBeGreaterThan(
      score(a, { ...defaults, interests: ['fort'] }),
    )
    expect(score(b, { ...defaults, style: 'Culture and heritage' })).toBeGreaterThan(
      score(b, defaults),
    )
  })
})
describe('planning and costs', () => {
  it('returns deterministic stop IDs without repeating places', () => {
    const o = { ...defaults, days: 2 }
    const ids = () =>
      generate(ps, o)
        .days.flat()
        .map((a) => a.placeId)
    expect(ids()).toEqual(ids())
    expect(new Set(ids()).size).toBe(3)
  })
  it('preserves mandatory places and reports unschedulable ones', () => {
    const o = { ...defaults, mandatory: [b.id], days: 1 }
    expect(generate(ps, o).days[0].some((a) => a.placeId === b.id && a.locked)).toBe(true)
    expect(generate(ps, { ...o, start: '09:00', end: '09:20' }).warnings.join()).toContain(b.name)
  })
  it('honours exclusions and detects time conflicts', () => {
    expect(
      generate(ps, { ...defaults, excluded: [a.id] })
        .days.flat()
        .some((x) => x.placeId === a.id),
    ).toBe(false)
    expect(
      schedule([activity(a.id, 200)], new Map([[a.id, a]]), { ...defaults, end: '10:00' })[0]
        .conflict,
    ).toBe(true)
  })
  it('improves geographic order', () => {
    const r = improveRoute([a, b, c], a),
      length = (l: Place[]) => km(a, l[0]) + km(l[0], l[1]) + km(l[1], l[2])
    expect(length(r)).toBeLessThan(length([a, b, c]))
  })
  it('separates skipped stops, estimates and actual expenses', () => {
    const t = makeTrip('Trip', 'goa', { ...defaults, days: 1, travellers: 2, budget: 500 })
    t.days[0] = [
      { ...activity(a.id), status: 'Completed' },
      { ...activity(b.id), status: 'Skipped' },
    ]
    expect(progress(t.days).percent).toBe(100)
    expect(progress([]).percent).toBe(0)
    const e = { ...activity(''), label: 'Lunch', amount: 200, category: 'Food', day: 1 }
    t.expenses = [
      { ...e, kind: 'Actual' },
      { ...e, kind: 'Estimate', amount: 300 },
    ]
    expect(totals(t)).toEqual({
      actual: 200,
      estimated: 300,
      budget: 1000,
      perPerson: 100,
      remaining: 800,
    })
  })
  it('rejects malformed imports and unknown places', () => {
    const t = makeTrip('Test', 'goa', { ...defaults, days: 1 })
    t.days[0].push(activity(a.id))
    expect(() => importTrip(t, new Set(), 'goa')).toThrow()
    expect(() => importTrip({ ...t, days: [] }, new Set([a.id]), 'goa')).toThrow()
    expect(importTrip(t, new Set([a.id]), 'goa').id).not.toBe(t.id)
  })
})
