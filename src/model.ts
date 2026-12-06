import { z } from 'zod'

export const recordMeta = z.object({
  id: z.string().min(1).max(180),
  createdAt: z.string(),
  updatedAt: z.string(),
})
const text = z.string().max(12000)
export const safeHttp = z
  .string()
  .url()
  .refine((s) => /^https?:\/\//i.test(s))
export const placeSchema = z.object({
  id: z.string().min(1),
  name: z.string().min(1),
  lat: z.number().finite().min(-90).max(90),
  lon: z.number().finite().min(-180).max(180),
  category: z.string(),
  region: z.string().nullish(),
  locality: z.string().nullish(),
  description: z.string().nullish(),
  tags: z.array(z.string()).default([]),
  source: safeHttp,
  sourceId: z.string().nullish(),
  hours: z.string().nullish(),
  accessibility: z.string().nullish(),
  alternateNames: z.array(z.string()).default([]),
  indoorOutdoor: z.string().optional(),
  openingHours: z.string().optional(),
  wheelchair: z.string().optional(),
  fee: z.string().optional(),
  editorialSource: safeHttp.optional(),
  website: safeHttp.optional(),
  destinationId: z.string().default('goa'),
  duration: z.number().positive().nullish(),
  minCost: z.number().nonnegative().nullish(),
  maxCost: z.number().nonnegative().nullish(),
})
export type Place = z.infer<typeof placeSchema>
export const destinationSchema = z.object({
  id: z.string(),
  name: z.string(),
  country: z.string().default('India'),
  currency: z.string().default('INR'),
  center: z.tuple([z.number(), z.number()]),
  placesPath: z.string(),
})
export type Destination = z.infer<typeof destinationSchema>
export const paceSchema = z.enum(['Relaxed', 'Balanced', 'Packed'])
export const settingsSchema = z.object({
  days: z.number().int().min(1).max(30),
  start: z.string().regex(/^([01]\d|2[0-3]):[0-5]\d$/),
  end: z.string().regex(/^([01]\d|2[0-3]):[0-5]\d$/),
  pace: paceSchema,
  interests: z.array(z.string()),
  region: z.string(),
  mandatory: z.array(z.string()),
  excluded: z.array(z.string()),
  origin: z.string(),
  transport: z.enum(['Walking', 'Bicycle', 'Motor vehicle']),
  budget: z.number().finite().min(0),
  travellers: z.number().int().min(1).max(100),
  date: z.union([z.literal(''), z.string().regex(/^\d{4}-\d{2}-\d{2}$/)]),
  style: z.string(),
})
export type Options = z.infer<typeof settingsSchema>
export const defaults: Options = {
  days: 3,
  start: '09:00',
  end: '18:00',
  pace: 'Balanced',
  interests: [],
  region: '',
  mandatory: [],
  excluded: [],
  origin: '',
  transport: 'Motor vehicle',
  budget: 0,
  travellers: 1,
  date: '',
  style: 'Independent',
}
const statusSchema = z.enum(['Want to visit', 'Planned', 'Visited', 'Skipped'])
export const memorySchema = recordMeta.extend({
  saved: z.boolean(),
  status: statusSchema,
  note: text,
  collection: z.string().max(180),
})
export type Memory = z.infer<typeof memorySchema>
export const activitySchema = recordMeta.extend({
  placeId: z.string(),
  minutes: z.number().int().min(5).max(1440),
  locked: z.boolean(),
  status: z.enum(['Planned', 'Completed', 'Skipped']),
  note: text,
})
export type Activity = z.infer<typeof activitySchema>
export const checklistSchema = recordMeta.extend({ label: text.min(1), done: z.boolean() })
export const expenseSchema = recordMeta.extend({
  label: text.min(1),
  amount: z.number().finite().nonnegative(),
  day: z.number().int().min(1).max(30),
  kind: z.enum(['Actual', 'Estimate']),
  category: z.string(),
})
export const tripSchema = recordMeta.extend({
  version: z.literal(1),
  name: text.trim().min(1).max(160),
  destination: z.string(),
  options: settingsSchema,
  days: z.array(z.array(activitySchema).max(500)).min(1).max(30),
  checklist: z.array(checklistSchema).max(5000),
  expenses: z.array(expenseSchema).max(5000),
  notes: text,
  warnings: z.array(text),
})
export type Trip = z.infer<typeof tripSchema>
export const backupSchema = z.object({
  format: z.literal('roam-backup-1'),
  trips: z.array(tripSchema).max(1000),
  memories: z.array(memorySchema).max(50000),
  theme: z.enum(['light', 'dark', 'system']),
})
export type Theme = 'light' | 'dark' | 'system'
export function meta(id: string = crypto.randomUUID()) {
  const now = new Date().toISOString()
  return { id, createdAt: now, updatedAt: now }
}
export function activity(placeId: string, minutes = 60, locked = false): Activity {
  return { ...meta(), placeId, minutes, locked, status: 'Planned', note: '' }
}
export function makeTrip(name: string, destination: string, options: Options): Trip {
  return {
    ...meta(),
    version: 1,
    name,
    destination,
    options: { ...options },
    days: Array.from({ length: options.days }, () => []),
    expenses: [],
    checklist: [],
    notes: '',
    warnings: [],
  }
}
export function memory(id: string): Memory {
  return { ...meta(id), saved: false, status: 'Want to visit', note: '', collection: '' }
}
export const asset = (path: string) =>
  import.meta.env.BASE_URL + path.replace(/^\/?public\//, '').replace(/^\//, '')
export function pretty(s: string) {
  return s.replace(/[_-]/g, ' ').replace(/^./, (x) => x.toUpperCase())
}
export function currency(amount: number, code = 'INR') {
  return new Intl.NumberFormat('en-IN', {
    style: 'currency',
    currency: code,
    maximumFractionDigits: 2,
  }).format(amount)
}
