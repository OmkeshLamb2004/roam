import { lazy, Suspense, useMemo, useRef, useState } from 'react'
import { Link, useNavigate, useParams, useSearchParams } from 'react-router-dom'
import { useLiveQuery } from 'dexie-react-hooks'
import {
  ArrowDown,
  ArrowUp,
  BookOpen,
  Check,
  Copy,
  GripVertical,
  Lock,
  Map as MapIcon,
  Plus,
  Trash2,
  Unlock,
  Upload,
} from 'lucide-react'
import { db, useTrips } from './db'
import { perform, useAtlas } from './atlas'
import { Button, Empty, PageHead } from './components'
import { activity, currency, meta, pretty, type Activity, type Trip } from './model'
import { clock, generate, progress, schedule, score, slot, totals, toMinutes } from './engine'
import { copyText, decodeTrip, exportTrip, importTrip, readJson, shareUrl } from './sharing'
const MapView = lazy(() => import('./MapView'))
export function Trips() {
  const trips = useTrips(),
    { destinations, byDestination } = useAtlas(),
    [params] = useSearchParams(),
    nav = useNavigate(),
    file = useRef<HTMLInputElement>(null)
  const add = async (data: unknown) => {
    const d = destinations.find((d) => d.id === (data as Trip)?.destination)
    if (!d) throw Error('Unknown destination in trip file.')
    const t = importTrip(data, new Set(byDestination(d.id).map((p) => p.id)), d.id)
    await db.trips.add(t)
    nav('/trips/' + t.id)
  }
  return (
    <main className="page">
      <PageHead kicker="Personal travel journal" title="My trips.">
        Your itineraries, checklists and expenses live on this device.
      </PageHead>
      <div className="actions">
        <Button asChild>
          <Link to="/planner">
            <Plus size={17} />
            Create a trip
          </Link>
        </Button>
        <Button tone="quiet" onClick={() => file.current?.click()}>
          <Upload size={17} />
          Import trip JSON
        </Button>
        <input
          aria-label="Import trip file"
          ref={file}
          hidden
          type="file"
          accept=".json"
          onChange={(e) => {
            const f = e.target.files?.[0]
            e.target.value = ''
            if (f) perform(async () => add(await readJson(f)))
          }}
        />
      </div>
      {params.get('share') && (
        <div className="panel">
          <h2>Shared itinerary</h2>
          <p>Import a personal copy to this device.</p>
          <Button onClick={() => perform(async () => add(decodeTrip(params.get('share')!)))}>
            Import shared itinerary
          </Button>
        </div>
      )}
      {!trips.length ? (
        <Empty title="Your first journey starts here.">
          <Link to="/itineraries" className="text-link">
            Browse itineraries
          </Link>
        </Empty>
      ) : (
        <div className="trip-cards">
          {trips.map((t) => {
            const done = progress(t.days)
            return (
              <article className="panel trip-preview" key={t.id}>
                <BookOpen />
                <div>
                  <span className="eyebrow">
                    {pretty(t.destination)} · {t.days.length} days
                  </span>
                  <h2>
                    <Link to={'/trips/' + t.id}>{t.name}</Link>
                  </h2>
                  <small>
                    {done.done} of {done.total} stops complete
                  </small>
                  <progress value={done.percent} max={100} />
                </div>
                <Link className="text-link" to={'/trips/' + t.id}>
                  Open trip
                </Link>
              </article>
            )
          })}
        </div>
      )}
    </main>
  )
}
export function TripPage() {
  const { tripId = '' } = useParams()
  const trip = useLiveQuery(() => db.trips.get(tripId).then((t) => t ?? null), [tripId])
  if (trip === undefined) return <div className="empty">Opening journal…</div>
  if (!trip)
    return (
      <Empty title="Trip unavailable">
        <Link to="/trips">My trips</Link>
      </Empty>
    )
  return <Workspace key={tripId} t={trip} />
}
function Workspace({ t }: { t: Trip }) {
  const { byDestination, lookup, destinations } = useAtlas(),
    nav = useNavigate(),
    list = byDestination(t.destination),
    dest = destinations.find((d) => d.id === t.destination)!,
    [day, setDay] = useState(0),
    [tab, setTab] = useState('Itinerary'),
    [showMap, setShowMap] = useState(false),
    [adding, setAdding] = useState(''),
    drag = useRef<string>(),
    [format, setFormat] = useState('json')
  const d = t.days[Math.min(day, t.days.length - 1)],
    computed = schedule(d, lookup, t.options),
    pct = progress(t.days),
    mapPoints = useMemo(() => d.flatMap((a) => lookup.get(a.placeId) ?? []), [d, lookup])
  const edit = (action: (next: Trip) => void, msg?: string) =>
    perform(() => db.editTrip(t.id, action), msg)
  const changeStop = (id: string, change: (a: Activity) => void) =>
    edit((n) => {
      const a = n.days.flat().find((x) => x.id === id)
      if (a) {
        change(a)
        a.updatedAt = new Date().toISOString()
      }
    })
  const reorder = (id: string, to: number) =>
    edit((n) => {
      const target = n.days[day],
        index = target.findIndex((x) => x.id === id)
      if (index < 0 || to < 0 || to >= target.length) return
      target.splice(to, 0, target.splice(index, 1)[0])
    })
  const remove = (id: string) => {
    if (confirm('Remove this stop from the itinerary?'))
      edit((n) => {
        n.days[day] = n.days[day].filter((x) => x.id !== id)
      })
  }
  function refresh(all: boolean) {
    edit((n) => {
      const targets = all ? n.days.map((_, i) => i) : [day],
        reserved = n.days
          .flatMap((a, i) => (targets.includes(i) ? a.filter((x) => x.locked) : a))
          .map((a) => a.placeId)
      const warnings: string[] = []
      for (const i of targets) {
        const locked = n.days[i].filter((a) => a.locked),
          rest = generate(list, {
            ...n.options,
            days: 1,
            mandatory: [],
            excluded: [...n.options.excluded, ...reserved],
          }).days[0]
        const cap = { Relaxed: 2, Balanced: 3, Packed: 5 }[n.options.pace]
        const next = [...locked]
        for (const a of rest) {
          if (next.length >= cap) break
          if (!schedule([...next, a], lookup, n.options).some((s) => s.conflict)) {
            next.push(a)
            reserved.push(a.placeId)
          }
        }
        n.days[i] = next
        if (schedule(next, lookup, n.options).some((x) => x.conflict))
          warnings.push('Day ' + (i + 1) + ' has a time conflict with a locked stop.')
      }
      for (const id of n.options.mandatory)
        if (!n.days.flat().some((a) => a.placeId === id))
          warnings.push((lookup.get(id)?.name ?? id) + ' is unscheduled.')
      n.warnings = warnings
    }, 'Itinerary regenerated')
  }
  const copy = () =>
    perform(async () => {
      const n = { ...structuredClone(t), ...meta(), name: t.name + ' (copy)' }
      await db.trips.add(n)
      nav('/trips/' + n.id)
    })
  const del = () => {
    if (confirm('Delete this trip and its checklist and expenses?'))
      perform(async () => {
        await db.trips.delete(t.id)
        nav('/trips')
      })
  }
  return (
    <main className="page workspace">
      <Link className="crumb" to="/trips">
        My trips
      </Link>
      <PageHead
        kicker={
          pretty(t.destination) +
          ' · ' +
          t.days.length +
          ' days · ' +
          t.options.travellers +
          ' traveller' +
          (t.options.travellers === 1 ? '' : 's')
        }
        title={t.name}
      >
        {t.options.date ? 'Starts ' + t.options.date + ' · ' : ''}
        {pct.done} of {pct.total} stops completed
      </PageHead>
      <progress className="trip-progress" value={pct.percent} max={100} />
      <nav aria-label="Trip sections" className="tabs">
        {['Itinerary', 'Checklist', 'Budget', 'Trip settings'].map((k) => (
          <button className={k === tab ? 'active' : ''} key={k} onClick={() => setTab(k)}>
            {k}
          </button>
        ))}
      </nav>
      {tab === 'Itinerary' && (
        <>
          <div className="toolbar day-toolbar">
            <div className="chips wrap">
              {t.days.map((_, i) => (
                <button
                  className={'chip ' + (day === i ? 'active' : '')}
                  key={i}
                  onClick={() => setDay(i)}
                >
                  Day {i + 1}
                </button>
              ))}
            </div>
            <button className="text-link" onClick={() => setShowMap(!showMap)}>
              <MapIcon size={16} />
              {showMap ? 'Hide map' : 'View day on map'}
            </button>
          </div>
          {showMap && (
            <div className="daymap">
              <Suspense fallback="Opening map…">
                <MapView
                  dest={dest}
                  places={mapPoints}
                  route
                  onSelect={(id) => nav('/place/' + id)}
                />
              </Suspense>
              <small>
                Dashed lines connect stops in itinerary order. Distances are straight-line
                estimates.
              </small>
            </div>
          )}
          <div className="section-heading">
            <div>
              <span className="eyebrow">Day {day + 1}</span>
              <h2>Daily itinerary</h2>
            </div>
            <details className="day-actions">
              <summary>Day actions</summary>
              <button onClick={() => refresh(false)}>Regenerate day</button>
              <button
                disabled={t.days.length >= 30}
                onClick={() =>
                  edit((n) => {
                    n.days.push(n.days[day].map((a) => ({ ...a, ...meta() })))
                    n.options.days = n.days.length
                  }, 'Day duplicated')
                }
              >
                Duplicate day
              </button>
            </details>
          </div>
          {t.warnings.length > 0 && (
            <div className="notice-inline">
              {t.warnings.map((s) => (
                <p key={s}>{s}</p>
              ))}
            </div>
          )}
          {!d.length && (
            <Empty title="A day to fill">
              <p>Add your first stop below.</p>
            </Empty>
          )}
          <ol className="timeline">
            {d.map((a, i) => {
              const p = lookup.get(a.placeId),
                s = computed[i]
              return (
                <li
                  key={a.id}
                  draggable
                  onDragStart={() => (drag.current = a.id)}
                  onDragOver={(e) => e.preventDefault()}
                  onDrop={(e) => {
                    e.preventDefault()
                    if (drag.current) reorder(drag.current, i)
                    drag.current = undefined
                  }}
                >
                  <div className="time">
                    {clock(s.start)}
                    <small>{clock(s.end)}</small>
                  </div>
                  <div className="stop">
                    <div className="stop-top">
                      <div>
                        <small>
                          {s.transfer} min transfer estimate
                          {s.rest ? ' · ' + s.rest + ' min break' : ''}
                        </small>
                        <h3>
                          <Link to={'/place/' + a.placeId}>{p?.name ?? 'Unavailable place'}</Link>
                        </h3>
                        <small>
                          {pretty(p?.category ?? 'Place')} · {a.minutes} min ·{' '}
                          {p?.fee === 'no' ? 'No entry fee recorded' : 'Cost unlisted'}
                        </small>
                      </div>
                      <button
                        className={'icon-btn ' + (a.status === 'Completed' ? 'on' : '')}
                        aria-label={
                          a.status === 'Completed' ? 'Mark incomplete' : 'Complete activity'
                        }
                        aria-pressed={a.status === 'Completed'}
                        onClick={() =>
                          changeStop(a.id, (x) => {
                            x.status = x.status === 'Completed' ? 'Planned' : 'Completed'
                          })
                        }
                      >
                        <Check size={18} />
                      </button>
                    </div>
                    {s.conflict && (
                      <p className="notice-inline">This stop ends after the daily finish time.</p>
                    )}
                    <details>
                      <summary>Edit stop</summary>
                      <div className="form-grid">
                        <label>
                          Visit minutes
                          <input
                            type="number"
                            min="5"
                            max="1440"
                            defaultValue={a.minutes}
                            key={a.minutes}
                            onBlur={(e) => {
                              const v = +e.target.value
                              if (Number.isInteger(v) && v >= 5 && v <= 1440)
                                changeStop(a.id, (x) => {
                                  x.minutes = v
                                })
                            }}
                          />
                        </label>
                        <label>
                          Status
                          <select
                            value={a.status}
                            onChange={(e) =>
                              changeStop(a.id, (x) => {
                                x.status = e.target.value as Activity['status']
                              })
                            }
                          >
                            {['Planned', 'Completed', 'Skipped'].map((q) => (
                              <option key={q}>{q}</option>
                            ))}
                          </select>
                        </label>
                        <label>
                          Move to day
                          <select
                            value={day}
                            onChange={(e) => {
                              const j = +e.target.value
                              edit((n) => {
                                const from = n.days[day],
                                  pos = from.findIndex((x) => x.id === a.id)
                                if (pos >= 0) n.days[j].push(from.splice(pos, 1)[0])
                              })
                            }}
                          >
                            {t.days.map((_, j) => (
                              <option key={j} value={j}>
                                Day {j + 1}
                              </option>
                            ))}
                          </select>
                        </label>
                        <label>
                          Activity notes
                          <textarea
                            defaultValue={a.note}
                            onBlur={(e) =>
                              changeStop(a.id, (x) => {
                                x.note = e.target.value
                              })
                            }
                          />
                        </label>
                      </div>
                      <div className="actions">
                        <button
                          className="chip"
                          onClick={() =>
                            changeStop(a.id, (x) => {
                              x.locked = !x.locked
                            })
                          }
                        >
                          {a.locked ? <Lock size={16} /> : <Unlock size={16} />}{' '}
                          {a.locked ? 'Locked' : 'Lock stop'}
                        </button>
                        <button
                          className="chip"
                          disabled={a.locked}
                          onClick={() => {
                            const used = new Set([
                              ...t.days.flat().map((x) => x.placeId),
                              ...t.options.excluded,
                            ])
                            const candidates = list
                              .filter(
                                (p) =>
                                  !used.has(p.id) &&
                                  (!t.options.region || p.region === t.options.region),
                              )
                              .sort((a, b) => score(b, t.options) - score(a, t.options))
                            if (candidates[0])
                              changeStop(a.id, (x) => {
                                x.placeId = candidates[0].id
                                x.minutes = slot(candidates[0])
                                x.status = 'Planned'
                                x.note = ''
                              })
                          }}
                        >
                          Replace stop
                        </button>
                        <button className="chip" onClick={() => remove(a.id)}>
                          <Trash2 size={15} />
                          Remove
                        </button>
                      </div>
                    </details>
                    <div className="stop-tools">
                      <GripVertical size={15} />
                      <button
                        aria-label="Move stop up"
                        disabled={!i}
                        onClick={() => reorder(a.id, i - 1)}
                      >
                        <ArrowUp size={15} />
                      </button>
                      <button
                        aria-label="Move stop down"
                        disabled={i === d.length - 1}
                        onClick={() => reorder(a.id, i + 1)}
                      >
                        <ArrowDown size={15} />
                      </button>
                    </div>
                  </div>
                </li>
              )
            })}
          </ol>
          <form
            className="inline-form panel"
            onSubmit={(e) => {
              e.preventDefault()
              if (adding) {
                edit((n) => {
                  n.days[day].push(activity(adding, slot(lookup.get(adding)!)))
                })
                setAdding('')
              }
            }}
          >
            <label>
              Add a place
              <select required value={adding} onChange={(e) => setAdding(e.target.value)}>
                <option value="">Choose a stop</option>
                {list.map((p) => (
                  <option key={p.id} value={p.id}>
                    {p.name}
                  </option>
                ))}
              </select>
            </label>
            <Button>
              <Plus size={16} />
              Add stop
            </Button>
          </form>
        </>
      )}
      {tab === 'Checklist' && <Checklist t={t} edit={edit} />}
      {tab === 'Budget' && <Budget t={t} edit={edit} />}
      {tab === 'Trip settings' && (
        <section className="panel">
          <h2>Journal settings</h2>
          <form
            onSubmit={(e) => {
              e.preventDefault()
              const v = new FormData(e.currentTarget),
                start = String(v.get('start')),
                end = String(v.get('end'))
              if (toMinutes(start) >= toMinutes(end)) {
                perform(async () => {
                  throw Error('Choose an end time after the start.')
                })
                return
              }
              edit((n) => {
                n.name = String(v.get('name')).trim()
                n.notes = String(v.get('notes'))
                n.options.date = String(v.get('date'))
                n.options.start = start
                n.options.end = end
                n.options.budget = Number(v.get('budget'))
                n.options.travellers = Number(v.get('travellers'))
              }, 'Trip updated')
            }}
          >
            <div className="form-grid">
              <label>
                Trip name
                <input name="name" required defaultValue={t.name} maxLength={160} />
              </label>
              <label>
                Start date
                <input type="date" name="date" defaultValue={t.options.date} />
              </label>
              <label>
                Start time
                <input type="time" name="start" required defaultValue={t.options.start} />
              </label>
              <label>
                End time
                <input type="time" name="end" required defaultValue={t.options.end} />
              </label>
              <label>
                Budget per person (₹)
                <input
                  type="number"
                  min="0"
                  step=".01"
                  name="budget"
                  defaultValue={t.options.budget}
                />
              </label>
              <label>
                Travellers
                <input
                  type="number"
                  min="1"
                  max="100"
                  required
                  name="travellers"
                  defaultValue={t.options.travellers}
                />
              </label>
            </div>
            <label>
              Trip notes
              <textarea name="notes" defaultValue={t.notes} />
            </label>
            <Button>Save changes</Button>
          </form>
          <div className="actions second-line">
            <button className="chip" onClick={() => refresh(true)}>
              Regenerate itinerary
            </button>
            <button className="chip" onClick={copy}>
              <Copy size={15} />
              Duplicate trip
            </button>
            <button className="chip danger" onClick={del}>
              <Trash2 size={15} />
              Delete trip
            </button>
          </div>
        </section>
      )}
      <section className="exports">
        <label>
          Export
          <select value={format} onChange={(e) => setFormat(e.target.value)}>
            {Object.entries({
              json: 'Trip JSON',
              print: 'Print or save PDF',
              checklist: 'Checklist text',
              csv: 'Expense CSV',
              geojson: 'GeoJSON places',
              gpx: 'GPX waypoints',
            }).map(([k, v]) => (
              <option key={k} value={k}>
                {v}
              </option>
            ))}
          </select>
        </label>
        <Button tone="quiet" onClick={() => exportTrip(t, format, lookup)}>
          Export
        </Button>
        <button
          className="text-link"
          onClick={() => perform(() => copyText(shareUrl(t)), 'Sharing link ready')}
        >
          Share itinerary
        </button>
      </section>
      <div className="print-only">
        <h1>{t.name}</h1>
        {t.days.map((items, i) => (
          <section key={i}>
            <h2>Day {i + 1}</h2>
            {schedule(items, lookup, t.options).map((s, j) => (
              <p key={s.id}>
                {clock(s.start)}–{clock(s.end)} · {lookup.get(items[j].placeId)?.name}
              </p>
            ))}
          </section>
        ))}
      </div>
    </main>
  )
}
type Editor = (fn: (t: Trip) => void, message?: string) => Promise<void>
function Checklist({ t, edit }: { t: Trip; edit: Editor }) {
  const [label, setLabel] = useState(''),
    [editing, setEditing] = useState(''),
    [value, setValue] = useState('')
  return (
    <section className="panel">
      <h2>Travel checklist</h2>
      <p>
        {t.checklist.filter((i) => i.done).length} of {t.checklist.length} completed
      </p>
      <form
        className="inline-form"
        onSubmit={(e) => {
          e.preventDefault()
          if (!label.trim()) return
          edit((n) => {
            n.checklist.push({ ...meta(), label: label.trim(), done: false })
          })
          setLabel('')
        }}
      >
        <label>
          New checklist item
          <input
            value={label}
            required
            maxLength={500}
            onChange={(e) => setLabel(e.target.value)}
            placeholder="Pack a sun hat"
          />
        </label>
        <Button>Add item</Button>
      </form>
      <ul className="clean-list">
        {t.checklist.map((item, i) => (
          <li key={item.id}>
            <label className="inline">
              <input
                type="checkbox"
                key={String(item.done)}
                defaultChecked={item.done}
                onChange={(e) => {
                  const input = e.currentTarget,
                    done = input.checked
                  perform(async () => {
                    try {
                      await db.editTrip(t.id, (n) => {
                        const x = n.checklist.find((x) => x.id === item.id)
                        if (x) {
                          x.done = done
                          x.updatedAt = new Date().toISOString()
                        }
                      })
                    } catch (error) {
                      input.checked = !done
                      throw error
                    }
                  })
                }}
              />
              {editing === item.id ? (
                <input
                  aria-label="Checklist item text"
                  value={value}
                  onChange={(e) => setValue(e.target.value)}
                />
              ) : (
                item.label
              )}
            </label>
            <div className="actions">
              <button
                className="plain"
                onClick={() => {
                  if (editing === item.id) {
                    if (value.trim())
                      edit((n) => {
                        const v = n.checklist.find((x) => x.id === item.id)!
                        v.label = value.trim()
                        v.updatedAt = new Date().toISOString()
                      })
                    setEditing('')
                  } else {
                    setValue(item.label)
                    setEditing(item.id)
                  }
                }}
              >
                {editing === item.id ? 'Save' : 'Edit'}
              </button>
              {[-1, 1].map((dir) => (
                <button
                  className="icon-btn"
                  key={dir}
                  aria-label={dir < 0 ? 'Move item up' : 'Move item down'}
                  disabled={i + dir < 0 || i + dir >= t.checklist.length}
                  onClick={() =>
                    edit((n) => {
                      const idx = n.checklist.findIndex((x) => x.id === item.id)
                      if (idx + dir >= 0 && idx + dir < n.checklist.length)
                        n.checklist.splice(idx + dir, 0, n.checklist.splice(idx, 1)[0])
                    })
                  }
                >
                  {dir < 0 ? <ArrowUp size={14} /> : <ArrowDown size={14} />}
                </button>
              ))}
              <button
                className="icon-btn"
                aria-label="Delete item"
                onClick={() => {
                  if (confirm('Delete this checklist item?'))
                    edit((n) => {
                      n.checklist = n.checklist.filter((x) => x.id !== item.id)
                    })
                }}
              >
                <Trash2 size={14} />
              </button>
            </div>
          </li>
        ))}
      </ul>
    </section>
  )
}
function Budget({ t, edit }: { t: Trip; edit: Editor }) {
  const sum = totals(t)
  return (
    <section className="panel">
      <h2>Travel budget</h2>
      <div className="metrics">
        {Object.entries({
          Actual: sum.actual,
          Estimated: sum.estimated,
          'Per person': sum.perPerson,
          ...(sum.budget ? { Remaining: sum.remaining } : {}),
        }).map(([s, v]) => (
          <div key={s}>
            <small>{s}</small>
            <strong>{currency(v)}</strong>
          </div>
        ))}
      </div>
      {sum.remaining < 0 && sum.budget > 0 && (
        <p className="notice-inline">
          Your expenses are over budget by {currency(-sum.remaining)}.
        </p>
      )}
      <form
        onSubmit={(e) => {
          e.preventDefault()
          const data = new FormData(e.currentTarget)
          edit((n) =>
            n.expenses.push({
              ...meta(),
              label: String(data.get('label')).trim(),
              amount: Number(data.get('amount')),
              day: Number(data.get('day')),
              kind: data.get('kind') as 'Actual' | 'Estimate',
              category: String(data.get('category')),
            }),
          )
          e.currentTarget.reset()
        }}
      >
        <div className="form-grid">
          <label>
            Expense description
            <input name="label" required maxLength={200} />
          </label>
          <label>
            Amount (₹)
            <input name="amount" type="number" required min=".01" step=".01" />
          </label>
          <label>
            Day
            <select name="day">
              {t.days.map((_, i) => (
                <option key={i} value={i + 1}>
                  Day {i + 1}
                </option>
              ))}
            </select>
          </label>
          <label>
            Type
            <select name="kind">
              <option>Actual</option>
              <option>Estimate</option>
            </select>
          </label>
          <label>
            Category
            <select name="category">
              {[
                'Accommodation',
                'Food',
                'Transportation',
                'Activities',
                'Entry fees',
                'Shopping',
                'Miscellaneous',
              ].map((c) => (
                <option key={c}>{c}</option>
              ))}
            </select>
          </label>
        </div>
        <Button>Add expense</Button>
      </form>
      {t.days.map((_, i) => {
        const entries = t.expenses.filter((e) => e.day === i + 1)
        return (
          !!entries.length && (
            <div key={i} className="section">
              <h3>
                Day {i + 1} ·{' '}
                {currency(
                  entries.filter((e) => e.kind === 'Actual').reduce((n, e) => n + e.amount, 0),
                )}{' '}
                spent
              </h3>
              <ul className="clean-list">
                {entries.map((e) => (
                  <li key={e.id}>
                    <div>
                      <strong>{e.label}</strong>
                      <small>
                        {e.category} · {e.kind}
                      </small>
                    </div>
                    <span>{currency(e.amount)}</span>
                    <button
                      className="icon-btn"
                      aria-label="Remove expense"
                      onClick={() => {
                        if (confirm('Remove this expense?'))
                          edit((n) => {
                            n.expenses = n.expenses.filter((x) => x.id !== e.id)
                          })
                      }}
                    >
                      <Trash2 size={15} />
                    </button>
                  </li>
                ))}
              </ul>
            </div>
          )
        )
      })}
    </section>
  )
}
