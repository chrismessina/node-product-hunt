/**
 * GraphQL queries for users
 */

export const GET_USER = `
query GetUser($id: ID, $username: String) {
  user(id: $id, username: $username) {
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
    followedCollections {
      totalCount
    }
  }
}
`

export const GET_USER_POSTS = `
query GetUserPosts(
  $userId: ID
  $username: String
  $first: Int
  $after: String
) {
  user(id: $userId, username: $username) {
    madePosts(first: $first, after: $after) {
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
          description
          slug
          url
          votesCount
          commentsCount
          createdAt
          featuredAt
          thumbnail {
            url
          }
        }
      }
    }
  }
}
`

export const GET_USER_VOTED_POSTS = `
query GetUserVotedPosts(
  $userId: ID
  $username: String
  $first: Int
  $after: String
) {
  user(id: $userId, username: $username) {
    votedPosts(first: $first, after: $after) {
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

export const GET_USER_FOLLOWERS = `
query GetUserFollowers(
  $userId: ID
  $username: String
  $first: Int
  $after: String
) {
  user(id: $userId, username: $username) {
    followers(first: $first, after: $after) {
      totalCount
      pageInfo {
        hasNextPage
        endCursor
      }
      edges {
        node {
          id
          name
          username
          headline
          profileImage
          isFollowing
        }
      }
    }
  }
}
`

export const GET_USER_FOLLOWING = `
query GetUserFollowing(
  $userId: ID
  $username: String
  $first: Int
  $after: String
) {
  user(id: $userId, username: $username) {
    following(first: $first, after: $after) {
      totalCount
      pageInfo {
        hasNextPage
        endCursor
      }
      edges {
        node {
          id
          name
          username
          headline
          profileImage
          isFollowing
        }
      }
    }
  }
}
`

export const GET_VIEWER = `
query GetViewer {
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
`
