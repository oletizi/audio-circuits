### Task 13: First use compared, and the execution record

**Files:**
- Create: `docs/superpowers/plans/2026-12-27-part-selection-execution/README.md` (not findings; the register binds),
  `comparison.md`, `owner-questions.md` (when Task 9 raised any), and the ledger
- Create: `tools/bom/compare-orders.ts` (a script, `bun tools/bom/compare-orders.ts <old-commit> <set-dir>`) so the
  comparison is a tool that re-runs, not a figure in prose

**Interfaces:**
- Consumes: everything above.

- [ ] **Step 1: Write and run the comparison script.**
  - It reads the set's `BOM.md` at `8aa13eb6` and now, and prints, line by line, the old part, the new part, the old
    and new line cost, and the saving.
  - It prints each order's total in each currency.
  - It names the parts the spec expected the new selection to catch: C81's 1 nF C0G (control role); R13/R22 1.5 MOhm
    and C87 4.7 nF (no Mouser stock on 2026-12-27); and the part the owner found not regularly stocked, if
    identifiable.
- [ ] **Step 2: Write `comparison.md` from the script's output.** Include the command, so the figures can be
  re-derived.
- [ ] **Step 3: Full verification.**
  - Run `bun test`. Compare against the unit-tier baseline: about 4680 pass, plus the known failures in print-pdf,
    bench-isolation and controls round-trip. Report any new failure with its output.
  - Run root `make check` and both freeze guards.
- [ ] **Step 4: Commit and push.**
