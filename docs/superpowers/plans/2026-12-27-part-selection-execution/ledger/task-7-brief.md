### Task 7: The local search and couplings

**Files:**
- Create: `tools/bom/search.ts`, `tools/bom/coupling.ts`
- Test: `tests/bom/search.test.ts`, `tests/bom/coupling.test.ts`

**Interfaces:**
- Consumes: Task 6; `Coupling` (Task 3).
- Produces:
  - `interface CouplingFailure { readonly coupling: Coupling; readonly board: string; readonly reason: string }`
  - `checkCouplings(couplings: readonly { readonly board: string; readonly coupling: Coupling; readonly regulatorLine: string; readonly capacitorLine: string }[], assignment: Assignment): readonly CouplingFailure[]`.
    It checks capacitor `farads >= cout-min-farads` and `cout-esr-min-ohms <= esrOhms <= cout-esr-max-ohms`. A missing
    parameter or `esrOhms` is a failure that names it.
  - `searchAssignment(lines: readonly SelectionLine[], couplings: /* as above */, purchasing: Purchasing, sets: number): { readonly assignment: Assignment; readonly cost: PlanCost }`.
    The algorithm:
    1. Start: each line takes its cheapest candidate at its own need, with ties as in step 4. Then, for each coupling,
       if the pair fails, replace the pair with the cheapest passing pair of their candidates. If no pair passes,
       throw a message naming both component ids, the board and every pair's reason.
    2. Moves:
       - Change one line's candidate.
       - Consolidate: for a candidate entry and site, every line that has that entry and site among its candidates
         takes it.
       
       A move whose assignment fails `checkCouplings` is not taken.
    3. Repeat: apply the move that lowers `totalMicros` most. Stop when no move lowers it.
    4. Ties between equal-cost moves go to the move whose resulting parts include more `stock: true` entries, then to
       the lexically smallest list of chosen ids.
  - A line with no candidates is refused before the search starts, naming the line.

- [ ] **Step 1: Write the failing tests.**
  - "need-first would pick A; the search picks B": the Task 6 counterexample. Expect B, 500_000.
  - "consolidation reaches a shared break":
    - Line X has candidates P (`[{1, 0.05}]`) and S. Line Y has candidates Q (`[{1, 0.05}]`) and S, where S is
      `[{1, 0.06}, {20, 0.02}]`, every part has `stock: false`, and each line needs 10.
    - Expect X and Y both on S at 400_000. A single-line move alone cannot reach this: assert the cost after only
      single-line moves is 1_000_000. Expose `searchAssignment`'s single-move phase behind an options argument
      `{ consolidate: boolean }` for this assertion only.
  - "consolidation across boards": the same with X on board `p` and Y on board `q`.
  - `coupling.test.ts`, "a capacitor outside the regulator's ESR window is refused although supply passes it":
    - Regulator parameters: `cout-min-farads: 22e-6`, `cout-esr-min-ohms: 0.1`, `cout-esr-max-ohms: 1`.
    - Capacitor A: 100 uF, `esrOhms: 0.05`, cheaper. Capacitor B: 100 uF, `esrOhms: 0.3`.
    - The search picks B, and `checkCouplings` on an assignment with A returns one failure naming the capacitor and
      the regulator lines.
  - "changing only the capacitor reruns the coupling": from an assignment with B, a single move to A is rejected.
- [ ] **Step 2: Run them.** Expect FAIL.
- [ ] **Step 3: Implement.**
- [ ] **Step 4: Run** `bun test tests/bom`. Expect PASS.
- [ ] **Step 5: Commit.**

