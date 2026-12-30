### Task 6: The cost procedure

**Files:**
- Create: `tools/bom/plan-cost.ts`
- Test: `tests/bom/plan-cost.test.ts`

**Interfaces:**
- Consumes: `Candidate` (Task 5); `sumSetParts`, `SetMember` (`tools/bom/set.ts`); `planBuys`, `BuyPlan`
  (`tools/bom/bulk.ts`); `toMicros` (`tools/bom/quantity.ts`).
- Produces:
  - `interface SelectionLine { readonly id: string /* "<board>|<line key>" or "<board>|extra:<n>" */; readonly board: string; readonly need: number; readonly spares: boolean; readonly candidates: readonly Candidate[] }`
  - `type Assignment = ReadonlyMap<string, Candidate>`, keyed by `SelectionLine.id`.
  - `interface PlanCost { readonly totalMicros: number; readonly perSite: ReadonlyMap<SiteName, number>; readonly plan: BuyPlan; readonly parts: readonly SetPart[] }`
  - `assignmentCost(lines: readonly SelectionLine[], assignment: Assignment, purchasing: Purchasing, sets: number): PlanCost`.
    Each chosen entry is narrowed to its one chosen source, with id `` `${entryId}@${site}` `` so the same part at two
    sites is summed separately. One `SetMember` is built per board, with `bom.lines` taken from the assignment. Then
    `sumSetParts` runs, then `planBuys`, and the total is the sum of `quantity x unitPrice` over every buy. A board is
    a set of one with `sets` 1. Nothing here re-implements shrinkage, breaks, MOQ or the caps; all of it comes from the
    existing functions.

- [ ] **Step 1: Write the failing tests.** Every fixture price carries a comment saying it is invented.
  - "the PR 43 counterexample costs as the purchasing rule buys":
    - Purchasing: `{mode: "prototype", shrinkage: 0, stockQuantity: 100, maxStockUnitPrice: 1, maxStockOverage: 0.2}`.
    - One line: need 10, spares false.
    - A: `stock: true`, breaks `[{10, 0.10}, {100, 0.09}]`. B: `stock: true`, breaks `[{10, 0.11}, {100, 0.005}]`.
    - Expect A at 1_000_000 micros and B at 500_000.
  - "one part chosen by two lines is bought once": two lines of need 10, both assigned S with breaks
    `[{1, 0.06}, {20, 0.02}]` and `stock: false`, cost 400_000.
  - "the same across two boards": as above, with the lines on boards `p` and `q`.
- [ ] **Step 2: Run them.** Expect FAIL.
- [ ] **Step 3: Implement.**
- [ ] **Step 4: Run them.** Expect PASS.
- [ ] **Step 5: Commit.**

