### Task 8: The one-site rule and the split comparison

**Files:**
- Create: `tools/bom/site-plan.ts`
- Test: `tests/bom/site-plan.test.ts`

**Interfaces:**
- Consumes: Task 7.
- Produces:
  - `interface SitePlan { readonly primary: SiteName; readonly away: readonly { readonly lineId: string; readonly why: string }[]; readonly assignment: Assignment; readonly cost: PlanCost; readonly splitCost: PlanCost }`
  - `chooseSitePlan(lines, couplings, purchasing, sets): SitePlan`. It works as follows:
    1. For each site appearing among the candidates, restrict every line to that site's candidates where it has any.
       A line with none keeps only its other-site candidates and is listed in `away` with why "no qualifying part at
       <site>".
    2. Run `searchAssignment` on each restricted plan.
    3. Compare the plans by `away.length`, then `totalMicros`, then site name.
    4. `splitCost` is `searchAssignment` with every line unrestricted.

- [ ] **Step 1: Write the failing tests.**
  - "a site covering every line wins over a cheaper one that does not": L1 is at both sites, cheaper at `S2`; L2 is
    only at `S1`. Expect primary `S1` and `away` empty.
  - "neither site covers every line": L1 is only at S1, L2 only at S2, L3 at both. Both plans have one line away;
    expect the cheaper total to win and its away line recorded.
  - "the split saving is reported": `splitCost.totalMicros <= cost.totalMicros`, and it is strictly less in a fixture
    built so.
- [ ] **Step 2: Run them.** Expect FAIL.
- [ ] **Step 3: Implement.**
- [ ] **Step 4: Run them.** Expect PASS.
- [ ] **Step 5: Commit.**

