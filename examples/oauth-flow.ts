/**
 * OAuth2 Flow Examples
 *
 * This example demonstrates different OAuth2 authentication methods:
 * 1. Full OAuth2 flow with local callback server (for Node.js apps)
 * 2. Client Credentials flow (for server-to-server)
 * 3. Manual OAuth2 flow using helpers
 *
 * Setup:
 * 1. Create an OAuth app at https://www.producthunt.com/v2/oauth/applications
 * 2. Set environment variables:
 *    - PRODUCTHUNT_CLIENT_ID
 *    - PRODUCTHUNT_CLIENT_SECRET
 * 3. Run: npm run build && npx tsx examples/oauth-flow.ts
 */

import {
  ProductHuntClient,
  OAuth2,
  ClientCredentials,
  buildAuthorizationUrl,
  exchangeCodeForToken,
  refreshAccessToken,
  FileTokenStore,
  MemoryTokenStore
} from '../src/index.js'

/**
 * Example 1: Full OAuth2 flow with local callback server
 *
 * This is the easiest way to authenticate users in a Node.js app.
 * It will:
 * 1. Open the browser for user to authorize
 * 2. Start a local HTTP server to receive the callback
 * 3. Exchange the authorization code for an access token
 * 4. Store the token for future use
 */
async function fullOAuth2Example() {
  console.log('🔐 Example 1: Full OAuth2 Flow\n')

  const clientId = process.env.PRODUCTHUNT_CLIENT_ID
  const clientSecret = process.env.PRODUCTHUNT_CLIENT_SECRET

  if (!clientId || !clientSecret) {
    console.error('Error: Set PRODUCTHUNT_CLIENT_ID and PRODUCTHUNT_CLIENT_SECRET')
    return
  }

  console.log('Starting OAuth2 flow...')
  console.log('This will open your browser for authorization.\n')

  // Create client with OAuth2
  // This will automatically:
  // - Open browser to Product Hunt authorization page
  // - Start local server on http://localhost:3000/callback
  // - Wait for user to authorize
  // - Exchange code for token
  // - Store token in ~/.producthunt/tokens.json
  const client = new ProductHuntClient(
    new OAuth2({
      clientId,
      clientSecret,
      redirectUri: 'http://localhost:3000/callback',
      scope: 'public private',
      // Optional: use FileTokenStore to persist tokens
      tokenStore: new FileTokenStore()
    })
  )

  console.log('✓ OAuth2 flow complete!')

  // Now you can use the client
  const viewer = await client.getViewer()
  console.log(`✓ Logged in as: ${viewer?.user.name} (@${viewer?.user.username})`)

  const posts = await client.getPosts({ featured: true, first: 3 })
  console.log(`✓ Retrieved ${posts.nodes.length} posts\n`)

  console.log('Token is stored in ~/.producthunt/tokens.json')
  console.log('Next time you run this, it will use the stored token.\n')
}

/**
 * Example 2: Client Credentials Flow
 *
 * For server-to-server authentication without user interaction.
 * Best for background jobs, cron tasks, etc.
 */
async function clientCredentialsExample() {
  console.log('🔐 Example 2: Client Credentials Flow\n')

  const clientId = process.env.PRODUCTHUNT_CLIENT_ID
  const clientSecret = process.env.PRODUCTHUNT_CLIENT_SECRET

  if (!clientId || !clientSecret) {
    console.error('Error: Set PRODUCTHUNT_CLIENT_ID and PRODUCTHUNT_CLIENT_SECRET')
    return
  }

  console.log('Using client credentials for server-to-server auth...')

  // Create client with ClientCredentials
  // Tokens are automatically fetched, cached, and refreshed
  const client = new ProductHuntClient(
    new ClientCredentials({
      clientId,
      clientSecret,
      // Optional: persist tokens to disk
      tokenStore: new FileTokenStore()
      // Or use in-memory storage (default):
      // tokenStore: new MemoryTokenStore()
    })
  )

  console.log('✓ Client credentials configured')

  // First request will fetch a token automatically
  const posts = await client.getPosts({ featured: true, first: 3 })
  console.log(`✓ Retrieved ${posts.nodes.length} posts`)

  // Subsequent requests use the cached token
  const topics = await client.getTopics({ first: 3 })
  console.log(`✓ Retrieved ${topics.nodes.length} topics\n`)
}

/**
 * Example 3: Manual OAuth2 flow using helpers
 *
 * For custom OAuth2 implementations (e.g., in web apps, mobile apps).
 * You handle the redirect yourself.
 */
async function manualOAuth2Example() {
  console.log('🔐 Example 3: Manual OAuth2 Flow\n')

  const clientId = process.env.PRODUCTHUNT_CLIENT_ID
  const clientSecret = process.env.PRODUCTHUNT_CLIENT_SECRET

  if (!clientId || !clientSecret) {
    console.error('Error: Set PRODUCTHUNT_CLIENT_ID and PRODUCTHUNT_CLIENT_SECRET')
    return
  }

  // Step 1: Build authorization URL
  const authUrl = buildAuthorizationUrl({
    clientId,
    redirectUri: 'http://localhost:3000/callback',
    scope: 'public private',
    state: 'random-state-value' // Optional: CSRF protection
  })

  console.log('Step 1: Authorization URL')
  console.log(`  ${authUrl}`)
  console.log('\nDirect users to this URL to authorize your app.')
  console.log('They will be redirected to your redirect_uri with a code parameter.\n')

  // Step 2: Exchange code for token
  // (You would get this code from your redirect URL)
  console.log('Step 2: Exchange code for access token')
  console.log('  (Skipped - requires real authorization code)\n')

  // Example with a real code:
  // const { accessToken, refreshToken, expiresAt, expiresIn } = await exchangeCodeForToken({
  //   clientId,
  //   clientSecret,
  //   redirectUri: 'http://localhost:3000/callback',
  //   code: authorizationCode // from URL parameter
  // })
  //
  // console.log(`✓ Access Token: ${accessToken.substring(0, 20)}...`)
  // console.log(`✓ Expires: ${expiresAt.toISOString()} (in ${expiresIn}s)`)
  //
  // // Store these securely (database, session, etc.)
  //
  // // Step 3: Use the token
  // const client = new ProductHuntClient(new BearerAuth(accessToken))
  //
  // // Step 4: Refresh token when it expires
  // if (Date.now() > expiresAt.getTime()) {
  //   const refreshed = await refreshAccessToken({
  //     clientId,
  //     clientSecret,
  //     refreshToken
  //   })
  //   // Update stored tokens
  //   accessToken = refreshed.accessToken
  //   refreshToken = refreshed.refreshToken || refreshToken
  //   expiresAt = refreshed.expiresAt
  // }
}

/**
 * Example 4: Token Storage Options
 */
async function tokenStorageExample() {
  console.log('🔐 Example 4: Token Storage Options\n')

  const clientId = process.env.PRODUCTHUNT_CLIENT_ID
  const clientSecret = process.env.PRODUCTHUNT_CLIENT_SECRET

  if (!clientId || !clientSecret) {
    console.error('Error: Set PRODUCTHUNT_CLIENT_ID and PRODUCTHUNT_CLIENT_SECRET')
    return
  }

  // Option 1: File-based storage (persistent across restarts)
  console.log('Option 1: FileTokenStore')
  console.log('  Stores tokens in ~/.producthunt/tokens.json')
  console.log('  Tokens persist across application restarts\n')

  const fileStore = new FileTokenStore()
  const client1 = new ProductHuntClient(
    new ClientCredentials({
      clientId,
      clientSecret,
      tokenStore: fileStore
    })
  )

  // Option 2: Memory storage (cleared on restart)
  console.log('Option 2: MemoryTokenStore (default)')
  console.log('  Stores tokens in memory only')
  console.log('  Tokens are lost when application exits\n')

  const memoryStore = new MemoryTokenStore()
  const client2 = new ProductHuntClient(
    new ClientCredentials({
      clientId,
      clientSecret,
      tokenStore: memoryStore
    })
  )

  // Option 3: Custom storage
  console.log('Option 3: Custom TokenStore')
  console.log('  Implement TokenStore interface for custom storage')
  console.log('  (e.g., Redis, database, encrypted storage)\n')

  // Example custom implementation:
  // class RedisTokenStore implements TokenStore {
  //   async setToken(key: string, cache: TokenCache): Promise<void> {
  //     await redis.set(key, JSON.stringify(cache))
  //   }
  //   async getToken(key: string): Promise<TokenCache | null> {
  //     const data = await redis.get(key)
  //     return data ? JSON.parse(data) : null
  //   }
  //   async clearToken(key: string): Promise<void> {
  //     await redis.del(key)
  //   }
  // }
}

// Run examples
async function main() {
  const args = process.argv.slice(2)
  const example = args[0]

  console.log('═══════════════════════════════════════════════════════\n')
  console.log('Product Hunt SDK - OAuth2 Examples\n')
  console.log('═══════════════════════════════════════════════════════\n')

  switch (example) {
    case 'oauth2':
      await fullOAuth2Example()
      break
    case 'client-credentials':
      await clientCredentialsExample()
      break
    case 'manual':
      await manualOAuth2Example()
      break
    case 'storage':
      await tokenStorageExample()
      break
    default:
      console.log('Usage: npx tsx examples/oauth-flow.ts <example>\n')
      console.log('Available examples:')
      console.log('  oauth2             - Full OAuth2 flow with browser')
      console.log('  client-credentials - Server-to-server authentication')
      console.log('  manual             - Manual OAuth2 using helpers')
      console.log('  storage            - Token storage options\n')
      console.log('Example:')
      console.log('  npx tsx examples/oauth-flow.ts client-credentials\n')
      break
  }

  console.log('═══════════════════════════════════════════════════════\n')
}

main().catch((error) => {
  console.error('❌ Error:', error.message)
  if (error.stack) {
    console.error(error.stack)
  }
  process.exit(1)
})
