# h7-seed-stack-io: the h7 Seed stack's io board, drawn one page per block

The circuit: `circuits/h7-seed-stack/drawing/io.ts` (`h7SeedStackIo()`, the stack's io board as drawn, with
`DESIGNATORS`, `PIN_NUMBERS`, `PAGE_NOTES`, `drawingPages()` and `PROJECT_SYMBOL_LIBRARIES = []`), two `include()`d
blocks: `io` (the bench's io block less J35, J36, J37 and J19, the expression, MIDI OUT and MIDI IN junctions and the
USB-C receptacle) and `bus` (the stack header, J38 and J39). Model-authoritative (`TOOLING.md` step 0): every page is
derived from the model. The board is `boards/h7-seed-stack-io/perfboard.json`, kind `pcb`; its `sch` is the root,
`h7-seed-stack-io.kicad_sch`, and its `netlist` the root's export, `tests/fixtures/h7-seed-stack-io.net`. h7 Seed stack
plan 2, Task 7 (`docs/superpowers/plans/2026-12-12-h7-seed-stack-2-schematics.md`).

The project is drawn under design change C3 (`TOOLING.md`, "Multi-page drawing"): one sheet per block, each block's ports
drawn as hierarchical labels, and a root sheet joining them. `kicad-cli`'s export of the root is the evidence of how the
pages connect (`integration/circuits/h7-seed-stack-io.test.ts`, the round-trip test's `h7-seed-stack-io` entry, and
`sh draughting/pages/verify-root.sh drafted/h7-seed-stack/h7-seed-stack-io`). Each block page is checked against its
block of the model by `sh draughting/pages/verify.sh drafted/h7-seed-stack/h7-seed-stack-io <block> <sheet>`.

- **The io page** is the bench's io page (`drafted/h7-seed-bench/h7-seed-bench/io.kicad_sch`) less J35, J36, J37 and
  J19: its own draft (the block has none of the four, so make draw writes a different draft from the bench's), and the
  bench's `layout.py` and `02-wire.py` with the four parts' placements and the wires that reached them removed. Each of
  the thirteen nets that reached them, a port of the block here, ends in its hierarchical label 200 mil from the pin it
  reaches, on that pin's row: io_EXP_TIP_J west of R112 and io_EXP_RING west of C80, where J35 stood, io_EXP_RN east of
  R116 (R116 and R117 moved 100 mil west for it); io_MIDI_OUT_RING east of the ladder's ring vertical where J36's R pad
  was reached, io_MIDI_OUT_TIP east of R127's top; io_MIDI_IN_RING west of D12 and io_MIDI_IN_TIP west of R128, where
  J37 stood; io_VBUS west of R133 where J19's VBUS pin stood, io_USB_CC1 and io_USB_CC2 west of the tops of R130 and
  R131, io_USB_C_DM and io_USB_C_DP west of J20's 2 and 4, one above the other, and io_USB_SHIELD east of C87 (C87 and
  R132 on the shield row). With J19 gone the bottom band rises (the shield row from 7500 to 6800 mil, its GND row from
  7800 to 7100), and the top and middle bands' GND rows join down a vertical east of C86 (10350 mil) in place of the
  bench's at 5850, which crossed the V_MIDI row. The rest keeps the bench's places and wiring. The page carries the
  bench's group caption, "Expression, HW_REV, MIDI, USB and spares" (those circuits remain on this board; plan 2
  controller ruling, Task 7), and the stack's io notes (`PAGE_NOTES.io`, `circuits/h7-seed-stack/drawing/io.ts`): the
  bench's USB notes less its pin 11 line (USB_EN_N is not a net of this board; the seed board's page carries the line)
  and with the ESD line's "this board's jacks" reading "the stack's panel jacks, on the controls board" (plan 2
  controller ruling, Task 7 follow-up: a note must not misstate where things are). It carries no PWR_FLAG (below). Each script's docstring lists the
  changes. The title block's date is the date of that change (`repair/tools/title_block.py`). The test holds the page's
  parts to the bench page's less the four, each of the thirteen labels to its place with one wire to it, the USB pair's
  two labels one above the other, the caption and the notes.
- **The bus page** is the stack's shared bus page (`drafted/h7-seed-stack/bus-page/`), titled `h7-seed-stack-io: bus`.
- **PWR_FLAGs** (`repair/tools/pwr-flag-homes.ts`): GND, VREF_A and V_MIDI each have a power input (U17's, U18's and
  U19's supply pins) and no power output on the board. All three flags are on the root (CR-MODULE-PWR-FLAGS): GND's and
  VREF_A's by `draughting/pages/root-flags.ts`'s rule 2, above the io and bus edges' top pins, and V_MIDI's by its rule 3,
  below io's bottom pin (CR-STACK-ROOT-FLAG-RULE-3, `docs/h7-seed-stack/decisions.md`: this two-sheet root has two
  rule-2 slots for three nets, and the tool refused V_MIDI by name before rule 3).
- **The root** is `assemble-root.ts`'s fixed arrangement with those three flags. Its `.kicad_pro` excludes six
  `label_dangling` errors on root stub labels, declared allowances in `repair/tools/erc-allowances.ts` under
  CR-STACK-ROOT-BUS-PASS-THROUGH-ERC (`docs/h7-seed-stack/decisions.md`, held by
  `tests/circuits/h7-seed-stack-allowances.ts`): 3V3_PU, VA_PROTO, VIN_MOD, V_COIL, V_LED and power_VIN_JACK each reach
  this board only through its header, on two header pins.

The repair is `repair/` (`REPLAY.md` there): `bash repair/replay.sh <new-dir>` reaches every sha256 below from a fresh
`make -C boards/h7-seed-stack-io draw`.

## Sheets

| sheet | role | sha256 |
| --- | --- | --- |
| `h7-seed-stack-io.kicad_sch` | root | `0e70f07176f25b6b232d85af0cc14ec02bc37913b92a287fc4ac1be511865bdc` |
| `io.kicad_sch` | block io | `fda0e3ef8ea42abebe2e05b4d5b6f347a284ad103d69d984b6c93b471030b443` |
| `bus.kicad_sch` | block bus | `1167ede4274fda6e0d4bb3564d076ce48c827b9b5948c42886c7ff3478ab27ae` |

The `.kicad_pro`, `kicad-pro.ts`'s output for this board, is sha256 `9dd3d4e7a28b2d580a316fd7b4ec1688b298267496c955fe7ec2216bccffec45`; it is not a sheet. The root's blank text,
`assemble-root.ts blank h7-seed-stack-io`, is sha256 `08e3ec0cc8db502fdf170e848c1575b01f1956a48134e8549370ed5622fcfa19`. Each sheet's `.svg` beside it is
`kicad-cli sch export svg` of its committed bytes (`drafted/h7-seed-stack/tools/render-board.sh`).

## Status

A page's status changes only when the owner records a verdict on its sha256 (`EVALUATING-DRAWINGS.md` §5);
`docs/schematic/verdicts.md` is the authority for it.

| sheet | status |
| --- | --- |
| `h7-seed-stack-io.kicad_sch` | approved by the owner, 2026-12-13, *"approved"* (`docs/schematic/verdicts.md`, h7-seed-stack) |
| `io.kicad_sch` | approved by the owner, 2026-12-16, *"approved"*, on the G357 sheet (`docs/schematic/verdicts.md`, h7-seed-stack) |
| `bus.kicad_sch` | approved by the owner, 2026-12-17, *"approved"*, on the sheet redrawn for the split header (`docs/schematic/verdicts.md`, the h7 Seed stack bus page; "The split header" below). His earlier verdict of 2026-12-13, *"approved"*, was on the old header's sheet, sha256 `b0750ddb435d8ce205b689b3338faf5ec99f894d0562b9892af31d7f44f282c2`, and does not hold for this one |

## The board (plan 4 Task 3)

**CHANGED AFTER THE OWNER'S VERDICT (board settings only), NOT COVERED BY IT.** The `.kicad_pro` is now sha256
`eb90ca96e260eab9f73eaff082bb01463932296055728ed6a89c6e4f26db03fc`. It is `kicad-pro.ts`'s output (`9dd3d4e7a28b2d580a316fd7b4ec1688b298267496c955fe7ec2216bccffec45`, above), with the board's settings added by
`drafted/h7-seed-stack/tools/board-settings.ts`, as the bench's was in its Task 7:

- the fab standard's rules and severities;
- the `Default` and `Power` classes;
- one `Power` pattern per net of `boardPowerNets` (`circuits/h7-seed-stack/layout/net-classes.ts`).

No sheet changed: every sha256 in the table above is unchanged. `repair/replay.sh` reaches both project files.
`board.sh` records the second as `BOARD_PRO`.

The board is `h7-seed-stack-io.kicad_pcb`, populated by `make pcb-update` from the root's netlist on KiCad 10's empty
board (`tests/fixtures/pcb/pt2399-core-empty`'s bytes). It is unplaced and has no outline.

- `pcb-board.json` names the model module `circuits/h7-seed-stack/layout/model-boards/io.ts`.
- `model-partition.json` is the model's partition.
- `integration/circuits/h7-seed-stack-boards-populated.test.ts` holds the board to the model and to the pages.

## Laid down (G357, plan 4 Task 3)

**The `io.kicad_sch` page changed after the owner's first verdict; the owner approved the new sheet on 2026-12-16, *"approved"*.** The owner's G357 lays
C87 (S472M47Z5UP63K7R) from `Capacitor_THT:C_Disc_D12.5mm_W5.0mm_P7.50mm` to `h7_seed_stack:C_Disc_D12.0mm_W4.5mm_P7.50mm_LaidDown`, and the board gains an `fp-lib-table` (`repair/tools/fp-lib-table.sh`) naming the stack's library, which the page's Footprint fields resolve through. The change is made in the model (`circuits/h7-seed-stack/laid-down.ts`) and written by the author run
(`drafted/h7-seed-stack/tools/author.sh`).

- **What changed:** one line, the part's Footprint field, which is hidden. So the page as drawn is the approved one:
  KiCad 10.0.9 exports the old and new sheets to PDFs that rasterise to identical pixels at 150 dpi.
- **The sha256s:** the old sheet's was `86527688e5cac01b7d96a846928cc68ef299ffbceebfc35cda1072e4b8a76220`, the new one's is `fda0e3ef8ea42abebe2e05b4d5b6f347a284ad103d69d984b6c93b471030b443`, and `repair/board.sh` records the new one.
  `repair/replay.sh` reaches it.
- **The render:** `io.svg` is the new sheet's `kicad-cli sch export svg`, made by KiCad 10.0.9; the earlier renders
  were made by an older KiCad. The board's other renders are unchanged.

## Anchors (plan 4 Task 4)

`make pcb-geometry` wrote the stack's shared geometry onto `h7-seed-stack-io.kicad_pcb`, from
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
  `d3622513acf35b4b0ccea8384930a5838a03c57912d64819c80789fdd8b78caf`), and the sheet is sha256 `1167ede4274fda6e0d4bb3564d076ce48c827b9b5948c42886c7ff3478ab27ae` (was `b0750ddb435d8ce205b689b3338faf5ec99f894d0562b9892af31d7f44f282c2`). It is
  drawn by the shared bus-page scripts, redrawn for the new header: `drafted/h7-seed-stack/bus-page/layout.py`'s
  docstring says how. `bus.svg` is the new sheet's `kicad-cli sch export svg`, made by KiCad 10.0.9.
- **Nothing else changed in the drawing.** The root, the `io` page and both `.kicad_pro` files reached the same
  sha256s as before: the bus block's ports, which are the root's bus sheet pins, are the same nets.
- **How it was made:** the board's `sch` and `netlist` were taken out of `boards/h7-seed-stack-io/perfboard.json` for the
  author run, `bash drafted/h7-seed-stack/tools/author.sh`, since the committed netlist was the old page's export
  (`TOOLING.md` C2), and put back after it. `make netlist-agrees` then re-exported `tests/fixtures/h7-seed-stack-io.net` from the
  new root, and `bash repair/replay.sh` ran with the declaration restored and reached every sha256.
- **The board:** emptied to KiCad 10's empty board (`tests/fixtures/pcb/pt2399-core-empty`'s bytes), then `make
  pcb-update` from the root, `make pcb-model-partition` (`model-partition.json` now carries the new header's pads) and
  `make pcb-geometry`. J38 and J39 now carry the 2 x 14 and 2 x 32 footprints, locked at their anchors. Every other
  footprint's library id and position is the same as on the board before (measured, footprint by footprint).
  `integration/circuits/h7-seed-stack-anchors.test.ts` holds the header pads to the frame.
