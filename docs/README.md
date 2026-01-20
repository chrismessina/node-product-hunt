# Product Hunt SDK v2.0 Documentation

## Overview

This directory contains technical documentation for the Product Hunt TypeScript SDK v2.0, including API behavior analysis, limitations, and discrepancies between documented and actual functionality.

## Documents

### [API-LIMITATIONS.md](./API-LIMITATIONS.md)
**Critical - Read First**

Comprehensive documentation of serious limitations in the Product Hunt API v2 discovered during SDK development. This document is intended for the Product Hunt team and developers evaluating the API.

**Key Findings**:
- User follower/following data always returns 0
- Post counts artificially capped at 20
- Schema contradicts actual API behavior
- Privacy redaction prevents most social features

### [SCHEMA-COMPARISON.md](./SCHEMA-COMPARISON.md)
**Technical Reference**

Side-by-side comparison of:
- Published GraphQL schema (from introspection)
- Actual API responses (from live testing)
- SDK Zod schemas (our implementation)

Shows exactly where the schema lies and how we worked around it.

### [REAL-API-RESPONSES.md](./REAL-API-RESPONSES.md)
**Evidence**

Annotated examples of actual API responses showing discrepancies, redactions, and unexpected behavior. All responses captured from live API calls on January 9, 2026.

## Purpose

This documentation serves three purposes:

1. **For Product Hunt Team**: Detailed bug report with evidence and reproduction steps
2. **For SDK Users**: Clear understanding of API limitations and workarounds
3. **For Future Developers**: Reference for understanding why the SDK was designed this way

## Background

The Product Hunt API v2 documentation (http://api-v2-docs.producthunt.com.s3-website-us-east-1.amazonaws.com/) appears to be outdated and doesn't reflect the current API behavior. During development of this SDK, we discovered numerous discrepancies between:

- What the documentation says
- What the GraphQL schema reports
- What the API actually returns

## Testing Methodology

All findings documented here were discovered through:

1. **GraphQL Introspection** - Full schema query revealing internal documentation
2. **Live API Testing** - Authenticated requests with real user data
3. **Comparison with UI** - Verified API responses against producthunt.com website
4. **Automated Testing** - Runtime validation with Zod schemas

## Key Discoveries

### The API is Heavily Redacted

Product Hunt's API redacts user data far more aggressively than documented:

```
Schema says: "User.createdAt: DateTime!" (required)
Reality:      Field is completely omitted for privacy
```

### Counts are Unreliable

```
Actual data:  78,680 followers, 4,385 posts
API returns:  0 followers, 20 posts
```

### Mutations Don't Exist

```
Documentation lists: votePost, followTopic, voteComment
GraphQL schema has:  userFollow, userFollowUndo only
```

## Impact on SDK

These limitations significantly impacted SDK design:

- **All User fields made optional** - Can't trust schema's NON_NULL markers
- **Social features not implemented** - Data not available
- **Mutation methods limited** - Only what actually exists
- **Extensive documentation** - Warning users about limitations

## For SDK Users

If you're using this SDK, be aware:

- ✅ **Works well for**: Reading public posts, topics, collections
- ⚠️ **Limited**: User profiles (basic data only)
- ❌ **Doesn't work**: Follower counts, following lists, accurate statistics
- ❌ **Missing**: Most mutations (voting, creating posts, etc.)

## Recommendations

Until Product Hunt addresses these issues:

1. **Use for read-only post data** - Fetching products, topics, collections
2. **Don't rely on user statistics** - They're inaccurate
3. **Consider web scraping** - For features requiring accurate data
4. **Check website for comparison** - Verify API data matches UI

## Contributing

Found additional limitations or discrepancies? Please:

1. Document the finding with evidence (API response JSON)
2. Include comparison with website behavior
3. Submit a PR or issue to this repository

## Contact

**Maintainer**: Chris Messina (@chrismessina)
**Repository**: https://github.com/chrismessina/producthunt-api
**Product Hunt Profile**: https://www.producthunt.com/@chrismessina

## Version History

- **v1.0** (January 9, 2026) - Initial documentation of API limitations
  - Discovered during TypeScript SDK v2.0 development
  - Based on live API testing with authenticated user
  - Includes GraphQL introspection and response comparisons
