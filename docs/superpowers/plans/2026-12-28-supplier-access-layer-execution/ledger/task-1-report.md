Task 1 report: access layer engines

Status: DONE_WITH_CONCERNS. Commit abefd29a, pushed.

Implemented
- tools/suppliers/access/types.ts (contracts as briefed, plus FetchLike moved here), access.ts (createSupplierAccess, SUPPLIER_CACHE_TTL_MS, supplierCacheFile), send.ts (git mv of http.ts; postJson deleted).
- Keyv over KeyvSqlite({ uri: "sqlite://"+file, busyTimeout: 10_000 }), namespace suppliers-v1, createCache({stores:[keyv], ttl}). Keyv "error" subscribed; a probe get at creation refuses with the briefed message; later store errors refuse every request. mkdir failure (path under a regular file) is turned into the same refusal.
- p-queue per site {concurrency 1, intervalCap 1, interval}; p-retry {retries, minTimeout, factor 1, shouldRetry: isRateRefusal}; logs "<site> <path>: sent" and "rate refusal, retry n of m".
- Importers updated (clients, capture, digikey, mouser, tools/cli/parts.ts, 11 test files). mouser.ts uses requestJson directly in place of postJson (same behaviour).

TDD
- RED: `bun test tests/suppliers/access/engines.test.ts` -> "Cannot find module '../../../tools/suppliers/access/access.ts'", 0 pass 1 fail.
- GREEN: same command -> 13 pass, 0 fail, 33 expects.
- `bun run typecheck`: clean for tools/tests. It still prints errors only in docs/superpowers/plans/2026-12-27-part-selection-execution/ledger/task-11b-height-pass/list.ts (missing ../../tools/... modules); pre-existing, unrelated.
- `bun test tests/suppliers tests/cli`: 299 pass, 0 fail.

Concerns / deviations
1. Structure differs from the brief's literal `queue.add(() => pRetry(...))`. That would deadlock Digi-Key's token exchange: authorise runs inside a concurrency-1 queue slot and calls sendUncached, which enqueues on the same queue. Instead pRetry is outermost inside wrap; each attempt runs authorise (its sendUncached = queued requestJson) then the queued real send. Every HTTP send is queued and spaced, and a retry backoff does not hold the queue. Same observable behaviour for the briefed tests.
2. package.json gained `"overrides": {"keyv": "6.2.0"}`. cache-manager 7.2.12 depends on keyv ^5.6, so it nested its own Keyv 5; its createCache type then rejects a Keyv 6 instance (no `as` allowed). The override gives one Keyv; tests and typecheck pass. Please confirm you accept this.
3. onFailedAttempt logs only for rate refusals with retries left (p-retry calls it for every failure).
4. @keyv/sqlite pulls in better-sqlite3 as a dependency; it ran under Bun's own driver in tests.
5. `observe` is called after the store-error check and for cached responses too, as the interface says.

Files: package.json, bun.lock, tools/suppliers/{types,capture,clients,digikey,mouser}.ts, tools/suppliers/access/{types,access,send}.ts, tools/cli/parts.ts, tests/suppliers/access/{engines.test.ts,second-process.ts}, import-path edits in tests/suppliers/*.ts and tests/cli/*.ts.

Self-review: no any/as/ts-ignore; files under 150 lines; every throw names file or site and cause; tests use mkdtemp cache files, no network, no credentials read.

Fix round 1
- I1: the wrap factory calls refuseIfStoreFailed() before anything is queued or sent. Test "refuses, sending nothing, when the store fails after creation" overwrites the sqlite file (and -wal/-shm) with garbage after a warm request; asserts a refusal naming the file and zero new sends. Confirmed it fails (1 fail) with the check removed.
- I2: sendOnce now authorises first (sendUncached = queued uncached send), then queue.add(() => pRetry(requestJson ...)) so the retry holds the site's queue. Test "a rate backoff holds the site's queue": first request refused then backs off 300 ms; a second request added at 50 ms is sent only after the first's retry (order first, first, second; gap at least 290 ms).
- Commands: `bun test tests/suppliers/access/engines.test.ts` 15 pass 0 fail; `bun test tests/suppliers tests/cli` 301 pass 0 fail; typecheck clean apart from the pre-existing docs errors. Both freeze guards exit 0.
