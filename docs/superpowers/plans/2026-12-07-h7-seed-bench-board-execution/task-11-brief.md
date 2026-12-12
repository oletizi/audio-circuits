### Task 11: Gerbers, gated on the recorded approval

**Files:**
- Create: `tools/pcb/fab-export.ts`, `tools/pcb/fab-export-cli.ts`.
- Modify: `make/pcb.mk`, adding the target `pcb-fab`.
- Create: `drafted/h7-seed-bench/h7-seed-bench/fab/h7-seed-bench-fab.zip` with its `MANIFEST.txt`.
- Test: `tests/pcb/fab-export.test.ts`, on pt2399-core's routed fixture staged with a fixture `LAYOUT-APPROVAL.md`.

**Interfaces:**
- Consumes: `verifyLayoutApproval` (Task 10); `layoutChecks` (Task 6).
- Produces: `exportFab(config: PcbBoardConfig): Promise<FabPackage>`. It:
  - verifies the approval **before** writing anything, and refuses with nothing written;
  - runs every check of the board's profile;
  - exports with `kicad-cli pcb export gerbers` (every copper, mask, silk and Edge.Cuts layer), `pcb export drill` (separate PTH and NPTH Excellon files) and the IPC-D-356 netlist;
  - zips to `<board-dir>/fab/<basename>-fab.zip`.

  `MANIFEST.txt` lists each file's sha256, the board's width and height in mm, and the line `100 x 100 mm price break: within` or `... exceeds by W x H`. No position file and no BOM: bare boards.

- [ ] **Step 1:** Write the failing tests:
  - `refuses a board whose sha256 differs from its approval, creating nothing`;
  - `refuses with no approval record`;
  - `refuses a .kicad_pro, policy or layout-data edit after approval with the board bytes unchanged, creating nothing`;
  - `refuses a DRC-clean policy violation`;
  - `the package lists every layer, both drill files and the netlist`;
  - `the manifest states the size against the 100 x 100 mm price break`.

  Run them and expect FAIL.
- [ ] **Step 2:** Implement. Expect PASS. `make -C drafted/h7-seed-bench/h7-seed-bench pcb-fab`.
- [ ] **Step 3:** Full checks. Commit "h7 Seed bench board: fab package for the approved layout" and push.

