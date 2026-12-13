Task 4 re-review 1 (fix diff 772c99d9..fa7623c7)

Verified: `bun test tests/circuits/h7-seed-bench` gives 458 pass, 0 fail. Working tree is clean apart from a pre-existing .kicad_pro modification.

I-1: ADDRESSED.
- The presence filter is gone from all three call sites. They now use `benchOnlyIds(config)` in the new tests/circuits/h7-seed-bench-exemptions.ts.
- Junctions are passed unfiltered. Test pads are filtered by `MANIFEST.notFitted[config]`, not by presence, so a pad that vanishes for another reason still throws.
- The new test removes `power_jn_9v` from the rig and expects /bench-only "power_jn_9v" is not in the rig/. It passes, and the report records it failing before the fix.

I-2: ADDRESSED.
- The new describe derives every op-amp unit `out` net from the rig, independent of TEST_POINT_STAGES. It runs in both configurations and requires exactly one pad, or a named exclusion that carries zero pads.
- Two negative controls exist. Dropping the VMID pad is reported. An unlisted new op-amp unit is reported.
- Exclusion list against ruling 9, "each power rail and each audio stage's output":
  - `power_u_vmid B` holds. Its in+ is the VMID reference input, in- is tied to out on a private node `vmidSpare`, and it drives nothing (blocks/power.ts:92-96). It is neither a rail nor an audio stage.
  - `io_u_exp B` holds. Its in+ is on GND, its output is on a private node `EXP_SPARE`, and it drives nothing (blocks/io.ts:107-111).
  - `io_u_exp A` holds, with a caveat. EXP_BUF is the buffered expression-pedal control voltage (via r_exp_out to EXPR_TIP). That is an op-amp output on the board's analog path that is not a power rail. Whether it counts as an "audio stage" is a reading of ruling 9. The reason string ("a control voltage, not an audio stage or a rail") is an assertion, and the owner may prefer a pad there. See out-of-scope note 1.

M-2: ADDRESSED. `order.get(...) ?? 0` is replaced by `blockIndex`, which throws naming the block. It is tested. No `??` fallbacks remain in the changed paths. The remaining `?? []` at test-points.ts:48 is inside `componentNets`, a net lister that is not the v+/v- path.

M-3: ADDRESSED. `supplyNets` throws for an op-amp with no net on v+ or v-, naming part and pin. Tested with `audio_in_u_in` and empty pins.

M-4: ADDRESSED. `as const` is gone from test-points.ts, the test-point test and the equivalence test, replaced by typed declarations. The `as "input"` casts in `regulatorPins` were also replaced by typed literals. A scan test covers four files. The scan is a regex over source, so it guards those four files only, not the rest of the tree.

P-1 (process): PARTIALLY MET.
- The report shows RED output before the fix for I-1, M-2, M-3 and M-4. For M-2 the failure came after `blockIndex` was added with the old silent fallback so the test could load. That is a reconstruction, which the report states openly.
- For I-2 there was no RED before the fix. The tests passed at once, and the report says so. It then demonstrates they can fail by a mutation (removing the VMID stage entry). That is acceptable evidence that the check is not vacuous, but it is not a RED recorded before a fix.
- The report's opening line, "Tests were written first in each case", overstates this slightly.

New breakage in the fix diff:
- Minor: `exemptIn(config)` and `benchOnlyIds(config)` ignore a custom manifest. `differences()` still accepts a `manifest` parameter, but the test-pad exemptions always come from the default `MANIFEST.notFitted`. No test hits this today, since all pass. A future negative control with a different notFitted list would be given the wrong pad exemptions.
- Minor: the exclusion reasons are checked only for `length > 10`, so the reason text is documentation, not a mechanism.

Out-of-scope notes (all minor):
1. `io_u_exp A` (EXP_BUF) has no pad. Whether the expression voltage is meant to be probed under ruling 9 is a judgement call. Raise it with the owner only if wanted.
2. M-1 and M-5 to M-8 from the first review were not part of this round and remain as the report says.
