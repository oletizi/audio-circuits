Task 3 report: junction groups, the off-board rig and the equivalence check

Status: DONE, with one ruling outside the plan (CR-BENCH-JUNCTION-SYMBOLS). It leaves one item open for Task 5.

Commit: f7d48d9f "h7 Seed bench board: controls and jacks wired to junction groups; the rig equals the fork point", pushed to
feature/digital-pedal-platform.

RED (recorded before implementation)

    bun test tests/circuits/h7-seed-bench-equivalence.test.ts tests/circuits/h7-seed-bench-junctions.test.ts
    error: Cannot find module '../../circuits/h7-seed-bench/junction-symbols.ts' (junctions test)
    error: Cannot find module '../../circuits/h7-seed-bench/junctions.ts' (equivalence test)
    0 pass, 2 fail, 2 errors

GREEN

- All bench tests: 431 pass, 0 fail across the 18 bench files. The isolation test is included and passes.
- `bun run typecheck`: clean.
- Full `bun test`, run detached: 4921 pass, 16 fail, 4937 tests in 428 files. All 16 failures are in the prototype's tests: the
  prototype `board` (2), `geometry` (4), `intent` (5) and `tall-parts` (2) tests, plus `tests/pcb/anchors-check` (1) and
  `tests/pcb/run-layout` (2), which run against the prototype's board. That is the 16 the brief lists as already failing. None
  is in a bench file.
- `make check`: only the three known `.vrt` failures (pt2399-core, transistor-preamp-lab, transistor-preamp-loop).
- `git diff --quiet 62f46517 HEAD --` on the four prototype directories: exit 0. The dirty prototype `.kicad_pro` was neither
  touched nor committed.

What was done

- `junctions.ts`: `JunctionGroup`, `JUNCTIONS` (16 groups in page order), `junctionPart`, `junctionsOf(block)`,
  `junctionBoardId`. Each junction is a connector: Value is the item name, footprint is from Task 2, symbol is the junction's
  own, and there is no MPN. The pads are on the block's own nets, named from the same constants the fork used.
- `off-board.ts`: `OFF_BOARD`, one item per junction. Each part is built by the fork's own call under its fork id, with no
  footprint. Control wiring follows spec ruling 3. Also new here: `offBoardItem` and `requireWiredPart`.
- `rig.ts`: `assembleRig(board, items, fits)` and `benchRig(fits)`. Each wired pin takes its pad's net and each unwired pin is NC.
  It throws if an item is wired to a pad or pin that does not exist.
- `equivalence.ts`: adds `parseCanonical` (a checked read of a snapshot), `benchDifferences`, `differenceLine`, `NOT_CARRIED`
  (four parts, each with its reason) and `NAMED_DIFFERENCES` (empty). Each finding names the part, the pin (or
  contacts/taper/part), the fork's value and the bench's. `benchDifferences` refuses a bench-only or not-carried part that is
  not a connector, and a not-carried part holding a net that no carried part holds.
- Blocks: the controls, the footswitch parts and the jacks are removed from panel, bypass, io and power, and junctions are added.
  `HUNG_BOARDS` and the bypass `tsJack` are deleted, and `positionIds` is now exported. `CONTROL_FITS` is `pot: []` and
  `button: [r_pu<n>]`.
- `manifest.ts`: the audio paths now start and end at `bypass_jn_in_x.T` and `bypass_jn_out_x.T`.
- `designators.ts`: the junctions are J22-J37 in page order. J3-J7, J12-J18, RV5-RV10 and SW1-SW8 are retired, and every kept
  part keeps its fork designator (tested against the fixture).
- `parts.ts`: the off-board specs have no footprint and moved from `THT_PARTS` to `OFF_BOARD_PARTS`. Deleted: the PTV09A-6 and
  PJ-057AH footprints (both `.kicad_mod` files), `FOOTSWITCH_HEADER`, `FOOTSWITCH_WIRE_PADS`, and `MIDI_JACK_PIN_NUMBERS`
  (superseded by the junction pin numbers). A test checks that no PTV09A-6 or PJ-057AH footprint remains in the library and that
  no model part or spec names one. The shared registry in `tests/kicad/footprint-library.ts` keeps the bench library entry,
  because the library still holds the junctions.
- `board.ts`: `PIN_NUMBERS.connector` numbers each junction pin name as itself, and refuses a name the pedal's map numbers
  differently.
- Tests: new `h7-seed-bench-equivalence.test.ts` (4 rig-equals-fork-point cases, all the negative controls in the brief, and
  NOT_CARRIED/NAMED_DIFFERENCES) and `h7-seed-bench-junctions.test.ts`. Updated for the new ids: the copied `bypass`,
  `panel-io`, `parts`, `pin21`, `power`, `symbols` and `h7-seed-bench` tests. In the fork-point test, the check that the
  snapshots equal the bench's own networks is removed; the rig comparison replaces it, and FORK.md says so.
- Records: `docs/h7-seed-bench/decisions.md` now has CR-BENCH-JUNCTION-IDS, CR-BENCH-PIN-NAMES, CR-BENCH-JUNCTION-SYMBOLS,
  CR-BENCH-NOT-CARRIED and CR-BENCH-OFF-BOARD-PARTS, each labelled and with its cost if wrong. `circuits/h7-seed-bench/FORK.md`
  is updated.

Departures from the brief, and why

1. Junction symbols (CR-BENCH-JUNCTION-SYMBOLS, my ruling). The junction pads are numbered by pin name (Task 2), and the brief has
   `PIN_NUMBERS` number the pins as themselves. No stock symbol has pins numbered GND, NODE, T and so on, and the copied symbols
   test refuses a drawn pin that its symbol lacks. So `junction-symbols.ts` generates `h7_seed_bench.kicad_sym` from the installed
   `Connector_Generic:Conn_01x0N`, replacing only the names and numbers, and a test compares it byte for byte. `kicad-cli sym
   export svg` loads all eight symbols.
2. The pin 21 budget and the pin 38 pull-up trace read loads off the pots and buttons, which are now off the board. They run on
   the rig: the all-pots rig for pin 21, the all-buttons rig for pin 38. Both now refuse a network that holds a junction without
   its wired part (`requireWiredPart`), so the bare board cannot pass silently. A negative control for each is added. The pin 21
   roles gain six "junction pad" rows at 0 A, and the figures are unchanged.
3. The "copied population sweep" (64 combinations × 2 configurations) is not repeated in the junctions test. It stays in
   `h7-seed-bench.test.ts` on the new ids and passes. The junctions test header says where it is.

Concerns

- Open for Task 5: `board.ts` still exports one `PROJECT_SYMBOL_LIBRARY` (h7-platform), and `tools/draught/draw-intent.ts` reads
  only that export. Drawing the bench's pages needs the junction symbol library named as well, which is a tooling change.
- The off-board parts have no designators, because they are not on the board. If the wiring notes (Task 12) need references for
  them, that is a separate decision.

Fix round 1 (review task-3-review.md)

1. Important 1: the pad nets and the off-board wiring are now pinned to written-out tables. The new file is
   `tests/circuits/h7-seed-bench-wiring.test.ts`.
   - `PAD_NETS` gives all 16 junctions' pad-to-board-net maps in pad order. Each control POSn is GND→GND, NODE→panel_POSn_NODE,
     VREF→VREF_A, BTN→panel_POSn_BTN. The table also covers IN L, IN R (with TN on bypass_IN_TIP_L), OUT L, OUT R, EXP (with RN),
     MIDI OUT, MIDI IN, 9V, FSW1 and FSW2.
   - `WIRING` gives every item's part id and pin-to-pad wiring for each fit. The controls follow spec ruling 3: pot
     {ccw: GND, wiper: NODE, cw: VREF} and button {1: NODE, 2: BTN}. The jacks are wired by identity, the DC jack is
     {1: GND, 2: +9V} and each footswitch is {1: SW, 2: GND}.
   - Both tables are typed from the spec and the fork's nets, not derived from JUNCTIONS or OFF_BOARD. Each is compared as JSON,
     which also checks pad order.
   - Negative controls:
     - IN L with T/S pads swapped and the wiring swapped to match is caught by the table test, on both the pads and the
       wiring. The same test asserts that `benchDifferences` alone passes this swap: that is the gap the review found, now
       shown and covered.
     - POS1 with GND/VREF swapped and the pot wired ccw to VREF and cw to GND is caught the same way.
2. kicad-cli symbol load: added `kicad-cli loads the library and exports each of the eight junction symbols, with no error` to
   `tests/circuits/h7-seed-bench-junctions.test.ts`. It runs `KICAD_CLI sym export svg -o <tmp> h7_seed_bench.kicad_sym` and
   requires exit 0 with empty stderr. It also requires exactly 8 SVGs, one non-empty `<name>_unit1.svg` per JUNCTION_SYMBOLS
   entry. If kicad-cli does not run, the test throws rather than skips.

Commands and output:

    bun run typecheck
    $ tsc --noEmit                      (clean)

    bun test tests/circuits/h7-seed-bench-wiring.test.ts tests/circuits/h7-seed-bench-junctions.test.ts
     12 pass, 0 fail, 634 expect() calls, 2 files

    bun test tests/circuits/h7-seed-bench
     435 pass, 0 fail, 19 files

Not addressed in this round, because they were not asked for: Minor 1 (the pin 21 worst case on a button rig) and Minor 2.
