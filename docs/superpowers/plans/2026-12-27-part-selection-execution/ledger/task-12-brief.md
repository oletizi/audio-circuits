### Task 12: BOM.md says what was chosen and why

**Files:**
- Modify: `tools/bom/render.ts`, `tools/bom/render-set.ts`; create `tools/bom/render-selection.ts` if `render.ts`
  would pass 500 lines
- Test: `tests/bom/render.test.ts`

**Interfaces:**
- Consumes: Tasks 8 and 11.
- Produces new sections in the rendered BOM.md:
  - **Requirement column:** each line shows its `requirementLabel`.
  - **Order site:** the primary site; each line sent to the other site and why; the split-order saving in each
    currency.
  - **Search note:** the search guarantee sentence, verbatim from the Global Constraints.
  - **Live check:** the date of the last live check and the sites checked.
  - **Flags:** any `nrnd` pick, and every pin with its why.
  - **Operating conditions:** the ambient range and statement (spec §1).

- [ ] **Step 1: Write the failing tests.** Assert each section's exact heading and one row of each, from a fixture plan.
- [ ] **Step 2: Run them.** Expect FAIL.
- [ ] **Step 3: Implement.**
- [ ] **Step 4: Regenerate and verify.** Run `make bom` for the set and the two boards, then root `make check`. Expect
  PASS.
- [ ] **Step 5: Run both freeze guards, then commit** the code and the regenerated BOM.md files.

