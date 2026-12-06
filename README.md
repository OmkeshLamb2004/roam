# Roam

**A map-first travel atlas and personal trip planner for Goa, India.** Find a place you want to see, fit it into a day, and keep the itinerary, expenses and checklist together on your device.

The Goa edition includes **256 source-backed places across three districts**, 15 place categories, six editorial collections and nine editable routes. It runs as a static Progressive Web App. The planner uses local data and geographic calculations, and requires no account, API key or backend.

![Roam desktop homepage with Palolem Beach, Fontainhas and Dudhsagar Falls](Roam-preview.jpg)

*Preview photography by Martin Frey, iMahesh and Samson Joseph. The project includes an offline palette guide with light and dark colour samples.* [Image credits and reuse terms](LICENSING.md#photography) · [Palette guide](PALETTE.html)

[Quick start](#quick-start) · [Features](#what-you-can-do) · [Technology](#technology-stack) · [Code examples](#working-with-the-code) · [Data preparation](#geographic-data) · [Future uses](#future-uses-and-roadmap) · [Licensing](#licensing)

## Quick start

Install Node.js 22 LTS with npm. To clone and start a development server, run the following from a terminal.

```sh
git clone https://github.com/OmkeshLamb2004/roam.git
cd roam
npm ci
npm run dev
```

Open the local address Vite prints. Choose **Explore Goa**, search for **Palolem Beach**, open its place page and select **Save place**. The bookmark appears under **Saved** and survives a reload.

**Windows shortcut.** Download or clone the repository, then double-click **Open Roam.cmd**. On first launch it installs locked dependencies and builds the app if necessary. It serves the production build at `http://127.0.0.1:4187/` and opens your browser. Keep that window open while using this preview. [Windows launcher](Open%20Roam.cmd)

**Try offline mode.** Run a production preview, open it online once and allow the service worker to finish caching. Save a trip, switch the browser offline and reload the same URL. The journal, place catalogue and planner stay available. Online street tiles need a connection. In a supported browser you can also install Roam from the address bar or browser menu.

```sh
npm run build
npm run preview
```

## What you can do

| Task | How it works |
| --- | --- |
| Discover a place | Pan the map, select a marker, search the local catalogue or open the list. Combine filters for category, district, tags, saved or visited status and known costs. |
| Explore nearby | Choose a starting place manually or select **Use my location**. Distance is calculated locally in kilometres. |
| Find a different kind of stop | **Hidden gems** explains recommendations using editorial selections, interests and nearby bookmarks. **Surprise me** suggests a stop for your category and available time. |
| Plan a day or a longer stay | Copy a curated route, or generate a 1–30 day itinerary using interests, region, daily hours, transport, pace, budget and must-see places. |
| Edit the trip | Drag stops or use keyboard-accessible controls, move stops between days, adjust visit lengths, lock stops, regenerate days and mark activities complete. |
| Keep a journal | Save places into named collections, record visit status, add personal notes and maintain a trip checklist. |
| Track spending | Record estimates and actual expenses separately. See daily actuals, cost per traveller and the amount remaining against the trip budget. |
| Take a plan elsewhere | Print or save as PDF through the browser, export stop coordinates or expenses, or send a portable trip file. |

**Example weekend.** Open **Itineraries**, choose **Copy route to my trips** on a beach route, and enter the names of the things you need to pack under **Checklist**. Move a stop to day two, enter a lunch expense under **Budget**, then use **Export** to print the updated plan.

## Why use Roam?

- **A trip is useful between connections.** Once the app has cached, you can still look up a saved stop, check off an activity or record an expense on the road.
- **You can see where a recommendation came from.** Place pages link to geographic records, sourced editorial notes are identified, and hidden-gem suggestions give a reason.
- **The traveller controls their journal.** Trips are stored in the browser and can be backed up to a file. A short share link omits personal notes, expenses, checklist entries, budget, starting location and travel date.
- **The project is practical to operate.** A static host serves the application and catalogue. Personal journals need no hosted database, and route generation uses no metered AI service.

## Technology stack

| Area | Implementation | Role |
| --- | --- | --- |
| Interface | React 18, TypeScript, React Router | Responsive screens, typed records and hash routes that work from a repository subpath |
| Design | CSS theme variables, Tailwind CSS, Radix Slot, Lucide, local Cormorant Garamond and DM Sans | Shared components, keyboard focus states and light, dark and system appearances |
| Maps | MapLibre GL JS, OpenFreeMap, OpenStreetMap, GeoJSON | Online street basemap, category markers, clusters, selected stops and itinerary lines |
| Discovery and planning | Fuse.js, Turf distance, custom TypeScript algorithms | Fuzzy local search, great-circle distances, preference ranking and itinerary ordering |
| Persistence | Dexie, IndexedDB, Zod, Zustand | Transactional journal edits, validated imports and application notices |
| Build and offline | Vite, Vite Plugin PWA, Workbox | Code splitting, service worker, installable manifest and offline app assets |
| Optional geographic tooling | Python, PyOsmium, Shapely | Read OSM extracts, check boundaries, derive representative points and generate static data |
| Verification and delivery | ESLint, TypeScript, Vitest, fake-indexeddb, Playwright, GitHub Actions | Check data, business logic, migrations, browser journeys and production output |

Exact dependency versions are recorded in [the lockfile](package-lock.json).

## How the planner builds a day

1. Apply exclusions and regional preferences, then give must-see places priority. Rank remaining options by interests, style, proximity and available editorial, cost and duration information.
2. Check whether each candidate fits the daily time window and known budget. Relaxed, balanced and packed days target up to two, three and five stops respectively.
3. Estimate transfers from straight-line distance using 4 km/h on foot, 12 km/h by bicycle or 25 km/h in a motor vehicle. An unknown visit length receives a 60-minute planning slot. After each pair of visits, the schedule adds a 30-minute break if another stop follows.
4. Try bounded segment reversals to shorten the selected stop order. Return editable days and warnings for unscheduled mandatory places, open days or unknown costs.

The resulting times are planning estimates. Road access, ferries, current opening hours and traffic may change what fits. Unknown prices are flagged when a budget is set. [Planner implementation](src/engine.ts) · [Algorithm tests](tests/unit/engine.test.ts)

## Working with the code

These TypeScript examples assume a module directly inside `src/`. They use the same exported functions and bundled data as the app.

### Search the catalogue

```ts
import { z } from 'zod'
import { asset, placeSchema } from './model'
import { clearFilters, filterPlaces, indexPlaces } from './engine'

const response = await fetch(asset('data/goa/places.json'))
if (!response.ok) throw new Error('Goa catalogue unavailable')
const places = z.array(placeSchema).parse(await response.json())
const index = indexPlaces(places)
const matches = filterPlaces(
  places,
  { ...clearFilters, q: 'Palolem', category: 'beach' },
  new Map(),
  index,
)
console.log(matches.map(({ name, region, source }) => ({ name, region, source })))
```

### Generate and save an itinerary

Continuing with `places` from the first example, this creates a two-day walking trip, prioritises heritage and architecture, and requests Fontainhas as a mandatory stop.

```ts
import { defaults, makeTrip, settingsSchema } from './model'
import { generate } from './engine'
import { db } from './db'

const options = settingsSchema.parse({
  ...defaults,
  days: 2,
  pace: 'Relaxed',
  transport: 'Walking',
  interests: ['heritage', 'architecture'],
  mandatory: ['osm-node-1687185066'],
})
const trip = makeTrip('A heritage weekend', 'goa', options)
const { days, warnings } = generate(places, options)
trip.days = days
trip.warnings = warnings
await db.trips.add(trip)
```

A trip owns its activities, checklist and expenses. Update it through the repository method so a read, edit and validated write happen inside one IndexedDB transaction.

```ts
import { meta } from './model'

await db.editTrip(trip.id, (journal) => {
  journal.checklist.push({ ...meta(), label: 'Pack a reusable water bottle', done: false })
})
```

### Read the destination configuration

The Goa configuration points to static data served relative to the application base. Its map centre is in **longitude, latitude** order. Individual place records name their fields `lat` and `lon`.

```json
{
  "id": "goa",
  "name": "Goa",
  "country": "India",
  "currency": "INR",
  "center": [74.12, 15.3],
  "placesPath": "data/goa/places.json"
}
```

To develop another destination, add its catalogue and destination entry, provide its editorial collections and itineraries, and test the explore route. The featured homepage, curated covers, some currency labels and the regional importer currently target Goa. Review those when preparing a second public edition. [Destination configuration](public/data/destinations.json) · [Data loader](src/atlas.tsx) · [Schemas](src/model.ts)

## Geographic data

The bundled Goa data comes from the **5 December 2026** OpenStreetMap France extract. Place IDs preserve the OSM element type and ID. Coordinates for ways and multipolygons represent a feature’s location. An entrance or accessible approach can be elsewhere. Public source links, the extract hash and dataset counts are included. [Data provenance](docs/DATA_SOURCES.md) · [Metadata](public/data/goa/metadata.json)

The geographic importer is optional. The normal app install uses the checked-in dataset. To prepare a fresh extract on Windows, use Python 3.11 or newer and run the following from the repository root.

```powershell
py -m venv .venv
.\.venv\Scripts\python.exe -m pip install -r scripts\requirements.txt
.\.venv\Scripts\python.exe scripts\import_osm.py --download "$env:TEMP\roam-goa.osm.pbf"
npm run validate:data
```

The importer reuses the named extract if it already exists. To request a newer snapshot, choose a fresh file path and review the changed IDs and editorial references. [Importer and existing-PBF instructions](docs/DATA_SOURCES.md#optional-rebuild-on-windows)

## Storage, privacy and exports

The browser database has three versioned stores, `trips`, `memories` and `prefs`. Personal data belongs to the browser profile and origin. Use **Settings → Back up journal** before clearing site data, switching browsers, or changing from a localhost URL to a hosted URL. Online map requests go to the map provider when the basemap is in use.

| Output | What it contains |
| --- | --- |
| Trip JSON | One full editable trip, including its private journal fields. Imports validate structure, destination, day count and place references. |
| Journal backup | Trips, place memories and theme. Restore merges entries by ID after confirmation. |
| Share URL | A reduced itinerary in the URL fragment. Larger itineraries use the JSON export. Anyone who receives the link can read its shared contents. |
| GeoJSON / GPX | Coordinates of scheduled stops for use in other geographic tools |
| CSV / checklist text / print | Expense rows, a portable checklist, or a printable day-by-day itinerary |

## Repository guide

| Path | Where to make a change |
| --- | --- |
| [src/Home.tsx](src/Home.tsx), [src/styles.css](src/styles.css) | Homepage, responsive layouts and heritage colour tokens |
| [src/Explore.tsx](src/Explore.tsx), [src/MapView.tsx](src/MapView.tsx) | Map, result list, category filters, radius and selection |
| [src/engine.ts](src/engine.ts), [src/gems.ts](src/gems.ts) | Scheduling, ranking, route order, progress and budget calculations |
| [src/Planner.tsx](src/Planner.tsx), [src/Trips.tsx](src/Trips.tsx) | Generator inputs, templates and trip workspace |
| [src/db.ts](src/db.ts), [src/sharing.ts](src/sharing.ts) | IndexedDB schema, transactions, import and export |
| [public/data](public/data), [public/media](public/media) | Sourced catalogue, editorial selections and photography |
| [scripts](scripts), [tests](tests) | Data preparation, validation, licence notices and automated checks |

## Testing and deployment

| Command | Result |
| --- | --- |
| `npm run validate:data` | Checks coordinates, source IDs, geographic bounds and editorial references |
| `npm run lint` / `npm run typecheck` | Runs ESLint or strict TypeScript checking |
| `npm test` | Runs algorithm and IndexedDB tests |
| `npm run check` | Validates data, lints, runs unit tests, generates licence notices and builds the production PWA |
| `npm run test:e2e` | Runs browser scenarios covering discovery, map interaction, trip editing, imports, permissions, mobile navigation and offline reload |

Run browser tests **after building**. Playwright uses Microsoft Edge when it is available at the configured Windows path. For a machine using Playwright’s bundled Chromium, install it once. The tests use port 4187. Close the Windows launcher before running them.

```sh
npm run check
npx playwright install chromium
npm run test:e2e
```

The GitHub Actions workflow runs the checks on pushes to `main`. To publish the static app, select **Settings → Pages → Build and deployment → GitHub Actions**, then run the workflow or push a new commit. The production output is `dist/`. Hash routing and the relative Vite base support deployment under a repository subpath. [Workflow](.github/workflows/pages.yml)

## Future uses and roadmap

These are potential extensions. The shipped edition focuses on individual, local-first trips in Goa.

| Future use | What it would take |
| --- | --- |
| Another regional travel atlas | A licensed geographic extract, reviewed boundary, checked place IDs, local editorial work and destination-specific presentation |
| An accessible heritage or nature guide | Field-verified entrances, surfaces and facilities, source dates and a way to review changes |
| More realistic travel-time planning | A routing source with suitable coverage and permissions, transport profiles and a fallback when routing is unavailable |
| Downloadable offline street maps | A lawfully redistributable regional map pack, download-size controls, attribution and an update policy |
| An opt-in shared trip journal | A backend, permissions, conflict handling and a migration that preserves existing local journals |

## Licensing

Roam’s original application code and documentation are available under the **MIT License**. Geographic data is **© OpenStreetMap contributors, ODbL 1.0**. The photographs include public-domain and **CC BY-SA 4.0** works. Fonts and libraries retain their upstream licences. Source links, photographer names, transformations and redistribution details are in the licensing guide. [MIT licence](LICENSE) · [Licensing and attribution guide](LICENSING.md) · [Bundled notices](public/licenses/notices.txt)
