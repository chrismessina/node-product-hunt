/**
 * Base error class for all Product Hunt SDK errors
 */
export class ProductHuntError extends Error {
  constructor(
    message: string,
    public statusCode?: number,
  ) {
    super(message)
    this.name = 'ProductHuntError'
    Error.captureStackTrace(this, this.constructor)
  }
}

/**
 * Error thrown when GraphQL query returns errors
 */
export class GraphQLError extends ProductHuntError {
  constructor(
    public errors: Array<{ message: string; path?: string[] }>,
  ) {
    const message = `GraphQL Error: ${errors.map(e => e.message).join(', ')}`
    super(message)
    this.name = 'GraphQLError'
  }
}

/**
 * Error thrown when a GraphQL mutation fails with field-specific errors
 */
export class MutationError extends GraphQLError {
  constructor(
    public mutationErrors: Array<{ field: string; message: string }>,
  ) {
    const errors = mutationErrors.map(e => ({
      message: `${e.field}: ${e.message}`,
    }))
    super(errors)
    this.name = 'MutationError'
  }
}

/**
 * Rate limit information
 */
export interface RateLimitInfo {
  remaining: number
  limit: number
  reset: Date
  secondsUntilReset: number
}

/**
 * Error thrown when API rate limit is exceeded
 */
export class RateLimitError extends ProductHuntError {
  constructor(
    public rateLimitInfo: RateLimitInfo,
  ) {
    const message = `Rate limit exceeded. ${rateLimitInfo.remaining}/${rateLimitInfo.limit} requests remaining. Resets in ${rateLimitInfo.secondsUntilReset}s`
    super(message, 429)
    this.name = 'RateLimitError'
  }
}

/**
 * Error thrown when authentication fails
 */
export class AuthenticationError extends ProductHuntError {
  constructor(message = 'Authentication failed. Check your API token.') {
    super(message, 401)
    this.name = 'AuthenticationError'
  }
}

/**
 * Type guard to check if an error is a ProductHuntError
 */
export function isProductHuntError(error: unknown): error is ProductHuntError {
  return error instanceof ProductHuntError
}

/**
 * Type guard to check if an error is a GraphQLError
 */
export function isGraphQLError(error: unknown): error is GraphQLError {
  return error instanceof GraphQLError
}

/**
 * Type guard to check if an error is a MutationError
 */
export function isMutationError(error: unknown): error is MutationError {
  return error instanceof MutationError
}

/**
 * Type guard to check if an error is a RateLimitError
 */
export function isRateLimitError(error: unknown): error is RateLimitError {
  return error instanceof RateLimitError
}

/**
 * Type guard to check if an error is an AuthenticationError
 */
export function isAuthenticationError(error: unknown): error is AuthenticationError {
  return error instanceof AuthenticationError
}
