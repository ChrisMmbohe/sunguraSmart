# SS-4.3 Playwright Production Server Readiness

**Date:** 2026-12-16

## Original failure

Playwright launched the production server, but readiness requests and the existing smoke navigations failed with HTTP timeouts, socket resets, and an `Internal Server Error`. The server process reached Next.js `Ready`; the failure was in request routing, not startup.

The original webServer command bound Next.js to `127.0.0.1:3100`. Static assets such as `/favicon.ico` returned `200`, and an unauthenticated request to `/dashboard` correctly returned a `307` to the login-required flow. Public page requests did not complete.

### Independent reproduction measurements

| Request with server bound to `127.0.0.1` | Result | Redirect/body |
|---|---|---|
| `/` | No status; timed out after 8.0s | No headers or body bytes |
| `/sign-in` | No status; timed out after 8.0s | No headers or body bytes |
| `/book-demo` | No status; timed out after 8.0s | No headers or body bytes |
| `/dashboard` | `307` in 0.012s | 17-byte redirect to `/?loginRequired=1`, as expected |
| `/favicon.ico` | `200` in 0.104s | 57,347 bytes received |

Next.js reported `Ready` and remained responsive to the favicon and protected-route requests. When Playwright navigated the public routes, its page snapshot showed `Internal Server Error`; the server log identified the failing internal `localhost:3100` proxy request with `ECONNRESET`.

## Root cause

On this Windows environment, Next.js's Proxy pass-through attempted to forward public requests to `http://localhost:3100/`, while the application server was bound only to `127.0.0.1`. The loopback names resolved to different address families: the original server listener was IPv4, while `localhost` resolved to `::1` for the internal proxy request. Next.js consequently logged `Failed to proxy http://localhost:3100/` with `ECONNRESET`/`socket hang up`.

This was reproducible without changing global networking:

- With `--hostname 127.0.0.1`, static assets responded but public routes timed out; Playwright showed the internal `localhost` proxy reset.
- With `--hostname localhost`, Next.js listened on `::1`, and the same public root request returned `200` with the full response body. The browser completed Clerk's normal development handshake and loaded the page.
- `HTTP_PROXY`, `HTTPS_PROXY`, `NO_PROXY`, their lowercase variants, and `ALL_PROXY` were unset; Windows user proxying was disabled. The network proxy was not the cause.
- Clerk middleware completed anonymous auth independently, and protected `/dashboard` requests retained their expected redirect. Public anonymous paths did not need a database connection; database access remains lazy and is used only in the authenticated data path.

## Changes made

- [`playwright.config.ts`](../../playwright.config.ts): changed `baseURL`, `webServer.command`, and `webServer.url` consistently to `localhost:3100`. This aligns the bound listener with Next.js's internal Proxy target and keeps the root page as the readiness check.
- No middleware, auth, database, test assertions, or security checks were weakened or bypassed.
- Chromium was installed locally after Playwright reported that its required browser executable was missing; no package manifest or lockfile was changed.

## Validation

| Command/check | Result |
|---|---|
| `npm run build` | Pass; production compilation, TypeScript, and static generation completed |
| Production route check on fixed host | `/`: `200` in 3.805s, 77,356 bytes; `/sign-in`: `200` in 0.114s, 11,518 bytes; `/book-demo`: `200` in 0.209s, 56,431 bytes; `/dashboard`: expected `307` in 0.023s to the login-required root flow |
| Browser navigation on fixed host | Marketing page loaded with title `SunguraSmart` after Clerk's normal handshake |
| `npm test` | Pass, 29/29 |
| `npm run test:database` | Pass, 5/5 |
| `npm run test:tenant-isolation` | Pass, 5/5 |
| `npm run test:admin-auth` | Pass, 2/2 |
| `npm run lint` | Pass, no reported errors or warnings |
| `npm run typecheck` | Pass, no reported errors |
| `npm run test:e2e` | Pass, 2/2 existing smoke tests |

The unchanged smoke tests loaded both the marketing page and sign-in page against the production server. The webServer remains enabled, `reuseExistingServer` remains false, startup timeout remains 120 seconds, and authentication behavior is unchanged.

## Remaining issues

No Playwright production-server readiness blocker remains. SS-4.3 Stage 2 workflow implementation and its broader end-to-end coverage remain outstanding and were not part of this remediation.

## Recommendation

**READY — SS-4.3 Stage 2 may proceed**

SS-4.3 is not complete. Proceed only with its planned Stage 2 work; do not treat these smoke tests as verification of the full operational workflow suite.
