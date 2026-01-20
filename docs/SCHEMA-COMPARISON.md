# Schema vs Reality: Product Hunt API v2

> Side-by-side comparison of GraphQL schema, actual API responses, and SDK implementation

## Overview

The Product Hunt API v2 GraphQL schema (from introspection) contradicts actual API behavior in several critical ways. This document compares:

1. **GraphQL Schema** - What introspection reports
2. **Actual API** - What queries actually return
3. **SDK Schema** - How we implemented Zod validation

## User Type: The Most Problematic

### GraphQL Schema Says

```graphql
type User {
  id: ID!                           # NON_NULL (required)
  name: String!                     # NON_NULL (required)
  username: String!                 # NON_NULL (required)
  createdAt: DateTime!              # NON_NULL (required)
  headline: String                  # Nullable
  profileImage(size: Int): String   # Nullable
  url: String!                      # NON_NULL (required)

  followers: UserConnection!        # NON_NULL with totalCount
  following: UserConnection!        # NON_NULL with totalCount
  madePosts: PostConnection!        # NON_NULL with totalCount
  submittedPosts: PostConnection!   # NON_NULL with totalCount
  votedPosts: PostConnection!       # NON_NULL with totalCount
}
```

**Schema Documentation** (from introspection line 1814-1816):
```
"description": "A user. The data is only available for the currently-accessing
user, otherwise all of it will be redacted to protect other users' privacy."
```

### Actual API Returns

**For Own Account** (viewer query):
```json
{
  "id": "18280",
  "name": "Chris Messina",
  "username": "chrismessina",
  "createdAt": "2014-06-11T23:02:24Z",
  "headline": "🏆 #1 Hunter!",
  "profileImage": "https://ph-avatars.imgix.net/...",
  "url": "https://www.producthunt.com/@chrismessina",
  "followers": {
    "totalCount": 0        // ❌ WRONG - Actual: 78,680
  },
  "following": {
    "totalCount": 0        // ❌ WRONG - Actual: 681
  },
  "submittedPosts": {
    "totalCount": 20       // ❌ WRONG - Actual: 4,385
  }
}
```

**For Nested Users** (post.makers, post.user):
```json
{
  "id": "0",               // ❌ Not a real ID
  "name": "[REDACTED]",    // ❌ Hidden
  "username": "[REDACTED]",// ❌ Hidden
  "url": "[REDACTED]",     // ❌ Hidden
  "headline": null,
  "profileImage": null
  // ❌ createdAt field COMPLETELY MISSING (not null, missing)
}
```

### SDK Zod Schema Implementation

```typescript
export const UserSchema = z.object({
  // Core fields (always present, but may be redacted)
  id: z.string(),
  name: z.string(),
  username: z.string(),

  // All other fields optional due to redaction
  headline: z.string().nullable().optional(),
  profileImage: z.string().nullable().optional(),
  coverImage: z.string().nullable().optional(),
  websiteUrl: z.string().nullable().optional(),
  twitterUsername: z.string().nullable().optional(),
  createdAt: z.string().datetime().optional(),  // Schema says required, API omits it
  isFollowing: z.boolean().optional(),
  isMaker: z.boolean().optional(),
  isViewer: z.boolean().optional(),
  url: z.string().optional(),

  // Counts (present but unreliable)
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
})
```

**Why We Did This**:
- Made `createdAt` optional because API omits it for nested users
- Made all profile fields optional due to "[REDACTED]" privacy behavior
- Made count objects optional and nullable because they return 0 or 20 regardless of reality

---

## Post Type: Topics as Connection

### GraphQL Schema Says

```graphql
type Post {
  id: ID!
  name: String!
  slug: String!
  topics(after: String, before: String, first: Int, last: Int): TopicConnection!
  makers: [User!]!
  user: User!
}
```

### Actual API Returns

```json
{
  "id": "1053497",
  "name": "SEORCE",
  "slug": "seorce-2",
  "topics": {
    "edges": [
      {
        "node": {
          "id": "164",
          "name": "Marketing",
          "slug": "marketing",
          "createdAt": "2016-03-08T12:19:50Z"  // ✅ NOT redacted for topics
        }
      }
    ]
  },
  "makers": [
    {
      "id": "0",                    // ❌ Redacted
      "name": "[REDACTED]",
      "username": "[REDACTED]"
    }
  ],
  "user": {
    "id": "0",                      // ❌ Redacted
    "name": "[REDACTED]",
    "username": "[REDACTED]"
  }
}
```

### SDK Implementation

```typescript
export const PostSchema = z.object({
  id: z.string(),
  name: z.string(),
  slug: z.string(),
  tagline: z.string(),
  description: z.string().nullable().optional(),
  url: z.string(),
  votesCount: z.number(),
  commentsCount: z.number(),
  createdAt: z.string().datetime(),
  featuredAt: z.string().datetime().nullable().optional(),

  // Topics as connection (not array)
  topics: z.object({
    edges: z.array(z.object({
      node: TopicSchema
    }))
  }).optional(),

  // Makers/user may be redacted
  makers: z.array(UserSchema).optional(),
  user: UserSchema.optional(),
})
```

**Why**:
- Topics returns connection pattern, not simple array
- Made makers/user optional because they're frequently redacted
- UserSchema handles "[REDACTED]" values

---

## Mutation Type: Only 2 Exist

### GraphQL Schema Reports

From introspection (lines 307-318):

```graphql
type Mutation {
  userFollow(input: UserFollowInput!): UserFollowPayload!
  userFollowUndo(input: UserFollowUndoInput!): UserFollowUndoPayload!
}
```

### What's Missing

**Old API documentation** (outdated) lists these mutations:
- `votePost(postId: ID!)`
- `unvotePost(postId: ID!)`
- `followTopic(topicId: ID!)`
- `unfollowTopic(topicId: ID!)`
- `followCollection(collectionId: ID!)`
- `unfollowCollection(collectionId: ID!)`
- `voteComment(commentId: ID!)`
- `unvoteComment(commentId: ID!)`
- `createPost(...)`
- `createComment(...)`

**None of these exist in the current API.**

### SDK Implementation

```typescript
// Only these mutations are available:
async followUser(userId: string): Promise<models.User | null>
async unfollowUser(userId: string): Promise<models.User | null>

// All other mutations were planned but can't be implemented
// because they don't exist in the API
```

---

## Topic Type: Actually Works Correctly

### GraphQL Schema

```graphql
type Topic {
  id: ID!
  name: String!
  slug: String!
  description: String!
  createdAt: DateTime!
  followersCount: Int!
  postsCount: Int!
  isFollowing: Boolean!
}
```

### Actual API Response

```json
{
  "id": "1194",
  "name": "Vibe coding",
  "slug": "vibe-coding",
  "description": "Vibe coding turns ideas into web apps fast...",
  "createdAt": "2025-07-21T19:12:25Z",  // ✅ Present
  "followersCount": 221,                 // ✅ Accurate
  "postsCount": 379,                     // ✅ Accurate
  "isFollowing": false
}
```

### SDK Implementation

```typescript
export const TopicSchema = z.object({
  id: z.string(),
  name: z.string(),
  slug: z.string(),
  description: z.string(),
  createdAt: z.string().datetime(),
  followersCount: z.number(),
  postsCount: z.number(),
  isFollowing: z.boolean(),
  image: z.string().nullable().optional(),
  url: z.string(),
})
```

**Why**: Topics work as expected! Schema matches reality.

---

## Collection Type: Mixed Behavior

### GraphQL Schema

```graphql
type Collection {
  id: ID!
  name: String!
  createdAt: DateTime!
  followersCount: Int!
  user: User!
  posts: PostConnection!
}
```

### Actual API Response

```json
{
  "id": "8890",
  "name": "Free Stuff For Startups",
  "createdAt": "2015-02-15T19:46:06Z",  // ✅ Present for collection
  "followersCount": 4829,               // ✅ Accurate
  "user": {
    "id": "0",                          // ❌ Redacted
    "name": "[REDACTED]",
    "username": "[REDACTED]"
  },
  "posts": {
    "totalCount": 20                    // ✅ Accurate (this collection has 20)
  }
}
```

### SDK Implementation

```typescript
export const CollectionSchema = z.object({
  id: z.string(),
  name: z.string(),
  tagline: z.string(),
  description: z.string().nullable().optional(),
  coverImage: z.string().nullable().optional(),
  createdAt: z.string().datetime(),
  featuredAt: z.string().datetime().nullable().optional(),
  followersCount: z.number(),
  isFollowing: z.boolean(),
  url: z.string(),
  userId: z.string().optional(),
  user: UserSchema.optional(),  // May be redacted
  posts: z.object({
    totalCount: z.number(),
  }).optional(),
})
```

---

## Privacy Redaction Pattern

### What Gets Redacted

| Field | Own User | Nested User | Notes |
|-------|----------|-------------|-------|
| `id` | ✅ Real | ❌ "0" | |
| `name` | ✅ Real | ❌ "[REDACTED]" | |
| `username` | ✅ Real | ❌ "[REDACTED]" | |
| `createdAt` | ✅ Real | ❌ Omitted | Field missing entirely |
| `url` | ✅ Real | ❌ "[REDACTED]" | |
| `profileImage` | ✅ URL | ❌ null | |
| `headline` | ✅ Real | ❌ null | |
| `followers.totalCount` | ❌ 0 | ❌ 0 | Always wrong |
| `following.totalCount` | ❌ 0 | ❌ 0 | Always wrong |
| `submittedPosts.totalCount` | ❌ 20 | ❌ 20 | Capped |

### What Doesn't Get Redacted

| Entity | Accurate? |
|--------|-----------|
| Topic.* | ✅ Yes |
| Collection.name | ✅ Yes |
| Collection.followersCount | ✅ Yes |
| Post.name | ✅ Yes |
| Post.votesCount | ✅ Yes |
| Collection.user | ❌ Redacted |
| Post.makers | ❌ Redacted |

---

## Comparison Table: Schema vs Reality

| Field | Schema Says | Reality Returns | SDK Uses |
|-------|-------------|-----------------|----------|
| User.createdAt | `DateTime!` (required) | Omitted for nested users | `z.string().datetime().optional()` |
| User.followers.totalCount | `Int!` (accurate count) | Always 0 | `z.number().optional()` |
| User.submittedPosts.totalCount | `Int!` (accurate count) | Capped at 20 | `z.number().optional()` |
| Post.topics | `TopicConnection!` | Connection with edges/nodes | `z.object({ edges: ... })` |
| Post.makers | `[User!]!` (non-null array) | Users are redacted | `z.array(UserSchema).optional()` |
| Mutation.votePost | Not in schema | Doesn't exist | Not implemented |
| Mutation.followTopic | Not in schema | Doesn't exist | Not implemented |
| Topic.* | All fields accurate | All fields accurate | ✅ Matches schema |

---

## Conclusion

The SDK's Zod schemas are based on **actual API behavior**, not the GraphQL schema. We:

1. Made User fields optional because of privacy redaction
2. Changed topics from array to connection pattern
3. Didn't implement mutations that don't exist
4. Made all count fields unreliable/optional
5. Trust Topic data but nothing else

This is why the SDK works despite the broken schema.

---

## For Product Hunt Team

These discrepancies make the API difficult to use:

1. **Update the schema** to mark redacted fields as nullable
2. **Return accurate counts** at least for authenticated user's own data
3. **Add missing mutations** or remove them from documentation
4. **Document privacy behavior** in schema descriptions
5. **Fix follower/following counts** - they're completely broken

Until then, developers must rely on web scraping or accept very limited functionality.
