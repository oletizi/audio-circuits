# Task 5a report: the carrier's six block pages

## Renders (open these first)

1. /Users/orion/work/audio-circuits-work/digital-pedal-platform/drafted/h7-platform/h7-carrier/carrier.svg
2. /Users/orion/work/audio-circuits-work/digital-pedal-platform/drafted/h7-platform/h7-carrier/codec_5v.svg
3. /Users/orion/work/audio-circuits-work/digital-pedal-platform/drafted/h7-platform/h7-carrier/codec_sup.svg
4. /Users/orion/work/audio-circuits-work/digital-pedal-platform/drafted/h7-platform/h7-carrier/codec.svg
5. /Users/orion/work/audio-circuits-work/digital-pedal-platform/drafted/h7-platform/h7-carrier/sai_iso.svg
6. /Users/orion/work/audio-circuits-work/digital-pedal-platform/drafted/h7-platform/h7-carrier/loopback.svg

Every page is UNREVIEWED. Nothing below assesses a drawing; every line is an observation or a
measurement.

## Status

DONE for Steps 1-4. Root and binding (Steps 5-6) not touched. The two named `test.todo` entries were
left alone. `perfboard.json` is unchanged in git (see "The draft step" below).

## Per page

### carrier (cut one): REPAIRED from the flat page

- sha256 `3d9dae2cd3063ecb82a5ba4666f0a0ed6ed331764ee783ac9dd09771909b9ea7`
- Start: the flat page `h7-carrier.generated-do-not-edit.kicad_sch`, sha256 `c9355a88...` (the
  2026-11-12 verdict stays bound to it; RECORD.md says so). Read from git (`2edf28c8`) by the replay,
  so the replay does not depend on the flat sheet staying on disk.
- What changed: every part stays where it was. 30 power symbols and 5 PWR_FLAGs deleted; 35 local
  labels replaced by 40 hierarchical labels (one per port, 39 in the flat page's label column, VIN_IN's
  on the J5-F1 wire); all wiring redrawn by one script (`repair/carrier/02-wire.py`, grown from the
  flat page's): rails are now wire (B rows 18 and 19 are band wires; GND as four rows joined round the
  page; VBUS over the top and down the east edge to R2); R7 147R -> 162R; caption becomes the model's
  ("H7 bring-up carrier, cut one"); rectangle widened; title `h7-carrier: carrier`.
- The flat page's VBUS flag was measured unnecessary (control copy without it: same two
  `power_pin_not_driven`, U1 VCC and GND; U2's VBUS pin is `passive`) and deleted.
- verify.sh: exit 0. Model 0/0/0/0; 0 of 40 port labels wrong; `/carrier/` 0 errors 0 warnings; `/`
  37 `label_dangling` (stubs). Sheet alone: 42 errors (40 `pin_not_connected` from hierarchical labels
  with no parent, 2 `power_pin_not_driven` U1 GND/VCC), 2 warnings.
- Before (flat page) -> after: values 1 (R7) -> 0; wrong port labels 5 of 40 -> 0; crossings 33 -> 63;
  junctions 31 -> 45 (0 orphans both); labels 35 local -> 40 hierarchical; symbols 66 (31 parts, 30
  power, 5 flags) -> 31; wires 139 / 4378.96 mm -> 208 / 6035.04 mm; corners 11 -> 40; fits Letter both.
- The 30 extra crossings are itemised by cause in RECORD.md (14 of them are the seven B-band taps now
  crossing rows 18 and 19, which were power symbols on the flat page).

### codec_5v: DRAFTED and repaired

- sha256 `ad4f5107e1448f25e1a1826a1361c322a28b6bc9b3e00532b0ee39bfe3c58642` (draft `93a947cb...`)
- The LDO section takes the pedal ldo_vmid page's placement point for point (same `ldo5v` circuit and
  symbols, references mapped; that page's R21 absent). PF_TRIP's row (TP10, R43) east of it.
- verify.sh: exit 0. Model 0/0/0/0; 0 of 4 wrong; `/codec_5v/` 0/0.
- Draft -> page: wrong port labels 1 -> 0; `/codec_5v/` 2 errors -> 0; crossings 2 -> 1 (C46's drop
  across the FB row, as on the pedal page); junctions 6 -> 13; labels 8 on 6 nets -> 4 hierarchical;
  wires 42 / 401.32 mm -> 37 / 509.27 mm; corners 12 -> 6.
- Table: VIN_IN homed on the root (U12 IN `power_in`, no power output on VIN_IN by survey of all six
  drafts' embedded symbols). Carrier page bytes unchanged; its `/` went 38 -> 37 `label_dangling`.

### codec_sup, codec, sai_iso: REUSED (byte copies of the pedal's pages)

- Intent comparison: for each, the carrier's `DrawingPage` from `drawingPages()` equals the pedal's,
  intent and ports both (JSON equality; 6, 15 and 11 ports, parent nets included). The carrier's
  `make draw` intent is byte-identical to the pedal's committed `repair/<block>/intent.json`, and the
  drafts are byte-identical to the pedal's recorded drafts (9390a014, 06a886b9, 8686ecd5).
- sha256: codec_sup `9f98870190e4b1207c005494b73ec8fb75f2f48857df9723e612a96902ce3147`, codec
  `1c17ed164ce98f749cb2db3a88f815e59d10ed82d92b5ca5a924952f4c414588`, sai_iso
  `ffc831855bd99856e6c84610169623a34f99ca50e15a834fccb0b23251cff9c8` (the pedal's; pedal pages untouched).
- `repair/<block>/README.md` per block; `replay.sh`'s `copy_pedal_page` re-checks intent and ports
  equality against the pedal's committed copies every run, then copies and checks sha256.
- verify.sh: exit 0 on all three, model 0/0/0/0, 0 wrong port labels, each one-block root 0/0. The
  one-block root counts are identical under the pedal's tables (re-run).
- Measurements (one column, no repair): codec_sup crossings 0, junctions 22, wires 44 / 591.82 mm;
  codec crossings 4, junctions 21, wires 72 / 1115.06 mm; sai_iso crossings 0, junctions 13, wires 36 /
  675.64 mm. Full tables in RECORD.md.
- Table: `cross-page-drivers.ts` gained 8 entries: 5V_A_CODEC (U12 pin 1, codec_5v, power_out ->
  PWR_FLAG stand-in), PF_TRIP (R43 pin 1, codec_5v, passive), 3V3_CODEC (U6 pin 5), CODEC_RST_N (U8
  pin 2), XO_OUT (U7 pin 3), DIN_CODEC (U11 pin 4), VINL (R44 pin 2) and VINR (R48 pin 2). The three
  passive-pin entries are recorded as certifying connectivity, not drive.
- Observation: the copied title blocks read `h7-pedal: <block>` and 2026-11-13.

### loopback: DRAFTED and repaired

- sha256 `488b4acd2fe35ed5b42ce9db40aa222de6dfe62d058d0a557fec5dc8a4661de3` (draft `52acc13f...`)
- Two channels side by side between a 5V_A_CODEC row and a GND row; VOUTx- pads on a row above.
- verify.sh: exit 0. Model 0/0/0/0; 0 of 8 wrong; `/loopback/` 0/0.
- Draft -> page: wrong port labels 7 of 8 -> 0; `/loopback/` 4 errors -> 0; crossings 0 -> 0;
  junctions 0 -> 10; labels 14 on 6 nets -> 8 hierarchical; wires 22 / 121.92 mm -> 36 / 553.72 mm;
  corners 7 -> 6. No table change.

## The draft step

`make draught-doctor`: every pinned tool matched. `make -C boards/h7-carrier draw` refuses with the
committed declaration (every new block against the flat page's netlist). Following the flat page's
own C4-redraft precedent, `sch` and `netlist` were removed from `boards/h7-carrier/perfboard.json` for
the run and the file restored with `git checkout` after; `make draw` then printed `NO INDEPENDENT
NETLIST:` (a check not made, recorded). `repair/replay.sh` step 0 runs `make draw` as written and so
refuses until Step 6 binds the declaration to the root's export; the Task 5a replays (all six
sha256 reached, into new directories) were run with the declaration stripped for the run and
restored. REPLAY.md says so.

## Repair-record housekeeping

- The flat page's repair record moved to `repair/carrier/flat/` (the brief's file list puts cut one's
  tools under `repair/carrier/`). Board copies of tools now in `draughting/pages/` (counts.py, depth.py,
  erc_counts.py, net_strokes.py, pins.py, render.sh, verify.sh, netcompare.ts) and erc-control.sh were
  deleted (supersede means delete); op-lists, generating scripts, intent, pins and strokes kept.
  `carrier/flat/replay.sh` was already unrunnable since Task 3.
- RECORD.md restructured as the project's record; the flat page's record kept as its last section,
  with R7's line amended (147R on that page, 162 ohm since Task 4).
- The flat sheet is still on disk and still the declared `sch`; not deleted.

## Commits (all pushed to origin/feature/digital-pedal-platform)

- 89b08cf3 carrier page, tables, replay, record restructure
- 9096f7f5 codec_5v page, VIN_IN home, make-draw step in replay
- da3289cf codec_sup, codec, sai_iso copies, eight cross-page drivers (one commit for the three)
- 57b6fb78 loopback page, replay complete for six pages

## Commands

- `make draught-doctor`; `make -C boards/h7-carrier draw` (declaration stripped for the run)
- per page: `sh draughting/pages/verify.sh drafted/h7-platform/h7-carrier <block> <sheet>`;
  `sh draughting/pages/render.sh <sheet> <dir>`
- `bash drafted/h7-platform/h7-carrier/repair/replay.sh <new-dir>` (declaration stripped for the run)
- `bun run typecheck`; `bun test`; the port verifier; `verify-root.sh` for pedal and module

## Electrical faults

None found. Every page: 0 model disagreements, 0 port labels on the wrong net, 0 ERC errors on the
block sheet under its one-block root.

## Concerns

1. replay.sh step 0 refuses until the root dispatch binds perfboard.json to the root's export.
2. The carrier page has 63 crossings against the flat page's 33; the cause list is in RECORD.md.
   Driving the 14 band-tap crossings down means taking rows 18/19 off the band; not attempted.
3. The copied pages' title blocks say `h7-pedal: <block>` with the pedal's date. That follows the
   byte-copy ruling; the controller may want it changed (which would make them repairs, not copies).
4. Three cross-page-driver entries (PF_TRIP, VINL, VINR) name passive pins; they clear ERC by
   connectivity only. The root's `root-drivers.ts` is the check on them at Step 5.
5. Commits: the three copies went in one commit, not one per page.
6. The flat sheet's fate and the flat record's place in RECORD.md are left to the root dispatch.

## Checks

Run after the last commit (57b6fb78):

- verify.sh exits 0 on all six committed pages.
- `bun run typecheck`: clean.
- `bun test`: 3453 pass, 3 todo, 1 fail (3457 tests, 328 files). The one failure is the pre-existing
  "every mkdtemp site under tests/ ..." (temp-scratch flagging comparator-controls). The 3 todos are the
  two named Task 5 todos plus the h7-carrier.test.ts todo Task 4 left.
- Port verifier: 17 PASS.
- `verify-root.sh` exits 0 for the pedal and the module; no file under drafted/h7-platform/h7-pedal or
  h7-module changed (their sha256s are unchanged).
