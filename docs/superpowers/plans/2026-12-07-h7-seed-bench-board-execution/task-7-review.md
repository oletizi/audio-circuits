Task 7 review: the bench board populated, the Seed pair and the bench layout data

Reviewer: task reviewer (independent of the implementer). Range: 9cb35e7c..a8d5decc (5f22b243, a8d5decc).
Read: the brief, the report, the whole non-board diff (all TypeScript, tests, JSON, Makefile, RECORD/REPLAY/replay.sh,
decisions.md, the netlist fixture), a sample of the .kicad_pcb, the plan (Global Constraints, Rulings, Tasks 8-10), the
spec (rulings 6-9, The layout), and the fork's heights.ts, sources.ts, net-classes.ts, seed.ts and clearances.ts at
62f46517.

Checks I ran (none edits a tracked file; the tree is unchanged but for the owner's dirty prototype .kicad_pro):
- `bun test tests/circuits/h7-seed-bench-seed.test.ts tests/circuits/h7-seed-bench-board.test.ts`: 20 pass, 0 fail.
- `board-settings.ts` re-run on the pages' project file taken from 9cb35e7c (sha256 b114d7ad...): output sha256
  974f3f02...eb8ec, equal to the committed `.kicad_pro` and to replay.sh's ROOT_PRO.
- The committed bench `.kicad_pro` against the box's at HEAD: differs only in `meta.filename` (the RECORD's claim holds).
- All fourteen `.kicad_sch` sha256s on disk are the ones RECORD.md lists; no `.kicad_sch`, `docs/schematic/verdicts.md`,
  `docs/known-gaps.md` or box-version path is in the diff; `git diff --quiet 62f46517 HEAD -- <the four box paths>` exits 0.
- No import of, or read from, `circuits/h7-seed-prototype`, `drafted/h7-seed-prototype` or `docs/h7-seed-prototype` in the
  new files (the box is named only in comments and provenance strings). No `any`, no `@ts-ignore`, no `as` other than
  `as const`. Largest new file 197 lines. Relative `.ts` imports throughout.
- `kicad-cli sch export netlist` run three times: each export equals `tests/fixtures/h7-seed-bench.net` once the date and
  source lines are set aside, so the two reordered multi-unit tstamp lists are deterministic, not a flaky export.
- Every PART_HEIGHTS entry the bench shares with the fork is byte-identical to the fork's (three lines per entry
  compared); the two OPEN entries copied from the fork are identical; `sources.ts` differs from the fork's registry only
  in `samtec-tsw` (the re-fetch); `POWER_NETS` equals the fork's list.
- Footprints on the board: 319, all on F.Cu; `MountingHole_3.2mm_M3` and `TestPoint_Loop_D2.50mm_Drill1.0mm` exist on disk;
  `PinSocket_1x20_P2.54mm_Vertical` pads 1, 2, 20 at (0,0), (0,2.54), (0,48.26) on disk, as `SOCKET_FP` says.
- The box's owner pair at 9b6bc524 read back from its board: J at (80.137, 71.983054, 90) and (31.877, 56.743054, -90), both
  B.Cu, which the Review Focus 3 test transcribes correctly.

---------------------------------------------------------------------------------------------------------------------
VERDICT 1: SPEC COMPLIANCE (against the brief) - ✅ with one recorded deviation

| Brief item | Result |
| --- | --- |
| `.kicad_pro` with fab standard and Power net classes | ✅ amended (controller ruling), written by `repair/tools/board-settings.ts` from `tools/pcb/fab-standard.ts`; replay.sh carries PAGES_PRO and ROOT_PRO; RECORD.md states the change came after the owner's verdict and is not covered by it |
| `.kicad_pcb` populated by `make pcb-update` | ✅ 319 footprints, 824 netted pads; model check and uncapped netlist comparison clean (⚠️ that `make pcb-update` itself produced the bytes cannot be verified from the diff; the tests hold the result) |
| `fp-lib-table` naming `h7_seed_bench` | ✅ already present and unchanged |
| `pcb-board.json` keys | ✅ all ten keys; `pourSubject` uses the board's net names (see Concern 1: correct on the merits) |
| `Makefile`, `model-partition.json` | ✅ (partition held byte-equal to a fresh generation by a test) |
| `seed.ts` transcribed with citations, not imported | ✅ (split into `seed-model.ts` + `seed.ts`; every SM/SOL line cited was checked and says what it is cited for) |
| `seat.ts`, `BENCH_SEATED = { 8.52, 6.55, source }` | ✅ derived, not typed |
| `heights.ts`: every footprint, copied with source, plus junctions, test pads and loops | ⚠️ partial by necessity: every shared THT entry copied verbatim; junctions fetched; test pads recorded; but the loops and 15 SMD footprints are OPEN (with the fork's two), refused rather than defaulted - correct under the binding rule, a blocker for Task 10 (Important I-1) |
| `volumes.ts`, three volumes permitting J1 and J2 only | ✅ |
| `layout-data.ts`, `benchLayoutData(j1)` with `BENCH_FRAME` | ✅ checks the pair first |
| `model-boards.ts` as the box's shape, `{ bench: every ref }`, board-only M3 hole | ✅ |
| `benchSocketPoses`, `checkBenchSocketPair` per interface | ✅ (one refusal does not name the pads: Minor m-2) |
| The nine named tests | ✅ all present by name, all pass |
| RED recorded | ✅ (module-not-found RED, the usual form for new files) |
| CR-BENCH-FRAME and CR-BENCH-SEED-HANDEDNESS with the derivation step by step | ✅ derivation checked below and correct |
| Box untouched; sheet bytes unchanged; verdicts.md and known-gaps.md untouched | ✅ measured |
| Physical figures cite fetched sources | ✅ every new figure cites; ⚠️ the TSW re-fetch (sha256 3a5770b1...) and the Mill-Max/FFSD/USB-C documents cannot be verified from the diff |

---------------------------------------------------------------------------------------------------------------------
VERDICT 2: TASK QUALITY - no Critical; one Important; Minors

CRITICAL: none.

IMPORTANT

I-1. The heights gate of Task 10 cannot pass on this data, and the plan has no step that closes it.
`circuits/h7-seed-bench/layout/heights.ts:146-172` (SMD_NOT_READ, OPEN_HEIGHTS) and `tools/pcb/height-check.ts:116-121, 153-157`.
`heightsFit` walks every body on the board (fitted or not: the spec keeps "the unfitted parts' reserved space"), turns
every OPEN footprint into an `open` finding, and `heightVerdict` returns `refused` while any finding is open. On the
committed board the OPEN footprints cover about 218 of 319 parts: 98 `R_Axial_DIN0207` and 33 `C_Disc_D5.0mm` (the fork's two
open entries), 4 ground loops, and 83 surface-mount bodies across the 15 SMD footprints. The concrete failure: Task 10 Step 3
shows a candidate "only when every check passes: ... heights", and CR-BENCH-OUTLINE-SEARCH's "succeed" is a pass verdict, so
as written the size search runs every 5 mm step to 406.4 mm and refuses, after hours of engine runs, without any candidate
being showable.
Judgement on whether Task 7 should have closed them: the implementer was right not to give any of them a figure (binding
rule: refused, never defaulted), and the brief's "each copied with its source from the fork's heights" did not anticipate
footprints the fork never recorded. But the brief did say "the entries for every footprint on the bench board ... plus ...
the loops", and part of the gap was closable in scope: the SMD ICs carry MPNs with data-sheet URLs already cited in
`circuits/h7-seed-bench/codec-footprints.ts:19-31` (PCM3060PWR TSSOP-28, TPS7A2433/SN74LVC1G34 SOT-23-5, TLV803E SOT-23-3,
AO3400A SOT-23, PMEG4005AEA SOD-323, SG-210STF, SN74LVC3G34 SSOP-8), and the fork's two open THT entries failed on a fetch
(an expired certificate, a page that did not load) that may now succeed. The rest (the 0603/0805/1206 passives, CP_Elec_4x5.8,
the ground loop) need a part chosen, which is a controller or owner decision, not an implementer's. The report files this as
concern 2 under "none blocks the task's deliverables"; it does not block Task 7, it blocks Task 10, and should have been raised
as that. Remedy for the controller: insert a step before Task 10's search (it need not be Task 7's fix round) that fetches the
closable heights and puts the part choices for the passives and the loop to whoever owns them.

MINOR

m-1. The Seed sockets' 0.6 tail bound is not "stricter, not looser" for the data. `heights.ts:35-38, 79-82`.
`below: trimmed(3.18, 0.6)` records the tails 0.6 past the underside. That is stricter for the builder (an extra trim step)
but looser for the recorded geometry: a builder who applies the general 1.4 trim, or none (1.58), puts the tails 0.8 to 0.98
further below the board than the data says. EC-LEAD-TRIM's 0.6 came from the enclosure (MC:102), whose premise is absent on
the bench. No bench check reads underside reach today, so nothing fails now; it becomes wrong data the moment a standoff
height or an underside clearance is judged. Either record 1.4 (the general trim) or carry the 0.6 trim into the bench's build
notes (Task 12) so the figure is a true instruction.

m-2. One refusal of `checkBenchSocketPair` does not name the pads' positions. `circuits/h7-seed-bench/layout/seed.ts:125-130`
(the face refusal) names only the sides; the brief says "Each refusal names the pads' positions". The internal
self-disagreement refusal (`seed.ts:166-169`) names J2's position only, which is acceptable for a defect message.

m-3. The board's own tests will break by design at Task 8 and need amending there. `tests/circuits/h7-seed-bench-board.test.ts:86`
(`footprints.map(ref)` equal to REFS) and `:174-180` (every board fpid listed in heights). Once MH1-MH4 are on the board,
both fail: the first is acknowledged in the comment, the second is not (`readBoardFootprints` includes board-only
footprints, and `MountingHole:MountingHole_3.2mm_M3` is in neither heights list). Filter `boardOnly` in the second, and
tell Task 8.

m-4. `drafted/h7-seed-bench/h7-seed-bench/RECORD.md:48-49` still says the `b114d7ad...` project file "is committed beside it",
which is no longer true of the bytes on disk; the paragraph after it corrects the record, so the stale clause reads as a
contradiction rather than a history. Past tense ("was committed beside it at the verdict") would fix it.

m-5. `volumes.ts:13-18` transcribes the box's `straightUsbPlugVolume` without saying that the box superseded it for the Seed
under the owner's G320 ("i can use a right-angle usb cable"; fork `layout/clearances.ts:157-163`). The brief asked for the
straight plug and, with the USB end flush with the board edge (CR-BENCH-SEED-POSE), the straight plug lies off the board, so
the choice costs nothing. But a reader of the bench source has no way to learn that an owner decision on this exact volume
exists. One sentence fixes it.

m-6. The DRC parity test pins `schematicParity.length` to exactly 199 (`h7-seed-bench-board.test.ts:127`). It is documented
as expected to fail at KiCad 10.0.9, and the uncapped netlist comparison is the real guard; noted only because a cap-sized
count is otherwise a number that changes for reasons unrelated to the board.

m-7. The 32 annular-width findings the report mentions (concern 6) are more than a KiCad quirk. `docs/standards/pcbway-fab-rules.md:71-80`:
the figure component holes must clear is 0.254 mm; the TO-92 and USB4085 pads at 0.15 fall below it, so they are a fab
question for Task 9 (criteria) and Task 11 (gerbers), not only a DRC-severity question. Not this task's to settle; forwarded.

---------------------------------------------------------------------------------------------------------------------
THE IMPLEMENTER'S CONCERNS, ON THEIR MERITS

1. pourSubject as board net names ("/GND", "Net-(U1-OUT)"). Correct. `tools/pcb/pour-pads.ts:95-115` matches the pads' board
net strings exactly; the literal "GND" and "3V3_PROTO" name no net on this hierarchical board, so the brief's literal would make
the pour measurement come back unavailable. The test (`h7-seed-bench-board.test.ts:63-71`) binds the strings to the model's own
pairing (`netCorrespondence`), so if a renumbering changes the auto-name the test fails rather than the measurement going
quiet. Recorded as an implementer's note in decisions.md. Accept.

2. OPEN heights. See I-1: correct not to default; the consequence is a Task 10 blocker that needs a scheduled closure.

3. The 0.6 tail trim. See m-1: the characterisation "stricter, not looser" is half right.

4. 1.97 over 1.969. Accept: the deeper figure is the conservative one, and 6.55 follows exactly.

5. `pcb-board.json` names `board-geometry.ts` (Task 8's) and a `LAYOUT_DATA_SOURCE` not yet exported. Accept: the brief
required the keys; the readers refuse by name until Task 8; nothing in the suite or `make check` loads them for this board.

6. Annular width. See m-7.

7. Out of scope items. Accept.

The four files beyond the brief:
- `seed-model.ts`: needed to break a seat.ts/seed.ts import cycle; contents re-read from SM and SOL by line (I checked every
  cited line: SM:58-60 frame, :64 board, :65 pins, :66 USB, :67 debug header, :68 bottom side, :69 insulator, :89-91 pin 1;
  SOL:1-4, :116, :216-220, :299-303, :467). Accept.
- `pose.ts`: the KiCad pose rule, transcribed because the bench may not import the box. Verified for the top face against the
  library footprint's pad coordinates; the test holds it at all four rotations. Accept.
- `sources.ts`: `cite()` refuses an unknown document id, which is what makes "every figure cites a fetched source" checkable.
  The copied entries are the fork's byte for byte except `samtec-tsw`, whose entry now names the 2026-12-08 re-fetch; the
  copied pin-header entries' figures (2.54 / 5.84 / 2.54) agree with the re-fetch as the report quotes it. Accept.
- `net-classes.ts`: the Power list the `.kicad_pro` patterns come from; equal to the fork's; the test measures the assignment
  through pcbnew's survey. Accept.
None of the four is speculative; each is the no-import constraint's direct cost.

The handedness derivation (decisions.md, CR-BENCH-SEED-HANDEDNESS), checked step by step:
1. Contract: `circuits/h7-platform/socket-pads.ts:1-3` ("J_MOD_A pad n is contract pin n and J_MOD_B pad n is contract pin n + 20")
   and `circuits/h7-seed-bench/blocks/seed.ts:4-5, 25-26` (J1 = socket a, J2 = socket b). Correct.
2. Model frame and pin rows: SM:59-60 (x across, y from the USB end, z up, chips on +z), SM:65 (first pin 1.429, rows at x 1.409
   and 16.649). Pin 40 at (1.409, 1.429) follows from 21-40 running back. Correct.
3. Pin 1's row: SM:89-91 (chip side up, USB end left, "1" bottom-left, "40" top-left). Independently, SM:70 and SOL:3 put the
   square-pad strip at x 15.379..17.919, and the frame is right-handed, so seen from +z with +y to the right, +x points down the
   page and the larger-x row is the lower one: the two sources agree. Correct.
4. Chip side up on the top face: the view from above is the chip-side view, no flip. Pin 1 to pin 20 points right; pin 40 is
   directly above pin 1. Correct.
5. Right to up is a counter-clockwise quarter turn as seen. On a y-down screen, (a, b) turned visually counter-clockwise is
   (b, -a): (1, 0) goes to (0, -1), which is up. Correct, and it is what `frame()` computes (`seed.ts:84`).
6. Model frame right-handed, KiCad (x, y-down, z-up) left-handed; a chip-side-up placement is a proper rotation physically and a
   reflection on the screen. Checked: `benchSeedToBoard` sends model +y to `along` and model +x to `-across`; with `across`
   counter-clockwise of `along` as seen, model +y is counter-clockwise of model +x as seen from above, so model x cross y points up
   out of the board, which is model +z. Proper. Correct.
7. The box case is the mirror, clockwise: the fork's `seed.ts:153` has `across: (-along.y, along.x)`; the owner's pads at
   9b6bc524 put J1 running -x with J2's row at -y (screen up), left to up being clockwise as seen. Correct.
The conclusion (counter-clockwise) agrees with the plan's ruling 11, reached from the photographs and the STEP solids rather
than from the plan. The tests are not circular on the point that matters: the "quarter turn counter-clockwise" test hard-codes
the expected coordinates (J2 pad 1 at (58.26, 34.76) for J1 at (10, 50, 90)), and the Review Focus 3 test uses the owner's
real pads, so a sign flip in `frame()` (which would carry `benchSocketPoses` and `benchSeedToBoard` with it and keep the
contract test green) fails both.

The regenerated netlist fixture `tests/fixtures/h7-seed-bench.net`: the diff is the date line, `(class "Default")` to
`(class "Power,Default")` on exactly the 16 Power nets, and two multi-unit `tstamps` lists reordered. Components, nodes and net
names are unchanged. Three fresh exports each equal the fixture, so the reordering is stable for these project bytes, not a
nondeterministic export that would make `netlist-agrees` flap. RECORD.md states that the fixture reverts with the board settings
if the owner rejects them. Accept.

Cannot verify from the diff:
- ⚠️ The Samtec TSW re-fetch (sha256 3a5770b1...96e71bc, lead style -07 A 10.92 / B 2.54 / C 5.84): no copy of the PDF is
  committed, so the figures rest on the report.
- ⚠️ The full replay into a fresh directory (copperhead and akcli steps); I reproduced only step 5 (board-settings), which
  reaches ROOT_PRO.
- ⚠️ The full-suite counts (4999 pass / 16 known fail) and `make check` (only the three .vrt failures): not re-run, per
  instruction.
- ⚠️ That the `.kicad_pcb` bytes are `make pcb-update`'s output on the named empty fixture, rather than a hand-assembled board;
  the board-against-model, netlist-comparison and partition tests hold its content either way.
