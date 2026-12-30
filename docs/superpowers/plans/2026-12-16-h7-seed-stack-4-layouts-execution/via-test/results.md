# Via-cost experiment: h7 Seed stack, seed and bypass boards (scratch measurement, not a verdict)

## Inputs and pinning
- The router's input for each candidate is the run's `steps/poured.kicad_pcb` (+ `poured.kicad_pro`). It was copied from
  `drafted/h7-seed-stack/h7-seed-stack-{seed,bypass}/runs/{1..4}/steps/` at 08:4x-09:4x on 2026-12-18. Those runs/ directories
  were REPLACED by new runs from 11:42 onward (new criteria hashes, `--via-cost 1500` in the route argv), so the inputs used
  here survive only as copies in `inputs/<board>/<seed>/`.
- Criteria, .kicad_dru, .kicad_pro, schematics, model, tools and lib come from `git archive ecdeffbf` into `pinned/`.
  Their hashes match each run's `approval.bound` (placement-rules 49f3b87f, policy f3bb40db, fab floor 558c4352,
  seed .kicad_dru 9c5994b9, bypass .kicad_dru 46fe1ecb). The engine (.tools/krt) is the repo's own.
- The router's default `--via-cost` is **75** (`.tools/krt/py_router/routing_defaults.py:41`), not 50. 75 grid steps of
  0.1 mm is 7.5 mm of path. The `--help` text ("75 = 5mm") and the `via_cost_units` docstring ("default 50") are stale.
  The control row is therefore 75, and 50 is an extra point.

## Reconstructed argv (from each run.json, identical in shape on all 8)
pour: `.venv/bin/python py_router/route_planes.py runs/<s>/placement/<b>.kicad_pcb runs/<s>/steps/poured.kicad_pcb --nets /GND --plane-layers B.Cu --no-fix-drc-settings`
route (no fine-pitch pass on these boards): `.venv/bin/python py_router/route.py runs/<s>/steps/poured.kicad_pcb --output runs/<s>/steps/routed.kicad_pcb --nets * --fab-overrides drafted/h7-seed-stack/layout-criteria/route-fab-floor.txt --no-fix-drc-settings` (cwd .tools/krt)
closing-scope: `kicad-cli pcb drc --format json --severity-all --refill-zones -o closing-scope/closing-scope-drc.json closing-scope/<b>.kicad_pcb`. 0 open nets on all 8 originals, so route-closing was NOT RUN.
refill: `kicad-cli pcb drc --refill-zones --save-board --output final/refill-drc.rpt final/<b>.kicad_pcb`
The experiment reran the same chain (driver.ts imports the pinned tools/pcb modules), with `--via-cost N` appended to the route and closing argv, followed by the runner's full `runChecks` and a separate `kicad-cli pcb drc --format json --severity-all --schematic-parity` on the staged final board.

## Control reproduction
At 75, every candidate reproduced the original run's via count and per-layer track length (seed 88/97/90/82, bypass 12/13/14/10).
For bypass seed 1 the copper of the control's routed and final boards was compared against the original files item by item,
ignoring UUIDs: identical. The router is deterministic. 24 runs made twice, once against the working-tree criteria and once
against the pinned ones, under different parallel load, gave identical copper in all 24 pairs.

## Results
"Runner checks not pass" lists every check of tools/pcb/run-checks.ts (+ the layout checks) that did not pass. The pour
check records B.Cu region counts and sets no threshold (G314), so it passes at any count. The region count is shown separately.
Route wall time was measured with 4 routes in parallel.

### seed

| seed | via-cost | vias | unconnected (KiCad DRC) | DRC errors | DRC warnings by type | B.Cu pour regions | F.Cu mm | B.Cu mm | total mm | runner checks not pass | closing pass | route wall s |
|---|---|---|---|---|---|---|---|---|---|---|---|---|
| 1 | original run, 75 (measured 08:4x before runs/ was replaced) | 88 | 0 | 0 | 3 warnings (run.json) | 1 | 1491.4 | 428.1 | 1919.4 | none (verdict pass) | not run | - |
| 1 | 50 | 100 | 0 | 0 | silk_edge_clearance 3 | 1 | 1464.4 | 395.3 | 1859.7 | none | not run | 88 |
| 1 | 75 (default, control) | 88 | 0 | 0 | silk_edge_clearance 3 | 1 | 1491.4 | 428.1 | 1919.4 | none | not run | 106 |
| 1 | 150 | 71 | 0 | 0 | silk_edge_clearance 3 | 1 | 1339.6 | 574.6 | 1914.1 | none | not run | 95 |
| 1 | 300 | 53 | 0 | 0 | silk_edge_clearance 3, via_dangling 1 | 2 | 1310.3 | 494 | 1804.4 | none | not run | 131 |
| 1 | 600 | 57 | 1 | 0 | silk_edge_clearance 3, via_dangling 1 | 2 | 1146 | 763.8 | 1909.8 | drc-routed:fail, engine-connected:fail, model-parity-drc:fail | ran | 435 |
| 1 | 1500 | 33 | 0 | 0 | silk_edge_clearance 3 | 2 | 1128.4 | 880.9 | 2009.3 | none | not run | 245 |
| 2 | original run, 75 (measured 08:4x before runs/ was replaced) | 97 | 0 | 0 | 3 warnings (run.json) | 1 | 1383.1 | 470.2 | 1853.4 | none (verdict pass) | not run | - |
| 2 | 50 | 106 | 2 | 0 | silk_edge_clearance 3, via_dangling 2 | 1 | 1432.8 | 376.9 | 1809.8 | drc-routed:fail, engine-connected:fail, model-parity-drc:fail | ran | 127 |
| 2 | 75 (default, control) | 97 | 0 | 0 | silk_edge_clearance 3 | 1 | 1383.1 | 470.2 | 1853.4 | none | not run | 101 |
| 2 | 150 | 83 | 0 | 0 | silk_edge_clearance 3 | 1 | 1244.3 | 623.3 | 1867.6 | none | not run | 98 |
| 2 | 300 | 61 | 0 | 0 | silk_edge_clearance 3 | 3 | 1243 | 681.4 | 1924.3 | none | not run | 106 |
| 2 | 600 | 40 | 0 | 0 | silk_edge_clearance 3 | 2 | 1156.3 | 777.2 | 1933.5 | none | not run | 130 |
| 2 | 1500 | 39 | 0 | 0 | silk_edge_clearance 3 | 2 | 1226.9 | 854 | 2080.9 | none | not run | 156 |
| 3 | original run, 75 (measured 08:4x before runs/ was replaced) | 90 | 0 | 0 | 3 warnings (run.json) | 1 | 1416.1 | 436.4 | 1852.5 | none (verdict pass) | not run | - |
| 3 | 50 | 111 | 0 | 0 | silk_edge_clearance 3 | 1 | 1482 | 440.6 | 1922.6 | none | not run | 97 |
| 3 | 75 (default, control) | 90 | 0 | 0 | silk_edge_clearance 3 | 1 | 1416.1 | 436.4 | 1852.5 | none | not run | 110 |
| 3 | 150 | 62 | 0 | 0 | silk_edge_clearance 3, via_dangling 1 | 1 | 1303 | 533.3 | 1836.2 | none | not run | 87 |
| 3 | 300 | 47 | 0 | 0 | silk_edge_clearance 3 | 1 | 1334 | 581.6 | 1915.6 | none | not run | 138 |
| 3 | 600 | 46 | 1 | 0 | silk_edge_clearance 3, via_dangling 1 | 2 | 1023.8 | 801.4 | 1825.2 | drc-routed:fail, engine-connected:fail, model-parity-drc:fail | ran | 109 |
| 3 | 1500 | 52 | 0 | 0 | silk_edge_clearance 3 | 3 | 1011.4 | 893.8 | 1905.2 | none | not run | 246 |
| 4 | original run, 75 (measured 08:4x before runs/ was replaced) | 82 | 0 | 0 | 3 warnings (run.json) | 1 | 1445.0 | 461.4 | 1906.4 | none (verdict pass) | not run | - |
| 4 | 50 | 101 | 0 | 0 | silk_edge_clearance 3, via_dangling 1 | 1 | 1401 | 354 | 1755.1 | none | not run | 97 |
| 4 | 75 (default, control) | 82 | 0 | 0 | silk_edge_clearance 3 | 1 | 1445 | 461.4 | 1906.4 | none | not run | 88 |
| 4 | 150 | 79 | 0 | 0 | silk_edge_clearance 3 | 2 | 1234.8 | 633.6 | 1868.4 | none | not run | 159 |
| 4 | 300 | 47 | 0 | 0 | silk_edge_clearance 3 | 1 | 1186.4 | 679.5 | 1865.9 | none | not run | 98 |
| 4 | 600 | 44 | 0 | 0 | silk_edge_clearance 3, via_dangling 1 | 2 | 1239.6 | 734.1 | 1973.7 | none | not run | 152 |
| 4 | 1500 | 39 | 0 | 0 | silk_edge_clearance 3 | 1 | 1121 | 768.8 | 1889.8 | none | not run | 157 |

### bypass

| seed | via-cost | vias | unconnected (KiCad DRC) | DRC errors | DRC warnings by type | B.Cu pour regions | F.Cu mm | B.Cu mm | total mm | runner checks not pass | closing pass | route wall s |
|---|---|---|---|---|---|---|---|---|---|---|---|---|
| 1 | original run, 75 (measured 08:4x before runs/ was replaced) | 12 | 0 | 0 | 3 warnings (run.json) | 1 | 659.2 | 33.6 | 692.8 | none (verdict pass) | not run | - |
| 1 | 50 | 15 | 0 | 0 | silk_edge_clearance 2, silk_overlap 1 | 1 | 649.4 | 34.3 | 683.7 | none | not run | 21 |
| 1 | 75 (default, control) | 12 | 0 | 0 | silk_edge_clearance 2, silk_overlap 1 | 1 | 659.2 | 33.6 | 692.8 | none | not run | 13 |
| 1 | 150 | 10 | 0 | 0 | silk_edge_clearance 2, silk_overlap 1 | 1 | 641.5 | 47.4 | 689 | none | not run | 22 |
| 1 | 300 | 5 | 0 | 0 | silk_edge_clearance 2, silk_overlap 1 | 1 | 597.4 | 92.6 | 690 | none | not run | 22 |
| 1 | 600 | 2 | 0 | 0 | silk_edge_clearance 2, silk_overlap 1 | 1 | 639.8 | 55.3 | 695 | none | not run | 20 |
| 1 | 1500 | 0 | 0 | 0 | silk_edge_clearance 2, silk_overlap 1 | 1 | 578.9 | 108.7 | 687.7 | none | not run | 20 |
| 2 | original run, 75 (measured 08:4x before runs/ was replaced) | 13 | 0 | 0 | 3 warnings (run.json) | 1 | 653.3 | 36.2 | 689.5 | none (verdict pass) | not run | - |
| 2 | 50 | 15 | 0 | 0 | silk_edge_clearance 2 | 1 | 657 | 34.1 | 691.1 | none | not run | 19 |
| 2 | 75 (default, control) | 13 | 0 | 0 | silk_edge_clearance 2 | 1 | 653.3 | 36.2 | 689.5 | none | not run | 19 |
| 2 | 150 | 12 | 0 | 0 | silk_edge_clearance 2 | 1 | 651.2 | 38 | 689.2 | none | not run | 21 |
| 2 | 300 | 5 | 0 | 0 | silk_edge_clearance 2 | 1 | 603.4 | 94 | 697.3 | none | not run | 24 |
| 2 | 600 | 3 | 0 | 0 | silk_edge_clearance 2 | 1 | 607.5 | 82.8 | 690.3 | none | not run | 28 |
| 2 | 1500 | 0 | 0 | 0 | silk_edge_clearance 2 | 1 | 558.5 | 136.2 | 694.6 | none | not run | 29 |
| 3 | original run, 75 (measured 08:4x before runs/ was replaced) | 14 | 0 | 0 | 3 warnings (run.json) | 1 | 616.1 | 55.0 | 671.1 | none (verdict pass) | not run | - |
| 3 | 50 | 16 | 0 | 0 | silk_edge_clearance 2, silk_overlap 1 | 1 | 626 | 47.9 | 673.9 | none | not run | 24 |
| 3 | 75 (default, control) | 14 | 0 | 0 | silk_edge_clearance 2, silk_overlap 1 | 1 | 616.1 | 55 | 671.1 | none | not run | 24 |
| 3 | 150 | 9 | 0 | 0 | silk_edge_clearance 2, silk_overlap 1 | 1 | 616.4 | 59.5 | 675.9 | none | not run | 20 |
| 3 | 300 | 7 | 0 | 0 | silk_edge_clearance 2, silk_overlap 1 | 1 | 627.1 | 59.1 | 686.2 | none | not run | 24 |
| 3 | 600 | 2 | 0 | 0 | silk_edge_clearance 2, silk_overlap 1 | 1 | 560.2 | 115.8 | 676 | none | not run | 12 |
| 3 | 1500 | 0 | 0 | 0 | silk_edge_clearance 2, silk_overlap 1 | 1 | 548.8 | 139.6 | 688.4 | none | not run | 31 |
| 4 | original run, 75 (measured 08:4x before runs/ was replaced) | 10 | 0 | 0 | 3 warnings (run.json) | 1 | 670.8 | 33.8 | 704.6 | none (verdict pass) | not run | - |
| 4 | 50 | 13 | 0 | 0 | silk_edge_clearance 2, silk_overlap 1 | 1 | 662.2 | 34.5 | 696.7 | none | not run | 23 |
| 4 | 75 (default, control) | 10 | 0 | 0 | silk_edge_clearance 2, silk_overlap 1 | 1 | 670.8 | 33.8 | 704.6 | none | not run | 24 |
| 4 | 150 | 9 | 0 | 0 | silk_edge_clearance 2, silk_overlap 1 | 1 | 675 | 41.1 | 716 | none | not run | 21 |
| 4 | 300 | 6 | 0 | 0 | silk_edge_clearance 2, silk_overlap 1 | 1 | 619.3 | 95.3 | 714.6 | none | not run | 22 |
| 4 | 600 | 3 | 0 | 0 | silk_edge_clearance 2, silk_overlap 1 | 1 | 641.8 | 67.4 | 709.2 | none | not run | 26 |
| 4 | 1500 | 0 | 0 | 0 | silk_edge_clearance 2, silk_overlap 1 | 1 | 590.8 | 116.8 | 707.6 | none | not run | 27 |

## Seed board lower-bound estimate (ESTIMATE, not a proof)
Geometry, identical in all candidates because the four sockets are anchors: J38 (2x14) at x 3.3-5.8, J2 (1x20) at x 20.76,
J1 (1x20) at x 36.0, J39 (2x32) at x 54.1-56.6. J1 and J2 span y 2.7-51.0; J39 spans y 3.3-82.0. All pads are THT, 1.7 mm on a
2.54 mm pitch, which leaves a 0.84 mm gap between neighbours. A 0.3 mm track at 0.25 mm clearance needs 0.80 mm, so one
track fits through each gap on each layer.
Fourteen J2->J39 nets (POS1-6, EXPR_DETECT, EXPR_TIP, HW_REV, USB_DM, USB_DP, USB_VBUS_SENSE, VIN_MOD, VREF_A) must cross
the J1 column. Four J38->J1 nets (SEED_AUDIO_IN/OUT L/R) must cross the J2 column. Each column has 19 gaps on two layers
(38 slots), plus both ends.
Method: GND is excluded, because the B.Cu pour reaches its THT pads. Each other net becomes the Euclidean MST of its pads
as straight segments (42 connections). Two connections are joined in a crossing graph when their segments properly
intersect: 105 pairs among 33 connections. An exact branch and bound finds the minimum set of connections whose removal
leaves the graph 2-colourable (odd cycle transversal). Each such connection must change layer at least once away from a
pad, so it needs at least 1 via. This assumes B.Cu is free for signal tracks, which cuts the pour.
Result: 12 connections, on every candidate. For one optimal set, ordering each removed connection's crossings and counting
colour changes gives 26-31 layer changes (crossings between two removed connections ignored). That is a straight-line
layout with about 26-31 vias, not a minimum.
Not a lower bound in the strict sense: a detour can avoid a straight-line crossing, and the model ignores pads as
obstacles. Projecting the routed copper of each candidate instead gives 10-14 nets that must carry at least one via
(originals 13/14/13/14; via-cost 300/600/1500: 10-14).
Reading: on this model 12 connections need at least 12 vias. A layer assignment on straight paths needs about 30. The
router laid 33-52 at via-cost 1500 and 82-97 at its default.
