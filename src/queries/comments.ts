/**
 * GraphQL queries for comments
 */

export const GET_COMMENT = `
query GetComment($id: ID!) {
  comment(id: $id) {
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
`
