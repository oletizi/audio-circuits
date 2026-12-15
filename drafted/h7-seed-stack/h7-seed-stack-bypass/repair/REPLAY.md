# Replaying the h7-seed-stack-bypass drawing

From a fresh `make draw` to every committed sheet and the `.kicad_pro`, each reaching the sha256 `RECORD.md` binds it
to (`TOOLING.md` step 5.5):

    bash drafted/h7-seed-stack/h7-seed-stack-bypass/repair/replay.sh <new-or-empty-work-dir>

It ends `replay.sh: every sha256 reached`, and exits non-zero naming the step on any mismatch.

## What is here

| file | what it is |
| --- | --- |
| `replay.sh` | the check: sources `board.sh` and the stack's shared `drafted/h7-seed-stack/tools/board-repair.sh`, in its `replay` mode |
| `board.sh` | the board's names (board, builder, module, block order, root flag count) and every recorded sha256: each draft, each page, the root's blank text, the root, the `.kicad_pro` |
| `bypass/` | the bypass page: the bench's `layout.py` and `02-wire.py` less J23-J26 (each file's docstring lists what changed), the make-draw intent, and the files the replay generates and holds byte-identical (`ports.json`, `net_strokes.json`, `01-place.json`, `pins.json`, `02-wire.json`, `02-wire.nets.json`, `04-hierarchical-labels.json`) |
| `bus/02-wire.json` | the bus page's op-list 02, the one bus-page file that differs between boards (its title); every other bus-page file is the shared copy in `drafted/h7-seed-stack/bus-page/` |
| `root/` | `01-assemble.json` (`assemble-root.ts ops`) and `02-pwr-flags.json` (`root-flags.ts`; it places no flag, and is generated and compared but not applied) |
| `tools/` | the board's three declaration tables (`pwr-flag-homes.ts`, `cross-page-drivers.ts`, `erc-allowances.ts`), `title_block.py` (the bench's values with the date the bypass page's layout changed), and `write-footprints.ts` (the board's network into the stack's shared writer) |

The authoring run is `bash drafted/h7-seed-stack/tools/author.sh drafted/h7-seed-stack/h7-seed-stack-bypass <new-dir>`:
the same steps, writing the generated files and sheets in place of comparing them. Renders: `sh
drafted/h7-seed-stack/tools/render-board.sh drafted/h7-seed-stack/h7-seed-stack-bypass` (the `.svg` beside each sheet;
the PNGs under `build/h7-seed-stack/h7-seed-stack-bypass/`).

## The steps (board-repair.sh), in order

1. `make -C boards/h7-seed-stack-bypass draw`; each draft against `board.sh`'s `draft_sha`, the bypass intent against
   `bypass/intent.json`, the bus intent against the shared one. The board declares its netlist, so make draw's partition
   check runs.
2. The bypass page, the bench's `repair_block`: `ports.ts`, `net_strokes.py`, `place.py` then `akcli plan` and
   `akcli draw --apply`, `pins.py`, `02-wire.py` then plan and apply, `hierarchical-labels.ts ops` then plan and apply,
   its `check`, `text_edits.py`, and `tools/write-footprints.ts`.
3. The bus page, the same steps by the shared bus-page scripts (`drafted/h7-seed-stack/bus-page/README.md`'s table), then
   `tools/write-footprints.ts` for J38 and J39.
4. The root: `assemble-root.ts blank`, `assemble-root.ts ops` then plan and apply, `root-flags.ts` (no PWR_FLAG: its
   op-list is compared, not applied), `root_flag_refs.py` (renames none), `root_pin_justify.py`; then `kicad-pro.ts` for
   the `.kicad_pro`.

## Differences from the bench's replay

- **The bypass page is not the bench's bypass page.** Its draft is this board's own (the block has no J23-J26, so
  copperhead drafts a different page), and its `layout.py` and `02-wire.py` are the bench's less J23-J26: the four
  junctions' placements and the wires that reached them removed, each jack-end net running from its relay pin along the
  pin's row to its port label, GND's row from its label past R10's drop to Q1's, and the group rectangle drawn round
  what is left. Each file's docstring lists the changes.
- **A sym-lib-table and an fp-lib-table naming the h7-platform libraries alone** (since 2026-12-14, G351). The bench's
  name its two project symbol libraries and its junctions' footprint library. This board's only project-library part is
  the relay, K1 and K2, whose symbol and footprint (KiCad 10.0.5's, held in h7-platform) moved there when later KiCad
  libraries renamed the one and renumbered the other's pads; `repair/tools/sym-lib-table.sh` and
  `repair/tools/fp-lib-table.sh` print the two tables, and the shared step 1.5 writes or compares them. Every other
  footprint of its model is in a stock KiCad library (J23-J26, the bench's own project-library parts on the bypass page,
  are not on this board).
- **No board settings.** The bench's `board-settings.ts` adds a PCB's settings to the `.kicad_pro`; no stack board has a
  PCB in plan 2, so the committed `.kicad_pro` is `kicad-pro.ts`'s output, which `verify-root.sh` requires.
- **The steps are shared.** The bench's replay holds its steps itself; the seven stack boards run the same steps, so they
  are in `drafted/h7-seed-stack/tools/board-repair.sh` and each board's `board.sh` carries only what differs.

Toolchain: copperhead 0.12.0 and akcli 0.22.0 under `draughting/` (`make draught-doctor` matched every pinned tool),
kicad-cli 10.0.5, python3, bun.
