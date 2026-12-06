import { useEffect, useRef, useState } from 'react'
import maplibregl, {
  type Map as GLMap,
  type GeoJSONSource,
  type StyleSpecification,
} from 'maplibre-gl'
import 'maplibre-gl/dist/maplibre-gl.css'
import { renderToStaticMarkup } from 'react-dom/server'
import { LocateFixed, Maximize2, RotateCcw } from 'lucide-react'
import { asset, type Destination, type Place } from './model'
import { applyMapPalette } from './mapPalette'
import { iconFor } from './components'
export type Bounds = [number, number, number, number]
type Props = {
  dest: Destination
  places: Place[]
  selected?: string
  onSelect?: (id: string) => void
  onArea?: (b: Bounds) => void
  onLocate?: () => void
  origin?: { lat: number; lon: number }
  route?: boolean
}
const colors = ['#203D34', '#662D3E', '#526F74', '#624F32']
function features(places: Place[]) {
  return {
    type: 'FeatureCollection' as const,
    features: places.map((p, i) => ({
      type: 'Feature' as const,
      id: i,
      properties: { id: p.id, cat: p.category, n: i + 1 },
      geometry: { type: 'Point' as const, coordinates: [p.lon, p.lat] },
    })),
  }
}
const routeData = (places: Place[]) => ({
  type: 'FeatureCollection' as const,
  features:
    places.length < 2
      ? []
      : [
          {
            type: 'Feature' as const,
            properties: {},
            geometry: {
              type: 'LineString' as const,
              coordinates: places.map((p) => [p.lon, p.lat]),
            },
          },
        ],
})
async function marker(map: GLMap, category: string) {
  const key = 'pin-' + category
  if (map.hasImage(key)) return
  const Icon = iconFor(category),
    color = colors[category.charCodeAt(0) % colors.length]
  const svg = renderToStaticMarkup(
    <svg xmlns="http://www.w3.org/2000/svg" width="48" height="48" viewBox="0 0 48 48">
      <circle cx="24" cy="24" r="21" stroke="#fffaf0" strokeWidth="3" fill={color} />
      <svg x="12" y="12" width="24" height="24">
        <Icon size={24} color="#fffaf0" strokeWidth={2} />
      </svg>
    </svg>,
  )
  const img = new Image(48, 48)
  img.src = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(svg)
  await img.decode()
  if (!map.hasImage(key)) map.addImage(key, img, { pixelRatio: 1.6 })
}
export default function MapView(props: Props) {
  const box = useRef<HTMLDivElement>(null),
    map = useRef<GLMap>(),
    latest = useRef(props),
    [ready, setReady] = useState(0),
    [note, setNote] = useState('Loading map…'),
    [failed, setFailed] = useState(false)
  latest.current = props
  const { dest, places, selected, route, origin } = props
  function fit(m: GLMap, ps: Place[]) {
    if (!ps.length) return
    const b = new maplibregl.LngLatBounds()
    ps.forEach((p) => b.extend([p.lon, p.lat]))
    m.fitBounds(b, { padding: 55, maxZoom: 14, duration: 400 })
  }
  useEffect(() => {
    let live = true,
      m: GLMap | undefined,
      observer: ResizeObserver | undefined
    const controller = new AbortController(),
      timer = setTimeout(() => controller.abort(), 6500)
    async function boot() {
      let style: StyleSpecification,
        local = false
      try {
        const r = await fetch('https://tiles.openfreemap.org/styles/liberty', {
          signal: controller.signal,
        })
        if (!r.ok) throw Error()
        style = await r.json()
      } catch {
        local = true
        style = {
          version: 8,
          sources: {},
          layers: [{ id: 'paper', type: 'background', paint: { 'background-color': '#e9e5d7' } }],
        }
      }
      if (!live || !box.current) return
      const dark = getComputedStyle(document.documentElement).colorScheme === 'dark'
      applyMapPalette(style, dark)
      setFailed(false)
      m = new maplibregl.Map({
        container: box.current,
        style,
        center: dest.center,
        zoom: 9.5,
        attributionControl: false,
      })
      map.current = m
      m.addControl(new maplibregl.NavigationControl(), 'top-right')
      m.addControl(
        new maplibregl.AttributionControl({
          compact: true,
          customAttribution:
            '<a href="https://www.openstreetmap.org/copyright">© OpenStreetMap contributors</a>',
        }),
        'bottom-right',
      )
      m.on('error', () => {
        if (live) setNote('Some map detail is unavailable. The place list remains available.')
      })
      m.on('load', async () => {
        if (!m || !live) return
        const current = m,
          p = latest.current
        if (local && dest.id === 'goa') {
          current.addSource('districts', {
            type: 'geojson',
            data: asset('data/goa/boundary.geojson'),
          })
          current.addLayer({
            id: 'district-fill',
            type: 'fill',
            source: 'districts',
            paint: {
              'fill-color': dark ? '#435745' : '#cbd2be',
              'fill-opacity': 0.85,
              'fill-outline-color': dark ? '#899881' : '#849483',
            },
          })
        }
        try {
          await Promise.all(
            [...new Set(p.places.map((x) => x.category))].map((c) => marker(current, c)),
          )
          if (!live) return
          current.addSource('roam-points', {
            type: 'geojson',
            data: features(p.places),
            cluster: !p.route,
            clusterMaxZoom: 13,
            clusterRadius: 38,
          })
          current.addSource('roam-route', {
            type: 'geojson',
            data: routeData(p.route ? p.places : []),
          })
          current.addLayer({
            id: 'connections',
            source: 'roam-route',
            type: 'line',
            paint: { 'line-color': '#662D3E', 'line-width': 3, 'line-dasharray': [2, 2] },
          })
          current.addLayer({
            id: 'groups',
            type: 'circle',
            source: 'roam-points',
            filter: ['has', 'point_count'],
            paint: {
              'circle-radius': 18,
              'circle-color': '#203D34',
              'circle-stroke-color': '#ddd1b4',
              'circle-stroke-width': 3,
            },
          })
          if (!local)
            current.addLayer({
              id: 'counts',
              type: 'symbol',
              source: 'roam-points',
              filter: ['has', 'point_count'],
              layout: { 'text-field': ['get', 'point_count_abbreviated'], 'text-size': 13 },
              paint: { 'text-color': '#fffaf0' },
            })
          current.addLayer({
            id: 'selected',
            type: 'circle',
            source: 'roam-points',
            filter: ['==', ['get', 'id'], p.selected ?? ''],
            paint: { 'circle-radius': 22, 'circle-color': '#A78249', 'circle-opacity': 0.8 },
          })
          current.addLayer({
            id: 'pins',
            type: 'symbol',
            source: 'roam-points',
            filter: ['!', ['has', 'point_count']],
            layout: {
              'icon-image': ['concat', 'pin-', ['get', 'cat']],
              'icon-allow-overlap': true,
            },
          })
          if (p.route && !local)
            current.addLayer({
              id: 'order',
              type: 'symbol',
              source: 'roam-points',
              layout: {
                'text-field': ['to-string', ['get', 'n']],
                'text-offset': [0, -1.45],
                'text-allow-overlap': true,
              },
              paint: {
                'text-color': '#242D27',
                'text-halo-color': '#fffaf0',
                'text-halo-width': 2,
              },
            })
          current.on('click', 'pins', (e) => {
            const id = e.features?.[0]?.properties.id
            if (id) latest.current.onSelect?.(id)
          })
          current.on('click', 'groups', async (e) => {
            const f = e.features?.[0]
            if (!f || f.geometry.type !== 'Point') return
            const zoom = await (
              current.getSource('roam-points') as GeoJSONSource
            ).getClusterExpansionZoom(f.properties.cluster_id)
            if (live) current.easeTo({ center: f.geometry.coordinates as [number, number], zoom })
          })
          current.on('mouseenter', 'pins', () => {
            current.getCanvas().style.cursor = 'pointer'
          })
          current.on('mouseleave', 'pins', () => {
            current.getCanvas().style.cursor = ''
          })
          if (p.route) fit(current, p.places)
          setNote(local ? 'Offline outline · street detail unavailable' : '')
          setReady((n) => n + 1)
        } catch {
          if (live) setNote('Map markers could not load. Use the place list.')
        }
      })
      observer = new ResizeObserver(() => m?.resize())
      observer.observe(box.current)
    }
    boot().catch(() => {
      if (live) {
        setFailed(true)
        setNote('Interactive map unavailable on this device. Explore using the place list.')
      }
    })
    return () => {
      live = false
      controller.abort()
      clearTimeout(timer)
      observer?.disconnect()
      m?.remove()
      map.current = undefined
    }
  }, [dest])
  useEffect(() => {
    const m = map.current
    if (!m || !ready || !m.getSource('roam-points')) return
    let active = true
    Promise.all([...new Set(places.map((p) => p.category))].map((c) => marker(m, c)))
      .then(() => {
        if (!active) return
        ;(m.getSource('roam-points') as GeoJSONSource).setData(features(places))
        ;(m.getSource('roam-route') as GeoJSONSource).setData(routeData(route ? places : []))
        if (route) fit(m, places)
      })
      .catch(() => {})
    return () => {
      active = false
    }
  }, [places, route, ready])
  useEffect(() => {
    const m = map.current,
      p = places.find((p) => p.id === selected)
    if (m && ready && m.getLayer('selected')) {
      m.setFilter('selected', ['==', ['get', 'id'], selected ?? ''])
      if (p) m.easeTo({ center: [p.lon, p.lat], zoom: Math.max(m.getZoom(), 14) })
    }
  }, [selected, ready, places])
  useEffect(() => {
    if (!origin || !ready || !map.current) return
    const m = map.current,
      point = new maplibregl.Marker({ color: '#662D3E' })
        .setLngLat([origin.lon, origin.lat])
        .addTo(m)
    m.easeTo({ center: [origin.lon, origin.lat], zoom: 12 })
    return () => {
      point.remove()
    }
  }, [origin, ready])
  return (
    <div className="map-shell">
      <div ref={box} className="map-canvas" aria-label={dest.name + ' discovery map'} />
      {note && (
        <div role="status" className="map-message">
          {note}
        </div>
      )}
      {!failed && (
        <div className="map-tools">
          {props.onArea && (
            <button
              disabled={!ready}
              onClick={() => {
                const b = map.current?.getBounds()
                if (b) props.onArea?.([b.getWest(), b.getSouth(), b.getEast(), b.getNorth()])
              }}
            >
              Search this area
            </button>
          )}
          <button
            aria-label="Fit places"
            disabled={!ready}
            onClick={() => map.current && fit(map.current, places)}
          >
            <Maximize2 size={17} />
          </button>
          <button
            aria-label="Reset map"
            disabled={!ready}
            onClick={() =>
              map.current?.easeTo({ center: dest.center, zoom: 9.5, bearing: 0, pitch: 0 })
            }
          >
            <RotateCcw size={17} />
          </button>
          {props.onLocate && (
            <button aria-label="Locate me" onClick={props.onLocate}>
              <LocateFixed size={17} />
            </button>
          )}
        </div>
      )}
    </div>
  )
}
