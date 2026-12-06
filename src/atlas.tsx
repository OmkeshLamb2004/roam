import { createContext, useContext, useEffect, useState, type ReactNode } from 'react'
import { z } from 'zod'
import { create } from 'zustand'
import { asset, destinationSchema, placeSchema, type Destination, type Place } from './model'
import { curatedGroup, curatedRoute, type Editorial } from './editorial'
export const useNotice = create<{ message: string; notify: (s: string) => void }>((set) => ({
  message: '',
  notify: (message) => set({ message }),
}))
export async function perform(fn: () => Promise<unknown>, success?: string) {
  try {
    await fn()
    if (success) useNotice.getState().notify(success)
  } catch (e) {
    useNotice
      .getState()
      .notify(e instanceof Error ? e.message : 'Could not save this change on this device.')
  }
}
const ctx = createContext<{
  editorial: Map<string, Editorial>
  destinations: Destination[]
  places: Place[]
  lookup: Map<string, Place>
  byDestination: (id: string) => Place[]
  destinationFor: (id: string) => Destination | undefined
}>({
  editorial: new Map(),
  destinations: [],
  places: [],
  lookup: new Map(),
  byDestination: () => [],
  destinationFor: () => undefined,
})
export const useAtlas = () => useContext(ctx)
async function json(path: string) {
  const r = await fetch(asset(path))
  if (!r.ok) throw new Error('Catalogue unavailable')
  return r.json()
}
export function AtlasProvider({ children }: { children: ReactNode }) {
  const [data, setData] = useState<React.ContextType<typeof ctx>>(),
    [failed, setFailed] = useState(false)
  useEffect(() => {
    let live = true
    async function load() {
      const destinations = z
        .array(destinationSchema)
        .min(1)
        .parse(await json('data/destinations.json'))
      const entries = await Promise.all(
        destinations.map(
          async (d) =>
            [
              d.id,
              z
                .array(placeSchema)
                .parse(await json(d.placesPath))
                .map((p) => (p.fee === 'no' ? { ...p, minCost: 0, maxCost: 0 } : p)),
            ] as const,
        ),
      )
      const sets = new Map(entries),
        places = entries.flatMap(([, p]) => p)
      const byId = new Map(entries.flatMap(([key, list]) => list.map((p) => [p.id, key] as const)))
      const editorial = new Map(
        await Promise.all(
          destinations.map(async (d) => {
            const root = d.placesPath.slice(0, d.placesPath.lastIndexOf('/') + 1)
            const [groups, routes] = await Promise.all([
              json(root + 'collections.json')
                .then((v) => z.array(curatedGroup).parse(v))
                .catch(() => []),
              json(root + 'itineraries.json')
                .then((v) => z.array(curatedRoute).parse(v))
                .catch(() => []),
            ])
            return [d.id, { groups, routes }] as const
          }),
        ),
      )
      if (live)
        setData({
          editorial,
          destinations,
          places,
          lookup: new Map(places.map((p) => [p.id, p])),
          byDestination: (key) => sets.get(key) ?? [],
          destinationFor: (id) => destinations.find((d) => d.id === byId.get(id)),
        })
    }
    load().catch((e) => {
      console.error('Catalogue load failed', e)
      if (live) setFailed(true)
    })
    return () => {
      live = false
    }
  }, [])
  if (!data)
    return (
      <main className="loading">
        <img src={asset('icons/compass.svg')} alt="" width="60" />
        <h1>Roam</h1>
        <p>
          {failed ? 'Your destination atlas could not be loaded.' : 'Opening your travel atlas…'}
        </p>
        {failed && <button onClick={() => location.reload()}>Retry</button>}
      </main>
    )
  return <ctx.Provider value={data}>{children}</ctx.Provider>
}
export const featureIds = {
  beach: 'osm-relation-8111859',
  heritage: 'osm-node-1687185066',
  nature: 'osm-node-1241285499',
  fort: 'osm-relation-15959326',
}
export const covers: Record<string, { file: string; alt: string }> = {
  [featureIds.beach]: { file: 'goa-coast.webp', alt: 'Palms along the shore of Palolem Beach' },
  [featureIds.heritage]: {
    file: 'fontainhas.webp',
    alt: 'Colourful façades along a street in Fontainhas',
  },
  [featureIds.nature]: { file: 'dudhsagar.webp', alt: 'Dudhsagar Falls behind the railway bridge' },
  [featureIds.fort]: { file: 'chapora.webp', alt: 'Palm canopy seen from Chapora Fort' },
}
export const collections = [
  {
    key: 'coast',
    name: 'Along the Konkan coast',
    intro: 'Sandy coves, salt air and long afternoons by the Arabian Sea.',
    cover: featureIds.beach,
    categories: ['beach', 'viewpoint'],
    interest: 'Coast & coves',
  },
  {
    key: 'heritage',
    name: 'The heritage edit',
    intro: 'Wander through old neighbourhoods, churches and coastal forts.',
    cover: featureIds.heritage,
    categories: ['heritage', 'fort', 'art', 'museum', 'worship'],
    interest: 'Culture & heritage',
  },
  {
    key: 'nature',
    name: 'Into the green',
    intro: 'An inland journey through islands, waterfalls and forest landscapes.',
    cover: featureIds.nature,
    categories: ['nature', 'waterfall', 'wildlife', 'island', 'trail'],
    interest: 'Wild Goa',
  },
]
export const templates = [
  {
    name: 'One day in North Goa',
    days: 1,
    region: 'North Goa',
    interests: ['fort', 'beach'],
    cover: featureIds.fort,
  },
  {
    name: 'A Goan beach weekend',
    days: 2,
    region: '',
    interests: ['beach'],
    cover: featureIds.beach,
  },
  {
    name: 'Three days in Goa',
    days: 3,
    region: '',
    interests: ['heritage', 'beach', 'nature'],
    cover: featureIds.heritage,
  },
  {
    name: 'Heritage & culture trail',
    days: 2,
    region: '',
    interests: ['heritage', 'fort', 'art', 'worship'],
    cover: featureIds.heritage,
  },
  {
    name: 'Goa through a lens',
    days: 3,
    region: '',
    interests: ['nature', 'viewpoint', 'waterfall'],
    cover: featureIds.nature,
  },
  {
    name: 'Five days across Goa',
    days: 5,
    region: '',
    interests: ['beach', 'fort', 'nature', 'heritage'],
    cover: featureIds.fort,
  },
  {
    name: 'One day in South Goa',
    days: 1,
    region: 'South Goa',
    interests: ['beach', 'art'],
    cover: featureIds.beach,
  },
  {
    name: 'North Goa after hours',
    days: 2,
    region: 'North Goa',
    interests: ['nightlife', 'food'],
    cover: featureIds.heritage,
  },
  {
    name: 'Goa on a budget',
    days: 2,
    region: '',
    interests: ['beach', 'nature'],
    cover: featureIds.beach,
  },
]
