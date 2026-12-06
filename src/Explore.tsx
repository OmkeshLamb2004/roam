import { lazy, Suspense, useMemo, useRef, useState, useDeferredValue } from 'react'
import { Link, useParams, useSearchParams } from 'react-router-dom'
import { Filter, List, Map as MapIcon, MapPin, Search, X } from 'lucide-react'
import { collections, useAtlas, useNotice } from './atlas'
import { useMemories } from './db'
import { Empty, iconFor, Picture, SaveButton } from './components'
import { pretty, type Place } from './model'
import { clearFilters, filterPlaces, indexPlaces, km, type Filters } from './engine'
import { findGems } from './gems'
import type { Bounds } from './MapView'
const MapView = lazy(() => import('./MapView'))
export default function Explore() {
  const atlas = useAtlas(),
    { destination } = useParams(),
    dest = atlas.destinations.find((d) => d.id === destination),
    [params, setParams] = useSearchParams()
  const list = useMemo(() => atlas.byDestination(destination ?? ''), [destination, atlas]),
    [extra, setExtra] = useState(false),
    [mode, setMode] = useState<'map' | 'list'>('map'),
    [area, setArea] = useState<Bounds>(),
    [origin, setOrigin] = useState<Pick<Place, 'lat' | 'lon'>>(),
    [page, setPage] = useState(32),
    [sheet, setSheet] = useState(34),
    drag = useRef<number>(),
    notify = useNotice((s) => s.notify)
  const records = useMemories(),
    memories = useMemo(() => new Map(records.map((m) => [m.id, m])), [records]),
    index = useMemo(() => indexPlaces(list), [list]),
    categories = [...new Set(list.map((p) => p.category))].sort(),
    regions = [...new Set(list.map((p) => p.region).filter((s): s is string => !!s))].sort()
  const f: Filters = {
      ...clearFilters,
      ...Object.fromEntries(params.entries()),
      radius: Number(params.get('radius') ?? 0),
      maxDuration: Number(params.get('maxDuration') ?? 0),
      access: params.get('access') === 'true',
    },
    q = useDeferredValue(f.q)
  const change = (key: string, value: string) => {
    const next = new URLSearchParams(params)
    if (value) next.set(key, value)
    else next.delete(key)
    if (key !== 'place') next.delete('place')
    setParams(next, { replace: true })
    setPage(32)
  }
  const collection = collections.find((c) => c.key === params.get('collection'))
  const groups = atlas.editorial.get(destination ?? '')?.groups ?? [],
    group = groups.find((g) => g.id === params.get('collection'))
  const gems = useMemo(
    () =>
      params.get('gems') === 'yes'
        ? findGems(
            list,
            groups,
            records.filter((m) => m.saved).flatMap((m) => atlas.lookup.get(m.id) ?? []),
            f.tag || f.category,
          )
        : null,
    [list, groups, records, atlas, params, f.tag, f.category],
  )
  const gemInfo = new Map(gems?.map((g, i) => [g.id, { reason: g.reason, rank: i }]))
  const filtered = useMemo(
    () =>
      filterPlaces(list, { ...f, q }, memories, index, origin)
        .filter(
          (p) =>
            (!gems || gemInfo.has(p.id)) &&
            (!params.get('setting') ||
              p.indoorOutdoor === params.get('setting') ||
              p.indoorOutdoor === 'both') &&
            (group
              ? group.placeIds.includes(p.id)
              : !collection ||
                collection.categories.includes(p.category) ||
                collection.cover === p.id) &&
            (!area ||
              (p.lon >= area[0] && p.lat >= area[1] && p.lon <= area[2] && p.lat <= area[3])),
        )
        .sort((a, b) =>
          gems && f.sort === 'recommended' ? gemInfo.get(a.id)!.rank - gemInfo.get(b.id)!.rank : 0,
        ),
    [list, params, q, memories, index, origin, area, collection, group, gems],
  ) // filters are derived from the URL
  const selected = list.find((p) => p.id === params.get('place'))
  function locate() {
    if (!navigator.geolocation) {
      notify('Location is unavailable. Choose a starting place in Filters.')
      return
    }
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        setOrigin({ lat: pos.coords.latitude, lon: pos.coords.longitude })
        change('sort', 'near')
      },
      (e) =>
        notify(
          ({
            1: 'Location permission was declined.',
            2: 'Location is unavailable.',
            3: 'Location request timed out.',
          }[e.code] ?? 'Could not locate you.') + ' Choose a starting place in Filters.',
        ),
      { timeout: 10000, maximumAge: 120000 },
    )
  }
  const select = (key: string, label: string, options: (string | string[])[]) => (
    <label>
      {label}
      <select value={params.get(key) ?? ''} onChange={(e) => change(key, e.target.value)}>
        <option value="">Any</option>
        {options.map((v) => {
          const [id, name] = typeof v === 'string' ? [v, pretty(v)] : v
          return (
            <option key={id} value={id}>
              {name}
            </option>
          )
        })}
      </select>
    </label>
  )
  const reset = () => {
    setParams({})
    setArea(undefined)
    setOrigin(undefined)
    setPage(32)
  }
  if (!dest)
    return (
      <Empty title="Destination unavailable">
        <Link to="/">Open the atlas</Link>
      </Empty>
    )
  return (
    <main
      className={'explore ' + mode + '-mode'}
      style={{ '--sheet': sheet + 'dvh' } as React.CSSProperties}
    >
      <aside className="discovery">
        <div
          className="sheet-handle"
          role="slider"
          tabIndex={0}
          aria-label="Discovery panel height"
          aria-valuemin={22}
          aria-valuemax={74}
          aria-valuenow={sheet}
          onKeyDown={(e) => {
            if (e.key === 'ArrowUp' || e.key === 'ArrowDown') {
              e.preventDefault()
              setSheet(Math.max(22, Math.min(74, sheet + (e.key === 'ArrowUp' ? 10 : -10))))
            }
          }}
          onPointerDown={(e) => {
            drag.current = e.clientY
            e.currentTarget.setPointerCapture(e.pointerId)
          }}
          onPointerMove={(e) => {
            if (drag.current != null) {
              setSheet((s) =>
                Math.max(22, Math.min(74, s + ((drag.current! - e.clientY) / innerHeight) * 100)),
              )
              drag.current = e.clientY
            }
          }}
          onPointerUp={() => (drag.current = undefined)}
          onPointerCancel={() => (drag.current = undefined)}
        >
          <i />
        </div>
        <div className="discover-head">
          <div className="eyebrow">
            <span className="rule" />
            Destination atlas
          </div>
          <h1>
            {dest.name}
            <em>, {dest.country}.</em>
          </h1>
          <label className="search-box">
            <Search size={18} />
            <input
              placeholder={'Search places in ' + dest.name}
              aria-label="Search places"
              value={f.q}
              onChange={(e) => change('q', e.target.value)}
            />
          </label>
          <div className="actions">
            <button className="chip" aria-expanded={extra} onClick={() => setExtra(!extra)}>
              <Filter size={15} />
              Filters
            </button>
            <button
              className={'chip ' + (gems ? 'active' : '')}
              aria-pressed={!!gems}
              onClick={() => change('gems', gems ? '' : 'yes')}
            >
              Hidden gems
            </button>
            <button className="chip" onClick={() => setMode(mode === 'map' ? 'list' : 'map')}>
              {mode === 'map' ? <List size={15} /> : <MapIcon size={15} />}{' '}
              {mode === 'map' ? 'List view' : 'Map view'}
            </button>
            {(params.size > 0 || area || origin) && (
              <button className="plain" onClick={reset}>
                Reset
              </button>
            )}
          </div>
          <div className="chips" aria-label="Place categories">
            {['', ...categories].map((c) => (
              <button
                className={'chip ' + (f.category === c ? 'active' : '')}
                key={c}
                onClick={() => change('category', c)}
              >
                {c ? pretty(c) : 'All places'}
              </button>
            ))}
          </div>
        </div>
        {extra && (
          <div className="filter-form">
            <div className="form-grid">
              {select('setting', 'Setting', ['indoor', 'outdoor'])}
              {select(
                'collection',
                'Curated collection',
                groups.map((g) => [g.id, g.title]),
              )}
              {select('region', 'Region', regions)}
              {select('tag', 'Experience', Array.from(new Set(list.flatMap((p) => p.tags))).sort())}
              {select('sort', 'Sort by', [
                ['near', 'Nearest'],
                ['name', 'Alphabetical'],
                ['cost', 'Lowest known cost'],
                ['duration', 'Shortest visit'],
              ])}
              {select('saved', 'Saved status', ['saved', 'unsaved'])}
              {select('visited', 'Visit status', ['visited', 'unvisited'])}
              {select('maxDuration', 'Known duration', [
                ['60', 'Up to 1 hour'],
                ['120', 'Up to 2 hours'],
              ])}
              {select('maxCost', 'Known maximum cost', [
                ['0', 'Free'],
                ['500', 'Up to ₹500'],
                ['1500', 'Up to ₹1500'],
              ])}
              <label>
                Starting place
                <select
                  defaultValue=""
                  onChange={(e) => {
                    setOrigin(list.find((p) => p.id === e.target.value))
                    change('sort', 'near')
                  }}
                >
                  <option value="">Choose a place</option>
                  {list.map((p) => (
                    <option value={p.id} key={p.id}>
                      {p.name}
                    </option>
                  ))}
                </select>
              </label>
              {origin && select('radius', 'Radius (km)', ['1', '3', '5', '10', '25'])}
            </div>
            <label className="inline">
              <input
                type="checkbox"
                checked={f.access}
                onChange={(e) => change('access', e.target.checked ? 'true' : '')}
              />
              Has access information
            </label>
            <button className="text-link" onClick={locate}>
              <MapPin size={16} />
              Use my location
            </button>
          </div>
        )}
        {(collection || group) && (
          <div className="collection-summary">
            <strong>{collection?.name ?? group?.title}</strong>
            <p>{group?.description ?? collection?.intro}</p>
            <Link to={'/planner?collection=' + (group?.id ?? collection?.key)}>
              Plan with this collection
            </Link>
          </div>
        )}
        {gems && (
          <p className="gem-note">
            Editorial picks ranked by your interests, nearby bookmarks and variety.
          </p>
        )}
        <div className="results-heading">
          <strong>{filtered.length} places</strong>
          <span>
            {area
              ? 'Current map area'
              : collection
                ? 'Curated collection'
                : 'Destination catalogue'}
          </span>
        </div>
        <div className="results-list">
          {filtered.slice(0, page).map((p) => {
            const Glyph = iconFor(p.category)
            return (
              <article
                className={'place-row ' + (selected?.id === p.id ? 'selected' : '')}
                key={p.id}
              >
                <button
                  className="place-select"
                  onClick={() => {
                    change('place', p.id)
                    if (mode === 'map') setSheet(25)
                  }}
                >
                  <span className="glyph">
                    <Glyph size={21} />
                  </span>
                  <span>
                    <small>{pretty(p.category)}</small>
                    <strong>{p.name}</strong>
                    <small>
                      {origin
                        ? km(origin, p).toFixed(1) + ' km straight-line'
                        : p.region || dest.name}
                    </small>
                    {gems && <small className="gem-reason">{gemInfo.get(p.id)?.reason}</small>}
                  </span>
                </button>
                <SaveButton id={p.id} saved={memories.get(p.id)?.saved} />
                {selected?.id === p.id && (
                  <Link className="row-details" to={'/place/' + p.id}>
                    View place details
                  </Link>
                )}
              </article>
            )
          })}
        </div>
        {!filtered.length && (
          <Empty title="No matching places">
            <button className="text-link" onClick={reset}>
              Clear filters
            </button>
          </Empty>
        )}
        {filtered.length > page && (
          <button className="more" onClick={() => setPage(page + 32)}>
            Load more places
          </button>
        )}
      </aside>
      {mode === 'map' && (
        <div className="explore-map">
          <Suspense fallback={<div className="empty">Opening map…</div>}>
            <MapView
              dest={dest}
              places={filtered}
              selected={selected?.id}
              onSelect={(id) => change('place', id)}
              onArea={setArea}
              onLocate={locate}
              origin={origin}
            />
          </Suspense>
          {selected && (
            <div className="map-drawer">
              <div className="drawer-image">
                <Picture id={selected.id} category={selected.category} />
              </div>
              <div>
                <small>{pretty(selected.category)}</small>
                <h3>
                  <Link to={'/place/' + selected.id}>{selected.name}</Link>
                </h3>
                <Link className="text-link" to={'/place/' + selected.id}>
                  View details
                </Link>
              </div>
              <button
                className="icon-btn"
                aria-label="Close place"
                onClick={() => change('place', '')}
              >
                <X size={17} />
              </button>
            </div>
          )}
        </div>
      )}
    </main>
  )
}
