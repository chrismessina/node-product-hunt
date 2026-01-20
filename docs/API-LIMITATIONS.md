# Product Hunt API v2 - Documented Limitations and Discrepancies

> **Status**: Documented January 9, 2026
> **Purpose**: To inform Product Hunt team of critical API limitations discovered during SDK development
> **Severity**: High - Makes several documented features unusable

## Executive Summary

During development of the TypeScript SDK v2.0, we discovered that the Product Hunt API v2 has significant undocumented limitations that make it unsuitable for many use cases described in the API documentation. Most critically:

1. **User follower/following data is always redacted** - Even for the authenticated user's own account
2. **Post counts are artificially capped at 20** - Regardless of actual values
3. **The GraphQL schema contradicts actual API behavior** - Fields marked as required (NON_NULL) are frequently omitted
4. **Privacy redaction is overly aggressive** - Makes social features impossible to implement

## Detailed Findings

### 1. User Follower/Following Data Always Returns Zero

**Issue**: The API returns `totalCount: 0` for followers and following, even when querying the authenticated user's own data.

**Evidence**:

**Actual Profile Data** (from https://www.producthunt.com/@chrismessina):
- Followers: **78,680**
- Following: **681**

**API Response** (from viewer query):
```json
{
  "followers": { "totalCount": 0 },
  "following": { "totalCount": 0 }
}
```

**GraphQL Schema Documentation** (from introspection query, lines 1852-1874):
```graphql
followers: {
  description: "[REDACTED] Look up other users who are following the user (Always empty for privacy reasons)."
}

following: {
  description: "[REDACTED] Look up other users who are being followed by the user (Always empty for privacy reasons)"
}

isFollowing: {
  description: "[REDACTED] Whether the viewer is following the user or not (Always false for privacy reasons)."
}
```

**Impact**:
- Impossible to build features showing follower counts
- Cannot display following counts
- Cannot check if user A follows user B
- Social graph features are completely broken

**Expected Behavior**:
At minimum, the authenticated user should be able to see their own follower/following counts.

---

### 2. Post Counts Artificially Capped at 20

**Issue**: Post-related counts (madePosts, submittedPosts, votedPosts, followedCollections) are capped at exactly 20, regardless of actual values.

**Evidence**:

**Actual Profile Data**:
- Hunted (submitted): **4,385**
- Collections: **232**

**API Response**:
```json
{
  "madePosts": { "totalCount": 20 },
  "submittedPosts": { "totalCount": 20 },
  "votedPosts": { "totalCount": 20 },
  "followedCollections": { "totalCount": 20 }
}
```

**Impact**:
- Cannot show accurate statistics
- Cannot implement pagination based on actual counts
- Misleading data for analytics
- Impossible to build accurate user profiles

**Questions**:
- Is this intentional rate limiting?
- Is there a way to get actual counts?
- Why cap at exactly 20?

---

### 3. Schema Inconsistencies: Required vs. Actual

**Issue**: The GraphQL introspection schema marks many fields as `NON_NULL` (required), but the API frequently omits these fields entirely.

**Evidence**:

**Schema Definition** (line 1828-1837):
```graphql
type User {
  createdAt: DateTime!  # NON_NULL - marked as required
}
```

**Actual API Responses**:
```json
// In nested user objects (post.makers, post.user):
{
  "id": "0",
  "name": "[REDACTED]",
  "username": "[REDACTED]",
  // createdAt field is completely missing
  "headline": null,
  "profileImage": null
}
```

**Impact**:
- TypeScript/Zod schemas fail validation
- Cannot trust the GraphQL schema
- Developers must make all fields optional despite schema
- Schema introspection is misleading

**Other Affected Fields**:
- `User.createdAt` - Marked NON_NULL, but omitted for privacy
- `User.profileImage` - Sometimes null, sometimes omitted
- `User.websiteUrl` - Sometimes null, sometimes omitted
- All nested user data in posts/comments/votes

---

### 4. Aggressive Privacy Redaction

**Issue**: User data is redacted even in contexts where it should be public (e.g., post makers, comment authors).

**Evidence**:

**API Response** for post.makers:
```json
"makers": [
  {
    "id": "0",
    "name": "[REDACTED]",
    "username": "[REDACTED]",
    "headline": null,
    "profileImage": null,
    "websiteUrl": null,
    "twitterUsername": null,
    "url": "[REDACTED]"
  }
]
```

**Schema Documentation** (line 1814-1816):
```
"description": "A user. The data is only available for the currently-accessing
user, otherwise all of it will be redacted to protect other users' privacy."
```

**Impact**:
- Cannot display post makers' names or avatars
- Cannot attribute comments to users
- Cannot build user directories or leaderboards
- Makes social features unusable

**Comparison to Website**:
The Product Hunt website displays:
- Maker names and avatars
- User profiles with stats
- Follower/following information

But the API returns `"[REDACTED]"` for the same data.

---

## Additional Issues

### 5. Mutations Limited to Only Two Types

**Schema Discovery** (lines 307-318):
```graphql
type Mutation {
  userFollow: UserFollowPayload!
  userFollowUndo: UserFollowUndoPayload!
}
```

**Issue**: Only user follow/unfollow mutations are exposed. Missing:
- Post voting (votePost, unvotePost)
- Topic following (followTopic, unfollowTopic)
- Collection following (followCollection, unfollowCollection)
- Comment voting (voteComment, unvoteComment)
- Post creation/editing
- Comment creation

**Impact**: SDK documentation lists these mutations, but they don't exist in the actual API.

---

## Testing Methodology

All findings were discovered using systematic API exploration:

1. **GraphQL Introspection Query** - Retrieved full schema with field descriptions
2. **Live API Queries** - Tested with authenticated user (Chris Messina, #18280)
3. **Comparison with UI** - Verified actual vs. API-returned data
4. **Schema Validation** - Used Zod runtime validation to catch discrepancies

**Test Files** (committed to repository):
- `api-introspection.json` - Full schema from introspection query
- `api-response-viewer.json` - Current user data
- `api-response-user.json` - User profile query
- `api-response-post.json` - Post with makers/topics
- `api-response-topic.json` - Topic data
- `api-response-collection.json` - Collection data

---

## Impact on SDK Development

These limitations required the following workarounds:

1. **Made all User fields optional** - Despite schema saying NON_NULL
2. **Removed mutation methods** - They don't exist in actual API
3. **Documentation warnings** - Added extensive notes about limitations
4. **Cannot implement social features** - Follower/following features impossible

---

## Recommendations for Product Hunt Team

### Critical Fixes Needed

1. **Return accurate counts for authenticated user's own data**
   - Followers, following, posts, collections should show real numbers
   - At minimum for `viewer` queries

2. **Fix schema inconsistencies**
   - Mark fields as nullable if they can be omitted
   - Update introspection to match actual behavior

3. **Expose mutation operations**
   - Add voting mutations (documented but missing)
   - Add follow/unfollow for topics and collections
   - Enable post/comment creation

4. **Reduce privacy redaction scope**
   - Allow basic user info for public figures (makers, top hunters)
   - Return data that's already public on the website
   - Consider privacy tiers (public users vs. private)

### Documentation Improvements

1. **Document the 20-item cap** - Explain why and how to work around it
2. **List all redacted fields** - Clear warning about privacy limitations
3. **Update mutation documentation** - Remove non-existent mutations
4. **Add "Limitations" section** - Be upfront about API capabilities

### API Version Consideration

Given the severity of these issues, consider:
- **API v3** with proper privacy controls and accurate data
- **Versioned changes** to v2 that don't break existing clients
- **Feature flags** to opt-in to accurate data for trusted applications

---

## Questions for Product Hunt Team

1. **Are these limitations intentional?**
   - Is this a privacy decision or a bug?

2. **Is there a higher-tier API access?**
   - Can verified developers get accurate data?

3. **Timeline for fixes?**
   - Are any of these issues on the roadmap?

4. **Alternative approaches?**
   - Is there a different API endpoint we should use?
   - Should we use web scraping instead (current Raycast extension approach)?

5. **What's the intended use case?**
   - Given these limitations, what CAN the API be used for?

---

## Contact Information

**SDK Developer**: Chris Messina (@chrismessina)
**Repository**: https://github.com/chrismessina/producthunt-api/tree/v2-sdk
**Date Reported**: January 9, 2026
**SDK Version**: 2.0.0 (in development)

---

## Appendix: Test Data

### Test Account Details
- **User**: Chris Messina
- **Username**: @chrismessina
- **User ID**: 18280
- **OAuth App**: "Typescript SDK 2026" (ID: 260897)
- **Test Date**: January 9, 2026

### API Endpoint
- **URL**: https://api.producthunt.com/v2/api/graphql
- **Auth**: Bearer token (developer token)
- **Version**: v2

### Reproducibility

All findings can be reproduced by:
1. Cloning the SDK repository
2. Setting up a Product Hunt OAuth app
3. Running `npx tsx examples/api-explorer.ts`
4. Comparing output JSON files with actual profile data

The API explorer tool is included in the SDK and documents every discrepancy discovered.
