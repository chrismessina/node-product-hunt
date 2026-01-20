import PQueue from 'p-queue'
import type { RateLimitInfo } from './exceptions.js'
import { RateLimitError } from './exceptions.js'

// Re-export RateLimitInfo for convenience
export type { RateLimitInfo }

/**
 * Rate limiter that tracks API rate limits and optionally waits when limits are reached
 *
 * Product Hunt API rate limits:
 * - 6,250 complexity points per 15 minutes
 * - Rate limit info is returned in response headers:
 *   - x-ratelimit-limit: Total limit
 *   - x-ratelimit-remaining: Remaining requests
 *   - x-ratelimit-reset: Unix timestamp when limit resets
 */
export class RateLimiter {
  private remaining = Infinity
  private limit = Infinity
  private reset = new Date()
  private queue: PQueue

  /**
   * Create a new rate limiter
   *
   * @param autoWait - If true, automatically wait when rate limit is reached (default: true)
   * @param maxWaitSeconds - Maximum seconds to wait for rate limit reset (default: 900)
   */
  constructor(
    private autoWait = true,
    private maxWaitSeconds = 900,
  ) {
    // Use a queue to ensure requests are processed serially
    this.queue = new PQueue({ concurrency: 1 })
  }

  /**
   * Update rate limit info from response headers
   */
  updateFromHeaders(headers: Record<string, string | string[] | undefined>): void {
    const getHeader = (key: string): string | undefined => {
      const val = headers[key.toLowerCase()]
      return Array.isArray(val) ? val[0] : val
    }

    const limitStr = getHeader('x-ratelimit-limit')
    const remainingStr = getHeader('x-ratelimit-remaining')
    const resetStr = getHeader('x-ratelimit-reset')

    if (limitStr) this.limit = parseInt(limitStr, 10)
    if (remainingStr) this.remaining = parseInt(remainingStr, 10)
    if (resetStr) this.reset = new Date(parseInt(resetStr, 10) * 1000)
  }

  /**
   * Get current rate limit information
   */
  get info(): RateLimitInfo {
    const now = Date.now()
    const resetTime = this.reset.getTime()
    const secondsUntilReset = Math.max(0, Math.ceil((resetTime - now) / 1000))

    return {
      remaining: this.remaining,
      limit: this.limit,
      reset: this.reset,
      secondsUntilReset,
    }
  }

  /**
   * Wait if rate limit is reached (if autoWait is enabled)
   *
   * @throws {RateLimitError} If wait time exceeds maxWaitSeconds
   */
  async waitIfNeeded(): Promise<void> {
    if (!this.autoWait) return
    if (this.remaining > 0) return

    const info = this.info
    const waitTimeMs = info.secondsUntilReset * 1000

    // If we need to wait longer than max, throw error
    if (waitTimeMs > this.maxWaitSeconds * 1000) {
      throw new RateLimitError(info)
    }

    // Wait until rate limit resets
    if (waitTimeMs > 0) {
      await new Promise(resolve => setTimeout(resolve, waitTimeMs))
    }
  }

  /**
   * Execute a function with rate limit handling
   * Queues the function to ensure serial execution and handles rate limit waiting
   *
   * @param fn - Function to execute
   * @returns Result of the function
   */
  async execute<T>(fn: () => Promise<T>): Promise<T> {
    return this.queue.add(async () => {
      await this.waitIfNeeded()
      return fn()
    }) as Promise<T>
  }

  /**
   * Check if we're currently rate limited
   */
  get isRateLimited(): boolean {
    return this.remaining <= 0 && Date.now() < this.reset.getTime()
  }

  /**
   * Get percentage of rate limit remaining
   */
  get remainingPercent(): number {
    if (this.limit === 0) return 100
    return (this.remaining / this.limit) * 100
  }
}
