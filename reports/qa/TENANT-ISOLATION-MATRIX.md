# SunguraSmart Tenant-Isolation Security Matrix

## Scope

This matrix defines the tenant-isolation requirements for every tenant-owned data module. Tenant identity is the authenticated Clerk `userId`, and `userId` is immutable on tenant-owned Mongoose documents.

## Automated coverage

| Module | List | Detail | Create/reference | Update/delete | Primary implementation surfaces |
|---|---|---|---|---|---|
| Breeds | user-scoped | user-scoped | owned breed required | owner-scoped | `app/rabbits`, breed fetchers/actions |
| Breeding | user-scoped | user-scoped | owned buck/doe required | owner-scoped | `app/breeding`, `lib/breeding-data-fetcher.ts` |
| Cages | user-scoped | user-scoped | owned cage/rabbit required | owner-scoped | `app/cagecards` |
| Diseases | user-scoped | user-scoped | owned disease required | owner-scoped | `app/health`, `lib/health-data-fetcher.ts` |
| Expenses | user-scoped | user-scoped | owned rabbit/feed reference required | owner-scoped | `app/finances`, `lib/finances-data-fetcher.ts` |
| Feed logs | user-scoped | user-scoped | owned feed/cage/rabbit required | owner-scoped | `app/feeds`, `lib/feeds-data-fetcher.ts` |
| Feed types | user-scoped | user-scoped | tenant-owned | owner-scoped | `app/feeds`, `lib/feeds-data-fetcher.ts` |
| Health records | user-scoped | user-scoped | owned rabbit/disease required | owner-scoped | `app/health`, `lib/health-data-fetcher.ts` |
| Litters | user-scoped | user-scoped | owned breeding/rabbits required | owner-scoped | `app/litters`, `lib/litters-data-fetcher.ts` |
| Rabbits | user-scoped | user-scoped | owned breed/cage/sire/dam required | owner-scoped | `app/rabbits`, `lib/data-fetcher.ts`, dashboard/reports |
| Sales | user-scoped | user-scoped | owned rabbit items required | owner-scoped | `app/finances`, `lib/finances-data-fetcher.ts` |
| Schedules | user-scoped | user-scoped | owned rabbit/domain reference required | owner-scoped | `app/schedule`, `lib/schedule-data-fetcher.ts` |
| Weight logs | user-scoped | user-scoped | owned rabbit required | owner-scoped | `app/rabbits` |

## Security scenarios

The test suite verifies:

- Two tenant fixtures remain isolated.
- A tenant cannot discover or read a foreign tenant's detail record.
- A tenant cannot update or delete a foreign tenant's primary record.
- A tenant cannot reference a foreign rabbit or other tenant-owned resource.
- Every tenant-owned Mongoose model declares `userId` and exposes `findAllByUser`, `findOneByUser`, and `countByUser`.
- Admin routes remain a separate privileged surface protected by server-side admin authorization.

## Protected surface classification

| Surface | Required control |
|---|---|
| Pages and layouts | Authenticated session plus tenant-scoped queries |
| Data fetchers | Explicit `userId` filter on every tenant collection |
| Server actions | Authenticated `userId`; owner-scoped detail lookup; owned-reference validation |
| APIs | Authenticate and scope by `userId`; never trust a caller-supplied owner |
| Reports and exports | Aggregate only tenant-scoped records |
| Dashboard and analytics | Aggregate only tenant-scoped records |
| Admin routes | Separate admin authorization; tenant detail access is privileged and audited |

## Verification commands

```powershell
npm run test:tenant-isolation
npm run test:database
npm test
```

Database tests use `mongodb-memory-server` and must not connect to a production database.
