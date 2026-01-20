import { z } from 'zod'

/**
 * GraphQL pagination info
 */
export const PageInfoSchema = z.object({
  hasNextPage: z.boolean(),
  hasPreviousPage: z.boolean(),
  startCursor: z.string().optional(),
  endCursor: z.string().optional(),
})

export type PageInfo = z.infer<typeof PageInfoSchema>

/**
 * Helper to create a Connection schema for paginated results
 * Follows GraphQL Relay Connection pattern
 *
 * @param nodeSchema - Zod schema for the node type
 * @returns Connection schema with nodes, pageInfo, and totalCount
 */
export function createConnectionSchema<T extends z.ZodTypeAny>(nodeSchema: T) {
  return z.object({
    nodes: z.array(nodeSchema),
    pageInfo: PageInfoSchema,
    totalCount: z.number().optional(),
  })
}

/**
 * Helper to transform GraphQL edges response to Connection format
 * Converts { edges: [{ node: T }] } to { nodes: T[] }
 */
export function transformEdgesToNodes<T>(data: {
  edges: Array<{ node: T; cursor?: string }>
  pageInfo: PageInfo
  totalCount?: number
}): {
  nodes: T[]
  pageInfo: PageInfo
  totalCount?: number
} {
  return {
    nodes: data.edges.map(edge => edge.node),
    pageInfo: data.pageInfo,
    totalCount: data.totalCount,
  }
}
