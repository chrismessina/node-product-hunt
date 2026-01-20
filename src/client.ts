import axios, { type AxiosInstance } from 'axios'
import pRetry from 'p-retry'
import { RateLimiter, type RateLimitInfo } from './rate-limiter.js'
import {
  GraphQLError,
  AuthenticationError,
  RateLimitError,
  MutationError,
} from './exceptions.js'
import * as queries from './queries/index.js'
import * as models from './models/index.js'
import type { BearerAuth } from './auth/bearer.js'
import type { ClientCredentials } from './auth/client-credentials.js'
import type { OAuth2 } from './auth/oauth2.js'

/**
 * Auth provider type
 */
export type AuthProvider = BearerAuth | ClientCredentials | OAuth2

/**
 * Client configuration options
 */
export interface ClientOptions {
  /** Automatically wait when rate limit is reached (default: true) */
  autoWaitOnRateLimit?: boolean
  /** Maximum seconds to wait for rate limit reset (default: 900 / 15 minutes) */
  maxWaitSeconds?: number
  /** HTTP request timeout in milliseconds (default: 30000 / 30 seconds) */
  timeout?: number
  /** Maximum number of retry attempts for transient failures (default: 3) */
  maxRetries?: number
}

/**
 * Product Hunt API Client
 *
 * @example Basic Usage
 * ```typescript
 * import { ProductHuntClient, BearerAuth } from '@producthunt/sdk'
 *
 * const client = new ProductHuntClient(
 *   new BearerAuth(process.env.PRODUCTHUNT_TOKEN!)
 * )
 *
 * // Get today's featured products
 * const posts = await client.getPosts({
 *   featured: true,
 *   order: 'VOTES',
 *   first: 20
 * })
 *
 * console.log(posts.nodes.map(p => `${p.name}: ${p.votesCount} votes`))
 * ```
 *
 * @example Raycast Integration
 * ```typescript
 * import { getPreferenceValues } from "@raycast/api"
 * import { ProductHuntClient, BearerAuth } from '@producthunt/sdk'
 *
 * const { apiToken } = getPreferenceValues<{ apiToken?: string }>()
 *
 * const client = apiToken
 *   ? new ProductHuntClient(new BearerAuth(apiToken))
 *   : null
 * ```
 */
export class ProductHuntClient {
  private httpClient: AxiosInstance
  private rateLimiter: RateLimiter
  private maxRetries: number

  /**
   * Create a new Product Hunt API client
   *
   * @param auth - Authentication provider (BearerAuth, ClientCredentials, or OAuth2)
   * @param options - Client configuration options
   */
  constructor(
    private auth: AuthProvider,
    options: ClientOptions = {},
  ) {
    const {
      autoWaitOnRateLimit = true,
      maxWaitSeconds = 900,
      timeout = 30000,
      maxRetries = 3,
    } = options

    this.maxRetries = maxRetries
    this.rateLimiter = new RateLimiter(autoWaitOnRateLimit, maxWaitSeconds)

    this.httpClient = axios.create({
      baseURL: 'https://api.producthunt.com/v2/api',
      timeout,
      headers: {
        'Content-Type': 'application/json',
      },
    })

    // Request interceptor: add auth
    this.httpClient.interceptors.request.use(async (config) => {
      const authHeader = await this.auth.getAuthHeader()
      config.headers.Authorization = authHeader
      return config
    })

    // Response interceptor: track rate limits
    this.httpClient.interceptors.response.use(
      (response) => {
        this.rateLimiter.updateFromHeaders(
          response.headers as Record<string, string | string[] | undefined>,
        )
        return response
      },
      (error) => {
        if (error.response) {
          this.rateLimiter.updateFromHeaders(
            error.response.headers as Record<string, string | string[] | undefined>,
          )

          if (error.response.status === 401) {
            throw new AuthenticationError('Invalid or expired token')
          }

          if (error.response.status === 429) {
            throw new RateLimitError(this.rateLimiter.info)
          }
        }

        throw error
      },
    )
  }

  /**
   * Get current rate limit information
   */
  get rateLimitInfo(): RateLimitInfo {
    return this.rateLimiter.info
  }

  /**
   * Execute a GraphQL query with automatic retries and rate limiting
   *
   * @param query - GraphQL query string
   * @param variables - Query variables
   * @returns Query result data
   */
  async graphql<T = any>(
    query: string,
    variables: Record<string, any> = {},
  ): Promise<T> {
    return this.rateLimiter.execute(async () => {
      return pRetry(
        async () => {
          const response = await this.httpClient.post('/graphql', {
            query,
            variables,
          })

          const result = response.data

          if (result.errors) {
            throw new GraphQLError(result.errors)
          }

          return result.data as T
        },
        {
          retries: this.maxRetries,
          onFailedAttempt: (error) => {
            // Only log on actual retry attempts (not the first attempt)
            if (error.attemptNumber > 1) {
              console.warn(
                `API request attempt ${error.attemptNumber} failed. ${error.retriesLeft} retries left.`,
              )
            }
          },
          shouldRetry: (error: any) => {
            // Don't retry on auth errors or GraphQL errors
            if (error instanceof AuthenticationError || error instanceof GraphQLError) {
              return false
            }

            // Retry on network errors
            if (!error.response) return true

            // Retry on rate limit (after waiting) and 5xx errors
            const status = error.response?.status
            return status === 429 || status >= 500
          },
        },
      )
    })
  }

  // ===== Posts =====

  /**
   * Get a single post by ID or slug
   *
   * @param options - Query options with either id or slug
   * @returns Post or null if not found
   */
  async getPost(options: { id?: string; slug?: string }): Promise<models.Post | null> {
    if (!options.id && !options.slug) {
      throw new Error('Either id or slug must be provided')
    }

    const data = await this.graphql<{ post: any }>(queries.GET_POST, {
      id: options.id,
      slug: options.slug
    })
    return data.post ? models.PostSchema.parse(data.post) : null
  }

  /**
   * Get posts with filtering and pagination
   *
   * @param options - Query options
   * @returns Paginated posts
   */
  async getPosts(options: {
    first?: number
    after?: string
    last?: number
    before?: string
    featured?: boolean
    order?: models.PostsOrder | keyof typeof models.PostsOrder
    postedAfter?: Date
    postedBefore?: Date
    topic?: string
    twitterUrl?: string
    url?: string
  } = {}): Promise<models.PostConnection> {
    const variables: any = { ...options }

    // Convert Date objects to ISO strings
    if (options.postedAfter) {
      variables.postedAfter = options.postedAfter.toISOString()
    }
    if (options.postedBefore) {
      variables.postedBefore = options.postedBefore.toISOString()
    }

    const data = await this.graphql<{ posts: any }>(queries.GET_POSTS, variables)

    // Transform edges to nodes
    return models.PostConnectionSchema.parse(
      models.transformEdgesToNodes(data.posts),
    )
  }

  /**
   * Get comments for a post
   *
   * @param options - Query options
   * @returns Paginated comments
   */
  async getPostComments(options: {
    postId?: string
    postSlug?: string
    first?: number
    after?: string
    order?: models.CommentsOrder | keyof typeof models.CommentsOrder
  }): Promise<models.CommentConnection> {
    if (!options.postId && !options.postSlug) {
      throw new Error('Either postId or postSlug must be provided')
    }

    const data = await this.graphql<{ post: { comments: any } }>(
      queries.GET_POST_COMMENTS,
      options,
    )

    return models.CommentConnectionSchema.parse(
      models.transformEdgesToNodes(data.post.comments),
    )
  }

  /**
   * Get votes for a post
   *
   * @param options - Query options
   * @returns Paginated votes
   */
  async getPostVotes(options: {
    postId?: string
    postSlug?: string
    first?: number
    after?: string
    createdAfter?: Date
    createdBefore?: Date
  }): Promise<models.VoteConnection> {
    if (!options.postId && !options.postSlug) {
      throw new Error('Either postId or postSlug must be provided')
    }

    const variables: any = { ...options }
    if (options.createdAfter) {
      variables.createdAfter = options.createdAfter.toISOString()
    }
    if (options.createdBefore) {
      variables.createdBefore = options.createdBefore.toISOString()
    }

    const data = await this.graphql<{ post: { votes: any } }>(
      queries.GET_POST_VOTES,
      variables,
    )

    return models.VoteConnectionSchema.parse(
      models.transformEdgesToNodes(data.post.votes),
    )
  }

  // ===== Users =====

  /**
   * Get a user by ID or username
   *
   * @param options - Query options with either id or username
   * @returns User or null if not found
   */
  async getUser(options: { id?: string; username?: string }): Promise<models.User | null> {
    if (!options.id && !options.username) {
      throw new Error('Either id or username must be provided')
    }

    const data = await this.graphql<{ user: any }>(queries.GET_USER, {
      id: options.id,
      username: options.username
    })
    return data.user ? models.UserSchema.parse(data.user) : null
  }

  /**
   * Get posts made by a user
   *
   * @param options - Query options
   * @returns Paginated posts
   */
  async getUserPosts(options: {
    userId?: string
    username?: string
    first?: number
    after?: string
  }): Promise<models.PostConnection> {
    if (!options.userId && !options.username) {
      throw new Error('Either userId or username must be provided')
    }

    const data = await this.graphql<{ user: { madePosts: any } }>(
      queries.GET_USER_POSTS,
      options,
    )

    return models.PostConnectionSchema.parse(
      models.transformEdgesToNodes(data.user.madePosts),
    )
  }

  /**
   * Get posts voted by a user
   *
   * @param options - Query options
   * @returns Paginated posts
   */
  async getUserVotedPosts(options: {
    userId?: string
    username?: string
    first?: number
    after?: string
  }): Promise<models.PostConnection> {
    if (!options.userId && !options.username) {
      throw new Error('Either userId or username must be provided')
    }

    const data = await this.graphql<{ user: { votedPosts: any } }>(
      queries.GET_USER_VOTED_POSTS,
      options,
    )

    return models.PostConnectionSchema.parse(
      models.transformEdgesToNodes(data.user.votedPosts),
    )
  }

  /**
   * Get followers of a user
   *
   * @param options - Query options
   * @returns Paginated users
   */
  async getUserFollowers(options: {
    userId?: string
    username?: string
    first?: number
    after?: string
  }): Promise<models.UserConnection> {
    if (!options.userId && !options.username) {
      throw new Error('Either userId or username must be provided')
    }

    const data = await this.graphql<{ user: { followers: any } }>(
      queries.GET_USER_FOLLOWERS,
      options,
    )

    return models.UserConnectionSchema.parse(
      models.transformEdgesToNodes(data.user.followers),
    )
  }

  /**
   * Get users that a user is following
   *
   * @param options - Query options
   * @returns Paginated users
   */
  async getUserFollowing(options: {
    userId?: string
    username?: string
    first?: number
    after?: string
  }): Promise<models.UserConnection> {
    if (!options.userId && !options.username) {
      throw new Error('Either userId or username must be provided')
    }

    const data = await this.graphql<{ user: { following: any } }>(
      queries.GET_USER_FOLLOWING,
      options,
    )

    return models.UserConnectionSchema.parse(
      models.transformEdgesToNodes(data.user.following),
    )
  }

  /**
   * Get the authenticated user (viewer)
   *
   * @returns Viewer context with user info
   */
  async getViewer(): Promise<models.Viewer | null> {
    const data = await this.graphql<{ viewer: any }>(queries.GET_VIEWER)
    return data.viewer ? models.ViewerSchema.parse(data.viewer) : null
  }

  // ===== Topics =====

  /**
   * Get a topic by ID or slug
   *
   * @param options - Query options with either id or slug
   * @returns Topic or null if not found
   */
  async getTopic(options: { id?: string; slug?: string }): Promise<models.Topic | null> {
    if (!options.id && !options.slug) {
      throw new Error('Either id or slug must be provided')
    }

    const data = await this.graphql<{ topic: any }>(queries.GET_TOPIC, {
      id: options.id,
      slug: options.slug
    })
    return data.topic ? models.TopicSchema.parse(data.topic) : null
  }

  /**
   * Get topics with filtering and pagination
   *
   * @param options - Query options
   * @returns Paginated topics
   */
  async getTopics(options: {
    first?: number
    after?: string
    last?: number
    before?: string
    order?: models.TopicsOrder | keyof typeof models.TopicsOrder
    query?: string
    followedByUserId?: string
  } = {}): Promise<models.TopicConnection> {
    const variables: any = { ...options }

    // Map followedByUserId to API parameter name
    if (options.followedByUserId) {
      variables.followedByUserid = options.followedByUserId
      delete variables.followedByUserId
    }

    const data = await this.graphql<{ topics: any }>(queries.GET_TOPICS, variables)

    return models.TopicConnectionSchema.parse(
      models.transformEdgesToNodes(data.topics),
    )
  }

  // ===== Collections =====

  /**
   * Get a collection by ID or slug
   *
   * @param options - Query options with either id or slug
   * @returns Collection or null if not found
   */
  async getCollection(options: { id?: string; slug?: string }): Promise<models.Collection | null> {
    if (!options.id && !options.slug) {
      throw new Error('Either id or slug must be provided')
    }

    const data = await this.graphql<{ collection: any }>(
      queries.GET_COLLECTION,
      { id: options.id, slug: options.slug },
    )
    return data.collection ? models.CollectionSchema.parse(data.collection) : null
  }

  /**
   * Get collections with filtering and pagination
   *
   * @param options - Query options
   * @returns Paginated collections
   */
  async getCollections(options: {
    first?: number
    after?: string
    last?: number
    before?: string
    featured?: boolean
    order?: models.CollectionsOrder | keyof typeof models.CollectionsOrder
    postId?: string
    userId?: string
  } = {}): Promise<models.CollectionConnection> {
    const data = await this.graphql<{ collections: any }>(
      queries.GET_COLLECTIONS,
      options,
    )

    return models.CollectionConnectionSchema.parse(
      models.transformEdgesToNodes(data.collections),
    )
  }

  /**
   * Get posts in a collection
   *
   * @param options - Query options
   * @returns Paginated posts
   */
  async getCollectionPosts(options: {
    collectionId?: string
    collectionSlug?: string
    first?: number
    after?: string
  }): Promise<models.PostConnection> {
    if (!options.collectionId && !options.collectionSlug) {
      throw new Error('Either collectionId or collectionSlug must be provided')
    }

    const data = await this.graphql<{ collection: { posts: any } }>(
      queries.GET_COLLECTION_POSTS,
      options,
    )

    return models.PostConnectionSchema.parse(
      models.transformEdgesToNodes(data.collection.posts),
    )
  }

  // ===== Comments =====

  /**
   * Get a comment by ID
   *
   * @param id - Comment ID
   * @returns Comment or null if not found
   */
  async getComment(id: string): Promise<models.Comment | null> {
    const data = await this.graphql<{ comment: any }>(queries.GET_COMMENT, { id })
    return data.comment ? models.CommentSchema.parse(data.comment) : null
  }

  // ===== Mutations =====

  /**
   * Vote on a post
   *
   * @param postId - Post ID
   * @returns Updated post
   */
  async votePost(postId: string): Promise<models.Post> {
    const data = await this.graphql<{ votePost: any }>(queries.VOTE_POST, {
      input: { postId },
    })

    const payload = models.PostPayloadSchema.parse(data.votePost)

    if (payload.errors && payload.errors.length > 0) {
      throw new MutationError(payload.errors)
    }

    if (!payload.node) {
      throw new Error('Mutation succeeded but no node returned')
    }

    return payload.node
  }

  /**
   * Remove vote from a post
   *
   * @param postId - Post ID
   * @returns Updated post
   */
  async unvotePost(postId: string): Promise<models.Post> {
    const data = await this.graphql<{ unvotePost: any }>(queries.UNVOTE_POST, {
      input: { postId },
    })

    const payload = models.PostPayloadSchema.parse(data.unvotePost)

    if (payload.errors && payload.errors.length > 0) {
      throw new MutationError(payload.errors)
    }

    if (!payload.node) {
      throw new Error('Mutation succeeded but no node returned')
    }

    return payload.node
  }

  /**
   * Follow a topic
   *
   * @param topicId - Topic ID
   * @returns Updated topic
   */
  async followTopic(topicId: string): Promise<models.Topic> {
    const data = await this.graphql<{ followTopic: any }>(queries.FOLLOW_TOPIC, {
      input: { topicId },
    })

    const payload = models.TopicPayloadSchema.parse(data.followTopic)

    if (payload.errors && payload.errors.length > 0) {
      throw new MutationError(payload.errors)
    }

    if (!payload.node) {
      throw new Error('Mutation succeeded but no node returned')
    }

    return payload.node
  }

  /**
   * Unfollow a topic
   *
   * @param topicId - Topic ID
   * @returns Updated topic
   */
  async unfollowTopic(topicId: string): Promise<models.Topic> {
    const data = await this.graphql<{ unfollowTopic: any }>(queries.UNFOLLOW_TOPIC, {
      input: { topicId },
    })

    const payload = models.TopicPayloadSchema.parse(data.unfollowTopic)

    if (payload.errors && payload.errors.length > 0) {
      throw new MutationError(payload.errors)
    }

    if (!payload.node) {
      throw new Error('Mutation succeeded but no node returned')
    }

    return payload.node
  }

  /**
   * Follow a collection
   *
   * @param collectionId - Collection ID
   * @returns Updated collection
   */
  async followCollection(collectionId: string): Promise<models.Collection> {
    const data = await this.graphql<{ followCollection: any }>(
      queries.FOLLOW_COLLECTION,
      { input: { collectionId } },
    )

    const payload = models.CollectionPayloadSchema.parse(data.followCollection)

    if (payload.errors && payload.errors.length > 0) {
      throw new MutationError(payload.errors)
    }

    if (!payload.node) {
      throw new Error('Mutation succeeded but no node returned')
    }

    return payload.node
  }

  /**
   * Unfollow a collection
   *
   * @param collectionId - Collection ID
   * @returns Updated collection
   */
  async unfollowCollection(collectionId: string): Promise<models.Collection> {
    const data = await this.graphql<{ unfollowCollection: any }>(
      queries.UNFOLLOW_COLLECTION,
      { input: { collectionId } },
    )

    const payload = models.CollectionPayloadSchema.parse(data.unfollowCollection)

    if (payload.errors && payload.errors.length > 0) {
      throw new MutationError(payload.errors)
    }

    if (!payload.node) {
      throw new Error('Mutation succeeded but no node returned')
    }

    return payload.node
  }

  /**
   * Follow a user
   *
   * @param userId - User ID
   * @returns Updated user
   */
  async followUser(userId: string): Promise<models.User> {
    const data = await this.graphql<{ userFollow: any }>(queries.USER_FOLLOW, {
      input: { userId },
    })

    const payload = models.UserPayloadSchema.parse(data.userFollow)

    if (payload.errors && payload.errors.length > 0) {
      throw new MutationError(payload.errors)
    }

    if (!payload.node) {
      throw new Error('Mutation succeeded but no node returned')
    }

    return payload.node
  }

  /**
   * Unfollow a user
   *
   * @param userId - User ID
   * @returns Updated user
   */
  async unfollowUser(userId: string): Promise<models.User> {
    const data = await this.graphql<{ userFollowUndo: any }>(
      queries.USER_FOLLOW_UNDO,
      { input: { userId } },
    )

    const payload = models.UserPayloadSchema.parse(data.userFollowUndo)

    if (payload.errors && payload.errors.length > 0) {
      throw new MutationError(payload.errors)
    }

    if (!payload.node) {
      throw new Error('Mutation succeeded but no node returned')
    }

    return payload.node
  }

  /**
   * Vote on a comment
   *
   * @param commentId - Comment ID
   * @returns Updated comment
   */
  async voteComment(commentId: string): Promise<models.Comment> {
    const data = await this.graphql<{ voteComment: any }>(queries.VOTE_COMMENT, {
      input: { commentId },
    })

    const payload = models.CommentPayloadSchema.parse(data.voteComment)

    if (payload.errors && payload.errors.length > 0) {
      throw new MutationError(payload.errors)
    }

    if (!payload.node) {
      throw new Error('Mutation succeeded but no node returned')
    }

    return payload.node
  }

  /**
   * Remove vote from a comment
   *
   * @param commentId - Comment ID
   * @returns Updated comment
   */
  async unvoteComment(commentId: string): Promise<models.Comment> {
    const data = await this.graphql<{ unvoteComment: any }>(queries.UNVOTE_COMMENT, {
      input: { commentId },
    })

    const payload = models.CommentPayloadSchema.parse(data.unvoteComment)

    if (payload.errors && payload.errors.length > 0) {
      throw new MutationError(payload.errors)
    }

    if (!payload.node) {
      throw new Error('Mutation succeeded but no node returned')
    }

    return payload.node
  }
}
