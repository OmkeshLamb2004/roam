import 'fake-indexeddb/auto'
import Dexie from 'dexie'
import { expect, it } from 'vitest'
import { Journal } from '../../src/db'
import { activity, defaults, makeTrip, meta } from '../../src/model'
it('migrates a v1 journal, saves atomically and restores a backup', async () => {
  const name = crypto.randomUUID(),
    old = new Dexie(name)
  old.version(1).stores({ trips: 'id,updatedAt', memories: 'id', prefs: 'id' })
  const t = makeTrip('Goa', 'goa', { ...defaults, days: 1 })
  await old.table('trips').add(t)
  old.close()
  const db = new Journal(name)
  await db.open()
  expect(db.verno).toBe(2)
  await Promise.all([
    db.editTrip(t.id, (n) => {
      n.days[0].push(activity('p'))
    }),
    db.editTrip(t.id, (n) => {
      n.checklist.push({ ...meta(), label: 'Pack', done: true })
    }),
  ])
  await db.editMemory('p', (m) => {
    m.saved = true
  })
  db.close()
  await db.open()
  expect((await db.memories.get('p'))?.saved).toBe(true)
  const persisted = await db.trips.get(t.id)
  expect(persisted?.days[0]).toHaveLength(1)
  expect(persisted?.checklist[0].done).toBe(true)
  const backup = await db.backup()
  await db.clearPersonal()
  await db.restore(backup)
  expect(await db.trips.count()).toBe(1)
  await db.delete()
})
