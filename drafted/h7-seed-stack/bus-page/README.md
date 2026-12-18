# The h7 Seed stack's bus page, drawn once

**What this is.** The repair that turns any h7 Seed stack board's `bus` draft into its bus page (plan 2, Task 3:
`docs/superpowers/plans/2026-12-12-h7-seed-stack-2-schematics.md`). Every one of the seven boards carries the
header's two parts, J38 (`Connector_Generic:Conn_02x14_Odd_Even`, the audio socket, bus pins 1-28) and J39
(`Connector_Generic:Conn_02x32_Odd_Even`, the digital socket, bus pins 29-92), on a page of their own (decision 1), and
`make draw` writes the same draft for all seven (sha256 `c75a41015e134e354dc2411798fed16043b74e20a5e911d6917655e0ed428577`,
from the same intent, `intent.json` here). So the page is laid out once, here, and each board's `repair/replay.sh`
runs these scripts on its own draft. The seven sheets differ only in their title, `<board>: bus`.

**Redrawn 2026-12-17 for the split header** (G360; the pinout the owner approved at 3915e0b0, in
`circuits/h7-seed-stack/bus.ts`). Until then the page held J38 `Conn_02x20_Odd_Even` (bus pins 1-40) and J39
`Conn_02x19_Odd_Even` (bus pins 41-78), drafted to sha256 `d3622513acf35b4b0ccea8384930a5838a03c57912d64819c80789fdd8b78caf`;
that page and its scripts are in git before this change. `layout.py`'s docstring says how the new page is drawn and
what changed. The controls board is set aside by the owner (G356) and was not redrawn, so its bus sheet is still the
old header's, and its replay no longer reaches its sha256s against these shared files.

No bus sheet is committed here. Each board commits its own bus sheet, its `RECORD.md` row and its replay with the
rest of its pages (plan 2, Tasks 4-8), and each sheet goes to the owner with its board.

## The steps a board's replay runs

The bench's `repair_block` (`drafted/h7-seed-bench/h7-seed-bench/repair/replay.sh`, step 3), in its order, with
this directory as the block directory and the board named where a step needs it. From the repository root, with
`$work` the replay's work directory holding `bus.kicad_sch` (the board's draft), `$shared` this directory, `$drafted`
the board's drafted directory (`drafted/h7-seed-stack/<board>`) and `$module` its circuit module
(`circuits/h7-seed-stack/drawing/<suffix>.ts`):

| step | command | generated file, checked against |
| --- | --- | --- |
| 0 | the board's `build/draw/<board>/bus.intent.json` | byte-identical to `$shared/intent.json` |
| 1 | `bun draughting/pages/ports.ts $drafted bus` | `$shared/ports.json` |
| 2 | `python3 draughting/pages/net_strokes.py $work/bus.kicad_sch` | `$shared/net_strokes.json` |
| 3 | `python3 draughting/pages/place.py $shared $work/bus.kicad_sch`, then `akcli plan` and `akcli draw --apply` | `$shared/01-place.json` |
| 4 | `python3 draughting/pages/pins.py $work/bus.kicad_sch` | `$shared/pins.json` |
| 5 | `python3 $shared/02-wire.py <board> pins.json ports.json bus.kicad_sch 02-wire.nets.json`, then plan and apply | `<board>/repair/bus/02-wire.json` (it carries the title), and `$shared/02-wire.nets.json` |
| 6 | `bun tools/draught/hierarchical-labels.ts ops $module bus $work/bus.kicad_sch`, then plan and apply, then `check` | `$shared/04-hierarchical-labels.json` |
| 7 | `python3 draughting/pages/text_edits.py $shared $work/bus.kicad_sch 02-wire.nets.json net_strokes.json` | |
| 8 | the board's own `repair/tools/write-footprints.ts`, the bench's last block step | |

Every generated file but `02-wire.json` is the same bytes on all seven boards, so it is committed once, here, and a
board's replay holds its own run to this copy. `02-wire.json` differs between boards in its `set_title_block` title
only, so each board commits its own, under its `repair/bus/`.

Step 8 is the board's, because `write-footprints.ts` reads the board's model and project tables. Each board's
`repair/tools/write-footprints.ts` names its network and calls the stack's shared writer,
`drafted/h7-seed-stack/tools/write-footprints.ts` (copied from the bench's, Task 4). Until it runs, `verify.sh` reports
J38's and J39's Footprint fields empty (its `footprints` list, which it reports and does not fail on). The whole of a
board's replay, these steps included, is `drafted/h7-seed-stack/tools/board-repair.sh`, which each board's
`repair/replay.sh` runs.

## The files

| file | what it is |
| --- | --- |
| `layout.py` | the two parts' places, their fields, the group rectangle, the page's name (`TITLE`, `bus`), the wiring's dimensions and the strokes of the nets the draft drew no wire for; its docstring says how the nine nets with more than one pin are drawn |
| `02-wire.py` | the wiring through `draughting/pages/page.py`'s `Wiring`; takes the board's name, which titles the page |
| `title_block.py` | the page's date, revision and first comment. Here rather than in each board's `repair/tools/title_block.py`, so the seven sheets differ only in their title |
| `intent.json` | the intent `drawingPages()` generates for the bus block; the same bytes on all seven boards |
| `ports.json`, `net_strokes.json`, `01-place.json`, `pins.json`, `02-wire.nets.json`, `04-hierarchical-labels.json` | generated by the steps above, the same bytes on every board; a board's replay holds its run to these |

## What it leaves open

**The bus page's ERC on the sheet alone reports a `pin_not_connected` count that changed between two passes of the page,
and the cause is not diagnosed.** `kicad-cli sch erc --format json --severity-all` (10.0.5) on the seed board's bus page,
run alone with no root above it, reported 45 `pin_not_connected` errors on a superseded pass (Task 3's first repair,
which differed from the committed scripts only in the group rectangle's place) and 34 on the pass the scripts now
produce, every one on a hierarchical label (a label with no parent sheet, which is what a page alone is). Observed by
the Task 3 implementer and recorded by its review (M1); relayed here by Task 4, not re-measured on the superseded sheet,
which is not committed. Task 3's review re-ran the committed scripts and got the same bytes, so the count is
deterministic for given bytes; what is not known is why KiCad's choice of which parentless labels to report depends on
content that does not touch them. **Those two counts are the old header's page.** On the split header's page (2026-12-17), the same invocation on the seed board's bus page alone reports 61 `pin_not_connected` errors, one per hierarchical label, and 52 `isolated_pin_label` warnings (kicad-cli 10.0.9, measured by the redraw; `verify.sh`'s ERC step on the power board's bus page reports the same). It does not bear on the page's verification: `verify.sh` judges ERC under a one-block
root, where the bus sheet reports no error, and each board's `verify-root.sh` judges the assembled project. What would
settle it: a scratch sweep moving the rectangle (or one other non-electrical item) and counting the sheet-alone errors,
or reading kicad-cli's ERC source for how it picks among unparented hierarchical labels.

Toolchain: copperhead 0.12.0 and akcli 0.22.0 under `draughting/` (`make draught-doctor` matched every pinned tool),
kicad-cli 10.0.5, python3, bun.
