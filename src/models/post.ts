import { z } from 'zod'
import { createConnectionSchema } from './common.js'
import { UserSchema } from './user.js'
import { TopicSchema } from './topic.js'

/**
 * Media thumbnail
 */
export const ThumbnailSchema = z.object({
  type: z.string().optional(),
  url: z.string(),
  videoUrl: z.string().optional(),
})

export type Thumbnail = z.infer<typeof ThumbnailSchema>

/**
 * Media item (image, video, etc.)
 */
export const MediaSchema = z.object({
  type: z.string(),
  url: z.string(),
  videoUrl: z.string().optional(),
})

export type Media = z.infer<typeof MediaSchema>

/**
 * Product link
 */
export const ProductLinkSchema = z.object({
  type: z.string(),
  url: z.string(),
})

export type ProductLink = z.infer<typeof ProductLinkSchema>

/**
 * Product Hunt post (product)
 */
export const PostSchema = z.object({
  id: z.string(),
  name: z.string(),
  tagline: z.string(),
  description: z.string(),
  slug: z.string(),
  url: z.string(),
  website: z.string().optional(),
  createdAt: z.string().datetime(),
  featuredAt: z.string().datetime().optional(),
  votesCount: z.number(),
  commentsCount: z.number(),
  reviewsCount: z.number().optional(),
  reviewsRating: z.number().optional(),
  isVoted: z.boolean().optional(),
  isCollected: z.boolean().optional(),
  userId: z.string().optional(),
  // Relations
  thumbnail: ThumbnailSchema.optional(),
  media: z.array(MediaSchema).optional(),
  topics: z.object({
    edges: z.array(z.object({
      node: TopicSchema
    }))
  }).optional(),
  makers: z.array(UserSchema).optional(),
  user: UserSchema.optional(),
  productLinks: z.array(ProductLinkSchema).optional(),
  // Nested counts
  collections: z.object({
    totalCount: z.number().optional(),
  }).optional(),
  comments: z.object({
    totalCount: z.number().optional(),
  }).optional(),
  votes: z.object({
    totalCount: z.number().optional(),
  }).optional(),
})

export type Post = z.infer<typeof PostSchema>

/**
 * Paginated post results
 */
export const PostConnectionSchema = createConnectionSchema(PostSchema)
export type PostConnection = z.infer<typeof PostConnectionSchema>

/**
 * Post ordering options
 */
export enum PostsOrder {
  RANKING = 'RANKING',
  VOTES = 'VOTES',
  NEWEST = 'NEWEST',
  FEATURED_AT = 'FEATURED_AT',
}

/**
 * Mutation payload for post operations (e.g., vote)
 */
export const PostPayloadSchema = z.object({
  node: PostSchema.optional(),
  errors: z.array(z.object({
    field: z.string(),
    message: z.string(),
  })).optional(),
})

export type PostPayload = z.infer<typeof PostPayloadSchema>
