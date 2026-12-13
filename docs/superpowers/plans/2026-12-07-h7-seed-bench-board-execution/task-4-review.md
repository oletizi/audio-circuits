Task 4 review: test pads on rails and stage outputs, ground loops (dbe9f1ba..772c99d9)

Spec compliance: PASS (checkmark), with the minor deviations listed below.
Quality: PASS WITH FINDINGS (no Critical; two Important).

Method: read the diff once; read equivalence.ts refuseExemptions and the CODEC_PATH_IDS test at tests/circuits/h7-seed-bench.test.ts:121-128 to settle two doubts. Did not run the suite.

Spec compliance

- Rails derived, never typed: supplyNets (test-points.ts:437) reads op-amp v+/v-, REGULATOR_PINS pins, contract power pads and 0 ohm links off the model. The fourteen names appear only in the test as the oracle. Met.
- Regulator pins cited: four entries, each with document, revision, page and URL (regulator-pins.ts:310-331). regulatorPins throws if a listed pin has no net in the model, so the pin numbers are at least consistent with the model. Met (datasheet truth is item 1 under Cannot verify).
- No prototype path imported or named outside comments; box directories untouched per the report; neither visible in the diff. Met.
- Ground loops: four on GND, in power. Pads one-pin connectors, through-hole footprints checked on disk by test. Designators TP1..TP30 in page order, tested. Pads added to owning blocks and to benchOnly. Met.
- Controller ruling on VMID_PROTO: followed. supplyNets is unchanged (no follower widening); power_u_vmid unit A is a thirteenth TEST_POINT_STAGES entry carrying a reason; tests assert 13 derived, the single non-derived expected rail is VMID_PROTO, all 14 named rails carry exactly one pad, no net carries two. The decision is recorded in decisions.md and labelled a controller ruling.
- Deviations from the brief's interface: TEST_POINT_RAILS is not exported; TEST_POINT_STAGES has 13 entries (the ruling); pad ids carry the block prefix (consistent with "pad sits in the owning block").

Opinion on the ruling itself: sound for the stated cost, but it leaves "every supply net the model has" not wholly derived. A bias rail driven by an op-amp is invisible to supplyNets, so a future second buffered rail is silently unprobed; only the typed 14-name test would notice, and only for rails someone already named. The optional `reason` field is read by one test and by no code, so it is documentation, not a mechanism. See finding I-2 for a cheap guard.

Process finding

- P-1 (Important, process): implementation preceded the tests; RED was reconstructed by disabling the withTestPoints hook in board.ts. The reconstructed RED proves the tests detect "no pads at all". It does not prove the regulator-table, ownership, or unit-pin logic can fail, though two tests do cover those independently (REGULATOR_PINS-minus-codec-regulator loses 3V3_CODEC; non-opamp stage refused). The VMID fix round has no RED recorded at all: the stage list, the tests, and the 13/14 assertions changed together. Cost is low here because the 14-name oracle is independent of the code, but the repository's TDD rule was breached twice and recorded honestly once.

Findings

Important

- I-1 Bench-only presence filter weakens an existing guard. tests/circuits/h7-seed-bench-equivalence.test.ts (exemptIn, ~line 646-650), h7-seed-bench-test-points.test.ts (~line 969) and h7-seed-bench-wiring.test.ts (~line 1020) filter the WHOLE benchOnly list, junctions included, by presence in the fitted rig. refuseExemptions (equivalence.ts:221-223) throws when a bench-only id is not in the rig; the filter makes that refusal unreachable for junctions, so a junction deleted from the board no longer fails these tests. Only the test pad ids need the filter (codec-block pads are unfitted in seed-default). Fix: filter only testPointIds by presence; pass the junction ids unfiltered. Better still, filter test pads by the manifest's notFitted list instead of by presence, so a pad that vanishes for the wrong reason still throws.
- I-2 No independent check that every audio op-amp output is probed. The stage test (test-points.test.ts ~896-907) iterates TEST_POINT_STAGES itself, so it is true by construction; the only oracle is `length === 13`. Add a test that every op-amp unit `out` net in the audio and VMID blocks (audio_in, audio_out, adc_drv, diff, power_u_vmid) carries a pad, and that every other op-amp unit output on the board is either in TEST_POINT_STAGES or on an explicit not-probed list with a reason. This also closes the gap the VMID ruling leaves (a future buffered rail would fail loudly instead of being missed).

Minor

- M-1 pin21.ts:222-223 and pin38.ts:271-272: isTestPad matches by footprint on any `connector`, without requiring one pin or checking the net. It is a blanket skip, not a per-net allowance. The weakening is small (a bare pad draws no current; the pin-38 rule is about loads), and the pin-21 test now pins exactly one "test pad" row, which is good. But no negative control exists: add tests that a resistor on VREF_A still counts and a non-pad connector on 3V3_D is still a pin-38 finding with a pad present. Tighten isTestPad to also require `units.length === 1` with a single pin "1".
- M-2 test-points.ts:525 `order.get(x.p.block) ?? 0` is a silent fallback (project rule: throw). Unreachable today, since blocks come from network.blocks, but it should throw.
- M-3 test-points.ts:440 `netOf(c.pins[pin]) ?? []` silently skips an op-amp with no v+/v- net, so a miswired op-amp drops a rail without a message. Throw, as regulatorPins does.
- M-4 `as const` appears in test-points.ts:426 and in tests (test-points.test.ts ~966, `[["pot", POT], ...] as const`). The constraint says no `as`. Const assertions are benign but are still `as`; replace with typed literals.
- M-5 The "every regulator on the board is in REGULATOR_PINS" test finds regulators by id regex (`_u_(3v3|va|cvdd|ldo)$`) and asserts `length === 4`. A fifth regulator under another id escapes it, which is the exact failure mode (a silently missing rail) the table is guarded against. Select regulators by kind or by an `ic` with a regulator role instead of by name.
- M-6 Stage-output and pad-not-dangling tests run only on board-codec; seed-default stages (audio_in, audio_out) are not checked for one pad each. Run the stage test over both configurations.
- M-7 manifest.ts imports board.ts and builds the whole board at module load to compute CODEC_PATH_IDS. It works (no cycle visible; tests pass) but couples manifest load to board assembly. Acceptable; note for later.
- M-8 TEST_POINT_RAILS from the brief's Produces list is not exported.

Judgement on the three out-of-file changes

- pin21.ts counts a test pad as a zero-current load: does not weaken the check. The row appears in the budget with role "test pad"; the test pins it to one row. Residual: M-1.
- pin38.ts skips test pads: does not weaken the sweep for real loads; every other component on 3V3_D is still a finding. It does mean pin 38 can carry a pad. Residual: M-1.
- manifest.ts adds codec-block pads to CODEC_PATH_IDS: sound, and the population test at h7-seed-bench.test.ts:121-128 builds its expectation from the blocks' componentIds independently, so it checks the pads are in the same unfitted set as their blocks. Does not weaken the population rules.

Cannot verify from diff

1. The four datasheet pin tables (RECOM R-78E-0.5 p. I-3; TI SNVS769J p. 3; SBVS121E p. 4; SBVS386E p. 3). I did not re-fetch them. The model's pin numbering matches the entries (regulatorPins would throw otherwise), and the entries agree with my recollection of those packages, but the citations are the implementer's.
2. The report's full-suite, make check, and prototype-directory-untouched results; the diff shows no prototype or box file edits.
3. The KiCad footprint existence is tested against /Applications/KiCad on disk; I did not run it.
