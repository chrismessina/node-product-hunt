import { z } from 'zod'
import { createConnectionSchema } from './common.js'

/**
 * Product Hunt topic (category)
 */
export const TopicSchema = z.object({
  id: z.string(),
  name: z.string(),
  slug: z.string(),
  description: z.string().optional(),
  createdAt: z.string().datetime().optional(),
  followersCount: z.number().optional(),
  postsCount: z.number().optional(),
  isFollowing: z.boolean().optional(),
  image: z.string().optional(),
  url: z.string().optional(),
})

export type Topic = z.infer<typeof TopicSchema>

/**
 * Paginated topic results
 */
export const TopicConnectionSchema = createConnectionSchema(TopicSchema)
export type TopicConnection = z.infer<typeof TopicConnectionSchema>

/**
 * Topic ordering options
 */
export enum TopicsOrder {
  FOLLOWERS_COUNT = 'FOLLOWERS_COUNT',
  NEWEST = 'NEWEST',
}

/**
 * Mutation payload for topic operations
 */
export const TopicPayloadSchema = z.object({
  node: TopicSchema.optional(),
  errors: z.array(z.object({
    field: z.string(),
    message: z.string(),
  })).optional(),
})

export type TopicPayload = z.infer<typeof TopicPayloadSchema>
