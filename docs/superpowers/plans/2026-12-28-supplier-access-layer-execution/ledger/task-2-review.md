Task 2 review: Mouser and Digi-Key site definitions, and the real layer (878cd337..78553d99)

### Spec Compliance ✅ (with ⚠️)

The diff matches the brief: nothing required is missing and nothing extra was added. One small deviation is listed under Minor.

- `sites.ts` exports `SiteTiming`, `mouserSite(credentials, timing?)` and `digikeySite(credentials, now, timing?)`. It also exports the four constants with the stated values (`tools/suppliers/access/sites.ts:280-288`). The defaults are the Global Constraints figures (`:290-291`).
- Mouser is built as specified:
  - base `https://api.mouser.com/api/v1/`
  - `?apiKey=` is added only at send time (`:317`)
  - `Content-Type` comes from `request.contentType`, per ruling (b) (`:318`)
  - `isRateRefusal` is a byte-identical copy of `mouser.ts:54-58` (`:300-304`), per ruling P1
- Digi-Key is built as specified:
  - base `https://api.digikey.com/`
  - the token exchange is sent through `sendUncached` to `v1/oauth2/token` with the form body (`:342-366`). `access.ts:90` routes `sendUncached` into the site queue and never through `cache.wrap`, so the exchange is queued and uncached.
  - the token is held in memory until 30 s before expiry (`:363`, `:371`)
  - the `X-DIGIKEY-*` and `Authorization` headers are added (`:389-396`)
  - `isRateRefusal` is HTTP 429 (`:306-308`)
- `real.ts` matches the brief's signature. It reads credentials through `credentials.ts` and records missing sites through `safeErrorMessage` (`real.ts:231-240`). It builds the layer with `supplierCacheFile(home)`, `SUPPLIER_CACHE_TTL_MS` and the global fetch (`:242-249`).
- All eight required tests exist with the named behaviours (`tests/suppliers/access/sites.test.ts:83-192`).
- No credential reaches a key, stored value, error, log or capture:
  - The cache key is site, method, endpointPath and body only (`access.ts:124`).
  - Log lines name only site and endpoint (`access.ts:96,106`).
  - `observe` never sees the exchange.
  - `send.ts:44-58` redacts the raw, percent-encoded and form-encoded forms of every secret, plus the full URL. So the encoded apiKey in the Mouser URL cannot reach an error (focused check of `send.ts`, prompted by the encoded-key-in-URL risk).
- ⚠️ Step 4 says "typecheck: expect pass". The report says it does not pass: 7 errors, all in `docs/superpowers/plans/2026-12-27-part-selection-execution/ledger/task-11b-height-pass/list.ts`. The diff cannot show whether these errors already existed. The report says so honestly, but the step's literal criterion is not met.
- ⚠️ The diff cannot show that the freeze guards ran or that the commit was pushed. Both are taken from the report.

### Strengths

- Credential discipline is thorough:
  - Each authorise returns a `secrets` list. Digi-Key's includes the issued token once it exists (`sites.ts:337-340`).
  - Each test's fake Mouser key contains a space and an `&`, so the encoded form differs from the raw one. Both forms are asserted absent (`sites.test.ts:38,92-93`).
  - The "stores no credential" test also reads the `-wal` and `-shm` files (`:128`).
- The retry tests pin exact send counts: 3 sends for per-minute, 1 for per-day, 3 then a 4th send after exhaustion. So "not retried" and "not cached" are measured, not inferred (`:135-171`).
- The missing-credentials path refuses loudly with the key-file name, whether or not the caller read `missing` (`real.ts:251-258`). The test uses a temp home and confirms the store was created under it (`sites.test.ts:182-192`).
- No hand-written cache, expiry or pacing logic. The site files only configure timing and retry figures (G390). The only state held in memory is the token, which the Global Constraints sanction.
- Focused probe (my own, in the scratchpad, not committed): with the same flow as the tests, the main SQLite file does contain the Mouser endpoint, the Digi-Key endpoint and the stored body, and no `-wal` file is left after `close()`. So the negative byte assertions in the tests could have failed. They are not vacuous in practice.

### Issues

**Critical:** none.

**Important:** none.

**Minor:**

1. `tools/suppliers/access/sites.ts:368-378`: the in-flight exchange dedupe (`pending`) is new logic. It is not part of the copied original; `digikey.ts:86-108` has no `pending`. So this departs from "moved, not rewritten" and from ruling P1's "COPIED".
   - Why it is defensible: `authorise` runs outside the queue (`access.ts:90`), so without the dedupe, concurrent first requests would each exchange a token.
   - What is wrong: the change is not recorded as a deviation and no test covers it.
   - Fix: record the deviation in the module comment (`:273-274` currently says "copied"). Add a test with two concurrent first requests that expects one exchange.
2. `tools/suppliers/access/sites.ts:318,395`: `request.contentType ?? "application/json"` is a default on an optional field. Under the repository's no-fallbacks rule, the implicit JSON should be stated as a property of each site.
   - Ruling (b) says "set Content-Type from request.contentType", and today's clients always send JSON, so the behaviour is right.
   - Fix: a named site constant (for example `MOUSER_BODY_TYPE`) with a comment, or require `contentType` whenever `body` is present.
3. `tools/suppliers/access/real.ts:2-3`: the module comment says this is "the only file in the repository that references the global `fetch`". At this commit that is false: the report says `clients.ts` and `cli/parts.ts` still reference it until Task 3. A prose claim that is false on landing is the kind of stale statement the project forbids.
   - Fix: word it as the target state ("will be the only...; Task 3 removes the others"), or make sure Task 3 makes it true and checks it.
4. `tests/suppliers/access/sites.test.ts:91-93,114,129-132`: the byte-absence assertions have no positive control in the test itself. My probe shows they are not vacuous today, but nothing in the test would notice if the store moved its bytes elsewhere (for example a WAL file that is not checkpointed).
   - Fix: assert that the same bytes contain a known stored value (the endpoint path or `OK_BODY`'s marker) before asserting a secret's absence.
5. Token expiry is not tested. Every Digi-Key test passes `() => Date.now()` with `expires_in: 600`, so the 30 s refresh margin (`sites.ts:363,371`) is never exercised, even though `now` is injectable for exactly this.
   - Fix: a test with a controllable clock. Advance it past `expiresAt` and expect a second exchange; stay just short and expect none.
6. `tests/suppliers/access/sites.test.ts:68`: `mouserGet` builds a POST request. Rename it `mouserPost` (or `mouserRequest`).
7. Exchange not retried on 429, as the report notes: a Digi-Key 429 on the token exchange is thrown, not retried. The brief does not ask for a retry, and the thrown error is not cached, so this is acceptable. Recording it in the module comment would stop a later reader from assuming a retry exists.

### Assessment

**Task quality:** Approved

**Reasoning:** Every interface, constant and test the brief requires is present. Credentials stay out of keys, stores, errors and logs, as the redaction path and a focused byte probe confirm, and nothing hand-writes cache or pacing logic. The remaining items are an unrecorded deviation (the token dedupe), one optional-field default, a doc claim that is false until Task 3, and coverage polish.
