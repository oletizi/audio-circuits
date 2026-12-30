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

