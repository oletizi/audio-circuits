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

