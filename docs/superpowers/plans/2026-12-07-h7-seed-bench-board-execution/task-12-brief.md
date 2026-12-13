### Task 12: Bench wiring and bring-up notes, and the execution record

**Files:**
- Create: `docs/h7-seed-bench/bring-up.md`, holding:
  - **the wiring tables**, one per junction group, generated from `OFF_BOARD` and `JUNCTIONS` (item, pad, net, the control's terminal), with both fits' tables for each control;
  - the R_PU population rule (button only);
  - the Seed's orientation in its sockets (chip side up, USB end at the right edge);
  - the USB data links' operating rule, carried from the parent spec;
  - the test pads by name;
  - the board size and the price-break line.
- Create: `tests/circuits/h7-seed-bench-bring-up.test.ts`: `the wiring tables equal OFF_BOARD`.
- Create: `docs/superpowers/plans/2026-12-07-h7-seed-bench-board-execution/README.md`, with the ledger, briefs, reports and reviews copied beside it. It says it is not findings, and that decisions.md binds.

- [ ] **Step 1:** Write the failing test. Expect FAIL. Write the notes. Expect PASS.
- [ ] **Step 2:** Full checks. Commit "h7 Seed bench board: bench wiring and bring-up notes, and the plan's execution record" and push.
