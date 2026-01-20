/**
 * GraphQL queries for topics
 */

export const GET_TOPIC = `
query GetTopic($id: ID, $slug: String) {
  topic(id: $id, slug: $slug) {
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
`

export const GET_TOPICS = `
query GetTopics(
  $first: Int
  $after: String
  $last: Int
  $before: String
  $order: TopicsOrder
  $query: String
  $followedByUserid: ID
) {
  topics(
    first: $first
    after: $after
    last: $last
    before: $before
    order: $order
    query: $query
    followedByUserid: $followedByUserid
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
        slug
        description
        followersCount
        postsCount
        isFollowing
        image
        url
      }
    }
  }
}
`
