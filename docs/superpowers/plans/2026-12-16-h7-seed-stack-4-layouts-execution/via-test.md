# The via test (2026-12-18): how many of the stack layouts' vias the router's via penalty removes

Asked by the owner after the first layouts went to him: "Are you sure all those vias are necessary?" Run on scratch
copies of the passing seed and bypass candidates 1-4 (criteria at ecdeffbf, before G369): the router step re-run from
each run's poured board with the run's own argv plus `--via-cost` at 50, 150, 300, 600 and 1500 (route.py's penalty, in
0.1 mm grid steps; the router's actual default is 75, 7.5 mm of path, at .tools/krt/py_router/routing_defaults.py:41 - route.py's docstring still says 50, and this note said 50 until the criteria drafter found it; the 'as run (default)' column is therefore at 75), then the run's checks. Raw rows: `via-test/progress.log`
(`verdictChecks` lists the checks that did not pass; empty means every check passed). The approved policy does not let
the runner pass `--via-cost`, so every committed run used the default. Partial: some cells had not finished when this
was written; the run was still going.

| candidate | as run (default) | 50 | 150 | 300 | 600 | 1500 |
| --- | --- | --- | --- | --- | --- | --- |
| bypass 1 | 12 | 15 | 10 | 5 | 2 | 0 |
| bypass 2 | 13 | 15 | 12 | 5 | 3 | 0 |
| bypass 3 | 14 | 16 | 9 | 7 | 2 | 0 |
| bypass 4 | 10 | 13 | 9 | 6 | 3 | 0 |
| seed 1 | 88 | 100 | 71 | 53 | 57 (fails: DRC, connectivity) | 33 |
| seed 2 | 97 | 106 (fails) | 83 | 61 | 40 | 39 |
| seed 3 | 90 | 111 | 62 | 47 | 46 (fails) | 52 |
| seed 4 | 82 | 101 | 79 | 47 | 44 | 39 |

Every 1500 cell passed every check the run makes. The bypass board routes with no via at all.

The seed board's floor, an ESTIMATE (`via-test/lowerbound.py`, `via-test/lb.jsonl`): every endpoint is a through-hole
pad, so a connection needs a via only where its crossings force it to change layer. Solving the layer assignment of the
crossing graph (straight lines between pads, and the routed paths) gives 12 to 14 connections that must change layer
at least once, if B.Cu is free for signals; it is not free (it carries the ground pour), so the true floor is somewhat
higher. The candidates shown to the owner carry 82 to 120.

**Completed 2026-12-18** (the agent's full report: `via-test/results.md`). The missing cell (bypass 3 at 600) is 2,
passing. Two findings the partial table did not show:

- **The B.Cu ground pour splits into 2-3 regions on the seed board at most via costs of 300 and above** (bypass stays at
  one region). The runner's pour check sets no threshold (G314), so it passes a split pour; the connectivity checks
  pass because every GND pad is still reached. Whether a split pour is acceptable is not decided by any criterion. The
  G376 seed settings must be read for this too: `seed-vias/table-final.md` carries each cell's pour area and island count.
- **Back-copper track rises with the via cost** (seed about 430 mm at 75, 770-900 mm at 1500), which is what takes the
  pour's area.
