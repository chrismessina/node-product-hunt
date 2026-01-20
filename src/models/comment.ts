import { z } from 'zod'
import { createConnectionSchema } from './common.js'
import { UserSchema } from './user.js'

/**
 * Product Hunt comment
 */
export const CommentSchema = z.object({
  id: z.string(),
  body: z.string(),
  createdAt: z.string().datetime(),
  isVoted: z.boolean().optional(),
  parentId: z.string().optional(),
  url: z.string().optional(),
  userId: z.string().optional(),
  user: UserSchema.optional(),
  // Nested counts
  votes: z.object({
    totalCount: z.number().optional(),
  }).optional(),
})

export type Comment = z.infer<typeof CommentSchema>

/**
 * Paginated comment results
 */
export const CommentConnectionSchema = createConnectionSchema(CommentSchema)
export type CommentConnection = z.infer<typeof CommentConnectionSchema>

/**
 * Comment ordering options
 */
export enum CommentsOrder {
  NEWEST = 'NEWEST',
  VOTES_COUNT = 'VOTES_COUNT',
}

/**
 * Mutation payload for comment operations
 */
export const CommentPayloadSchema = z.object({
  node: CommentSchema.optional(),
  errors: z.array(z.object({
    field: z.string(),
    message: z.string(),
  })).optional(),
})

export type CommentPayload = z.infer<typeof CommentPayloadSchema>
