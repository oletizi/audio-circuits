# Replaying the h7-carrier's pages

**What this is.** The record of how each block page under `drafted/h7-platform/h7-carrier/` was
made (`TOOLING.md` step 5.5; design change C3), and the one command that makes them again and
checks every byte. The root sheet (Task 5 Steps 5-6 of the h7 carrier loopback plan) is not here
yet.

```
bash drafted/h7-platform/h7-carrier/repair/replay.sh <new-or-empty-work-dir>
```

It refuses a non-empty directory, stops non-zero naming the step when any step cannot run or any
file differs, and ends `replay.sh: every sha256 reached`.

## The pages, and how each is made

| page | how | start | end sha256 |
| --- | --- | --- | --- |
| `carrier.kicad_sch` | repaired from the flat page (an existing page with a verdict) | the flat page, `git show 2edf28c8:drafted/h7-platform/h7-carrier/h7-carrier.generated-do-not-edit.kicad_sch`, sha256 `c9355a88d72d589edccc457b3648e0141baf9f5cceb231adb94c3af69061d8f8` | `3d9dae2cd3063ecb82a5ba4666f0a0ed6ed331764ee783ac9dd09771909b9ea7` |

### carrier (cut one)

`replay.sh`'s `replay_carrier`, in order, each generated file checked byte for byte against the
committed copy in `carrier/`, each op-list dry-run with `akcli plan` and then applied with `akcli
draw --apply`, which must report `APPLIED`:

1. `git show` the flat page into the work directory; check its sha256.
2. `python3 carrier/01-strip.py` -> `carrier/01-strip.json`: delete every wire, label, junction and
   no-connect (by uuid), every power symbol and PWR_FLAG, and set R7's Value to the model's 162R.
3. `python3 draughting/pages/pins.py` -> `carrier/pins.json`; `bun draughting/pages/ports.ts` ->
   `carrier/ports.json`.
4. `python3 carrier/02-wire.py` -> `carrier/02-wire.json` and its sidecar `carrier/02-wire.nets.json`:
   every wire, junction, no-connect, one local label per port, and the title block (from
   `tools/title_block.py`).
5. `bun tools/draught/hierarchical-labels.ts ops` -> `carrier/04-hierarchical-labels.json`; then its
   `check`, the post-condition (one hierarchical label per port, no global label).
6. `python3 carrier/05-text-edits.py`: wire strokes (from `carrier/flat/net_strokes.json`), the group
   rectangle and the caption.
7. Check the sha256 and that the sheet is byte-identical to the committed page.

`carrier/intent.json` is the intent `make -C boards/h7-carrier draw` generated for the block on
2026-11-30 (`build/draw/h7-carrier/carrier.intent.json`); the page was not drafted from it, and
`02-wire.py` reads it for each pin's net. `carrier/flat/` is the flat page's own repair record,
moved here (its `REPLAY.md` says how the flat page was made; its `replay.sh` stops at its first step
since the model's carrier became a block).

## The rest

The committed `sym-lib-table` is made and compared, as the pedal's replay does: it names
`circuits/h7-platform/h7-platform.kicad_sym` in place in the repository.

Toolchain: akcli 0.22.0 under `draughting/` (`make draught-doctor` matched every pinned tool),
kicad-cli 10.0.5, python3, bun. Replayed 2026-11-30 into a new directory and reached every sha256
above.
