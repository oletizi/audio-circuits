### Task 5: Qualification and candidates

**Files:**
- Create: `tools/bom/candidates.ts`
- Test: `tests/bom/candidates.test.ts`

**Interfaces:**
- Consumes: Tasks 1 and 4.
- Produces:
  - `type SiteName = string`. This is a `Source.supplier`; no supplier name is hard-coded here.
  - `interface Candidate { readonly entry: CatalogEntry; readonly site: SiteName; readonly sourceIndex: number; readonly nrnd: boolean }`
  - `candidatesFor(line: BomLine, catalog: ReadonlyMap<string, CatalogEntry>, allowance: Allowance | undefined, struck: ReadonlySet<string>): readonly Candidate[]`.
    These are the entries with no `misfits`, and for each, every source whose status qualifies under the Global
    Constraints rule. `nrnd` sources are included only when no `active` normally-stocked candidate exists for the line
    at any site. `struck` holds `` `${entryId}@${site}` `` keys removed by the live check (Task 11). The result is
    sorted by entry id, then site.

- [ ] **Step 1: Write the failing tests.**
  - "a source with no status does not qualify".
  - "non-stocked never qualifies".
  - "nrnd is a candidate only when no active part fits": two fitting entries, one active and one nrnd, give one
    candidate. With the active one removed, the result is one candidate with `nrnd: true`.
  - "struck sources are excluded".
- [ ] **Step 2: Run them.** Expect FAIL.
- [ ] **Step 3: Implement.**
- [ ] **Step 4: Run them.** Expect PASS.
- [ ] **Step 5: Commit.**

