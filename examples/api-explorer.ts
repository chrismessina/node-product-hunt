/**
 * API Explorer - Discover what the Product Hunt API actually returns
 *
 * This tool makes raw GraphQL requests and shows the actual JSON responses,
 * helping document the real API behavior vs outdated schema docs.
 *
 * Setup:
 * 1. Set PRODUCTHUNT_TOKEN environment variable
 * 2. Run: npm run build && npx tsx examples/api-explorer.ts
 */

import axios from 'axios'
import { writeFileSync } from 'fs'

const API_URL = 'https://api.producthunt.com/v2/api/graphql'

async function query(graphql: string, variables: Record<string, any> = {}) {
  const token = process.env.PRODUCTHUNT_TOKEN
  if (!token) {
    throw new Error('PRODUCTHUNT_TOKEN environment variable is required')
  }

  const response = await axios.post(
    API_URL,
    { query: graphql, variables },
    {
      headers: {
        Authorization: `Bearer ${token}`,
        'Content-Type': 'application/json'
      }
    }
  )

  return response.data
}

async function explorePosts() {
  console.log('🔍 Exploring Posts API...\n')

  const result = await query(`
    query ExplorePost {
      posts(featured: true, first: 1) {
        edges {
          node {
            id
            name
            tagline
            description
            slug
            url
            website
            createdAt
            featuredAt
            votesCount
            commentsCount
            reviewsCount
            reviewsRating
            isVoted
            isCollected
            userId
            thumbnail {
              type
              url
              videoUrl
            }
            media {
              type
              url
              videoUrl
            }
            topics {
              edges {
                node {
                  id
                  name
                  slug
                  description
                  followersCount
                  postsCount
                  isFollowing
                  url
                  createdAt
                }
              }
            }
            makers {
              id
              name
              username
              headline
              profileImage
              websiteUrl
              twitterUsername
              url
            }
            user {
              id
              name
              username
              headline
              profileImage
              websiteUrl
              twitterUsername
              url
            }
            productLinks {
              type
              url
            }
          }
        }
      }
    }
  `)

  console.log('📦 Post Response:')
  console.log(JSON.stringify(result, null, 2))

  writeFileSync('api-response-post.json', JSON.stringify(result, null, 2))
  console.log('\n✅ Saved to api-response-post.json\n')

  return result
}

async function exploreUser() {
  console.log('🔍 Exploring User API...\n')

  const result = await query(`
    query ExploreUser {
      user(username: "chrismessina") {
        id
        name
        username
        headline
        profileImage
        coverImage
        websiteUrl
        twitterUsername
        createdAt
        isFollowing
        isMaker
        isViewer
        url
        followers {
          totalCount
          edges {
            node {
              id
              name
              username
            }
          }
        }
        following {
          totalCount
        }
        madePosts {
          totalCount
        }
        submittedPosts {
          totalCount
        }
        votedPosts {
          totalCount
        }
        followedCollections {
          totalCount
        }
      }
    }
  `)

  console.log('👤 User Response:')
  console.log(JSON.stringify(result, null, 2))

  writeFileSync('api-response-user.json', JSON.stringify(result, null, 2))
  console.log('\n✅ Saved to api-response-user.json\n')

  return result
}

async function exploreViewer() {
  console.log('🔍 Exploring Viewer API...\n')

  const result = await query(`
    query ExploreViewer {
      viewer {
        user {
          id
          name
          username
          headline
          profileImage
          coverImage
          websiteUrl
          twitterUsername
          createdAt
          isFollowing
          isMaker
          isViewer
          url
          followers {
            totalCount
          }
          following {
            totalCount
          }
          madePosts {
            totalCount
          }
          submittedPosts {
            totalCount
          }
          votedPosts {
            totalCount
          }
        }
      }
    }
  `)

  console.log('🔐 Viewer Response:')
  console.log(JSON.stringify(result, null, 2))

  writeFileSync('api-response-viewer.json', JSON.stringify(result, null, 2))
  console.log('\n✅ Saved to api-response-viewer.json\n')

  return result
}

async function exploreTopic() {
  console.log('🔍 Exploring Topic API...\n')

  const result = await query(`
    query ExploreTopic {
      topics(first: 1) {
        edges {
          node {
            id
            name
            slug
            description
            createdAt
            followersCount
            postsCount
            isFollowing
            image
            url
          }
        }
      }
    }
  `)

  console.log('🏷️  Topic Response:')
  console.log(JSON.stringify(result, null, 2))

  writeFileSync('api-response-topic.json', JSON.stringify(result, null, 2))
  console.log('\n✅ Saved to api-response-topic.json\n')

  return result
}

async function exploreCollection() {
  console.log('🔍 Exploring Collection API...\n')

  const result = await query(`
    query ExploreCollection {
      collections(featured: true, first: 1) {
        edges {
          node {
            id
            name
            tagline
            description
            coverImage
            createdAt
            featuredAt
            followersCount
            isFollowing
            url
            userId
            user {
              id
              name
              username
              profileImage
            }
            posts {
              totalCount
            }
            topics {
              totalCount
            }
          }
        }
      }
    }
  `)

  console.log('📚 Collection Response:')
  console.log(JSON.stringify(result, null, 2))

  writeFileSync('api-response-collection.json', JSON.stringify(result, null, 2))
  console.log('\n✅ Saved to api-response-collection.json\n')

  return result
}

async function exploreIntrospection() {
  console.log('🔍 Running GraphQL Introspection Query...\n')

  const result = await query(`
    query IntrospectionQuery {
      __schema {
        queryType {
          name
          fields {
            name
            description
            args {
              name
              type {
                name
                kind
              }
            }
          }
        }
        mutationType {
          name
          fields {
            name
            description
          }
        }
        types {
          name
          kind
          description
          fields {
            name
            description
            type {
              name
              kind
              ofType {
                name
                kind
              }
            }
          }
        }
      }
    }
  `)

  console.log('📋 Schema Introspection Complete')

  writeFileSync('api-introspection.json', JSON.stringify(result, null, 2))
  console.log('✅ Saved to api-introspection.json\n')

  // Extract and display key types
  const types = result.data.__schema.types.filter((t: any) =>
    !t.name.startsWith('__') &&
    ['Post', 'User', 'Topic', 'Collection', 'Comment', 'Vote'].includes(t.name)
  )

  console.log('Key Types Found:')
  for (const type of types) {
    console.log(`\n${type.name}:`)
    if (type.fields) {
      for (const field of type.fields.slice(0, 10)) {
        console.log(`  - ${field.name}: ${field.type.name || field.type.ofType?.name}`)
      }
      if (type.fields.length > 10) {
        console.log(`  ... and ${type.fields.length - 10} more fields`)
      }
    }
  }

  return result
}

async function main() {
  console.log('═══════════════════════════════════════════════════════')
  console.log('Product Hunt API Explorer')
  console.log('═══════════════════════════════════════════════════════\n')

  try {
    // Explore each entity
    await explorePosts()
    await exploreUser()
    await exploreViewer()
    await exploreTopic()
    await exploreCollection()

    // Run introspection to get the full schema
    await exploreIntrospection()

    console.log('═══════════════════════════════════════════════════════')
    console.log('✅ Exploration Complete!')
    console.log('')
    console.log('Generated files:')
    console.log('  - api-response-post.json')
    console.log('  - api-response-user.json')
    console.log('  - api-response-viewer.json')
    console.log('  - api-response-topic.json')
    console.log('  - api-response-collection.json')
    console.log('  - api-introspection.json')
    console.log('')
    console.log('Use these to understand the actual API behavior!')
    console.log('═══════════════════════════════════════════════════════\n')

  } catch (error: any) {
    console.error('❌ Error:', error.message)
    if (error.response?.data) {
      console.error('API Error:', JSON.stringify(error.response.data, null, 2))
    }
    process.exit(1)
  }
}

main()
