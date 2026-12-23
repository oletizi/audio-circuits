# h7 Seed stack plan 4: execution record

The plan is `../2026-12-16-h7-seed-stack-4-layouts.md`. This directory is the plan's decision record and audit trail
(CLAUDE.md). It is not a findings register: owner decisions are in `docs/known-gaps.md` (G364-G367 for Task 5 and 6),
controller rulings in `docs/h7-seed-stack/decisions.md`, and those bind.

- `task-6-diagnosis.md`: why four of the six boards had no passing candidate in Task 6's first runs (2026-12-18).
- `task-6-diagnosis/`: the scripts that measured it. They read the gitignored `runs/` of each board, so they reproduce
  only on a machine that has those runs.

## The shown candidates, committed (2026-12-22)

Task 6's runs were made on another machine (tower) and never committed: `runs/` is gitignored, and the G372 copies the
owner judged were kept only in that machine's `/tmp`. On the owner's instruction (*"once you have what you need, we need
to get the important assets committed to git"*, and *"we do NOT want to commit hundreds of megabytes"*), only the
candidates he gave a verdict on are now committed, force-added under each board's `runs/`, in the file set the bench
board committed for its `runs/17` (its final board, its `run.json`, seven renders):

| board | committed | verdict |
| --- | --- | --- |
| power | `runs/1/`: run.json, final board, renders | G377 |
| seed | `runs/6/`: run.json, final board, renders | G377 |
| io | `runs/1/`: run.json, final board, renders | G379 |
| audio-in | `runs/8/`: run.json, final board; `runs/8/shown-g372/`: the G372 copy shown, with renders | G372, carried by G377 |
| audio-out | `runs/6/`: as audio-in; `runs/6/shown-g372/` | G372, carried by G377 |
| bypass | `runs/1/`: as audio-in; `runs/1/shown-g372/` | G372, carried by G377 |

Each board's `runs/selection.json` is committed too. Every `run.json` and final board was checked, before committing,
against the sha256 prefixes G372, G377 and G379 record, and all matched. audio-in, audio-out and bypass were not re-shown
in G377 because their placement and copper equal the G372 copies; the current runs carry no renders, so the G372 copy
the verdict was given on is committed beside each, and that equality can be re-checked from git.

Not committed: the other seeds of each run, each candidate's intermediate boards, logs and grading, and the G372 copies
of power and seed (re-routed and re-shown in G377). A full copy of tower's runs, its session scratch and its session
history is kept off git on the owner's laptop.

**A re-run on another machine, measured once (2026-12-22).** bypass seed 1 was re-run on the owner's Mac (macOS, KiCad
10.0.5) against tower's (Linux, KiCad 10.0.9), on the same committed inputs, through an uncommitted G366 preview record
that was then restored from git. It passed every check. Its final board differs from the committed one in bytes, so its
sha256 differs (`6c102eb7...` against `d74af4ab...`), but only in two ways: every UUID is new, and the tracks are written
in a different order. Everything before the first track is identical with UUIDs ignored (4,263 lines, every footprint
and its position), and the tracks as sorted line sets are identical (246 segments, 0 vias). So a re-run reproduces the
layout but never the bytes, on any machine, since the UUIDs are new each run; a verdict bound by sha256 can only be
checked against the file that was shown, which is why that file is committed. One board and one seed, not the six.
