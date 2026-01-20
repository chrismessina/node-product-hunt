/**
 * GraphQL mutations
 */

// Post mutations
export const VOTE_POST = `
mutation VotePost($input: VotePostInput!) {
  votePost(input: $input) {
    clientMutationId
    errors {
      field
      message
    }
    node {
      id
      votesCount
      isVoted
    }
  }
}
`

export const UNVOTE_POST = `
mutation UnvotePost($input: UnvotePostInput!) {
  unvotePost(input: $input) {
    clientMutationId
    errors {
      field
      message
    }
    node {
      id
      votesCount
      isVoted
    }
  }
}
`

// Topic mutations
export const FOLLOW_TOPIC = `
mutation FollowTopic($input: FollowTopicInput!) {
  followTopic(input: $input) {
    clientMutationId
    errors {
      field
      message
    }
    node {
      id
      followersCount
      isFollowing
    }
  }
}
`

export const UNFOLLOW_TOPIC = `
mutation UnfollowTopic($input: UnfollowTopicInput!) {
  unfollowTopic(input: $input) {
    clientMutationId
    errors {
      field
      message
    }
    node {
      id
      followersCount
      isFollowing
    }
  }
}
`

// Collection mutations
export const FOLLOW_COLLECTION = `
mutation FollowCollection($input: FollowCollectionInput!) {
  followCollection(input: $input) {
    clientMutationId
    errors {
      field
      message
    }
    node {
      id
      followersCount
      isFollowing
    }
  }
}
`

export const UNFOLLOW_COLLECTION = `
mutation UnfollowCollection($input: UnfollowCollectionInput!) {
  unfollowCollection(input: $input) {
    clientMutationId
    errors {
      field
      message
    }
    node {
      id
      followersCount
      isFollowing
    }
  }
}
`

// User mutations
export const USER_FOLLOW = `
mutation UserFollow($input: UserFollowInput!) {
  userFollow(input: $input) {
    clientMutationId
    errors {
      field
      message
    }
    node {
      id
      name
      username
      isFollowing
    }
  }
}
`

export const USER_FOLLOW_UNDO = `
mutation UserFollowUndo($input: UserFollowUndoInput!) {
  userFollowUndo(input: $input) {
    clientMutationId
    errors {
      field
      message
    }
    node {
      id
      name
      username
      isFollowing
    }
  }
}
`

// Comment mutations
export const VOTE_COMMENT = `
mutation VoteComment($input: VoteCommentInput!) {
  voteComment(input: $input) {
    clientMutationId
    errors {
      field
      message
    }
    node {
      id
      isVoted
      votes {
        totalCount
      }
    }
  }
}
`

export const UNVOTE_COMMENT = `
mutation UnvoteComment($input: UnvoteCommentInput!) {
  unvoteComment(input: $input) {
    clientMutationId
    errors {
      field
      message
    }
    node {
      id
      isVoted
      votes {
        totalCount
      }
    }
  }
}
`
