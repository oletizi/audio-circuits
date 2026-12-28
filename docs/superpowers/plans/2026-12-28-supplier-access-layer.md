# Supplier API Access Layer Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Every Mouser and Digi-Key request goes through one access layer whose read-through disk cache (3 days) and
per-site rate limiting come from standard engines, and nothing else can reach a supplier API.

**Architecture:** `tools/suppliers/access/` holds the only network sender. A request runs
`cache.wrap(key, () => queue.add(() => pRetry(() => send(request))))`: cache-manager over a Keyv SQLite store, then
a p-queue per site, then p-retry for the site's rate refusal. Site definitions (base URL, how credentials are
attached, rate, which refusal is retryable) live in the layer. The Mouser and Digi-Key clients keep only request
shapes and response parsers, and are given the layer instead of a fetch function.

**Tech Stack:** Bun 1.3.8, TypeScript; cache-manager 7.2.12, keyv 6.2.0, @keyv/sqlite 6.2.0, p-queue 10.0.0,
p-retry 9.0.0 (all MIT; exact versions, pinned in package.json).

**Spec:** `docs/superpowers/specs/2026-12-28-supplier-cache-design.md` (approved, docs/known-gaps.md G391; directives
G387-G390).

## Global Constraints

- No caching, expiry, persistence, merge, staleness or pacing logic is written here (G390). Expiry, storage and
  read-through are cache-manager's and Keyv's; spacing is p-queue's; retry and backoff are p-retry's. Code here only
  configures them, builds requests, attaches credentials, and parses responses.
- No caller can bypass the cache or the queue, ask whether an answer was cached, or learn its age (G388, G390).
- Expiry: `SUPPLIER_CACHE_TTL_MS = 3 * 24 * 60 * 60 * 1000`.
- Store: `~/.cache/audio-circuits/suppliers/cache.sqlite` (built from the home directory; never inside the
  repository). Keyv namespace `suppliers-v1`.
- Rate: Mouser one request per 2,000 ms (30 a minute); Digi-Key one per 500 ms (120 a minute). p-queue with
  `concurrency: 1, intervalCap: 1, interval: <ms>`, so requests are evenly spaced, never bunched at a window edge.
- Retry: Mouser's per-minute refusal (HTTP 403 or 429 naming `MaxCallPerMinute`, not `MaxCallPerDay`) and Digi-Key's
  HTTP 429 are retried twice, 60,000 ms apart (p-retry `retries: 2, minTimeout: 60_000, factor: 1`). Mouser's
  `MaxCallPerDay` and every other error are not retried.
- Nothing that fails is cached: a thrown error passes through `wrap` and stores nothing. A pass status (Digi-Key's
  404 for a product it does not list) is an answer and is cached.
- The cache key is site, method, endpoint path and body. No credential (Mouser apiKey, Digi-Key client id, client
  secret, bearer token) is ever in a key, a stored value, an error, a log line or a capture.
- Digi-Key's token exchange goes through the Digi-Key queue and never through the cache. The token is held in memory
  until 30 s before it expires, as today's code does (moved, not rewritten).
- A cache store that cannot be opened or that reports an error refuses loudly, naming the cache file, and sends
  nothing. Measured before this plan: with an unopenable path, cache-manager returned the fetched value and stored
  nothing while Keyv emitted three "error" events, so a silent bypass is the engines' default and must be refused.
- Supplier credentials are read only by tools/suppliers/credentials.ts. Never print, log or commit a key; never read
  ~/.config/digikey/ or ~/.config/mouser/ directly.
- Client code knows nothing about where a supplier answer came from (G392). A parsed offer carries no date: the
  `fetched` field and the parsers' `today`/`fetched` parameters are removed. Where a command writes a catalog entry
  (`source`, `refresh`), the `checked` and status `seen` dates it writes are the date that command wrote the entry.
- A BOM is an approved parts list and needs no lookups (G393). `make bom`, `make check`, the catalog's stored prices
  and the stale-price report are not touched by this plan.
- Repository rules: no `any`, no `as` except `as const`, no ts-ignore, relative `.ts` imports, files under 500 lines,
  no fallbacks, refusals name what is missing. No `#` in Bash heredocs or multi-line quoted arguments (write a file
  and use `git commit -F`); no `sed` writes; no AI attribution in commits; commit and push each task with explicit
  paths. Both freeze guards exit 0 before every commit:
  `bash docs/superpowers/plans/2026-12-12-h7-seed-stack-2-schematics-execution/freeze-check.sh` and
  `git diff --cached --quiet 2cb8598c2690bd60a4c49769d3d8ee1ab2921197 -- ':(glob)circuits/h7-seed-stack/*.ts' circuits/h7-seed-stack/drawing circuits/h7-seed-stack/footprints.pretty ':(glob)drafted/h7-seed-stack/h7-seed-stack-*/*.kicad_sch'`.
- Never add or delete the untracked `drafted/h7-seed-stack/h7-seed-stack-seed/fab/h7-seed-stack-seed-fab/`.
- Every test uses its own temporary cache file. No test may open the real `~/.cache` store or touch the network.

## Review Focus

1. An unopenable or failing cache file: the layer refuses at creation, naming the file, with zero sends (Task 1,
   `refuses a store it cannot open`).
2. Credentials in the store: after Mouser and Digi-Key requests, the SQLite file's bytes contain no apiKey, client
   id, client secret or token (Task 2, `stores no credential`).
3. A refusal followed by a success: a 500, a network failure, invalid JSON, or a per-minute refusal that outlasts its
   retries is not cached, so the next identical request is sent again (Task 1 `caches no failure`, Task 2
   `exhausted retries are not cached`).
4. Digi-Key's "Requested Product ... Not Found" 404 is cached: a second `lookupSku` for that SKU in a new process
   returns `undefined` with no send (Task 3, `not-found is a cached answer`).
5. Two processes using one cache file at the same moment both finish with every entry stored, no "database is
   locked" refusal (Task 1, `two writers`; @keyv/sqlite's `busyTimeout: 10_000` is configuration).

---

### Task 1: The access layer's engines

**Files:**
- Modify: `package.json`, `bun.lock` (add the five dependencies at the exact versions above)
- Create: `tools/suppliers/access/types.ts`, `tools/suppliers/access/access.ts`
- Move: `tools/suppliers/http.ts` to `tools/suppliers/access/send.ts` (requestJson, redactSecrets; `postJson` is
  deleted, its callers build an `AccessRequest`), and `FetchLike` from `tools/suppliers/types.ts` to
  `tools/suppliers/access/types.ts`
- Test: `tests/suppliers/access/engines.test.ts`, `tests/suppliers/access/second-process.ts` (a script the test spawns)

**Interfaces:**
- Produces, in `access/types.ts`:
  ```ts
  export interface AccessRequest {
    readonly site: SupplierName
    readonly method: "GET" | "POST"
    readonly endpointPath: string
    readonly body?: string
    readonly contentType?: string
    readonly passStatuses?: readonly number[]
  }
  export interface AccessResponse { readonly status: number; readonly json: unknown }
  /** How a site's request is addressed and authorised: the full URL, headers, and the secrets to redact. */
  export interface Authorised { readonly url: string; readonly headers: Record<string, string>; readonly secrets: readonly string[] }
  export interface SiteDefinition {
    readonly name: SupplierName
    readonly minIntervalMs: number
    readonly retry: { readonly retries: number; readonly minTimeoutMs: number }
    readonly isRateRefusal: (error: unknown) => boolean
    /** `sendUncached` is the site's queued sender with no cache - only a site's own auth exchange may use it. */
    readonly authorise: (request: AccessRequest, sendUncached: (request: Authorised & AccessRequest) => Promise<AccessResponse>) => Promise<Authorised>
  }
  export interface AccessConfig {
    readonly cacheFile: string
    readonly ttlMs: number
    readonly send: FetchLike
    readonly sites: Partial<Record<SupplierName, SiteDefinition>>
    readonly log: (line: string) => void
    /** Sees every response the layer returns, cached or sent (capture's recorder). Never sees an auth exchange. */
    readonly observe?: (request: AccessRequest, response: AccessResponse) => void
  }
  export interface SupplierAccess {
    request(request: AccessRequest): Promise<AccessResponse>
    close(): Promise<void>
  }
  ```
- Produces, in `access/access.ts`: `createSupplierAccess(config: AccessConfig): Promise<SupplierAccess>`,
  `SUPPLIER_CACHE_TTL_MS`, `supplierCacheFile(home: string): string`.

Behaviour `createSupplierAccess` must have, and nothing more:
- Creates the cache file's directory, opens a Keyv over `new KeyvSqlite({ uri: "sqlite://" + cacheFile, busyTimeout: 10_000 })`
  with namespace `suppliers-v1`, and a cache-manager cache over it with `ttl: config.ttlMs`.
- Subscribes to Keyv's `"error"` event. Before returning, it does one read of a probe key; if any error was reported,
  it throws `supplier cache <file> could not be opened: <reason>. Delete or repair it; requests are never sent
  uncached.` Any later store error makes that request, and every later one, throw the same way.
- `request`: a site not in `config.sites` throws naming the site and that its credentials are missing. Otherwise the
  key is `JSON.stringify([site, method, endpointPath, body ?? null])`, and the value is
  `cache.wrap(key, () => queue.add(() => pRetry(() => sendOnce(...), { retries, minTimeout, factor: 1, shouldRetry: isRateRefusal })))`.
  `sendOnce` calls `site.authorise`, then `requestJson` from `send.ts`, and logs one stderr line
  `<site> <endpointPath>: sent` (and p-retry's `onFailedAttempt` logs `<site> <endpointPath>: rate refusal, retry n of m`).
- One p-queue per site: `{ concurrency: 1, intervalCap: 1, interval: site.minIntervalMs }`.

- [ ] **Step 1: Add the dependencies** with `bun add cache-manager@7.2.12 keyv@6.2.0 @keyv/sqlite@6.2.0 p-queue@10.0.0 p-retry@9.0.0 --exact`.
- [ ] **Step 2: Write the failing tests** in `engines.test.ts`, each with a temp cache file and a counting fake `send`
  and a test site (`minIntervalMs: 10`, `retry: { retries: 2, minTimeoutMs: 10 }`, `authorise` returning a fixed URL):
  - `reads through`: two identical requests → `send` called once; both return the same `AccessResponse`.
  - `different bodies are different keys`: two bodies → two sends.
  - `persists across processes`: one request here, `close()`, then `Bun.spawnSync(["bun", "tests/suppliers/access/second-process.ts", file])`
    makes the same request with a `send` that throws if called; it exits 0 and prints the stored JSON.
  - `expires`: `ttlMs: 50`; request, wait 120 ms, request → two sends.
  - `caches no failure`: `send` fails once (HTTP 500, then a rejected fetch, then a non-JSON body, in three sub-cases)
    then succeeds; the second request is sent again and returns the success.
  - `pass status is cached`: a 404 with `passStatuses: [404]` → second request not sent, status 404 returned.
  - `spaces requests`: `minIntervalMs: 200`; three uncached requests → the sends' start times differ by at least
    190 ms each.
  - `retries a rate refusal`: `isRateRefusal` true for the first two failures → three sends, success returned; a
    non-rate error → one send, thrown.
  - `refuses a store it cannot open`: `cacheFile` under a path that is a regular file (so the directory cannot
    exist) → `createSupplierAccess` rejects with a message naming that file; `send` never called.
  - `two writers`: two spawned processes each store 50 distinct keys into one file at once; both exit 0; a third
    reads all 100 with a `send` that throws.
  - `unknown site`: a request for a site not configured rejects naming it; no send.
- [ ] **Step 3: Run** `bun test tests/suppliers/access/engines.test.ts` — expect failures (module missing).
- [ ] **Step 4: Implement** `types.ts`, `access.ts`, move `http.ts` to `send.ts` and update its importers.
- [ ] **Step 5: Run** the test file, then `bun run typecheck` — expect pass. (Other supplier tests may still fail
  until Task 3; record which in the report.)
- [ ] **Step 6: Commit** with explicit paths, freeze guards first.

### Task 2: Mouser and Digi-Key site definitions, and the real layer

**Files:**
- Create: `tools/suppliers/access/sites.ts`, `tools/suppliers/access/real.ts`
- Test: `tests/suppliers/access/sites.test.ts`

**Interfaces:**
- Consumes: Task 1's types and `createSupplierAccess`.
- Produces, in `sites.ts`:
  `mouserSite(credentials: MouserCredentials, timing?: SiteTiming): SiteDefinition` and
  `digikeySite(credentials: DigikeyCredentials, now: () => number, timing?: SiteTiming): SiteDefinition`, with
  `export interface SiteTiming { readonly minIntervalMs: number; readonly retryMinTimeoutMs: number }` (tests pass
  small values; the defaults are the Global Constraints figures). Exported constants `MOUSER_MIN_INTERVAL_MS = 2_000`,
  `DIGIKEY_MIN_INTERVAL_MS = 500`, `RATE_RETRIES = 2`, `RATE_RETRY_MS = 60_000`.
  - Mouser: base `https://api.mouser.com/api/v1/`, apiKey appended as `?apiKey=` when sending, `Content-Type:
    application/json`; `isRateRefusal` is today's `isPerMinuteRefusal` (moved from mouser.ts).
  - Digi-Key: base `https://api.digikey.com/`; today's token code (moved from digikey.ts) fetches the token through
    `sendUncached` to `v1/oauth2/token`, keeps it in memory to 30 s before expiry, and adds today's
    `X-DIGIKEY-*` and `Authorization` headers; `isRateRefusal` is HTTP 429.
- Produces, in `real.ts`:
  `realSupplierAccess(options: { home: string; readFile: (path: string) => string; log: (line: string) => void; observe?: AccessConfig["observe"] }): Promise<{ access: SupplierAccess; missing: Partial<Record<SupplierName, string>> }>` —
  reads each site's credentials through credentials.ts, records a site whose key file cannot be read in `missing`
  (message through `safeErrorMessage`), and builds the layer with the global `fetch`, `supplierCacheFile(home)` and
  `SUPPLIER_CACHE_TTL_MS`. This file is the only place in the repository that references the global `fetch`.

- [ ] **Step 1: Write the failing tests**, with fake credentials and a recording fake `send`:
  - `mouser request carries the key only in the URL`: the URL sent ends `?apiKey=<encoded key>`; the cache key and
    stored value do not contain it.
  - `digikey token is fetched once and never cached`: two product requests in one layer → one token exchange; a new
    layer on the same file → its first product request (a new key) triggers a token exchange again; the store holds
    no `oauth2/token` entry.
  - `stores no credential`: after one Mouser and two Digi-Key requests, `fs.readFileSync(cacheFile)` (and any
    `-wal` file beside it) contains none of the apiKey, client id, client secret or issued token.
  - `mouser per-minute refusal is retried`: two 403 `MaxCallPerMinute` then 200 → success; a `MaxCallPerDay` 403 → one
    send, thrown.
  - `exhausted retries are not cached`: three per-minute refusals → thrown; next identical request is sent.
  - `digikey 429 is retried`.
  - `default timing`: `mouserSite(creds).minIntervalMs === 2_000`, `digikeySite(creds, now).minIntervalMs === 500`,
    both `retry` equal `{ retries: 2, minTimeoutMs: 60_000 }`.
  - `missing credentials`: `realSupplierAccess` with a home that has no key files resolves with both sites in
    `missing` and a request for either rejects naming its key file - without reading any real home directory (use a
    temp home).
- [ ] **Step 2: Run** `bun test tests/suppliers/access/sites.test.ts` — expect failures.
- [ ] **Step 3: Implement** `sites.ts` and `real.ts`.
- [ ] **Step 4: Run** the access tests and `bun run typecheck` — expect pass.
- [ ] **Step 5: Commit**, freeze guards first.

### Task 3: The clients and their callers use the layer; hand-written pacing is deleted

**Files:**
- Modify: `tools/suppliers/mouser.ts`, `tools/suppliers/digikey.ts`, `tools/suppliers/clients.ts`,
  `tools/suppliers/capture.ts`, `tools/suppliers/types.ts`, `tools/cli/parts.ts`, `tools/cli/perfboard-select-verb.ts`
- Delete: `tools/suppliers/pacing.ts`, `tests/suppliers/pacing.test.ts`, `tests/suppliers/pacing-helpers.ts`,
  `tests/suppliers/mouser-pacing.test.ts` (their behaviour is now Task 1 and 2's tests)
- Modify tests: `tests/suppliers/mouser.test.ts`, `digikey.test.ts`, `digikey-lookup.test.ts`, `digikey-helpers.ts`,
  `capture.test.ts`, `status-parsers.test.ts`, `tests/cli/parts-test-helpers.ts`, `parts.test.ts`,
  `parts-digikey.test.ts`, `parts-errors.test.ts`
- Create: `tests/suppliers/access/test-access.ts` (`testAccess(send: FetchLike): Promise<SupplierAccess>` — real
  `mouserSite`/`digikeySite` with fake credentials, timing `{ minIntervalMs: 0, retryMinTimeoutMs: 0 }`, a fresh temp
  cache file)

**Interfaces:**
- Consumes: `SupplierAccess`, `realSupplierAccess`.
- Produces: `mouserClient(access: SupplierAccess): SupplierClient`, `digikeyClient(access: SupplierAccess): SupplierClient`;
  `SupplierOffer` without `fetched`, and its `status` without a `seen` date (the parsers in `mouser.ts`,
  `digikey-parse.ts` and `status-map.ts` take no date); `tools/suppliers/source.ts` and `refresh.ts` set `checked`
  and the status `seen` date from their own `today`, as the date they write the entry;
  `ClientDeps` becomes `{ readonly access: SupplierAccess; readonly missing: Partial<Record<SupplierName, string>> }`;
  live-check's strike reason drops its `(checked <today>)` suffix (`tools/bom/live-check.ts:79`), which presented an
  answer's date it cannot know; `liveCheck.date` stays, as the date select ran;
  `realClientDeps(): Promise<ClientDeps>`; `supplierClients(deps)` marks a supplier in `missing` as
  `missing-credentials` with that message, exactly as today. `SupplierClient` is unchanged, so refresh, select and
  live-check are not edited.
- Capture builds its layer with `realSupplierAccess({ ..., observe })` and writes each observed response as
  `{ method, url: endpointPath, status, text: JSON.stringify(json) }` (the same fields today's fixtures have; the
  text is re-serialised JSON rather than the site's bytes). Its final secret scan stays.
- Every caller `close()`s the layer when its verb finishes.

- [ ] **Step 1: Rewrite the client tests** to build clients on `testAccess(fakeSend)`; keep every existing assertion
  about parsing, exact-match filtering, paging and refusal text. Add `not-found is a cached answer`: a Digi-Key
  `lookupSku` that gets the "Requested Product ... Not Found" 404 returns `undefined`; a second client on the same
  cache file in a spawned process returns `undefined` with a `send` that throws.
- [ ] **Step 2: Run** `bun test tests/suppliers tests/cli` — expect failures.
- [ ] **Step 3: Implement**: strip fetch, credentials, URLs, headers and pacing from `mouser.ts` and `digikey.ts`
  (each builds `AccessRequest`s and parses `AccessResponse`s); update `clients.ts`, `capture.ts`, `parts.ts`,
  `perfboard-select-verb.ts`; delete the pacing files.
- [ ] **Step 4: Run** `bun test tests/suppliers tests/cli tests/bom` and `bun run typecheck` — expect pass. Run
  `git ls-files '*.ts' | xargs grep -l "pacing.ts\|createWindowPacer\|RequestPacing"` — expect no output.
- [ ] **Step 5: Commit**, freeze guards first.

### Task 4: Nothing else can call a supplier API; the rule is written down

**Files:**
- Create: `tests/suppliers/access/no-direct-calls.test.ts`
- Modify: `CLAUDE.md` (one paragraph under Practices), `.claude/agents/part-researcher.md` (any sentence about
  pacing or rate limits now points at the layer)

**Interfaces:**
- Produces, inside the test file: `directCalls(files: readonly { path: string; text: string }[]): string[]`, one line
  per violation `<path>:<line>: <what>`.

Rules `directCalls` applies, to every git-tracked `.ts` file outside `tools/suppliers/access/`:
- a bare call of the global fetch: `/(?<![\w.$])fetch\s*\(/` or `globalThis.fetch`;
- in files outside `tests/`, a supplier API host: `api.mouser.com` or `api.digikey.com`;
- an import of `access/send.ts` or `access/sites.ts` from outside `tools/suppliers/access/` and
  `tests/suppliers/access/`.

- [ ] **Step 1: Write the tests**: `the repository has no direct calls` (runs `directCalls` over
  `git ls-files '*.ts'` with their contents; expects `[]`), and `a planted direct call is caught` (three planted
  in-memory files, one per rule, at paths outside the layer; expects three lines naming them).
- [ ] **Step 2: Run** `bun test tests/suppliers/access/no-direct-calls.test.ts` — the planted test passes, and the
  repository test passes only if Task 3 left nothing behind; any line it prints is fixed in this task.
- [ ] **Step 3: Write the CLAUDE.md paragraph**: supplier APIs are reached only through
  `tools/suppliers/access/` (G388); its cache and rate limit come from cache-manager, Keyv/SQLite, p-queue and
  p-retry and are configured, never written (G390); `tests/suppliers/access/no-direct-calls.test.ts` enforces it; the
  cache is `~/.cache/audio-circuits/suppliers/cache.sqlite` and deleting it clears it.
- [ ] **Step 4: Run** `bun run typecheck` and `bun run test` — record the result; the known failures
  (bench-isolation, controls round-trip, and print-pdf if present) are not this plan's.
- [ ] **Step 5: Commit**, freeze guards first.

### Task 5: `make availability`, the occasional check of an approved BOM (G394)

**Files:**
- Create: `tools/bom/availability.ts`
- Modify: `make/board.mk`, `make/bom-set.mk` (an `availability` target and its `make help` line), the BOM CLI
  entry points that `select` uses (`tools/cli/perfboard-select-verb.ts` and the set's CLI) to dispatch it,
  `tools/bom/live-check.ts` (export the strike rules it already has, so both use one copy)
- Test: `tests/bom/availability.test.ts`

**Interfaces:**
- Consumes: `SupplierClients`, `realClientDeps`, live-check's strike rules.
- Produces: `checkAvailability(bom: BoardBom, catalog: ReadonlyMap<string, CatalogEntry>, buys: ReadonlyMap<string, number>, clients: SupplierClients): Promise<AvailabilityReport>`
  with `AvailabilityReport = { readonly unavailable: readonly { line: string; part: string; site: string; why: string }[]; readonly failures: readonly string[] }`.

Behaviour:
- For each pick in the approved `bom.json` (lines and extras; for a set, every member's picks under the set's
  combined buy quantities), look up its source's sku through the clients, and apply the same rules select's live
  check strikes by (not listed, stock unstated or below the buy quantity, status no longer qualifying).
- It writes nothing: no bom.json, BOM.md, upload file or catalog change. It prints one line per unavailable pick and
  exits 1 if there is any, 0 if none. A refused lookup (rate limit after retries, no network, missing key) stops it,
  exits 2, and says the check did not complete, never that the BOM is available.
- No other target depends on it; `make check` and `make bom` never run it.

- [ ] **Step 1: Write the failing tests** with fake clients: `all available` (exit code 0, empty report), `one short of
  stock` (named with its line, part, site and why), `not listed`, `status no longer qualifies`, `a refused lookup is
  not reported as available`, `writes nothing` (the board directory's files are byte-identical after), and
  `no target runs it` (`make/board.mk` and `make/bom-set.mk` list `availability` as nobody's prerequisite).
- [ ] **Step 2: Run** `bun test tests/bom/availability.test.ts` — expect failures.
- [ ] **Step 3: Implement**, sharing the strike rules with live-check rather than copying them.
- [ ] **Step 4: Run** `bun test tests/bom` and `bun run typecheck` — expect pass.
- [ ] **Step 5: Commit**, freeze guards first.

### Task 6: Live check (controller, networked)

- [ ] **Step 1:** Run `bun run parts lookup TL072CP` (read-only; it asks both sites) twice, in separate processes.
  Expected: the first prints `Mouser ...: sent` and `Digi-Key ...: sent` lines on stderr (plus the token exchange);
  the second prints no `sent` line and the same offers.
- [ ] **Step 2:** Run `bun run parts lookup NE5532P` once, then `TL072CP` again. Expected: `sent` lines only for
  NE5532P, so a new part is fetched and a cached one is not.
- [ ] **Step 3:** Check the store holds no credential: run Task 2's credential scan against the real cache file,
  through a script that reads the keys via credentials.ts and prints only `found` or `none` per secret, never a value.
- [ ] **Step 4:** Run `make availability` in `boards/transistor-preamp-staged` twice. Expected: the first sends only
  for parts not already cached, the second sends nothing; both report the same result, and `git status` shows no
  file changed.
- [ ] **Step 5:** Record the commands and their stderr line counts in the plan's execution record; commit.
