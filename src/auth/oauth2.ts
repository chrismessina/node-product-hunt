import axios from 'axios'
import { createServer } from 'http'
import { URL } from 'url'
import open from 'open'
import { createHash, randomBytes } from 'crypto'
import { FileTokenStore, type TokenStore } from './token-store.js'

/**
 * OAuth2 authorization code flow
 *
 * Use this for applications that need user authorization.
 * Provides full API access including user-specific data.
 *
 * Note: Product Hunt requires HTTPS redirect URIs.
 * For local development, use ngrok or similar tunneling service.
 *
 * @example
 * ```typescript
 * import { ProductHuntClient, OAuth2 } from '@producthunt/sdk'
 *
 * // Basic usage - opens browser on first API call
 * const client = new ProductHuntClient(
 *   new OAuth2(
 *     process.env.PRODUCTHUNT_CLIENT_ID!,
 *     process.env.PRODUCTHUNT_CLIENT_SECRET!
 *   )
 * )
 *
 * // Browser opens, user authorizes, token is cached
 * const viewer = await client.getViewer()
 * ```
 */
export class OAuth2 {
  private static tokenStore = new FileTokenStore()
  private cacheKey: string
  private redirectPort: number
  private redirectUri: string
  private scope: string
  private openBrowser: boolean
  private timeout: number

  /**
   * Create a new OAuth2 instance
   *
   * @param clientId - Your OAuth application client ID
   * @param clientSecret - Your OAuth application client secret
   * @param options - OAuth configuration options
   */
  constructor(
    private clientId: string,
    private clientSecret: string,
    options: {
      redirectUri?: string
      redirectPort?: number
      scope?: string
      openBrowser?: boolean
      timeout?: number
      tokenStore?: TokenStore
    } = {},
  ) {
    if (!clientId || !clientSecret) {
      throw new Error('OAuth2: clientId and clientSecret are required')
    }

    this.redirectPort = options.redirectPort || 8477
    this.redirectUri = options.redirectUri || `http://localhost:${this.redirectPort}/callback`
    this.scope = options.scope || 'public private'
    this.openBrowser = options.openBrowser ?? true
    this.timeout = options.timeout || 120000 // 2 minutes

    if (options.tokenStore) {
      OAuth2.tokenStore = options.tokenStore as FileTokenStore
    }

    // Generate cache key from credentials and scope
    this.cacheKey = createHash('sha256')
      .update(`oauth2:${clientId}:${clientSecret}:${this.scope}`)
      .digest('hex')
      .slice(0, 16)
  }

  /**
   * Get a valid access token (runs OAuth flow if needed)
   *
   * @returns Access token
   */
  async getToken(): Promise<string> {
    // Check cache
    const cached = await OAuth2.tokenStore.get(this.cacheKey)
    if (cached && cached.expiresAt > new Date()) {
      return cached.token
    }

    // Run OAuth flow
    return this.runOAuthFlow()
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
   * Run the full OAuth2 authorization code flow
   *
   * @returns Access token
   * @throws {Error} If authorization fails or times out
   */
  private async runOAuthFlow(): Promise<string> {
    const state = randomBytes(16).toString('hex')
    const authUrl = this.buildAuthorizationUrl(state)

    return new Promise((resolve, reject) => {
      let resolved = false

      const server = createServer((req, res) => {
        const url = new URL(req.url!, `http://localhost:${this.redirectPort}`)

        if (url.pathname === '/callback') {
          const code = url.searchParams.get('code')
          const returnedState = url.searchParams.get('state')
          const error = url.searchParams.get('error')
          const errorDescription = url.searchParams.get('error_description')

          if (error) {
            const message = errorDescription || error
            res.writeHead(400, { 'Content-Type': 'text/html' })
            res.end(`<h1>❌ Authorization Failed</h1><p>${message}</p><p>You can close this window.</p>`)
            server.close()
            if (!resolved) {
              resolved = true
              reject(new Error(`OAuth authorization failed: ${message}`))
            }
            return
          }

          if (returnedState !== state) {
            res.writeHead(400, { 'Content-Type': 'text/html' })
            res.end('<h1>❌ Security Error</h1><p>State mismatch - possible CSRF attack</p>')
            server.close()
            if (!resolved) {
              resolved = true
              reject(new Error('OAuth state mismatch'))
            }
            return
          }

          if (!code) {
            res.writeHead(400, { 'Content-Type': 'text/html' })
            res.end('<h1>❌ Error</h1><p>No authorization code received</p>')
            server.close()
            if (!resolved) {
              resolved = true
              reject(new Error('No authorization code received'))
            }
            return
          }

          // Success!
          res.writeHead(200, { 'Content-Type': 'text/html' })
          res.end(`
            <html>
              <head><title>Authorization Successful</title></head>
              <body style="font-family: system-ui; text-align: center; padding: 50px;">
                <h1>✓ Authorization Successful!</h1>
                <p>You can close this window and return to your application.</p>
              </body>
            </html>
          `)
          server.close()

          if (!resolved) {
            resolved = true
            // Exchange code for token
            this.exchangeCodeForToken(code)
              .then(resolve)
              .catch(reject)
          }
        } else {
          res.writeHead(404)
          res.end('Not found')
        }
      })

      server.listen(this.redirectPort, () => {
        if (this.openBrowser) {
          open(authUrl).catch(() => {
            console.log(`\nPlease visit this URL to authorize:\n${authUrl}\n`)
          })
        } else {
          console.log(`\nPlease visit this URL to authorize:\n${authUrl}\n`)
        }
      })

      // Timeout
      setTimeout(() => {
        server.close()
        if (!resolved) {
          resolved = true
          reject(new Error('OAuth flow timed out waiting for authorization'))
        }
      }, this.timeout)
    })
  }

  /**
   * Build the authorization URL
   *
   * @param state - Random state parameter for CSRF protection
   * @returns Authorization URL
   */
  private buildAuthorizationUrl(state: string): string {
    const params = new URLSearchParams({
      client_id: this.clientId,
      redirect_uri: this.redirectUri,
      response_type: 'code',
      scope: this.scope,
      state,
    })

    return `https://api.producthunt.com/v2/oauth/authorize?${params}`
  }

  /**
   * Exchange authorization code for access token
   *
   * @param code - Authorization code
   * @returns Access token
   * @throws {Error} If token exchange fails
   */
  private async exchangeCodeForToken(code: string): Promise<string> {
    try {
      const response = await axios.post(
        'https://api.producthunt.com/v2/oauth/token',
        {
          client_id: this.clientId,
          client_secret: this.clientSecret,
          code,
          redirect_uri: this.redirectUri,
          grant_type: 'authorization_code',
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

      await OAuth2.tokenStore.set(this.cacheKey, {
        token: access_token,
        expiresAt,
      })

      return access_token
    } catch (error) {
      if (axios.isAxiosError(error)) {
        const message = error.response?.data?.error_description
          || error.response?.data?.error
          || error.message
        throw new Error(`Failed to exchange authorization code: ${message}`)
      }
      throw error
    }
  }

  /**
   * Clear the cached token (forces re-authorization on next request)
   */
  async clearToken(): Promise<void> {
    await OAuth2.tokenStore.clear(this.cacheKey)
  }
}
