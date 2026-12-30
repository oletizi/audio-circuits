# h7-seed-stack-audio-in: the h7 Seed stack's audio_in board, drawn one page per block

The circuit: `circuits/h7-seed-stack/drawing/audio-in.ts` (`h7SeedStackAudioIn()`, the stack's audio_in board as drawn, with
`DESIGNATORS`, `PIN_NUMBERS`, `PAGE_NOTES`, `drawingPages()` and `PROJECT_SYMBOL_LIBRARIES = []`), two `include()`d blocks:
`audio_in` (the bench's audio_in block) and `bus` (the stack header, J38 and J39). Model-authoritative (`TOOLING.md` step 0):
every page is derived from the model. The board is `boards/h7-seed-stack-audio-in/perfboard.json`, kind `pcb`; its `sch` is the root,
`h7-seed-stack-audio-in.kicad_sch`, and its `netlist` the root's export, `tests/fixtures/h7-seed-stack-audio-in.net`. h7 Seed stack plan 2, Task 4
(`docs/superpowers/plans/2026-12-12-h7-seed-stack-2-schematics.md`).

The project is drawn under design change C3 (`TOOLING.md`, "Multi-page drawing"): one sheet per block, each block's ports
drawn as hierarchical labels, and a root sheet joining them. `kicad-cli`'s export of the root is the evidence of how the
pages connect (`tests/circuits/h7-seed-stack-audio-in.test.ts`, the round-trip test's `h7-seed-stack-audio-in` entry, and
`sh draughting/pages/verify-root.sh drafted/h7-seed-stack/h7-seed-stack-audio-in`). Each block page is checked against its block of the
model by `sh draughting/pages/verify.sh drafted/h7-seed-stack/h7-seed-stack-audio-in <block> <sheet>`.

- **The audio_in page** is the bench's audio_in page (`drafted/h7-seed-bench/h7-seed-bench/audio_in.kicad_sch`) with its title
  changed and nothing else: the same draft (make draw writes the bench's audio_in draft, byte for byte), the bench's
  `layout.py` and `02-wire.py` with `TITLE` changed, and the bench's title-block data. The test holds the two sheets to
  differ in the title line alone.
- **The bus page** is the stack's shared bus page (`drafted/h7-seed-stack/bus-page/`), titled `h7-seed-stack-audio-in: bus`.
- **The root** is `assemble-root.ts`'s fixed arrangement, with two PWR_FLAGs, #FLG01 and #FLG02, on GND and VA_PROTO
  (`repair/tools/pwr-flag-homes.ts`): U4 and U5's supply pins are power inputs, and neither supply has a power output on this
  board (both arrive through the header from the power board; on the bench, VA_PROTO's regulator was on another page of
  the same board). Its `.kicad_pro` excludes seven `label_dangling` errors on root stub labels, each a declared allowance
  in `repair/tools/erc-allowances.ts` under CR-STACK-ROOT-BUS-PASS-THROUGH-ERC (`docs/h7-seed-stack/decisions.md`,
  adopted by the plan 2 controller on the condition that each allowance names its net and board, which
  `tests/circuits/h7-seed-stack-allowances.ts` holds): 3V3_PU, VIN_MOD, VREF_A, V_COIL, V_LED, V_MIDI and power_VIN_JACK reach this
  board only through its header, each on two header pins.

The repair is `repair/` (`REPLAY.md` there): `bash repair/replay.sh <new-dir>` reaches every sha256 below from a fresh
`make -C boards/h7-seed-stack-audio-in draw`.

## Sheets

| sheet | role | sha256 |
| --- | --- | --- |
| `h7-seed-stack-audio-in.kicad_sch` | root | `fac9d2c4e4a1fc69247677eadd9d1c7de28c22aee9684eb6738b67c954146318` |
| `audio_in.kicad_sch` | block audio_in | `c7a740718fd4716827301ec36e7c32ae5ed42fbe44334e84151734c77477c532` |
| `bus.kicad_sch` | block bus | `1b60500d9e6c53a08288a416a16e4bccf9534ad8f1d08df79eec5f5ff9e406f9` |

The `.kicad_pro`, `kicad-pro.ts`'s output for this board, is sha256
`d44dea61619b033ebed3902f339db6d72aadec61634d29aaca8e7b50a8ff0bd2`; it is not a sheet. The root's blank text,
`assemble-root.ts blank h7-seed-stack-audio-in`, is sha256 `481692cf8bcb21afe7aeb0a17cd882cde52e0b6b4cd90a6a817ef63428811f00`.
Each sheet's `.svg` beside it is `kicad-cli sch export svg` of its committed bytes
(`drafted/h7-seed-stack/tools/render-board.sh`).

## Status

A page's status changes only when the owner records a verdict on its sha256 (`EVALUATING-DRAWINGS.md` §5);
`docs/schematic/verdicts.md` is the authority for it.

| sheet | status |
| --- | --- |
| `h7-seed-stack-audio-in.kicad_sch` | approved by the owner, 2026-12-13, *"approved"* (`docs/schematic/verdicts.md`, h7-seed-stack) |
| `audio_in.kicad_sch` | approved by the owner, 2026-12-13, *"approved"* (`docs/schematic/verdicts.md`, h7-seed-stack) |
| `bus.kicad_sch` | approved by the owner, 2026-12-17, *"approved"*, on the sheet redrawn for the split header (`docs/schematic/verdicts.md`, the h7 Seed stack bus page; "The split header" below). His earlier verdict of 2026-12-13, *"approved"*, was on the old header's sheet, sha256 `775dcbe75333fcc34bffd8d5026c09d1e7a04410d67e474843556dd27856cd0b`, and does not hold for this one |

## The board (plan 4 Task 3)

**CHANGED AFTER THE OWNER'S VERDICT (board settings only), NOT COVERED BY IT.** The `.kicad_pro` is now sha256
`9edebb1c51ff3a4baa404c1b905e9ad5d8ca6f6c48a9e8d7405c5734d19c6bc7`. It is `kicad-pro.ts`'s output (`d44dea61619b033ebed3902f339db6d72aadec61634d29aaca8e7b50a8ff0bd2`, above), with the board's settings added by
`drafted/h7-seed-stack/tools/board-settings.ts`, as the bench's was in its Task 7:

- the fab standard's rules and severities;
- the `Default` and `Power` classes;
- one `Power` pattern per net of `boardPowerNets` (`circuits/h7-seed-stack/layout/net-classes.ts`).

No sheet changed: every sha256 in the table above is unchanged. `repair/replay.sh` reaches both project files.
`board.sh` records the second as `BOARD_PRO`.

The board is `h7-seed-stack-audio-in.kicad_pcb`, populated by `make pcb-update` from the root's netlist on KiCad 10's empty
board (`tests/fixtures/pcb/pt2399-core-empty`'s bytes). It is unplaced and has no outline.

- `pcb-board.json` names the model module `circuits/h7-seed-stack/layout/model-boards/audio-in.ts`.
- `model-partition.json` is the model's partition.
- `integration/circuits/h7-seed-stack-boards-populated.test.ts` holds the board to the model and to the pages.

## Anchors (plan 4 Task 4)

`make pcb-geometry` wrote the stack's shared geometry onto `h7-seed-stack-audio-in.kicad_pcb`, from
`circuits/h7-seed-stack/layout/board-geometry.ts` (`pcb-board.json` names it):

- the 129.5 x 106 outline;
- the header's two parts, J38 and J39, locked along the top edge;
- MH1-MH4, the standoff holes, at the corners with G312's washer keep-outs.

Every other part is parked below the outline for the placer. The rulings are in `docs/h7-seed-stack/decisions.md`,
"Anchors", and `integration/circuits/h7-seed-stack-anchors.test.ts` holds this board to them.

The holes' footprint comes from the bench's project library, so the `fp-lib-table` names `h7_seed_bench`. It is
printed by `repair/tools/fp-lib-table.sh`, through the stack's shared `drafted/h7-seed-stack/tools/fp-lib-table.sh`. The
replay writes it again, requires it byte-identical, and still reaches every page's sha256. No page changed.

## The split header (G360), 2026-12-17

**`bus.kicad_sch` WAS REDRAWN; the owner approved the new sheet on 2026-12-17, *"approved"*; his verdict of 2026-12-13 was on the old sheet.** The
owner approved the split bus pinout at 3915e0b0 (`docs/known-gaps.md` G360; `circuits/h7-seed-stack/bus.ts` is the
authority). J38 is now the audio socket, ESQ-114 2 x 14 (`Connector_Generic:Conn_02x14_Odd_Even`,
`Connector_PinSocket_2.54mm:PinSocket_2x14_P2.54mm_Vertical`), and J39 the digital socket, ESQ-132 2 x 32
(`Connector_Generic:Conn_02x32_Odd_Even`, `Connector_PinSocket_2.54mm:PinSocket_2x32_P2.54mm_Vertical`), with a new
pin-to-net assignment. Until then the page held a 2 x 20 and a 2 x 19.

- **The bus page:** its draft is sha256 `c75a41015e134e354dc2411798fed16043b74e20a5e911d6917655e0ed428577` (was
  `d3622513acf35b4b0ccea8384930a5838a03c57912d64819c80789fdd8b78caf`), and the sheet is sha256 `1b60500d9e6c53a08288a416a16e4bccf9534ad8f1d08df79eec5f5ff9e406f9` (was `775dcbe75333fcc34bffd8d5026c09d1e7a04410d67e474843556dd27856cd0b`). It is
  drawn by the shared bus-page scripts, redrawn for the new header: `drafted/h7-seed-stack/bus-page/layout.py`'s
  docstring says how. `bus.svg` is the new sheet's `kicad-cli sch export svg`, made by KiCad 10.0.9.
- **Nothing else changed in the drawing.** The root, the `audio_in` page and both `.kicad_pro` files reached the same
  sha256s as before: the bus block's ports, which are the root's bus sheet pins, are the same nets.
- **How it was made:** the board's `sch` and `netlist` were taken out of `boards/h7-seed-stack-audio-in/perfboard.json` for the
  author run, `bash drafted/h7-seed-stack/tools/author.sh`, since the committed netlist was the old page's export
  (`TOOLING.md` C2), and put back after it. `make netlist-agrees` then re-exported `tests/fixtures/h7-seed-stack-audio-in.net` from the
  new root, and `bash repair/replay.sh` ran with the declaration restored and reached every sha256.
- **The board:** emptied to KiCad 10's empty board (`tests/fixtures/pcb/pt2399-core-empty`'s bytes), then `make
  pcb-update` from the root, `make pcb-model-partition` (`model-partition.json` now carries the new header's pads) and
  `make pcb-geometry`. J38 and J39 now carry the 2 x 14 and 2 x 32 footprints, locked at their anchors. Every other
  footprint's library id and position is the same as on the board before (measured, footprint by footprint).
  `integration/circuits/h7-seed-stack-anchors.test.ts` holds the header pads to the frame.
