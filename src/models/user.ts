import { z } from 'zod'
import { createConnectionSchema } from './common.js'

/**
 * Product Hunt user
 */
export const UserSchema = z.object({
  // Core fields (always present, but may be redacted as "[REDACTED]" or "0")
  id: z.string(),
  name: z.string(),
  username: z.string(),
  // All other fields are optional because the API redacts user data for privacy
  // See introspection line 1816: "The data is only available for the currently-accessing user"
  headline: z.string().nullable().optional(),
  profileImage: z.string().nullable().optional(),
  coverImage: z.string().nullable().optional(),
  websiteUrl: z.string().nullable().optional(),
  twitterUsername: z.string().nullable().optional(),
  createdAt: z.string().datetime().optional(), // Omitted for redacted users
  isFollowing: z.boolean().optional(),
  isMaker: z.boolean().optional(),
  isViewer: z.boolean().optional(),
  url: z.string().optional(),
  // User statistics (nested counts)
  followers: z.object({
    totalCount: z.number().optional(),
  }).optional(),
  following: z.object({
    totalCount: z.number().optional(),
  }).optional(),
  madePosts: z.object({
    totalCount: z.number().optional(),
  }).optional(),
  submittedPosts: z.object({
    totalCount: z.number().optional(),
  }).optional(),
  votedPosts: z.object({
    totalCount: z.number().optional(),
  }).optional(),
  followedCollections: z.object({
    totalCount: z.number().optional(),
  }).optional(),
})

export type User = z.infer<typeof UserSchema>

/**
 * Paginated user results
 */
export const UserConnectionSchema = createConnectionSchema(UserSchema)
export type UserConnection = z.infer<typeof UserConnectionSchema>

/**
 * Mutation payload for user operations
 */
export const UserPayloadSchema = z.object({
  node: UserSchema.optional(),
  errors: z.array(z.object({
    field: z.string(),
    message: z.string(),
  })).optional(),
})

export type UserPayload = z.infer<typeof UserPayloadSchema>

/**
 * Viewer (authenticated user context)
 */
export const ViewerSchema = z.object({
  user: UserSchema,
})

export type Viewer = z.infer<typeof ViewerSchema>
