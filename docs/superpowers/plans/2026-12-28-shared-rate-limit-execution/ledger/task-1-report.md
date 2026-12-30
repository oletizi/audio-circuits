Task 1 report: shared limiter in the access layer

Status: DONE_WITH_CONCERNS (concerns at the end; none blocks the task)
Commit: c31f1c81 "Supplier access layer: shared per-site rate limit (G395)", pushed to feature/digital-pedal-platform.

What changed, per file

- package.json, bun.lock: added rate-limiter-flexible 11.10.0 and drizzle-orm 0.45.4 (exact); removed p-queue.
- tools/suppliers/access/limiter.ts (new, 181 lines): openSiteLimiters(file, sites) -> SiteLimiters { take(site), close() }.
  Checks every site first (minIntervalMs must be finite and > 0; dailyCap a positive integer or null), then mkdirs the parent,
  opens bun:sqlite, busy_timeout 10000, CREATE TABLE IF NOT EXISTS rate_limiter_flexible (key TEXT PRIMARY KEY, points INTEGER
  NOT NULL, expire INTEGER) with a drizzle schema whose expire is integer timestamp_ms, then journal_mode = WAL. Per site:
  RateLimiterDrizzle keyPrefix "<site>:interval", points 1, duration minIntervalMs/1000, clearExpiredByTimeout false, wrapped in
  RateLimiterQueue; and where dailyCap is not null, RateLimiterDrizzle keyPrefix "<site>:daily", points dailyCap, duration 86400,
  consumed directly. A daily rejection that is a RateLimiterRes is a spent budget: refuses at once naming the site, the cap,
  "frees in H h M min (at ISO time)" and the file. Any other rejection (daily or interval) is a store failure: refuses naming the
  limiter file and saying the request was not sent. No insurance limiter. Open failures refuse naming the file.
- tools/suppliers/access/access.ts: p-queue removed. Exports supplierLimiterFile(home) (~/.cache/audio-circuits/suppliers/ratelimit.sqlite).
  Opens the limiters after the cache (disconnecting Keyv if the limiter refuses). The token exchange's sender is
  take(site) then sendRaw; every p-retry attempt calls take(site) immediately before sendRaw. p-retry options unchanged. The module
  comment drops the per-process caveat and says the budget is shared through the limiter file. close() closes the limiter db too.
- tools/suppliers/access/types.ts: SiteDefinition.dailyCap: number | null; AccessConfig.limiterFile: string (required); the
  sendUncached doc now says "rate-limited sender".
- tools/suppliers/access/sites.ts: SiteTiming.dailyCap?: number | null override; MOUSER_DAILY_CAP = 1000 (citing
  https://www.mouser.com/apihome); DIGIKEY_DAILY_CAP = null with the reason (no fixed published figure; quota is per key and in
  response headers). Intervals unchanged (2,000 / 500 ms).
- tools/suppliers/access/real.ts: passes limiterFile: supplierLimiterFile(home).
- tests/suppliers/access/limiter.test.ts (new): the six brief tests plus one extra (store failure after creation).
- tests/suppliers/access/limiter-process.ts (new): spawned helper, modes "slots" (takes N slots, prints times) and "spend"
  (a layer with daily cap N sends N requests).
- tests/suppliers/access/test-access.ts: limiterFileBeside(cacheFile) export; every layer's limiter file sits beside its cache
  file; FAST interval 0 -> 1 ms.
- tests/suppliers/access/engines.test.ts: testSite dailyCap null; layer limiter beside cache; "a rate backoff holds the site's
  queue" deleted (see decisions). "spaces requests" kept unchanged and passes on the new limiter.
- tests/suppliers/access/second-process.ts: dailyCap null; limiter beside cache.
- tests/suppliers/access/sites.test.ts: limiter beside cache; existing 2,000 / 500 ms assertions kept; added Mouser dailyCap 1000,
  Digi-Key null, and the SiteTiming override; "missing credentials" also asserts ratelimit.sqlite is created under home.
- tests/suppliers/access/redaction-and-refusal.test.ts: FAST interval 0 -> 1 ms; limiter beside cache.
- tests/suppliers/access/no-direct-calls.test.ts: INTERNAL_IMPORT now (send|sites|limiter); message and module comment updated;
  a planted limiter import added to the teeth test (8 -> 9 caught).

Decisions the brief did not fix

1. Sub-second duration verified, used as stated. A probe (RateLimiterDrizzle over bun:sqlite) with duration 0.001, 0.15 and 0.5 s
   gave slot gaps of [1,0,2,2], [153,151,153,151] and [504,502,502,500] ms; the store keeps msDuration = duration*1000 directly
   (RateLimiterDrizzle._upsert), so no rounding to seconds. The 0 gap at 1 ms is measurement jitter at 1 ms resolution, only in
   test timing. duration 0 confirmed as never-resetting (second consume rejected with msBeforeNext -1, which RateLimiterQueue would
   turn into an endless setTimeout(-1) loop) - hence the refusal.
2. WAL switch retried with p-retry on SQLITE_BUSY. FOUND DEFECT: with the brief's order (WAL then table), three processes opening a
   new limiter file at once failed "database is locked" at PRAGMA journal_mode = WAL despite busy_timeout - the spacing test failed
   1 run in 5, and a probe measured 38 failing children in 120. SQLite returns SQLITE_BUSY for the exclusive lock the WAL switch
   needs without waiting out the busy handler. Moving CREATE TABLE before the switch cut it to 1 in 400, not zero. So the switch is
   wrapped in p-retry (retries 10, minTimeout 10, maxTimeout 1000, factor 2, randomize) retrying only a bun:sqlite SQLiteError with
   code SQLITE_BUSY; anything else, or a file that stays busy, refuses naming the file. Afterwards 100 runs of 4 children opening one
   new file at once: 0 failures. This is a configured engine (G390), not hand-written retry. Order is busy_timeout, CREATE TABLE,
   WAL (the brief listed WAL then busy_timeout; busy first is needed for the table creation to wait).
3. Limiter refusals are not retried: take() rejections inside a p-retry attempt are rethrown as p-retry's AbortError (p-retry
   unwraps it to the original error), so a spent daily budget or a store failure is final whatever a site's isRateRefusal
   matcher says. p-retry's options themselves are unchanged.
4. Daily is consumed before the interval wait (as the brief says), so a request that then fails on a store error has still used a
   daily point; that errs toward the cap, never past it.
5. dailyCap validation (positive integer or null) added beside the interval check, refusing at creation - same reasoning as the
   interval: a cap the engine cannot honour should not run.
6. The daily-cap message does not suggest deleting the file, because doing so would only move the refusal to Mouser.
7. Deleted engines.test.ts "a rate backoff holds the site's queue": it pinned the per-process queue hold the brief says is
   replaced (with the shared limiter the second request goes during the first's backoff, so its asserted order no longer holds).
   Its replacement is limiter.test.ts "a retry attempt waits for a slot". A comment at the deletion site says so.
8. Extra test "refuses, sending nothing, when the limiter store fails after creation" (corrupting the limiter file, -wal and -shm
   after a warm request): applies the cache's no-silent-fallback standard to the limiter store, as asked.
9. The limiter is opened after the cache so the existing cache-refusal tests (whose limiter file would also be unopenable) still
   see the cache's message.

Tests and checks (exact counts)

- Red run (Step 3), with p-queue temporarily reinstalled so access.ts could load (Step 1 had already removed it; without it the
  file failed at module load, which is not the missing behaviour): limiter.test.ts 0 pass, 6 fail - cross-process children "Cannot
  find module limiter.ts", daily cap/interval-0/unopenable file "expected a rejection and the promise resolved", retry gap 1 ms
  < 190. p-queue removed again afterwards; package.json and bun.lock show it gone.
- bun test tests/suppliers/access/ : 37 pass, 0 fail (5 files). Repeated 5 times before the WAL fix: one run failed (the defect in
  decision 2); after the fix the cross-process test also passed 10 of 10 in isolation, and the 100x4 stress above.
- bun test tests/suppliers/ : 168 pass, 0 fail, 17 files.
- bun test tests/cli/parts-digikey.test.ts tests/cli/parts-errors.test.ts tests/cli/parts.test.ts tests/stripboard/temp-scratch.test.ts : 58 pass, 0 fail.
- bun run typecheck: clean (tsc --noEmit, no output).
- test-access-* directories in os.tmpdir(): 0 before, 0 after (counted with readdirSync + startsWith, not a shell glob).
- Both freeze guards exited 0 before the commit.
- Probe scratch (build/rlf-probe, the rlf-probe- temp dir, scratchpad stress dirs) removed.

Concerns

- Task 2 (CLAUDE.md access-layer paragraph) still says the rate limit holds within one process and names p-queue; it is now false
  until Task 2 lands. Not edited here because the brief's file list excludes CLAUDE.md.
- The WAL-switch retry (decision 2) is a deviation from the brief's literal setup and a measured defect the spike did not hit;
  the reviewer should rule on it.
- Known imprecision from the spec stands: the daily window starts at the first request and runs 24 h, which may not match Mouser's.
- No live request was made; the real ratelimit.sqlite under ~/.cache was not touched.
