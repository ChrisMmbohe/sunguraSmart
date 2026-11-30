# SunguraSmart Testing Strategy

## Recommended Tools

- **Vitest** for Zod schemas, pure business logic, server-action unit tests, and Mongoose model tests.
- **MongoDB memory server or a disposable MongoDB database** for persistence/integration tests.
- **Mocked Clerk/auth boundaries** for server-action authentication tests.
- **Playwright** later for critical authenticated end-to-end workflows.

Vitest is the preferred first addition because the project is TypeScript/ESM-oriented and this provides fast unit and integration execution without a large UI-testing dependency.

## Level 1 - Essential

- Standalone type check.
- Repository lint.
- Production build.
- Zod input/payload validation.
- Feed-log stock reconciliation.
- Authentication presence checks.
- Server-action tenant scoping.
- Cross-tenant feed/cage rejection.

## Level 2 - Critical Business Logic

- Feed restock and consumption.
- Feed-log edit and delete.
- Feed inventory and low-stock calculations.
- Rabbit, cage, breeding, litter, health, and financial mutations.
- Tenant isolation across every model mutation.
- Invalid ID and missing-record behavior.

## Level 3 - Integration and End-to-End

- Clerk sign-in and sign-out.
- Onboarding completion.
- Dashboard route access.
- Create/read/update/delete feed records.
- Authenticated feed UI submission and validation feedback.
- Administration role and permission boundaries.

## Proposed Package Scripts

When test infrastructure is approved, add scripts consistent with:

```json
{
  "test": "vitest run",
  "test:watch": "vitest",
  "test:e2e": "playwright test"
}
```

Do not add these scripts or dependencies until a separate implementation slice approves testing infrastructure.
