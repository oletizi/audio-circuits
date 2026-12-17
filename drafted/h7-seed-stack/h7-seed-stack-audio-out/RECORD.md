# h7-seed-stack-audio-out: the h7 Seed stack's audio_out board, drawn one page per block

The circuit: `circuits/h7-seed-stack/drawing/audio-out.ts` (`h7SeedStackAudioOut()`, the stack's audio_out board as drawn, with
`DESIGNATORS`, `PIN_NUMBERS`, `PAGE_NOTES`, `drawingPages()` and `PROJECT_SYMBOL_LIBRARIES = []`), two `include()`d blocks:
`audio_out` (the bench's audio_out block) and `bus` (the stack header, J38 and J39). Model-authoritative (`TOOLING.md` step 0):
every page is derived from the model. The board is `boards/h7-seed-stack-audio-out/perfboard.json`, kind `pcb`; its `sch` is the root,
`h7-seed-stack-audio-out.kicad_sch`, and its `netlist` the root's export, `tests/fixtures/h7-seed-stack-audio-out.net`. h7 Seed stack plan 2, Task 4
(`docs/superpowers/plans/2026-12-12-h7-seed-stack-2-schematics.md`).

The project is drawn under design change C3 (`TOOLING.md`, "Multi-page drawing"): one sheet per block, each block's ports
drawn as hierarchical labels, and a root sheet joining them. `kicad-cli`'s export of the root is the evidence of how the
pages connect (`integration/circuits/h7-seed-stack-audio-out.test.ts`, the round-trip test's `h7-seed-stack-audio-out` entry, and
`sh draughting/pages/verify-root.sh drafted/h7-seed-stack/h7-seed-stack-audio-out`). Each block page is checked against its block of the
model by `sh draughting/pages/verify.sh drafted/h7-seed-stack/h7-seed-stack-audio-out <block> <sheet>`.

- **The audio_out page** is the bench's audio_out page (`drafted/h7-seed-bench/h7-seed-bench/audio_out.kicad_sch`) with its title
  changed and nothing else: the same draft (make draw writes the bench's audio_out draft, byte for byte), the bench's
  `layout.py` and `02-wire.py` with `TITLE` changed, and the bench's title-block data. The test holds the two sheets to
  differ in the title line alone.
- **The bus page** is the stack's shared bus page (`drafted/h7-seed-stack/bus-page/`), titled `h7-seed-stack-audio-out: bus`.
- **The root** is `assemble-root.ts`'s fixed arrangement, with two PWR_FLAGs, #FLG01 and #FLG02, on GND and VA_PROTO
  (`repair/tools/pwr-flag-homes.ts`): U6 and U7's supply pins are power inputs, and neither supply has a power output on this
  board (both arrive through the header from the power board; on the bench, VA_PROTO's regulator was on another page of
  the same board). Its `.kicad_pro` excludes seven `label_dangling` errors on root stub labels, each a declared allowance
  in `repair/tools/erc-allowances.ts` under CR-STACK-ROOT-BUS-PASS-THROUGH-ERC (`docs/h7-seed-stack/decisions.md`,
  adopted by the plan 2 controller on the condition that each allowance names its net and board, which
  `tests/circuits/h7-seed-stack-allowances.ts` holds): 3V3_PU, VIN_MOD, VREF_A, V_COIL, V_LED, V_MIDI and power_VIN_JACK reach this
  board only through its header, each on two header pins.

The repair is `repair/` (`REPLAY.md` there): `bash repair/replay.sh <new-dir>` reaches every sha256 below from a fresh
`make -C boards/h7-seed-stack-audio-out draw`.

## Sheets

| sheet | role | sha256 |
| --- | --- | --- |
| `h7-seed-stack-audio-out.kicad_sch` | root | `2bcec7b62e8a5da9563d58a8639eec496e5390f6b2dfa6e1fcef3da298839d6f` |
| `audio_out.kicad_sch` | block audio_out | `12670766634c62fffb58b8136e96d89b9a65feeb289967d00f3c80a1382e10d0` |
| `bus.kicad_sch` | block bus | `b5e6ba35b1e3e1def0976bda973351a34f9f9a43fcb40f8fad8ba2e1c7e8c963` |

The `.kicad_pro`, `kicad-pro.ts`'s output for this board, is sha256
`e62e43723581ced426cf7b40abc306aea321a64a5667a9291837bcdeb6b9c2e5`; it is not a sheet. The root's blank text,
`assemble-root.ts blank h7-seed-stack-audio-out`, is sha256 `553717c2c0febcaafe07437608345ca6e73638d94820d02e22dec5d7761fa7ff`.
Each sheet's `.svg` beside it is `kicad-cli sch export svg` of its committed bytes
(`drafted/h7-seed-stack/tools/render-board.sh`).

## Status

A page's status changes only when the owner records a verdict on its sha256 (`EVALUATING-DRAWINGS.md` §5);
`docs/schematic/verdicts.md` is the authority for it.

| sheet | status |
| --- | --- |
| `h7-seed-stack-audio-out.kicad_sch` | approved by the owner, 2026-12-13, *"approved"* (`docs/schematic/verdicts.md`, h7-seed-stack) |
| `audio_out.kicad_sch` | approved by the owner, 2026-12-13, *"approved"* (`docs/schematic/verdicts.md`, h7-seed-stack) |
| `bus.kicad_sch` | approved by the owner, 2026-12-13, *"approved"* (`docs/schematic/verdicts.md`, h7-seed-stack) |

## The board (plan 4 Task 3)

**CHANGED AFTER THE OWNER'S VERDICT (board settings only), NOT COVERED BY IT.** The `.kicad_pro` is now sha256
`787ff91d7d366b7b81be538ccca321cef23d33a886c6de4884994452cb30754b`. It is `kicad-pro.ts`'s output (`e62e43723581ced426cf7b40abc306aea321a64a5667a9291837bcdeb6b9c2e5`, above), with the board's settings added by
`drafted/h7-seed-stack/tools/board-settings.ts`, as the bench's was in its Task 7:

- the fab standard's rules and severities;
- the `Default` and `Power` classes;
- one `Power` pattern per net of `boardPowerNets` (`circuits/h7-seed-stack/layout/net-classes.ts`).

No sheet changed: every sha256 in the table above is unchanged. `repair/replay.sh` reaches both project files.
`board.sh` records the second as `BOARD_PRO`.

The board is `h7-seed-stack-audio-out.kicad_pcb`, populated by `make pcb-update` from the root's netlist on KiCad 10's empty
board (`tests/fixtures/pcb/pt2399-core-empty`'s bytes). It is unplaced and has no outline.

- `pcb-board.json` names the model module `circuits/h7-seed-stack/layout/model-boards/audio-out.ts`.
- `model-partition.json` is the model's partition.
- `integration/circuits/h7-seed-stack-boards-populated.test.ts` holds the board to the model and to the pages.

## Anchors (plan 4 Task 4)

`make pcb-geometry` wrote the stack's shared geometry onto `h7-seed-stack-audio-out.kicad_pcb`, from
`circuits/h7-seed-stack/layout/board-geometry.ts` (`pcb-board.json` names it):

- the 129.5 x 106 outline;
- the header's two parts, J38 and J39, locked along the top edge;
- MH1-MH4, the standoff holes, at the corners with G312's washer keep-outs.

Every other part is parked below the outline for the placer. The rulings are in `docs/h7-seed-stack/decisions.md`,
"Anchors", and `integration/circuits/h7-seed-stack-anchors.test.ts` holds this board to them.

The holes' footprint comes from the bench's project library, so the `fp-lib-table` names `h7_seed_bench`. It is
printed by `repair/tools/fp-lib-table.sh`, through the stack's shared `drafted/h7-seed-stack/tools/fp-lib-table.sh`. The
replay writes it again, requires it byte-identical, and still reaches every page's sha256. No page changed.
