Final re-review of b864b8a9 (scoped to I1, I2, I3, minors)

I1 ADDRESSED. tests/circuits/cmos-chaos-lfo-oscillation.test.ts:111-116 is the correction of record (names the wrong 8K claim, commit 2e20fee0, says 51.00 nominal vs 64:1 worst case). New test at :122-143. worstCase (:127-134) is computed from OSCILLATORS ids, ohmsOf(network, ...) and TOLERANCE.pot/resistor values; no hard-coded component values. Pins 64.26 for a, b, c (:136), asserts it differs from rateRangeRatio (:138), pins 127.42 for a 1M pot (:142).
Falsification: pot tolerance 0.2 to 0.25 gave Received 66.8947. rate_a_stop 10K to 8K gave Received 80.0526. Both reverted.

I2 ADDRESSED. tests/circuits/vco-current-drive-budget.test.ts:264 expect(reach).toBeCloseTo(8.0956, 3).
Independent derivation: scratch script with raw constants. Reach = (Vc/(V6*1200) + 1/47K) / (Vc/(V6*21200) + 1/47K), with Vc = 5/6 V, V6 = 2.49200 V (datasheet reader). Result is 8.09564. 8.0956 is correct.
Falsification: R10 47K to 4M7, with the earlier crossed/boundary assertions stripped in a scratch copy of the test, gave Received 17.4448 at the reach assertion. Reverted.

I3 ADDRESSED. Both drafted/*/*/RECORD.md gained a paragraph (hunk after the "no test, no make check arm" section's registry list) stating "The failure is silent ... a one-line edit to this circuit's model can leave the committed page saying a circuit the model no longer says ... while bun test and make check both stay green". No registration path was added: the diff touches only prose.

Minors ADDRESSED.
- hysteresisTyp and SUPPLY.max: no references remain in circuits/, tests/, lib/ or tools/. The one hit repo-wide is the plan doc, docs/superpowers/plans/2026-12-10-bench-experiment-circuits.md:315, a stale interface sketch (deferred note below).
- tests/circuits/cmos-chaos-lfo-oscillation.test.ts:87-90 reads CD40106B.vpTypAt5V, vnTypAt5V, vpMaxAt5V and vnMinAt5V. Those are the only references to the Typ names, so no shadowing literals.
- The test can still fail. vnTypAt5V 1.9 to 1.8 gave Received 0.8981 against 0.8123. vpMaxAt5V 3.6 to 3.5 gave Received 2.3636 against 2.4608. Both reverted.

Checks: bun run typecheck is clean. cmos-chaos-lfo-oscillation and vco-current-drive-budget test files: 30 pass, 0 fail.

New Critical/Important breakage: none.

Deferred (one line each):
- Plan doc :315 still lists hysteresisTyp in the datasheet interface.
- oscillation.ts header comment now says "No 5.25 V figure is carried at all"; accurate, but the plan and spec text may still mention SUPPLY.max.
- The test at :138 uses toBeCloseTo(..., 0) as a not-equal check, which is weak (64.26 vs 51 passes, a ratio within 0.5 would not).

Sheet hashes (unmoved): cmos-chaos-lfo f04f6f23290be4fe0aff7bdd85f718f55ca610f5bdaf66780955587f14b2b808; vco-current-drive d6a7171a21e01b2bec57eed82b095d64b2068067f96657ad4980b6c06ac60b96.

git status --porcelain at the end:
?? docs/superpowers/plans/2026-12-10-bench-experiment-circuits-execution/
That directory appeared during the review (mtime 19:55:04, about 20 seconds before my check, none of my commands wrote it). I did not create it. All of my edits to tracked files were reverted via git checkout, and git diff --stat is empty.
