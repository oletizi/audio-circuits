Fork of the h7 Seed prototype model

Fork sha: `62f46517e8093e3b5d06081dac45eee3868fcfa8`. `circuits/h7-seed-prototype/` last changed at `7719dd00`; the check
`git diff --quiet 62f46517 HEAD -- circuits/h7-seed-prototype` exits 0 on the commit that made this fork, so the files below
were copied from the fork point and from nothing newer (`git show 62f46517:<path>`).

Rulings: `docs/h7-seed-bench/decisions.md` (CR-BENCH-FORK, CR-BENCH-FORK-SNAPSHOT, CR-BENCH-REGISTRIES).

Files copied (model, 28 `.ts`)

Every `.ts` under `circuits/h7-seed-prototype/` and `blocks/` except `layout/`: `board.ts`, `bypass-drive.ts`,
`codec-footprints.ts`, `codec-supplies.ts`, `designators.ts`, `footprint-library.ts`, `footprints.ts`, `input-paths.ts`,
`levels.ts`, `manifest.ts`, `nodal.ts`, `output-paths.ts`, `overdrive.ts`, `panel-io-figures.ts`, `parts.ts`, `pin21.ts`,
`pin38.ts`, `population.ts`, `supplies.ts`, `symbol-pin-tables.ts`, and `blocks/{audio-in,audio-out,bypass,codec-path,io,panel,power,seed}.ts`.

None of them imported `layout/`, so no import was dropped. Renamed: `h7SeedPrototype` to `h7SeedBench`,
`H7_SEED_PROTOTYPE_LIBRARY` to `H7_SEED_BENCH_LIBRARY`, the library nickname `h7_seed_prototype` to `h7_seed_bench`, module
comments naming the prototype board to "h7 Seed bench board", and the paths `circuits/h7-seed-prototype/` and
`tests/circuits/h7-seed-prototype-` in comments and refusal messages to the bench's. A citation of
`docs/h7-seed-prototype/...` in a comment stays: it says where a figure or ruling came from, and nothing reads it.

Files copied (footprints)

`footprints.pretty/Potentiometer_Bourns_PTV09A-6_Single_Vertical.kicad_mod` and
`footprints.pretty/BarrelJack_CUI_PJ-057AH_Horizontal.kicad_mod`, byte for byte, under the nickname `h7_seed_bench`
(`parts.ts` fpids renamed). The copied population and footprint tests resolved them against the bench's own copy until Task 3
moved both parts off the board and deleted both files (below).

Files not copied

- `layout/` (25 files): box-only. Nothing outside it imports it.
- `footprints.pretty/MountingHole_3.2mm_M3_Washer7.0mm.kicad_mod` and `MouseBite_Tab_2x5_NPTH_D0.6mm_P1.15mm_Gap1.6mm.kicad_mod`:
  nothing in the bench model uses them (CR-BENCH-FORK).

Tests: the 31 `tests/circuits/h7-seed-prototype*` files

Copied as `tests/circuits/h7-seed-bench-<name>.test.ts`, all against the bench's own model (13). Per-file pass counts are the
original's, then the bench's, at the fork:

- `audio-in` 52 / 52; `bypass` 16 / 16; `codec-path` 13 / 13; `footprints` 3 / 3; `nodal` 8 / 8; `parts` 99 / 99; `pin21` 8 / 8;
  `population` 15 / 15; `power` 18 / 18: copied whole.
- `audio-out` 44 / 43: the polarity test is not copied, because it reads `docs/h7-seed-prototype/firmware-notes.md`.
- `panel-io` 80 / 79: the test that each cited ruling is a heading in `docs/h7-seed-prototype/decisions.md` is not copied.
- `parts` kept all 99 by changing its ruling-heading assertions to check that the ruling is named, not that the prototype's
  decisions file holds the heading. This is a change of assertion, and it is the one place a copied test is weaker than its
  original.
- `symbols` 18 / 16: the two connectivity-fixture tests are not copied (the fixture is a capture of the prototype's pin sets
  at 60840b49). At the fork point `tests/circuits/h7-seed-bench-fork-point.test.ts` pins the whole fitted network instead.
- `h7-seed-prototype.test.ts` to `h7-seed-bench.test.ts` 30 / 29: the test that `boards/h7-seed-prototype` declares this
  module is not copied; the bench's board directory arrives with its own task and its own declaration test.

Not copied (17 tests and one helper):

- Import `layout/`, which is box-only: `board-depth`, `control-clearances`, `control-poses`, `footprint-geometry`, `geometry`,
  `hung-leads`, `intent`, `layout-data`, `mech`, `owner-placement`, `panel`, `tall-parts`, `usb-right-angle`, and `drc-rules`
  (also reads the committed board).
- Read the committed board or its project directory under `drafted/h7-seed-prototype/`: `board`, `geometry`, `intent`,
  `drc-rules`, `owner-placement`, `tall-parts`.
- Run scripts under `docs/h7-seed-prototype/`: `depth-records`.
- Read committed sheets: `page-notes`.
- `h7-seed-prototype-connectivity.ts`: a helper whose only copied consumer was the two symbols tests above.

`tests/fixtures/h7-seed-prototype.net` and `tests/fixtures/h7-seed-prototype-connectivity.json` are not copied.

New in the bench

- `equivalence.ts`: `canonicalNetwork`, the canonical form.
- `fork/snapshot.ts`: writes the pins.
- `tests/fixtures/h7-seed-bench/fork-point/{seed-default,board-codec}-{pot,button}.json` and `designators.json`.
- `tests/circuits/h7-seed-bench-fork-point.test.ts` and `tests/circuits/h7-seed-bench-isolation.test.ts`.

The snapshot command

Run from the repository root, with the circuit directory taken by path so the bench's code never imports the box version:

    bun circuits/h7-seed-bench/fork/snapshot.ts circuits/h7-seed-prototype tests/fixtures/h7-seed-bench/fork-point

After plan Task 3: the rig, not the bench, equals the fork point

Task 3 moved the controls, footswitches and jacks off the board and wired them to junctions, and deleted the forked PTV09A-6 and
PJ-057AH footprints (CR-BENCH-JUNCTION-IDS, CR-BENCH-PIN-NAMES, CR-BENCH-NOT-CARRIED, CR-BENCH-OFF-BOARD-PARTS in
`docs/h7-seed-bench/decisions.md`). From then on the bench's own fitted networks differ from the snapshots on purpose, and the
Task 1 test that held them equal is gone. What is compared to the snapshots is the rig (`rig.ts`: the board plus each off-board
part wired to its junction), by `benchDifferences` (`equivalence.ts`) in `tests/circuits/h7-seed-bench-equivalence.test.ts`: it
must be empty in all four snapshots, with the sixteen junctions exempt as bench-only, the four footswitch-lead connectors as not
carried (`NOT_CARRIED`), and every other difference named in `NAMED_DIFFERENCES`, which is empty. `designators.json` is held against
the bench's `DESIGNATORS` (kept parts keep theirs, the retired ones are not reused, the junctions are J22-J37) in
`integration/circuits/h7-seed-bench-junctions.test.ts`. The copied tests that named an off-board part (`bypass`, `panel-io`, `parts`,
`pin21`, `power`, `symbols`, `h7-seed-bench`) are changed to the junction ids, and the checks that read a load off an off-board part
(the pin 21 budget, the pin 38 pull-up trace) run on the rig.

The board codec's path is not carried (G343)

The owner's decision G343 (docs/known-gaps.md, 2026-12-11) leaves the board codec's path off the bench board: the 90 parts
the bench's manifest named CODEC_PATH_IDS at commit `79604731` (the six blocks codec, codec_sup, sai_iso, adc_drv, supply and
diff: U8-U16, Q2, D7, C36-C71, R47-R82, and the test pads TP24-TP30), and the board-codec configuration that fitted them.
That is a NAMED circuit difference from the fork point (spec anti-goal 2), recorded here and in `docs/h7-seed-bench/decisions.md`
CR-BENCH-G343:

- `blocks/codec-path.ts` is deleted, and `board.ts` no longer includes the six blocks. The shared blocks in
  `circuits/h7-platform/` are unchanged; the box version still includes them.
- The board-codec configuration is gone from `manifest.ts` and `population.ts` (ruling R37a). The bench is tested in
  seed-default only.
- The four audio selectors J8-J11 and the bias resistors R15, R24, R32 and R40 stay, as the prototype has them (R37b). Each
  selector's codec position now reaches only its bias resistor.
- The Seed's SAI pins 32-35 (J2 pads 12-15) are socket-only nets, as USB_EN_N is (R37c). No header was added.
- Designators keep their gaps (R37d). Block ports that no longer cross a block boundary are pruned (R37e).
- The fork point's `board-codec-*.json` snapshots stay under `tests/fixtures/h7-seed-bench/fork-point/` as the fork
  point's record and are never edited; the equivalence test compares seed-default only and says why.

WHEN THE SMD VERSION RESUMES: RE-ADD THE CODEC PATH. The box version (`circuits/h7-seed-prototype/`) still carries it and
is untouched by G343. A carry-across from the bench to the SMD version must NOT carry this removal: the board codec's path
is tested only on the SMD version (G343's stated cost), so the six blocks, the board-codec configuration and the codec's
footprints stay in the SMD version as the box version has them. A diff of the bench against the fork point shows the
removal; it is the one difference here that goes the other way (R37j).

Carrying a change across to the SMD version

The SMD version is the prototype's own direction (`circuits/h7-seed-prototype/`), and nothing here shares code with it. A
change made there after the fork is carried across by a diff against the fork point:

    git diff 62f46517 HEAD -- circuits/h7-seed-prototype

applied by hand to the bench's files, which differ from the prototype's by the renames above and by the changes the later tasks
make (panel parts off the board, junctions, test points). After a carry-across, re-run the snapshot command against the
prototype's directory and look at the diff of the pins: that diff is the circuit change, named.
