# Replaying the h7-seed-stack-io drawing

From a fresh `make draw` to every committed sheet and the `.kicad_pro`, each reaching the sha256 `RECORD.md` binds it
to (`TOOLING.md` step 5.5):

    bash drafted/h7-seed-stack/h7-seed-stack-io/repair/replay.sh <new-or-empty-work-dir>

It ends `replay.sh: every sha256 reached`, and exits non-zero naming the step on any mismatch.

## What is here

| file | what it is |
| --- | --- |
| `replay.sh` | the check: sources `board.sh` and the stack's shared `drafted/h7-seed-stack/tools/board-repair.sh`, in its `replay` mode |
| `board.sh` | the board's names (board, builder, module, block order, root flag count) and every recorded sha256: each draft, each page, the root's blank text, the root, the `.kicad_pro` |
| `io/` | the io page: the bench's `layout.py` and `02-wire.py` less J35, J36, J37 and J19 (each file's docstring lists what changed), the bench's `00-units.txt` (U17's unit 3, which this board's draft also turns 180), the make-draw intent, and the files the replay generates and holds byte-identical (`ports.json`, `net_strokes.json`, `01-place.json`, `pins.json`, `02-wire.json`, `02-wire.nets.json`, `04-hierarchical-labels.json`) |
| `bus/02-wire.json` | the bus page's op-list 02, the one bus-page file that differs between boards (its title); every other bus-page file is the shared copy in `drafted/h7-seed-stack/bus-page/` |
| `root/` | `01-assemble.json` (`assemble-root.ts ops`) and `02-pwr-flags.json` (`root-flags.ts`: GND's, VREF_A's and V_MIDI's flags) |
| `tools/` | the board's three declaration tables (`pwr-flag-homes.ts`, `cross-page-drivers.ts`, `erc-allowances.ts`), `title_block.py` (the bench's values with the date the io page's layout changed), and `write-footprints.ts` (the board's network into the stack's shared writer) |

The authoring run is `bash drafted/h7-seed-stack/tools/author.sh drafted/h7-seed-stack/h7-seed-stack-io <new-dir>`: the
same steps, writing the generated files and sheets in place of comparing them. Renders: `sh
drafted/h7-seed-stack/tools/render-board.sh drafted/h7-seed-stack/h7-seed-stack-io` (the `.svg` beside each sheet; the
PNGs under `build/h7-seed-stack/h7-seed-stack-io/`).

## The steps (board-repair.sh), in order

1. `make -C boards/h7-seed-stack-io draw`; each draft against `board.sh`'s `draft_sha`, the io intent against
   `io/intent.json`, the bus intent against the shared one. The board declares its netlist, so make draw's partition
   check runs.
2. The io page, the bench's `repair_block`: `ports.ts`, `net_strokes.py`, `unit_transform.py` with `io/00-units.txt`,
   `place.py` then `akcli plan` and `akcli draw --apply`, `pins.py`, `02-wire.py` then plan and apply, `hierarchical-labels.ts ops` then plan and apply, its `check`, `text_edits.py`, and
   `tools/write-footprints.ts`.
3. The bus page, the same steps by the shared bus-page scripts (`drafted/h7-seed-stack/bus-page/README.md`'s table), then
   `tools/write-footprints.ts` for J38 and J39.
4. The root: `assemble-root.ts blank`, `assemble-root.ts ops` then plan and apply, `root-flags.ts` then plan and apply
   (three flags: GND's and VREF_A's by rule 2, V_MIDI's by rule 3, CR-STACK-ROOT-FLAG-RULE-3), `root_flag_refs.py`
   (renames them #FLG01 to #FLG03), `root_pin_justify.py`; then
   `kicad-pro.ts` for the `.kicad_pro`.

## Differences from the bench's replay

- **The io page is not the bench's io page.** Its draft is this board's own (the block has no J35, J36, J37 or J19, so
  copperhead drafts a different page), and its `layout.py` and `02-wire.py` are the bench's less those four parts: their
  placements and the wires that reached them removed, each of the thirteen nets that reached them running from the pin
  it reaches to its port label 200 mil away on the pin's row, the bottom band raised, and the top and middle bands' GND
  rows joined east of C86. Each file's docstring lists the changes.
- **V_MIDI's root PWR_FLAG stands below the io sheet's bottom pin** (`root-flags.ts`'s rule 3, CR-STACK-ROOT-FLAG-RULE-3):
  this two-sheet root has two rule-2 slots for three root-homed nets (`tools/pwr-flag-homes.ts` says why). The io page,
  like the bench's, draws no flag.
- **No sym-lib-table and no fp-lib-table.** The bench's name its two project symbol libraries and its junctions'
  footprint library. This board names neither: `PROJECT_SYMBOL_LIBRARIES = []` (plan 2 decision 10), and every
  footprint of its model is in a stock KiCad library (measured: `write-footprints.ts` resolves every one through the
  user's fp-lib-table; J35, J36 and J37, the bench's project-library parts on the io page, are not on this board).
- **No board settings.** The bench's `board-settings.ts` adds a PCB's settings to the `.kicad_pro`; no stack board has a
  PCB in plan 2, so the committed `.kicad_pro` is `kicad-pro.ts`'s output, which `verify-root.sh` requires.
- **The steps are shared.** The bench's replay holds its steps itself; the seven stack boards run the same steps, so they
  are in `drafted/h7-seed-stack/tools/board-repair.sh` and each board's `board.sh` carries only what differs.

Toolchain: copperhead 0.12.0 and akcli 0.22.0 under `draughting/` (`make draught-doctor` matched every pinned tool),
kicad-cli 10.0.5, python3, bun.
