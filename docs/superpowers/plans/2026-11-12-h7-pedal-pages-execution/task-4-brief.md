### Task 4: Shared page tooling

**Files:**
- Move: the board-independent tools in `drafted/h7-platform/h7-module/repair/tools/` to `draughting/pages/`:
  - verify.sh, erc_sheets.py, one-block-root.ts, flag-check.ts, port-labels.ts, block-netcompare.ts, verify-root.sh, root_erc.py, render.sh and the control scripts;
  - with the board named by an argument or a per-board config file.
- Keep: each board's tables (`pwr-flag-homes.ts`, `cross-page-drivers.ts`, `erc-allowances.ts`) under `drafted/h7-platform/<board>/repair/tools/`.
- Modify: the module's `replay.sh`, `REPLAY.md` and `RECORD.md`; `TOOLING.md`.
- Test: the module's own controls (`erc-control.sh`, `root-control.sh`, `render-control.sh`, `port-label-control.sh`) run through the moved tools.

**Interfaces:** produces `draughting/pages/verify.sh <board-dir> <block> <sheet>` and `draughting/pages/verify-root.sh <board-dir>`, plus the controls, each reading the board's tables from `<board-dir>/repair/tools/`. A missing table refuses and names the file.

- [ ] **Step 1:** Record every module page's and the root's sha256, and the output of every module control, as the baseline.
- [ ] **Step 2: Move and parameterise.** Nothing in a table moves.
- [ ] **Step 3: Verify.**
  - The module's replay reaches every sha256 in the baseline.
  - Every module control comes out as stated.
  - `verify-root.sh` exits 0.
  - **Control:** pointed at a board directory with no `pwr-flag-homes.ts`, the tools refuse and name the file.
  - Commit and push.

