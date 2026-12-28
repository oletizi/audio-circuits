### Task 11: Recorded picks, `bom select`, the live check, and the substitutions record removed

**Files:**
- Modify: `tools/bom/board-bom.ts`, `tools/bom/run.ts`, `tools/bom/run-set.ts`, `tools/bom/set.ts`,
  `tools/bom/report.ts`, `tools/bom/bulk.ts`, `tools/bom/fit.ts`, `tools/bom/upload.ts`,
  `tools/cli/perfboard-bom-verb.ts`, `make/board.mk`, `make/bom-set.mk`, `make/aggregate.mk`
- Create: `tools/bom/select.ts`, `tools/bom/live-check.ts`, `tools/cli/perfboard-select-verb.ts`
- Delete: `tools/bom/substitution.ts`, `tests/bom/substitution.test.ts`, every `substitutions` key in `bom.json`
  files, and the `Substitution` type and parameter (supersede means delete)
- Test: `tests/bom/select.test.ts`, `tests/bom/live-check.test.ts`, `tests/bom/board-bom.test.ts`, `tests/bom/run.test.ts`

**Interfaces:**
- Consumes: Tasks 2 and 5 through 8.
- Produces:
  - In bom.json, `lines` is keyed by line key and each value is either
    `{ "part": string, "site": string, "by": "rule", "selected": "YYYY-MM-DD" }` or
    `{ "part": string, "site": string, "by": "pin", "why": string }`. Extras gain an optional
    `"requirement": { "specs": { ... }, "why": string }`: equality on the listed `Specs` fields, such as a socket's
    `pins`, `rows`, `pitchMm`, `rowSpacingMm` and `package`. With it, the extra's `part` and `site` are a pick like a
    line's. A top-level `"liveCheck": { "date": "YYYY-MM-DD", "sites": [string] }` is written only by select. The old
    string form is refused, with a message saying to run `make select`.
  - `liveCheck(plan: SitePlan, clients: SupplierClients, today: string): Promise<{ readonly struck: ReadonlySet<string>; readonly failures: readonly string[] }>`
    looks up each chosen source by sku with `lookupSku`. A chosen source is struck when its stock is below its buy
    quantity or its status no longer qualifies.
  - `interface SelectResult { readonly plan: SitePlan; readonly struck: ReadonlySet<string>; readonly written: readonly string[] /* repo-relative paths */ }`
  - `selectBoard(declaration, deps & { clients: SupplierClients }): Promise<SelectResult>` and
    `selectSet(dir, deps & { clients }): Promise<SelectResult>`:
    1. Build the `SelectionLine`s and couplings from the requirements.
    2. Run `chooseSitePlan`, honouring pins as single-candidate lines.
    3. Run `liveCheck`, add the struck sources and recompute the whole plan. Repeat until nothing new is struck.
    4. Write `bom.json` (picks with `by: "rule"` and today's date, plus `liveCheck`) and regenerate BOM.md and the
       upload files.
    
    A set writes picks into every member's `bom.json` and the set's own `liveCheck` into `bom-set.json`.
  - The verb is `bun tools/cli/perfboard.ts select -C <dir>`; `make select` exists in `board.mk` and `bom-set.mk`.
  - `make bom` and `make check` (offline):
    - They re-derive everything from the recorded picks.
    - A pick that no longer fits or qualifies refuses, naming the line and, for a pin, its why.
    - No upload files are written without `liveCheck`.
    - They print `last live check: <date>`.
    - They print `cheaper qualifying parts now in the catalog: <n> lines (run make select)` when an offline
      `chooseSitePlan` with no struck set costs less than the recorded picks. They never change a file because of it.

- [ ] **Step 1: Write the failing tests.**
  - "a stock shortfall recomputes the whole plan" (spec controls): a fake client reports stock 0 for the chosen source.
    Select strikes it and recomputes. The upload CSV carries the new pick's sku and quantity, and the BOM.md total
    equals the sum of the written buys.
  - Review Focus 4: one client's `lookupSku` throws, or the clients are `{ ok: false }`. Select writes neither picks
    nor upload files, and the error names the supplier and says nothing was written.
  - Review Focus 3: a pin whose entry no longer fits refuses under `make bom` with the pin's why. The search never
    replaces it.
  - "make bom is offline and never writes bom.json": run `runBom` with an fs spy and assert no write to `bom.json` and
    no fetch.
  - "the old string form of a line is refused, naming make select".
  - "an extra with a requirement is selected like a line" (a DIP-8 socket).
- [ ] **Step 2: Run them.** Expect FAIL.
- [ ] **Step 3: Implement**, and delete the substitutions code and tests.
- [ ] **Step 4: Run `make select` on the six-board set and the two other boards.**
  - Run it in `boards/h7-seed-stack-set` (which writes the six member boards), `boards/pt2399-core` and
    `boards/transistor-preamp-staged`. Credentials come through `credentials.ts`.
  - If the network is unavailable, stop and report BLOCKED. Never write picks by hand.
- [ ] **Step 5: Verify.** Run `bun test tests/bom tests/suppliers`, `bun run typecheck`, and root `make check`. All
  must pass.
- [ ] **Step 6: Run both freeze guards, then commit**, including the regenerated `bom.json`, BOM.md and upload files.

