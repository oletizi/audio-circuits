### Task 4: Board sets bought as one order

**Files:**
- Create: `tools/bom/set.ts` (parse `bom-set.json`, load members, sum), `tools/bom/run-set.ts`, `make/bom-set.mk`
- Modify: `tools/cli/perfboard-bom-verb.ts` (a directory holding `bom-set.json` runs the set)
- Test: `tests/bom/set.test.ts`, `tests/bom/run-set.test.ts`

**Interfaces:**
- Produces: `bom-set.json`: `{ "boards": ["../h7-seed-stack-power", ...], "sets": 1, "purchasing": { ...Purchasing } }`;
  `interface BomSet { readonly dir: string; readonly boards: readonly string[]; readonly sets: number; readonly purchasing: Purchasing }`,
  `parseBomSet(json: unknown, file: string): BomSet`, `runBomSet(dir: string, deps?: BomDeps): Promise<BomRun>`.
- Behaviour: each member is evaluated as `make bom` evaluates it (its own `bom.json` choices, extras and exclusions);
  bought items with the same catalog id are summed across members, times `sets`, before `planBuys` runs with the set's
  purchasing. A member's own `purchasing` is used only for its own `BOM.md`. The set writes `BOM.md` in its directory:
  per catalog part, the total, the boards and designators it covers, and the buy. The set is complete only when every
  member is complete; an incomplete member is named.

- [ ] **Step 1: Failing tests:** `the same part on two boards is one line with the summed need`; `sets multiplies the
  need`; `a 0.05 USD stock part needed 6 times across three boards is bought 100 once, not per board`; `an incomplete
  member makes the set incomplete and is named`; `a board listed twice refuses`; `a member directory with no
  perfboard.json refuses`.
- [ ] **Step 2:** `bun test ./tests/bom/set.test.ts ./tests/bom/run-set.test.ts` - FAIL.
- [ ] **Step 3:** implement; `make/bom-set.mk` gives a set directory `make bom` and nothing else.
- [ ] **Step 4:** PASS; typecheck; unit tier at baseline.
- [ ] **Step 5:** guards, commit, push.

