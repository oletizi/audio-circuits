# Shared Supplier Rate Limit Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Every process that reaches Mouser or Digi-Key through the access layer draws on one shared, persistent per-site budget (G395).

**Architecture:** p-queue's per-process spacing in `tools/suppliers/access/access.ts` is replaced by rate-limiter-flexible's `RateLimiterDrizzle` store over drizzle-orm's `bun-sqlite` driver, on a SQLite file beside the cache, waited on through `RateLimiterQueue`. A published daily cap (Mouser's) is a second limiter that is consumed without waiting and refuses when spent. p-retry stays for rate refusals.

**Tech Stack:** Bun 1.3.8, TypeScript, rate-limiter-flexible 11.10.0, drizzle-orm 0.45.4, bun:sqlite, p-retry 9.0.0 (kept), p-queue (removed).

**Spec:** docs/superpowers/specs/2026-12-28-shared-rate-limit-design.md (approved). Directives G388, G390, G392, G395, G396 in docs/known-gaps.md.

## Global Constraints

- Standard engines only (G390): no hand-written pacing, counting, window, expiry or retry logic. Configure rate-limiter-flexible, drizzle-orm and p-retry.
- No insurance (in-memory) limiter and no fallback: a limiter store that cannot be opened, or that errors, refuses with an error naming the file; nothing is sent.
- Rates: Mouser one request per 2,000 ms (`MOUSER_MIN_INTERVAL_MS`, unchanged), Digi-Key one per 500 ms (`DIGIKEY_MIN_INTERVAL_MS`, unchanged). Mouser daily cap 1,000 (published at https://www.mouser.com/apihome); Digi-Key has no published fixed daily figure, so its daily cap is declared absent with that reason in a comment.
- Daily cap spent: the request is refused without sending and without waiting; the error names the site and how long until the budget frees.
- Every request actually sent takes an interval slot: each p-retry attempt and the Digi-Key token exchange included.
- An interval of 0 or less is refused at layer creation (the engine reads a zero duration as never resetting).
- Real limiter file: `~/.cache/audio-circuits/suppliers/ratelimit.sqlite`, exported as `supplierLimiterFile(home: string): string` from access.ts beside `supplierCacheFile`.
- Client code (mouser.ts, digikey.ts, clients.ts and everything above) does not change (G392).
- TypeScript: no `any`, no `as` except `as const`, no ts-ignore, relative `.ts` imports, files under 500 lines, no fallbacks or mock data outside tests.
- Exact dependency versions in package.json, as the existing ones are. Remove p-queue.
- Tests use `freshTempScratch` plus `afterAll(cleanUpTempScratch)` (tests/stripboard/temp-scratch.test.ts guards this); never the real ~/.cache files.
- No `#` inside Bash heredocs or multi-line quoted args (Write a file, `git commit -F`); no sed writes; no git hooks, never --no-verify; no AI attribution in commits; commit explicit paths and push.
- Never run `git remote -v` in .tools/krt; never read, print or log the supplier credential files (only tools/suppliers/credentials.ts reads them).
- Never add or delete the untracked drafted/h7-seed-stack/h7-seed-stack-seed/fab/h7-seed-stack-seed-fab/.
- Both freeze guards exit 0 before every commit:
  `bash docs/superpowers/plans/2026-12-12-h7-seed-stack-2-schematics-execution/freeze-check.sh` and
  `git diff --cached --quiet 2cb8598c2690bd60a4c49769d3d8ee1ab2921197 -- ':(glob)circuits/h7-seed-stack/*.ts' circuits/h7-seed-stack/drawing circuits/h7-seed-stack/footprints.pretty ':(glob)drafted/h7-seed-stack/h7-seed-stack-*/*.kicad_sch'`

## Review Focus

- Three commands started at the same moment against one site: their requests, taken together, keep the site's spacing (Task 1 cross-process test).
- A spent daily budget left by one process is seen by the next process (Task 1 test).
- The limiter file is unopenable (a directory at its path): refuses at creation, sends nothing (Task 1 test).
- A rate refusal retried by p-retry: the retry attempt still waits for an interval slot (Task 1 test).
- A daily-cap refusal from Mouser itself (MaxCallPerDay) is not retried and surfaces (already pinned by sites.test.ts; Task 1 must keep it passing).

---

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

### Task 2: Governance text and live check (controller)

**Files:** Modify `CLAUDE.md` (the access-layer paragraph under Practices); create `docs/superpowers/plans/2026-12-28-shared-rate-limit-execution/live-check.md`.

- [ ] **Step 1:** Replace CLAUDE.md's "The rate limit holds within one process..." sentences with: the per-site budget is shared by every process through `~/.cache/audio-circuits/suppliers/ratelimit.sqlite` (deleting it resets the budgets), Mouser's published daily cap refuses when spent, and the engines now named include rate-limiter-flexible over drizzle-orm in place of p-queue.
- [ ] **Step 2:** Live: start two `bun run parts lookup` processes on two uncached parts at the same moment; record each process's `: sent` lines with timestamps and confirm the Mouser requests across both are at least 2,000 ms apart; confirm the cache still answers a repeat with 0 sent. Record in live-check.md.
- [ ] **Step 3:** Commit and push.
