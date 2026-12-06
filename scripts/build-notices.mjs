import { copyFile, readFile, readdir, writeFile } from 'node:fs/promises'
import path from 'node:path'
import { fileURLToPath } from 'node:url'

const root = fileURLToPath(new URL('../', import.meta.url))
const licences = path.join(root, 'public', 'licenses')
const read = (file) => readFile(file, 'utf8')
const lock = JSON.parse(await read(path.join(root, 'package-lock.json')))
const sections = [
  'Roam bundled software and font notices',
  'Original software: MIT.txt. Geographic data: ODbL-1.0.txt. Photographs: ../media/credits.json.',
]
for (const [directory, entry] of Object.entries(lock.packages)) {
  const name = directory.split('node_modules/').at(-1)
  if (!directory || (entry.dev && !name.startsWith('workbox-'))) continue
  const folder = path.join(root, directory)
  let files
  try {
    files = await readdir(folder, { withFileTypes: true })
  } catch (error) {
    if (error.code === 'ENOENT' && entry.optional) continue
    throw error
  }
  const names = files
    .filter((f) => f.isFile() && /^(?:licen[cs]e|copying|notice)(?:[-.].+)?$/i.test(f.name))
    .map((f) => f.name)
    .sort()
  const texts = await Promise.all(names.map((n) => read(path.join(folder, n))))
  if (!texts.length && name === 'murmurhash-js') {
    const body = await read(path.join(folder, 'README.md'))
    const pos = body.indexOf('## License (MIT)')
    if (pos >= 0) texts.push(body.slice(pos))
  }
  if (!texts.length && name === '@mapbox/jsonlint-lines-primitives') {
    texts.push(await read(path.join(licences, 'mapbox-jsonlint.txt')))
  }
  if (!texts.length) throw new Error('Review missing licence text for ' + name)
  sections.push(name + ' ' + entry.version + '\n' + texts.map((t) => t.trim()).join('\n\n'))
}
await copyFile(path.join(root, 'LICENSE'), path.join(licences, 'MIT.txt'))
await writeFile(path.join(licences, 'notices.txt'), sections.join('\n\n') + '\n')
