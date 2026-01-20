import axios from 'axios'
import { createHash } from 'crypto'
import { FileTokenStore, type TokenStore } from './token-store.js'

/**
 * Client credentials OAuth flow
 *
 * Use this for server-side applications that don't need user context.
 * Provides read-only access to public endpoints.
 *
 * Note: Client-level tokens cannot access user-specific data.
 * Fields like `isVoted`, `viewer`, etc. will return default values.
 *
 * @example
 * ```typescript
 * import { ProductHuntClient, ClientCredentials } from '@producthunt/sdk'
 *
 * const client = new ProductHuntClient(
 *   new ClientCredentials(
 *     process.env.PRODUCTHUNT_CLIENT_ID!,
 *     process.env.PRODUCTHUNT_CLIENT_SECRET!
 *   )
 * )
 *
 * // Access public data
 * const posts = await client.getPosts({ featured: true })
 * ```
 */
export class ClientCredentials {
  private static tokenStore = new FileTokenStore()
  private cacheKey: string

  /**
   * Create a new ClientCredentials instance
   *
   * @param clientId - Your OAuth application client ID
   * @param clientSecret - Your OAuth application client secret
   * @param tokenStore - Optional custom token store (default: FileTokenStore)
   */
  constructor(
    private clientId: string,
    private clientSecret: string,
    tokenStore?: TokenStore,
  ) {
    if (!clientId || !clientSecret) {
      throw new Error('ClientCredentials: clientId and clientSecret are required')
    }

    if (tokenStore) {
      ClientCredentials.tokenStore = tokenStore as FileTokenStore
    }

    // Generate cache key from credentials
    this.cacheKey = createHash('sha256')
      .update(`client_credentials:${clientId}:${clientSecret}`)
      .digest('hex')
      .slice(0, 16)
  }

  /**
   * Get a valid access token (fetches new one if needed)
   *
   * @returns Access token
   */
  async getToken(): Promise<string> {
    // Check cache
    const cached = await ClientCredentials.tokenStore.get(this.cacheKey)
    if (cached && cached.expiresAt > new Date()) {
      return cached.token
    }

    // Fetch new token
    return this.fetchToken()
  }

  /**
   * Get the Authorization header value
   *
   * @returns Bearer token authorization header
   */
  async getAuthHeader(): Promise<string> {
    const token = await this.getToken()
    return `Bearer ${token}`
  }

  /**
   * Fetch a new client credentials token
   *
   * @returns Access token
   * @throws {Error} If token request fails
   */
  private async fetchToken(): Promise<string> {
    try {
      const response = await axios.post(
        'https://api.producthunt.com/v2/oauth/token',
        {
          client_id: this.clientId,
          client_secret: this.clientSecret,
          grant_type: 'client_credentials',
        },
        {
          headers: {
            'Accept': 'application/json',
            'Content-Type': 'application/json',
          },
        },
      )

      const { access_token, expires_in } = response.data

      if (!access_token) {
        throw new Error('No access token returned from Product Hunt')
      }

      // Cache token (default expiry: 24 hours if not specified)
      const expiresIn = expires_in || 86400
      const expiresAt = new Date(Date.now() + expiresIn * 1000)

      await ClientCredentials.tokenStore.set(this.cacheKey, {
        token: access_token,
        expiresAt,
      })

      return access_token
    } catch (error) {
      if (axios.isAxiosError(error)) {
        const message = error.response?.data?.error_description
          || error.response?.data?.error
          || error.message
        throw new Error(`Failed to obtain client credentials token: ${message}`)
      }
      throw error
    }
  }

  /**
   * Clear the cached token (forces a new token fetch on next request)
   */
  async clearToken(): Promise<void> {
    await ClientCredentials.tokenStore.clear(this.cacheKey)
  }
}
