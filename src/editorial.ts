import { z } from 'zod'
export const curatedGroup = z.object({
  id: z.string(),
  title: z.string(),
  description: z.string(),
  tags: z.array(z.string()),
  placeIds: z.array(z.string()),
})
export const curatedRoute = z.object({
  id: z.string(),
  title: z.string(),
  description: z.string(),
  tags: z.array(z.string()),
  days: z.array(z.object({ title: z.string(), placeIds: z.array(z.string()) })),
})
export type Editorial = {
  groups: z.infer<typeof curatedGroup>[]
  routes: z.infer<typeof curatedRoute>[]
}
export const routeIds = [
  'north-day',
  'beach-weekend',
  'three-day',
  'heritage',
  'nature',
  'five-day',
  'south-day',
  'nightlife',
  'budget',
]
