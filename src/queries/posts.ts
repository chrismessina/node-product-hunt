/**
 * GraphQL queries for posts (products)
 */

export const GET_POST = `
query GetPost($id: ID, $slug: String) {
  post(id: $id, slug: $slug) {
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
        }
      }
    }
    makers {
      id
      name
      username
      profileImage
    }
    user {
      id
      name
      username
      profileImage
    }
    productLinks {
      type
      url
    }
  }
}
`

export const GET_POSTS = `
query GetPosts(
  $first: Int
  $after: String
  $last: Int
  $before: String
  $featured: Boolean
  $order: PostsOrder
  $postedAfter: DateTime
  $postedBefore: DateTime
  $topic: String
  $twitterUrl: String
  $url: String
) {
  posts(
    first: $first
    after: $after
    last: $last
    before: $before
    featured: $featured
    order: $order
    postedAfter: $postedAfter
    postedBefore: $postedBefore
    topic: $topic
    twitterUrl: $twitterUrl
    url: $url
  ) {
    totalCount
    pageInfo {
      hasNextPage
      hasPreviousPage
      startCursor
      endCursor
    }
    edges {
      cursor
      node {
        id
        name
        tagline
        description
        slug
        url
        website
        votesCount
        commentsCount
        createdAt
        featuredAt
        isVoted
        thumbnail {
          url
        }
        topics {
          edges {
            node {
              id
              name
              slug
            }
          }
        }
        makers {
          id
          name
          username
          profileImage
        }
        user {
          id
          name
          username
        }
      }
    }
  }
}
`

export const GET_POST_COMMENTS = `
query GetPostComments(
  $postId: ID
  $postSlug: String
  $first: Int
  $after: String
  $order: CommentsOrder
) {
  post(id: $postId, slug: $postSlug) {
    comments(first: $first, after: $after, order: $order) {
      totalCount
      pageInfo {
        hasNextPage
        endCursor
      }
      edges {
        node {
          id
          body
          createdAt
          isVoted
          parentId
          url
          userId
          user {
            id
            name
            username
            profileImage
          }
          votes {
            totalCount
          }
        }
      }
    }
  }
}
`

export const GET_POST_VOTES = `
query GetPostVotes(
  $postId: ID
  $postSlug: String
  $first: Int
  $after: String
  $createdAfter: DateTime
  $createdBefore: DateTime
) {
  post(id: $postId, slug: $postSlug) {
    votes(
      first: $first
      after: $after
      createdAfter: $createdAfter
      createdBefore: $createdBefore
    ) {
      totalCount
      pageInfo {
        hasNextPage
        endCursor
      }
      edges {
        node {
          id
          createdAt
          userId
          user {
            id
            name
            username
            profileImage
          }
        }
      }
    }
  }
}
`
