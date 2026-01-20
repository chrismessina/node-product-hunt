import { z } from 'zod'
import { createConnectionSchema } from './common.js'
import { UserSchema } from './user.js'

/**
 * Product Hunt collection (curated list of products)
 */
export const CollectionSchema = z.object({
  id: z.string(),
  name: z.string(),
  tagline: z.string().optional(),
  description: z.string().optional(),
  coverImage: z.string().optional(),
  createdAt: z.string().datetime(),
  featuredAt: z.string().datetime().optional(),
  followersCount: z.number().optional(),
  isFollowing: z.boolean().optional(),
  url: z.string().optional(),
  userId: z.string().optional(),
  user: UserSchema.optional(),
  // Nested counts
  posts: z.object({
    totalCount: z.number().optional(),
  }).optional(),
  topics: z.object({
    totalCount: z.number().optional(),
  }).optional(),
})

export type Collection = z.infer<typeof CollectionSchema>

/**
 * Paginated collection results
 */
export const CollectionConnectionSchema = createConnectionSchema(CollectionSchema)
export type CollectionConnection = z.infer<typeof CollectionConnectionSchema>

/**
 * Collection ordering options
 */
export enum CollectionsOrder {
  NEWEST = 'NEWEST',
  FOLLOWERS_COUNT = 'FOLLOWERS_COUNT',
  FEATURED_AT = 'FEATURED_AT',
}

/**
 * Mutation payload for collection operations
 */
export const CollectionPayloadSchema = z.object({
  node: CollectionSchema.optional(),
  errors: z.array(z.object({
    field: z.string(),
    message: z.string(),
  })).optional(),
})

export type CollectionPayload = z.infer<typeof CollectionPayloadSchema>
