Task 3 report

Implemented: circuits/cmos-chaos-lfo/oscillation.ts, tests/circuits/cmos-chaos-lfo-oscillation.test.ts, docs/cmos-chaos-lfo/BENCH.md. Commit 2e20fee0.

TDD: RED = test run with oscillation.ts absent: "Cannot find module '../../circuits/cmos-chaos-lfo/oscillation.ts'" (expected, no module). GREEN: `bun test tests/circuits/cmos-chaos-lfo-oscillation.test.ts` -> 9 pass, 0 fail, 35 expects; `bun run typecheck` clean. (First GREEN attempt hit a wrong import depth, fixed.)

Figures that differ from the brief (computation won):
- periodSpread slowest: brief 2.4608 (pair 3.6/0.9); computed 1.5163 at (2.5, 0.9) on the VH max edge. The brief's pair has 2.7 V hysteresis against VHmax 1.6 V, i.e. exactly the pair the brief's own constraint excludes. Spread ratio: brief 10.24, computed 6.31. Fastest 0.2403 at VH min reproduces. Brief's "ratio > 10" assertion replaced by 6.31. This is the notable one: the brief and spec's "10:1" claim does not survive its own constraint. BENCH.md states no figure, only points to periodSpread().
- rateRangeRatio: brief 64, computed 51.
- Reproduced: ratio 7.31, low 0.693, margin 0.207, hot margin -0.277; 500K/10M hot about -0.02 and 250K hot +0.241 also asserted and reproduce.

Tests use real network via probes; pot mutation is a local helper in the test (withResistance refuses pots). Added a test that mutating coupling_c_to_b moves only b.

Self-review / concerns:
- oscillation.ts imports ohmsOf from tests/circuits/network-probes.ts (brief-specified); library code depending on a test helper is a smell.
- Corner.railVolts is carried but not used in the asymptotes: VOH/VOL are datasheet figures at 5 V and are not extrapolated to 5.25 V (comment says so). A higher rail raises VOH, which would raise the low asymptote slightly, so the 0.207 margin is not strictly a 5.25 V figure.
- periodCoefficient uses SUPPLY.nominal (5 V) as the swing, which reproduces the brief's 0.8123/2.4608.
- No capacitance tolerance was needed; datasheet.ts untouched.
- BENCH.md: parts table lists designators and values (brief-requested list); no criteria, no pre-filled readings, no sentinel line. It asserts "no signal connection to the core board" per the brief's "vcc/gnd only".

Fix round 1: added lib/model/read.ts (componentById, ohmsOf, faradsOf), exported from lib/model/index.ts; network-probes.ts re-exports them and keeps parameterOf; oscillation.ts imports from lib/model/index.ts, no tests/ import. Deleted Corner.railVolts; RAIL comment says 5 V analysis, SUPPLY.nominal is the only rail use (kept). BENCH.md quotes no ratio.
Run: bun test cmos-chaos-lfo-oscillation, cmos-chaos-lfo, optical-compressor (the other probe importer) -> 36 pass, 0 fail; bun run typecheck clean.

Fix round 2: BENCH.md temperature paragraph now qualitative, no figures, 500K sentence dropped; self-referential margin assertion deleted; high asymptote asserted (worst corner b: high 4.307, margin 0.707; lowered coupling: high 2.996, margin -0.604, computed not taken from brief); A full-depth sentence added to asymptotesFor comment; probe imports grouped. Ran cmos-chaos-lfo-oscillation, cmos-chaos-lfo, optical-compressor tests plus typecheck: all pass (see commit message run).
