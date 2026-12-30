# h7 Seed stack, plan 2: what the drawing loop needs for one schematic per stack board

A research record, written for the author of plan 2 of the h7 Seed stack
(`docs/superpowers/specs/2026-12-12-h7-seed-stack-design.md`). It answers seven questions about how this repository's
drawing loop would take the seven stack boards (`circuits/h7-seed-stack/`) from model to page. **It is not findings for
the register and decides nothing**: every choice it lays out is plan 2's or the owner's.

Every claim cites `file:line` or a command run. The scratch scripts that produced the measurements are not committed;
each is described where its result is used, and each imported the model read-only. Nothing here ran `make draw`,
copperhead or akcli: every "the draft would be" below is an inference from code and precedent, and says so.

Branch `feature/digital-pedal-platform`, `HEAD` `ce7e42a1`.

**One correction to the brief.** The brief speaks of 74 bus nets. Measured (`BUS_PINS` in
`circuits/h7-seed-stack/bus.ts:100`): 78 bus pins, 4 of them reserved (null), so 74 pins carry a net, but those 74 pins
carry **61 distinct nets** (GND, VA_PROTO and VREF_A sit on several pins each, `bus.ts` `COLUMNS`). Every count of
"bus nets" below is of the 61 distinct nets.

---

## 1. What a new multi-page, model-authoritative board needs for `make draw`

### The minimal set, read off how `h7-seed-bench` is wired in

| item | where the bench has it | what reads it |
| --- | --- | --- |
| `boards/<board>/perfboard.json` with `"kind": "pcb"`, `"circuit"`, `"export"` | `boards/h7-seed-bench/perfboard.json` | `tools/perfboard/declaration.ts:198-214` |
| `boards/<board>/Makefile`, the one include line | `boards/h7-seed-bench/Makefile` | `make/perfboard.mk:82-83` (`draw` runs `tools/cli/draw.ts` from `$(CURDIR)`) |
| `"sch"` + `"netlist"`, optional and only as a pair | the root sheet and `tests/fixtures/h7-seed-bench.net` | `declaration.ts:198-205`; absent on a `pcb` board, `make draw` prints `NO INDEPENDENT NETLIST:` and drafts anyway (`TOOLING.md:967-979`, design change C2) |
| the export named in `"export"`: a **zero-argument** function returning the board `Network` | `h7SeedBench()`, `circuits/h7-seed-bench/board.ts:137-141` | `tools/draught/akcli-ops.ts:55-62` (`networkFrom` calls `builder()` with no argument); `draughting/pages/board.ts:117-120` |
| `drawingPages()` | `board.ts:168-170`, via `drawingPagesFromNetwork` | `tools/draught/draw-intent.ts:167-176`; `draughting/pages/board.ts:123-129` |
| `DESIGNATORS` | `circuits/h7-seed-bench/designators.ts:20-85`, re-exported `board.ts:44` | `draughting/pages/board.ts:140`; `tools/draught/intent-from-network.ts:62-72` refuses a component with none |
| `PIN_NUMBERS` (per kind) | `board.ts:69-72` | `draughting/pages/board.ts:141`; `lib/kicad/from-network.ts:75-95` (`pinNumberFor`) |
| `PAGE_GROUPS`, one caption per block | `board.ts:93` | passed to `drawingPagesFromNetwork`; `tools/draught/drawing-pages.ts:122-138` refuses a block with no caption and a caption with no block |
| `PROJECT_SYMBOL_LIBRARY` or `PROJECT_SYMBOL_LIBRARIES` | `board.ts:52` | **required by the page tools even when no part uses one**: `draughting/pages/board.ts:121-122` calls `need("PROJECT_SYMBOL_LIBRARY")` when the list is empty |
| `tests/circuits/<board>.test.ts` | `tests/circuits/h7-seed-bench.test.ts` | a `pcb` board's `make check` fails naming it when absent (`TOOLING.md:946-951`) |
| a `PROJECTS` entry | `tests/circuits/drafted-kicad-round-trip.test.ts:165-173` | see question 6 |
| the board's tables under `drafted/<circuit>/<board>/repair/tools/`: `pwr-flag-homes.ts`, `cross-page-drivers.ts`, `erc-allowances.ts`, `title_block.py` | `drafted/h7-seed-bench/h7-seed-bench/repair/tools/` | `TOOLING.md:1132-1141`: "A missing table is refused ... an empty table would be a claim about the board that nobody made" |
| `PAGE_NOTES` | `board.ts:159-162` | read by the board's own `layout.py` and a page-notes test, not by the shared tools (`repair/seed/layout.py:71-80`) |

The drafted directory's **basename must equal the `boards/` directory name**: `draughting/pages/board.ts:96-104` takes
`path.basename(dir)` and opens `boards/<name>/perfboard.json`. So a board named `h7-seed-stack-seed` is drafted under
`drafted/h7-seed-stack/h7-seed-stack-seed/`.

### One circuit module cannot serve seven boards; each board needs its own `boards/<name>/` and its own module file

- `drawingPages`, `DESIGNATORS`, `PIN_NUMBERS` and the library export are fixed export NAMES, read off the module
  (`draughting/pages/board.ts:108-143`; `draw-intent.ts:167-176`). A module can carry one `drawingPages`, so it can
  describe one board's pages.
- `drawingPages()` and the `"export"` builder are called with no argument (`akcli-ops.ts:59`; `draughting/pages/board.ts:119`),
  while Plan 1's `boardNetwork(fits, board)` takes two (`circuits/h7-seed-stack/boards.ts:61`). The board and, for
  controls, the fit set have to be fixed inside the module.
- Every existing board has its own module, including the five Pultec boards and the five transistor-preamp boards
  (`boards/*/perfboard.json`, listed with `tr` over each file).

So seven `boards/h7-seed-stack-<board>/` directories, each with a `perfboard.json` naming its own module. The modules can
be thin: each re-exports one shared `DESIGNATORS`, `PIN_NUMBERS` and library list and fixes `board` (and, for controls,
the fit set) in a zero-argument builder and a zero-argument `drawingPages`. Nothing found prevents that; no board does it
yet.

### What `boardNetwork` gives today, measured, and what the drawing path refuses in it

A scratch script called `boardNetwork(fits, board)` for every board (all-pot fits; every board but controls gives one
network for all 64 fits, measured by JSON over `CONTROL_FIT_COMBINATIONS`; controls gives 64) and passed the result to
`drawingPagesFromNetwork` with the bench's `DESIGNATORS`, `PIN_NUMBERS` and a caption per block:

| board | components (header) | board ports | bus nets its own parts use | blocks | first refusal |
| --- | --- | --- | --- | --- | --- |
| controls | 59 (2) | 67 | 32 / 61 | panel (40), io (1) | 16 components "belong to no block" |
| power | 36 (2) | 61 | 9 / 61 | power (34) | `bus_power_1`, `bus_power_2` belong to no block |
| bypass | 11 (2) | 61 | 11 / 61 | bypass (9) | the header belongs to no block |
| audio_in | 44 (2) | 61 | 7 / 61 | audio_in (42) | the header belongs to no block |
| audio_out | 43 (2) | 61 | 7 / 61 | audio_out (41) | the header belongs to no block |
| io | 44 (2) | 61 | 31 / 61 | io (42) | the header belongs to no block |
| seed | 6 (2) | 66 | 33 / 61 | seed (4) | the header belongs to no block |

The refusal is `drawing-pages.ts:140-147` ("A multi-page board's root sheet holds only the block sheets and their
wiring, so every part must come in through include()"). On controls the loose parts are the moved panel parts:
`power_j_dc`, `bypass_j_in_l/r`, `bypass_j_out_l/r`, `panel_rv_pos1`-`6` (or `panel_sw_btn<n>` under a button fit),
`panel_sw_fsw1/2`, `io_j_exp`, `io_j_midi_out/in`: the bench rig adds its off-board parts outside the block records.

Three further gaps, each measured:

1. **The header has no symbol.** `headerPart` (`boards.ts:22-28`) sets `mpn`, `footprint`, `pads`, `electricallyInert`
   and `pinField`, and no `symbol`; `libIdFor` (`intent-from-network.ts:74-84`) refuses a part with no `part.symbol`.
   The trial in question 2 gave the two parts `Connector_Generic:Conn_02x20_Odd_Even` and `Conn_02x19_Odd_Even`; both are
   on disk with pins numbered `1`-`40` and `1`-`38` (read from
   `/Applications/KiCad/KiCad.app/Contents/SharedSupport/symbols/Connector_Generic.kicad_sym` by a scratch script),
   and the model numbers the header's pins `"1"`.. (`boards.ts:24-25`), which `pinNumberFor` passes through as numbers
   (`from-network.ts:84-85`; the bench's `PIN_NUMBERS.connector` remaps no numeric key, measured). Whether those are the
   symbols plan 2 wants is plan 2's choice.
2. **Block port maps no longer match the board.** Measured per block (all-pot fits):
   - bus nets a block's parts use that its port map does not carry: power `power_VIN_JACK`; bypass `bypass_IN_TIP_L`,
     `bypass_IN_TIP_R`, `bypass_OUT_JACK_L`, `bypass_OUT_JACK_R`; io thirteen `io_*` nets (EXP, MIDI and USB); controls'
     io block six `io_USB_*`/`io_VBUS` nets. Drawn as they stand, each would be a LOCAL label on its page
     (`drawing-pages.ts:69-81`) and would not reach the header.
   - ports reaching no pin of the block on this board: controls' panel `VREF_A`, controls' io block seventeen of its
     eighteen. `drawing-pages.ts:170-176` refuses such a port.
3. **`DESIGNATORS` has no entry** for the header, the moved panel parts, or (under a button fit) `panel_sw_btn<n>`
   (question 4).

---

## 2. The root sheet: can it hold the two header connectors?

**No, not with the tools and checks as they are.** Four places say so:

- `tools/draught/assemble-root.ts:65-95`: the root op-list is one `add_sheet` per block, one sheet pin per port, a wire
  stub and a LOCAL label naming the parent net. There is no op for a part.
- `tools/draught/drawing-pages.ts:140-147`: every component must be in a block.
- `tests/circuits/drafted-project.ts:157`: `placedReferences(<root>)` must be `[]` (`placedReferences`,
  `drafted-project.ts:110-118`, skips only `#` references), and `:159-164` require every component on its own block's
  sheet.
- `TOOLING.md:1065-1082` describes the root as sheets, pins, stubs and labels only.

What `draughting/pages/root-flags.ts` adds (its header, lines 1-37): one `place_pwr_flag` per net that the board's
`pwr-flag-homes.ts` homes on the root sheet, put at a stub label chosen by a fixed rule; `#FLG` references, which
`placedReferences` skips. That is the only part-like thing a root carries.

### The nearest supported shapes, both trialled

A scratch script built each shape from `boardNetwork` and ran it through `validateNetwork`, `drawingPagesFromNetwork`
and `arrangeRoot` (`tools/draught/root-arrangement.ts:168`), with the bench's designators and placeholder references
for the header. Both pass all three on every board once the gaps in question 1 are closed in the trial network (header
symbol given; every part in a block; each block's ports = its existing ports that reach a pin, plus every net it shares
with another block or with the board's ports).

**(a) The header as a block page of its own (`bus`).**

| board | pages: ports (of which one-pin) | root arrangement |
| --- | --- | --- |
| controls | panel 20 (10), io 14 (10), power 2 (2), bypass 5 (3), bus 61 (52) | fits US Letter; bus sheet 61 pins down the west edge, 6200 mil tall |
| power | power 10 (0), bus 61 (52) | fits |
| bypass | bypass 11 (9), bus 61 (52) | fits |
| audio_in | audio_in 7 (2), bus 61 (52) | fits |
| audio_out | audio_out 7 (0), bus 61 (52) | fits |
| io | io 31 (19), bus 61 (52) | fits |
| seed | seed 38 (36), bus 61 (52) | fits |

Two measured consequences (a scratch script comparing each generated intent with the committed
`drafted/h7-seed-bench/h7-seed-bench/repair/<block>/intent.json`, using the bench's designators and `PAGE_GROUPS`
captions):

- **audio_in, audio_out and seed: the stack page's intent is identical to the bench's committed intent.** copperhead's
  draft is deterministic (`TOOLING.md:335`), so `make draw` would write the bench's draft bytes for these three, and the
  bench's `layout.py` and `02-wire.py` would apply to them as they stand. That is an inference: no draft was made. The
  bench has the precedent: its codec and sai_iso pages took "the same intent; make draw writes the box version's draft
  byte for byte" and differ from the box version's committed page "in the title, the date and nothing else"
  (`drafted/h7-seed-bench/h7-seed-bench/RECORD.md:136-142`).
- **The bus page's intent is identical on all six one-block boards** (1 distinct intent across them, measured) when the
  two header parts carry the same designators on every board. So one bus `layout.py` and `02-wire.py` would serve every
  board, with only the title differing. Controls was not in that comparison. Its bus page draws the same header on the
  same nets, so the same result is expected there; it was not measured.

power, bypass and io differ from the bench's intents in exactly the removed junctions and the nets they carried (the
bench's J22; J23-J26; J35-J37 and J19, measured part by part and net by net).

**(b) The header on the board's own block page** (one-block boards only; every board port becomes a block port).
Measured: power 62 ports (51 one-pin), bypass 61 (43), audio_in 61 (47), audio_out 61 (47), io 61 (24), seed 66 (27).
Every root then has one sheet carrying 61-66 sheet pins. All six fit US Letter by `arrangeRoot` (one edge, 6200-6700 mil).
This shape changes the intent of every page, so no bench draft is reused byte for byte.

**A one-page board (`drawingIntent()`, no root) does not take the pass-through nets.** `intentFromNetwork` puts every
net with a pin into the intent (`intent-from-network.ts:110-121`), and copperhead refuses a net with fewer than two
endpoints (`draughting/copperhead/src/kicad/draft/ir.ts:334`, "a net needs at least two"). On every stack board most bus
nets reach one header pin (52 of 61 on the bus page above). Only the C3 path leaves one-pin ports out of the intent and
labels the pin afterwards (`drawing-pages.ts:22-25`, `:180-184`; `TOOLING.md:1041-1043`). So "one KiCad schematic per
board" can be met as one KiCad project (root plus sheets) per board, but not as one sheet per board, without a tool change.

### What existing boards do with a connector that joins pages

The Seed sockets: the bench's seed page holds the two 1 x 20 sockets alone (plus two test pads), every pad a stub west
to a label that op-list 04 turns into the block's hierarchical label (`repair/seed/layout.py:21-25`,
`repair/seed/02-wire.py:27-33`). The pedal's interface page is the same arrangement (`repair/seed/layout.py:6-13` says the
bench took it "unchanged" from `drafted/h7-platform/h7-pedal/repair/interface/layout.py`). Shape (a)'s bus page is that
shape with a 2-row header. `Conn_02x20_Odd_Even` has pins on both sides, so its labels would stand in two columns.

### Pass-through nets, in each shape

Taking the seed board, whose parts use 33 of the 61 bus nets:

- **(a)**: all 61 nets are hierarchical labels on the bus page (52 of them on one header pin each; reserved pins J?.35-38
  of the 19-column part get no-connects, seen in the controls trial's intent). The root has a 61-pin bus sheet and a
  38-pin seed sheet; 33 parent-net labels join seed pins to bus pins, and the other 28 bus sheet pins end in a stub
  label of their own, joined to nothing else on that board. The seed page itself is the bench's.
- **(b)**: the seed page carries both sockets, both header parts and 66 port labels, 27 of them on one pin; the root
  has one 66-pin sheet whose stub labels join nothing, since there is no second sheet.

---

## 3. Start from the bench's approved page, or draft fresh?

### What "repair" means on the bench's pages

The bench's repair does not keep copperhead's wiring. `draughting/pages/page.py:9-21` (`place_ops`): op-list 01
"Delete[s] every wire, label, junction and no-connect copperhead drew, then move[s] and orient[s] every part to the
layout", and refuses "one whose parts are not the layout's". `Wiring` (op-list 02) then draws every wire from
`02-wire.py`. A page is therefore its draft's parts, placed by `layout.py` (keyed by **reference designator**,
`repair/seed/layout.py:34-40`), wired by `02-wire.py`. The steps per block are `repair/replay.sh:132-167`: `ports.ts`,
`net_strokes.py`, `place.py`, `pins.py`, `02-wire.py`, `hierarchical-labels.ts ops` and `check`, `text_edits.py`,
`write-footprints.ts`.

### Tools for the three operations

| operation | tool | precedent |
| --- | --- | --- |
| delete a part (a junction) | on a fresh draft, nothing: the part is not in the model, so not in the draft; `layout.py` loses its entry. On an existing sheet, akcli `delete_component` (op name in `draughting/venv-akcli/.../akcli/opspec.py`) | `drafted/h7-platform/h7-carrier/repair/carrier/01-strip.py` (strips an owner-verdict flat page, deleting wiring by uuid, keeping its parts); `drafted/transistor-preamp/transistor-preamp-staged/repair/01-fixed-stage-one.json:6` (`delete_component`) |
| add a part (the header, the moved panel parts) | on a fresh draft, copperhead draws it from the intent and `layout.py` gains an entry. On an existing sheet, akcli `place_component` | `place_component` appears in no `drafted/` repair; only in `draughting/pages/one-block-root.ts:84` (scratch stand-ins, never committed) and in `docs/research/2026-10-29-low-boost-in-thompson-bell-idiom/ops-v*.json` |
| turn an on-page net into a port label | make the net a port of the block in the model; `02-wire.py` puts a LOCAL label of the port's name on a wire end (`w.label`, `repair/seed/02-wire.py:33`); `tools/draught/hierarchical-labels.ts ops` turns it into the hierarchical label (`:77-82`), and `check` is the post-condition. akcli also has `rename_net` (opspec) | every bench page (`replay.sh:154-159`) |

### Which is less work, counted in steps redone

Either path has to edit `layout.py` and `02-wire.py`: `place_ops` refuses a sheet whose parts differ from the layout
(`page.py:9-11`), and every wire is redrawn by `02-wire.py`. Starting from the bench's committed sheet adds steps the
fresh draft does not need:

- a strip op-list (as `01-strip.py`): delete the junctions and the bench's wiring;
- a `place_component` op per added part, a path no committed repair has used, and the symbol each new part needs then
  has to come in by that op (whether akcli embeds the library symbol on `place_component` was not checked);
- a replay that starts from the bench page's sha256 (`TOOLING.md:501-503`) rather than from `make draw`.

The fresh draft gets the added parts, with their symbols embedded, from copperhead. The bench itself was made this way:
each of its pages is a fresh `make draw` repaired by the box version's scripts, copied and edited
(`drafted/h7-seed-bench/h7-seed-bench/RECORD.md:136-145`, "Where each page came from"; `repair/REPLAY.md:88-90`).

Per board, in shape (a), what has to be redone beyond the fixed per-board steps (perfboard.json, module, test file,
tables, library tables, `replay.sh`/`REPLAY.md`/`RECORD.md`, root, render, show):

| board | block page | bus page |
| --- | --- | --- |
| audio_in, audio_out, seed | the bench's `layout.py` and `02-wire.py` with the title changed (seed's note kept); the intent is the bench's (measured) | the shared bus layout |
| power | the bench's scripts less J22, with `power_VIN_JACK` (D1.2, D2.2) ending in a port label where J22 stood | shared |
| bypass | the bench's scripts less J23-J26; the four jack-end nets end in port labels at K1 and K2. The bench rearranged that region for the junctions (`RECORD.md:147-149`) | shared |
| io | the bench's scripts less J35, J36, J37 and J19; thirteen nets end in port labels: the EXP, MIDI and USB regions are rewired | shared |
| controls | panel: the box version's panel layout draws both fits per position (`drafted/h7-seed-prototype/h7-seed-prototype/repair/panel/layout.py:6-26`, its parts keyed RV5-RV10, SW1-SW8), less its J12-J15 footswitch headers; the bench's panel layout is built round junctions J27-J34 (`RECORD.md:151-153`). The moved jacks, DC jack and USB receptacle: the box version's power, bypass and io pages place J3, J4-J7, J16-J18 and J19, but its audio jacks use `Connector_Audio:NMJ6HCD2` (`grep lib_id drafted/h7-seed-prototype/h7-seed-prototype/bypass.kicad_sch`), not the stack's `AudioJack3_SwitchTR`, so those pin positions do not carry over | shared |

In shape (b) every page in the table above also gains the two header parts and 43-51 one-pin port labels, and
audio_in, audio_out and seed no longer reuse a bench draft.

---

## 4. Symbols, pin numbers and designators for the substituted panel parts

### Symbols

Every stack part except the header names a stock KiCad library symbol (scratch script over both extreme fit sets: no
symbol outside `Device`, `Connector`, `Connector_Generic`, `Connector_Audio`, `Switch`, `Relay`, `Diode`,
`Transistor_FET`, `Amplifier_Operational`, `Regulator_Linear`, `Converter_DCDC`, `74xx`, `Isolator`; the header names
none). The substitutions' symbols (`circuits/h7-seed-stack/panel-parts.ts:71`, `:85`, `:102`, `:115`, `:128`) are on
disk, pins read from `/Applications/KiCad/KiCad.app/Contents/SharedSupport/symbols/` by a scratch script:

| part | symbol | symbol pin numbers | model pins | footprint pad names (`circuits/h7-seed-stack/footprints.pretty/`) |
| --- | --- | --- | --- | --- |
| ACJS-MV-5 (4 audio jacks, expression jack) | `Connector_Audio:AudioJack3_SwitchTR` | `R`, `RN`, `S`, `T`, `TN` | `T`, `R`, `S`, `TN`, `RN`, `SN` | `1`-`5` |
| PJ-011A | `Connector:Barrel_Jack_Switch` | `1`, `2`, `3` | `1`, `2`, `3` | `1`, `2`, `3` |
| ACJS-MV35-3 (MIDI) | `Connector_Audio:AudioJack3` | `R`, `S`, `T` | `T`, `R`, `S` | `1`, `3`, `4` |
| MB2011SS1G03 (buttons, footswitches) | `Switch:SW_Push` | `1`, `2` | `1`, `2` | `1`, `2`, `3` |
| PTV09A-6 (kept) | `Device:R_Potentiometer` | `1`, `2`, `3` | `ccw`, `wiper`, `cw` -> `1`, `2`, `3` | `1`, `2`, `3`, `MP` |
| WP7113ID (kept) | `Device:LED` | `1` (K), `2` (A) | `cathode`, `anode` | |
| USB4085-GF-A (feedthrough, unchanged) | `Connector:USB_C_Receptacle_USB2.0_16P` | as on the bench | | |

**One refusal is certain on the controls page.** Every ACJS-MV-5 carries model pin `SN` on NC; `PIN_NUMBERS.switch`
maps `SN` to `"SN"` (bench `PIN_NUMBERS.switch`, printed); `intentFromNetwork` puts an NC pin in `noConnect`
(`intent-from-network.ts:115-117`); and copperhead refuses `noConnect "REF.SN": REF has no pin SN`
(`draughting/copperhead/src/kicad/draft/ir.ts:405`). The controls trial's intents carry `J4.SN`, `J5.SN`, `J6.SN`,
`J7.SN` and `J16.SN`. `docs/h7-seed-stack/decisions.md:59-60` already records the symbol's missing SN pin as open; this
adds that copperhead refuses the draft on it.

**One mismatch, not a drawing refusal, for whoever populates a PCB from these pages.** For ACJS-MV-5, ACJS-MV35-3 and
MB2011 the symbol's pin numbers (letters, or `1`/`2` mapped to pads `2`/`1` by `MB2011_PADS`, `panel-parts.ts:62`) are not
the footprint's pad names. The bench populates its board from its pages' netlist (`RECORD.md:107-111`), whose pin numbers
are the symbol's. The bench's SJ1-3523N avoided it because "the symbol and the footprint ... both number by letter"
(`circuits/h7-seed-bench/symbol-pin-tables.ts:113-116`). `PIN_NUMBERS` is per kind (`from-network.ts:84`), and a
single-unit part keeps the per-kind path even when it declares `symbolPins` (`TOOLING.md:1197-1198`), so the numbering
cannot be fixed part by part without either a different symbol or a different footprint. Not settled here.

**Pin tables.** `SEED_PIN_TABLES` (`circuits/h7-seed-bench/symbol-pin-tables.ts:53-118`) has entries for the bench MPNs
`PJ-057AH` and `SJ1-3523N`, held by `tests/circuits/h7-seed-bench-symbols.test.ts`; none for PJ-011A, ACJS-MV-5,
ACJS-MV35-3 or MB2011SS1G03, and no stack test reads symbol pins (`grep` over `tests/circuits/h7-seed-stack*.ts`).

**Project symbol library.** No stack part needs one (above), but `draughting/pages/board.ts:121-122` refuses a module that
exports none. The bench exports `[h7-platform, h7_seed_bench]` (`board.ts:52`). After G343 none of the bench's parts uses
either, measured over the stack boards, which are the bench's parts less the junctions.

**Footprint library.** The moved panel parts use `h7_seed_stack:` footprints (`panel-parts.ts:70`, `:84`, `:101`,
`:114`; `ALREADY_PANEL_MOUNT` `:141`). The bench replay writes model footprints into the sheets' Footprint fields and
checks an `fp-lib-table` naming `h7_seed_bench` (`repair/replay.sh:121-128`, `:162-163`). A controls board needs one
naming `h7_seed_stack` (`circuits/h7-seed-stack/footprints.pretty/`).

### Designators

`circuits/h7-seed-bench/designators.ts` is a hand-written, committed map, "never regenerated" (`:8-10`), one numbering
across every page (`:3-4`). Junctions are J22-J37 (`:12-13`). **The bench retired, "never reused", the designators of the
parts that left its board: J3-J7, J12-J18, RV5-RV10 and SW1-SW8** (`:13-15`), and the codec path's (`:17-18`).

The stack has no `DESIGNATORS` of its own. Measured (union of controls over all 64 fits): the ids with no bench
designator are `power_j_dc`, `bypass_j_in_l/r`, `bypass_j_out_l/r`, `panel_rv_pos1`-`6`, `panel_sw_btn1`-`6`,
`panel_sw_fsw1/2`, `io_j_exp`, `io_j_midi_out/in`, and the headers. **Every one of those ids except the headers has a
designator in the box version's map**, `circuits/h7-seed-prototype/designators.ts` (scratch script): J3, J4-J7,
RV5-RV10, SW1-SW6, SW7, SW8, J16, J17, J18. Those are the numbers the bench retired. Whether the stack takes them back
(and so lines up with the box version) or numbers afresh is a decision for plan 2; the bench's retirement rule speaks
of the bench board. `io_j_usb` keeps J19 in the bench's map. The header needs new designators; the bench's highest
connector is J37. In shape (a) the same two designators on every board make the six measured bus-page intents
identical (question 2). Each board is its own KiCad project, so a designator need only be unique within a board. Whether
the stack keeps the bench's one numbering across all seven boards is plan 2's to state.

---

## 5. Alternates: one position, two parts, fit one, drawn on one page

**There is direct precedent, in the model, on approved pages and in the population code.**

- `circuits/h7-platform/pedal-population.ts:13-15` (CR-PEDAL-POPULATION, class `VARIANT_POSITIONS`): "the six control
  positions, whose fit (pot or button) is a per-effect choice with no default. Both fits are modelled and drawn; the
  page note says exactly one is placed per position."
- The h7 pedal's controls_a and controls_b pages carry that note (read from the sheets' `(text ...)`): "Each control
  position is fitted per effect with a pot or a button: exactly one fit is placed per position. Both fits are drawn
  ...". Owner verdict *"approved"*, 2026-11-13 (`docs/schematic/verdicts.md:782-806`). That entry says the verdict "records
  no owner decision ... on CR-PEDAL-POPULATION (both fits of each control position drawn)" (`:799-801`).
- The box version models both fits on its board (`circuits/h7-seed-prototype/blocks/panel.ts:18-21`, `:105-122`) and its
  panel page draws RV5-RV10 and SW1-SW6 (References read from
  `drafted/h7-seed-prototype/h7-seed-prototype/panel.kicad_sch`). Owner verdict recorded at `verdicts.md:938` on.
- The population code: `Alternative` (`circuits/h7-seed-bench/population.ts`, imported by `manifest.ts:39`) is an id and
  `options: option -> component ids`; the bench's `BOARD_CONTROL_FITS` (`manifest.ts:46-50`) and
  `withControlFits`/`CONTROL_FIT_COMBINATIONS` (`manifest.ts:64-74`). The box version's options are
  `{ pot: [rv_pos<n>], button: [sw_btn<n>, r_pu<n>] }` (`blocks/panel.ts:124-128`).
- Nothing in `lib/model` carries population state: `Component` and `PartSpec` have no fit field
  (`pedal-population.ts:4-6` says so, and `lib/model/types.ts:57-80` has none).

**The controls board as the union over `CONTROL_FIT_COMBINATIONS`**, built by a scratch script (each component id taken
once from `boardNetwork(fits, "controls")` over all 64 fits):

- 65 components (including the two header parts); **0 ids whose definition differs between fits** (JSON compared); all
  six `panel_rv_pos<n>` and all six `panel_sw_btn<n>`; `panel_r_pu<n>` is present in every fit.
- Board ports: the union of the 64 port sets carries `panel_POS<n>_BTN` as ports (dangling under a pot fit,
  `boards.ts:69`, `danglingNets`). In the union each has two pins (`panel_r_btn<n>`, `panel_sw_btn<n>`), so the trial
  dropped them as ports.
- **`validateNetwork` accepts it** (scratch run: "validateNetwork: OK"), both with those six ports kept and with them
  dropped.
- In shape (a), with every part in a block and the box version's designators for the parts the bench retired,
  `drawingPagesFromNetwork` accepts it: panel 54 parts (14 ports, 4 one-pin), io 4 parts, power 1, bypass 4, bus 2; and
  `arrangeRoot` fits it. The only refusal ahead would be copperhead's on `SN` (question 4).

So "the controls page shows both alternatives per position" is the shape the pedal and box version already have, with
its note. Plan 1's `boardNetwork(fits, "controls")` builds one fit; a drawing module for controls has to build the
union itself (no function does today).

---

## 6. Registering a drafted page, and recording verdicts

- **The round trip.** Add an entry to `PROJECTS` in `tests/circuits/drafted-kicad-round-trip.test.ts:119-174`
  (`board`, `dir`, `netlist`, `model()` returning the network, designators and `pinNumbersFromTable`). For each entry it
  exports the root with `kicad-cli` and requires it to say what the committed fixture says, with no component-identity
  or net-membership finding, plus a one-pin-moved control (`:176-190`). This needs the board's `netlist` fixture, which
  exists only once the page is committed and `perfboard.json` declares `sch`/`netlist` (`TOOLING.md:981-993`).
- **The project tests**, `registerDraftedProjectTests` (`tests/circuits/drafted-project.ts:131-168`): every sheet's
  sha256 against `RECORD.md`, a rootless-record control, every model component drawn exactly once on its own block's
  sheet and none on the root. The pedal, carrier and module call it from their own test files; **the bench and the box
  version do not** (`grep -l registerDraftedProjectTests tests`).
- **`RECORD.md` conventions.** `TOOLING.md:1084-1088`: a table row per sheet with the file name in backticks, its role
  (`root` or `block <name>`) and its sha256 in backticks; `repair/` with a directory per block plus `root/` and one
  `replay.sh` reaching every sha256. The parser used by `registerDraftedProjectTests` reads only a three-column row:
  `/^\| \`([^\`]+\.kicad_sch)\` \| (root|block [A-Za-z0-9_]+) \| \`([0-9a-f]{64})\` \|$/` (`drafted-project.ts:72`),
  and refuses a table without exactly one root row (`:75-80`). The bench's table has a fourth `status` column
  (`RECORD.md:70-79`), so it would not parse there. The bench's `RECORD.md` also carries "Where each page came from"
  (`:136-154`), the verification set before and after (`:156`), and the replay (`:218`).
- **Verdicts.** `docs/schematic/verdicts.md` records the owner's words verbatim, bound to the sha256 of each sheet shown
  (`verdicts.md` header; `EVALUATING-DRAWINGS.md` §5). The bench's entry is the pattern: sheets with sha256, produced by,
  shown (how and the exact question), the verdict verbatim, and "what this entry does not claim"
  (`verdicts.md:1026-1079`, with the G343 sub-entry). A verdict on a bench page does not carry to a stack page: any change
  of bytes leaves a sheet without a verdict (`RECORD.md:28-30`).
- **`make check`.** A `pcb` board needs `tests/circuits/<board>.test.ts` (`TOOLING.md:949-951`), so seven boards need
  seven test files.

---

## 7. What `TOOLING.md` and the skill say that bears on the above

- **The draft step is skipped for a repair of an existing page** (`TOOLING.md:319-323`; skill `SKILL.md:89-94`: "Re-drafting
  a page he has accepted throws away work only he is positioned to have approved"). The rule is about re-drafting the
  page he accepted. A stack page is a different board's page, and the bench is the worked example of a fresh draft
  repaired by another board's scripts (question 3). That is a reading of the rule. Plan 2 should state the reading it
  takes and why, since the owner has not ruled on it.
- **A replay starts from `make draw`, or from the previous committed sha256 when the draft was skipped**
  (`TOOLING.md:477-503`); "replay before you commit"; the repair is committed under `drafted/<circuit>/<board>/repair/`.
- **Block pages carry no power symbols**: every net is `kind: "signal"`, so ground and rails are labelled wires
  (`TOOLING.md:1034-1040`, `:1155-1157`). **A port reaching one pin is left out of the intent** and labelled on its pin
  (`:1041-1043`).
- **The root's arrangement is a fixed rule** (`root-arrangement.ts`), and **every akcli root needs
  `draughting/repair/root_pin_justify.py`**; on a root, `draughting/measure/root_sheets_fit.py` is the paper check
  (`TOOLING.md:1065-1082`; `SKILL.md:117-124`).
- **One level of hierarchy only** (`TOOLING.md:1145-1146`).
- **Every page is re-papered to US Letter**; `make draw` does it (`TOOLING.md:350-376`).
- **Collapse duplicate on-page labels into a wire, always** (`TOOLING.md:650-653`).
- **Each board's tables are required and held to the model**: `pwr-flag-homes.ts`, `cross-page-drivers.ts`,
  `erc-allowances.ts` (`TOOLING.md:1132-1141`). Two code comments bear on a stack board alone, whose rails and many
  signals are driven from another board through the header. (1) "A single passive pin, which KiCad's ERC counts as
  driving an input", but "KiCad's ERC does not count a passive pin as driving a `power_in`"
  (`draughting/pages/one-block-root.ts:20-28`). (2) A cross-page driver entry must be "cleared by its real driver on the
  assembled root" (`draughting/pages/root-drivers.ts:1-6`), and `root_erc.py` fails on any ERC error. From those two
  comments, the header's passive pins would satisfy ERC for signal inputs, and each bus rail that reaches a `power_in`
  pin would need a PWR_FLAG homed on the root. That is inference: no stack board's ERC was run.
- **No `.kicad_pro` is written by the C3 tooling**; a board may commit one (`TOOLING.md:1147-1152`). The bench's
  `kicad-pro.ts` step is in its replay (`repair/replay.sh:191-192`).
- **Never withhold a page for a layout reason; only an electrical fault (connectivity against the model, or ERC) may**
  (`EVALUATING-DRAWINGS.md` §3; `SKILL.md:301-317`). **Send the renders first, with a question and nothing else**
  (`EVALUATING-DRAWINGS.md` §4; `SKILL.md:319-335`). The spec names "each board's schematic page" among the drawings the
  owner judges (`docs/superpowers/specs/2026-12-12-h7-seed-stack-design.md:195-196`).
- **Group assignment has no stated method** (`TOOLING.md:340-348`, `:837-839`). On a C3 board that question becomes
  "which blocks", which is plan 2's (controls: one block per bench block it draws from, as Plan 1's records give, or one
  controls block).

---

## What this record could not settle

- **The draft bytes.** That `make draw` would write the bench's drafts for audio_in, audio_out and seed in shape (a), and one
  draft for the bus page on every board, is inferred from identical intents and copperhead's determinism. No draft was
  made. The first stack `make draw` settles it, by comparing sha256 with the bench's `draft_sha`
  (`repair/replay.sh:36-47`).
- **Whether akcli's `place_component` embeds the library symbol and writes a page the shared tools accept.** It was not
  run; it matters only if plan 2 starts from the bench's sheet bytes.
- **ERC on a stack board.** Which rails need a root PWR_FLAG, and whether any signal input is left undriven, was not
  measured (question 7, inference only).
- **The ACJS-MV-5 `SN` pin** (copperhead refuses it) and **the symbol-pin versus footprint-pad numbering** of
  ACJS-MV-5, ACJS-MV35-3 and MB2011. Both have to be resolved in the model or the symbol choice before the controls page
  drafts. The first is already open in `docs/h7-seed-stack/decisions.md:59-60`. The second is not recorded anywhere found.
- **Designators** for the header and the moved parts, and whether the stack reuses the box version's numbers the bench
  retired: a decision, not a measurement.
- **Port naming** for the nets that become ports (for example whether bypass's port is `IN_TIP_L` bound to the parent
  `bypass_IN_TIP_L`, as `include()` names ports, or the full net name as the trials used). The trials named them by the
  full net name; `drawing-pages.ts:97-120` refuses a private net whose text equals a port's, so a shorter name has to be
  checked against that.
- **Shape (a) versus shape (b)**, and how controls is split into blocks: plan 2's choice. This record measured both shapes.
  It does not rank them.
