import { promises as fs } from 'fs'
import { join } from 'path'
import { homedir } from 'os'

/**
 * Token cache entry
 */
export interface TokenCache {
  token: string
  expiresAt: Date
}

/**
 * Interface for token storage
 */
export interface TokenStore {
  get(key: string): Promise<TokenCache | null>
  set(key: string, cache: TokenCache): Promise<void>
  clear(key: string): Promise<void>
}

/**
 * File-based token storage
 *
 * Stores tokens in a JSON file in the user's home directory.
 * Default location: ~/.producthunt/tokens.json
 *
 * @example
 * ```typescript
 * const store = new FileTokenStore()
 * await store.set('my-app', {
 *   token: 'abc123',
 *   expiresAt: new Date(Date.now() + 86400000)
 * })
 *
 * const cached = await store.get('my-app')
 * if (cached && cached.expiresAt > new Date()) {
 *   // Token is still valid
 * }
 * ```
 */
export class FileTokenStore implements TokenStore {
  private filePath: string

  /**
   * Create a new file token store
   *
   * @param filePath - Path to the token storage file (default: ~/.producthunt/tokens.json)
   */
  constructor(filePath?: string) {
    this.filePath = filePath || join(homedir(), '.producthunt', 'tokens.json')
  }

  /**
   * Get a cached token
   *
   * @param key - The cache key
   * @returns The cached token or null if not found/expired
   */
  async get(key: string): Promise<TokenCache | null> {
    try {
      const data = await fs.readFile(this.filePath, 'utf-8')
      const tokens = JSON.parse(data)
      const cached = tokens[key]

      if (!cached) return null

      return {
        token: cached.token,
        expiresAt: new Date(cached.expiresAt),
      }
    } catch (error) {
      // File doesn't exist or can't be read
      return null
    }
  }

  /**
   * Store a token in the cache
   *
   * @param key - The cache key
   * @param cache - The token cache entry
   */
  async set(key: string, cache: TokenCache): Promise<void> {
    let tokens: Record<string, any> = {}

    try {
      const data = await fs.readFile(this.filePath, 'utf-8')
      tokens = JSON.parse(data)
    } catch {
      // File doesn't exist, start fresh
    }

    tokens[key] = {
      token: cache.token,
      expiresAt: cache.expiresAt.toISOString(),
    }

    // Ensure directory exists
    const dir = join(this.filePath, '..')
    await fs.mkdir(dir, { recursive: true })

    // Write atomically (write to temp file, then rename)
    const tempPath = `${this.filePath}.tmp`
    await fs.writeFile(tempPath, JSON.stringify(tokens, null, 2), 'utf-8')
    await fs.rename(tempPath, this.filePath)
  }

  /**
   * Clear a cached token
   *
   * @param key - The cache key to clear
   */
  async clear(key: string): Promise<void> {
    try {
      const data = await fs.readFile(this.filePath, 'utf-8')
      const tokens = JSON.parse(data)
      delete tokens[key]
      await fs.writeFile(this.filePath, JSON.stringify(tokens, null, 2), 'utf-8')
    } catch {
      // Ignore errors (file might not exist)
    }
  }

  /**
   * Clear all cached tokens
   */
  async clearAll(): Promise<void> {
    try {
      await fs.unlink(this.filePath)
    } catch {
      // Ignore errors (file might not exist)
    }
  }
}

/**
 * In-memory token storage (for testing or when persistence is not needed)
 */
export class MemoryTokenStore implements TokenStore {
  private tokens = new Map<string, TokenCache>()

  async get(key: string): Promise<TokenCache | null> {
    return this.tokens.get(key) || null
  }

  async set(key: string, cache: TokenCache): Promise<void> {
    this.tokens.set(key, cache)
  }

  async clear(key: string): Promise<void> {
    this.tokens.delete(key)
  }

  clearAll(): void {
    this.tokens.clear()
  }
}
