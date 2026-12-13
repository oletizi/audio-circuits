# Replaying the h7-carrier repair

> **THE HISTORICAL RECORD OF THE FLAT PAGE. NOT RUNNABLE AS IT STANDS.** This file and `replay.sh`
> beside it record how cut one's flat page (`h7-carrier.generated-do-not-edit.kicad_sch`, sha256
> `c9355a88d72d589edccc457b3648e0141baf9f5cceb231adb94c3af69061d8f8`, the owner's 2026-11-12
> verdict) was made. They were moved here unchanged from `drafted/h7-platform/h7-carrier/repair/` by
> the h7 carrier loopback plan's Task 5, and every path below is written from that old place. They
> cannot be run now:
>
> - `replay.sh` was written two directories higher, so its `root` resolves to `drafted/h7-platform`,
>   not the repository root, and each `$here/../...` path names a file in `repair/carrier/` that is not
>   there. The command below names `repair/replay.sh`, which is now the project's replay
>   (`../../replay.sh`), not this one.
> - Since the loopback plan's Task 3 the carrier is a pages board: `make -C boards/h7-carrier draw`
>   writes one draft per block, not the flat draft (`f5c427e8...`) step 1 checks for, from a different
>   intent.
> - The board copies of `net_strokes.py`, `pins.py`, `verify.sh`, `render.sh`, `netcompare.ts`,
>   `depth.py`, `erc_counts.py` and `counts.py` that this file names were deleted at Task 5 in favour of
>   the shared `draughting/pages/` ones (supersede means delete).
> - The flat sheet is no longer the board's page. Its bytes are in git at `2edf28c8`
>   (`git show 2edf28c8:drafted/h7-platform/h7-carrier/h7-carrier.generated-do-not-edit.kicad_sch`), which
>   is where `../../replay.sh` reads it from to repair the carrier page.
>
> Kept because it is the record of how the page with a verdict was made, which nothing else holds.
> The op-lists, generating scripts, intent, pin file and stroke table beside it are that record.

**What this is.** The record of how `../h7-carrier.generated-do-not-edit.kicad_sch` was made
from a fresh `make -C boards/h7-carrier draw` (`TOOLING.md` step 5.5). The replay drafts again,
regenerates every op-list from the scripts here, checks each against the committed copy, applies
them, and checks the result against the committed page byte for byte.

| | sha256 |
| --- | --- |
| start: `build/draw/h7-carrier/h7-carrier.kicad_sch`, as `make draw` writes it (re-papered to US Letter) | `f5c427e8c6558c2e744762890dc8dd2a24bd39ff52784d29af9e4ad89c27419f` |
| `build/draw/h7-carrier.intent.json`, the intent that draft came from (copied here as `intent.json`) | `804c48cfba820eebce830c3a7bce78bbebcbed4d5cb5d31f9337c2947377b439` |
| end: the committed page | `c9355a88d72d589edccc457b3648e0141baf9f5cceb231adb94c3af69061d8f8` |

## Replay

From the repository root, with a new or empty work directory outside the repository
(`replay.sh` refuses a non-empty one, so nothing an earlier run left there can be read as this
run's result; it stops non-zero, naming the step, when any step cannot run or any file differs):

```
bash drafted/h7-platform/h7-carrier/repair/replay.sh <work-dir>
```

`replay.sh` does, in order:

1. `make -C boards/h7-carrier draw` (this writes `build/draw/h7-carrier*` inside the repository, overwriting any draft already there); checks the generated intent is byte-identical to
   `intent.json` and the draft's sha256 is the start value above. A model change since this
   repair stops the replay here, by name.
2. `python3 net_strokes.py` on the draft: copperhead's stroke for each net. Checked against
   `net_strokes.json`.
3. `python3 01-place.py` on the draft, writing `01-place.json`; checked against the committed copy;
   `akcli plan`, then `akcli draw --apply`, which must report `APPLIED`.
4. `python3 pins.py` on the placed sheet: every pin point akcli reports, cross-checked against the
   sheet's own `lib_symbols`. Checked against `pins.json`.
5. `python3 02-wire.py`, writing `02-wire.json` and its sidecar `02-wire.nets.json`; both checked
   against the committed copies; `akcli plan`, then `akcli draw --apply`.
6. `python3 03-text-edits.py`: wire strokes, fields, the group rectangle and caption.
7. Checks the sha256 is the end value above and the sheet is byte-identical to the committed page.
8. Makes the page's `sym-lib-table` (one row, `h7-platform`, naming `circuits/h7-platform/h7-platform.kicad_sym` in place in the repository) and checks it is byte-identical to the committed one.

Toolchain: copperhead 0.12.0 and akcli 0.22.0 under `draughting/` (`make draught-doctor` matched
every pinned tool), kicad-cli 10.0.5, python3, bun. Replayed on 2026-11-11 into a new directory and
reached the end sha256.

Then, to check and look at the result:

```
bash drafted/h7-platform/h7-carrier/repair/verify.sh <sheet.kicad_sch>
bash drafted/h7-platform/h7-carrier/repair/render.sh <sheet.kicad_sch> <out-dir>
```

## The files

| file | what it is |
| --- | --- |
| `intent.json` | the copperhead intent `drawingIntent()` generated from `circuits/h7-platform/carrier-board.ts` at draft time |
| `layout.py` | every part, power symbol and flag position, rotation and mirror, and the band columns, in mils; the one place this page's placement is written |
| `01-place.py` -> `01-place.json` | akcli op-list: delete every copperhead wire, label, junction and no-connect, delete the six power symbols the page does not use, then move and orient every part and the rest of the power symbols to `layout.py` |
| `pins.py` -> `pins.json` | the pin points after 01, from `akcli component --json`, each cross-checked against `lib_symbols` (the `akcli pins` command is not used: `TOOLING.md` step 4 records its mixed units) |
| `02-wire.py` -> `02-wire.json`, `02-wire.nets.json` | akcli op-list: every wire as one straight segment with the net it is drawn for (the sidecar), a junction wherever three or more connections meet, the four no-connects, one local label per breakout-band net, and the title block (date, `comment 1` = `generated - do not edit`) |
| `net_strokes.py` -> `net_strokes.json` | copperhead's per-net wire stroke, read off the draft; refuses a net drawn in two strokes |
| `03-text-edits.py` | what akcli 0.22.0 has no op for: each wire's stroke from its net, every part's Reference and Value and every power symbol's Value as literals, and the group rectangle and caption |
| `netcompare.ts` | `compareSheetToModel` over a `kicad-cli` export, printing all six lists and the count of exported nets that carry a model net name |
| `verify.sh` | the verification set: sha256, parenthesis depth (`depth.py`), the netlist export against the model (`netcompare.ts`), ERC (`erc_counts.py`), the `draughting/measure/` selftest, crossings, junction audit, label survey, paper fit, and `counts.py` |
| `render.sh` | PDF, SVG and a 150 dpi PNG of one sheet |
| `depth.py`, `erc_counts.py`, `counts.py` | copied unchanged from `../../../transistor-preamp/transistor-preamp-staged/repair/` |
