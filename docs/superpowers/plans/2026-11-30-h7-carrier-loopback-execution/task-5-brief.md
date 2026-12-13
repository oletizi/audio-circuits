### Task 5: Draw the carrier's pages and its root

**Files:**
- Modify: `drafted/h7-platform/h7-carrier/`. It becomes a hierarchical project like `drafted/h7-platform/h7-pedal/`:
  - one sheet per block, plus the root and its `.kicad_pro`;
  - `RECORD.md`, with one section per page;
  - `repair/<block>/` and `repair/replay.sh`;
  - the board's tables under `repair/tools/` (`pwr-flag-homes.ts`, `cross-page-drivers.ts`, `erc-allowances.ts`).
  - Cut one's flat-page tools under `repair/` move to `repair/carrier/` with their replay steps. Where `draughting/pages/` now does the same job, the shared tool replaces the board copy, and that is recorded.
- Modify: `boards/h7-carrier/perfboard.json` (`sch` and `netlist`), `tests/fixtures/h7-carrier.net` (via `make netlist-agrees`), and the round-trip entry (`registerDraftedProjectTests`).

- [ ] **Step 1: The reused pedal pages.**
  - For each of codec_sup, codec and sai_iso, compare the carrier's `DrawingPage` intent with the pedal's.
  - Where they are equal, the pedal's committed sheet is the starting point: an existing page, so the draft step is skipped. Copy it, and its repair record, by reference.
  - Where they differ, record how, and repair from the pedal's sheet as an existing page.
- [ ] **Step 2: Cut one's page.** It is an existing page with an owner verdict, so it is repaired, not re-drafted. Its port nets now carry hierarchical labels.
  - Its sha256 changes. RECORD.md says so, and says that the 2026-11-12 verdict is bound to the old sha256.
- [ ] **Step 3: The new pages,** codec_5v and loopback. Draft them with `make draw` (run `make draught-doctor` first), and repair with akcli.
- [ ] **Step 4: For each page, in the order cut one, codec_5v, codec_sup, codec, sai_iso, loopback:**
  - `draughting/pages/verify.sh` exits 0: 0 model disagreements, 0 port labels on the wrong net, 0 ERC errors under the one-block root;
  - render it;
  - add a `RECORD.md` section, with status UNREVIEWED and every ruling the page rests on, including Task 1's;
  - commit and push.
  - **The controller sends each page to the owner** with a question and nothing else, the render first, as it lands. The reused pages are sent too, because a verdict binds to a page on its own board.
  - A verdict asking for a change comes before the next page.
- [ ] **Step 5: The root.**
  - Assemble it with `assemble-root.ts`, plus a `.kicad_pro`. It fits US Letter.
  - There is exactly one PWR_FLAG per flagged net across the hierarchy.
  - Root ERC clears every cross-page-drivers entry with its real driver.
  - Root ERC shows 0 errors apart from declared allowances, each with its own ruling.
- [ ] **Step 6: Bind and check the project.**
  - `registerDraftedProjectTests` reports 0 disagreements against `h7Carrier()`, with every component once.
  - Update `perfboard.json` and `tests/fixtures/h7-carrier.net`.
  - `replay.sh`, run into a new directory, reaches every sha256.
  - Commit and push. The controller sends the root with a question.

