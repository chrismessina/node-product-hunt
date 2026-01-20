/**
 * Authentication providers for Product Hunt API
 */

export { BearerAuth } from './bearer.js'
export { ClientCredentials } from './client-credentials.js'
export { OAuth2 } from './oauth2.js'
export {
  buildAuthorizationUrl,
  exchangeCodeForToken,
  refreshAccessToken,
} from './oauth2-helpers.js'
export type { TokenCache, TokenStore } from './token-store.js'
export { FileTokenStore, MemoryTokenStore } from './token-store.js'
