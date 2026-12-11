# Replaying the h7-seed-bench drawing

**What this is.** The record of how the sheets in `..` are made from a fresh `make -C boards/h7-seed-bench draw`
(`TOOLING.md` step 5.5, and design change C3 for what a multi-page board adds), h7 Seed bench plan, Task 5.

| | sha256 |
| --- | --- |
| start: each block's draft, `build/draw/h7-seed-bench/<block>/<block>.kicad_sch` as `make draw` writes it (re-papered to US Letter) | the seven `draft_sha` values in `replay.sh` |
| end of steps 1-3: each block sheet as committed | the seven values in `../RECORD.md`, "Sheets", and `page_sha` in `replay.sh` |
| start: the root's blank text, `assemble-root.ts blank h7-seed-bench` | `78afd36225d2776f8ed638552b1a74ed89ecfd0b4f802d149da37e456b4c59ac` |
| end: `h7-seed-bench.kicad_sch`, the root | `c2b37ccfdb405cbb224f340709a1fbde3ff47630953894bbd8dc6f76c97258b3` |
| the pages' `h7-seed-bench.kicad_pro`, `kicad-pro.ts`'s output (the owner's 2026-12-08 verdict cites it) | `b114d7ad32fc7e41be5eeda3fd7c8ae07e81335dbc094f587dbe4aa7a9de300a` |
| end: `h7-seed-bench.kicad_pro` with the board's settings, `tools/board-settings.ts`'s output (plan Task 7, after the verdict) | `588ac26091fe50c27e50817b7e79983657dc6b44c187176aff27b759421c2ce9` |

## Replay

From the repository root, into a new or empty directory outside the repository (`replay.sh` refuses a non-empty one;
it stops non-zero, naming the step, when any step cannot run or any file differs):

```
bash drafted/h7-seed-bench/h7-seed-bench/repair/replay.sh <work-dir>
```

`replay.sh` does, in order:

1. `make -C boards/h7-seed-bench draw` (this writes `build/draw/h7-seed-bench*` inside the repository). Checks it
   printed no `NO INDEPENDENT NETLIST:` block (the board declares the root's export, `tests/fixtures/h7-seed-bench.net`,
   so make draw checks each block's partition against it), that each draft's sha256 is the recorded one, and that each
   block's generated intent is byte-identical to `<block>/intent.json`.
2. Makes the `sym-lib-table` (`tools/sym-lib-table.sh`: `h7-platform` and `h7_seed_bench`, each named in place; design
   change C4) and the `fp-lib-table` (`tools/fp-lib-table.sh`: `h7_seed_bench`, the junctions' footprints) and checks
   each byte-identical to the committed one.
3. Each block, in `Network.blocks` order, by `repair_block`, each generated file checked against the committed copy in
   `<block>/` and each op-list through `akcli plan` and then `akcli draw --apply`, which must report `APPLIED`:
   `draughting/pages/ports.ts`, `net_strokes.py`, `tools/unit_transform.py` where `<block>/00-units.txt` exists
   (audio_out, io), `place.py`, `pins.py`, `<block>/02-wire.py`, `tools/draught/hierarchical-labels.ts ops` then
   `check`, `draughting/pages/text_edits.py`, and `tools/write-footprints.ts` (the model's footprints into the
   Footprint fields). Then the sheet's sha256 must be its end value and the sheet byte-identical to `../<block>.kicad_sch`.
4. The root: `assemble-root.ts blank` (its sha256 checked), `assemble-root.ts ops` (`root/01-assemble.json`),
   `draughting/pages/root-flags.ts` (`root/02-pwr-flags.json`: three flags), `draughting/pages/root_flag_refs.py` (3),
   `draughting/repair/root_pin_justify.py`; the root's sha256 must be its end value and the root byte-identical to
   `../h7-seed-bench.kicad_sch`. Then `draughting/pages/kicad-pro.ts` writes the pages' `.kicad_pro` (no exclusion), checked
   by sha256, and every block sheet must be unchanged.
5. The board's settings (plan Task 7): `tools/board-settings.ts` adds to that project file the fab standard's rules and
   severities, the Default and Power net classes and the Power patterns, named from the committed root's netlist; the result is
   checked by sha256 and must be byte-identical to `../h7-seed-bench.kicad_pro`.

Toolchain: copperhead 0.12.0 and akcli 0.22.0 under `draughting/` (`make draught-doctor` matched every pinned tool),
kicad-cli 10.0.5, python3, bun. Replayed on 2026-12-07 into a new directory: it reached every sha256, the thirteen
drafts, the thirteen block sheets, the root and the `.kicad_pro`. After the owner's G343 (plan Task 10; `../RECORD.md`,
"G343"), the six codec-path blocks are gone and power, seed, audio_in, audio_out and the root are rebuilt; replayed on
2026-12-11 into a new directory: it reached every sha256, the seven drafts (each the same bytes as before G343), the seven
block sheets, the root and both `.kicad_pro` stages. The power page's VIN_9V PWR_FLAG is in its op-list 02
(`power/02-wire.py`), so the steps are unchanged.

Then, to check and look at a page:

```
sh draughting/pages/verify.sh drafted/h7-seed-bench/h7-seed-bench <block> drafted/h7-seed-bench/h7-seed-bench/<block>.kicad_sch
sh drafted/h7-seed-bench/h7-seed-bench/repair/tools/verify-all.sh <out-dir>
sh draughting/pages/verify-root.sh drafted/h7-seed-bench/h7-seed-bench
sh drafted/h7-seed-bench/h7-seed-bench/repair/tools/render-all.sh [<page> ...]
```

## The files

| file | what it is |
| --- | --- |
| `<block>/intent.json` | the copperhead intent `drawingPages()` generated for the block at draft time |
| `<block>/layout.py` | every part's position, rotation and mirror (a multi-unit part unit by unit, `<ref>:<unit>`), its field placements, group rectangle, title, the strokes of nets the draft drew no wire for, and any page note |
| `<block>/02-wire.py` | the block's wiring through `draughting/pages/page.py`'s `Wiring` |
| `<block>/00-units.txt` | audio_out and io only: the units `tools/unit_transform.py` puts back to rotation 0, unmirrored |
| `<block>/ports.json`, `net_strokes.json`, `01-place.json`, `pins.json`, `02-wire.json`, `02-wire.nets.json`, `04-hierarchical-labels.json` | generated by the steps above; checked by the replay |
| `root/01-assemble.json`, `root/02-pwr-flags.json` | the root's op-lists; checked by the replay |
| `tools/pwr-flag-homes.ts`, `tools/cross-page-drivers.ts`, `tools/erc-allowances.ts` | the board's declared tables, copied from the box version's |
| `tools/title_block.py` | the date, revision and first comment the pages' title blocks carry |
| `tools/write-footprints.ts` | each block's last step: the model's footprints into the pages' Footprint fields |
| `tools/sym-lib-table.sh`, `tools/fp-lib-table.sh` | print the project's two library tables |
| `tools/board-settings.ts` | step 5 (plan Task 7): the board's settings added to the pages' `.kicad_pro` |
| `tools/unit_transform.py` | puts named units of a draft back to rotation 0, unmirrored |
| `tools/build_block.sh`, `tools/build_root.sh` | the authoring runs of `repair_block` and of the root, writing the generated files here |
| `tools/measure-draft.sh` | the verification set on a draft (the "before" numbers in `../RECORD.md`) |
| `tools/survey_block.py` | prints a draft's parts, pin offsets, nets and ports for a layout author |
| `tools/verify-all.sh` | `verify.sh` on all seven pages |
| `tools/render-all.sh` | renders every sheet (or the pages named) to its `.svg` and `../renders/<page>.png` |
| `replay.sh` | the replay above |

The layouts of seed, audio_in, audio_out, power, bypass and io start from the box version's and add or replace parts
(the codec-path pages, codec, codec_sup, sai_iso, adc_drv, supply and diff, went with G343); panel's is
new (`../RECORD.md`, "Where each page came from").
