/**
 * Mutations Example - Voting, Following, and Interactions
 *
 * This example demonstrates how to:
 * - Vote/unvote on posts and comments
 * - Follow/unfollow users, topics, and collections
 * - Handle mutation errors
 *
 * Setup:
 * 1. Set PRODUCTHUNT_TOKEN environment variable
 * 2. Run: npm run build && npx tsx examples/mutations.ts
 *
 * WARNING: This example will actually perform actions on your Product Hunt account!
 */

import { ProductHuntClient, BearerAuth, MutationError, isMutationError } from '../src/index.js'

async function main() {
  const token = process.env.PRODUCTHUNT_TOKEN
  if (!token) {
    console.error('Error: PRODUCTHUNT_TOKEN environment variable is required')
    process.exit(1)
  }

  const client = new ProductHuntClient(new BearerAuth(token))

  console.log('🎯 Product Hunt SDK - Mutations Example\n')
  console.log('⚠️  WARNING: This will perform real actions on your account!\n')

  // Get current user
  const viewer = await client.getViewer()
  console.log(`Logged in as: ${viewer?.user.name} (@${viewer?.user.username})\n`)

  // Example 1: Vote on a post
  await voteExample(client)

  // Example 2: Follow a user
  await followUserExample(client)

  // Example 3: Follow a topic
  await followTopicExample(client)

  // Example 4: Follow a collection
  await followCollectionExample(client)

  // Example 5: Comment interactions
  await commentInteractionExample(client)

  // Example 6: Error handling
  await errorHandlingExample(client)

  console.log('\n✅ Mutations example complete!')
}

/**
 * Example: Vote and unvote on a post
 */
async function voteExample(client: ProductHuntClient) {
  console.log('📦 Post Voting Example\n')

  // Get a featured post
  const posts = await client.getPosts({ featured: true, first: 1 })
  const post = posts.nodes[0]

  if (!post) {
    console.log('No posts found\n')
    return
  }

  console.log(`Post: ${post.name}`)
  console.log(`Current votes: ${post.votesCount}`)
  console.log(`Already voted: ${post.isVoted}\n`)

  if (!post.isVoted) {
    // Vote on the post
    console.log('Voting on post...')
    try {
      const voted = await client.votePost(post.id)
      console.log(`✓ Voted! New vote count: ${voted.votesCount}`)
      console.log(`  Is voted: ${voted.isVoted}\n`)

      // Unvote to clean up
      console.log('Removing vote...')
      const unvoted = await client.unvotePost(post.id)
      console.log(`✓ Vote removed! Vote count: ${unvoted.votesCount}`)
      console.log(`  Is voted: ${unvoted.isVoted}\n`)
    } catch (error) {
      if (isMutationError(error)) {
        console.error('Mutation failed:')
        for (const err of error.mutationErrors) {
          console.error(`  ${err.field}: ${err.message}`)
        }
      } else {
        console.error('Error:', error)
      }
    }
  } else {
    console.log('(Skipping - already voted)\n')
  }
}

/**
 * Example: Follow and unfollow a user
 */
async function followUserExample(client: ProductHuntClient) {
  console.log('👤 User Following Example\n')

  // Find a user to follow (get a popular user)
  const posts = await client.getPosts({ featured: true, first: 1 })
  const post = posts.nodes[0]

  if (!post?.user) {
    console.log('No user found\n')
    return
  }

  const userId = post.user.id
  console.log(`User: ${post.user.name} (@${post.user.username})`)

  // Get full user details to check follow status
  const user = await client.getUser({ id: userId })
  console.log(`Already following: ${user?.isFollowing}\n`)

  if (!user?.isFollowing) {
    try {
      // Follow the user
      console.log('Following user...')
      const followed = await client.followUser(userId)
      console.log(`✓ Now following ${followed.name}`)
      console.log(`  Is following: ${followed.isFollowing}\n`)

      // Unfollow to clean up
      console.log('Unfollowing user...')
      const unfollowed = await client.unfollowUser(userId)
      console.log(`✓ Unfollowed ${unfollowed.name}`)
      console.log(`  Is following: ${unfollowed.isFollowing}\n`)
    } catch (error) {
      if (isMutationError(error)) {
        console.error('Failed to follow user:')
        for (const err of error.mutationErrors) {
          console.error(`  ${err.field}: ${err.message}`)
        }
      }
    }
  } else {
    console.log('(Skipping - already following)\n')
  }
}

/**
 * Example: Follow and unfollow a topic
 */
async function followTopicExample(client: ProductHuntClient) {
  console.log('🏷️  Topic Following Example\n')

  // Get a topic
  const topics = await client.getTopics({ first: 1 })
  const topic = topics.nodes[0]

  if (!topic) {
    console.log('No topics found\n')
    return
  }

  console.log(`Topic: ${topic.name}`)
  console.log(`Followers: ${topic.followersCount}`)
  console.log(`Already following: ${topic.isFollowing}\n`)

  if (!topic.isFollowing) {
    try {
      // Follow the topic
      console.log('Following topic...')
      const followed = await client.followTopic(topic.id)
      console.log(`✓ Now following ${followed.name}`)
      console.log(`  Followers: ${followed.followersCount}`)
      console.log(`  Is following: ${followed.isFollowing}\n`)

      // Unfollow to clean up
      console.log('Unfollowing topic...')
      const unfollowed = await client.unfollowTopic(topic.id)
      console.log(`✓ Unfollowed ${unfollowed.name}`)
      console.log(`  Is following: ${unfollowed.isFollowing}\n`)
    } catch (error) {
      if (isMutationError(error)) {
        console.error('Failed to follow topic')
      }
    }
  } else {
    console.log('(Skipping - already following)\n')
  }
}

/**
 * Example: Follow and unfollow a collection
 */
async function followCollectionExample(client: ProductHuntClient) {
  console.log('📚 Collection Following Example\n')

  // Get a collection
  const collections = await client.getCollections({ featured: true, first: 1 })
  const collection = collections.nodes[0]

  if (!collection) {
    console.log('No collections found\n')
    return
  }

  console.log(`Collection: ${collection.name}`)
  console.log(`Followers: ${collection.followersCount}`)
  console.log(`Already following: ${collection.isFollowing}\n`)

  if (!collection.isFollowing) {
    try {
      // Follow the collection
      console.log('Following collection...')
      const followed = await client.followCollection(collection.id)
      console.log(`✓ Now following ${followed.name}`)
      console.log(`  Followers: ${followed.followersCount}`)
      console.log(`  Is following: ${followed.isFollowing}\n`)

      // Unfollow to clean up
      console.log('Unfollowing collection...')
      const unfollowed = await client.unfollowCollection(collection.id)
      console.log(`✓ Unfollowed ${unfollowed.name}`)
      console.log(`  Is following: ${unfollowed.isFollowing}\n`)
    } catch (error) {
      if (isMutationError(error)) {
        console.error('Failed to follow collection')
      }
    }
  } else {
    console.log('(Skipping - already following)\n')
  }
}

/**
 * Example: Vote on comments
 */
async function commentInteractionExample(client: ProductHuntClient) {
  console.log('💬 Comment Interaction Example\n')

  // Get a post with comments
  const posts = await client.getPosts({ featured: true, first: 1 })
  const post = posts.nodes[0]

  if (!post || post.commentsCount === 0) {
    console.log('No posts with comments found\n')
    return
  }

  // Get comments on the post
  const comments = await client.getPostComments(post.id, { first: 1 })
  const comment = comments.nodes[0]

  if (!comment) {
    console.log('No comments found\n')
    return
  }

  console.log(`Comment by ${comment.user.name}:`)
  console.log(`"${comment.body.substring(0, 100)}..."`)
  console.log(`Votes: ${comment.votes.totalCount}`)
  console.log(`Already voted: ${comment.isVoted}\n`)

  if (!comment.isVoted) {
    try {
      // Vote on the comment
      console.log('Voting on comment...')
      const voted = await client.voteComment(comment.id)
      console.log(`✓ Voted on comment!`)
      console.log(`  New vote count: ${voted.votes.totalCount}`)
      console.log(`  Is voted: ${voted.isVoted}\n`)

      // Unvote to clean up
      console.log('Removing vote...')
      const unvoted = await client.unvoteComment(comment.id)
      console.log(`✓ Vote removed!`)
      console.log(`  Vote count: ${unvoted.votes.totalCount}`)
      console.log(`  Is voted: ${unvoted.isVoted}\n`)
    } catch (error) {
      if (isMutationError(error)) {
        console.error('Failed to vote on comment')
      }
    }
  } else {
    console.log('(Skipping - already voted)\n')
  }
}

/**
 * Example: Error handling for mutations
 */
async function errorHandlingExample(client: ProductHuntClient) {
  console.log('⚠️  Error Handling Example\n')

  // Try to vote with an invalid post ID
  console.log('Attempting to vote on invalid post ID...')
  try {
    await client.votePost('invalid-id')
  } catch (error) {
    if (isMutationError(error)) {
      console.log('✓ Caught MutationError as expected:')
      for (const err of error.mutationErrors) {
        console.log(`  ${err.field}: ${err.message}`)
      }
      console.log()
    } else {
      console.log('✓ Caught error (not a mutation error):', error)
      console.log()
    }
  }

  // Try to follow yourself (should fail)
  console.log('Attempting to follow yourself...')
  try {
    const viewer = await client.getViewer()
    if (viewer) {
      await client.followUser(viewer.user.id)
    }
  } catch (error) {
    if (isMutationError(error)) {
      console.log('✓ Caught MutationError as expected:')
      for (const err of error.mutationErrors) {
        console.log(`  ${err.field}: ${err.message}`)
      }
      console.log()
    } else {
      console.log('Note: May succeed if API allows self-follows\n')
    }
  }
}

main().catch((error) => {
  console.error('❌ Error:', error.message)
  if (error.stack) {
    console.error(error.stack)
  }
  process.exit(1)
})
