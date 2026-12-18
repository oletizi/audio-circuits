# Task 5 rounds 8 and 9: the zoned fit on arrangement 3

This directory holds the drafter's search that set the stack boards' sizes and proposed the socket spacing and the
Seed pose in round 8. It also holds the round-9 extensions the coordinator asked for: the reviewer's S1-S7 and N1-N5.

It is a search, not a test. What binds is `drafted/h7-seed-stack/layout-criteria/placement-rules.json` and each board's
`floorplan-intent.json`, once reviewed and approved. `integration/circuits/h7-seed-stack-zone-fit.test.ts` holds the
committed boards to their sizes.

The round-8 scripts were run from a scratch directory. The coordinator's S2 asked for them to be committed: they are
here, with their paths made relative and nothing else changed. That is why some of them are records rather than
tools (see "What each file is").

## THESE SCRIPTS DO NOT REPLAY TO THE COMMITTED INTENTS

**Do not re-run any script here that writes a board's `floorplan-intent.json` or `placement-rules.json`.** The committed
files are not any one script's output. `gen12.py` writes the six intents as they stood in round 8 (commit 4c3e1919).
Rounds 9 to 11 changed them in place with further scripts and edits (commits 9355433e and 65ae6eb6, round 9; 564f78cc,
round 11: `side9.py`, `round11.py`, and the rules scripts `rules9.py`, `fix10.py`, `rules11.py`), and G369's prose change
(`g369text.py`, then `g369status.py`) came after. Re-running `gen12.py` on the committed intents was measured on 2026-12-18. It changes zone
coordinates and `blocks` on audio in, audio out, I/O and the Seed board, and restores round 8's `output_bias` zone on
audio out. That **undoes the owner's G362 and G363**, and its text **brings back G315's 2 mm as the spacing in force**,
which G369 replaced. The files were restored from git after that measurement. Each script is a record of what was run.

## How to re-run

Run everything from this directory. You need `bun` on the PATH (`~/.bun/bin`) and Python 3.

```
bun cy.ts                       # every part's courtyard from the committed boards -> cy.json (sizes only)
python3 sweep.py 19 20 >> results/sweep-19-20.jsonl    # one process per pair of spacings; about 10-20 min each;
                                                       # jobs already in results/ are SKIPPED (the round-9 run stopped once
                                                       # and was resumed), so a full re-run needs results/sweep-*.jsonl removed first
python3 table.py > results/table.md
bun seedposes.ts 20 19 > results/seed-poses.jsonl     # S7
python3 exposure.py > results/exposure-20.txt          # S4, N5
python3 sidearea.py > results/side-area.txt            # S3 reading c, the area bound
```

## What the search does

`zones.py` draws each board's zones from a set of shapes. Each shape is a rule plus split positions. The searched
split positions are listed in each generator's docstring:

- audio boards: an input strip beside J38, the two op-amps' zones at least 10.0 apart, and a band between them;
- bypass: the two relays and the driver;
- power: vmid, the supply, rail pads and four ground loops;
- io: expression, MIDI out and in, USB and the spare header.

`packz.ts` packs each zone. It is the zone-fit test's packing: greedy, largest part first, bottom-left, both quarter
turns, 2.0 between courtyards, and 0.5 from the edge. `least()` then finds each board's least whole-mm area: the least
depth at each width, found by bisection, over widths in 1 mm steps. The bisection ASSUMES MONOTONE PACKING, that a board
which packs at some depth packs at every greater one; the shapes grow with depth but the greedy packing is not proven
monotone, so a smaller depth could exist below the one reported.

The audio boards are run at MIN_WIDTH only. Under every reading their zones are bounded in x by J39 or by the audio
side, so a wider board gives them nothing. The other boards are run from MIN_WIDTH to MIN_WIDTH + 30.

**What this does NOT show.** A size the search finds is a size at which this packing packs these shapes. It is
sufficient, not necessary: other shapes, or the engine, may do better. "No fit" means no searched shape packs within
the 106 between the rails. It is not a proof, except where `sidearea.py`'s area bound makes it one (reading c on the
audio boards).

## Readings (round 9, S3)

- **a** is round 8's zones. The audio boards' zones lie west of J39's courtyard at any depth. The switching boards'
  audio zones lie in round 8's rectangle, x <= the midline and y <= Ya.
- **b** is as a, but every audio-board zone is held west of J39's binding line, the line 11.75 from its pad centres.
  The owner chose it in G362 (round 11), at 20 columns; the committed intents are its zones.
- **c** uses the true audio side: the points at least as near J38's pin field as J39's (S4). Every audio zone is drawn
  into it and every switching zone is pushed off it. On the audio boards this cannot fit at 19 to 26 columns. Their
  parts, each courtyard grown 1.0 a side, need 2,997 mm2 (audio in) and 3,161 mm2 (audio out). The side, dilated 1.0
  past its curved edge and 0.5 past the board's edges (round 10, as the reviewer's bound.py), holds 1,736 mm2 at 19
  columns, rising to 2,881 at 26: audio in first passes the bound at 27 columns (3,057) and audio out at 28 (3,213)
  (`results/side-area.txt`). Passing it is necessary, not sufficient; the search first fits both at 36 columns. The
  reviewer's own figures run about 1 % higher (1,766 at 19, 3,239 at 28) with the same crossings.

Since round 9, the switching boards' split line is also searched at Ya - 10, Ya + 10 and Ya + 20 under every reading.
This lets an audio zone end shallower than the switching zone below it begins. Round 8 searched Ya alone. So at some
spacings the round-9 sizes are smaller than round 8's: those spacings' round-8 rows were not the least this packing can
reach.

## What each file is

| File | What it is |
|---|---|
| `zones.py` | Geometry, zone shapes, readings, packing calls and least-size search (round 8, extended in round 9) |
| `packz.ts` | The zone-fit test's packing, one zone per job |
| `cy.ts`, `cy.json` | Part courtyards from the committed boards |
| `sweep.py`, `results/sweep-*.jsonl` | Round 9: the least size per spacing, board and reading, with the zones that packed |
| `table.py`, `results/table.md` | Round 9: the spacing table (S1, S3) and io at MIN_WIDTH (S6) |
| `seedposes.ts`, `results/seed-poses.jsonl` | Round 9: the least Seed board per rotation, with its longest audio run (S7) |
| `usbrun.ts`, `results/seed-usb-runs.txt` | Round 10: the Seed's USB pins to J39's USB_DP / USB_DM (column 31) at rotations 0 and 180 |
| `results/seed-round8.txt` | Round 8: the least Seed board per spacing (the arrangement measurement's `seed8.ts`, rotation scored, first-found tie) |
| `exposure.py`, `results/exposure-20.txt` | Round 9: each committed zone against the true audio side and J39's switching pads (S4, N5) |
| `sidearea.py`, `results/side-area.txt` | Round 9: the area bound for reading c |
| `results/audio-c-wide.txt` | Round 9: reading c on the audio boards at 28 to 38 columns (first fit at 36) |
| `choose.py`, `results/chosen.json` | Round 8: the zones at the chosen sizes, and the one-mm-smaller check |
| `gen12.py` | Round 8: wrote the six `floorplan-intent.json` from `results/chosen.json`. A RECORD: later rounds edited the same text, so re-running it would undo them |
| `rules12.py`, `rules9.py`, `seed9.py`, `side9.py`, `sizes9.py`, `fix10.py` | The text edits to `placement-rules.json` and the intents in rounds 8 and 9, as run. RECORDS, not tools |
| `round11.py`, `rules11.py` | Round 11 (the owner's G362 and G363): the audio, I/O and Seed intents moved to the search's zones at 20 columns and the Seed at J1 (36, 51, 180), and the text of `placement-rules.json` to match. RECORDS: each refuses to run twice |
| `seed11.ts`, `results/seed-round11.txt` | Round 11: the Seed's sockets, volumes and pins at the committed `SEED_J1`, by the bench's own functions |
| `exposure11.py`, `results/exposure-20-round11.txt` | Round 11: `exposure.py`'s measures on the round-11 zones, and the MIDI zones to J39's MIDI columns |

The round-8 sweep rows quoted in `placement-rules.json` before round 9 were produced at 3 mm width steps for most
spacings (1 mm at 19 and 20) by an earlier version of `zones.py`. `results/sweep-*.jsonl` replaces them: every
spacing at 1 mm, one search, one resolution.
