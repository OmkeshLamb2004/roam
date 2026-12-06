"""Build the bundled Goa catalogue from a local OSM PBF; downloads are opt-in."""
import argparse
import hashlib
import json
import re
import tempfile
from collections import Counter, defaultdict
from datetime import datetime, timezone
from pathlib import Path
from urllib.parse import urlsplit
from urllib.request import urlopen

import osmium
from shapely import from_wkb
from shapely.geometry import Point, LineString, mapping

ROOT = Path(__file__).resolve().parents[1]
OUTPUT = ROOT / "public" / "data" / "goa"
SOURCE = "https://download.openstreetmap.fr/extracts/asia/india/goa-latest.osm.pbf"
LICENCE = "https://opendatacommons.org/licenses/odbl/1-0/"
DISTRICTS = {1997193: "North Goa", 1997194: "South Goa", 20712447: "Kushavati"}
STATE = 11251493
FEATURED = [
    "osm-relation-8111859", "osm-node-1687185066", "osm-relation-15959326",
    "osm-node-1241285499", "osm-relation-3569663", "osm-way-128594641",
    "osm-way-128565248", "osm-relation-6411419", "osm-way-90307703",
    "osm-relation-17864734", "osm-relation-19107932", "osm-way-194550880",
]
# These caps retain variety across categories instead of letting restaurants dominate.
LIMITS = {"beach":40,"heritage":25,"fort":16,"nature":23,"viewpoint":12,
          "park":10,"food":26,"cafe":22,"nightlife":15,"art":16,"market":15,
          "adventure":12,"wellness":8,"shopping":8,"attraction":14}
PARK_TYPES = {"park","garden","recreation_ground"}
HERITAGE_TYPES = {"ruins","archaeological_site","monument","memorial","wayside_shrine","tomb"}
OUTDOOR = {"beach","fort","nature","viewpoint","park"}
TAG_KEYS = ["historic","tourism","natural","amenity","leisure","waterway","religion",
            "cuisine","shop","sport","place","surface","castle_type"]
# Duplicate features, a military-use island, and its secondary mapped representations.
EXCLUDED_IDS = {"osm-relation-6411420","osm-node-10242191208","osm-relation-8087592",
                "osm-way-156595303","osm-node-2714781658","osm-node-10230192199"}
# Publicly identifiable anchors help geographically sampled lists include key landmarks.
ANCHORS = {"osm-node-4270037210", "osm-way-280416231", "osm-node-1889370739",
           "osm-way-366205885", "osm-relation-6423947", "osm-way-128594643",
           "osm-way-90307701", "osm-way-199363593", "osm-way-265848074"}
INELIGIBLE_NAME = re.compile(r"\b(esz|eco[- ]sensitive zone|abandoned|military|private)\b", re.I)

def category(t, source_id):
    if source_id == "osm-node-1687185066":
        return "heritage"
    if t.get("natural") == "beach":
        return "beach"
    if t.get("historic") in {"fort","castle"} or t.get("castle_type") == "fortress":
        return "fort"
    if t.get("tourism") in {"gallery","museum","artwork"} or t.get("amenity") == "arts_centre":
        return "art"
    if t.get("historic") in HERITAGE_TYPES or t.get("amenity") == "place_of_worship" or t.get("heritage"):
        return "heritage"
    if t.get("tourism") == "viewpoint":
        return "viewpoint"
    if t.get("waterway") == "waterfall" or t.get("leisure") in {"nature_reserve","bird_hide"} or t.get("place") == "island":
        return "nature"
    if t.get("leisure") in PARK_TYPES:
        return "park"
    if t.get("amenity") == "marketplace":
        return "market"
    if t.get("amenity") == "cafe":
        return "cafe"
    if t.get("amenity") == "restaurant":
        return "food"
    if t.get("amenity") in {"nightclub","bar","pub"}:
        return "nightlife"
    if t.get("shop") in {"craft","gift","art","jewelry","mall","antiques","books"}:
        return "shopping"
    if t.get("leisure") == "spa" or t.get("sport") == "yoga":
        return "wellness"
    if t.get("sport") in {"surfing","scuba_diving","kayaking","climbing","sailing","canoe"} or t.get("leisure") == "water_park":
        return "adventure"
    if t.get("tourism") == "attraction":
        return "attraction"
    return None

def name_key(value):
    return " ".join(sorted(re.findall(r"\w+", value.casefold())))

def eligible(tags):
    return not (
        tags.get("access") in {"private","no","permit","military"}
        or tags.get("foot") in {"no","private"}
        or tags.get("military") or tags.get("landuse") == "military"
        or tags.get("disused") == "yes" or tags.get("abandoned") == "yes"
        or tags.get("construction") or tags.get("proposed")
    )

def collect(path):
    geometry = osmium.geom.WKBFactory()
    records, boundaries = {}, {}
    processor = osmium.FileProcessor(path).with_locations().with_areas()
    timestamp = processor.header.get("osmosis_replication_timestamp")
    for obj in processor:
        if not obj.tags:
            continue
        if obj.is_area():
            key = ("way" if obj.from_way() else "relation", obj.orig_id())
        elif obj.is_node():
            key = ("node", obj.id)
        elif obj.is_way():
            key = ("way", obj.id)
        else:
            continue
        if obj.is_area() and key[0] == "relation" and key[1] in {*DISTRICTS, STATE}:
            boundaries[key[1]] = from_wkb(geometry.create_multipolygon(obj))
            continue
        name = obj.tags.get("name:en") or obj.tags.get("name")
        if not name or INELIGIBLE_NAME.search(name) or not eligible(obj.tags):
            continue
        source_id = f"osm-{key[0]}-{key[1]}"
        kind = category(obj.tags, source_id)
        if not kind or source_id in EXCLUDED_IDS:
            continue
        if obj.is_node() and obj.location.valid():
            shape = Point(obj.location.lon, obj.location.lat)
        elif obj.is_area():
            try:
                shape = from_wkb(geometry.create_multipolygon(obj))
            except (RuntimeError, ValueError):
                continue
        elif obj.is_way():
            coords = [(n.lon,n.lat) for n in obj.nodes if n.location.valid()]
            if len(coords) < 2 or obj.is_closed():  # Closed areas are handled after assembly.
                continue
            shape = LineString(coords)
        else:
            continue
        if shape.is_empty:
            continue
        records[source_id] = (name.strip(), key, kind, shape, dict(obj.tags))
    missing = ({STATE} | set(DISTRICTS)) - boundaries.keys()
    if missing:
        raise ValueError(f"Incomplete Goa boundary relations in extract: {sorted(missing)}")
    return records, boundaries, timestamp

def normalize(records, boundaries, editorials):
    result = []
    for uid, (name, key, kind, shape, t) in records.items():
        point = (shape.interpolate(0.5, normalized=True) if shape.geom_type == "LineString"
                 else shape.representative_point())
        if not boundaries[STATE].covers(point):
            # Coastal polygons can straddle the administrative shoreline.
            overlap = shape.intersection(boundaries[STATE])
            if overlap.is_empty:
                continue
            point = overlap.representative_point()
        region = next((label for rid, label in DISTRICTS.items() if boundaries[rid].covers(point)), None)
        if not region:
            continue
        tags = {value.replace("_"," ") for field in TAG_KEYS for value in t.get(field,"").split(";") if value}
        entry = {
            "id": uid, "destinationId": "goa", "name":name,
            "lat":round(point.y,6),"lon":round(point.x,6),"region":region,"category":kind,
            "source":f"https://www.openstreetmap.org/{key[0]}/{key[1]}",
            "sourceId":f"{key[0]}/{key[1]}", "verificationStatus":"source-backed"
        }
        aliases = sorted({n for tag in ("name","name:en","alt_name","official_name","name:kok","name:pt")
                          for n in t.get(tag,"").split(";") if n and n!=name})
        if aliases:
            entry["alternateNames"] = aliases
        locality = t.get("addr:suburb") or t.get("addr:city") or t.get("addr:village")
        if locality:
            entry["locality"] = locality
        if kind in OUTDOOR:
            entry["indoorOutdoor"] = "outdoor"
        if kind == "cafe":
            tags.add("coffee")
        if kind in {"fort","heritage"}:
            tags.add("culture")
        if kind == "beach":
            tags.add("coast")
        for osm_key, field in [("opening_hours","openingHours"),("wheelchair","wheelchair"),
                               ("fee","fee"),("wikidata","wikidata")]:
            if t.get(osm_key):
                entry[field] = t[osm_key]
        website = t.get("website") or t.get("contact:website")
        if website and urlsplit(website).scheme in {"http","https"} and urlsplit(website).netloc:
            entry["website"] = website
        if uid in editorials:
            text = editorials[uid]
            entry["description"] = text["description"]
            entry["editorialSource"] = text["reference"]
            if text.get("locality"):
                entry["locality"] = text["locality"]
            tags.update(text["tags"])
        entry["tags"] = sorted(tags)
        result.append(entry)
    return result

def selection(rows):
    featured_order = {uid: i for i, uid in enumerate(FEATURED)}
    rows.sort(key=lambda r: (featured_order.get(r["id"], len(FEATURED)), "wikidata" not in r, r["id"]))
    kept, counts, prior = [], Counter(), defaultdict(list)
    def accept(row):
        cat = row["category"]
        k = (cat, name_key(row["name"]))
        if counts[cat] >= LIMITS[cat]:
            return False
        radius = .04 if cat == "beach" else .005
        if any(abs(p["lat"]-row["lat"])<radius and abs(p["lon"]-row["lon"])<radius for p in prior[k]):
            return False
        kept.append(row)
        prior[k].append(row)
        counts[cat] += 1
        return True
    groups = defaultdict(list)
    for row in rows:
        if row["id"] in featured_order or row["id"] in ANCHORS:
            accept(row)
        else:
            # Round-robin within map cells supplies geographic coverage.
            groups[(row["category"], round(row["lat"]*20), round(row["lon"]*20))].append(row)
    # A deterministic shuffle avoids selecting all southerly cells before northern ones.
    cells = sorted(groups, key=lambda cell: hashlib.sha256(repr(cell).encode()).digest())
    for depth in range(max(map(len,groups.values()), default=0)):
        for key in cells:
            if depth < len(groups[key]):
                accept(groups[key][depth])
    return kept

def dump(name, value):
    path = OUTPUT / name
    with tempfile.NamedTemporaryFile("w", encoding="utf-8", dir=OUTPUT, delete=False) as tmp:
        json.dump(value,tmp,ensure_ascii=False,separators=(",",":"),allow_nan=False)
        tmp.write("\n")
    Path(tmp.name).replace(path)

def main():
    parser = argparse.ArgumentParser(description=__doc__)
    modes = parser.add_mutually_exclusive_group(required=True)
    modes.add_argument("--input",type=Path,help="Use an existing local Goa or Western Zone extract.")
    modes.add_argument("--download",type=Path,metavar="CACHE_PBF",
                       help="Fetch the Goa extract only if the given cache file is absent.")
    parser.add_argument("--source-url",default=SOURCE, help="Record the source of a supplied PBF.")
    args = parser.parse_args()
    path = args.input or args.download
    if args.download and not path.exists():
        path.parent.mkdir(parents=True,exist_ok=True)
        with urlopen(SOURCE,timeout=90) as stream, tempfile.NamedTemporaryFile(
            dir=path.parent,delete=False) as temp:
            while chunk := stream.read(1048576):
                temp.write(chunk)
        Path(temp.name).replace(path)
    with path.open("rb") as raw:
        digest = hashlib.file_digest(raw,"sha256").hexdigest()
    records, boundaries, time = collect(path)
    rows = selection(normalize(records,boundaries,json.loads((OUTPUT / "editorial.json").read_text("utf-8"))))
    missing = set(FEATURED) - {r["id"] for r in rows}
    if missing:
        raise ValueError(f"Featured places changed or missing; inspect before publishing: {missing}")
    if len(rows) < 150:
        raise ValueError(f"Only {len(rows)} eligible places: inspect the input.")
    dump("places.json", rows)
    dump("places.geojson", {"type":"FeatureCollection","features":[
        {"type":"Feature","id":p["id"],"geometry":{"type":"Point","coordinates":[p["lon"],p["lat"]]},
         "properties":{"id":p["id"],"name":p["name"],"category":p["category"],"region":p["region"]}}
        for p in rows]})
    dump("boundary.geojson", {"type":"FeatureCollection","features":[
        {"type":"Feature","properties":{"name":label,"source":f"https://www.openstreetmap.org/relation/{rid}"},
         "geometry":mapping(boundaries[rid].simplify(0.0007,preserve_topology=True))}
        for rid,label in DISTRICTS.items()]})
    metadata={"count":len(rows),"attribution":"© OpenStreetMap contributors","licence":"ODbL 1.0",
        "licenceUrl":LICENCE,"sourceUrl":args.source_url,"extractSha256":digest,
        "retrievedAt":datetime.now(timezone.utc).date().isoformat(),"sourceUpdatedAt":time,
        "goaBoundary":f"https://www.openstreetmap.org/relation/{STATE}",
        "regions":dict(Counter(r["region"] for r in rows)),
        "categories":dict(Counter(r["category"] for r in rows))}
    dump("metadata.json",metadata)
    print(json.dumps(metadata,ensure_ascii=True,indent=2))

if __name__ == "__main__":
    main()
