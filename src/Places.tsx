import { useEffect, useMemo, useState } from 'react'
import { Link, useNavigate, useParams } from 'react-router-dom'
import {
  Bookmark,
  Check,
  Copy,
  Dice5,
  ExternalLink,
  MapPin,
  NotebookPen,
  Share2,
} from 'lucide-react'
import { collections, perform, useAtlas, useNotice } from './atlas'
import { db, useMemories, useTrips } from './db'
import { Button, Empty, PageHead, Picture, PlaceCard, SaveButton } from './components'
import { activity, asset, defaults, makeTrip, memory, pretty, type Memory } from './model'
import { km, slot } from './engine'
import { copyText } from './sharing'

export function PlaceDetails() {
  const { placeId = '' } = useParams()
  return <PlaceBody key={placeId} id={placeId} />
}
function PlaceBody({ id }: { id: string }) {
  const { lookup, destinationFor, byDestination } = useAtlas(),
    place = lookup.get(id),
    dest = destinationFor(id),
    memories = useMemories(),
    mem = memories.find((m) => m.id === id) ?? memory(id),
    trips = useTrips().filter((t) => t.destination === dest?.id),
    nav = useNavigate()
  const [trip, setTrip] = useState(''),
    [day, setDay] = useState(0),
    [note, setNote] = useState<string | null>(null),
    [group, setGroup] = useState<string | null>(null),
    [recordDate, setRecordDate] = useState(''),
    [distance, setDistance] = useState<number>()
  useEffect(() => {
    let live = true
    if (dest)
      fetch(asset('data/' + dest.id + '/metadata.json'))
        .then((r) => r.json())
        .then((m) => {
          if (live) setRecordDate(String(m.sourceUpdatedAt ?? '').slice(0, 10))
        })
        .catch(() => {})
    return () => {
      live = false
    }
  }, [dest])
  if (!place || !dest)
    return (
      <Empty title="Place unavailable">
        <Link to="/">Open the atlas</Link>
      </Empty>
    )
  const nearby = byDestination(dest.id)
      .filter((p) => p.id !== id)
      .sort((a, b) => km(place, a) - km(place, b))
      .slice(0, 3),
    chosen = trips.find((t) => t.id === trip)
  const edit = (fn: (m: Memory) => void, message?: string) =>
    perform(() => db.editMemory(id, fn), message)
  const add = () =>
    perform(async () => {
      if (chosen) {
        await db.editTrip(chosen.id, (t) => t.days[day].push(activity(id, slot(place))))
        nav('/trips/' + chosen.id)
      } else {
        const t = makeTrip(place.name + ' getaway', dest.id, { ...defaults, days: 1 })
        t.days[0].push(activity(id, slot(place)))
        await db.trips.add(t)
        nav('/trips/' + t.id)
      }
    })
  return (
    <main className="page">
      <Link className="crumb" to={'/explore/' + dest.id}>
        Explore {dest.name}
      </Link>
      <div className="detail-layout">
        <div className="detail-image">
          <Picture id={id} category={place.category} large />
        </div>
        <section>
          <PageHead kicker={pretty(place.category)} title={place.name}>
            {[place.locality, place.region, dest.name].filter(Boolean).join(' · ')}
          </PageHead>
          {place.description && <p className="lede">{place.description}</p>}
          <div className="chips wrap">
            {place.tags.map((tag) => (
              <Link
                className="chip"
                key={tag}
                to={'/explore/' + dest.id + '?tag=' + encodeURIComponent(tag)}
              >
                {pretty(tag)}
              </Link>
            ))}
          </div>
          <div className="actions">
            <Button
              onClick={() =>
                edit(
                  (m) => {
                    m.saved = !m.saved
                  },
                  mem.saved ? 'Removed from saved places' : 'Place saved',
                )
              }
            >
              <Bookmark size={17} fill={mem.saved ? 'currentColor' : 'none'} />
              {mem.saved ? 'Saved' : 'Save place'}
            </Button>
            <Button
              tone="quiet"
              onClick={() =>
                edit((m) => {
                  m.status = m.status === 'Visited' ? 'Want to visit' : 'Visited'
                }, 'Visit status updated')
              }
            >
              <Check size={17} />
              {mem.status === 'Visited' ? 'Visited' : 'Mark visited'}
            </Button>
          </div>
          <div className="actions">
            <Link className="text-link" to={'/explore/' + dest.id + '?place=' + id}>
              <MapPin size={16} />
              Show on map
            </Link>
            <button
              className="text-link"
              onClick={() => perform(() => copyText(location.href), 'Place link ready to share')}
            >
              <Share2 size={16} />
              Share
            </button>
          </div>
        </section>
      </div>
      <div className="two-col">
        <section className="panel">
          <h2>Field notes</h2>
          <dl className="facts">
            <dt>Hours</dt>
            <dd>{place.openingHours || 'Unlisted'}</dd>
            <dt>Entry cost</dt>
            <dd>
              {place.fee === 'no'
                ? 'No fee recorded'
                : place.fee === 'yes'
                  ? 'Fee applies · amount unlisted'
                  : 'Unlisted'}
            </dd>
            <dt>Visit duration</dt>
            <dd>
              {place.duration ? place.duration + ' minutes' : 'Unlisted · planner allows 60 min'}
            </dd>
            <dt>Wheelchair access</dt>
            <dd>{place.wheelchair ? pretty(place.wheelchair) : 'Unlisted'}</dd>
            <dt>Coordinates</dt>
            <dd>
              {place.lat.toFixed(5)}, {place.lon.toFixed(5)}{' '}
              <button
                className="plain"
                aria-label="Copy coordinates"
                onClick={() =>
                  perform(() => copyText(place.lat + ', ' + place.lon), 'Coordinates copied')
                }
              >
                <Copy size={14} />
              </button>
            </dd>
          </dl>
          <div className="actions">
            <a
              className="text-link"
              href={
                'https://www.openstreetmap.org/directions?route=;' + place.lat + ',' + place.lon
              }
              target="_blank"
              rel="noreferrer"
            >
              Directions <ExternalLink size={15} />
            </a>
            <button
              className="text-link"
              onClick={() => {
                if (!navigator.geolocation) {
                  useNotice.getState().notify('Geolocation unavailable')
                  return
                }
                navigator.geolocation.getCurrentPosition(
                  (p) =>
                    setDistance(km(place, { lat: p.coords.latitude, lon: p.coords.longitude })),
                  () =>
                    useNotice
                      .getState()
                      .notify('Location unavailable. Choose a starting place in Explore.'),
                )
              }}
            >
              {distance === undefined
                ? 'Distance from me'
                : distance.toFixed(1) + ' km straight-line'}
            </button>
          </div>
          <p className="small">
            <a href={place.source} target="_blank" rel="noreferrer">
              OpenStreetMap source
            </a>
            {recordDate && ' · ' + recordDate}
            {place.editorialSource && (
              <>
                {' '}
                ·{' '}
                <a href={place.editorialSource} target="_blank" rel="noreferrer">
                  Travel reference
                </a>
              </>
            )}
          </p>
        </section>
        <section className="panel">
          <h2>Your journal</h2>
          <div className="form-grid">
            <label>
              Trip
              <select
                value={trip}
                onChange={(e) => {
                  setTrip(e.target.value)
                  setDay(0)
                }}
              >
                <option value="">New trip</option>
                {trips.map((t) => (
                  <option key={t.id} value={t.id}>
                    {t.name}
                  </option>
                ))}
              </select>
            </label>
            {chosen && (
              <label>
                Day
                <select value={day} onChange={(e) => setDay(Number(e.target.value))}>
                  {chosen.days.map((_, i) => (
                    <option key={i} value={i}>
                      Day {i + 1}
                    </option>
                  ))}
                </select>
              </label>
            )}
          </div>
          <button className="text-link" onClick={add}>
            <NotebookPen size={16} />
            {chosen ? 'Add to trip' : 'Create trip with this place'}
          </button>
          <label>
            Visit status
            <select
              value={mem.status}
              onChange={(e) =>
                edit((m) => {
                  m.status = e.target.value as Memory['status']
                })
              }
            >
              {['Want to visit', 'Planned', 'Visited', 'Skipped'].map((s) => (
                <option key={s}>{s}</option>
              ))}
            </select>
          </label>
          <label>
            Collection
            <input
              value={group ?? mem.collection}
              placeholder="Name your collection"
              onChange={(e) => setGroup(e.target.value)}
              onBlur={() => {
                if (group !== null)
                  edit((m) => {
                    m.collection = group.trim()
                    if (m.collection) m.saved = true
                  })
              }}
            />
          </label>
          <label>
            Personal notes
            <textarea
              value={note ?? mem.note}
              onChange={(e) => setNote(e.target.value)}
              onBlur={() => {
                if (note !== null)
                  edit((m) => {
                    m.note = note
                  })
              }}
            />
          </label>
          <button
            className="text-link"
            onClick={() =>
              edit((m) => {
                m.note = note ?? mem.note
                m.collection = (group ?? mem.collection).trim()
                if (m.collection) m.saved = true
              }, 'Journal saved')
            }
          >
            Save journal
          </button>
        </section>
      </div>
      <section className="section">
        <div className="section-heading">
          <h2>
            Close <em>by.</em>
          </h2>
        </div>
        <div className="card-grid">
          {nearby.map((p) => (
            <PlaceCard key={p.id} place={p} saved={memories.find((m) => m.id === p.id)?.saved} />
          ))}
        </div>
      </section>
    </main>
  )
}

export function Saved() {
  const { lookup } = useAtlas(),
    memories = useMemories(),
    [group, setGroup] = useState(''),
    [status, setStatus] = useState('')
  const saved = memories.filter((m) => m.saved),
    shown = saved.filter(
      (m) => (!group || m.collection === group) && (!status || m.status === status),
    )
  return (
    <main className="page">
      <PageHead kicker="Personal atlas" title="Saved places.">
        Your bookmarks, collections and places you’ve visited.
      </PageHead>
      <div className="toolbar">
        <label>
          Collection
          <select value={group} onChange={(e) => setGroup(e.target.value)}>
            <option value="">All collections</option>
            {[...new Set(saved.map((m) => m.collection).filter(Boolean))].map((g) => (
              <option key={g}>{g}</option>
            ))}
          </select>
        </label>
        <label>
          Visit status
          <select value={status} onChange={(e) => setStatus(e.target.value)}>
            <option value="">All statuses</option>
            {['Want to visit', 'Planned', 'Visited', 'Skipped'].map((s) => (
              <option key={s}>{s}</option>
            ))}
          </select>
        </label>
      </div>
      <div className="card-grid">
        {shown.map((m) => {
          const p = lookup.get(m.id)
          return p && <PlaceCard key={p.id} place={p} saved />
        })}
      </div>
      {!shown.length && (
        <Empty
          title={saved.length ? 'No matching saved places' : 'Your journal starts with a place.'}
        >
          <Link to="/explore/goa" className="text-link">
            Explore the atlas
          </Link>
        </Empty>
      )}
    </main>
  )
}

export function Surprise() {
  const { places } = useAtlas(),
    [category, setCategory] = useState(''),
    [time, setTime] = useState(90),
    [index, setIndex] = useState(0),
    mem = useMemories(),
    [skip, setSkip] = useState(true)
  const list = useMemo(
    () =>
      places.filter(
        (p) =>
          (!category || p.category === category) &&
          slot(p) <= time &&
          (!skip || !mem.some((m) => m.id === p.id && m.status === 'Visited')),
      ),
    [places, category, time, mem, skip],
  )
  const preferred = list.filter((p) => p.description || collections.some((c) => c.cover === p.id)),
    pool = preferred.length ? preferred : list,
    p = pool[index % Math.max(1, pool.length)]
  return (
    <main className="page">
      <PageHead kicker="Spontaneous discovery" title="Surprise me.">
        Find a stop that fits your interests and available time.
      </PageHead>
      <div className="toolbar">
        <label>
          Interest
          <select
            value={category}
            onChange={(e) => {
              setCategory(e.target.value)
              setIndex(0)
            }}
          >
            <option value="">Anything</option>
            {[...new Set(places.map((p) => p.category))].sort().map((c) => (
              <option value={c} key={c}>
                {pretty(c)}
              </option>
            ))}
          </select>
        </label>
        <label>
          Time available
          <select value={time} onChange={(e) => setTime(+e.target.value)}>
            {[30, 60, 90, 120, 180].map((n) => (
              <option value={n} key={n}>
                {n} minutes
              </option>
            ))}
          </select>
        </label>
        <label className="inline">
          <input type="checkbox" checked={skip} onChange={(e) => setSkip(e.target.checked)} />
          Skip visited places
        </label>
      </div>
      {p ? (
        <div className="detail-layout">
          <div className="detail-image">
            <Picture id={p.id} category={p.category} large />
          </div>
          <div>
            <span className="eyebrow">
              {pretty(p.category)} · {p.region}
            </span>
            <h2>{p.name}</h2>
            <p>{p.description}</p>
            <p>
              {category ? 'Matches your ' + pretty(category).toLowerCase() + ' interest. ' : ''}
              {collections.some((c) => c.cover === p.id) ? 'Featured in a Roam collection. ' : ''}
              Fits a {slot(p)}-minute planning slot.
            </p>
            <div className="actions">
              <Button asChild>
                <Link to={'/place/' + p.id}>Open place</Link>
              </Button>
              <SaveButton id={p.id} saved={mem.find((m) => m.id === p.id)?.saved} />
              {pool.length > 1 && (
                <button
                  className="text-link"
                  onClick={() =>
                    setIndex((i) => i + 1 + Math.floor(Math.random() * (pool.length - 1)))
                  }
                >
                  <Dice5 size={18} />
                  Try another
                </button>
              )}
            </div>
          </div>
        </div>
      ) : (
        <Empty title="No matching stops">
          <p>Try a longer visit or a different interest.</p>
        </Empty>
      )}
    </main>
  )
}
