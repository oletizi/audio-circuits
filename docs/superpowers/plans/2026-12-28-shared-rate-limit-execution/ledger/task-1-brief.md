### Task 1: Shared limiter in the access layer

**Files:**
- Create: `tools/suppliers/access/limiter.ts`
- Modify: `tools/suppliers/access/access.ts`, `tools/suppliers/access/types.ts`, `tools/suppliers/access/sites.ts`, `tools/suppliers/access/real.ts`, `package.json`, `bun.lock`
- Modify tests: `tests/suppliers/access/engines.test.ts`, `tests/suppliers/access/test-access.ts`, `tests/suppliers/access/second-process.ts`, `tests/suppliers/access/sites.test.ts`, `tests/suppliers/access/redaction-and-refusal.test.ts`, `tests/suppliers/access/no-direct-calls.test.ts`
- Create test: `tests/suppliers/access/limiter.test.ts`, and a spawned helper `tests/suppliers/access/limiter-process.ts`

**Interfaces:**
- Consumes: the existing `createSupplierAccess(config: AccessConfig)`, `SiteDefinition`, `mouserSite(credentials, timing?)`, `digikeySite(credentials, now, timing?)`.
- Produces:
  - `AccessConfig.limiterFile: string` (required).
  - `SiteDefinition.dailyCap: number | null` (null only with the reason stated at the site definition). Mouser 1000, Digi-Key null.
  - `SiteTiming` gains `dailyCap?: number | null` overriding the site default, so tests can set a small cap.
  - `supplierLimiterFile(home: string): string` from access.ts.
  - `limiter.ts`: `openSiteLimiters(file: string, sites: readonly SiteDefinition[]): Promise<SiteLimiters>`, where `SiteLimiters` has `take(site: SiteDefinition): Promise<void>` (consumes the daily budget, refusing if spent, then waits for an interval slot) and `close(): void`.

- [ ] **Step 1: Install** `rate-limiter-flexible@11.10.0` and `drizzle-orm@0.45.4` with exact versions; remove `p-queue`.

- [ ] **Step 2: Write failing tests** in `tests/suppliers/access/limiter.test.ts`:
  - `shares spacing across processes`: three `limiter-process.ts` children spawned together on one limiter file, interval 150 ms, 3 slots each; the 9 printed slot times, sorted, are each at least 140 ms after the previous.
  - `refuses a spent daily cap without sending`: a layer with dailyCap 2; two distinct requests are sent; the third rejects with a message naming the site, and `send` was called twice.
  - `a spent daily budget is seen by another process`: a child spends a cap of 2 on a shared limiter file; a new layer in the test process on that file refuses its first request without sending.
  - `refuses a limiter file it cannot open`: a directory at the limiter file path; `createSupplierAccess` rejects naming the file; nothing is sent.
  - `refuses an interval of zero`: a site with `minIntervalMs: 0`; creation rejects.
  - `a retry attempt waits for a slot`: interval 200 ms, retry wait 0, a 429 then 200; the two send times are at least 190 ms apart.
  The existing `spaces requests` test in engines.test.ts stays and must pass against the new limiter.

- [ ] **Step 3: Run** `bun test tests/suppliers/access/` and confirm the new tests fail for the missing behaviour (not for a typo).

- [ ] **Step 4: Implement** limiter.ts and the wiring. bun:sqlite database with `PRAGMA journal_mode = WAL` and `PRAGMA busy_timeout = 10000`; the store's one table created with `CREATE TABLE IF NOT EXISTS` (key text primary key, points integer not null, expire integer as drizzle `timestamp_ms`), as rate-limiter-flexible's Drizzle store documents; `RateLimiterDrizzle` per site and kind with `keyPrefix` naming the site and `clearExpiredByTimeout: false`; interval limiter `points: 1, duration: minIntervalMs / 1000` waited on with `RateLimiterQueue`; daily limiter `points: dailyCap, duration: 86400` consumed directly. A rejection whose value is a `RateLimiterRes` is a spent budget; any other rejection is a store failure and refuses naming the limiter file. In access.ts, the token exchange's sender and every p-retry attempt call `take(site)` immediately before `sendRaw`; remove p-queue and the per-process caveat from the module comment, saying instead that the budget is shared through the limiter file. Test helpers put the limiter file beside their cache file, so a layer opened on the same cache file (as a second process would be) shares the budget. Fast test timing becomes 1 ms, not 0. Add `limiter` to the enforcement test's internal-module pattern.

- [ ] **Step 5: Run** `bun test tests/suppliers/` and `bun run typecheck`; all pass. Count `test-access-*` directories in the system temp directory before and after; equal.

- [ ] **Step 6: Commit and push** with explicit paths.

