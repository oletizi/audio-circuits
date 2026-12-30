### Spec Compliance
- ❌ Issues found:
  1. **A later store error still lets a request go out before the refusal.** The global constraint says a store that "reports an error refuses loudly, naming the cache file, and sends nothing". `request` checks `storeErrors` before `wrap` (tools/suppliers/access/access.ts:764) and again after it (access.ts:786), but not inside the function `wrap` calls (access.ts:773-785). I checked cache-manager 7.2.12 `wrap` (node_modules/cache-manager/dist/index.mjs:361-370). It swallows a store read failure with `catch {}`. Keyv 6.2.0 `get`/`getRaw` (node_modules/keyv/dist/index.mjs:1560-1568, 1655-1663) emits `"error"` and returns `undefined`. So when a read fails after creation, cache-manager calls the factory, the request goes over HTTP, and only then does access.ts:786 throw. The request that first meets the error is sent anyway, which is the silent-bypass default the constraint was written against. The brief's wording ("makes that request ... throw") is met; the constraint's "sends nothing" is not.
  2. **The structure differs from the brief, as the implementer disclosed.** The brief specifies `cache.wrap(key, () => queue.add(() => pRetry(...)))`. The code runs `pRetry` outside the queue and queues each HTTP send on its own (access.ts:742-760, 773-785). The reason given is correct: in the briefed shape, `authorise`'s `sendUncached` would enqueue onto the same `concurrency: 1` queue whose slot it is already holding, and deadlock. That makes it a plan defect, and the fix is reasonable, but it changes behaviour. See Important 2.
- ⚠️ Cannot verify from diff:
  - Whether `AccessRequest.contentType` (tools/suppliers/access/types.ts:881) is meant to reach the wire. `sendQueued` never reads it (access.ts:742-754), so a request's Content-Type exists only if a site's `authorise` puts it in `headers`. Tasks 2 and 3 will show which is intended.
  - That both freeze guards exited 0 before the commit (Global Constraints). The diff cannot show this, and the report does not mention it.

### Strengths
- The engines are configured as briefed:
  - `KeyvSqlite({ uri: "sqlite://"+file, busyTimeout: 10_000 })` with namespace `suppliers-v1`, and `createCache({ stores: [keyv], ttl })` (access.ts:713-721).
  - One p-queue per site with `{ concurrency: 1, intervalCap: 1, interval }` (access.ts:737).
  - p-retry with `factor: 1` and `shouldRetry: isRateRefusal` (access.ts:774-778).
  - The cache key is exactly `[site, method, endpointPath, body ?? null]` (access.ts:772).
- No caching, expiry, persistence or pacing logic is hand-written (G390). Read-through, expiry and coalescing are all cache-manager's; `close` only disconnects.
- The probe-read refusal works on the real Keyv error path, not only on the mkdir path. Focused check: a scratch script (outside the repo) pointed `cacheFile` at an existing directory, so mkdir succeeds and SQLite fails to open. `createSupplierAccess` rejected with `supplier cache <file> could not be opened: unable to open database file. Delete or repair it; requests are never sent uncached.`, and the fake `send` was called 0 times.
- The tests check real behaviour:
  - Cross-process persistence and two concurrent writers use real spawned processes (engines.test.ts:294-304, 391-411).
  - "caches no failure" covers all three failure kinds (engines.test.ts:316-333).
  - Spacing is measured from send start times (engines.test.ts:346-354).
- The move from `http.ts` to `access/send.ts` is a clean rename. The `postJson` deletion is replaced inline in mouser.ts:1076-1084 with the same request shape, and every importer is updated.
- The deadlock behind the deviation was found and disclosed rather than shipped.

### Issues
#### Critical (Must Fix)
None.

#### Important (Should Fix)
1. **A mid-session store error sends one uncached request** (tools/suppliers/access/access.ts:773). See Spec item 1 for the evidence from the engines' code. Suggested fix: check at the top of the `wrap` factory, i.e. `cache.wrap(key, () => { refuseIfStoreFailed(); return pRetry(...) })`. That is one guard and adds no cache logic. A test should be added for it, for example by making the store throw on `get` after creation and asserting zero sends.
2. **A rate refusal no longer pauses the site's queue, which works against "optimize for API politeness" (G390). This comes from the plan's deadlock.** Because `pRetry` now sits outside the queue (access.ts:773-785), a request backing off for `minTimeout` (60,000 ms in production) does not hold the site's queue. Every other queued request keeps going out every 2,000 ms (Mouser) into a window that has already refused, and each one hits its own per-minute refusal and backs off on its own. A burst of N requests produces about N refused calls per minute instead of one. With Mouser's 1,000-a-day cap, those may count against `MaxCallPerDay`; that is unverified. The briefed shape, where the retry was inside the queue slot, would have held the queue, but it deadlocks. An alternative that keeps both properties: call `site.authorise` (with `sendUncached` = queued send) before `queue.add`, then run `queue.add(() => pRetry(() => requestJson(...)))` with the authorised request. That leaves the token exchange outside the occupied slot and keeps the backoff inside it. Digi-Key tokens outlive the roughly 2 minutes of retries, given the 30 s margin. This needs a ruling from the plan's owner. The disclosed deviation should not be accepted silently.
3. **`overrides: { keyv: "6.2.0" }` across a semver major (package.json:122-124, bun.lock:59-61). This is plan-mandated: the plan pins mutually incompatible versions.** cache-manager 7.2.12 and @cacheable/utils 2.5.2 both declare `keyv: ^5.6.0` (bun.lock:63, 73), and the override forces them onto Keyv 6. The suite passes, but nothing guarantees that cache-manager's use of Keyv (`getRaw`, `setMany`, expiry handling) behaves the same on 6.x, and a later `bun install` or bump could change it without notice. The implementer asked for confirmation. Since the versions are plan-mandated, the plan's owner should rule on it explicitly. One alternative is to pin a Keyv 5 / @keyv/sqlite pairing that cache-manager supports.

#### Minor (Nice to Have)
1. "refuses a store it cannot open" (engines.test.ts:373-389) only exercises the `mkdirSync` catch (access.ts:707-711), as the brief prescribed. The Keyv `"error"`-event probe path (access.ts:723-728) has no test in the suite. My focused run shows it works. Adding a case where `cacheFile` is an existing directory would protect Review Focus 1's real mechanism.
2. The `onFailedAttempt` log line (access.ts:779-783) is never asserted. "retries a rate refusal" passes `log: () => {}` (engines.test.ts:265).
3. The `<site> <path>: sent` line is logged once per attempt before the queue wait (access.ts:758), so it records an intent to send rather than a send. The auth exchange is not logged at all.
4. `close()` (access.ts:790-792) disconnects Keyv without waiting for the queues to go idle. A request still in flight at close would fail its `set`.
5. tests/suppliers/access/second-process.ts:433-434 has two `import type` lines from the same module; they can be merged.
6. In "retries a rate refusal" (engines.test.ts:356-371), `access` is closed after the second scenario's assertions. If the rejection assertion failed, it would leak an open handle. This is cosmetic.
7. @keyv/sqlite brings in `better-sqlite3` and `node-addon-api` (bun.lock:65-69, 87), a native addon. The report says Bun's own driver was used. This is harmless if so, but it is an install-time dependency nobody uses.

### Assessment
**Task quality:** Needs fixes
**Reasoning:** The engines are configured correctly and no caching logic is hand-written. But a store error that arrives after creation still lets one request go out uncached, against the "sends nothing" constraint, and that is a one-line fix. The retry/queue deviation and the cross-major Keyv override are both plan-level problems that the plan's owner needs to rule on before this task is trusted.
