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

