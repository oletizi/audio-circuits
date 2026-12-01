Task 3 report: the carrier as blocks, cut one unchanged

Status: DONE. Commits on feature/digital-pedal-platform, both pushed:

- 5bcf0612: pins the pre-move components in tests/fixtures/h7-carrier-cut-one-components.json (31 components, the JSON of h7Carrier().components at 0ab31233). Committed before any edit.
- 6669ef33: composes the carrier from blocks, with cut one unchanged.

Files changed (6669ef33)

- circuits/h7-platform/carrier/cut-one.ts (new, 177 lines): cut one's part-building moved verbatim from carrier-board.ts. It exports cutOneBlock(): Network and CUT_ONE_PREFIX = "carrier".
- circuits/h7-platform/carrier-board.ts (82 lines):
  - h7Carrier() include()s each block in BLOCKS, with identity port binding, as pedal-board.ts does.
  - BLOCKS holds only [carrier]. A module-load check refuses any BLOCKS entry that differs from CARRIER_BLOCKS.blocks at the same index, so Task 4 only has to append.
  - DESIGNATORS is re-keyed carrier_<id>, and every reference is unchanged.
  - PAGE_GROUPS gives the carrier block the caption "H7 bring-up carrier, cut one".
  - PIN_NUMBERS is unchanged.
  - drawingPages() is re-exported from the .drawing.ts file, and drawingIntent() is removed. make draw refuses a module that exports both.
- circuits/h7-platform/carrier-board.drawing.ts: drawingPages() = drawingPagesFromNetwork(h7Carrier(), DESIGNATORS, PIN_NUMBERS, PAGE_GROUPS). CARRIER_DRAWING (group and netKinds) is gone, because page intents force kind "signal".
- circuits/h7-platform/rail-budget.ts and vbus-sense.ts: the RAIL_LOADS keys, the r_usben lookup, the dummy jumper ids and the VBUS-sense ids are now cutOne(<id>), which reads the prefixed ids of the composed carrier. railDraw still runs on the whole h7Carrier(). A part Task 4 adds on 3V3_D or VREF_A will therefore refuse until it is budgeted.
- circuits/h7-platform/pedal-rulings.ts: carrierValue reads cutOneBlock() (unprefixed ids) instead of h7Carrier(). The line count and every value are unchanged, so the pedal model is untouched. Its tests and page guards pass.
- tests/circuits/h7-carrier.test.ts:
  - New describe block "the carrier as blocks (loopback plan Task 3)" with four tests:
    - "cut one's components are unchanged by the move": cutOneBlock().components toEqual the fixture, and the composed carrier's block components, with carrier_ stripped from ids and private nets, toEqual the fixture.
    - "every component has one designator, and the references are cut one's": the pre-move map is pinned literally.
    - The blocks are in CR-CARRIER-BLOCKS order and every part is in a block.
    - The ports include GND, VIN_IN, VIN_MOD, 3V3_D and the four CODEC_* nets, each bound to the root net of its own name.
  - Existing tests are re-keyed through id().
  - "the intent lowers" became "the pages lower, one per block".
  - The fuse test reads drawingPages().
  - footprintlessParts is .map(id).
- tests/circuits/h7-carrier-rulings.test.ts, h7-pedal-rulings.test.ts and h7-pedal-usb.test.ts: these read cut one's parts by unprefixed id, so they now look them up in cutOneBlock(). The pedal-usb "same ids, kinds, values, parts and nets" comparison against cutOneBlock() is exact, because private nets are unprefixed there.
- tests/circuits/sheet-model.test.ts: carrier_u_usbsw and carrier_j_usb.
- tests/draught/draw-pages.test.ts:
  - The test "a one-page board's draft is byte-for-byte unchanged" can no longer use the carrier, which is now a pages board. It moved to boards/transistor-preamp-staged. Its sha256 7cce9055f030ee21bb991efa1f752a35355fdee83ca7436dce376a67faf9ea40 was measured at 0ab31233, before any edit, in the same run that reproduced the carrier's old f5c427e8... start sha.
  - New test: the h7-carrier drafts one page per block (carrier/carrier.kicad_sch, one "page carrier:" heading), and the per-block partition check runs against the declared flat netlist (no NO INDEPENDENT NETLIST notice).
- tools/draught/draw-sheet.ts: a doc comment updated for the test that moved.

Ports chosen, and why they are more than the brief's list

cutOneBlock's ports are every net the sockets carry (all 36 contract signals, plus RESERVED_16 to RESERVED_19) and VIN_IN, each named by its net.

- The brief's list is GND, VIN_MOD, 3V3_D and the four SAI nets, plus VIN_IN from the controller (CR-CARRIER-CODEC-SUPPLY feeds the codec LDO from VIN_IN, ahead of F1). All of these are included.
- The extra ports keep the contract names on the root nets. checkInterface(h7Carrier(), "carrier", ...) compares each socket pad's net name with the contract signal, or with RESERVED_<n> for a reserved pin. It needs those names unprefixed at the root. The pedal's interfaceBlock follows the same precedent ("The block's ports are every contract net, named by the net").
- The nets left private are DUMMY_3V3D, DUMMY_VREF_A, VBUS, USB_C_DP, USB_C_DM, USB_CC1, USB_CC2 and USB_SHIELD. In the composed model they become carrier_<name>.
- Every port reaches at least two pins inside cut one, so no root-level port treatment (SOCKET_ONLY_NETS) was needed.

What happened to the round-trip entry

It stays bound and was not changed. The flat h7-carrier entry in tests/circuits/drafted-kicad-round-trip.test.ts passes, and so does its pin-moved control. The registerDraftedPageTests guards in h7-carrier.test.ts also pass.

- compareSheetToModel compares by reference (through DESIGNATORS) and by net partition, not by net name.
- The references are unchanged, and the partition is unchanged.
- The only list that names model ids is footprintlessParts (footprintsUndeclared), which is now prefixed.
- No test.todo was needed. Nothing under drafted/ was touched (git diff -- drafted/ is empty), and tests/fixtures/h7-carrier.net was not rewritten by make check.

Commands and output

- bun run typecheck: clean (tsc --noEmit, no output).
- bun test tests/circuits/h7-carrier.test.ts (with the new tests only, before implementing): error "Cannot find module '../../circuits/h7-platform/carrier/cut-one.ts'", 0 pass, 1 fail. That is Step 2's expected red.
- After implementing, bun test on h7-carrier, sheet-model, h7-carrier-rulings, h7-pedal-usb, h7-pedal-rulings and h7-interface-check: 106 pass, 0 fail.
- bun test tests/circuits/drafted-kicad-round-trip.test.ts tests/draught/draw-intent.test.ts: 23 pass, 0 fail.
- bun test tests/draught/draw-pages.test.ts: 7 pass, 0 fail.
- make -C boards/h7-carrier check: netlist-sync left the fixture unchanged. board-info printed "ok: .../carrier-board.ts (h7Carrier) built and validated, 31 components". bun test h7-carrier.test.ts: 26 pass, 0 fail.
- Full bun test: 3441 pass, 1 fail, Ran 3442 tests across 327 files. The one failure is the pre-existing tests/stripboard/temp-scratch.test.ts flagging "schgen-trial/comparator-controls.test.ts: 1 unnamed site(s)".
- PEDALS_REPO=/Users/orion/work/pedals-work/digital-pedal-platform bash docs/superpowers/plans/2026-11-10-digital-pedal-platform-port-execution/verify.sh: 17 PASS.

Concerns

1. The carrier's committed repair replay is now stale by its own design. drafted/h7-platform/h7-carrier/repair/replay.sh step 1 runs make draw and checks for the flat start sha f5c427e8... ("A model change since this repair stops the replay here, by name"). The board is now a pages board, so make draw writes carrier/carrier.kicad_sch, and the replay stops at step 1. No test or gate runs it. Task 5's redraw replaces it. Not touched, per the no-drafted/ rule.
2. The carrier block has about 41 ports. When Task 5 draws the hierarchy, each of them is a hierarchical label on the carrier page and a sheet pin on the root, including the many contract nets that reach no other block. That is what keeping the contract names at the root costs. If Task 5 wants fewer sheet pins, the alternative is to port only the shared nets and run checkInterface on cutOneBlock() instead of the root. I did not take that route, because the root would then name the board's interface nets carrier_LED1 and so on.
3. pedal-rulings.ts (a pedal-side source) changed one import and one lookup, from h7Carrier() to cutOneBlock(). The values it reads are identical. The pedal model, its pages and its tests are unchanged and pass.
4. CR-CARRIER-CODEC-SUPPLY.notThrough is still the unprefixed "f_vin". Its test now looks it up in cutOneBlock(), the cut-one part it names.
