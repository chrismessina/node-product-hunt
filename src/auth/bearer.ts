/**
 * Bearer token authentication
 *
 * Use this for:
 * - Developer tokens from Product Hunt dashboard
 * - OAuth access tokens you've obtained elsewhere (e.g., from Raycast OAuth)
 *
 * @example
 * ```typescript
 * import { ProductHuntClient, BearerAuth } from '@producthunt/sdk'
 *
 * // With developer token
 * const client = new ProductHuntClient(
 *   new BearerAuth(process.env.PRODUCTHUNT_TOKEN!)
 * )
 *
 * // With OAuth token (from Raycast or other source)
 * const client = new ProductHuntClient(
 *   new BearerAuth(oauthAccessToken)
 * )
 * ```
 */
export class BearerAuth {
  /**
   * Create a new BearerAuth instance
   *
   * @param token - The bearer token (developer token or OAuth access token)
   * @throws {Error} If token is empty or invalid
   */
  constructor(private token: string) {
    if (!token || typeof token !== 'string' || token.trim().length === 0) {
      throw new Error('BearerAuth: token cannot be empty')
    }
    this.token = token.trim()
  }

  /**
   * Get the Authorization header value
   *
   * @returns Bearer token authorization header
   */
  async getAuthHeader(): Promise<string> {
    return `Bearer ${this.token}`
  }

  /**
   * Get the raw token value
   *
   * @returns The bearer token
   */
  getToken(): string {
    return this.token
  }
}
