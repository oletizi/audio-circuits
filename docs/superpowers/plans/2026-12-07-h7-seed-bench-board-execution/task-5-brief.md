### Task 5: The bench's schematic pages, one owner verdict per page

**Files:**
- Create: `boards/h7-seed-bench/perfboard.json`: kind `pcb`; `sch` `../../drafted/h7-seed-bench/h7-seed-bench/h7-seed-bench.kicad_sch`; `circuit` `../../circuits/h7-seed-bench/board.ts`; `export` `h7SeedBench`; `netlist` `../../tests/fixtures/h7-seed-bench.net`.
- Create: `boards/h7-seed-bench/Makefile`, as the prototype's.
- Create: `drafted/h7-seed-bench/h7-seed-bench/`: the root and block pages, `RECORD.md`, `repair/` with `replay.sh` reaching every sha256, and `renders/`.
- Create: `tests/fixtures/h7-seed-bench.net`.
- Modify: `tests/circuits/drafted-kicad-round-trip.test.ts:117` `PROJECTS`, adding the bench as its own entry.
- Create: `tests/circuits/h7-seed-bench-page-notes.test.ts`, the copy of the prototype's, bound to the bench's sheets.
- Modify: `docs/schematic/verdicts.md` (the owner's words only).

Follow `.claude/skills/drawing-a-schematic/SKILL.md`: `make draught-doctor`, then `make -C boards/h7-seed-bench draw`, repair with akcli, and commit the repair (TOOLING.md step 5.5). Each page is drafted from the bench model. Where a block's net partition equals the fork's, the prototype's committed repair op-lists for that block may be **copied** into the bench's `repair/` as the starting point, never referenced in place. Each page still goes to the owner (spec ruling 10).

- [ ] **Step 1:** Draft and repair each page, reporting the verification set before and after each repair.
- [ ] **Step 2:** `bun test tests/circuits/drafted-kicad-round-trip.test.ts`. Expected: PASS, the bench included. Run `sh draughting/pages/verify.sh` per block and `verify-root.sh`: no disagreement, ERC clean.
- [ ] **Step 3:** Send each page to the owner as its own message: the render first, then only *"What is your verdict on the <block> page of the bench board?"*. Record each answer verbatim in `RECORD.md` against the page's sha256, and in `docs/schematic/verdicts.md`.
- [ ] **Step 4:** Commit each page with its record as it is approved: "h7 Seed bench board: <block> page, owner verdict recorded". Push. Task 7 starts only when every page has a verdict.

