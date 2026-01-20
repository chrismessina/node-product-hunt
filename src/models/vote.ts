import { z } from 'zod'
import { createConnectionSchema } from './common.js'
import { UserSchema } from './user.js'

/**
 * Product Hunt vote
 */
export const VoteSchema = z.object({
  id: z.string(),
  createdAt: z.string().datetime(),
  userId: z.string().optional(),
  user: UserSchema.optional(),
})

export type Vote = z.infer<typeof VoteSchema>

/**
 * Paginated vote results
 */
export const VoteConnectionSchema = createConnectionSchema(VoteSchema)
export type VoteConnection = z.infer<typeof VoteConnectionSchema>
