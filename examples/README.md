# Product Hunt SDK Examples

This directory contains example code demonstrating how to use the Product Hunt TypeScript SDK.

## Prerequisites

1. **Get Product Hunt API credentials**:
   - Create an OAuth app at https://www.producthunt.com/v2/oauth/applications
   - Note your Client ID and Client Secret
   - Generate a developer token (for simple auth)

2. **Build the SDK**:
   ```bash
   npm run build
   ```

3. **Set environment variables**:
   ```bash
   # For bearer token auth (simplest)
   export PRODUCTHUNT_TOKEN="your-developer-token"

   # For OAuth flows
   export PRODUCTHUNT_CLIENT_ID="your-client-id"
   export PRODUCTHUNT_CLIENT_SECRET="your-client-secret"
   ```

## Running Examples

### Basic Usage

Demonstrates core functionality: getting posts, users, topics, and checking rate limits.

```bash
npx tsx examples/basic-usage.ts
```

**What it does**:
- Gets current user info
- Fetches featured posts
- Gets a specific post by slug
- Retrieves user profile and posts
- Lists topics
- Shows rate limit status

**Required**: `PRODUCTHUNT_TOKEN`

---

### Raycast Integration

Shows how to integrate the SDK in a Raycast extension with both simple token auth and OAuth flows.

```bash
npx tsx examples/raycast-integration.ts
```

**What it does**:
- Demonstrates simple BearerAuth approach (recommended)
- Shows OAuth2 helper functions for deep links
- Example Raycast commands (featured posts, search)

**Required**: `PRODUCTHUNT_TOKEN` (for simple auth) or `PRODUCTHUNT_CLIENT_ID` + `PRODUCTHUNT_CLIENT_SECRET` (for OAuth)

---

### OAuth Flows

Comprehensive OAuth2 examples including full flow, client credentials, and manual implementation.

```bash
# Client credentials (server-to-server)
npx tsx examples/oauth-flow.ts client-credentials

# Full OAuth2 flow (opens browser)
npx tsx examples/oauth-flow.ts oauth2

# Manual OAuth2 using helpers
npx tsx examples/oauth-flow.ts manual

# Token storage options
npx tsx examples/oauth-flow.ts storage
```

**What it does**:
- `client-credentials`: Server-to-server authentication
- `oauth2`: Full browser-based OAuth2 flow with local callback
- `manual`: Step-by-step OAuth2 using helper functions
- `storage`: FileTokenStore vs MemoryTokenStore examples

**Required**: `PRODUCTHUNT_CLIENT_ID` + `PRODUCTHUNT_CLIENT_SECRET`

---

### Mutations

Demonstrates voting, following, and other interactions that modify data.

```bash
npx tsx examples/mutations.ts
```

**What it does**:
- Vote/unvote on posts
- Follow/unfollow users
- Follow/unfollow topics
- Follow/unfollow collections
- Vote on comments
- Error handling examples

**Required**: `PRODUCTHUNT_TOKEN`

**⚠️ WARNING**: This performs real actions on your Product Hunt account!

## Example Patterns

### Simple Token Auth (Recommended for Raycast)

```typescript
import { ProductHuntClient, BearerAuth } from '@producthunt/sdk'

const client = new ProductHuntClient(
  new BearerAuth(process.env.PRODUCTHUNT_TOKEN!)
)

const posts = await client.getPosts({ featured: true, first: 10 })
```

### Client Credentials (Server-to-Server)

```typescript
import { ProductHuntClient, ClientCredentials } from '@producthunt/sdk'

const client = new ProductHuntClient(
  new ClientCredentials({
    clientId: process.env.PRODUCTHUNT_CLIENT_ID!,
    clientSecret: process.env.PRODUCTHUNT_CLIENT_SECRET!
  })
)
```

### Full OAuth2 Flow

```typescript
import { ProductHuntClient, OAuth2 } from '@producthunt/sdk'

const client = new ProductHuntClient(
  new OAuth2({
    clientId: process.env.PRODUCTHUNT_CLIENT_ID!,
    clientSecret: process.env.PRODUCTHUNT_CLIENT_SECRET!,
    redirectUri: 'http://localhost:3000/callback'
  })
)
```

### OAuth2 Helpers (for Custom Flows)

```typescript
import {
  buildAuthorizationUrl,
  exchangeCodeForToken,
  BearerAuth
} from '@producthunt/sdk'

// Build auth URL
const authUrl = buildAuthorizationUrl({
  clientId: 'your-client-id',
  redirectUri: 'your-redirect-uri',
  scope: 'public private'
})

// Exchange code for token
const { accessToken } = await exchangeCodeForToken({
  clientId: 'your-client-id',
  clientSecret: 'your-client-secret',
  redirectUri: 'your-redirect-uri',
  code: authorizationCode
})

// Use token
const client = new ProductHuntClient(new BearerAuth(accessToken))
```

## Error Handling

```typescript
import {
  ProductHuntClient,
  BearerAuth,
  isRateLimitError,
  isAuthenticationError,
  isMutationError
} from '@producthunt/sdk'

try {
  const posts = await client.getPosts()
} catch (error) {
  if (isRateLimitError(error)) {
    console.log(`Rate limited. Retry in ${error.rateLimitInfo.secondsUntilReset}s`)
  } else if (isAuthenticationError(error)) {
    console.log('Invalid token')
  } else if (isMutationError(error)) {
    for (const err of error.mutationErrors) {
      console.log(`${err.field}: ${err.message}`)
    }
  }
}
```

## Pagination

```typescript
// Get first page
let posts = await client.getPosts({ first: 20 })

// Iterate through pages
while (posts.pageInfo.hasNextPage) {
  const nextPage = await client.getPosts({
    first: 20,
    after: posts.pageInfo.endCursor
  })
  posts = nextPage
}
```

## Rate Limiting

```typescript
const client = new ProductHuntClient(auth, {
  autoWaitOnRateLimit: true,  // Wait when rate limited (default)
  maxWaitSeconds: 900,         // Max wait time (default: 15 min)
  maxRetries: 3,               // Retry attempts (default)
  retryDelayMs: 1000          // Initial retry delay (default)
})

// Check rate limit status
const info = client.rateLimitInfo
console.log(`${info.remaining}/${info.limit} remaining`)
console.log(`Resets in ${info.secondsUntilReset}s`)
```

## Next Steps

- Read the [main README](../README.md) for complete documentation
- Check out the [Product Hunt API docs](http://api-v2-docs.producthunt.com.s3-website-us-east-1.amazonaws.com/)
- Browse the [source code](../src/) to understand implementation details

## Troubleshooting

**"Invalid token"**
- Verify your token is correct
- Check if token has expired
- Ensure token has required scopes

**"Rate limited"**
- SDK automatically handles rate limits if `autoWaitOnRateLimit: true`
- Check `client.rateLimitInfo` for current status
- Product Hunt limit: 6,250 complexity points per 15 minutes

**"Module not found"**
- Run `npm run build` first
- Make sure you're running from the project root

**OAuth redirect issues**
- Ensure redirect URI matches exactly in your OAuth app settings
- For localhost testing, use `http://localhost:3000/callback`
- For Raycast, use `raycast://extensions/your-extension/callback`
