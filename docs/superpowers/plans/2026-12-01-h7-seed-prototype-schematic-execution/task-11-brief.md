### Task 11: Draw the pages, one owner verdict per page

**Files:**
- Create: `drafted/h7-seed-prototype/h7-seed-prototype/`, holding the pages, `RECORD.md` and `repair/`

Follow `.claude/skills/drawing-a-schematic/SKILL.md`:
- `make draught-doctor`, then `make -C boards/h7-seed-prototype draw`;
- repair with akcli;
- commit the repair (step 5.5).

Each page goes to the owner as its own message: the render first, then only a question. The owner's words are recorded verbatim in `RECORD.md` and in `docs/schematic/verdicts.md`. A page whose connectivity disagrees with the model, or that fails ERC, is fixed before it is sent. Nothing else withholds a page.

- [ ] **Step 1:** Draft and repair each page, reporting the verification set before and after.
- [ ] **Step 2:** Run `bun test tests/circuits/drafted-kicad-round-trip.test.ts` with the new board registered. Expected: PASS.
- [ ] **Step 3:** Send each page to the owner; record each verdict verbatim.
- [ ] **Step 4:** Commit each page with its `RECORD.md`, its sha256 and the owner's verdict.

