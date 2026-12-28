### Task 2: Supplier status from live responses

**Files:**
- Modify: `tools/suppliers/types.ts`, `tools/suppliers/digikey-parse.ts`, `tools/suppliers/mouser.ts`,
  `tools/suppliers/source.ts`, `tools/suppliers/refresh.ts`
- Create: `tools/suppliers/status-map.ts`, `tools/suppliers/capture.ts` (a `bun run parts capture <mpn>` verb, wired in
  `tools/cli/parts.ts`, that writes the redacted raw response of one lookup to a path given), and fixtures under
  `tests/suppliers/fixtures/status/`
- Test: `tests/suppliers/status-map.test.ts`, `tests/suppliers/digikey.test.ts`, `tests/suppliers/mouser.test.ts`,
  `tests/suppliers/refresh.test.ts`

**Interfaces:**
- Consumes: `SourceStatus`, `Lifecycle`, `Stocking` (Task 1).
- Produces:
  - `SupplierOffer.status: SourceStatus`, always present; a status the site does not state is `unknown`/`unknown`, with
    `text: ""`.
  - `mapDigikeyStatus(productStatus: string | undefined, normallyStocking: boolean | undefined, seen: string): SourceStatus`
  - `mapMouserStatus(lifecycle: string | undefined, availability: string | undefined, seen: string): SourceStatus`
  - `offerToSource` copies `status` into the `Source`.
  - `refreshCatalog` rewrites each source's `status` as well as its breaks.

- [ ] **Step 1: Capture the live shapes.**
  - Build `capture.ts` first. It goes through the existing clients and `redactSecrets` (`tools/suppliers/http.ts`), so
    no credential can reach the file.
  - Run it for one active part and one Mouser "Non-Stocked" part on each site. The live check on 2026-12-27 found
    MFR-25FBF52-1M5 at 0 on Mouser.
  - Confirm the real field names against these responses. The spec's guesses are only guesses: Digi-Key
    `ProductStatus` and its normally-stocking flag; Mouser `LifecycleStatus` and `Availability`/`AvailabilityInStock`
    and lead time.
  - Write the confirmed names and the exact strings seen into the header comment of `status-map.ts`.
  - Before committing, grep each fixture for every value in the credential files' key positions. Do that through a
    test that loads the credentials with `credentials.ts` and asserts that no fixture contains them; the test never
    prints them.
- [ ] **Step 2: Write the failing tests.**
  - `status-map.test.ts`, using the exact strings captured:
    - Digi-Key "Active" plus normally stocking maps to `active`/`normally-stocked`.
    - "Not For New Designs" maps to `nrnd`.
    - "Last Time Buy" maps to `last-time-buy`.
    - "Obsolete" and "Discontinued at Digi-Key" map to `obsolete`.
    - Not normally stocking maps to `non-stocked`.
    - Mouser "Non-Stocked" maps to `non-stocked`.
    - Mouser null lifecycle with stock maps to `active`. Confirm against the capture that null is what Mouser sends
      for an active part; if it is not, the test follows the capture.
    - "Not Recommended for New Designs" maps to `nrnd`.
    - "End of Life" maps to `last-time-buy`.
    - "Obsolete" maps to `obsolete`.
    - Review Focus 2: any other string maps to `unknown`, and `text` keeps it.
  - Parser tests: each captured fixture parses to an offer carrying the mapped status.
  - `refresh.test.ts`: a refresh writes the new `status` and `seen` date into the catalog source.
- [ ] **Step 3: Run them.** Expect FAIL.
- [ ] **Step 4: Implement** the mapping functions and their use in both parsers, `offerToSource` and `refreshCatalog`.
- [ ] **Step 5: Run** `bun test tests/suppliers tests/bom` **and** `bun run typecheck`. Expect PASS.
- [ ] **Step 6: Commit** the code, the redacted fixtures and the credential-absence test.

