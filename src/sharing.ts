import { meta, tripSchema, type Trip, type Place } from './model'
export function download(name: string, content: string, type = 'application/json') {
  const url = URL.createObjectURL(new Blob([content], { type })),
    a = document.createElement('a')
  a.href = url
  a.download = name
  a.click()
  setTimeout(() => URL.revokeObjectURL(url), 2000)
}
export function importTrip(value: unknown, ids: Set<string>, dest: string) {
  const t = tripSchema.parse(value)
  if (
    t.destination !== dest ||
    t.days.length !== t.options.days ||
    t.days.flat().some((a) => !ids.has(a.placeId)) ||
    t.expenses.some((e) => e.day > t.days.length)
  )
    throw new Error('This trip refers to unavailable places or days.')
  return { ...t, ...meta() }
}
export async function readJson(file: File) {
  if (file.size > 5_000_000) throw new Error('Choose a JSON file smaller than 5 MB.')
  return JSON.parse(await file.text()) as unknown
}
const escapeXml = (s: string) =>
  s.replace(
    /[&<>"']/g,
    (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&apos;' })[c]!,
  )
const csvCell = (value: string | number) =>
  '"' +
  String(value)
    .replace(/^[=+@-]/, "'$&")
    .replaceAll('"', '""') +
  '"'
export function exportTrip(t: Trip, format: string, places: Map<string, Place>) {
  const stops = t.days
    .flat()
    .map((a) => places.get(a.placeId))
    .filter((p): p is Place => !!p)
  if (format === 'print') {
    window.print()
    return
  }
  if (format === 'csv') {
    const rows = [
      ['Day', 'Category', 'Description', 'Type', 'Amount'],
      ...t.expenses.map((e) => [e.day, e.category, e.label, e.kind, e.amount]),
    ]
    download('expenses.csv', rows.map((row) => row.map(csvCell).join(',')).join('\r\n'), 'text/csv')
    return
  }
  if (format === 'checklist') {
    download(
      'checklist.txt',
      t.checklist.map((i) => (i.done ? '[x] ' : '[ ] ') + i.label).join('\n'),
      'text/plain',
    )
    return
  }
  if (format === 'geojson') {
    download(
      'places.geojson',
      JSON.stringify({
        type: 'FeatureCollection',
        attribution: '© OpenStreetMap contributors',
        license: 'https://opendatacommons.org/licenses/odbl/1-0/',
        features: stops.map((p) => ({
          type: 'Feature',
          properties: { name: p.name, source: p.source },
          geometry: { type: 'Point', coordinates: [p.lon, p.lat] },
        })),
      }),
    )
    return
  }
  if (format === 'gpx') {
    download(
      'places.gpx',
      '<?xml version="1.0"?><gpx version="1.1" creator="Roam" xmlns="http://www.topografix.com/GPX/1/1">' +
        '<metadata><copyright author="OpenStreetMap contributors"><license>https://opendatacommons.org/licenses/odbl/1-0/</license></copyright></metadata>' +
        stops
          .map(
            (p) =>
              '<wpt lat="' +
              p.lat +
              '" lon="' +
              p.lon +
              '"><name>' +
              escapeXml(p.name) +
              '</name><link href="' +
              escapeXml(p.source) +
              '"/></wpt>',
          )
          .join('') +
        '</gpx>',
      'application/gpx+xml',
    )
    return
  }
  download('roam-trip.json', JSON.stringify(t, null, 2))
}
export async function copyText(value: string) {
  try {
    await navigator.clipboard.writeText(value)
  } catch {
    window.prompt('Select and copy', value)
  }
}
export function shareUrl(t: Trip) {
  const shared = {
    ...t,
    name: t.name,
    notes: '',
    expenses: [],
    checklist: [],
    options: { ...t.options, origin: '', budget: 0, date: '' },
    days: t.days.map((d) => d.map((a) => ({ ...a, note: '', status: 'Planned' }))),
  }
  const bytes = new TextEncoder().encode(JSON.stringify(shared))
  if (bytes.length > 5500) throw new Error('Use the trip JSON export for a trip of this size.')
  return (
    location.href.split('#')[0] +
    '#/trips?share=' +
    encodeURIComponent(btoa(Array.from(bytes, (b) => String.fromCharCode(b)).join('')))
  )
}
export const decodeTrip = (s: string) =>
  JSON.parse(new TextDecoder().decode(Uint8Array.from(atob(s), (c) => c.charCodeAt(0)))) as unknown
