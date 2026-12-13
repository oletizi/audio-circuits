# Replaying the h7-seed-stack-controls drawing

From a fresh `make draw` to every committed sheet, the `.kicad_pro` and the `fp-lib-table`, each sheet reaching the
sha256 `RECORD.md` binds it to (`TOOLING.md` step 5.5):

    bash drafted/h7-seed-stack/h7-seed-stack-controls/repair/replay.sh <new-or-empty-work-dir>

It ends `replay.sh: every sha256 reached`, and exits non-zero naming the step on any mismatch.

## What is here

| file | what it is |
| --- | --- |
| `replay.sh` | the check: sources `board.sh` and the stack's shared `drafted/h7-seed-stack/tools/board-repair.sh`, in its `replay` mode |
| `board.sh` | the board's names (board, builder, module, block order, root flag count) and every recorded sha256: each draft, each page, the root's blank text, the root, the `.kicad_pro` |
| `panel/` | the panel page: the box version's `layout.py` and `02-wire.py` (`drafted/h7-seed-prototype/h7-seed-prototype/repair/panel/`) less the footswitch headers J12-J15, with every switch redrawn as `Switch:SW_SPDT` and the one-fit note added (each file's docstring lists what changed), the make-draw intent, and the files the replay generates and holds byte-identical (`ports.json`, `net_strokes.json`, `01-place.json`, `pins.json`, `02-wire.json`, `02-wire.nets.json`, `04-hierarchical-labels.json`) |
| `connectors/` | the connectors page, laid out fresh: `layout.py` (its docstring says the arrangement and why) and `02-wire.py`, the make-draw intent and the same generated files |
| `bus/02-wire.json` | the bus page's op-list 02, the one bus-page file that differs between boards (its title); every other bus-page file is the shared copy in `drafted/h7-seed-stack/bus-page/` |
| `root/` | `01-assemble.json` (`assemble-root.ts ops`) and `02-pwr-flags.json` (`root-flags.ts`: no flag, so it is generated and checked but not applied) |
| `tools/` | the board's three declaration tables (`pwr-flag-homes.ts`, `cross-page-drivers.ts`, `erc-allowances.ts`), `positions.py` (the box version's six-position plan, its buttons redrawn as `SW_SPDT`), `title_block.py` (the bench's values with the date these pages were laid out), `fp-lib-table.sh` (the board's fp-lib-table, naming `h7_seed_stack` in place) and `write-footprints.ts` (the board's network into the stack's shared writer) |

The authoring run is `bash drafted/h7-seed-stack/tools/author.sh drafted/h7-seed-stack/h7-seed-stack-controls <new-dir>`:
the same steps, writing the generated files, the fp-lib-table and the sheets in place of comparing them. Renders: `sh
drafted/h7-seed-stack/tools/render-board.sh drafted/h7-seed-stack/h7-seed-stack-controls` (the `.svg` beside each sheet;
the PNGs under `build/h7-seed-stack/h7-seed-stack-controls/`).

## The steps (board-repair.sh), in order

1. `make -C boards/h7-seed-stack-controls draw`; each draft against `board.sh`'s `draft_sha`, the panel and connectors
   intents against `panel/intent.json` and `connectors/intent.json`, the bus intent against the shared one. The board
   declares its netlist, so make draw's partition check runs.
2. The fp-lib-table: `tools/fp-lib-table.sh`, compared with the committed `fp-lib-table` (the step runs because this
   board has the script; it comes before any page's footprints are written, since `write-footprints.ts` resolves
   through it).
3. The panel page and the connectors page, each the bench's `repair_block`: `ports.ts`, `net_strokes.py`, `place.py`
   then `akcli plan` and `akcli draw --apply`, `pins.py`, `02-wire.py` then plan and apply, `hierarchical-labels.ts
   ops` then plan and apply, its `check`, `text_edits.py`, and `tools/write-footprints.ts`. Neither page turns a unit
   (no `00-units.txt`).
4. The bus page, the same steps by the shared bus-page scripts (`drafted/h7-seed-stack/bus-page/README.md`'s table),
   then `tools/write-footprints.ts` for J38 and J39.
5. The root: `assemble-root.ts blank`, `assemble-root.ts ops` then plan and apply, `root-flags.ts` (no flag: no net is
   homed on the root, `tools/pwr-flag-homes.ts`), `root_flag_refs.py` (with a count of 0), `root_pin_justify.py`; then
   `kicad-pro.ts` for the `.kicad_pro`.

## Differences from the bench's replay

- **No page here is a bench page.** The bench has no controls board: its panel parts are off the board, wired to
  junctions (circuits/h7-seed-bench/off-board.ts). The panel page is drawn from the box version's panel page (whose
  parts the stack takes back, with their designators, plan 2 decision 5) less its footswitch headers J12-J15, and with
  every switch the MB2011 as `Switch:SW_SPDT` (plan 2 decision 11): its pin 2 on the node, pin 1 to R_BTN (the
  control buttons) or GND (the footswitches), pin 3 on no net with a no-connect marker. The connectors page holds the
  nine jacks and sockets the stack moved here from the power, bypass and io boards (plan 2 decision 4), which no
  earlier page holds together, so it is laid out fresh.
- **An fp-lib-table, and no sym-lib-table.** The board's panel and connectors parts carry the stack's own footprints
  (`h7_seed_stack:`, `circuits/h7-seed-stack/footprints.pretty`), so the board names that library in place, as the
  bench names its junctions' library; `PROJECT_SYMBOL_LIBRARIES = []` (plan 2 decision 10), so there is no
  sym-lib-table. The shared `board-repair.sh` runs the fp-lib-table step for a board that has `tools/fp-lib-table.sh`;
  no other stack board has one, and their replays are unchanged by the step.
- **No PWR_FLAG.** No pin on the board is a power input (`tools/pwr-flag-homes.ts`).
- **No board settings.** The bench's `board-settings.ts` adds a PCB's settings to the `.kicad_pro`; no stack board has a
  PCB in plan 2, so the committed `.kicad_pro` is `kicad-pro.ts`'s output, which `verify-root.sh` requires.
- **The steps are shared.** The seven stack boards run the same steps, so they are in
  `drafted/h7-seed-stack/tools/board-repair.sh` and each board's `board.sh` carries only what differs.

Toolchain: copperhead 0.12.0 and akcli 0.22.0 under `draughting/` (`make draught-doctor` matched every pinned tool),
kicad-cli 10.0.5, python3, bun.
