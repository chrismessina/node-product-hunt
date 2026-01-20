import axios from 'axios'

/**
 * OAuth2 helper functions for custom integrations
 *
 * Use these when you need to implement OAuth flow manually,
 * such as in Raycast extensions or other frameworks that
 * manage OAuth flow themselves.
 *
 * @example Raycast Integration
 * ```typescript
 * import { OAuth } from "@raycast/api"
 * import { buildAuthorizationUrl, exchangeCodeForToken } from "@producthunt/sdk"
 *
 * const provider = {
 *   authorize: () => {
 *     return buildAuthorizationUrl({
 *       clientId: "YOUR_CLIENT_ID",
 *       redirectUri: "raycast://extensions/...",
 *       scope: "public private"
 *     })
 *   },
 *   fetchTokens: async (code: string) => {
 *     const result = await exchangeCodeForToken({
 *       clientId: "YOUR_CLIENT_ID",
 *       clientSecret: "YOUR_CLIENT_SECRET",
 *       code,
 *       redirectUri: "raycast://extensions/..."
 *     })
 *     return { accessToken: result.accessToken }
 *   }
 * }
 * ```
 */

/**
 * Build OAuth2 authorization URL
 *
 * @param params - Authorization URL parameters
 * @returns Full authorization URL
 */
export function buildAuthorizationUrl(params: {
  clientId: string
  redirectUri: string
  scope?: string
  state?: string
}): string {
  const searchParams = new URLSearchParams({
    client_id: params.clientId,
    redirect_uri: params.redirectUri,
    response_type: 'code',
    scope: params.scope || 'public private',
  })

  if (params.state) {
    searchParams.set('state', params.state)
  }

  return `https://api.producthunt.com/v2/oauth/authorize?${searchParams}`
}

/**
 * Exchange authorization code for access token
 *
 * @param params - Token exchange parameters
 * @returns Access token and expiration info
 * @throws {Error} If token exchange fails
 */
export async function exchangeCodeForToken(params: {
  clientId: string
  clientSecret: string
  code: string
  redirectUri: string
}): Promise<{
  accessToken: string
  expiresIn?: number
  expiresAt: Date
}> {
  try {
    const response = await axios.post(
      'https://api.producthunt.com/v2/oauth/token',
      {
        client_id: params.clientId,
        client_secret: params.clientSecret,
        code: params.code,
        redirect_uri: params.redirectUri,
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

    const expiresIn = expires_in || 86400 // Default 24 hours
    const expiresAt = new Date(Date.now() + expiresIn * 1000)

    return {
      accessToken: access_token,
      expiresIn,
      expiresAt,
    }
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
 * Refresh an OAuth2 access token
 *
 * Note: Product Hunt OAuth tokens typically don't expire,
 * but this is provided for completeness.
 *
 * @param params - Refresh token parameters
 * @returns New access token and expiration info
 * @throws {Error} If token refresh fails
 */
export async function refreshAccessToken(params: {
  clientId: string
  clientSecret: string
  refreshToken: string
}): Promise<{
  accessToken: string
  refreshToken?: string
  expiresIn?: number
  expiresAt: Date
}> {
  try {
    const response = await axios.post(
      'https://api.producthunt.com/v2/oauth/token',
      {
        client_id: params.clientId,
        client_secret: params.clientSecret,
        refresh_token: params.refreshToken,
        grant_type: 'refresh_token',
      },
      {
        headers: {
          'Accept': 'application/json',
          'Content-Type': 'application/json',
        },
      },
    )

    const { access_token, refresh_token, expires_in } = response.data

    if (!access_token) {
      throw new Error('No access token returned from Product Hunt')
    }

    const expiresIn = expires_in || 86400
    const expiresAt = new Date(Date.now() + expiresIn * 1000)

    return {
      accessToken: access_token,
      refreshToken: refresh_token,
      expiresIn,
      expiresAt,
    }
  } catch (error) {
    if (axios.isAxiosError(error)) {
      const message = error.response?.data?.error_description
        || error.response?.data?.error
        || error.message
      throw new Error(`Failed to refresh access token: ${message}`)
    }
    throw error
  }
}
