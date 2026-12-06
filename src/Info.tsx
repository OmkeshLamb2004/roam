import { useEffect, useRef, useState } from 'react'
import { useLiveQuery } from 'dexie-react-hooks'
import { Link } from 'react-router-dom'
import { Download, HardDrive, Moon, Sun, Monitor, Upload } from 'lucide-react'
import { db } from './db'
import { perform, useAtlas } from './atlas'
import { Button, PageHead } from './components'
import { asset, backupSchema, type Theme } from './model'
import { download, importTrip, readJson } from './sharing'
export function Settings() {
  const theme = useLiveQuery(
      async () => (await db.prefs.get('theme'))?.value ?? 'system',
      [],
      'system',
    ),
    file = useRef<HTMLInputElement>(null),
    atlas = useAtlas()
  return (
    <main className="page narrow">
      <PageHead kicker="Personal preferences" title="Settings." />
      <section className="panel">
        <h2>Appearance</h2>
        <p>Choose how your atlas looks on this device.</p>
        <div className="chips wrap">
          {(['system', 'light', 'dark'] as const).map((s) => {
            const Icon = s === 'system' ? Monitor : s === 'dark' ? Moon : Sun
            return (
              <button
                className={'chip ' + (theme === s ? 'active' : '')}
                aria-pressed={theme === s}
                key={s}
                onClick={() => perform(() => db.prefs.put({ id: 'theme', value: s as Theme }))}
              >
                <Icon size={16} />
                {s[0].toUpperCase() + s.slice(1)}
              </button>
            )
          })}
        </div>
      </section>
      <section className="panel">
        <HardDrive />
        <h2>Journal storage</h2>
        <p>
          Your trips, budgets and notes are stored in this browser. Export a backup before changing
          devices or clearing browser storage.
        </p>
        <div className="actions">
          <Button
            tone="quiet"
            onClick={() =>
              perform(async () =>
                download('roam-backup.json', JSON.stringify(await db.backup(), null, 2)),
              )
            }
          >
            <Download size={16} />
            Back up journal
          </Button>
          <Button tone="quiet" onClick={() => file.current?.click()}>
            <Upload size={16} />
            Restore backup
          </Button>
          <input
            hidden
            aria-label="Restore backup file"
            type="file"
            accept=".json"
            ref={file}
            onChange={(e) => {
              const f = e.target.files?.[0]
              e.target.value = ''
              if (f)
                perform(async () => {
                  const backup = backupSchema.parse(await readJson(f))
                  for (const t of backup.trips)
                    importTrip(
                      t,
                      new Set(atlas.byDestination(t.destination).map((p) => p.id)),
                      t.destination,
                    )
                  if (backup.memories.some((m) => !atlas.lookup.has(m.id)))
                    throw Error('Backup contains an unknown place.')
                  if (confirm('Merge this backup? Matching journal entries will be replaced.'))
                    await db.restore(backup)
                })
            }}
          />
        </div>
        <button
          className="text-link danger second-line"
          onClick={() => {
            if (
              confirm(
                'Permanently delete all local trips, budgets, notes and saved places on this device?',
              )
            )
              perform(() => db.clearPersonal(), 'Personal data cleared')
          }}
        >
          Clear personal data
        </button>
      </section>
      <section className="panel">
        <h2>Privacy & offline use</h2>
        <p>
          Location is requested when you choose Locate me. Your journal stays on this device until
          you export or share it. Online map requests go to the basemap provider. After the first
          full visit, the installed app keeps the catalogue and trip tools available offline.
        </p>
        <Link className="text-link" to="/about">
          Sources and credits
        </Link>
      </section>
    </main>
  )
}
type Credit = {
  file: string
  title: string
  author: string
  license: string
  licenseUrl: string
  sourceUrl: string
  changes: string
}
export function About() {
  const [credits, setCredits] = useState<Credit[]>([]),
    [failed, setFailed] = useState(false)
  useEffect(() => {
    fetch(asset('media/credits.json'))
      .then((r) => r.json())
      .then(setCredits)
      .catch(() => setFailed(true))
  }, [])
  return (
    <main className="page narrow">
      <PageHead kicker="About the atlas" title="Roam.">
        Discover beyond the ordinary.
      </PageHead>
      <section className="panel">
        <h2>A personal travel atlas</h2>
        <p>
          Explore destinations geographically, keep places you love, and build a trip around the
          time and interests you have. The first edition covers Goa, India.
        </p>
        <h3>Geography</h3>
        <p>
          Map data ©{' '}
          <a href="https://www.openstreetmap.org/copyright">OpenStreetMap contributors</a>,
          distributed under the{' '}
          <a href="https://opendatacommons.org/licenses/odbl/1-0/">Open Database Licence 1.0</a>.
          Basemap by <a href="https://openfreemap.org/">OpenFreeMap</a> with OpenMapTiles. The
          bundled Goa extract was updated on 5 December 2026. Each place links to its source record.
        </p>
        <p>
          <a href={asset('data/goa/places.geojson')} download>
            Download the Goa place data
          </a>
        </p>
        <h3>Planning estimates</h3>
        <p>
          Transfer estimates use straight-line distance. Confirm travel times, entry fees, opening
          hours and access with the venue. Unlisted costs are excluded from monetary estimates.
        </p>
      </section>
      <section className="panel">
        <h2>Photography</h2>
        {credits.map((c) => (
          <div className="credit-row" key={c.file}>
            <strong>{c.title}</strong>
            <small>
              {c.author} · <a href={c.licenseUrl}>{c.license}</a> ·{' '}
              <a href={c.sourceUrl}>Original photograph</a>
            </small>
            <small>{c.changes}</small>
          </div>
        ))}
        {failed && <a href={asset('media/credits.json')}>Read bundled image credits</a>}
      </section>
      <section className="panel">
        <h2>Typography & icons</h2>
        <p>
          Cormorant Garamond and DM Sans are bundled under the SIL Open Font License. Lucide icons
          carry the ISC notice and the MIT credit for icons adapted from Feather.
        </p>
        <p>The original Roam code is available under the MIT licence.</p>
        <div className="actions">
          <a href={asset('licenses/MIT.txt')}>Roam software licence</a>
          <a href={asset('licenses/notices.txt')}>Bundled software and font notices</a>
        </div>
      </section>
    </main>
  )
}
