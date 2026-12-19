# Seed board vias (2026-12-18): what lowers the count after G372

The owner judged seed candidate 5's 33 vias excessive (G372) and asked whether topology could help. Scratch replays of
the six passing preview placements (1, 3, 5, 6, 7, 8): each from its own poured board and route argv with one setting
changed, then the closing pass, refill and the run's full checks. Replica driver and scripts in `seed-vias/`; every
cell in `seed-vias/table-final.md` and `seed-vias/progress.log`. All six 1500 cells reproduced the preview counts
exactly (33, 40, 40, 37, 42, 35).

| seed | 1500 (as shown) | 6000 | 15000 | 0.05 grid, 1500 | 0.05 grid, 6000 | 0.05 grid, 15000 |
| --- | --- | --- | --- | --- | --- | --- |
| 1 | 40 P | 30 P | 32 P | 41 P | 14 P | 17 P |
| 3 | 40 P | 41 P | 39 P | 28 P | 24 F | 24 F |
| 5 | 33 P | 35 F | 40 P | 30 P | 24 P | 20 P |
| 6 | 37 P | 26 P | 41 F | 32 P | 13 P | 10 P |
| 7 | 42 P | 49 P | 37 P | 25 F | 14 P | 17 P |
| 8 | 35 P | 32 F | 39 P | 26 F | 17 F | 26 F |

P: every check passed. F: drc-routed, engine-connected and model-parity-drc failed (an open net or a split GND).
30000 equals 15000 on every seed.

- **The lever is the whole-board pass's grid** (0.05 instead of 0.1) together with a via cost of 6000 or more. Inferred
  cause, not proven: a 0.3 track with 0.25 clearance needs 0.80 of the 0.84 gap between 1.7 mm header pads on 2.54
  pitch, and the 0.1 grid rarely lands a track there (tracks threading between header pads: 21-22 at 0.1, 31-42 at
  0.05; `seed-vias/lib/betweenpads.py`).
- **Seed 6 at 10 vias equals its crossing-graph floor** (10 on the routed graph's minimum odd cycle transversal).
- **Topological layer planning** (`seed-vias/lib/layerplan.py`: F-class on F.Cu only, B-class on B.Cu only, the
  transversal nets free): 21-39 vias, 2 of 8 runs failing; with the 0.05 grid at 6000, seed 6 reached 10. The
  straight-line crossing graph ignores pads blocking a path, so 1-4 nets per single-layer pass would not route.
- **No help:** via cost alone at the 0.1 grid (26-50, failures scattered); pouring GND after routing (GND split on all
  six); rip-up and re-route of the via nets (the improvement gate restored the original); equal layer costs (42-44).
- **A defect in the committed via test, corrected here:** `via-test/lowerbound.py` alone cannot reproduce
  `via-test/lb.jsonl` (it refuses a 33-node component); the figures came from `oct.py`, `lb_run.py` and `pads.py`,
  which were only in scratch. They are now committed in `via-test/`.
