# Replaying the h7-seed-prototype drawing

**What this is.** The record of how the sheets in `..` were made from a fresh `make -C boards/h7-seed-prototype draw`
(`TOOLING.md` step 5.5, and design change C3 for what a multi-page board adds), h7 Seed prototype plan, Task 11.

| | sha256 |
| --- | --- |
| start: each block's draft, `build/draw/h7-seed-prototype/<block>/<block>.kicad_sch` as `make draw` writes it (re-papered to US Letter) | the thirteen values in `../RECORD.md`, "The drafts every repair starts from", and in `replay.sh` |
| end of steps 1-4: each block sheet as the owner approved it | the thirteen values in `../RECORD.md`, "Sheets", and in `replay.sh` |
| end of step 5 (`footprints/replay.sh`): each block sheet as committed now, awaiting re-approval | the thirteen right-hand values in `../RECORD.md`, "AWAITING RE-APPROVAL", and in `footprints/replay.sh` |
| start: the root's blank text, `assemble-root.ts blank h7-seed-prototype` | `75f643cbe73b8ef457da59901ba3ea317b15f077d8edc3258c8777d737bd9a9e` |
| end: `h7-seed-prototype.kicad_sch`, the root | `8a1bda55582eb57d9f79ca1443bff4ea77a8ab1305d4820a9559a347a83b5fbc` |
| end: `h7-seed-prototype.kicad_pro` | `3057caf93454dc691779f0b034287d5f72e5748f758c60120cf58a502803f3f9` |

## Step 6 (2026-12-14): the relay's names

`bash drafted/h7-seed-prototype/h7-seed-prototype/repair/relay-names/replay.sh <work-dir>` reads the bypass page at
`ddf41daf`, checks it is step 5's `3b7367eb...`, runs `relay-names/rename.py` on it (the relay's names moved to the
h7-platform libraries, owner decision G351) and requires the committed page, `2f16dd8a...`, byte for byte; then it makes
the project `fp-lib-table`, step 5's table with the `h7_platform` row added, and requires the committed one. Step 5's replay
below now stops at the bypass page and the fp-lib-table, which step 6 changed after it; it reproduces at `ddf41daf`.

## Two replays since plan 2's Task 6c, and why

**Step 5 (plan 2, Task 6c) is the footprints**, and it is a repair of existing pages that skips the draft step, so its
replay starts from the pages' previous committed bytes (`TOOLING.md` step 5.5):

```
bash drafted/h7-seed-prototype/h7-seed-prototype/repair/footprints/replay.sh <work-dir>
```

It reads each page from git at `4ab6cfa5` and checks it against its approved sha256. It then makes the project
`fp-lib-table` (one row, `h7_seed_prototype`, naming `circuits/h7-seed-prototype/footprints.pretty` in place) and
checks it byte for byte against `../fp-lib-table`. `footprints/write-footprints.ts` then writes the model's footprint
into the Footprint field of every placed symbol, 322 on the thirteen block pages; the root's six PWR_FLAGs carry
none. It also writes J13's and J15's Value (controller ruling R15) and resolves every footprint through the committed
project's fp-lib-tables. `footprints/check-only-footprints.ts` holds each page against its approved copy: only
Footprint values and J13/J15's Value differ, its tree and line counts agree, and the depth is 0. Each page must then
reach its new sha256 and be byte-identical to the committed page. Replayed on 2026-12-03 into a new directory: every
sha256 reached.

**`footprints/replay.sh` reads the MODEL from the current tree** (`write-footprints.ts` imports
`circuits/h7-seed-prototype/board.ts`, `designators.ts` and the parts behind them), while it reads the pages from git.
A later change to any footprint, designator or J13/J15's value in the model will break it. It reproduces at commit
`d9b13be0` (the pages and scripts as committed in `250c76c5`, with this record): replay from a checkout of that commit
when the model has moved on.

**Steps 1-4 (`replay.sh`, below) now replay from a checkout of `ac7bf585`, not from this tree.** Ruling R15 changed
J13's and J15's part in the model (commit `4ab6cfa5`), so `make draw` now drafts the panel page with their new Value.
Its generated intent differs from the committed `panel/intent.json` in exactly those two `value` entries, and its
draft is sha256 `de30442db229917e408b0e83f72919d05bd9984b5432154d36d55b299713ce41`, not the recorded `7a0f6960...`.
`replay.sh`'s intent check refuses that, by design. The other twelve drafts and intents are unchanged: each draft
reached its recorded sha256 on 2026-12-03, and each intent is byte-identical to its committed copy. `replay.sh` also
ends by comparing each sheet with the committed one, and the committed sheets are now step 5's. So steps 1-4 reach
the approved bytes from the model at `ac7bf585`: a `git worktree add --detach <dir> ac7bf585` with `draughting/copperhead`,
`draughting/venv-akcli` and `node_modules` linked in (they are not in git), then that checkout's `replay.sh`. Run
that way on 2026-12-03 into a new directory, it reached every sha256: the thirteen drafts, the thirteen approved block
sheets, the root and the `.kicad_pro`.

## Replay (steps 1-4)

From the repository root, into a new or empty directory outside the repository (`replay.sh` refuses a non-empty
one; it stops non-zero, naming the step, when any step cannot run or any file differs):

```
bash drafted/h7-seed-prototype/h7-seed-prototype/repair/replay.sh <work-dir>
```

`replay.sh` does, in order:

1. `make -C boards/h7-seed-prototype draw` (this writes `build/draw/h7-seed-prototype*` inside the repository).
   Checks it printed no `NO INDEPENDENT NETLIST:` block (the board declares the root's export,
   `tests/fixtures/h7-seed-prototype.net`, so make draw checks each block's partition against it), that each draft's
   sha256 is the recorded one, and that each block's generated intent is byte-identical to `<block>/intent.json`.
2. Each block, in `Network.blocks` order, by `repair_block` (the h7 pedal's), each generated file checked against
   the committed copy in `<block>/` and each op-list through `akcli plan` and then `akcli draw --apply`, which must
   report `APPLIED`: `draughting/pages/ports.ts`, `net_strokes.py`, `tools/unit_transform.py` where
   `<block>/00-units.txt` exists (audio_out, io), `place.py`, `pins.py`, `<block>/02-wire.py`,
   `tools/draught/hierarchical-labels.ts ops` then `check`, and `draughting/pages/text_edits.py`. Then the sheet's
   sha256 must be its end value and the sheet byte-identical to `../<block>.kicad_sch`.
3. Makes the `sym-lib-table` (one row, `h7-platform`, naming `circuits/h7-platform/h7-platform.kicad_sym` in place;
   design change C4) and checks it is byte-identical to `../sym-lib-table`.
4. The root: `assemble-root.ts blank` (its sha256 checked), `assemble-root.ts ops` (`root/01-assemble.json`),
   `draughting/pages/root-flags.ts` (`root/02-pwr-flags.json`: six flags, two of them on a label of their own),
   `draughting/pages/root_flag_refs.py` (6), `draughting/repair/root_pin_justify.py`; the root's sha256 must be its
   end value and the root byte-identical to `../h7-seed-prototype.kicad_sch`. Then `draughting/pages/kicad-pro.ts`
   writes the `.kicad_pro` (no exclusion), checked by sha256, and every block sheet must be unchanged.

Toolchain: copperhead 0.12.0 and akcli 0.22.0 under `draughting/` (`make draught-doctor` matched every pinned tool),
kicad-cli 10.0.5, python3, bun. Replayed on 2026-12-02 into a new directory: it reached every sha256, the thirteen
block sheets, the root and the `.kicad_pro`.

Then, to check and look at a page:

```
sh draughting/pages/verify.sh drafted/h7-seed-prototype/h7-seed-prototype <block> drafted/h7-seed-prototype/h7-seed-prototype/<block>.kicad_sch
sh drafted/h7-seed-prototype/h7-seed-prototype/repair/tools/verify-all.sh <out-dir>
sh draughting/pages/verify-root.sh drafted/h7-seed-prototype/h7-seed-prototype
sh drafted/h7-seed-prototype/h7-seed-prototype/repair/tools/render-all.sh
```

## The files

| file | what it is |
| --- | --- |
| `<block>/intent.json` | the copperhead intent `drawingPages()` generated for the block at draft time |
| `<block>/layout.py` | every part's position, rotation and mirror (a multi-unit part unit by unit, `<ref>:<unit>`), its field placements, group rectangle, title, the strokes of nets the draft drew no wire for, and any page note (`NOTES`: seed's and io's, `PAGE_NOTES`) |
| `<block>/02-wire.py` | the block's wiring through `draughting/pages/page.py`'s `Wiring` |
| `<block>/00-units.txt` | audio_out and io only: the units `tools/unit_transform.py` puts back to rotation 0, unmirrored |
| `<block>/ports.json`, `net_strokes.json`, `01-place.json`, `pins.json`, `02-wire.json`, `02-wire.nets.json`, `04-hierarchical-labels.json` | generated by the steps above; checked by the replay |
| `root/01-assemble.json`, `root/02-pwr-flags.json` | the root's op-lists; checked by the replay |
| `tools/pwr-flag-homes.ts`, `tools/cross-page-drivers.ts`, `tools/erc-allowances.ts` | the board's declared tables (each entry says which page's ERC reported it) |
| `tools/title_block.py` | the date, revision and first comment the pages' title blocks carry |
| `tools/positions.py` | the panel page's control positions: the pedal's controls page arrangement at an x offset |
| `tools/port_pedal_block.py` | ported the pedal's codec, codec_sup, sai_iso and adc_drv scripts (run once; its output is the committed `layout.py` and `02-wire.py` of those four, codec_sup's then edited for Q2's gate) |
| `tools/unit_transform.py` | puts named units of a draft back to rotation 0, unmirrored |
| `tools/build_block.sh` | the authoring run of `repair_block`, writing the generated files here |
| `tools/measure-draft.sh` | the verification set on a draft (the "before" numbers in `../RECORD.md`) |
| `tools/survey_block.py` | prints a draft's parts, pin offsets, nets and ports for a layout author |
| `tools/verify-all.sh` | `verify.sh` on all thirteen pages |
| `tools/render-all.sh` | renders every sheet to its `.svg` and `../renders/<page>.png` |
| `replay.sh` | the replay above (steps 1-4) |
| `footprints/replay.sh` | step 5's replay, from the approved pages in git to the committed ones |
| `footprints/write-footprints.ts` | step 5: the model's footprints (and J13/J15's Value) into the pages' fields |
| `footprints/check-only-footprints.ts` | step 5's proof: a page differs from its approved copy only in those fields |
| `footprints/compare-netlists.py` | the root's kicadxml exports before and after step 5, compared as sets (Task 6c's check; not run by the replay) |
