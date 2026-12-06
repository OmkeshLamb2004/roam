import { useState } from 'react'
import { Link, useNavigate, useSearchParams } from 'react-router-dom'
import { BookOpen, Compass, PenLine } from 'lucide-react'
import { collections, perform, templates, useAtlas } from './atlas'
import { db } from './db'
import { Button, PageHead, Picture } from './components'
import { defaults, makeTrip, pretty, settingsSchema, type Options } from './model'
import { routeIds } from './editorial'
import { activity } from './model'
import { generate, slot, toMinutes } from './engine'
export function Itineraries() {
  const { editorial, lookup, destinations } = useAtlas(),
    nav = useNavigate(),
    dest = destinations[0],
    routes = editorial.get(dest.id)?.routes ?? []
  const copyRoute = (id: string) =>
    perform(async () => {
      const route = routes.find((r) => r.id === id)
      if (!route) return
      const trip = makeTrip(route.title, dest.id, {
        ...defaults,
        days: route.days.length,
        interests: route.tags,
      })
      trip.days = route.days.map((day) =>
        day.placeIds.map((id) => activity(id, slot(lookup.get(id)!))),
      )
      await db.trips.add(trip)
      nav('/trips/' + trip.id)
    })
  return (
    <main className="page">
      <PageHead kicker="The route collection" title="Itineraries.">
        Start with a route, then make each day your own.
      </PageHead>
      <div className="actions">
        <Button asChild>
          <Link to="/planner">
            <PenLine size={17} />
            Build my itinerary
          </Link>
        </Button>
      </div>
      <div className="card-grid section">
        {templates.map((t, i) => (
          <article className="collection-card" key={t.name}>
            <Link to={'/planner?template=' + i}>
              <div className="card-image">
                <Picture id={t.cover} />
                <span className="image-label">
                  {t.days} {t.days === 1 ? 'day' : 'days'}
                </span>
              </div>
              <div className="card-copy">
                <span className="eyebrow">{t.region || 'Goa'}</span>
                <h3>{t.name}</h3>
                <p>
                  {routes.find((r) => r.id === routeIds[i])?.description ??
                    t.interests.map(pretty).join(' · ')}
                </p>
              </div>
            </Link>
            {routes.some((r) => r.id === routeIds[i]) && (
              <button className="text-link" onClick={() => copyRoute(routeIds[i])}>
                Copy route to my trips
              </button>
            )}
          </article>
        ))}
      </div>
    </main>
  )
}
export function Planner() {
  const { destinations, byDestination, editorial } = useAtlas(),
    [params] = useSearchParams(),
    nav = useNavigate(),
    template = params.has('template') ? templates[Number(params.get('template'))] : undefined,
    collection = collections.find((c) => c.key === params.get('collection')),
    group = editorial
      .get(destinations[0].id)
      ?.groups.find((g) => g.id === params.get('collection')),
    route = editorial
      .get(destinations[0].id)
      ?.routes.find((r) => r.id === routeIds[Number(params.get('template'))])
  const [dest, setDest] = useState(destinations[0].id),
    list = byDestination(dest),
    [name, setName] = useState(template?.name ?? 'My Goa journal'),
    [o, setO] = useState<Options>({
      ...defaults,
      days: template?.days ?? defaults.days,
      region: template?.region ?? '',
      interests: template?.interests ?? group?.tags ?? collection?.categories ?? [],
      mandatory:
        template && route
          ? route.days.flatMap((d) => d.placeIds)
          : (group?.placeIds ?? (collection ? [collection.cover] : [])),
    }),
    [busy, setBusy] = useState(false)
  function field<K extends keyof Options>(key: K, value: Options[K]) {
    setO((v) => ({ ...v, [key]: value }))
  }
  async function create(e: React.FormEvent) {
    e.preventDefault()
    if (busy) return
    setBusy(true)
    await perform(async () => {
      const config = settingsSchema.parse(o)
      if (toMinutes(config.start) >= toMinutes(config.end))
        throw new Error('The day must end after it starts.')
      if (config.mandatory.some((id) => config.excluded.includes(id)))
        throw new Error('A place cannot be both mandatory and excluded.')
      const t = makeTrip(name.trim(), dest, config)
      Object.assign(t, generate(list, config))
      await db.trips.add(t)
      nav('/trips/' + t.id)
    })
    setBusy(false)
  }
  return (
    <main className="page">
      <PageHead kicker="Your personal journal" title="Plan a journey.">
        Choose your pace, interests and starting point. You can edit every stop.
      </PageHead>
      <div className="planner-layout">
        <form className="panel plan-form" onSubmit={create}>
          <h2>Trip details</h2>
          <div className="form-grid">
            <label>
              Trip name
              <input
                maxLength={160}
                required
                pattern=".*\S.*"
                value={name}
                onChange={(e) => setName(e.target.value)}
              />
            </label>
            <label>
              Destination
              <select
                value={dest}
                onChange={(e) => {
                  setDest(e.target.value)
                  setO({ ...defaults })
                }}
              >
                {destinations.map((d) => (
                  <option key={d.id} value={d.id}>
                    {d.name}
                  </option>
                ))}
              </select>
            </label>
            <label>
              Days
              <input
                type="number"
                required
                min="1"
                max="30"
                value={o.days || ''}
                onChange={(e) => field('days', Number(e.target.value))}
              />
            </label>
            <label>
              Travellers
              <input
                type="number"
                required
                min="1"
                max="100"
                value={o.travellers || ''}
                onChange={(e) => field('travellers', Number(e.target.value))}
              />
            </label>
            <label>
              Start date (optional)
              <input type="date" value={o.date} onChange={(e) => field('date', e.target.value)} />
            </label>
            <label>
              End date (optional)
              <input
                type="date"
                disabled={!o.date}
                min={o.date || undefined}
                value={
                  o.date && o.days
                    ? new Date(Date.parse(o.date + 'T00:00:00Z') + (o.days - 1) * 86400000)
                        .toISOString()
                        .slice(0, 10)
                    : ''
                }
                onChange={(e) => {
                  const delta =
                    Math.round(
                      (Date.parse(e.target.value + 'T00:00:00Z') -
                        Date.parse(o.date + 'T00:00:00Z')) /
                        86400000,
                    ) + 1
                  if (delta >= 1 && delta <= 30) field('days', delta)
                }}
                max={
                  o.date
                    ? new Date(Date.parse(o.date + 'T00:00:00Z') + 29 * 86400000)
                        .toISOString()
                        .slice(0, 10)
                    : undefined
                }
              />
            </label>
            <label>
              Budget per person (₹)
              <input
                type="number"
                min="0"
                step=".01"
                placeholder="Flexible"
                value={o.budget || ''}
                onChange={(e) => field('budget', +e.target.value)}
              />
            </label>
            <label>
              Daily start
              <input
                required
                type="time"
                value={o.start}
                onChange={(e) => field('start', e.target.value)}
              />
            </label>
            <label>
              Daily end
              <input
                required
                type="time"
                value={o.end}
                onChange={(e) => field('end', e.target.value)}
              />
            </label>
          </div>
          <h2>Travel preferences</h2>
          <label>Travel pace</label>
          <div className="chips">
            {(['Relaxed', 'Balanced', 'Packed'] as const).map((s) => (
              <button
                type="button"
                key={s}
                aria-pressed={o.pace === s}
                className={'chip ' + (o.pace === s ? 'active' : '')}
                onClick={() => field('pace', s)}
              >
                {s}
              </button>
            ))}
          </div>
          <div className="form-grid">
            <label>
              Travel style
              <select value={o.style} onChange={(e) => field('style', e.target.value)}>
                {[
                  'Independent',
                  'Adventure',
                  'Party',
                  'Romantic',
                  'Family',
                  'Budget',
                  'Photography',
                  'Culture and heritage',
                ].map((s) => (
                  <option key={s}>{s}</option>
                ))}
              </select>
            </label>
            <label>
              Transport
              <select
                value={o.transport}
                onChange={(e) => field('transport', e.target.value as Options['transport'])}
              >
                {['Motor vehicle', 'Bicycle', 'Walking'].map((s) => (
                  <option key={s}>{s}</option>
                ))}
              </select>
            </label>
            <label>
              Region
              <select value={o.region} onChange={(e) => field('region', e.target.value)}>
                <option value="">All regions</option>
                {[...new Set(list.map((p) => p.region).filter(Boolean))].map((s) => (
                  <option key={s} value={s!}>
                    {s}
                  </option>
                ))}
              </select>
            </label>
            <label>
              Starting location
              <select value={o.origin} onChange={(e) => field('origin', e.target.value)}>
                <option value="">First scheduled stop</option>
                {list.map((p) => (
                  <option key={p.id} value={p.id}>
                    {p.name}
                  </option>
                ))}
              </select>
            </label>
          </div>
          <label>Interests</label>
          <div className="chips wrap">
            {[...new Set(list.map((p) => p.category))].sort().map((c) => (
              <button
                className={'chip ' + (o.interests.includes(c) ? 'active' : '')}
                aria-pressed={o.interests.includes(c)}
                type="button"
                key={c}
                onClick={() =>
                  field(
                    'interests',
                    o.interests.includes(c)
                      ? o.interests.filter((x) => x !== c)
                      : [...o.interests, c],
                  )
                }
              >
                {pretty(c)}
              </button>
            ))}
          </div>
          <details>
            <summary>Must-see places & exclusions</summary>
            {(['mandatory', 'excluded'] as const).map((k) => (
              <label key={k}>
                {k === 'mandatory' ? 'Must-see places' : 'Exclude places'}
                <select
                  value=""
                  onChange={(e) => {
                    if (e.target.value && !o[k].includes(e.target.value))
                      field(k, [...o[k], e.target.value])
                  }}
                >
                  <option value="">Select a place</option>
                  {list.map((p) => (
                    <option value={p.id} key={p.id}>
                      {p.name}
                    </option>
                  ))}
                </select>
                <span className="chips wrap">
                  {o[k].map((id) => (
                    <button
                      className="chip"
                      type="button"
                      key={id}
                      onClick={() =>
                        field(
                          k,
                          o[k].filter((x) => x !== id),
                        )
                      }
                    >
                      {list.find((p) => p.id === id)?.name} ×
                    </button>
                  ))}
                </span>
              </label>
            ))}
          </details>
          <Button disabled={busy} type="submit">
            <Compass size={17} />
            {busy ? 'Preparing itinerary…' : 'Generate itinerary'}
          </Button>
        </form>
        <aside className="planner-aside">
          <Picture id={template?.cover ?? collections[0].cover} large />
          <div>
            <BookOpen size={25} />
            <h2>Your travel journal</h2>
            <p>
              {o.days} {o.days === 1 ? 'day' : 'days'} · {o.travellers}{' '}
              {o.travellers === 1 ? 'traveller' : 'travellers'} · {o.pace} pace
            </p>
            <p>
              Transfer times use straight-line distance and an assumed speed. An unlisted visit gets
              a 60-minute planning slot. Days allow a 30-minute break after every two stops.
            </p>
          </div>
        </aside>
      </div>
    </main>
  )
}
