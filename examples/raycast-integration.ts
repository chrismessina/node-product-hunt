/**
 * Raycast Extension Integration Example
 *
 * This example shows how to use the SDK in a Raycast extension with:
 * 1. OAuth2 helpers for deep link authentication
 * 2. BearerAuth for simple token-based requests
 *
 * For a complete Raycast extension example, see:
 * https://developers.raycast.com/
 */

import {
  ProductHuntClient,
  BearerAuth,
  buildAuthorizationUrl,
  exchangeCodeForToken,
  refreshAccessToken
} from '../src/index.js'

/**
 * Simulates Raycast OAuth flow
 *
 * In a real Raycast extension, you would:
 * 1. Store OAuth credentials in extension preferences
 * 2. Use Raycast's OAuth API to handle the deep link flow
 * 3. Store the access token securely
 */
async function raycastOAuthExample() {
  console.log('🎯 Raycast OAuth Integration Example\n')

  // These would come from Raycast extension preferences
  const clientId = process.env.PRODUCTHUNT_CLIENT_ID
  const clientSecret = process.env.PRODUCTHUNT_CLIENT_SECRET
  const redirectUri = 'raycast://extensions/producthunt/callback'

  if (!clientId || !clientSecret) {
    console.error('Error: Set PRODUCTHUNT_CLIENT_ID and PRODUCTHUNT_CLIENT_SECRET')
    return
  }

  // Step 1: Build authorization URL
  console.log('Step 1: Building authorization URL...')
  const authUrl = buildAuthorizationUrl({
    clientId,
    redirectUri,
    scope: 'public private'
  })

  console.log('✓ Authorization URL:')
  console.log(`  ${authUrl}`)
  console.log('\nIn a Raycast extension, this URL would open in the user\'s browser.')
  console.log('After authorization, Product Hunt redirects to: raycast://extensions/producthunt/callback?code=...\n')

  // Step 2: Exchange authorization code for token
  // NOTE: This is a simulation - you need a real authorization code
  console.log('Step 2: Exchange code for access token...')
  console.log('(Skipped - requires real authorization code from OAuth flow)\n')

  // Example with a real code:
  // const { accessToken, refreshToken, expiresAt } = await exchangeCodeForToken({
  //   clientId,
  //   clientSecret,
  //   redirectUri,
  //   code: authorizationCode // from deep link
  // })
  //
  // // Store these securely in Raycast
  // await LocalStorage.setItem('access_token', accessToken)
  // await LocalStorage.setItem('refresh_token', refreshToken)
  // await LocalStorage.setItem('expires_at', expiresAt.toISOString())

  // Step 3: Use stored token
  console.log('Step 3: Using stored access token...')

  // In Raycast, you'd retrieve from LocalStorage
  const storedToken = process.env.PRODUCTHUNT_TOKEN // Use bearer token for demo

  if (!storedToken) {
    console.log('No token available - OAuth flow needed\n')
    return
  }

  const client = new ProductHuntClient(new BearerAuth(storedToken))

  // Get current user
  const viewer = await client.getViewer()
  console.log(`✓ Authenticated as: ${viewer?.user.name}\n`)

  // Typical Raycast commands
  await showFeaturedPosts(client)
  await searchPosts(client)

  console.log('✅ Raycast integration example complete!\n')
}

/**
 * Example Raycast command: Show Featured Posts
 */
async function showFeaturedPosts(client: ProductHuntClient) {
  console.log('📦 Command: Show Featured Posts')

  const posts = await client.getPosts({
    featured: true,
    order: 'VOTES',
    first: 10
  })

  console.log(`Found ${posts.nodes.length} featured posts:\n`)

  for (const post of posts.nodes) {
    // In Raycast, each post would be a list item with actions:
    // - Open in Browser
    // - Upvote
    // - View Comments
    // - Copy URL
    console.log(`  ${post.name}`)
    console.log(`    ${post.tagline}`)
    console.log(`    ⬆️  ${post.votesCount} | 💬 ${post.commentsCount}`)
    console.log()
  }
}

/**
 * Example Raycast command: Search Posts
 */
async function searchPosts(client: ProductHuntClient) {
  console.log('🔍 Command: Search Posts (showing recent posts)')

  const posts = await client.getPosts({
    order: 'NEWEST',
    first: 5
  })

  console.log(`Found ${posts.nodes.length} recent posts:\n`)

  for (const post of posts.nodes) {
    console.log(`  ${post.name}`)
    console.log(`    ${post.tagline}`)
    console.log()
  }
}

/**
 * Simple BearerAuth approach (using Raycast preferences)
 *
 * This is the recommended approach for Raycast extensions:
 * 1. User gets developer token from Product Hunt
 * 2. User enters token in Raycast extension preferences
 * 3. Extension uses BearerAuth with the token
 */
async function raycastSimpleAuthExample() {
  console.log('🎯 Raycast Simple Auth (Recommended)\n')

  const token = process.env.PRODUCTHUNT_TOKEN

  if (!token) {
    console.error('Error: Set PRODUCTHUNT_TOKEN environment variable')
    console.error('Get a token from: https://www.producthunt.com/v2/oauth/applications')
    return
  }

  // In Raycast extension preferences:
  // {
  //   "name": "apiToken",
  //   "type": "password",
  //   "required": true,
  //   "title": "Product Hunt API Token",
  //   "description": "Your Product Hunt developer token"
  // }

  // In your Raycast command:
  // import { getPreferenceValues } from "@raycast/api"
  // const { apiToken } = getPreferenceValues()
  // const client = new ProductHuntClient(new BearerAuth(apiToken))

  const client = new ProductHuntClient(new BearerAuth(token))

  console.log('✓ Client initialized with bearer token')

  const viewer = await client.getViewer()
  console.log(`✓ Logged in as: ${viewer?.user.name}`)

  const posts = await client.getPosts({ featured: true, first: 5 })
  console.log(`✓ Retrieved ${posts.nodes.length} posts`)

  console.log('\n✅ Simple auth example complete!')
}

// Run examples
async function main() {
  console.log('═══════════════════════════════════════════════════════\n')

  // Run simple auth example (recommended for Raycast)
  await raycastSimpleAuthExample()

  console.log('\n═══════════════════════════════════════════════════════\n')

  // Run OAuth example (advanced)
  await raycastOAuthExample()

  console.log('═══════════════════════════════════════════════════════\n')
}

main().catch((error) => {
  console.error('❌ Error:', error.message)
  process.exit(1)
})
