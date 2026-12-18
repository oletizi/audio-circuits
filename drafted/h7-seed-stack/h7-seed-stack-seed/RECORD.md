# h7-seed-stack-seed: the h7 Seed stack's seed board, drawn one page per block

The circuit: `circuits/h7-seed-stack/drawing/seed.ts` (`h7SeedStackSeed()`, the stack's seed board as drawn, with
`DESIGNATORS`, `PIN_NUMBERS`, `PAGE_NOTES`, `drawingPages()` and `PROJECT_SYMBOL_LIBRARIES = []`), two `include()`d blocks:
`seed` (the Seed's two sockets J1 and J2, test pads TP14 and TP15) and `bus` (the stack header, J38 and J39).
Model-authoritative (`TOOLING.md` step 0): every page is derived from the model. The board is
`boards/h7-seed-stack-seed/perfboard.json`, kind `pcb`; its `sch` is the root, `h7-seed-stack-seed.kicad_sch`, and its
`netlist` the root's export, `tests/fixtures/h7-seed-stack-seed.net`. h7 Seed stack plan 2, Task 4
(`docs/superpowers/plans/2026-12-12-h7-seed-stack-2-schematics.md`).

The project is drawn under design change C3 (`TOOLING.md`, "Multi-page drawing"): one sheet per block, each block's ports
drawn as hierarchical labels, and a root sheet joining them. `kicad-cli`'s export of the root is the evidence of how the
pages connect (`integration/circuits/h7-seed-stack-seed.test.ts`, the round-trip test's `h7-seed-stack-seed` entry, and
`sh draughting/pages/verify-root.sh drafted/h7-seed-stack/h7-seed-stack-seed`). Each block page is checked against its
block of the model by `sh draughting/pages/verify.sh drafted/h7-seed-stack/h7-seed-stack-seed <block> <sheet>`.

- **The seed page** is the bench's seed page (`drafted/h7-seed-bench/h7-seed-bench/seed.kicad_sch`) with its title changed
  and nothing else: the same draft (make draw writes the bench's seed draft, byte for byte), the bench's `layout.py` and
  `02-wire.py` with `TITLE` changed, and the bench's title-block data. The test holds the two sheets to differ in the title
  line alone. It carries the bench's pin 11 note.
- **The bus page** is the stack's shared bus page (`drafted/h7-seed-stack/bus-page/`), titled `h7-seed-stack-seed: bus`.
- **The root** is `assemble-root.ts`'s fixed arrangement. It carries no PWR_FLAG: no pin on the board is a power input
  (`repair/tools/pwr-flag-homes.ts`). Its `.kicad_pro` excludes six `label_dangling` errors on root stub labels, each a
  declared allowance in `repair/tools/erc-allowances.ts` under CR-STACK-ROOT-BUS-PASS-THROUGH-ERC
  (`docs/h7-seed-stack/decisions.md`, adopted by the plan 2 controller on the condition that each allowance names its
  net and board, which `tests/circuits/h7-seed-stack-allowances.ts` holds): 3V3_PU, VA_PROTO, V_COIL, V_LED, V_MIDI and
  power_VIN_JACK reach this board only through its header, each on two header pins.

The repair is `repair/` (`REPLAY.md` there): `bash repair/replay.sh <new-dir>` reaches every sha256 below from a fresh
`make -C boards/h7-seed-stack-seed draw`.

## Sheets

| sheet | role | sha256 |
| --- | --- | --- |
| `h7-seed-stack-seed.kicad_sch` | root | `0acd12394d2285f5dfc05f55db1eeecbe5ccbd720dfca1e3bf01e046ea6443e5` |
| `seed.kicad_sch` | block seed | `c6933d2a1a9e3eb542cf21a48266769829332c565470334fbc8b51bbfbfd178c` |
| `bus.kicad_sch` | block bus | `5d26974a8e58f5ae05caa76e629e9049bb3660a0e810085c4318aa5464891e4b` |

The `.kicad_pro`, `kicad-pro.ts`'s output for this board, is sha256
`f6b0b988be960d3f1cb443b7a5caa412ee3fbb2549b86aa1d5e3cfdc5ac736fd`; it is not a sheet. The root's blank text,
`assemble-root.ts blank h7-seed-stack-seed`, is sha256 `b7629d68c3af0e2b73820ad4ff7da3241f3fee5bb2dc0520752f2166db929161`.
Each sheet's `.svg` beside it is `kicad-cli sch export svg` of its committed bytes
(`drafted/h7-seed-stack/tools/render-board.sh`).

## Status

A page's status changes only when the owner records a verdict on its sha256 (`EVALUATING-DRAWINGS.md` §5);
`docs/schematic/verdicts.md` is the authority for it.

| sheet | status |
| --- | --- |
| `h7-seed-stack-seed.kicad_sch` | approved by the owner, 2026-12-13, *"approved"* (`docs/schematic/verdicts.md`, h7-seed-stack) |
| `seed.kicad_sch` | approved by the owner, 2026-12-13, *"approved"* (`docs/schematic/verdicts.md`, h7-seed-stack) |
| `bus.kicad_sch` | approved by the owner, 2026-12-17, *"approved"*, on the sheet redrawn for the split header (`docs/schematic/verdicts.md`, the h7 Seed stack bus page; "The split header" below). His earlier verdict of 2026-12-13, *"got it. Approved"*, was on the old header's sheet, sha256 `87f0ea1c51b4eb7b5f7f5d62403d5ca5c586023e678150a268586ed17eac7dd9`, and does not hold for this one |

## The board (plan 4 Task 3)

**CHANGED AFTER THE OWNER'S VERDICT (board settings only), NOT COVERED BY IT.** The `.kicad_pro` is now sha256
`704d90b68d51d274e9c0eafcc961519fa964c1396f4e2393d0896c0d8da5a2fe`. It is `kicad-pro.ts`'s output (`f6b0b988be960d3f1cb443b7a5caa412ee3fbb2549b86aa1d5e3cfdc5ac736fd`, above), with the board's settings added by
`drafted/h7-seed-stack/tools/board-settings.ts`, as the bench's was in its Task 7:

- the fab standard's rules and severities;
- the `Default` and `Power` classes;
- one `Power` pattern per net of `boardPowerNets` (`circuits/h7-seed-stack/layout/net-classes.ts`).

No sheet changed: every sha256 in the table above is unchanged. `repair/replay.sh` reaches both project files.
`board.sh` records the second as `BOARD_PRO`.

The board is `h7-seed-stack-seed.kicad_pcb`, populated by `make pcb-update` from the root's netlist on KiCad 10's empty
board (`tests/fixtures/pcb/pt2399-core-empty`'s bytes). It is unplaced and has no outline.

- `pcb-board.json` names the model module `circuits/h7-seed-stack/layout/model-boards/seed.ts`.
- `model-partition.json` is the model's partition.
- `integration/circuits/h7-seed-stack-boards-populated.test.ts` holds the board to the model and to the pages.

## Anchors (plan 4 Task 4)

`make pcb-geometry` wrote the stack's shared geometry onto `h7-seed-stack-seed.kicad_pcb`, from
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
  `d3622513acf35b4b0ccea8384930a5838a03c57912d64819c80789fdd8b78caf`), and the sheet is sha256 `5d26974a8e58f5ae05caa76e629e9049bb3660a0e810085c4318aa5464891e4b` (was `87f0ea1c51b4eb7b5f7f5d62403d5ca5c586023e678150a268586ed17eac7dd9`). It is
  drawn by the shared bus-page scripts, redrawn for the new header: `drafted/h7-seed-stack/bus-page/layout.py`'s
  docstring says how. `bus.svg` is the new sheet's `kicad-cli sch export svg`, made by KiCad 10.0.9.
- **Nothing else changed in the drawing.** The root, the `seed` page and both `.kicad_pro` files reached the same
  sha256s as before: the bus block's ports, which are the root's bus sheet pins, are the same nets.
- **How it was made:** the board's `sch` and `netlist` were taken out of `boards/h7-seed-stack-seed/perfboard.json` for the
  author run, `bash drafted/h7-seed-stack/tools/author.sh`, since the committed netlist was the old page's export
  (`TOOLING.md` C2), and put back after it. `make netlist-agrees` then re-exported `tests/fixtures/h7-seed-stack-seed.net` from the
  new root, and `bash repair/replay.sh` ran with the declaration restored and reached every sha256.
- **The board:** emptied to KiCad 10's empty board (`tests/fixtures/pcb/pt2399-core-empty`'s bytes), then `make
  pcb-update` from the root, `make pcb-model-partition` (`model-partition.json` now carries the new header's pads) and
  `make pcb-geometry`. J38 and J39 now carry the 2 x 14 and 2 x 32 footprints, locked at their anchors. Every other
  footprint's library id and position is the same as on the board before (measured, footprint by footprint).
  `integration/circuits/h7-seed-stack-anchors.test.ts` holds the header pads to the frame.
