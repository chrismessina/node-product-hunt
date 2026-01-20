# agents.md

This file provides guidance to AI coding assistants (Claude Code, Cursor, Copilot, etc.) when working with this repository.

## Project Identity

**Product Hunt TypeScript SDK v2.0** - `@producthunt/sdk`

Official TypeScript SDK for the Product Hunt API v2 GraphQL endpoint. Type-safe, modern, production-ready SDK with comprehensive authentication, rate limiting, error handling, and automatic retries.

## Technology Stack

### Core Dependencies
- **TypeScript 5.7+** - Strict type checking, modern ES features
- **Zod 3.24+** - Runtime schema validation and type inference
- **Axios 1.7+** - HTTP client with interceptors
- **p-retry 6.2+** - Automatic retry logic with exponential backoff
- **p-queue 8.0+** - Promise queue for rate limiting

### Development Tools
- **tsup 8.3+** - Zero-config TypeScript bundler (ESM + CJS + declarations)
- **Vitest 2.1+** - Fast unit testing with coverage support
- **tsx 4.19+** - TypeScript execution for examples
- **rimraf 6.0+** - Cross-platform file deletion

### Runtime Requirements
- **Node.js 18.0.0+** - Required for native fetch, crypto, and modern JS features

## Project Structure

```
node-product-hunt/
├── src/
│   ├── index.ts                    # Public API barrel exports
│   ├── client.ts                   # ProductHuntClient main class
│   ├── exceptions.ts               # Error classes and type guards
│   ├── rate-limiter.ts             # Rate limit tracking and enforcement
│   ├── auth/
│   │   ├── index.ts                # Auth provider exports
│   │   ├── bearer.ts               # BearerAuth provider
│   │   ├── client-credentials.ts   # OAuth client credentials flow
│   │   ├── oauth2.ts               # OAuth authorization code flow
│   │   ├── oauth2-helpers.ts       # Standalone OAuth utilities
│   │   └── token-store.ts          # Token persistence (File, Memory)
│   ├── models/
│   │   ├── index.ts                # Model exports
│   │   ├── common.ts               # Pagination, connections, shared schemas
│   │   ├── post.ts                 # Post entity and connection
│   │   ├── user.ts                 # User entity and connection
│   │   ├── topic.ts                # Topic entity and connection
│   │   ├── collection.ts           # Collection entity and connection
│   │   ├── comment.ts              # Comment entity and connection
│   │   └── vote.ts                 # Vote entity and connection
│   └── queries/
│       ├── index.ts                # Query exports
│       ├── posts.ts                # Post-related GraphQL queries
│       ├── users.ts                # User-related GraphQL queries
│       ├── topics.ts               # Topic-related GraphQL queries
│       ├── collections.ts          # Collection-related GraphQL queries
│       ├── comments.ts             # Comment-related GraphQL queries
│       └── mutations.ts            # All GraphQL mutations
├── examples/
│   ├── README.md                   # Setup instructions for examples
│   └── basic-usage.ts              # Example SDK usage
├── docs/
│   └── API-LIMITATIONS.md          # Comprehensive API limitation documentation
├── dist/                           # Build output (generated, git-ignored)
│   ├── index.js                    # CommonJS bundle
│   ├── index.mjs                   # ESM bundle
│   └── index.d.ts                  # TypeScript declarations
├── package.json                    # Dependencies and scripts
├── tsconfig.json                   # TypeScript compiler config
├── tsup.config.ts                  # Build configuration
├── schema.graphql                  # Product Hunt GraphQL schema reference
├── README.md                       # User-facing documentation
├── WARP.md                         # WARP AI assistant guidance
└── agents.md                       # This file (AI assistant guidance)
```

## Development Workflow

### Initial Setup
```bash
npm install                         # Install all dependencies
npm run build                       # Generate dist/ output
```

### Development Cycle
```bash
npm run dev                         # Watch mode (rebuild on changes)
npm run typecheck                   # Type-check without building
npm test                            # Run test suite
npm run test:watch                  # TDD mode
```

### Running Examples
```bash
# Set up environment variables first (see examples/README.md)
export PRODUCTHUNT_TOKEN="your-token"
npm run example                     # Run examples/basic-usage.ts
```

### Pre-commit Checklist
```bash
npm run typecheck                   # Must pass with zero errors
npm test                            # All tests must pass
npm run build                       # Build must succeed
```

## Architecture Deep Dive

### Authentication Flow

The SDK supports three authentication strategies:

#### 1. BearerAuth (Simplest)
Use for: Developer tokens, pre-obtained OAuth access tokens, Raycast extensions

```typescript
const auth = new BearerAuth('token-here')
const client = new ProductHuntClient(auth)
```

**Implementation:**
- Injects `Authorization: Bearer <token>` header on every request
- No token refresh (assumes long-lived or externally managed)
- Best for: CLI tools, simple scripts, extensions

#### 2. ClientCredentials (Server-to-Server)
Use for: Backend services, APIs, automated jobs

```typescript
const auth = new ClientCredentials({
  clientId: 'your-client-id',
  clientSecret: 'your-client-secret',
  tokenStore: new FileTokenStore() // Optional: defaults to FileTokenStore
})
const client = new ProductHuntClient(auth)
```

**Implementation:**
- Exchanges client credentials for access token via OAuth2
- Automatically refreshes token when expired
- Caches tokens to disk (`~/.producthunt/tokens.json`)
- Thread-safe token refresh (prevents concurrent refresh attempts)

#### 3. OAuth2 (User Authorization)
Use for: Web apps, desktop apps requiring user consent

```typescript
const auth = new OAuth2({
  clientId: 'your-client-id',
  clientSecret: 'your-client-secret',
  redirectUri: 'http://localhost:3000/callback',
  autoOpenBrowser: true, // Optional: auto-open auth URL
  tokenStore: new FileTokenStore() // Optional: persist tokens
})
const client = new ProductHuntClient(auth)
```

**Implementation:**
- Launches local HTTP server on redirect URI port
- Opens browser to Product Hunt authorization page
- Captures authorization code from callback
- Exchanges code for access/refresh tokens
- Automatically refreshes when expired

#### OAuth2 Helpers (Custom Flows)
Use for: Raycast extensions, custom OAuth implementations

```typescript
import { buildAuthorizationUrl, exchangeCodeForToken } from '@producthunt/sdk'

// Step 1: Generate auth URL
const url = buildAuthorizationUrl({
  clientId: 'your-client-id',
  redirectUri: 'raycast://extensions/producthunt',
  scope: 'public private'
})

// Step 2: User authorizes, you receive code via deep link

// Step 3: Exchange code for token
const { accessToken, expiresAt } = await exchangeCodeForToken({
  clientId: 'your-client-id',
  clientSecret: 'your-client-secret',
  redirectUri: 'raycast://extensions/producthunt',
  code: authCode
})

// Step 4: Use token
const client = new ProductHuntClient(new BearerAuth(accessToken))
```

### Request/Response Pipeline

Every API call flows through this pipeline:

```
1. User calls method (e.g., client.getPosts())
   ↓
2. Method normalizes inputs (Date → ISO string, build variables object)
   ↓
3. Method calls client.graphql(QUERY_CONSTANT, variables)
   ↓
4. RateLimiter.execute() wraps the request
   - Checks current rate limit status
   - If limit exceeded and autoWait enabled, sleeps until reset
   - Queues request to prevent concurrent limit breaches
   ↓
5. p-retry wraps axios call (3 attempts, exponential backoff)
   - Retries: network errors, 5xx, 429 (rate limit)
   - No retry: 4xx (except 429), GraphQL errors
   ↓
6. Axios request interceptor
   - Calls auth.getAccessToken() to get current token
   - Injects Authorization: Bearer <token> header
   ↓
7. HTTP POST to https://api.producthunt.com/v2/api/graphql
   ↓
8. Axios response interceptor
   - Extracts x-ratelimit-* headers
   - Updates RateLimiter state (remaining, limit, reset time)
   ↓
9. GraphQL error check
   - If response.errors exists, throw GraphQLError
   - For mutations, check field-level errors, throw MutationError
   ↓
10. Zod schema validation
    - Parse response.data with entity schema
    - Throw ZodError if validation fails
    ↓
11. Transform response (if applicable)
    - Convert Connection edges[] to nodes[] array
    - Extract pageInfo for pagination
    ↓
12. Return typed data to caller
```

### Data Modeling Philosophy

**Zod-First Approach:**
1. Define Zod schema (runtime validation)
2. Infer TypeScript type from schema (`z.infer<typeof Schema>`)
3. Single source of truth for both runtime and compile-time

**Why all fields are optional:**
- Product Hunt API has unreliable schema compliance
- Fields marked "required" in GraphQL schema frequently return `null`
- Defensive programming: validate at runtime, handle missing data gracefully

**Connection Pattern:**
```typescript
// Relay-style pagination
interface Connection<T> {
  edges: Array<{ node: T; cursor: string }>
  nodes: T[]                          // Convenience: flat array of items
  pageInfo: {
    hasNextPage: boolean
    hasPreviousPage: boolean
    startCursor: string | null
    endCursor: string | null
  }
  totalCount: number | null           // Often unreliable in PH API
}
```

**Helper functions:**
- `createConnectionSchema(nodeSchema)` - Generate Connection schema for any entity
- `transformEdgesToNodes(connection)` - Extract flat `nodes[]` array from `edges[]`

### Rate Limiting Strategy

**Product Hunt Limits:**
- **6,250 complexity points per 15-minute window**
- Each query has a complexity score (simple queries = ~50, complex = ~500)
- Headers: `x-ratelimit-limit`, `x-ratelimit-remaining`, `x-ratelimit-reset`

**SDK Implementation:**
```typescript
class RateLimiter {
  private queue: PQueue              // Serialize requests

  async execute<T>(fn: () => Promise<T>): Promise<T> {
    if (this.autoWaitOnRateLimit && this.remaining === 0) {
      const waitMs = this.secondsUntilReset * 1000
      if (waitMs <= this.maxWaitMs) {
        await sleep(waitMs)           // Wait until window resets
      }
    }
    return this.queue.add(fn)         // Queue and execute
  }

  updateFromHeaders(headers: AxiosHeaders): void {
    this.limit = parseInt(headers['x-ratelimit-limit'])
    this.remaining = parseInt(headers['x-ratelimit-remaining'])
    this.resetAt = new Date(parseInt(headers['x-ratelimit-reset']) * 1000)
  }
}
```

**Best practices:**
- Enable `autoWaitOnRateLimit: true` (default) for long-running processes
- Disable for interactive UIs (fail fast, show user-friendly error)
- Check `client.rateLimitInfo` before making expensive queries
- Use pagination (`first: 20`) to reduce complexity per request

### Error Handling Strategy

**Exception Hierarchy:**
```
Error (built-in)
  └─ ProductHuntError (base class)
      ├─ GraphQLError          # API returned errors array
      ├─ MutationError         # Mutation-specific field errors
      ├─ AuthenticationError   # 401, invalid token
      └─ RateLimitError        # 429, exceeded quota
```

**Type Guards:**
```typescript
import { isRateLimitError, isAuthenticationError } from '@producthunt/sdk'

try {
  const posts = await client.getPosts()
} catch (error) {
  if (isRateLimitError(error)) {
    console.log(`Retry in ${error.rateLimitInfo.secondsUntilReset}s`)
  } else if (isAuthenticationError(error)) {
    console.log('Token expired, re-authenticate')
  } else {
    console.error('Unexpected error:', error)
  }
}
```

**When to throw vs. return null:**
- **Throw**: Network errors, auth failures, rate limits, invalid queries
- **Return null**: Entity not found (e.g., `getPost({ slug: 'nonexistent' })`)
- **Return empty array**: No results (e.g., `getPosts()` with no matches)

## Critical Product Hunt API Limitations

**⚠️ READ THIS BEFORE ADDING FEATURES**

The Product Hunt API v2 has severe, undocumented limitations that affect SDK design:

### 1. User Statistics Are Broken
```typescript
const user = await client.getUser({ username: 'chrismessina' })
console.log(user.followersCount)  // Always 0, even if user has 10,000 followers
console.log(user.followingCount)  // Always 0
```

**Impact:** Cannot build features relying on follower counts or social graphs.

### 2. Counts Are Capped at 20
```typescript
const user = await client.getViewer()
console.log(user.postsCount)      // Capped at 20, even if you posted 500 products
console.log(user.votedPostsCount) // Capped at 20
```

**Impact:** Cannot show accurate user activity stats or build analytics.

### 3. Nested User Data Is Redacted
```typescript
const post = await client.getPost({ slug: 'raycast' })
console.log(post.user.name)       // "[REDACTED]"
console.log(post.user.username)   // "[REDACTED]"
console.log(post.makers[0].name)  // "[REDACTED]"
```

**Impact:** Cannot display proper attribution or build user-centric features.

### 4. Most Mutations Don't Exist
**Only available mutations:**
- ✅ `followUser(userId)`
- ✅ `unfollowUser(userId)`

**Missing mutations (despite being documented):**
- ❌ `votePost(postId)` / `unvotePost(postId)`
- ❌ `followTopic(topicId)` / `unfollowTopic(topicId)`
- ❌ `followCollection(collectionId)` / `unfollowCollection(collectionId)`
- ❌ `voteComment(commentId)` / `unvoteComment(commentId)`

**Impact:** Cannot build interactive voting features, topic subscriptions, or collection management.

### 5. Schema Lies About Required Fields
GraphQL schema marks fields as non-nullable, but API returns `null`:

```graphql
type Post {
  name: String!      # Schema says required
  tagline: String!   # API returns null sometimes
}
```

**Impact:** All Zod schemas must use `.optional()` or `.nullable()` for safety.

### Documentation & Evidence
See `docs/API-LIMITATIONS.md` for:
- Detailed examples with actual API responses
- Screenshots of unexpected behavior
- Timeline of when issues were discovered
- Workarounds and mitigation strategies

## Common Development Tasks

### Adding a New Query Method

**Example: Add `getPostsByTopic(topicId, options)`**

1. **Define GraphQL query** (`src/queries/posts.ts`):
```typescript
export const GET_POSTS_BY_TOPIC = `
  query GetPostsByTopic($topicId: ID!, $first: Int, $after: String) {
    topic(id: $topicId) {
      posts(first: $first, after: $after) {
        edges {
          node {
            id
            name
            tagline
            votesCount
          }
          cursor
        }
        pageInfo {
          hasNextPage
          endCursor
        }
      }
    }
  }
`
```

2. **Add method to client** (`src/client.ts`):
```typescript
async getPostsByTopic(
  topicId: string,
  options: PaginationOptions = {}
): Promise<PostConnection> {
  const { first = 20, after } = options

  const response = await this.graphql(GET_POSTS_BY_TOPIC, {
    topicId,
    first,
    after,
  })

  const connection = PostConnectionSchema.parse(response.topic.posts)
  return connection
}
```

3. **Write tests** (`src/client.test.ts`):
```typescript
describe('getPostsByTopic', () => {
  it('should fetch posts for a topic', async () => {
    // Mock API response
    // Call method
    // Assert results
  })
})
```

### Adding a New Model

**Example: Add a `Badge` model**

1. **Create Zod schema** (`src/models/badge.ts`):
```typescript
import { z } from 'zod'

export const BadgeSchema = z.object({
  id: z.string(),
  name: z.string().optional(),
  description: z.string().optional().nullable(),
  imageUrl: z.string().url().optional(),
})

export type Badge = z.infer<typeof BadgeSchema>

// If it needs pagination
export const BadgeConnectionSchema = createConnectionSchema(BadgeSchema)
export type BadgeConnection = z.infer<typeof BadgeConnectionSchema>
```

2. **Export from index** (`src/models/index.ts`):
```typescript
export * from './badge.js'
```

3. **Add to GraphQL queries** where relevant

4. **Update TypeScript types** if needed (usually auto-inferred)

### Adding a New Authentication Provider

**Example: Add API Key authentication**

1. **Create provider** (`src/auth/apikey.ts`):
```typescript
export class ApiKeyAuth {
  constructor(private apiKey: string) {}

  async getAccessToken(): Promise<string> {
    // API keys don't expire, return directly
    return this.apiKey
  }
}
```

2. **Update client to accept it** (`src/client.ts`):
```typescript
type AuthProvider = BearerAuth | ClientCredentials | OAuth2 | ApiKeyAuth

constructor(private auth: AuthProvider, options?: ClientOptions) {
  // existing code
}
```

3. **Export from index** (`src/auth/index.ts`):
```typescript
export { ApiKeyAuth } from './apikey.js'
```

4. **Document usage** in README

### Writing Effective Tests

**Good test structure:**
```typescript
import { describe, it, expect, vi, beforeEach } from 'vitest'
import { ProductHuntClient } from './client.js'
import { BearerAuth } from './auth/bearer.js'

describe('ProductHuntClient', () => {
  let client: ProductHuntClient

  beforeEach(() => {
    client = new ProductHuntClient(new BearerAuth('test-token'))

    // Mock axios to avoid real API calls
    vi.mock('axios')
  })

  describe('getPosts', () => {
    it('should return posts with default pagination', async () => {
      // Arrange: Mock response
      const mockResponse = {
        data: {
          posts: {
            edges: [
              { node: { id: '1', name: 'Test Post' }, cursor: 'abc' }
            ],
            pageInfo: { hasNextPage: false, endCursor: 'abc' }
          }
        }
      }

      // Act: Call method
      const result = await client.getPosts()

      // Assert: Verify results
      expect(result.nodes).toHaveLength(1)
      expect(result.nodes[0].name).toBe('Test Post')
    })

    it('should handle pagination parameters', async () => {
      // Test pagination
    })

    it('should throw GraphQLError on API error', async () => {
      // Test error handling
    })
  })
})
```

**Testing principles:**
- Mock Product Hunt API (don't make real requests)
- Test happy path + error cases
- Verify Zod validation works
- Test pagination edge cases (first page, last page, empty results)
- Use descriptive test names

## Build & Release Process

### Build Output
```bash
npm run build
```

Generates three files in `dist/`:
- **`index.js`** - CommonJS bundle (for `require()`)
- **`index.mjs`** - ESM bundle (for `import`)
- **`index.d.ts`** - TypeScript declarations (types)

**tsup configuration** (`tsup.config.ts`):
```typescript
export default defineConfig({
  entry: ['src/index.ts'],
  format: ['cjs', 'esm'],
  dts: true,                    // Generate declarations
  splitting: false,             // Single bundle
  sourcemap: true,              // Source maps for debugging
  clean: true,                  // Clean dist/ before build
})
```

### Package Exports
`package.json` exports ensure proper module resolution:

```json
{
  "main": "./dist/index.js",        // Legacy: require('@producthunt/sdk')
  "module": "./dist/index.mjs",     // Legacy: ESM bundlers
  "types": "./dist/index.d.ts",     // TypeScript types
  "exports": {
    ".": {
      "types": "./dist/index.d.ts",
      "import": "./dist/index.mjs",
      "require": "./dist/index.js"
    }
  }
}
```

### Pre-publish Checklist
1. ✅ All tests pass (`npm test`)
2. ✅ Type-check passes (`npm run typecheck`)
3. ✅ Build succeeds (`npm run build`)
4. ✅ README is updated (version, features, examples)
5. ✅ CHANGELOG is updated (breaking changes, new features, fixes)
6. ✅ Version bumped in `package.json`
7. ✅ Git tag created (`git tag v2.0.1`)
8. ✅ Examples work with new version

### Release Steps
```bash
# 1. Update version
npm version patch|minor|major

# 2. Build
npm run build

# 3. Publish to npm
npm publish --access public

# 4. Push git tags
git push origin main --tags
```

## Contribution Guidelines for AI Assistants

### DO:
- ✅ Follow existing code patterns and conventions
- ✅ Add comprehensive JSDoc comments to public APIs
- ✅ Write tests for new features
- ✅ Update README and relevant documentation
- ✅ Validate API assumptions against live Product Hunt API before implementing
- ✅ Handle errors gracefully with custom exception classes
- ✅ Use Zod for runtime validation of all API responses
- ✅ Make all fields optional (API is unreliable)
- ✅ Check `docs/API-LIMITATIONS.md` before assuming documented features work

### DON'T:
- ❌ Assume Product Hunt schema documentation is accurate
- ❌ Make fields required in Zod schemas
- ❌ Add mutations that don't exist in the API
- ❌ Rely on user statistics (followers, following counts)
- ❌ Trust nested user data (it's redacted)
- ❌ Use `any` type (prefer `unknown` or explicit types)
- ❌ Make breaking changes to public API without discussion
- ❌ Add unnecessary dependencies
- ❌ Skip writing tests for complex logic

### Code Quality Standards
- **TypeScript**: Strict mode enabled, no `any` types
- **Formatting**: 2-space indentation, single quotes, semicolons
- **Naming**: camelCase for variables/functions, PascalCase for classes/types
- **Comments**: Explain "why", not "what" (code should be self-documenting)
- **Exports**: Use named exports (no default exports)
- **Imports**: Use `.js` extensions for local imports (ESM compatibility)

### Git Commit Messages
Follow conventional commits format:
```
<type>(<scope>): <subject>

<body>

<footer>
```

**Types:**
- `feat`: New feature
- `fix`: Bug fix
- `docs`: Documentation changes
- `test`: Adding/updating tests
- `refactor`: Code refactoring
- `chore`: Build process, dependencies

**Examples:**
```
feat(auth): add API key authentication provider

Adds ApiKeyAuth class for simple API key-based authentication.
Useful for server-side applications that don't need OAuth.

Closes #42

---

fix(client): handle null values in user statistics

Product Hunt API returns null for follower counts.
Updated UserSchema to make these fields optional.

Fixes #38

---

docs(readme): document API limitations for mutations

Added section explaining which mutations are missing despite
being documented in the official GraphQL schema.
```

## Debugging Tips

### Enable Verbose Logging
```typescript
// Add axios request/response logging
import axios from 'axios'

axios.interceptors.request.use(request => {
  console.log('Request:', JSON.stringify(request, null, 2))
  return request
})

axios.interceptors.response.use(response => {
  console.log('Response:', JSON.stringify(response.data, null, 2))
  return response
})
```

### Inspect Rate Limit State
```typescript
const client = new ProductHuntClient(auth)

console.log('Rate limit info:', client.rateLimitInfo)
// { limit: 6250, remaining: 5800, resetAt: Date(...), secondsUntilReset: 742 }
```

### Validate Zod Schemas
```typescript
import { PostSchema } from '@producthunt/sdk'

const rawData = { /* API response */ }

try {
  const post = PostSchema.parse(rawData)
  console.log('Valid:', post)
} catch (error) {
  if (error instanceof z.ZodError) {
    console.error('Validation errors:', error.errors)
  }
}
```

### Test Against Live API
```typescript
// examples/debug.ts
import { ProductHuntClient, BearerAuth } from '../src/index.js'

const client = new ProductHuntClient(
  new BearerAuth(process.env.PRODUCTHUNT_TOKEN!)
)

const post = await client.getPost({ slug: 'raycast' })
console.log(JSON.stringify(post, null, 2))
```

```bash
PRODUCTHUNT_TOKEN=your-token tsx examples/debug.ts
```

## Resources

### Product Hunt API
- **GraphQL Endpoint**: `https://api.producthunt.com/v2/api/graphql`
- **Documentation**: http://api-v2-docs.producthunt.com.s3-website-us-east-1.amazonaws.com/
- **Rate Limits**: 6,250 complexity points / 15 minutes
- **Schema File**: `schema.graphql` (in this repo)

### Related Projects
- **Python SDK**: https://github.com/Domoryonok/producthunt-sdk (inspiration)
- **Product Hunt API v1**: Deprecated (use v2)

### Useful Links
- **npm Package**: https://www.npmjs.com/package/@producthunt/sdk
- **GitHub Issues**: https://github.com/chrismessina/producthunt-api/issues
- **TypeScript Docs**: https://www.typescriptlang.org/docs/
- **Zod Docs**: https://zod.dev/
- **Vitest Docs**: https://vitest.dev/

## Quick Reference

### Common Files to Edit

| Task | Files to Edit |
|------|--------------|
| Add query method | `src/client.ts`, `src/queries/*.ts` |
| Add data model | `src/models/*.ts`, `src/models/index.ts` |
| Add auth provider | `src/auth/*.ts`, `src/auth/index.ts` |
| Add error type | `src/exceptions.ts` |
| Update docs | `README.md`, `docs/*.md` |
| Add example | `examples/*.ts` |
| Add tests | `src/**/*.test.ts` |

### Key Patterns to Follow

**Zod Schema Definition:**
```typescript
export const EntitySchema = z.object({
  id: z.string(),
  name: z.string().optional(),      // All fields optional
  createdAt: z.string().optional(), // ISO date strings
})

export type Entity = z.infer<typeof EntitySchema>
```

**Client Method Pattern:**
```typescript
async getEntity(id: string): Promise<Entity | null> {
  const response = await this.graphql(GET_ENTITY_QUERY, { id })
  if (!response.entity) return null
  return EntitySchema.parse(response.entity)
}
```

**Error Throwing:**
```typescript
if (response.errors) {
  throw new GraphQLError(
    'Query failed',
    response.errors,
    this.rateLimiter.info
  )
}
```

**Pagination:**
```typescript
async getEntities(options: PaginationOptions = {}): Promise<EntityConnection> {
  const { first = 20, after } = options
  const response = await this.graphql(GET_ENTITIES_QUERY, { first, after })
  return EntityConnectionSchema.parse(response.entities)
}
```

---

**Last Updated:** 2026-01-10
**SDK Version:** 2.0.0
**Maintainer:** Chris Messina
