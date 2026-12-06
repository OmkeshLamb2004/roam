# **Project: Roam — Interactive Travel Discovery & Trip Planner**

**Tagline:** Discover beyond the ordinary.

The idea is to build a map-first travel discovery platform where tourists can explore a destination, discover popular attractions and underrated places, find experiences that match their interests, create personalized itineraries and maintain a checklist of everything they want to experience.

Instead of switching between Google Maps, Instagram, travel blogs and notes applications, users would have a single interactive platform for discovering, planning and exploring a destination.

I would initially launch it for **Goa, India**, while designing the architecture so that destinations such as Mumbai, Pune, Manali, Jaipur and eventually international locations can be added without rebuilding the application.

The project should be more than a conventional tourist map. Its core differentiator should be **experience-based discovery combined with geographical exploration and personalized trip planning.**

## **1. Core product features**

**Interactive discovery map**

Explore attractions, beaches, cafés, clubs and hidden gems using interactive map markers.

**Hidden gems**

Discover lesser-known locations beyond conventional tourist recommendations.

**Smart itinerary planner**

Generate personalized one-day, weekend or multi-day travel plans.

**Travel bucket list**

Save places, mark them as visited and track trip completion.

**Nearby exploration**

Discover experiences around the user's current location.

**Budget planning**

Estimate trip expenses and discover experiences according to budget.

**Surprise me**

Recommend unexpected experiences based on preferences and available time.

**Offline travel companion**

Access previously downloaded place information, itineraries and checklists without internet.

## **2. Free technology stack**

I recommend building a Progressive Web App (PWA) first instead of separate Android, iOS and web applications. It can run in a browser and be installed on supported smartphones.

| Component               | Technology                                  | Cost                     |
| ----------------------- | ------------------------------------------- | ------------------------ |
| Frontend                | React + TypeScript                          | Free                     |
| Build system            | Vite                                        | Free                     |
| UI styling              | Tailwind CSS                                | Free                     |
| UI components           | shadcn/ui                                   | Free                     |
| Map rendering           | MapLibre GL JS                              | Free                     |
| Map tiles               | OpenFreeMap                                 | Free                     |
| Geographic data         | OpenStreetMap                               | Free                     |
| Search engine           | Fuse.js                                     | Free                     |
| State management        | Zustand                                     | Free                     |
| Local database          | IndexedDB + Dexie.js                        | Free                     |
| Geographic calculations | Turf.js                                     | Free                     |
| Itinerary generation    | Custom optimization algorithm               | Free                     |
| Icons                   | Lucide React                                | Free                     |
| Animations              | Motion                                      | Free                     |
| Place photography       | Licensed Wikimedia Commons images           | Free, subject to licence |
| Offline functionality   | Service Worker + Vite PWA                   | Free                     |
| Version control         | Git + GitHub                                | Free                     |
| Hosting                 | GitHub Pages for a non-commercial prototype | Free                     |
| Testing                 | Vitest + Playwright                         | Free                     |

**Required paid APIs: None.**

OpenFreeMap provides publicly hosted map tiles without API keys or registration. OpenStreetMap geographic data is available under an open database licence, subject to attribution and applicable share-alike requirements.&#x20;

[image](https://www.google.com/s2/favicons?domain=https://openfreemap.org\&sz=32)

OpenFreeMap+1



I would avoid making the core application dependent on Google Maps API, paid AI models, commercial places APIs, subscription databases or services that require credit card details.

## **3. Application UI/UX layout**

The design should combine the geographical experience of Google Maps, the visual discovery of Airbnb and the trip-planning functionality of Wanderlog, while maintaining its own identity.

Conceptual desktop interface — synchronized map and discovery panel.

**Mobile exploration**

Map-first layout with a draggable discovery panel.

**Trip planner**

Day-wise itineraries, completion tracking and editable activities.

# **4. Complete master prompt for Codex**

Copy the entire prompt below into Codex in VS Code after opening your project folder. It contains the product requirements, architecture, functionality, design specifications, database structure, algorithms, testing and deployment instructions.

# PROJECT: ROAM — MAP-FIRST TRAVEL DISCOVERY AND INTELLIGENT TRIP PLANNER

## 1. Your role

Act as a senior full-stack software engineer, geospatial application developer, UI/UX designer, software architect and product manager.

Build a complete, functional, responsive, installable and extensible travel discovery web application called **ROAM**.

Do not merely create a landing page, static dashboard, design mockup or proof of concept. Implement an actual working application with functional features, geographic data, persistent storage, error handling and tested user flows.

Inspect the existing repository before making changes. If it is empty, initialize the project from scratch. Preserve relevant existing code where appropriate.

Create an implementation plan in `PLAN.md`, maintain progress in `TASKS.md`, and then execute the implementation rather than stopping after planning.

## 2. Product vision

ROAM is an interactive geographical travel discovery and planning platform that enables tourists to:

- Discover popular and underrated places.
- Explore destinations through interactive maps.
- Find cafés, beaches, restaurants, clubs, viewpoints, historical sites and adventure activities.
- Discover experiences based on interests, budget and available time.
- Create customized travel itineraries.
- Build travel bucket lists and checklists.
- Track visited and unvisited places.
- Find nearby experiences.
- Estimate travel expenses.
- Discover spontaneous activities.
- Access saved travel plans offline.
- Share travel itineraries with friends.

The first supported destination is Goa, India.

However, do not hardcode the architecture around Goa. New destinations must be addable through destination configuration and geographic datasets without modifying the core application.

Tagline: Discover beyond the ordinary.

## 3. Non-negotiable constraints

- The application must have zero mandatory monetary operating cost for the MVP.
- Do not use paid APIs or paid software.
- Do not require credit card registration.
- Do not use Google Maps API, Google Places API, Mapbox paid services or paid LLM APIs.
- Do not require Firebase or Supabase for core functionality.
- Do not require user registration to explore, save places or create trips.
- Do not rely on temporary promotional credits.
- Do not fabricate ratings, reviews, coordinates, business hours, entry fees or popularity statistics.
- Do not scrape Google Maps, Instagram, Tripadvisor or other proprietary platforms.
- Use properly licensed open data and media.
- The application must remain functional when optional external services are unavailable.
- Do not leave nonfunctional buttons, unexplained placeholders or unfinished core workflows.
- Use stable, mutually compatible dependencies and commit the package lockfile.
- Ensure compatibility with Windows 11 development environments.

## 4. Technology stack

Use:

- React
- TypeScript with strict mode
- Vite
- Tailwind CSS
- shadcn/ui
- MapLibre GL JS
- OpenFreeMap
- OpenStreetMap
- GeoJSON
- Zustand
- Dexie.js and IndexedDB
- Fuse.js
- Turf.js
- Zod
- Lucide React
- Motion
- React Router
- Vite Plugin PWA
- Vitest
- React Testing Library
- Playwright
- ESLint and Prettier

Use Python with PyOsmium or an equivalent documented open-source tool for geographic data preprocessing, if necessary.

Use a local-first architecture.

Frontend is the main application. IndexedDB stores personal user data. Static geographic datasets provide the destination catalogue.

The MVP must not require a remote backend, authentication server or external database.

Create repository interfaces so that a backend can be integrated in the future without rewriting business logic.

## 5. Brand identity and design system

Application name: ROAM

Visual direction:

- Premium travel application.
- Modern editorial typography.
- Minimal, immersive and geographically focused.
- Clean white space.
- Earthy, natural colors.
- Subtle shadows and motion.
- High-quality location photography where legally available.

Millennial old-money palette

Use the tones of a clothbound travel journal, cream stationery and a muted coastal atlas. Keep the page airy. Pair an editorial serif for place names and headlines with a plain sans serif for navigation, map controls and trip details.

| Design token | Colour | Hex | Application |
| --- | --- | --- | --- |
| `--paper` | Parchment | `#F5F1E8` | Page background |
| `--surface` | Porcelain | `#FFFCF5` | Cards, drawers and form fields |
| `--ink` | Carbon | `#242D27` | Headlines and primary copy |
| `--muted` | Graphite olive | `#5B635B` | Secondary text and supporting metadata |
| `--green` | Club green | `#203D34` | Masthead, primary buttons and selected map controls |
| `--wine` | Oxblood | `#662D3E` | Saved places, selected highlights and editorial accents |
| `--brass` | Antique brass | `#A78249` | Compass details, decorative rules and map ornament |
| `--sea` | Atlantic slate | `#526F74` | Coastal elements and secondary navigation |
| `--line` | Flax | `#D9D1C1` | Decorative borders and section dividers |

Set body copy in carbon on parchment and primary button labels in porcelain on club green. Pair oxblood with porcelain and reserve brass for ornament on light surfaces. Give interactive controls a visible focus outline and combine colour with icons, outlines or text for map filters, saved states and trip progress.

For dark mode, use a deep green-black canvas (`#182520`), raised pine surfaces (`#26362F`), porcelain text, softened sage metadata (`#BDCAC0`) and light brass highlights (`#D7C39A`).

Use locally bundled open-source fonts or system fonts.

Support light mode, dark mode and system preference.

Avoid excessive gradients, unnecessary glass effects, oversized rounded cards, cluttered layouts and generic AI-generated dashboard aesthetics.

Use consistent spacing, accessible contrast, keyboard navigation, clear focus indicators and touch-friendly controls.

## 6. Application pages and navigation

Implement the following routes using routing compatible with static GitHub Pages hosting:

- `/` — Landing and destination selection.
- `/explore/:destination` — Interactive discovery map.
- `/place/:placeId` — Place details.
- `/itineraries` — Preconfigured itinerary catalogue.
- `/planner` — Personalized itinerary generator.
- `/trips` — User-created trips.
- `/trips/:tripId` — Individual trip workspace.
- `/saved` — Saved places and collections.
- `/settings` — Preferences, storage and privacy.
- `/about` — Project information and data attribution.

Use hash-based routing for GitHub Pages unless another static-compatible routing solution is explicitly implemented.

Desktop navigation:

- ROAM logo.
- Explore.
- Itineraries.
- My Trips.
- Saved Places.
- Surprise Me.
- Settings.

Mobile bottom navigation:

- Explore.
- Itineraries.
- My Trips.
- Saved.
- More.

## 7. Landing page

Create an immersive but lightweight travel discovery landing page.

Include:

- Hero heading: Your next adventure starts here.
- Destination search.
- Explore Goa button.
- Featured experiences.
- Popular travel categories.
- Curated collections.
- Suggested itineraries.
- Continue planning section for existing trips.
- Clear explanation of the platform.
- Footer with data attribution and privacy information.

Do not force onboarding or login.

The primary Explore CTA must open the functional Goa map.

## 8. Interactive map — core application

Use MapLibre GL JS.

Default map style:

`https://tiles.openfreemap.org/styles/liberty`

Default Goa map center:

- Longitude: 74.12
- Latitude: 15.30
- Zoom: approximately 9.5

Use longitude-latitude coordinate ordering consistently.

Desktop layout:

- Top navigation.
- Left discovery sidebar approximately 340–400 px wide.
- Main interactive map occupying the remaining viewport.
- Place detail drawer when a marker is selected.

Mobile layout:

- Search bar at the top.
- Horizontally scrollable category filters.
- Full-screen or near-full-screen map.
- Draggable bottom sheet containing place recommendations.
- Bottom navigation.
- Expandable place details.

Implement:

- Zoom controls.
- Pan and rotation.
- Reset map view.
- Marker clustering.
- Category-specific markers.
- Selected-marker highlighting.
- Map and list synchronization.
- Search this area button.
- Fit map to filtered locations.
- Viewport-based place filtering.
- User geolocation with explicit permission.
- Nearby-place discovery.
- Distance from current location.
- Map and list view toggle.
- Map loading, WebGL failure and network failure states.
- Keyboard-accessible alternative place list.

Use GeoJSON sources and MapLibre layers for scalable marker rendering instead of creating thousands of individual DOM markers.

Do not initialize the map again on every filter change.

Clean up map listeners and resources when components unmount.

Keep required map attribution visible.

If the map service becomes unavailable, the searchable place catalogue must remain usable.

## 9. Place categories

Support a configurable category system.

Include:

1. Beaches.
2. Cafés.
3. Restaurants.
4. Clubs and nightlife.
5. Hidden gems.
6. Adventure activities.
7. Waterfalls.
8. Forts.
9. Historical monuments.
10. Churches and temples.
11. Scenic viewpoints.
12. Sunset and sunrise spots.
13. Local markets.
14. Photography locations.
15. Nature trails.
16. Wildlife and birdwatching.
17. Shopping.
18. Wellness and relaxation.
19. Museums and art galleries.
20. Water sports.
21. Public parks.
22. Local food experiences.

Each place can have one primary category and multiple secondary tags.

Allow categories to be added without changing application components.

Use both icons and colors for markers so categories are distinguishable without relying only on color.

## 10. Search and filtering engine

Implement local fuzzy search using Fuse.js.

Search across:

- Place names.
- Alternate names.
- Locality.
- Category.
- Description.
- Experience tags.
- Destination and region.

Support multiple simultaneous filters:

- Category.
- North Goa / South Goa.
- Budget.
- Distance.
- Estimated visit duration.
- Indoor or outdoor.
- Family-friendly.
- Couple-friendly.
- Solo travel.
- Group travel.
- Photography.
- Adventure.
- Quiet or relaxing.
- Nightlife.
- Hidden gems.
- Saved or unsaved.
- Visited or unvisited.
- Accessibility information when available.

Implement sorting by:

- Recommended.
- Nearest.
- Alphabetical.
- Lowest known expense.
- Shortest estimated visit duration.
- Editorial popularity, only when supported by actual editorial data.

Do not use public Nominatim for client-side autocomplete.

Search the bundled destination catalogue.

Provide useful empty states, filter reset controls and result counts.

## 11. Geographic data acquisition pipeline

Use OpenStreetMap as the primary source for geographic places.

Preferred data source:

`https://download.geofabrik.de/asia/india/western-zone.html`

Create an offline preprocessing pipeline that:

1. Downloads the relevant OpenStreetMap regional extract when explicitly requested.
2. Filters geographic features to a documented Goa boundary.
3. Extracts relevant tourism, amenity, leisure, natural, historic and shop tags.
4. Converts point, way and relevant relation geometries into representative place coordinates.
5. Preserves original OSM identifiers and source URLs.
6. Removes duplicates.
7. Normalizes category names.
8. Validates coordinates.
9. Validates records against the application schema.
10. Generates optimized JSON and GeoJSON datasets.
11. Records source date, licence and provenance.

If a boundary cannot be retrieved, a documented bounding-box fallback may be used temporarily, with a warning about possible out-of-region results.

Do not require users to download the large regional OSM dataset to run the application.

Commit a reasonably sized processed Goa dataset to the repository.

Target at least 150–300 genuine, sourced places for the initial catalogue where data is available. This is a coverage target, not permission to invent places.

Start with a smaller verified dataset if data acquisition is blocked.

Include recognizable places such as:

- Palolem Beach.
- Agonda Beach.
- Vagator Beach.
- Anjuna Beach.
- Chapora Fort.
- Aguada Fort.
- Basilica of Bom Jesus.
- Fontainhas.
- Dudhsagar Falls.
- Divar Island.
- Salim Ali Bird Sanctuary.
- Reis Magos Fort.

Verify each record and coordinate before inclusion.

Maintain an independent editorial data layer for descriptions, recommendations, curated collections, estimated expenses and travel tips.

Unknown information must remain unknown or null.

Do not make runtime Overpass requests every time the map moves. If an Overpass-based import utility is added, restrict it to explicitly initiated, cached, small-scale development imports that comply with the selected provider's policies.

If no external data access is available, include an explicitly labelled development fixture dataset separately from real destination records.

## 12. Place data model

Define TypeScript types and Zod schemas for all geographic records.

Use a structure equivalent to:

```
interface Place {
  id: string;
  destinationId: string;
  name: string;
  alternateNames?: string[];

  latitude: number;
  longitude: number;

  region?: string;
  locality?: string;
  address?: string;

  primaryCategory: Category;
  categories: Category[];
  tags: string[];

  description?: string;
  shortDescription?: string;

  estimatedVisitMinutes?: number;
  estimatedCostMin?: number;
  estimatedCostMax?: number;
  currency: string;

  openingHours?: string;
  bestVisitTime?: string[];

  website?: string;
  phone?: string;

  indoorOutdoor?: "indoor" | "outdoor" | "both";
  accessibilityNotes?: string;
  safetyNotes?: string;

  editorialScore?: number;
  hiddenGemScore?: number;

  images: PlaceImage[];

  sourceReferences: SourceReference[];
  sourceUpdatedAt?: string;
  editorialUpdatedAt?: string;

  verificationStatus:
    | "source-backed"
    | "editorially-reviewed"
    | "unverified";
}
```

PlaceImage must include image URL or local path, author, licence, licence URL and source page.

SourceReference must include source name, source identifier, URL, licence and retrieval date where available.

Never assign arbitrary numerical ratings to real businesses.

## 13. Place details page

When users select a location, display:

- Place name.
- Photograph or category illustration.
- Category and experience tags.
- Location.
- Description.
- Distance from the user when available.
- Estimated visit duration.
- Known or estimated expense.
- Opening hours when sourced.
- Best time to visit when supported.
- Travel tips.
- Accessibility information.
- Safety and access information.
- Nearby recommendations.
- Source references and data update date.

Functional actions:

- Save place.
- Remove from saved places.
- Add to existing trip.
- Create a new trip containing this place.
- Mark as visited.
- Add personal notes.
- Show on map.
- Share place link.
- Open external directions.
- Copy coordinates.

Provide accessible share and clipboard fallbacks.

External navigation may use normal browser links to OpenStreetMap directions or supported external navigation applications. No paid navigation API is required.

Never label straight-line distance as road distance.

## 14. Hidden gems discovery engine

Create a rule-based recommendation engine that discovers lesser-known experiences.

Use only available editorial and geographic signals.

Potential factors:

- Editorial hidden-gem designation.
- Match to user interests.
- Scenic or cultural significance.
- Distance from highly visited tourist centers as a geographic proxy.
- Diversity of categories.
- Distance from already selected places.
- Confidence in available data.

Create a normalized discovery score.

Do not imply that the score represents measured visitor traffic, actual crowd levels or verified popularity.

Display explanations such as:

- Matches your photography interests.
- Away from your current cluster of popular attractions.
- Included in the locally curated nature collection.
- Near a place already in your itinerary.

Exclude private property, restricted areas, closed locations and unsafe or unverified access routes from curated recommendations where known.

Do not encourage trespassing.

## 15. Curated experience collections

Create reusable editorial collections.

Examples:

- Goa Beyond the Beaches.
- Hidden Cafés of Goa.
- The Sunset Trail.
- A Photographer's Goa.
- North Goa Nightlife.
- Slow Travel in South Goa.
- Heritage and Architecture.
- Monsoon Nature Experiences.
- Romantic Goa.
- Solo Traveller's Guide.
- Budget Goa.
- One Day Away from the Crowds.

Each collection should contain:

- Title.
- Description.
- Cover image or illustration.
- Relevant place IDs.
- Approximate duration where appropriate.
- Interest tags.
- Source or editorial attribution.

Allow users to open collections on the map or add selected places to a trip.

Do not populate collections with unsupported business recommendations.

## 16. Personalized itinerary generator

Build a deterministic, rule-based itinerary optimization engine.

Do not use a paid AI API.

Collect the following inputs:

- Destination.
- Number of days.
- Optional start and end dates.
- Accommodation or starting location.
- Daily start and end time.
- Budget per person.
- Number of travellers.
- Travel style.
- Interests.
- Preferred regions.
- Transportation preference.
- Travel pace.
- Mandatory places.
- Places to exclude.

Travel styles:

- Relaxed.
- Balanced.
- Packed.
- Adventure.
- Party.
- Romantic.
- Family.
- Budget.
- Photography.
- Culture and heritage.

Algorithm:

1. Load valid destination places.
2. Apply user constraints.
3. Exclude known restricted or inaccessible places.
4. Rank places by preference match.
5. Identify mandatory destinations.
6. Group nearby attractions geographically.
7. Assign groups to individual days.
8. Calculate straight-line distances using Haversine or Turf.js.
9. Sequence locations using nearest-neighbor ordering.
10. Improve stop ordering using bounded 2-opt optimization.
11. Account for estimated visit durations.
12. Add meal and rest breaks.
13. Apply approximate travel-time assumptions.
14. Check available daily time.
15. Check known and estimated budget constraints.
16. Move unscheduled activities into a clearly explained list.
17. Generate alternative recommendations.

Suggested recommendation score:

```
Interest match       = 35%
Geographic proximity = 25%
Editorial relevance  = 15%
Budget suitability   = 15%
Time suitability     = 10%
```

Normalize available factors and handle missing information explicitly.

Expose weighting as configuration.

Use clearly labelled travel-time estimates based on configurable assumptions. Do not claim accurate road distances, live traffic or turn-by-turn routes.

Display warnings when mandatory activities cannot fit within the available time or budget.

Never silently omit a mandatory location.

Generated itineraries must be editable.

Users must be able to regenerate the full itinerary, regenerate an individual day or replace a single activity while retaining locked places.

## 17. Itinerary visualization

Implement a day-wise timeline.

Each activity displays:

- Start time.
- Estimated end time.
- Place.
- Visit duration.
- Estimated travel time.
- Expense estimate.
- Status.
- Notes.

Allow:

- Drag-and-drop reordering.
- Keyboard-accessible reordering.
- Move activity to another day.
- Remove activity.
- Add new activities.
- Lock activities.
- Adjust visit duration.
- Adjust schedule.
- Mark activity complete.
- View day on map.
- Duplicate day.
- Export itinerary.

Display numbered map markers for itinerary stop ordering.

Connect stops with dashed straight-line segments labelled as itinerary connections, not actual road routes.

Recalculate estimates and schedule conflicts when stops are reordered.

## 18. Preconfigured itineraries

Include editable itinerary templates such as:

- One Day in North Goa.
- One Day in South Goa.
- Three-Day Goa Adventure.
- Weekend Beach Escape.
- Five-Day Complete Goa Experience.
- Goa on a Budget.
- Goa Nightlife Weekend.
- Heritage and Culture Trail.
- Nature and Photography Trip.

Use source-backed places.

Templates must be copyable into the user's personal trip workspace.

## 19. My Trips workspace

Create a functional trip management system.

Each trip should support:

- Trip name.
- Destination.
- Dates or flexible duration.
- Traveller count.
- Accommodation location.
- Daily itineraries.
- Saved locations.
- Travel checklist.
- Expense tracker.
- Personal notes.
- Progress tracking.

Support creating, editing, duplicating and deleting trips.

Persist changes immediately to IndexedDB.

Provide confirmation for destructive actions.

Do not delete user trips when application updates or new destination data are installed.

## 20. Saved places and checklist system

Allow users to save places into custom collections.

Examples:

- Want to visit.
- Cafés to try.
- Beaches bucket list.
- Photography spots.
- Goa December trip.

Implement visit statuses:

- Want to visit.
- Planned.
- Visited.
- Skipped.

Allow custom checklist items unrelated to places, such as:

- Book accommodation.
- Pack sunscreen.
- Rent a scooter.
- Carry identification.
- Download itinerary.
- Check weather before departure.

Users can add, edit, complete, delete and reorder items.

Display trip progress as:

```
Completed activities / Total non-skipped activities × 100
```

Handle trips with no scheduled activities without division-by-zero errors.

Keep place-level visit status separate from trip activity completion where necessary.

## 21. Budget and expense planner

Use INR as the default currency for Goa.

Allow estimated expenses and actual expenses to be tracked separately.

Expense categories:

- Accommodation.
- Food.
- Transportation.
- Activities.
- Entry fees.
- Shopping.
- Miscellaneous.

Support:

- Daily expense summaries.
- Total trip expense.
- Expense per person.
- Remaining budget.
- Budget warnings.
- Custom expense entries.
- Edit and delete expenses.

Never present unknown costs as zero.

Clearly distinguish confirmed amounts from estimated ranges.

If some activity costs are unknown, show that the estimated total is incomplete.

## 22. Surprise Me feature

Create a spontaneous travel discovery module.

Allow the user to select:

- Available time.
- Maximum travel distance.
- Budget.
- Current mood.
- Activity preference.

Moods:

- Relaxed.
- Hungry.
- Adventurous.
- Romantic.
- Party.
- Curious.
- Scenic.

Filter suitable places and randomly select from a weighted shortlist.

Avoid repeatedly recommending the same place within the current session.

Provide:

- Show on map.
- Save.
- Add to trip.
- Try another.

Explain why the place was recommended.

## 23. Nearby exploration

Use the browser Geolocation API.

Never request location automatically on initial page load.

Request location only after the user selects Locate Me or Explore Nearby.

Handle:

- Permission granted.
- Permission denied.
- Location unavailable.
- Timeout.
- Unsupported browser.

Allow manual selection of a starting location using the local place catalogue or a map pin.

Implement configurable distance radii:

- 1 km.
- 3 km.
- 5 km.
- 10 km.
- 25 km.

Calculate straight-line distance locally.

Avoid transmitting precise user location to external services unnecessarily.

## 24. Local database architecture

Use Dexie.js with IndexedDB.

Create versioned stores for:

- preferences
- trips
- tripDays
- tripActivities
- savedPlaces
- collections
- collectionItems
- visitHistory
- checklistItems
- expenses
- customPlaces
- notes

Every user-created record should have a unique ID, creation timestamp and updated timestamp.

Use UUIDs where appropriate.

Separate destination catalogue data from personal user data.

Implement:

- Schema migrations.
- Data validation.
- Referential integrity through application logic.
- Atomic updates using transactions.
- Storage error handling.
- JSON backup and restore.

Never store API secrets in browser storage.

Explain that browser storage is device-specific and may be cleared by the user or browser.

## 25. Sharing and exports

Implement free, client-side exports.

Support:

- Printable itinerary.
- Save as PDF using browser print functionality.
- Trip JSON export.
- Validated JSON import.
- Checklist export.
- Expense CSV export.
- GeoJSON export for selected locations.
- GPX waypoint export.

Provide optional shareable itinerary URLs using compact, encoded itinerary data where payload size permits.

For larger itineraries, use JSON file sharing.

Do not include precise home addresses, personal notes or expense records in public share payloads by default.

Shared itineraries must be validated before being imported.

Do not imply that sharing provides real-time collaboration or cloud synchronization.

## 26. Offline PWA functionality

Make the application installable on compatible browsers.

Create:

- Web application manifest.
- Application icons.
- Service worker.
- Offline status indicator.
- Update notification.
- App-shell caching.

Cache locally bundled destination datasets and application assets.

Offline mode must support:

- Previously available place catalogue.
- Local search.
- Saved places.
- Existing trips.
- Itinerary generation.
- Checklists.
- Budget tracking.
- Notes.

Do not bulk-cache public map tiles for offline downloads unless explicitly authorized by the map provider.

When the online basemap is unavailable, display an honest offline notice and retain a usable list interface.

Optionally support an independently generated, properly licensed regional offline map pack in a future module.

Do not claim that complete offline maps are implemented unless they actually are.

## 27. Photography and media

Use Wikimedia Commons, user-owned imagery or explicitly licensed media.

Every reused photograph must have recorded attribution and licence metadata.

Store permitted image assets locally where practical.

Use responsive image loading and lazy loading.

If a photograph is unavailable, show a designed category-specific illustration or placeholder.

Never use an unrelated stock photograph while presenting it as a real photograph of the location.

Do not scrape images from Google Images or commercial travel websites.

## 28. Proposed repository structure

```
roam/
├── public/
│   ├── icons/
│   ├── images/
│   ├── data/
│   │   ├── destinations.json
│   │   └── goa/
│   │       ├── places.json
│   │       ├── places.geojson
│   │       ├── collections.json
│   │       ├── itineraries.json
│   │       └── metadata.json
│   └── licenses/
│
├── src/
│   ├── app/
│   ├── assets/
│   ├── components/
│   │   ├── ui/
│   │   ├── layout/
│   │   ├── map/
│   │   ├── places/
│   │   ├── filters/
│   │   ├── trips/
│   │   ├── itinerary/
│   │   └── checklist/
│   ├── pages/
│   ├── features/
│   │   ├── discovery/
│   │   ├── recommendations/
│   │   ├── planner/
│   │   ├── budget/
│   │   ├── saved/
│   │   └── sharing/
│   ├── algorithms/
│   │   ├── distance.ts
│   │   ├── ranking.ts
│   │   ├── clustering.ts
│   │   ├── itinerary.ts
│   │   └── optimization.ts
│   ├── database/
│   ├── repositories/
│   ├── services/
│   ├── stores/
│   ├── hooks/
│   ├── schemas/
│   ├── types/
│   ├── config/
│   ├── utils/
│   └── styles/
│
├── scripts/
│   ├── import_osm.py
│   ├── normalize_places.py
│   ├── validate_data.py
│   └── requirements.txt
│
├── tests/
│   ├── unit/
│   ├── integration/
│   └── e2e/
│
├── docs/
│   ├── ARCHITECTURE.md
│   ├── DATA_SOURCES.md
│   ├── DATA_LICENSES.md
│   └── DEPLOYMENT.md
│
├── .github/workflows/
├── README.md
├── PLAN.md
├── TASKS.md
├── AGENTS.md
├── package.json
├── package-lock.json
└── vite.config.ts
```

Adjust the structure if necessary, but maintain clear separation between presentation, domain logic, storage and geographic services.

## 29. System architecture

Implement the following logical flow:

```
User Interface
      │
      ▼
Feature Modules
      │
      ├── Discovery Engine
      ├── Search Engine
      ├── Recommendation Engine
      ├── Itinerary Optimizer
      ├── Budget Engine
      └── Checklist Manager
      │
      ▼
Repository Interfaces
      │
      ├── Static Geographic Datasets
      └── IndexedDB Personal Storage

Map Module
      │
      ├── MapLibre GL JS
      ├── OpenFreeMap Basemap
      └── Local GeoJSON Place Layers
```

Keep algorithms as pure TypeScript functions wherever practical so they can be tested independently.

Define a destination configuration containing:

- Destination ID.
- Display name.
- Country.
- Currency.
- Time zone.
- Center coordinates.
- Bounding geometry.
- Dataset paths.
- Supported categories.
- Regional configuration.

Adding a destination should require new data and configuration rather than new business logic.

## 30. Performance requirements

- Lazy-load nonessential pages.
- Use code splitting.
- Cluster large marker datasets.
- Avoid unnecessary component re-renders.
- Memoize expensive search and geographic calculations.
- Debounce search input.
- Use Web Workers for expensive computations if profiling shows a need.
- Lazy-load images.
- Optimize data payloads.
- Prevent map event listener leaks.
- Provide loading skeletons.
- Handle slow networks gracefully.

Aim for Lighthouse performance and accessibility scores of 90 or above where achievable under documented test conditions.

Do not claim these scores without measuring them.

## 31. Security and privacy

- Validate imported data with Zod.
- Sanitize external URLs.
- Prevent cross-site scripting.
- Avoid unsafe HTML injection.
- Treat imported descriptions as untrusted content.
- Do not expose secrets.
- Do not collect precise location without permission.
- Do not add invasive analytics.
- Do not transmit personal trip information by default.
- Provide a Clear Personal Data option.
- Require confirmation before deleting personal data.
- Provide a privacy information page.

Display appropriate OpenStreetMap attribution, image attribution and applicable open-source licence notices.

## 32. Testing requirements

Write unit tests for:

- Haversine distance calculations.
- Coordinate validation.
- Search and filtering.
- Recommendation scoring.
- Missing-data handling.
- Itinerary generation.
- Route ordering.
- Mandatory activity preservation.
- Schedule conflicts.
- Budget calculations.
- Progress calculations.
- JSON import validation.

Write integration tests for:

- Saving places.
- Creating trips.
- Editing itineraries.
- Completing checklist items.
- Persistent data.
- Database migrations.

Write Playwright end-to-end tests for:

1. Open the application.
2. Select Goa.
3. Search for a real place.
4. Apply category filters.
5. Select a result.
6. Save a place.
7. Create a three-day trip.
8. Generate an itinerary.
9. Reorder an activity.
10. Complete a checklist item.
11. Add an expense.
12. Reload and verify persistence.
13. Export and import a trip.
14. Deny location permission and verify graceful fallback.
15. Simulate map network failure.
16. Verify offline access to local trip information.
17. Verify mobile navigation and responsive layouts.

Mock external map and network services in automated tests where necessary to avoid unreliable test results.

## 33. Free deployment

Configure deployment for a public, non-commercial GitHub Pages portfolio project.

Create a GitHub Actions workflow that:

1. Installs dependencies.
2. Runs linting.
3. Runs type checking.
4. Runs tests.
5. Builds the application.
6. Publishes the Vite production output.

Configure the correct Vite base path for repository deployments.

Use base-aware asset and dataset URLs.

The application should run locally with:

```
npm ci
npm run dev
```

Additional commands:

```
npm run lint
npm run typecheck
npm run test
npm run test:e2e
npm run build
npm run preview
npm run validate:data
```

Provide setup instructions for optional geographic data imports separately.

The primary application must run without any required environment variables, API keys or billing accounts.

## 34. Development phases

Implement the application incrementally.

Phase 1 — Foundation:

- Initialize project.
- Configure dependencies.
- Set up routing.
- Create design system.
- Define data schemas.
- Implement destination configuration.

Phase 2 — Geographic discovery:

- Integrate MapLibre.
- Add OpenFreeMap.
- Build data importer.
- Add Goa dataset.
- Implement markers, filters and search.
- Create place details.

Phase 3 — Personal storage:

- Configure IndexedDB.
- Implement saved places.
- Implement collections.
- Implement visit history.
- Implement trip management.

Phase 4 — Intelligent planning:

- Implement recommendation engine.
- Implement hidden gems.
- Implement itinerary generation.
- Build timeline.
- Implement trip editing.

Phase 5 — Travel utilities:

- Implement budget tracker.
- Implement checklist system.
- Implement nearby exploration.
- Implement Surprise Me.
- Implement exports.

Phase 6 — Production readiness:

- PWA functionality.
- Responsive testing.
- Accessibility improvements.
- Error handling.
- Performance optimization.
- Documentation.
- Deployment workflow.

After each phase, run relevant tests and update TASKS.md.

Do not stop after generating architecture documents or frontend scaffolding.

## 35. Definition of done

The MVP is complete when:

- The application runs locally.
- Goa can be explored on an interactive map.
- Source-backed places are available.
- Search and category filters work.
- Markers open place details.
- Places can be saved persistently.
- Trips can be created and edited.
- Personalized multi-day itineraries can be generated.
- Activities can be reordered.
- Checklists can be completed.
- Expenses can be tracked.
- Saved trips survive page reloads.
- Local trip data remains usable offline after initial caching.
- Imports and exports work.
- Desktop and mobile interfaces work.
- Required attributions are visible.
- No mandatory paid APIs or subscriptions are used.
- Type checking, linting, tests and production build pass.

## 36. Final execution instructions

Start by inspecting the current workspace.

Then:

1. Create PLAN.md, TASKS.md and AGENTS.md.
2. Initialize the project and install necessary dependencies.
3. Implement the actual application in the specified phases.
4. Acquire and validate available geographic data.
5. Build functional user interfaces.
6. Implement and test the algorithms.
7. Run the application and inspect the browser output where tools permit.
8. Fix runtime, compilation and integration errors.
9. Complete documentation.
10. Prepare the deployment configuration.

Make reasonable technical decisions without asking unnecessary questions.

If external access is blocked, implement the local fallback and document the exact remaining data acquisition steps.

Do not claim that a feature works if it has not been implemented and tested.

At the end, provide:

- Implemented feature summary.
- Architecture summary.
- File structure.
- Installation instructions.
- Test and build results.
- Data provenance and licensing summary.
- Known limitations.
- Remaining work, if any.
- GitHub Pages deployment instructions.

Build ROAM as a genuinely usable travel application, not just a visually attractive prototype.

## **5. How the itinerary optimization will work**

One of the strongest technical components of this project will be the combination of geographical analysis and personalized itinerary optimization.

You can implement this without artificial intelligence APIs. It is fundamentally a **multi-constraint recommendation and combinatorial optimization problem**.

As the application develops, this algorithm could become one of its most technically valuable features.

## **6. Sample trip workspace**

Here is an interactive example of how a tourist could track their Goa trip inside ROAM.

## **Goa Adventure**

3 days · 12 experiences

Trip completion

## **0%**

0 of 12 experiences completed

Day 1Day 2Day 3

**Day 1 — North Goa**

Explore Aguada Fort

Relax at Candolim Beach

Visit Chapora Fort

Watch the sunset at Vagator

Reset trip checklist

This is a demonstration of the checklist functionality, not a verified travel schedule.

## **7. Verified free development resources**

| Resource                      | Official website                                                                                                 |
| ----------------------------- | ---------------------------------------------------------------------------------------------------------------- |
| MapLibre GL JS                | [maplibre.org](https://maplibre.org/?utm_source=chatgpt.com)                                                     |
| OpenFreeMap                   | [openfreemap.org](https://openfreemap.org/?utm_source=chatgpt.com)                                               |
| OpenStreetMap                 | [openstreetmap.org](https://www.openstreetmap.org/?utm_source=chatgpt.com)                                       |
| Geofabrik geographic datasets | [Download Western India data](https://download.geofabrik.de/asia/india/western-zone.html?utm_source=chatgpt.com) |
| Geographic calculations       | [turfjs.org](https://turfjs.org/?utm_source=chatgpt.com)                                                         |
| Browser database              | [dexie.org](https://dexie.org/?utm_source=chatgpt.com)                                                           |
| Local search                  | [fusejs.io](https://www.fusejs.io/?utm_source=chatgpt.com)                                                       |
| Openly licensed photographs   | [Wikimedia Commons](https://commons.wikimedia.org/?utm_source=chatgpt.com)                                       |
| UI components                 | [ui.shadcn.com](https://ui.shadcn.com/?utm_source=chatgpt.com)                                                   |
| Free prototype hosting        | [GitHub Pages](https://pages.github.com/?utm_source=chatgpt.com)                                                 |

### **Important limitations of the zero-cost approach**

OpenFreeMap's public service does not require an API key, and Geofabrik provides downloadable OpenStreetMap extracts. Wikimedia Commons media can be reused according to each file's licence.&#x20;

[image](https://www.google.com/s2/favicons?domain=https://openfreemap.org\&sz=32)

OpenFreeMap+2



However, there are some deliberate architectural trade-offs:

- **No live business ratings:** Commercial reviews and real-time popularity data are not automatically available through OpenStreetMap.

- **No automatic cross-device synchronization:** User information is stored locally for the initial version.

- **No accurate road navigation engine:** The MVP uses geographical distance estimates and external navigation links.

- **Partial offline support:** Trips, checklists and place data work offline, but complete offline basemaps require additional implementation.

- **Hosting limitations:** GitHub Pages is suitable for a non-commercial portfolio project, but its terms restrict commercial SaaS hosting.&#x20;

  [image](https://www.google.com/s2/favicons?domain=https://docs.github.com\&sz=32)

  GitHub Docs

- **Data verification:** Lesser-known spots, cafés, opening hours and prices require editorial verification.

The project name, branding, PWA architecture and local-first storage are design decisions I have selected to keep development practical and eliminate mandatory service costs. The application itself has not yet been implemented or tested.

## **8. Future expansion — beyond the MVP**

| Feature                       | Potential implementation                          |
| ----------------------------- | ------------------------------------------------- |
| Community-added hidden gems   | Moderated user submissions                        |
| Collaborative trips           | Shared backend with authentication                |
| Travel social network         | Public profiles and experience sharing            |
| Travel heatmaps               | Consented, aggregated visitation data             |
| Intelligent travel assistant  | Locally hosted open-source LLM                    |
| Real road route optimization  | Self-hosted OSRM or Valhalla                      |
| Augmented reality exploration | WebXR                                             |
| Fully offline maps            | Regional PMTiles map packs                        |
| Native Android and iOS app    | Capacitor or Flutter                              |
| Travel gamification           | Achievements, exploration levels and badges       |
| Emergency assistance          | Verified emergency contacts and nearby facilities |
| Local event discovery         | Licensed event feeds and moderated submissions    |

Some of these future features would require hosting infrastructure or substantial computing resources, so they are not included in the guaranteed zero-mandatory-cost MVP.

**The long-term vision should be to make ROAM a geographical discovery platform, not merely a trip planner — a platform where tourists can discover what to experience, where to go, when to visit and how to organize their entire journey from a single interactive map.**