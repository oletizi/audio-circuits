### Task 11: Draw the analog group, then the root

- [ ] **Step 1:** Draw the analog pages with Task 7's procedure, in this order: jacks_byp, in_fe, adc_drv, out. The controller sends each page as it lands.
- [ ] **Step 2: Assemble the root** with `assemble-root.ts`, plus a `.kicad_pro`.
  - The root fits US Letter with every sheet on the paper (CR-MODULE-ROOT-FITS-LETTER).
  - The root-held PWR_FLAGs come from the pedal's `pwr-flag-homes.ts`, and there is exactly one per flagged net across the hierarchy.
  - No stand-in drivers: root ERC clears every cross-page-drivers entry with its real driver.
  - Root ERC shows 0 errors, apart from declared allowances. Each allowance has its own ruling, and is excluded in the `.kicad_pro`.
- [ ] **Step 3: Bind and check the project.**
  - Bind it with `registerDraftedProjectTests`: 0 disagreements against `h7Pedal()`, and every component once.
  - Add the round-trip entry.
  - Add `sch` and `netlist` to `perfboard.json`.
  - Write `tests/fixtures/h7-pedal.net` with `make netlist-agrees`.
  - Run `replay.sh` into a new directory: it reaches every sha256.
- [ ] **Step 4:** The controller sends the root with a question.

