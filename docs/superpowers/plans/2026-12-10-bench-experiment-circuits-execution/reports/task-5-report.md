Task 5 report

Implemented: circuits/vco-current-drive/budget.ts (174 lines) with every function in the Produces block, plus four refusals not in the brief's list (needed for the three refusal tests): assertBudgetHolds, assertFloorClears(network, noteFiveFloorOhms), assertBaseDriveClears, and a clamp-presence check inside controlVolts. Test: tests/circuits/vco-current-drive-budget.test.ts (20 tests, 295 lines).

TDD: RED `bun test tests/circuits/vco-current-drive-budget.test.ts` -> "Cannot find module .../budget.ts" (expected, module absent). GREEN same command -> 20 pass, 0 fail, 101 expects; `bun run typecheck` clean.

Figures that disagreed with the brief (computation kept):
- Equivalent ohms at R_sense 1200/2200/3800/21200: brief 3344/5787/9175/27027, computed 3334/5771/9151/26990.
- Delays: 134.8 -> 134.91, 339.4 -> 340.0, sink-off 568.3 -> 570.05 (68.0 and 96.0 agree). The brief's numbers fit a pin-6 voltage of 2.5 V; pin6Volts() gives 2.4920 V.
- Brief's "reach past the clock ceiling about 2.0x": not reproducible; not asserted. The 2.95x reproduces as 2.93 (top/boundary). Crossing is at 0.132 as the brief says.
- hFE: per coordinator, table ratios use hFE 40 at every R9 (14.8, 5.8, 2.7, 1.8, matching the brief); hfeMinAt1mA cross-check at 470/220/150 gives 10.1, 4.7, 3.2 (asserted).
Everything else matched: 0.8333, 0.9504, 2.4504, margin 0.0416, 2.6007/-0.1087, 2.4957 at 5.5 V, floor 1188, 256.7 uA, 17.4 uA.

Five figures given readers: hfeMinAt1mA (cross-check), reverseAmpsMaxAt25C (fault-path base current / leak > 1e3; about 10800x), vicrBelowTop (SUM node inside range, margin > 2 V), vddMin/MaxSingleSupply (5, 5.25, 4.5 V inside). hFE caveat: test asserts V_CE (0.5416 V) < hfeTestVce with comment; nothing throws.

Self-review: refusals name cause, location and why not defaulted; R9 message names note 5, latch-up, RANGE, and the staged-load measurements. Also read reverseAmpsMaxAtTj150C in a ratio assertion.
Concerns: the R9 message's phrase about the owner's decision is paraphrased (brief's wording was cryptic). The 0.54 V V_CE vs hFE test condition remains a bench question. Test asserts removing the clamp via a component filtered out in memory, not withResistance (which cannot remove).
Commit: see git log (vco-current-drive: pin-6 budget, R9 floor, base drive, RANGE reach).
