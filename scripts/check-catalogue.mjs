import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { z } from "zod";

const root = new URL("../public/", import.meta.url);
async function read(path) {
  return JSON.parse(await readFile(new URL(path, root), "utf8"));
}

const text = z.string().trim().min(1);
const coordinate = z.tuple([z.number().min(-180).max(180), z.number().min(-90).max(90)]);
const safeUrl = z.string().url().regex(/^https?:\/\//);
const placeSchema = z.object({
  id: text, destinationId: text, name: text, category: text, region: text,
  lon: z.number().min(-180).max(180), lat: z.number().min(-90).max(90),
  tags: z.array(text), source: safeUrl, sourceId: text,
  verificationStatus: z.enum(["source-backed","editorially-reviewed"]),
  alternateNames: z.array(text).optional(), locality: text.optional(),
  website: safeUrl.optional(), editorialSource: safeUrl.optional(),
  description: text.optional(), openingHours: text.optional()
});
const destinationSchema = z.object({
  id: text, name: text, center: coordinate, bounds: z.tuple([coordinate,coordinate]),
  currency: z.string().length(3), placesPath: text, regions: z.array(text),
  categories: z.array(text), geojson: text, metadata: text,
});

const destinations = z.array(destinationSchema).nonempty().parse(await read("data/destinations.json"));
const seen = new Set();
for (const destination of destinations) {
  assert(!seen.has(destination.id), `Duplicate destination ${destination.id}`);
  seen.add(destination.id);
  const data = await Promise.all([
    read(destination.placesPath), read(destination.geojson), read(destination.metadata),
    read(`data/${destination.id}/collections.json`), read(`data/${destination.id}/itineraries.json`)
  ]);
  const [rawPlaces, geo, metadata, collections, itineraries] = data;
  const places = z.array(placeSchema).nonempty().parse(rawPlaces);
  const ids = new Set();
  const [[west,south], [east,north]] = destination.bounds;
  for (const p of places) {
    assert(!ids.has(p.id), `Duplicate place ${p.id}`);
    ids.add(p.id);
    assert.equal(p.destinationId, destination.id);
    assert(destination.categories.includes(p.category), p.category);
    assert(destination.regions.includes(p.region), p.region);
    assert(west <= p.lon && p.lon <= east && south <= p.lat && p.lat <= north, `Out of bounds: ${p.id}`);
    assert.equal(p.source, `https://www.openstreetmap.org/${p.sourceId}`);
    assert.equal(p.id, `osm-${p.sourceId.replace("/", "-")}`);
    assert.match(p.sourceId,/^(node|way|relation)\/[1-9][0-9]*$/);
    assert.equal(p.tags.length, new Set(p.tags).size);
  }
  assert.equal(geo.type, "FeatureCollection");
  assert.equal(geo.features.length, places.length);
  for (const [i,p] of places.entries()) {
    const f = geo.features[i];
    assert.equal(f.id, p.id);
    assert.equal(f.properties.id,p.id);
    assert.equal(f.geometry.type, "Point");
    assert.deepEqual(f.geometry.coordinates, [p.lon,p.lat]);
  }
  assert.equal(metadata.count, places.length);
  assert.equal(metadata.licence, "ODbL 1.0");
  assert(Number.isFinite(Date.parse(metadata.sourceUpdatedAt)), "Missing extract timestamp");
  z.array(z.object({id:text,title:text,description:text,placeIds:z.array(text).nonempty()})).parse(collections);
  z.array(z.object({id:text,title:text,description:text,days:z.array(z.object({
    title:text,placeIds:z.array(text).nonempty()
  })).nonempty()})).parse(itineraries);
  for (const list of [...collections, ...itineraries.flatMap(t => t.days)]) {
    for (const id of list.placeIds) assert(ids.has(id), `Unknown curated place: ${id}`);
  }
  console.log(`${destination.name}: ${places.length} validated places, ${destination.regions.length} districts, ${collections.length} collections, ${itineraries.length} itinerary templates.`);
}
