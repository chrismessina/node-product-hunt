# Real API Responses - Annotated Evidence

> All responses captured January 9, 2026 from live Product Hunt API v2
>
> **User**: Chris Messina (@chrismessina, ID: 18280)
> **OAuth App**: "Typescript SDK 2026" (ID: 260897)

## Table of Contents

1. [Viewer Query - Own User Data](#viewer-query)
2. [User Query - Profile Data](#user-query)
3. [Posts Query - With Redacted Makers](#posts-query)
4. [Topic Query](#topic-query)
5. [Collection Query - With Redacted User](#collection-query)

---

## Viewer Query

### Query
```graphql
query GetViewer {
  viewer {
    user {
      id
      name
      username
      headline
      profileImage
      coverImage
      websiteUrl
      twitterUsername
      createdAt
      isFollowing
      isMaker
      isViewer
      url
      followers { totalCount }
      following { totalCount }
      madePosts { totalCount }
      submittedPosts { totalCount }
      votedPosts { totalCount }
    }
  }
}
```

### Response
```json
{
  "data": {
    "viewer": {
      "user": {
        "id": "18280",
        "name": "Chris Messina",
        "username": "chrismessina",
        "headline": "🏆 #1 Hunter!",
        "profileImage": "https://ph-avatars.imgix.net/18280/21f9d9cd-947f-4fd4-8057-f3e0803020b8.jpeg",
        "coverImage": "https://ph-files.imgix.net/46e1f82b-e078-4b8a-8af2-567280e7d3aa.jpeg",
        "websiteUrl": "https://chrismessina.me",
        "twitterUsername": "chrismessina",
        "createdAt": "2014-06-11T23:02:24Z",
        "isFollowing": false,
        "isMaker": true,
        "isViewer": true,
        "url": "https://www.producthunt.com/@chrismessina",
        "followers": {
          "totalCount": 0  // ❌ WRONG - Actual: 78,680
        },
        "following": {
          "totalCount": 0  // ❌ WRONG - Actual: 681
        },
        "madePosts": {
          "totalCount": 20  // ❌ WRONG - Actual: unknown
        },
        "submittedPosts": {
          "totalCount": 20  // ❌ WRONG - Actual: 4,385
        },
        "votedPosts": {
          "totalCount": 20  // ❌ WRONG - Capped at 20
        }
      }
    }
  }
}
```

### Issues

1. **Followers Count**: Returns `0` despite 78,680 actual followers visible on website
2. **Following Count**: Returns `0` despite 681 actual following visible on website
3. **Submitted Posts**: Returns `20` despite 4,385 actual hunts visible on website
4. **All counts capped**: madePosts, votedPosts also artificially capped at 20

### Actual Profile Data (from website)

From https://www.producthunt.com/@chrismessina:
- Followers: **78,680**
- Following: **681**
- Hunted: **4,385**
- Collections: **232**
- Stacks: **21**
- Reviews: **157**

---

## User Query

### Query
```graphql
query GetUser {
  user(username: "chrismessina") {
    id
    name
    username
    headline
    profileImage
    coverImage
    websiteUrl
    twitterUsername
    createdAt
    isFollowing
    isMaker
    isViewer
    url
    followers {
      totalCount
      edges { node { id name username } }
    }
    following { totalCount }
    madePosts { totalCount }
    submittedPosts { totalCount }
    votedPosts { totalCount }
    followedCollections { totalCount }
  }
}
```

### Response
```json
{
  "data": {
    "user": {
      "id": "18280",
      "name": "Chris Messina",
      "username": "chrismessina",
      "headline": "🏆 #1 Hunter!",
      "profileImage": "https://ph-avatars.imgix.net/18280/21f9d9cd-947f-4fd4-8057-f3e0803020b8.jpeg",
      "coverImage": "https://ph-files.imgix.net/46e1f82b-e078-4b8a-8af2-567280e7d3aa.jpeg",
      "websiteUrl": "https://chrismessina.me",
      "twitterUsername": "chrismessina",
      "createdAt": "2014-06-11T23:02:24Z",
      "isFollowing": false,
      "isMaker": true,
      "isViewer": true,
      "url": "https://www.producthunt.com/@chrismessina",
      "followers": {
        "totalCount": 0,  // ❌ WRONG
        "edges": []       // ❌ Empty despite requesting follower details
      },
      "following": {
        "totalCount": 0   // ❌ WRONG
      },
      "madePosts": {
        "totalCount": 20  // ❌ Capped
      },
      "submittedPosts": {
        "totalCount": 20  // ❌ WRONG
      },
      "votedPosts": {
        "totalCount": 20  // ❌ Capped
      },
      "followedCollections": {
        "totalCount": 20  // ❌ WRONG - Actual: 232
      }
    }
  }
}
```

### Issues

Identical to viewer query - even when querying own user directly, data is wrong.

---

## Posts Query

### Query
```graphql
query ExplorePosts {
  posts(featured: true, first: 1) {
    edges {
      node {
        id
        name
        tagline
        slug
        votesCount
        commentsCount
        createdAt
        topics {
          edges {
            node {
              id
              name
              slug
              createdAt
            }
          }
        }
        makers {
          id
          name
          username
          headline
          profileImage
          websiteUrl
          twitterUsername
          url
        }
        user {
          id
          name
          username
          headline
          profileImage
          url
        }
      }
    }
  }
}
```

### Response
```json
{
  "data": {
    "posts": {
      "edges": [
        {
          "node": {
            "id": "1053497",
            "name": "SEORCE",
            "tagline": "See where your brand is discovered and fix what blocks it",
            "slug": "seorce-2",
            "votesCount": 337,
            "commentsCount": 32,
            "createdAt": "2026-01-09T08:01:00Z",
            "topics": {
              "edges": [
                {
                  "node": {
                    "id": "164",
                    "name": "Marketing",
                    "slug": "marketing",
                    "createdAt": "2016-03-08T12:19:50Z"  // ✅ NOT redacted for topics
                  }
                }
              ]
            },
            "makers": [
              {
                "id": "0",                    // ❌ Redacted
                "name": "[REDACTED]",         // ❌ Redacted
                "username": "[REDACTED]",     // ❌ Redacted
                "headline": null,
                "profileImage": null,
                "websiteUrl": null,
                "twitterUsername": null,
                "url": "[REDACTED]"
                // ❌ NOTE: createdAt field completely missing
              }
            ],
            "user": {
              "id": "0",                      // ❌ Redacted
              "name": "[REDACTED]",           // ❌ Redacted
              "username": "[REDACTED]",       // ❌ Redacted
              "headline": null,
              "profileImage": null,
              "url": "[REDACTED]"
              // ❌ NOTE: createdAt field completely missing
            }
          }
        }
      ]
    }
  }
}
```

### Issues

1. **All maker data redacted**: Names shown as "[REDACTED]", IDs as "0"
2. **Post user redacted**: Same redaction applied to post submitter
3. **Fields completely omitted**: `createdAt` not included in JSON at all
4. **Inconsistent privacy**: Topics show full data, but users don't

### Comparison with Website

On producthunt.com, the same post shows:
- Maker names and avatars
- Maker profile links
- Post submitter name and avatar

But API returns "[REDACTED]" for all this data.

---

## Topic Query

### Query
```graphql
query ExploreTopic {
  topics(first: 1) {
    edges {
      node {
        id
        name
        slug
        description
        createdAt
        followersCount
        postsCount
        isFollowing
        image
        url
      }
    }
  }
}
```

### Response
```json
{
  "data": {
    "topics": {
      "edges": [
        {
          "node": {
            "id": "1194",
            "name": "Vibe coding",
            "slug": "vibe-coding",
            "description": "Vibe coding turns ideas into web apps fast...",
            "createdAt": "2025-07-21T19:12:25Z",  // ✅ Included
            "followersCount": 221,                 // ✅ Accurate
            "postsCount": 379,                     // ✅ Accurate
            "isFollowing": false,
            "image": null,
            "url": "https://www.producthunt.com/topics/vibe-coding"
          }
        }
      ]
    }
  }
}
```

### Issues

✅ **None** - Topic data appears complete and accurate

This is interesting because it shows the API CAN return accurate counts when it wants to.

---

## Collection Query

### Query
```graphql
query ExploreCollection {
  collections(featured: true, first: 1) {
    edges {
      node {
        id
        name
        tagline
        description
        coverImage
        createdAt
        featuredAt
        followersCount
        isFollowing
        url
        userId
        user {
          id
          name
          username
          profileImage
        }
        posts { totalCount }
        topics { totalCount }
      }
    }
  }
}
```

### Response
```json
{
  "data": {
    "collections": {
      "edges": [
        {
          "node": {
            "id": "8890",
            "name": "Free Stuff For Startups",
            "tagline": "Free stuff, tools and products...",
            "description": "Free stuff, tools and products...",
            "coverImage": null,
            "createdAt": "2015-02-15T19:46:06Z",  // ✅ Included for collection
            "featuredAt": "2016-05-23T02:30:00Z",
            "followersCount": 4829,               // ✅ Accurate
            "isFollowing": false,
            "url": "https://www.producthunt.com/@hnshah/collections/free-stuff-for-startups",
            "userId": "23",
            "user": {
              "id": "0",                          // ❌ Redacted
              "name": "[REDACTED]",               // ❌ Redacted
              "username": "[REDACTED]",           // ❌ Redacted
              "profileImage": null
              // ❌ NOTE: createdAt field completely missing
            },
            "posts": {
              "totalCount": 20                    // ✅ Accurate (collection has 20 posts)
            },
            "topics": {
              "totalCount": 3                     // ✅ Accurate
            }
          }
        }
      ]
    }
  }
}
```

### Issues

1. **Collection owner redacted**: User who created the collection is "[REDACTED]"
2. **Mixed accuracy**: Collection data accurate, but user data redacted

---

## Privacy Pattern Analysis

### What Gets Redacted

| Field | In Own User | In Nested User | Notes |
|-------|------------|----------------|-------|
| `id` | ✅ Real ID | ❌ "0" | Own ID shown, others become "0" |
| `name` | ✅ Real name | ❌ "[REDACTED]" | |
| `username` | ✅ Real username | ❌ "[REDACTED]" | |
| `createdAt` | ✅ Included | ❌ Omitted | Field missing entirely |
| `profileImage` | ✅ URL | ❌ null | |
| `headline` | ✅ Real | ❌ null | |
| `websiteUrl` | ✅ URL | ❌ null | |
| `twitterUsername` | ✅ Real | ❌ null | |
| `followers.totalCount` | ❌ 0 | ❌ 0 | **Always zero** |
| `following.totalCount` | ❌ 0 | ❌ 0 | **Always zero** |
| `madePosts.totalCount` | ❌ 20 | ❌ 20 | **Always capped** |
| `submittedPosts.totalCount` | ❌ 20 | ❌ 20 | **Always capped** |
| `votedPosts.totalCount` | ❌ 20 | ❌ 20 | **Always capped** |

### What Doesn't Get Redacted

| Entity | Field | Accuracy |
|--------|-------|----------|
| Topic | All fields | ✅ Accurate |
| Collection | Name, counts | ✅ Accurate |
| Collection | Owner user | ❌ Redacted |
| Post | Name, counts, dates | ✅ Accurate |
| Post | Makers, submitter | ❌ Redacted |

---

## Schema vs. Reality

From GraphQL introspection (api-introspection.json):

### Schema Says NON_NULL
```graphql
type User {
  createdAt: DateTime!      # Marked as required (NON_NULL)
  name: String!             # Marked as required
  username: String!         # Marked as required
}
```

### Reality
```json
// Nested user object:
{
  "id": "0",
  "name": "[REDACTED]",
  "username": "[REDACTED]"
  // createdAt: completely missing (not null, not undefined, missing)
}
```

### Schema Documentation
```
Line 1814-1816:
"description": "A user. The data is only available for the currently-accessing
user, otherwise all of it will be redacted to protect other users' privacy."
```

So the schema admits fields are redacted, but still marks them as NON_NULL (required).

---

## Conclusion

The Product Hunt API v2:

1. **Lies about follower counts** - Returns 0 even for own account
2. **Caps all post counts at 20** - Regardless of actual values
3. **Redacts public information** - Names/avatars shown on website but not in API
4. **Contradicts its own schema** - Fields marked required but omitted
5. **Inconsistent privacy** - Topics get full data, users don't

This makes the API largely unusable for:
- Social features (followers, following)
- Accurate statistics (post counts)
- User directories (all users appear as "[REDACTED]")
- Attribution (can't show maker names)

The only reliable use cases are:
- ✅ Fetching post titles and descriptions
- ✅ Getting topic information
- ✅ Reading collection metadata
- ✅ Viewing own profile (except counts)
