import Dexie, { type Table } from 'dexie'
import { useLiveQuery } from 'dexie-react-hooks'
import {
  backupSchema,
  memory,
  memorySchema,
  tripSchema,
  type Memory,
  type Theme,
  type Trip,
} from './model'

export class Journal extends Dexie {
  trips!: Table<Trip, string>
  memories!: Table<Memory, string>
  prefs!: Table<{ id: string; value: Theme }, string>
  constructor(name = 'roam-travel-atlas') {
    super(name)
    this.version(1).stores({ trips: 'id,updatedAt', memories: 'id', prefs: 'id' })
    this.version(2).stores({
      trips: 'id,updatedAt,destination',
      memories: 'id,collection',
      prefs: 'id',
    })
  }
  editTrip(id: string, edit: (trip: Trip) => void) {
    return this.transaction('rw', this.trips, async () => {
      const t = await this.trips.get(id)
      if (!t) throw new Error('Trip could not be found.')
      edit(t)
      t.updatedAt = new Date().toISOString()
      await this.trips.put(tripSchema.parse(t))
    })
  }
  editMemory(id: string, edit: (m: Memory) => void) {
    return this.transaction('rw', this.memories, async () => {
      const m = (await this.memories.get(id)) ?? memory(id)
      edit(m)
      m.updatedAt = new Date().toISOString()
      await this.memories.put(memorySchema.parse(m))
    })
  }
  async backup() {
    return this.transaction('r', [this.trips, this.memories, this.prefs], async () => ({
      format: 'roam-backup-1',
      trips: await this.trips.toArray(),
      memories: await this.memories.toArray(),
      theme: (await this.prefs.get('theme'))?.value ?? 'system',
    }))
  }
  async restore(data: unknown) {
    const b = backupSchema.parse(data)
    await this.transaction('rw', [this.trips, this.memories, this.prefs], async () => {
      await this.trips.bulkPut(b.trips)
      await this.memories.bulkPut(b.memories)
      await this.prefs.put({ id: 'theme', value: b.theme })
    })
  }
  clearPersonal() {
    return this.transaction('rw', [this.trips, this.memories, this.prefs], () =>
      Promise.all([this.trips.clear(), this.memories.clear(), this.prefs.clear()]),
    )
  }
}
export const db = new Journal()
export const useTrips = () =>
  useLiveQuery(() => db.trips.orderBy('updatedAt').reverse().toArray(), [], [])
export const useMemories = () => useLiveQuery(() => db.memories.toArray(), [], [])
