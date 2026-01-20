/**
 * GraphQL queries for collections
 */

export const GET_COLLECTION = `
query GetCollection($id: ID, $slug: String) {
  collection(id: $id, slug: $slug) {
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
`

export const GET_COLLECTIONS = `
query GetCollections(
  $first: Int
  $after: String
  $last: Int
  $before: String
  $featured: Boolean
  $order: CollectionsOrder
  $postId: ID
  $userId: ID
) {
  collections(
    first: $first
    after: $after
    last: $last
    before: $before
    featured: $featured
    order: $order
    postId: $postId
    userId: $userId
  ) {
    totalCount
    pageInfo {
      hasNextPage
      hasPreviousPage
      startCursor
      endCursor
    }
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
        }
        posts {
          totalCount
        }
      }
    }
  }
}
`

export const GET_COLLECTION_POSTS = `
query GetCollectionPosts(
  $collectionId: ID
  $collectionSlug: String
  $first: Int
  $after: String
) {
  collection(id: $collectionId, slug: $collectionSlug) {
    posts(first: $first, after: $after) {
      totalCount
      pageInfo {
        hasNextPage
        endCursor
      }
      edges {
        node {
          id
          name
          tagline
          slug
          url
          votesCount
          commentsCount
          createdAt
          thumbnail {
            url
          }
        }
      }
    }
  }
}
`
