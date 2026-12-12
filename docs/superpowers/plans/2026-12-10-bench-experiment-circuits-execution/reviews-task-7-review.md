Task 7 review (edbda675..042176fe)

Verdict 1, spec compliance: PASS. The signatures, prefixes, flat includes, bindings and four ports match the brief verbatim. All eight brief tests exist. Commit messages carry no AI attribution (checked with git log).

Verdict 2, task quality: Approved with findings. No Critical. 1 Important, 3 Minor.

Imports are relative with extensions, nothing under circuits/ or lib/ imports tests/, and the files are small.

Mutation check per test (what single edit to non-test source turns it red):
- blocks are lfo, drive, core: reorder or drop an include(). Real.
- cv_out and cv_in on one net: bind drive cv_in to another net, or cv_out to another net. The pot's cw leaves the net, so the exact two-pin set fails. Real. Reaching the net through the switch pin means a wrong LFO binding is caught too.
- vco_drive and core vco: bind vco_drive elsewhere. D2 anode and R10.a leave the net. Real. The four-pin set also catches an extra pin.
- ports are exactly gnd, input, output, vcc: add .port("cv", CV) or .port("vco", VCO). Real. This is the proof that CV and VCO are internal.
- unbound core port fails by name: no edit to rig-pt2399-core.ts can turn it red. It calls circuit().include() on pt2399Core() directly and tests lib include(), not the rig. It could only fail if pt2399Core() changed its ports.
- nested LFO refused: same as above. It tests lib include() with the rig's source untouched. It is a decent control test, but it is not a test of the rig.
- one rail and one ground: bind the LFO gnd to another net. The LFO drops out of the GND owner set and the test fails. Real. The "absent" name list is weak (see M1).
- the rig adds no component: add a component in the rig. It is in no block, so blockOwning throws. Real. Dropping or adding a component on inclusion changes the per-block id lists. Real. The final length-equals-sum assertion is nearly redundant with the per-block checks but harmless.

Findings

Important
- I1. tests/circuits/rig-pt2399-core.test.ts:220-222 and rig-pt2399-core.ts:64-67. The test claims "input and output pass through" but only checks the port KEYS. The values of ports.input and ports.output are never asserted, although ports.vcc and ports.gnd are asserted at lines 263-264. Mutation that stays green: .port("input", OUTPUT).port("output", INPUT). Keys are unchanged, and validateNetwork only requires that each port's net has a pin on it (validate.ts:190). Fix: assert that ports.input is the net U1 and J1 expect, read from the core's own input pin, and likewise for output. Do not compare against the rig's constants.

Minor
- M1. tests/circuits/rig-pt2399-core.test.ts:249-254. The "no unprefixed leak" check is 12 hand-picked guessed names. It is not a scan of the rig's net set. A leak under any other spelling passes. A stronger form would assert that every rig net either belongs to the {+5V, GND, CV, VCO, INPUT, OUTPUT} set or starts with one of the three prefixes plus an underscore. The owner-set check below it does the real work, so this is only a weak supplement.
- M2. tests/circuits/rig-pt2399-core.test.ts:224-244. Two tests exercise lib include() behaviour and cannot be broken by the rig. This is acceptable because the brief asked for them. They would be better named as control tests, or placed in the include tests.
- M3. tests/circuits/rig-pt2399-core.test.ts:194-199. Hardcoded id names and pin names (shape_select pin "2", depth_pot cw, and the others) are tied to sibling circuits' internals. This is intended and breaks loudly, so it is fine. The comment calls the net "SW2's common" and the code uses the id "shape_select", which is a slight vocabulary mix.

Cannot verify from diff: none. The second commit (freshTempScratch conversions) integrates cleanly. afterAll(cleanUpTempScratch) is registered in both files. The leftover rmSync import in the hold test is presumably still used elsewhere.
