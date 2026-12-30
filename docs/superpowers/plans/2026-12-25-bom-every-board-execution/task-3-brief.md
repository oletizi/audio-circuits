### Task 3: Excluding a line with a reason

**Files:**
- Modify: `tools/bom/board-bom.ts`, `tools/bom/report.ts`, `tools/bom/render.ts`, `tools/bom/bulk.ts`
- Test: `tests/bom/board-bom.test.ts`, `tests/bom/report.test.ts`, `tests/bom/render.test.ts`

**Interfaces:**
- Produces: `BoardBom.excluded: readonly Exclusion[]`, `interface Exclusion { readonly line: string; readonly why: string }`
  (`"excluded"` in `bom.json`, optional, default empty). An excluded line is not unchosen, is not bought, and appears in
  `BOM.md` under "Not bought here" with its designators and reason. A line both chosen and excluded refuses; an
  exclusion naming no derived line is reported as removed (like a stale choice).

- [ ] **Step 1: Failing tests:** `an excluded line is complete, not bought, and rendered with its reason`;
  `a line in both lines and excluded refuses`; `an exclusion for a line the circuit no longer has is reported`;
  `an empty why refuses`.
- [ ] **Step 2:** `bun test ./tests/bom/board-bom.test.ts ./tests/bom/report.test.ts ./tests/bom/render.test.ts` - FAIL.
- [ ] **Step 3:** implement.
- [ ] **Step 4:** PASS; typecheck; unit tier at baseline.
- [ ] **Step 5:** guards, commit, push.

