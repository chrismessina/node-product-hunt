# Product Hunt TypeScript SDK

> TypeScript SDK for Product Hunt API

Modern, type-safe SDK built with TypeScript, Zod validation, and async/await patterns.

> [!CAUTION]
> **This project is currently in active development and has not been published to npm.**
> It is not yet recommended for production use.

Aligned with the [Python SDK](https://github.com/Domoryonok/producthunt-sdk).

## ⚠️ Important: API Limitations

**The Product Hunt API v2 has significant undocumented limitations that affect this SDK:**

- **User Statistics Are Broken**: Follower/following counts always return 0, even for your own account
- **Counts Are Capped**: Post counts (made, submitted, voted) capped at 20 regardless of actual values
- **User Data Redacted**: Nested users (post.makers, post.user) return "[REDACTED]" for names/usernames
- **Most Mutations Missing**: Only user follow/unfollow available (no voting, no topic/collection follows)
- **Schema Contradicts Reality**: Fields marked required are frequently omitted

**See [docs/API-LIMITATIONS.md](./docs/API-LIMITATIONS.md) for detailed documentation and evidence.**

Despite these issues, the SDK is useful for:
- ✅ Fetching post data (titles, descriptions, vote counts, comments)
- ✅ Getting topic information
- ✅ Reading collection metadata
- ✅ Following/unfollowing users
- ⚠️ Basic user profiles (but stats are inaccurate)

## Status: 🚧 In Development

**Phase 1 Complete:**
- ✅ Project structure and build system
- ✅ Exception classes with type guards
- ✅ Rate limiter with automatic waiting
- ✅ Zod schemas for all data models (Post, User, Topic, Collection, Comment, Vote)
- ✅ TypeScript types auto-generated from schemas

**Phase 2 Complete:**
- ✅ Authentication providers (BearerAuth, ClientCredentials, OAuth2)
- ✅ OAuth2 helpers for Raycast integration
- ✅ Token storage (FileTokenStore, MemoryTokenStore)
- ✅ GraphQL query definitions
- ✅ Main ProductHuntClient with 27 query methods + 10 mutations
- ✅ Automatic retries with exponential backoff
- ✅ Rate limiting with queue-based execution

**Next Up (Phase 3):**
- 🔨 Comprehensive test suite (Vitest)
- 🔨 Complete example code and tutorials
- 🔨 Documentation site
- 🔨 Pagination helpers/utilities
- 🚀 Initial npm release

## Installation

Since this SDK is currently in development and not yet published to the npm registry, you can install it directly from GitHub:

```bash
npm install https://github.com/chrismessina/node-product-hunt.git
```

Alternatively, for local development:

```bash
git clone https://github.com/chrismessina/node-product-hunt.git
cd node-product-hunt
npm install
npm run build
```

Then link it to your project:

```bash
# In node-product-hunt directory
npm link

# In your project directory
npm link @messina/node-producthunt-sdk
```

## Quick Start

```typescript
import { ProductHuntClient, BearerAuth } from '@messina/node-producthunt-sdk'

// Initialize with a bearer token (developer token)
const client = new ProductHuntClient(
  new BearerAuth(process.env.PRODUCTHUNT_TOKEN!)
)

// Get today's featured products
const posts = await client.getPosts({
  featured: true,
  order: 'VOTES',
  first: 20
})

console.log(posts.nodes.map(p => `${p.name}: ${p.votesCount} votes`))

// Get a specific post
const post = await client.getPost({ slug: 'raycast' })
console.log(`${post?.name}: ${post?.tagline}`)

// Get current user info
const viewer = await client.getViewer()
console.log(`Logged in as: ${viewer?.user.name}`)
// ⚠️ Note: follower/following counts will be 0 even if you have thousands
```

## Features

### Core Infrastructure ✅

- **Type-Safe Models**: All API entities have Zod schemas for runtime validation
- **Rate Limiting**: Automatic tracking and optional waiting when limits are reached
- **Error Handling**: Custom exception classes for GraphQL, mutations, rate limits, and auth
- **Modern Build**: ESM + CJS dual output with TypeScript declarations

### Data Models ✅

All models include:
- Runtime validation with Zod
- TypeScript type inference
- Nested relationships
- Pagination support (Connection pattern)

Available models:
- `Post` - Products and launches
- `User` - User profiles and stats
- `Topic` - Categories and tags
- `Collection` - Curated product lists
- `Comment` - Product comments
- `Vote` - Upvotes

### Authentication ✅

Multiple authentication methods to fit your use case:

- **`BearerAuth`** - Simple developer token auth (perfect for Raycast extensions)
- **`ClientCredentials`** - OAuth client credentials flow with automatic token refresh
- **`OAuth2`** - Full authorization code flow with local callback server
- **OAuth2 Helpers** - Standalone functions for custom OAuth flows (e.g., Raycast deep links)

### Client Methods ✅

**Posts**:
- `getPost(id/slug)` - Get a single post
- `getPosts(options)` - List posts with filtering and pagination
- `getPostComments(postId, options)` - Get comments on a post
- `getPostVotes(postId, options)` - Get votes on a post
- ~~`votePost(postId)`~~ - ⚠️ Not available in API (mutation doesn't exist)
- ~~`unvotePost(postId)`~~ - ⚠️ Not available in API (mutation doesn't exist)

**Users**:
- `getUser(id/username)` - Get a user profile ⚠️ follower/following counts always return 0
- `getUserPosts(userId, options)` - Get user's posted products
- `getUserVotedPosts(userId, options)` - Get products user has upvoted
- `getUserFollowers(userId, options)` - Get user's followers ⚠️ Always returns empty
- `getUserFollowing(userId, options)` - Get users being followed ⚠️ Always returns empty
- `getViewer()` - Get current authenticated user ⚠️ Stats capped/zeroed even for own account
- `followUser(userId)` - Follow a user ✅ Available
- `unfollowUser(userId)` - Unfollow a user ✅ Available

**Topics**:
- `getTopic(id/slug)` - Get a topic
- `getTopics(options)` - List topics
- ~~`followTopic(topicId)`~~ - ⚠️ Not available in API (mutation doesn't exist)
- ~~`unfollowTopic(topicId)`~~ - ⚠️ Not available in API (mutation doesn't exist)

**Collections**:
- `getCollection(id/slug)` - Get a collection
- `getCollections(options)` - List collections
- `getCollectionPosts(collectionId, options)` - Get posts in a collection
- ~~`followCollection(collectionId)`~~ - ⚠️ Not available in API (mutation doesn't exist)
- ~~`unfollowCollection(collectionId)`~~ - ⚠️ Not available in API (mutation doesn't exist)

**Comments**:
- `getComment(id)` - Get a comment
- ~~`voteComment(commentId)`~~ - ⚠️ Not available in API (mutation doesn't exist)
- ~~`unvoteComment(commentId)`~~ - ⚠️ Not available in API (mutation doesn't exist)

### Automatic Retries ✅

Built-in retry logic with exponential backoff for transient failures:
- Retries network errors and 5xx responses
- Does not retry 4xx errors (client errors)
- Configurable retry attempts and backoff

## Authentication Examples

### Bearer Token (Recommended for Raycast)

```typescript
import { ProductHuntClient, BearerAuth } from '@messina/node-producthunt-sdk'

const client = new ProductHuntClient(
  new BearerAuth('your-developer-token')
)
```

### Client Credentials (Server-to-Server)

```typescript
import { ProductHuntClient, ClientCredentials } from '@messina/node-producthunt-sdk'

const client = new ProductHuntClient(
  new ClientCredentials({
    clientId: 'your-client-id',
    clientSecret: 'your-client-secret',
    // Optional: persist tokens to disk
    // tokenStore: new FileTokenStore()
  })
)
```

### OAuth2 (User Authorization)

```typescript
import { ProductHuntClient, OAuth2 } from '@messina/node-producthunt-sdk'

const client = new ProductHuntClient(
  new OAuth2({
    clientId: 'your-client-id',
    clientSecret: 'your-client-secret',
    redirectUri: 'http://localhost:3000/callback',
    // Opens browser for user to authorize
  })
)
```

### OAuth2 Helpers for Raycast

```typescript
import { buildAuthorizationUrl, exchangeCodeForToken } from '@messina/node-producthunt-sdk'

// Step 1: Build authorization URL
const authUrl = buildAuthorizationUrl({
  clientId: 'your-client-id',
  redirectUri: 'raycast://extensions/producthunt/callback',
  scope: 'public private'
})

// User opens URL and authorizes, gets redirected with code

// Step 2: Exchange code for token
const { accessToken, expiresAt } = await exchangeCodeForToken({
  clientId: 'your-client-id',
  clientSecret: 'your-client-secret',
  redirectUri: 'raycast://extensions/producthunt/callback',
  code: authorizationCode
})

// Step 3: Use token with BearerAuth
const client = new ProductHuntClient(new BearerAuth(accessToken))
```

## Usage Examples

### Get Featured Posts

```typescript
const posts = await client.getPosts({
  featured: true,
  order: 'VOTES',
  first: 10
})

for (const post of posts.nodes) {
  console.log(`${post.name} - ${post.votesCount} votes`)
  console.log(`  ${post.tagline}`)
  console.log(`  ${post.url}`)
}
```

### Get User Information

```typescript
// Get user by username
const user = await client.getUser({ username: 'chrismessina' })
console.log(`${user?.name} (@${user?.username})`)
// ⚠️ WARNING: followers/following will always show 0

// Get user's posted products
const userPosts = await client.getUserPosts(user!.id, { first: 5 })
console.log(`Posts: ${userPosts.nodes.map(p => p.name).join(', ')}`)
// ⚠️ WARNING: totalCount capped at 20 regardless of actual count
```

### Follow Users (Only Available Mutation)

```typescript
// Follow a user (✅ Works)
await client.followUser(userId)

// Unfollow a user (✅ Works)
await client.unfollowUser(userId)

// ❌ These mutations don't exist in the API despite being documented:
// - votePost, unvotePost
// - followTopic, unfollowTopic
// - followCollection, unfollowCollection
// - voteComment, unvoteComment
```

### Pagination

```typescript
// Get first page
let posts = await client.getPosts({ first: 20 })

// Check for more pages
if (posts.pageInfo.hasNextPage) {
  // Get next page using endCursor
  const nextPage = await client.getPosts({
    first: 20,
    after: posts.pageInfo.endCursor
  })
}
```

## Architecture

```
src/
├── exceptions.ts       # Error classes
├── rate-limiter.ts    # Rate limit tracking
├── models/            # Zod schemas & types
│   ├── common.ts      # PageInfo, Connection helpers
│   ├── post.ts        # Post, PostConnection
│   ├── user.ts        # User, UserConnection
│   ├── topic.ts       # Topic, TopicConnection
│   ├── collection.ts  # Collection, CollectionConnection
│   ├── comment.ts     # Comment, CommentConnection
│   └── vote.ts        # Vote, VoteConnection
├── auth/              # Authentication providers
│   ├── bearer.ts      # BearerAuth
│   ├── client-credentials.ts  # ClientCredentials
│   ├── oauth2.ts      # OAuth2
│   ├── oauth2-helpers.ts      # OAuth2 helper functions
│   └── token-store.ts # Token storage
├── queries/           # GraphQL queries & mutations
│   ├── posts.ts       # Post queries
│   ├── users.ts       # User queries
│   ├── topics.ts      # Topic queries
│   ├── collections.ts # Collection queries
│   ├── comments.ts    # Comment queries
│   └── mutations.ts   # All mutations
└── client.ts          # Main ProductHuntClient
```

## Development

```bash
# Install dependencies
npm install

# Build
npm run build

# Watch mode
npm run dev

# Type check
npm run typecheck

# Tests (coming soon)
npm test
```

## Error Handling

```typescript
import {
  ProductHuntError,
  GraphQLError,
  RateLimitError,
  isRateLimitError,
  isAuthenticationError
} from '@messina/node-producthunt-sdk'

try {
  const posts = await client.getPosts()
} catch (error) {
  if (isRateLimitError(error)) {
    console.log(`Rate limited. Retry in ${error.rateLimitInfo.secondsUntilReset}s`)
  } else if (isAuthenticationError(error)) {
    console.log('Invalid token')
  }
}
```

## Rate Limiting

Product Hunt API limits: **6,250 complexity points per 15 minutes**

The SDK automatically:
- Tracks rate limit from response headers
- Optionally waits when limit is reached (configurable)
- Provides current rate limit status

```typescript
const client = new ProductHuntClient(auth, {
  autoWaitOnRateLimit: true,  // default
  maxWaitSeconds: 900,         // default (15 min)
})

// Check rate limit status
const info = client.rateLimitInfo
console.log(`${info.remaining}/${info.limit} requests remaining`)
console.log(`Resets in ${info.secondsUntilReset}s`)
```

## License

MIT © Chris Messina

## Links

- [Product Hunt API Docs](http://api-v2-docs.producthunt.com.s3-website-us-east-1.amazonaws.com/)
- [Python SDK](https://github.com/Domoryonok/producthunt-sdk)
- [Issues](https://github.com/chrismessina/node-product-hunt/issues)
