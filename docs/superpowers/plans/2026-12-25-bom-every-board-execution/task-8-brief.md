### Task 8: Generate, check and hand over

- [ ] **Step 1:** `make -C boards/h7-seed-stack-<board> bom` for each board and `make -C boards/h7-seed-stack-set bom`;
  commit every `BOM.md` and both upload files.
- [ ] **Step 2:** `make check` passes on the stack boards (the BOM hook finds nothing stale); unit tier at baseline;
  `bun run test:integration` unchanged from before this plan.
- [ ] **Step 3:** Commit the execution record at `docs/superpowers/plans/2026-12-25-bom-every-board-execution/`
  (ledger, rulings, reviews), with a README saying it is not findings.
- [ ] **Step 4:** Tell the owner, in plain words: each supplier's total, what each lacks, what was excluded and why, and
  the two file paths and GitHub links to upload.
