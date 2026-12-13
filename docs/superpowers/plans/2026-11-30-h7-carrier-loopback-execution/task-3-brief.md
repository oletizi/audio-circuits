### Task 3: The carrier as blocks, cut one unchanged

**Files:**
- Create: `circuits/h7-platform/carrier/cut-one.ts`, which moves cut one's part-building out of `carrier-board.ts` unchanged as `cutOneBlock(): Network`. Its ports are every net another block will share: GND, VIN_MOD, 3V3_D and the four contract SAI nets.
- Modify:
  - `circuits/h7-platform/carrier-board.ts`: `h7Carrier()` includes `cutOneBlock` under prefix `carrier`. `DESIGNATORS` is re-keyed by prefixed id, with the references unchanged. `PAGE_GROUPS` and a `drawingPages()` follow `pedal-board.ts`.
  - `circuits/h7-platform/carrier-board.drawing.ts`: it goes through `drawingPagesFromNetwork`.
  - `tests/circuits/h7-carrier.test.ts`.
- Test: `tests/circuits/h7-carrier.test.ts`

**Interfaces:**
- Produces `h7Carrier()` composed only of `include()`d blocks, a `BLOCKS` list in `CARRIER_BLOCKS` order, `DESIGNATORS` with one reference per prefixed id, and `PIN_NUMBERS`.
- In this task `BLOCKS` holds only `carrier`. The other blocks are added in Task 4.

- [ ] **Step 1: Write the failing tests.**
  - `"cut one's components are unchanged by the move"`: the block's components, with the `carrier_` prefix stripped, deep-equal those of the pre-move `h7Carrier()`. Pin the pre-move components as a committed fixture before editing.
  - `"every component has one designator, and the references are cut one's"`.
  - The existing carrier tests are kept green, with their ids re-keyed.
- [ ] **Step 2: Run them and confirm they fail.**
- [ ] **Step 3: Implement.** No part, value or net changes.
- [ ] **Step 4: Verify.**
  - Run the tests, typecheck and `make -C boards/h7-carrier check`.
  - The round-trip test's carrier entry still binds the committed flat page: the netlist is unchanged; only the ids gained a prefix. If the round trip cannot bind a flat page to a block-composed model, mark that entry as awaiting Task 5's page in the test, naming Task 5. That is the one allowed red-to-pending change, and it is recorded in the report.
  - Commit and push.

