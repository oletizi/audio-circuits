### Task 6: The h7 Seed stack's conditions, choices and set

**Files:**
- Create: `circuits/h7-seed-stack/bom/conditions.ts` (shared rails and bounds) and one module per board exporting
  `bomConditions` (`circuits/h7-seed-stack/bom/<board>.ts`); `boards/h7-seed-stack-<board>/bom.json` (six);
  `boards/h7-seed-stack-set/bom-set.json` and its `Makefile`
- Modify: `boards/h7-seed-stack-<board>/perfboard.json` (add `"bomConditions"`), six

**Interfaces:**
- Consumes: Task 2's `bomConditions` path and `PartBound`; Task 3's `excluded`; Task 4's `bom-set.json`.

- [ ] **Step 1:** Write each board's conditions: the rails the board's circuit ports carry, `ratedWatts` 0.25 with the
  parts-list design's basis (1/4 W, "the smallest size the layouts assume"), and a bound for every resistor and
  trimmer the rail refuses. Each bound's `basis` states the arithmetic from the circuit (the node voltages either side,
  or the current, read from the model and its datasheets). If any part genuinely needs more than 1/4 W, STOP and report
  it: the model's part is the owner's to change, not this task's.
- [ ] **Step 2:** Write each `bom.json`: the purchasing above; `excluded` for the `ESQ-132-14-G-D` and
  `ESQ-114-14-G-D` lines with the owner's words as `why`; extras: one DIP socket per DIP part, matched to its pin count
  (catalog accessory entries researched in Task 7); `lines` left empty.
- [ ] **Step 3:** Write `boards/h7-seed-stack-set/bom-set.json` (the six boards, `sets` 1, the purchasing above).
- [ ] **Step 4:** `make -C boards/h7-seed-stack-set bom` - expected: runs, every model part is a line, an exclusion or
  nothing-to-buy, and every line is reported unchosen (exit 1). Save the unchosen list to the task report.
- [ ] **Step 5:** guards, commit, push.

