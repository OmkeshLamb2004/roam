# Goa catalogue

The application ships with 256 named OpenStreetMap places, six editorial collections and nine editable itinerary templates. Record IDs include the OSM element type and ID. Each place links back to its element. The download and processing scripts run during data preparation. The browser reads only the bundled catalogue.

## Source and licence

The packaged geography comes from the OpenStreetMap France Goa extract. The snapshot timestamp is 5 December 2026 at 00:27:36 UTC. The original 7,641,856-byte PBF has SHA-256 `230a5bf8a406cd86b0024ef12c6660bc770cd977637ebf66b950daf422c4eea4`. The source timestamp, download date (UTC), checksum, counts and licence URL are also in `public/data/goa/metadata.json`. [OpenStreetMap France extracts](https://download.openstreetmap.fr/extracts/asia/india/)

© OpenStreetMap contributors. The derived place database, GeoJSON and district outlines are available under the Open Data Commons Open Database License 1.0. Keep visible attribution in the catalogue and map, and retain the attribution and licence when redistributing the data. [OSM attribution and copyright](https://www.openstreetmap.org/copyright) · [ODbL 1.0](https://opendatacommons.org/licenses/odbl/1-0/)

## Coverage and processing

The importer uses PyOsmium to assemble ways and multipolygon relations from OSM. It uses original coordinates for nodes, half-length positions for linear features and representative points inside polygons. Where a beach polygon straddles the administrative shoreline, it uses a point on the intersecting portion. These markers identify geographic features; entrances, trails and ferry landings can be elsewhere.

Every included point falls inside Goa’s state relation and a district relation in the source extract. The current extract includes North Goa, South Goa and Kushavati. The bundled boundary GeoJSON contains simplified shapes suitable for display. Point filtering uses the unsimplified original polygons. [Goa state](https://www.openstreetmap.org/relation/11251493) · [North Goa](https://www.openstreetmap.org/relation/1997193) · [South Goa](https://www.openstreetmap.org/relation/1997194) · [Kushavati](https://www.openstreetmap.org/relation/20712447)

The importer normalizes OSM tags to travel categories, checks access flags, and omits unnamed records, known duplicates and identified restricted sites. Category caps and geographic sampling give the collection variety. Selection order carries no visitor counts or ratings. OSM is community-maintained. Opening hours, accessibility tags and fees appear only when present in the extract. Local conditions, public access and business status can change.

Independent original editorial notes live in `public/data/goa/editorial.json`, keyed by permanent place ID. Each note carries its own reference. The generated catalogue joins the notes for offline access. Collection and itinerary selections are suggestions by Roam. Times, routes and availability require travellers’ judgment. [Goa Tourism Development Corporation](https://goa-tourism.com/) · [UNESCO’s Churches and Convents of Goa](https://whc.unesco.org/en/list/234/)

## Optional rebuild on Windows

Use Python 3.11 or newer. In the Roam directory, run the following commands in PowerShell.

```powershell
py -m venv .venv
.\.venv\Scripts\python.exe -m pip install -r scripts\requirements.txt
.\.venv\Scripts\python.exe scripts\import_osm.py --download "$env:TEMP\roam-goa.osm.pbf"
npm run validate:data
```

The download command reuses its named cache file. Choose a new path for a new snapshot. For an existing PBF, including a Geofabrik Western Zone extract, supply the local input and its actual source URL.

```powershell
.\.venv\Scripts\python.exe scripts\import_osm.py --input D:\Data\western-zone-latest.osm.pbf --source-url https://download.geofabrik.de/asia/india/western-zone-latest.osm.pbf
npm run validate:data
```

The importer requires complete Goa state and district relations and reports missing featured IDs before replacing the packaged dataset. If OSM contributors merge or replace features, inspect the original OSM records and update the curated references. The validator cross-checks IDs, geometry, bounds, categories, licence metadata and every collection and template stop. [Geofabrik Western Zone](https://download.geofabrik.de/asia/india/western-zone.html) · [PyOsmium geometry documentation](https://docs.osmcode.org/pyosmium/latest/user_manual/03-Working-with-Geometries/)
