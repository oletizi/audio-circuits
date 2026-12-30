# h7-seed-stack-power: the h7 Seed stack's power board, drawn one page per block

The circuit: `circuits/h7-seed-stack/drawing/power.ts` (`h7SeedStackPower()`, the stack's power board as drawn, with
`DESIGNATORS`, `PIN_NUMBERS`, `PAGE_NOTES`, `drawingPages()` and `PROJECT_SYMBOL_LIBRARIES = []`), two `include()`d blocks:
`power` (the bench's power block less its 9V junction J22) and `bus` (the stack header, J38 and J39). Model-authoritative
(`TOOLING.md` step 0): every page is derived from the model. The board is `boards/h7-seed-stack-power/perfboard.json`, kind
`pcb`; its `sch` is the root, `h7-seed-stack-power.kicad_sch`, and its `netlist` the root's export,
`tests/fixtures/h7-seed-stack-power.net`. h7 Seed stack plan 2, Task 5
(`docs/superpowers/plans/2026-12-12-h7-seed-stack-2-schematics.md`).

The project is drawn under design change C3 (`TOOLING.md`, "Multi-page drawing"): one sheet per block, each block's ports
drawn as hierarchical labels, and a root sheet joining them. `kicad-cli`'s export of the root is the evidence of how the
pages connect (`tests/circuits/h7-seed-stack-power.test.ts`, the round-trip test's `h7-seed-stack-power` entry, and
`sh draughting/pages/verify-root.sh drafted/h7-seed-stack/h7-seed-stack-power`). Each block page is checked against its block of the
model by `sh draughting/pages/verify.sh drafted/h7-seed-stack/h7-seed-stack-power <block> <sheet>`.

- **The power page** is the bench's power page (`drafted/h7-seed-bench/h7-seed-bench/power.kicad_sch`) less J22: its own
  draft (the block has no J22, so make draw writes a different draft from the bench's), and the bench's `layout.py` and
  `02-wire.py` with J22's placement and the wires that reached it removed. `power_VIN_JACK` (D1.2, D2.2), which on the
  bench ran from J22's +9V pad, ends in its hierarchical label where that pad stood; GND's label moves from the west end of
  the bench's row to the point under it, since J22's GND drop, which the row ran past, is gone. Each script's docstring
  lists the changes. The title block's date is the date of that change (`repair/tools/title_block.py`). The test holds
  the page's parts to the bench page's less J22, and the label to the place J22's pad stood.
- **The bus page** is the stack's shared bus page (`drafted/h7-seed-stack/bus-page/`), titled `h7-seed-stack-power: bus`.
- **The root** is `assemble-root.ts`'s fixed arrangement, with two PWR_FLAGs, #FLG01 and #FLG02, on GND and VIN_9V
  (`repair/tools/pwr-flag-homes.ts`): U1's and U2's IN and GND pins are power inputs and no power output is on either
  net on this board, as on the bench. VA_PROTO needs none here: U2's OUT drives it on the same page as its one power input
  (U3 pin 8). Its `.kicad_pro` excludes one `label_dangling` error on a root stub label, a declared allowance in
  `repair/tools/erc-allowances.ts` under CR-STACK-ROOT-BUS-PASS-THROUGH-ERC (`docs/h7-seed-stack/decisions.md`, adopted
  by the plan 2 controller on the condition that each allowance names its net and board, which
  `tests/circuits/h7-seed-stack-allowances.ts` holds): VREF_A reaches this board only through its header, on two header
  pins.

The repair is `repair/` (`REPLAY.md` there): `bash repair/replay.sh <new-dir>` reaches every sha256 below from a fresh
`make -C boards/h7-seed-stack-power draw`.

## Sheets

| sheet | role | sha256 |
| --- | --- | --- |
| `h7-seed-stack-power.kicad_sch` | root | `da59ded9929540095fbc3680eedf48a707f20d6a488876754cc150da5626afdb` |
| `power.kicad_sch` | block power | `9743ba38317d9bb6754193c4148ca881fa36eae8e3e7389b148002684c109861` |
| `bus.kicad_sch` | block bus | `00d48ec827809fae639527fa7a5bd49c0b1173ebb487ff1cf57d56a15ee40d4a` |

The `.kicad_pro`, `kicad-pro.ts`'s output for this board, is sha256
`ddb107542f6444318219ab7b04efd455553233cc14e33ba2c8c1e69114fc9fda`; it is not a sheet. The root's blank text,
`assemble-root.ts blank h7-seed-stack-power`, is sha256 `f570a2c8f3a55c3ca418181021d231555af0e6f3f3522fc6576b2fc411fefbf0`.
Each sheet's `.svg` beside it is `kicad-cli sch export svg` of its committed bytes
(`drafted/h7-seed-stack/tools/render-board.sh`).

## Status

A page's status changes only when the owner records a verdict on its sha256 (`EVALUATING-DRAWINGS.md` §5);
`docs/schematic/verdicts.md` is the authority for it.

| sheet | status |
| --- | --- |
| `h7-seed-stack-power.kicad_sch` | approved by the owner, 2026-12-13, *"approved"* (`docs/schematic/verdicts.md`, h7-seed-stack) |
| `power.kicad_sch` | approved by the owner, 2026-12-16, *"approved"*, on the G357 sheet (`docs/schematic/verdicts.md`, h7-seed-stack) |
| `bus.kicad_sch` | approved by the owner, 2026-12-17, *"approved"*, on the sheet redrawn for the split header (`docs/schematic/verdicts.md`, the h7 Seed stack bus page; "The split header" below). His earlier verdict of 2026-12-13, *"approved"*, was on the old header's sheet, sha256 `a417755c043ff0d01e2b52545ea7c155674ecf7bed1707e51c8ff4888364e1ff`, and does not hold for this one |

## The board (plan 4 Task 3)

**CHANGED AFTER THE OWNER'S VERDICT (board settings only), NOT COVERED BY IT.** The `.kicad_pro` is now sha256
`f6dfe4ee12fdd8f191fd52ff693d0917d33a725f91cb85da64b01171d07b3c4e`. It is `kicad-pro.ts`'s output (`ddb107542f6444318219ab7b04efd455553233cc14e33ba2c8c1e69114fc9fda`, above), with the board's settings added by
`drafted/h7-seed-stack/tools/board-settings.ts`, as the bench's was in its Task 7:

- the fab standard's rules and severities;
- the `Default` and `Power` classes;
- one `Power` pattern per net of `boardPowerNets` (`circuits/h7-seed-stack/layout/net-classes.ts`).

No sheet changed: every sha256 in the table above is unchanged. `repair/replay.sh` reaches both project files.
`board.sh` records the second as `BOARD_PRO`.

The board is `h7-seed-stack-power.kicad_pcb`, populated by `make pcb-update` from the root's netlist on KiCad 10's empty
board (`tests/fixtures/pcb/pt2399-core-empty`'s bytes). It is unplaced and has no outline.

- `pcb-board.json` names the model module `circuits/h7-seed-stack/layout/model-boards/power.ts`.
- `model-partition.json` is the model's partition.
- `integration/circuits/h7-seed-stack-boards-populated.test.ts` holds the board to the model and to the pages.

## Laid down (G357, plan 4 Task 3)

**The `power.kicad_sch` page changed after the owner's first verdict; the owner approved the new sheet on 2026-12-16, *"approved"*.** The owner's G357 lays
U2 (LM2940CT-12) from `Package_TO_SOT_THT:TO-220-3_Vertical` to `Package_TO_SOT_THT:TO-220-3_Horizontal_TabDown`. The change is made in the model (`circuits/h7-seed-stack/laid-down.ts`) and written by the author run
(`drafted/h7-seed-stack/tools/author.sh`).

- **What changed:** one line, the part's Footprint field, which is hidden. So the page as drawn is the approved one:
  KiCad 10.0.9 exports the old and new sheets to PDFs that rasterise to identical pixels at 150 dpi.
- **The sha256s:** the old sheet's was `d6d63982d891bee102090f9eb8cfa39bbf3f3743a9acf0e789a71647afd8bf5c`, the new one's is `9743ba38317d9bb6754193c4148ca881fa36eae8e3e7389b148002684c109861`, and `repair/board.sh` records the new one.
  `repair/replay.sh` reaches it.
- **The render:** `power.svg` is the new sheet's `kicad-cli sch export svg`, made by KiCad 10.0.9; the earlier renders
  were made by an older KiCad. The board's other renders are unchanged.

## Anchors (plan 4 Task 4)

`make pcb-geometry` wrote the stack's shared geometry onto `h7-seed-stack-power.kicad_pcb`, from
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
  `d3622513acf35b4b0ccea8384930a5838a03c57912d64819c80789fdd8b78caf`), and the sheet is sha256 `00d48ec827809fae639527fa7a5bd49c0b1173ebb487ff1cf57d56a15ee40d4a` (was `a417755c043ff0d01e2b52545ea7c155674ecf7bed1707e51c8ff4888364e1ff`). It is
  drawn by the shared bus-page scripts, redrawn for the new header: `drafted/h7-seed-stack/bus-page/layout.py`'s
  docstring says how. `bus.svg` is the new sheet's `kicad-cli sch export svg`, made by KiCad 10.0.9.
- **Nothing else changed in the drawing.** The root, the `power` page and both `.kicad_pro` files reached the same
  sha256s as before: the bus block's ports, which are the root's bus sheet pins, are the same nets.
- **How it was made:** the board's `sch` and `netlist` were taken out of `boards/h7-seed-stack-power/perfboard.json` for the
  author run, `bash drafted/h7-seed-stack/tools/author.sh`, since the committed netlist was the old page's export
  (`TOOLING.md` C2), and put back after it. `make netlist-agrees` then re-exported `tests/fixtures/h7-seed-stack-power.net` from the
  new root, and `bash repair/replay.sh` ran with the declaration restored and reached every sha256.
- **The board:** emptied to KiCad 10's empty board (`tests/fixtures/pcb/pt2399-core-empty`'s bytes), then `make
  pcb-update` from the root, `make pcb-model-partition` (`model-partition.json` now carries the new header's pads) and
  `make pcb-geometry`. J38 and J39 now carry the 2 x 14 and 2 x 32 footprints, locked at their anchors. Every other
  footprint's library id and position is the same as on the board before (measured, footprint by footprint).
  `integration/circuits/h7-seed-stack-anchors.test.ts` holds the header pads to the frame.
