# WARP.md

This file provides guidance to WARP (warp.dev) AI assistant when working with code in this repository.

## Repository Overview

**Product Hunt TypeScript SDK v2** - Official TypeScript SDK for Product Hunt API v2

- **Stack**: TypeScript 5.7+, Zod validation, Axios HTTP client, Vitest testing
- **Build**: Dual ESM/CJS output via tsup with TypeScript declarations
- **Runtime**: Node.js 18+ required (see `package.json` engines field)
- **Package**: `@producthunt/sdk` - type-safe GraphQL client with authentication, rate limiting, and automatic retries

## Essential Commands

### Setup & Build
```bash
npm install              # Install dependencies
npm run build            # Build ESM + CJS + .d.ts files → dist/
npm run dev              # Watch mode: rebuild on file changes
npm run clean            # Remove dist/ directory
npm run typecheck        # Type-check without building
```

### Linting & Formatting
```bash
npm run lint             # Run ESLint and Prettier checks
npm run lint:fix         # Auto-fix ESLint and Prettier issues
npm run format           # Format code with Prettier
npm run format:check     # Check formatting without changing files
```

### Testing (Vitest)
```bash
npm test                 # Run all tests
npm run test:watch       # Watch mode for TDD
npm run test:coverage    # Generate coverage report
npx vitest run <file>    # Run specific test file
npx vitest -t "pattern"  # Run tests matching pattern
```

### Examples
```bash
npm run example          # Run examples/basic-usage.ts
                        # Requires environment variables (see examples/README.md)
```

## Important Development Notes

### Linting & Formatting
- **ESLint 9**: Configured with TypeScript ESLint (strict type checking)
- **Prettier**: Code formatting (2-space indent, single quotes, no semicolons)
- Configuration files: `eslint.config.js`, `.prettierrc`, `.prettierignore`
- Run `npm run lint:fix` before committing to auto-fix issues

### Test Configuration
- Test files: `**/*.test.ts` pattern
- Tests are **excluded** from `tsc` builds (see `tsconfig.json` exclude)
- Vitest automatically discovers and runs all test files
- Test files can be placed alongside source or in dedicated test directories

### Package Structure
- **Dual format**: ESM (`.mjs`) and CJS (`.js`) with TypeScript declarations (`.d.ts`)
- **Entry point**: `src/index.ts` exports all public APIs
- **Exports map**: Configured in `package.json` for proper module resolution
- **Distribution**: Only `dist/` folder is published to npm

## Architecture Overview

### 1. Public API Surface (`src/index.ts`)
Barrel exports providing the complete SDK interface:
- **Models**: Zod schemas + inferred TypeScript types
- **Exceptions**: Custom error classes with type guards
- **Client**: `ProductHuntClient` main class
- **Auth**: All authentication providers
- **Rate Limiter**: `RateLimiter` for advanced usage
- **Queries**: Raw GraphQL query strings for custom implementations

### 2. Client Layer (`src/client.ts`)

**HTTP & GraphQL Foundation:**
- Axios instance with request/response interceptors
- Authorization injection via active auth provider
- Rate-limit header tracking on all responses (including errors)

**Request Execution Pipeline:**
1. `RateLimiter.execute` - Serializes calls and optionally waits until rate limit reset
2. `p-retry` - Automatic retries for transient/network/5xx/429 failures
3. **No retries** for 4xx auth errors or GraphQL validation errors

**Domain-Specific Methods:**
- Organized by entity: Posts, Users, Topics, Collections, Comments, Mutations
- Each method: constructs variables → calls GraphQL query → validates with Zod → returns typed data
- Automatic date normalization (Date objects → ISO strings)

### 3. Authentication (`src/auth/`)

**Providers:**
- **`BearerAuth`**: Simple token-based auth (developer tokens, OAuth access tokens)
- **`ClientCredentials`**: Server-to-server OAuth flow with automatic token refresh and caching
- **`OAuth2`**: Full authorization code flow with local HTTP callback server and browser auto-open
- **`oauth2-helpers`**: Standalone functions (`buildAuthorizationUrl`, `exchangeCodeForToken`, `refreshAccessToken`) for custom OAuth flows (e.g., Raycast extensions)

**Token Storage:**
- **`FileTokenStore`**: Atomic writes to `~/.producthunt/tokens.json` (default for ClientCredentials & OAuth2)
- **`MemoryTokenStore`**: In-memory only (ephemeral sessions, testing)

### 4. Data Models (`src/models/`)

**Core Entities:**
- Zod schemas for runtime validation: `Post`, `User`, `Topic`, `Collection`, `Comment`, `Vote`
- TypeScript types auto-inferred from schemas via `z.infer<typeof Schema>`
- Relay-style pagination with `Connection` and `Edge` patterns

**Pagination Helpers:**
- `createConnectionSchema()` - Builds `Connection<T>` schemas with `edges[]`, `nodes[]`, and `pageInfo`
- `transformEdgesToNodes()` - Converts `edges[]` to flat `nodes[]` array for simpler consumption
- `PageInfo` schema - Cursor-based pagination metadata

### 5. GraphQL Queries & Mutations (`src/queries/`)

**Organization:**
- Plain GraphQL query/mutation strings organized by domain
- Separate files: `posts.ts`, `users.ts`, `topics.ts`, `collections.ts`, `comments.ts`, `mutations.ts`
- Client methods import these constants to execute operations

**Error Handling:**
- Mutations throw `MutationError` on field-level GraphQL errors
- **Critical caveat**: Product Hunt's API is missing most documented mutations

### 6. Error Handling & Rate Limiting

**Exception Classes (`src/exceptions.ts`):**
- `ProductHuntError` - Base class
- `GraphQLError` - GraphQL API errors
- `MutationError` - Mutation-specific errors with field details
- `AuthenticationError` - Auth failures (401, invalid tokens)
- `RateLimitError` - Rate limit exceeded (429)
- Type guard functions: `isRateLimitError()`, `isAuthenticationError()`, etc.

**Rate Limiter (`src/rate-limiter.ts`):**
- Tracks `x-ratelimit-*` headers from Product Hunt API
- Exposes current window state: `limit`, `remaining`, `secondsUntilReset`
- Optional auto-wait until rate limit resets (configurable timeout)

## Request Flow Diagram

```
User calls client.getPosts()
  ↓
1. Method prepares variables (normalize dates → ISO strings)
  ↓
2. Calls client.graphql(QUERY, variables)
  ↓
3. RateLimiter.execute() serializes request
  ↓
4. p-retry wraps Axios request (max 3 attempts)
  ↓
5. Axios request interceptor injects Authorization header
  ↓
6. → Product Hunt GraphQL API
  ↓
7. Axios response interceptor records rate-limit headers
  ↓
8. Check for GraphQL errors → throw GraphQLError if present
  ↓
9. Validate response with Zod schema → throw on invalid data
  ↓
10. Transform edges[] → nodes[] (if Connection type)
  ↓
11. Return typed, validated data to caller
```

## Critical Context for Development

### Product Hunt API Limitations
**⚠️ The Product Hunt API v2 has significant undocumented limitations:**

- **User statistics broken**: Follower/following counts always return 0
- **Counts capped**: Post counts (made/submitted/voted) capped at 20
- **User data redacted**: Nested users return `[REDACTED]` for names/usernames
- **Missing mutations**: Only `followUser`/`unfollowUser` exist (voting, topic/collection follows are missing)
- **Schema inconsistencies**: "Required" fields are frequently `null`

**Design implications:**
- All fields are optional in Zod schemas (even when GraphQL schema says required)
- Limited mutation support (don't assume documented mutations exist)
- Extensive runtime validation required due to API unreliability
- See `docs/API-LIMITATIONS.md` and README for detailed documentation

### When Adding Features
1. **Never assume schema accuracy** - Always test against live API first
2. **Validate everything** - Product Hunt returns unexpected nulls and redactions
3. **Document limitations** - If a feature doesn't work, document why
4. **Check existing patterns** - Follow established conventions in `src/client.ts`

### When Writing Tests
- Place test files as `*.test.ts` alongside source or in `tests/` directory
- Tests are excluded from `tsc` builds but Vitest discovers them automatically
- Target specific tests: `npx vitest run path/to/file.test.ts` or `npx vitest -t "pattern"`
- Mock Product Hunt API responses (don't rely on live API in tests)

## Code Style Guidelines

### General Principles
- Follow existing patterns in the codebase
- Prefer explicit types over `any`
- Use Zod for runtime validation, TypeScript for compile-time types
- Keep functions small and focused on single responsibility

### File Organization
- One entity per file in `src/models/`
- Group related queries in `src/queries/`
- Export public APIs through `src/index.ts`
- Use `.js` extensions in imports for ESM compatibility

### Error Handling
- Throw custom exceptions (never generic `Error`)
- Use type guards for error checking (`isRateLimitError()`, etc.)
- Document when functions can throw exceptions
- Provide context in error messages

### Authentication
- All auth providers implement the same `AuthProvider` interface
- Token refresh should be automatic and transparent
- Store tokens securely (file permissions, never in logs)
- Support both persistent and ephemeral token storage
