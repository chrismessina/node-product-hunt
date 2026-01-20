/**
 * Basic usage example for Product Hunt SDK
 *
 * Setup:
 * 1. Get a developer token from https://www.producthunt.com/v2/oauth/applications
 * 2. Set PRODUCTHUNT_TOKEN environment variable
 * 3. Run: npm run build && npx tsx examples/basic-usage.ts
 */

import { ProductHuntClient, BearerAuth } from '../src/index.js'

async function main() {
  // Check for token
  const token = process.env.PRODUCTHUNT_TOKEN
  if (!token) {
    console.error('Error: PRODUCTHUNT_TOKEN environment variable is required')
    console.error('Get a token from: https://www.producthunt.com/v2/oauth/applications')
    process.exit(1)
  }

  // Initialize client with bearer token
  const client = new ProductHuntClient(new BearerAuth(token))

  console.log('🚀 Product Hunt SDK - Basic Usage Example\n')

  // 1. Get current user info
  console.log('📋 Getting current user info...')
  const viewer = await client.getViewer()
  if (viewer) {
    console.log(`✓ Logged in as: ${viewer.user.name} (@${viewer.user.username})`)
    console.log(`  Followers: ${viewer.user.followers?.totalCount || 0}`)
    console.log(`  Following: ${viewer.user.following?.totalCount || 0}\n`)
  }

  // 2. Get today's featured posts
  console.log('📦 Getting featured posts...')
  const posts = await client.getPosts({
    featured: true,
    order: 'VOTES',
    first: 5
  })

  console.log(`✓ Found ${posts.totalCount} featured posts\n`)

  for (const post of posts.nodes) {
    console.log(`  ${post.name}`)
    console.log(`    ${post.tagline}`)
    console.log(`    ⬆️  ${post.votesCount} votes | 💬 ${post.commentsCount} comments`)
    console.log(`    🔗 ${post.url}`)
    console.log()
  }

  // 3. Get a specific post by slug
  console.log('🔍 Getting specific post (Raycast)...')
  const raycast = await client.getPost({ slug: 'raycast' })
  if (raycast) {
    console.log(`✓ ${raycast.name}: ${raycast.tagline}`)
    console.log(`  Votes: ${raycast.votesCount}`)
    console.log(`  Comments: ${raycast.commentsCount}`)
    console.log(`  Created: ${raycast.createdAt.toLocaleDateString()}\n`)
  }

  // 4. Get user by username
  console.log('👤 Getting user info (chrismessina)...')
  const user = await client.getUser({ username: 'chrismessina' })
  if (user) {
    console.log(`✓ ${user.name} (@${user.username})`)
    console.log(`  ${user.headline || 'No headline'}`)
    console.log(`  Followers: ${user.followers?.totalCount || 0}`)
    console.log(`  Following: ${user.following?.totalCount || 0}\n`)

    // Get user's posts
    const userPosts = await client.getUserPosts(user.id, { first: 3 })
    if (userPosts.nodes.length > 0) {
      console.log(`  Recent posts:`)
      for (const post of userPosts.nodes) {
        console.log(`    - ${post.name} (${post.votesCount} votes)`)
      }
      console.log()
    }
  }

  // 5. Get topics
  console.log('🏷️  Getting topics...')
  const topics = await client.getTopics({ first: 5 })
  console.log(`✓ Found ${topics.totalCount} topics\n`)
  for (const topic of topics.nodes) {
    console.log(`  ${topic.name}`)
    console.log(`    ${topic.description || 'No description'}`)
    console.log(`    Followers: ${topic.followersCount}`)
    console.log()
  }

  // 6. Check rate limit status
  const rateLimitInfo = client.rateLimitInfo
  console.log('⏱️  Rate Limit Status:')
  console.log(`  Remaining: ${rateLimitInfo.remaining}/${rateLimitInfo.limit}`)
  console.log(`  Resets in: ${rateLimitInfo.secondsUntilReset}s`)

  console.log('\n✅ Example complete!')
}

main().catch((error) => {
  console.error('❌ Error:', error.message)
  if (error.stack) {
    console.error(error.stack)
  }
  process.exit(1)
})
