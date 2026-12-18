# h7-seed-stack-bypass: the h7 Seed stack's bypass board, drawn one page per block

The circuit: `circuits/h7-seed-stack/drawing/bypass.ts` (`h7SeedStackBypass()`, the stack's bypass board as drawn, with
`DESIGNATORS`, `PIN_NUMBERS`, `PAGE_NOTES`, `drawingPages()` and `PROJECT_SYMBOL_LIBRARIES`, the h7-platform library
alone), two `include()`d
blocks: `bypass` (the bench's bypass block less its four audio junctions J23-J26) and `bus` (the stack header, J38 and
J39). Model-authoritative (`TOOLING.md` step 0): every page is derived from the model. The board is
`boards/h7-seed-stack-bypass/perfboard.json`, kind `pcb`; its `sch` is the root, `h7-seed-stack-bypass.kicad_sch`, and
its `netlist` the root's export, `tests/fixtures/h7-seed-stack-bypass.net`. h7 Seed stack plan 2, Task 6
(`docs/superpowers/plans/2026-12-12-h7-seed-stack-2-schematics.md`).

The project is drawn under design change C3 (`TOOLING.md`, "Multi-page drawing"): one sheet per block, each block's ports
drawn as hierarchical labels, and a root sheet joining them. `kicad-cli`'s export of the root is the evidence of how the
pages connect (`integration/circuits/h7-seed-stack-bypass.test.ts`, the round-trip test's `h7-seed-stack-bypass` entry, and
`sh draughting/pages/verify-root.sh drafted/h7-seed-stack/h7-seed-stack-bypass`). Each block page is checked against its
block of the model by `sh draughting/pages/verify.sh drafted/h7-seed-stack/h7-seed-stack-bypass <block> <sheet>`.

- **The bypass page** is the bench's bypass page (`drafted/h7-seed-bench/h7-seed-bench/bypass.kicad_sch`) less J23-J26:
  its own draft (the block has no junctions, so make draw writes a different draft from the bench's), and the bench's
  `layout.py` and `02-wire.py` with the four junctions' placements and the wires that reached them removed. Each
  jack-end net, a port of the block here (bypass_IN_TIP_L, bypass_IN_TIP_R on K1's COM 3 and 6; bypass_OUT_JACK_L,
  bypass_OUT_JACK_R on K2's), ends in its hierarchical label 200 mil from its relay pin on the pin's row, west of K1 and
  east of K2. GND, which is R10's foot and Q1's source once the four sleeves are gone, is a row from its label past
  R10's drop to Q1's, 200 mil higher than the bench's row. The relays, suppressors and driver keep the bench's places
  and wiring. The page's group caption is "Bypass relays" (the model's, `STACK_PAGE_GROUPS` in
  `circuits/h7-seed-stack/drawing/networks.ts`), not the bench's "Jacks and bypass relays", since no jack is on this
  board (plan 2 controller ruling, Task 6 follow-up). Each script's docstring lists the changes. The title block's
  date is the date of that change (`repair/tools/title_block.py`). The test holds the page's parts to the bench page's
  less J23-J26, each jack-end label to its place, one wire from its relay pin, and the caption.
- **The bus page** is the stack's shared bus page (`drafted/h7-seed-stack/bus-page/`), titled `h7-seed-stack-bypass: bus`.
- **The root** is `assemble-root.ts`'s fixed arrangement, with no PWR_FLAG (`repair/tools/pwr-flag-homes.ts`): every pin
  on the board is passive but Q1's gate (an input, on the private RELAY_GATE net with R9 and R10), so no net has a power
  input. Its `.kicad_pro` excludes seven `label_dangling` errors on root stub labels, declared allowances in
  `repair/tools/erc-allowances.ts` under CR-STACK-ROOT-BUS-PASS-THROUGH-ERC (`docs/h7-seed-stack/decisions.md`, adopted
  by the plan 2 controller on the condition that each allowance names its net and board, which
  `tests/circuits/h7-seed-stack-allowances.ts` holds): 3V3_PU, VA_PROTO, VIN_MOD, VREF_A, V_LED, V_MIDI and
  power_VIN_JACK each reach this board only through its header, on two header pins.

**The relay's names, 2026-12-14 (owner decision G351, `docs/known-gaps.md`).** K1 and K2's symbol is
`h7-platform:G6K-2` and their footprint `h7_platform:Relay_DPDT_Omron_G6K-2P-Y`: KiCad 10.0.5's `Relay:G6K-2` and
`Relay_THT:Relay_DPDT_Omron_G6K-2P-Y`, copied into the h7-platform libraries because later KiCad libraries renamed the
one and renumbered the other's pads. So the project now has a `sym-lib-table` and an `fp-lib-table` naming those
libraries in place (`repair/tools/sym-lib-table.sh`, `repair/tools/fp-lib-table.sh`). The new bypass draft and sheet each
equal the recorded ones with the two names put back (draft `95990910...`, sheet `f12267b5...`), checked by sha256; the
op-lists, the bus page and the root are byte-identical. `bypass.svg` was rendered by KiCad 10.0.9; the others are still
10.0.5's, of unchanged bytes.

The repair is `repair/` (`REPLAY.md` there): `bash repair/replay.sh <new-dir>` reaches every sha256 below from a fresh
`make -C boards/h7-seed-stack-bypass draw`.

## Sheets

| sheet | role | sha256 |
| --- | --- | --- |
| `h7-seed-stack-bypass.kicad_sch` | root | `8c7aec959f098fbd90fd5e1c816e4eab077983ca2541e35c457198b65c59d418` |
| `bypass.kicad_sch` | block bypass | `3f3511fee138986f5fcb0e5b7e4cb258e9f933085e1e44b446c2e5999e92c6e5` |
| `bus.kicad_sch` | block bus | `52875db9d003251f4844f99fed498cac8b8efa873a435026af4dc6617c4e46ed` |

The `.kicad_pro`, `kicad-pro.ts`'s output for this board, is sha256
`3c509e57d9aa7a9c78d1504304c3712e69c2feba58e83b35aed4d7f35e3427c1`; it is not a sheet. The root's blank text,
`assemble-root.ts blank h7-seed-stack-bypass`, is sha256 `176cbda7cefa4e58208f355217a4904522e8db4b97786bcbc26a8b5f2b6145dc`.
Each sheet's `.svg` beside it is `kicad-cli sch export svg` of its committed bytes
(`drafted/h7-seed-stack/tools/render-board.sh`).

## Status

A page's status changes only when the owner records a verdict on its sha256 (`EVALUATING-DRAWINGS.md` §5);
`docs/schematic/verdicts.md` is the authority for it.

| sheet | status |
| --- | --- |
| `h7-seed-stack-bypass.kicad_sch` | approved by the owner, 2026-12-13, *"approved"* (`docs/schematic/verdicts.md`, h7-seed-stack) |
| `bypass.kicad_sch` | approved 2026-12-15, *"all sheets approved"* (`docs/schematic/verdicts.md`), after the relay rename. The verdict of 2026-12-13, *"approved"*, is on sha256 `f12267b5...`, which this sheet equals with the relay's two names put back (G351) |
| `bus.kicad_sch` | approved by the owner, 2026-12-17, *"approved"*, on the sheet redrawn for the split header (`docs/schematic/verdicts.md`, the h7 Seed stack bus page; "The split header" below). His earlier verdict of 2026-12-13, *"Approved"*, was on the old header's sheet, sha256 `9efcc26b1532b7cb2d0991bba3aaa92eca6d81835235f7f3d5ac69bd4ff1849a`, and does not hold for this one |

## The board (plan 4 Task 3)

**CHANGED AFTER THE OWNER'S VERDICT (board settings only), NOT COVERED BY IT.** The `.kicad_pro` is now sha256
`407ae2dc68c74df61e9b567ffa77c48dc22c01247f025a9986e5272ac7c34802`. It is `kicad-pro.ts`'s output (`3c509e57d9aa7a9c78d1504304c3712e69c2feba58e83b35aed4d7f35e3427c1`, above), with the board's settings added by
`drafted/h7-seed-stack/tools/board-settings.ts`, as the bench's was in its Task 7:

- the fab standard's rules and severities;
- the `Default` and `Power` classes;
- one `Power` pattern per net of `boardPowerNets` (`circuits/h7-seed-stack/layout/net-classes.ts`).

No sheet changed: every sha256 in the table above is unchanged. `repair/replay.sh` reaches both project files.
`board.sh` records the second as `BOARD_PRO`.

The board is `h7-seed-stack-bypass.kicad_pcb`, populated by `make pcb-update` from the root's netlist on KiCad 10's empty
board (`tests/fixtures/pcb/pt2399-core-empty`'s bytes). It is unplaced and has no outline.

- `pcb-board.json` names the model module `circuits/h7-seed-stack/layout/model-boards/bypass.ts`.
- `model-partition.json` is the model's partition.
- `integration/circuits/h7-seed-stack-boards-populated.test.ts` holds the board to the model and to the pages.

## Anchors (plan 4 Task 4)

`make pcb-geometry` wrote the stack's shared geometry onto `h7-seed-stack-bypass.kicad_pcb`, from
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
  `d3622513acf35b4b0ccea8384930a5838a03c57912d64819c80789fdd8b78caf`), and the sheet is sha256 `52875db9d003251f4844f99fed498cac8b8efa873a435026af4dc6617c4e46ed` (was `9efcc26b1532b7cb2d0991bba3aaa92eca6d81835235f7f3d5ac69bd4ff1849a`). It is
  drawn by the shared bus-page scripts, redrawn for the new header: `drafted/h7-seed-stack/bus-page/layout.py`'s
  docstring says how. `bus.svg` is the new sheet's `kicad-cli sch export svg`, made by KiCad 10.0.9.
- **Nothing else changed in the drawing.** The root, the `bypass` page and both `.kicad_pro` files reached the same
  sha256s as before: the bus block's ports, which are the root's bus sheet pins, are the same nets.
- **How it was made:** the board's `sch` and `netlist` were taken out of `boards/h7-seed-stack-bypass/perfboard.json` for the
  author run, `bash drafted/h7-seed-stack/tools/author.sh`, since the committed netlist was the old page's export
  (`TOOLING.md` C2), and put back after it. `make netlist-agrees` then re-exported `tests/fixtures/h7-seed-stack-bypass.net` from the
  new root, and `bash repair/replay.sh` ran with the declaration restored and reached every sha256.
- **The board:** emptied to KiCad 10's empty board (`tests/fixtures/pcb/pt2399-core-empty`'s bytes), then `make
  pcb-update` from the root, `make pcb-model-partition` (`model-partition.json` now carries the new header's pads) and
  `make pcb-geometry`. J38 and J39 now carry the 2 x 14 and 2 x 32 footprints, locked at their anchors. Every other
  footprint's library id and position is the same as on the board before (measured, footprint by footprint).
  `integration/circuits/h7-seed-stack-anchors.test.ts` holds the header pads to the frame.
