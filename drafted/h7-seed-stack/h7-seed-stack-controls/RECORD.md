# h7-seed-stack-controls: the h7 Seed stack's controls board, drawn one page per block

The circuit: `circuits/h7-seed-stack/drawing/controls.ts` (`h7SeedStackControls()`, the stack's controls board as drawn,
with `DESIGNATORS`, `PIN_NUMBERS`, `PAGE_NOTES`, `drawingPages()` and `PROJECT_SYMBOL_LIBRARIES = []`): the union of plan
1's controls board over every control fit, so both fits of each control position (plan 2 decision 3), in three
`include()`d blocks: `panel` (the six control positions, the two footswitches and the two LED drivers), `connectors`
(the nine panel jacks and sockets the stack moved here from the power, bypass and io boards: J3, J4-J7, J16-J18, J19;
plan 2 decision 4) and `bus` (the stack header, J38 and J39). Model-authoritative (`TOOLING.md` step 0): every page is
derived from the model. The board is `boards/h7-seed-stack-controls/perfboard.json`, kind `pcb`; its `sch` is the root,
`h7-seed-stack-controls.kicad_sch`, and its `netlist` the root's export, `tests/fixtures/h7-seed-stack-controls.net`.
h7 Seed stack plan 2, Task 8 (`docs/superpowers/plans/2026-12-12-h7-seed-stack-2-schematics.md`).

The project is drawn under design change C3 (`TOOLING.md`, "Multi-page drawing"): one sheet per block, each block's ports
drawn as hierarchical labels, and a root sheet joining them. `kicad-cli`'s export of the root is the evidence of how the
pages connect (`tests/circuits/h7-seed-stack-controls.test.ts`, the round-trip test's `h7-seed-stack-controls` entry, and
`sh draughting/pages/verify-root.sh drafted/h7-seed-stack/h7-seed-stack-controls`). Each block page is checked against
its block of the model by `sh draughting/pages/verify.sh drafted/h7-seed-stack/h7-seed-stack-controls <block> <sheet>`.

- **The panel page** is the box version's panel page (`drafted/h7-seed-prototype/h7-seed-prototype/panel.kicad_sch`,
  whose parts and designators the stack takes back, plan 2 decision 5) less its footswitch headers J12-J15: its own
  draft, and the box version's `layout.py`, `02-wire.py` and `positions.py` copied and edited. Every switch (the six
  control buttons SW1-SW6 and the two footswitches SW7, SW8) is the MB2011, drawn as `Switch:SW_SPDT` (plan 2 decision
  11): pin 2, the common, on the node where the box version's `SW_Push` had its node pin; pin 1 to R_BTN (a button) or
  GND (a footswitch); pin 3, the rest terminal, on no net with a no-connect marker. Each control position's R_BTN moves
  100 mil with pin 1. With the headers gone each footswitch row ends at R_FSW 1250 mil from its R_PU and the footswitch
  band rises 300 to 700 mil. The 3V3_PU link between the two stacks of positions runs 200 mil above the box version's,
  so it crosses the east stack's VREF_A bus alone (the box version's also crossed RV8's VREF_A stub). Both fits are drawn
  at every position, with the one-fit note under the footswitches (below). The page carries the stack's caption,
  "Control positions, footswitches and LEDs". Each script's docstring lists the changes.
- **The one-fit note** (`PAGE_NOTES.panel`, `controlsPageNote` in `circuits/h7-seed-stack/drawing/page-notes.ts`) is
  worded as the h7 pedal's controls pages word theirs, with this board's designators per position, and without the
  pedal's "open row CONTROL-POSITION-VARIANTS" (that row is about the pedal board's footprints; the function's comment
  says why).
- **The connectors page** is laid out fresh (`repair/connectors/layout.py` says the arrangement): three columns of parts
  with their pins east, each signal ending in its hierarchical label east of its pin; the audio jacks (J5, J4, J6, J7),
  then the expression, MIDI and DC jacks (J16, J17, J18, J3), then J19. Each sleeve's GND wire turns up over its part
  to a bus west of its column; the buses and J19's GND pins meet on one GND row along the bottom. The page carries the
  stack's caption, "Panel jacks and sockets".
- **The bus page** is the stack's shared bus page (`drafted/h7-seed-stack/bus-page/`), titled
  `h7-seed-stack-controls: bus`.
- **No PWR_FLAG** (`repair/tools/pwr-flag-homes.ts`): no pin on the board is a power input.
- **The fp-lib-table** names the stack's project footprint library, `h7_seed_stack`
  (`circuits/h7-seed-stack/footprints.pretty`), in place: the pots, switches and jacks carry its footprints.
- **The root** is `assemble-root.ts`'s fixed arrangement. Its `.kicad_pro` excludes four `label_dangling` errors on root
  stub labels, declared allowances in `repair/tools/erc-allowances.ts` under CR-STACK-ROOT-BUS-PASS-THROUGH-ERC
  (`docs/h7-seed-stack/decisions.md`, held by `tests/circuits/h7-seed-stack-allowances.ts`): VA_PROTO, VIN_MOD, V_COIL
  and V_MIDI each reach this board only through its header, on two header pins.

The repair is `repair/` (`REPLAY.md` there): `bash repair/replay.sh <new-dir>` reaches every sha256 below from a fresh
`make -C boards/h7-seed-stack-controls draw`.

## Sheets

| sheet | role | sha256 |
| --- | --- | --- |
| `h7-seed-stack-controls.kicad_sch` | root | `0d12ff325652ad46e92c8d957589a60a6ba8ad74879af5476fd81609b0d9657b` |
| `panel.kicad_sch` | block panel | `a8d43d0f44803edeeb837a1fe67728fa17f54b1f163a2457ba9f7bd6e60888f8` |
| `connectors.kicad_sch` | block connectors | `04b89b1d4745b8b4413c8da88dcd45ef17d882f1696fec5b53b2e3167a63cdfa` |
| `bus.kicad_sch` | block bus | `c4269ce4e098cf9a357bd45ec712961ad9f640a3d0497890533feaccc73c86a6` |

The `.kicad_pro`, `kicad-pro.ts`'s output for this board, is sha256 `1a4d2b51922c4eab179d950bf75d5bcec6af7fed9e66ed5d60a7634cf53d33fd`; it is not a sheet. The root's blank text,
`assemble-root.ts blank h7-seed-stack-controls`, is sha256 `7d6507ee08d1094b8ed5931c6c4d4868cd36be4abffbd3af25744198de0afb1e`. Each sheet's `.svg` beside it is
`kicad-cli sch export svg` of its committed bytes (`drafted/h7-seed-stack/tools/render-board.sh`).

## Status

A page's status changes only when the owner records a verdict on its sha256 (`EVALUATING-DRAWINGS.md` §5);
`docs/schematic/verdicts.md` is the authority for it.

| sheet | status |
| --- | --- |
| `h7-seed-stack-controls.kicad_sch` | approved by the owner, 2026-12-13, *"approved"* (`docs/schematic/verdicts.md`, h7-seed-stack) |
| `panel.kicad_sch` | approved by the owner, 2026-12-13, *"approved"* (`docs/schematic/verdicts.md`, h7-seed-stack) |
| `connectors.kicad_sch` | approved by the owner, 2026-12-13, *"approved"* (`docs/schematic/verdicts.md`, h7-seed-stack) |
| `bus.kicad_sch` | approved by the owner, 2026-12-13, *"approved"* (`docs/schematic/verdicts.md`, h7-seed-stack) |
