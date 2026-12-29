Task 6 report

Implemented
- circuits/vco-current-drive/hold.ts: HoldCorner, SHORTEST/NOMINAL/LONGEST (built from SUPPLY, TOLERANCE, MOSFET_2N7000), tauSeconds, holdSeconds, peakGateVolts, holdSecondsWithRise, permittedRiseSeconds (path resolved from import.meta.dir; refusal quotes the sentinel line).
- docs/vco-current-drive/BENCH.md: parts + designator note, sentinel line, why + RANGE-up mitigation, 5 V rail, ordered first measurements with empty tables, no forcing into pin 6, RANGE recalibration.
- tests/circuits/vco-current-drive-hold.test.ts: 14 tests. withCapacitance added to tests/circuits/network-probes.ts.
- Commit c246ef14.

TDD
- RED: bun test tests/circuits/vco-current-drive-hold.test.ts -> "Cannot find module '../../circuits/vco-current-drive/hold.ts'", 0 pass 1 fail (expected: no module).
- A mid-way GREEN attempt failed on 463 ms (received 461.638); see disagreement below.
- GREEN: 14 pass, 0 fail, 60 expect() calls. bun run typecheck clean. bun test tests/circuits/vco-current-drive (3 files): 47 pass 0 fail.

Figures
- SHORTEST tau 1.881 s, hold 762.68 ms; NOMINAL 1123.8; LONGEST 4780.6; C11 1 uF shortest 346.7 ms; ElectroSmash 51.1 / 183.3 ms. All as the brief says.
- Ramp (1 s rise, shortest): peak = (4.5/1)*1.881*(1-e^(-1/1.881)) = 3.4904 V (brief 3.493; within the test's 0.005 so the brief's assertion passed, but I tightened to 3.4904).
- Crossing at t1 = -tau*ln(1 - 3/(4.5*1.881)) ; hold = (1 - t1) + tau*ln(3.4904/3) = 461.6 ms. BRIEF SAYS 463; I KEPT 461.6. An independent forward-Euler integration (dt 100 ns) gives 3.4904 V and 461.638 ms, matching the closed form. Still above the 400 ms reset.
- Two-second rise: peak 2.77 V < 3.0 V, hold 0.
- Modulation ratio: brief says 8.4:1 to 1.7:1. Defined as (sink + fixed 47K current at the derived V6) / fixed, nominal parts and rail, max control: RANGE up 1.741:1 (matches 1.7), RANGE down 14.1:1. I could not reproduce 8.4 under any definition I tried (nominal and worst corner give 14.1 and 15.9). BENCH.md says about 14:1 to 1.7:1, and a test asserts both ends. Owner/plan author should say what 8.4 was.

Claim in the brief that is not literally true
- "No component value rescues a rail advanced by hand" is false as stated: at a 2 s rise a tau only about 1.22x the shortest-corner tau (about 2.3 s) gives a peak at 3.0 V, and C11 = 4.7 uF rescues it. The true statement is that for ANY fixed values a slow enough rise defeats the hold (peak is about V*tau/T_r), and rescuing slower rises costs a longer hold. The test and BENCH.md say that: the test sweeps C11 over 2.2/4.7/22/100 uF at a rise of 20 tau (hold 0 each), shows 4.7 uF rescues 2 s, and that its nominal hold then exceeds 2 s. The comment states the 2 s case is a condition, not a failing design.

New assertions and what fails them
- tau shortest 1.881 / hold 762.7 / > reset: change R13, C11, tolerances, or threshold pairing.
- NOMINAL 1123.8, LONGEST 4780.6: same; LONGEST threshold or rail change.
- corners built from datasheet/allocations, thresholds paired, ordering shortest<nominal<longest: swapping thresholds or editing a corner literal.
- 1 uF: 346.7 ms < reset and nominal > reset: a nominal-only model would fail the first.
- ElectroSmash 0.1 s tau, 51.1/183.3 ms < reset: any change to the hold law or to withResistance/withCapacitance.
- Permitted rise 1.0, peak 3.4904, hold 461.6 > reset: ramp algebra, sentinel line edit.
- Ramp limit: as rise -> 1e-6, peak -> rail and hold -> step hold; ramp hold < step hold for slower rises. Fails if ramp algebra is wrong (independent of the quoted figures).
- 2 s ramp: peak < 3.0, hold exactly 0; slow-rise sweep over four C11 values; 4.7 uF rescue and its cost.
- C11 symbol Device:C, D1 pins on HOLD_GATE/GND.
- Cheaper version: node resistance from the three network resistors (8333 ohm), C = reset/R = 48 uF, corner 0.40 Hz, < 20 Hz.
- permittedRiseSeconds: cwd-independent (chdir to tmpdir); refusal contains the sentinel text and BENCH.md path for gone/reshaped; unreadable file names the path.
- peakGateVolts / holdSecondsWithRise refuse non-positive rise, naming riseSeconds.
- Modulation ratio ends 14.1 and 1.74, monotone in RANGE.

Files changed
- circuits/vco-current-drive/hold.ts (new, 139 lines)
- docs/vco-current-drive/BENCH.md (new)
- tests/circuits/vco-current-drive-hold.test.ts (new, about 210 lines)
- tests/circuits/network-probes.ts (withCapacitance added)

Self-review
- BENCH.md carries no pass/fail verdict. Figures quoted are attributed (2.4920 V to pin6Volts(); 1123.8 ms to hold.ts and its test; 14:1/1.7:1 to the hold test). It does not restate the reset window or any datasheet figure. The rail maximum is named qualitatively.
- BENCH.md says the 1K2 to 47K load staging steps; I chose the intermediate steps (33K, 22K, 15K, 10K, 6K8, 4K7, 3K3, 2K2, 1K5) myself since the brief names only the ends.
- BENCH.md says R11 may move to "a larger value" rather than naming 15K/18K, to avoid a figure I did not derive.
- Peak figure in the brief (3.493) passed only because the tolerance is 0.005.

Concerns
- 463 ms and 8.4:1 in the brief/plan (docs/superpowers/plans/2026-12-10-bench-experiment-circuits.md, line about 1090) are not reproducible; the plan text still carries them.
- The brief's "no value fixes that" sentence is overstated; see above.
- bun test tests/kicad/footprint-names.test.ts untouched (pre-existing failure).

Fix round 1 (commit 5007af37)
- F1: dropped the unsourced Q2 conduction claim in hold.ts, added a test computing the summer's short-circuit current (100 uA from R6, R7; 150 uA if R6 halved).
- F2: removed the circular cornerHz assertions (it equals 1/(2 pi t_reset)); 8333 ohm and 48 uF assertions kept.
- F3: header comment 463 ms -> 461.6 ms.
- F4: reshaped-sentinel case now asserts the refusal contains the reshaped file's path.
- F5: temp directory removed in a finally.
- F6: BENCH.md states R_sense at RANGE up as 21.2K (R9 + RV7), attributed to senseOhms(net, 1).
- F7: BENCH.md step 2 makes clock point and instrument the builder's choice, same for every row, with two rows added to the first table.
- Ruling: comment added that corner-field assertions pin sources, not behaviour.
- Output: bun test tests/circuits/vco-current-drive -> 48 pass, 0 fail, 249 expects; bun run typecheck clean.

Fix round 2
- Item 1: restored the conservatism argument in hold.ts as a derivation. The thresholds are defined at ID = 1.0 mA (VDS = VGS); the summer's demand is 100 uA; ratio 10. Added thresholdTestCurrentAmps (1e-3, same row and page as the thresholds) to MOSFET_2N7000 and a test asserting the ratio is 10. I agree with the coordinator's reading of the 1.0 mA condition. LIMIT STATED IN THE CODE AND FLAGGED: the 1.0 mA is at VDS = VGS (3 V for the max part); Q2's own VDS while holding the node is below about 0.9 V, and the sheet gives no current there, so the factor of ten holds at the test condition and not at Q2's operating point. The comment says so rather than claiming conservatism unconditionally.
- Item 2: datasheet.ts MOSFET_2N7000 comment replaced by one line pointing at hold.ts. Nothing else changed there except the new figure.
- Output: bun test tests/circuits/vco-current-drive -> 48 pass, 0 fail, 250 expects; bun run typecheck clean.

Fix round 3
- F1: stale "463 ms above" comment at the ramp-limit test now reads 461.6 ms.
- F2: deleted the "halved" assertion (it wrote R6 with withResistance and read it back with ohmsOf, so it could only fail on a probe round-trip). The ratio assertion and the 100 uA assertion stay.
- F3: datasheet.ts pointer now reads "How these thresholds enter the hold analysis, and where that argument stops, is in hold.ts."
- F4: BENCH.md drops "clear of every floor in play". It names the figures to compare 21.2K with (noteFiveFloorOhms(), recommendedMinOhms(), in pt2399-datasheet.ts) and gives R9's worst case floorOhmsWorstCase(net) = 1188 ohms (value computed by running it; 1000 and 9200 are what the readers return, not restated in the document).
- Output: bun test tests/circuits/vco-current-drive -> 48 pass, 0 fail, 249 expects; bun run typecheck clean.
