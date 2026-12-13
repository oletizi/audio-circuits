Task 8 re-review 1 (fix a862ad75)

1. Power-down step: ADDRESSED.
 - output-paths.ts:185-190 powerDownStepV(va) reads VBIAS_OUT_DIVIDER (audio-out.ts:51), the exported constant the block's r_vbo_top/r_vbo_bot are built from (audio-out.ts:142-143). It is not a copy beside them; the 1 % tolerance and TLC2272 vioMax also come from their source tables.
 - Test audio-out.test.ts:110-123 reads r_vbo_top/r_vbo_bot off audioOutBlock(), recomputes the bound at vaProtoMax and vaProtoMin, and checks toBeCloseTo 12 places, > 4.1 V at 12.6 V, < VA/2. It fails if the block's ohms or the formula diverge. Minor: it hardcodes 0.0015 rather than TLC2272.vioMax, so a vioMax edit fails it (fine, acceptable).
 - decisions.md:1054-1062 (CR-SEED-BYPASS) states 5.37 V at 12.6 V, 4.61 V (12 V adapter -5 %), 3.58 V at 9 V; 4.10 V is cited only as the full design's (analog.md:233); bring-up compare-against-bounds is stated. 3.58 vs my 3.53 is the nominal-vs-tolerance difference, explained in the report. No other doc still carries "4.10 V up to".
2. Flyback at -40 C: ADDRESSED, recorded honestly.
 - bypass-drive.ts:32-36 bvdssColdFactor 0.925, labelled a typical curve read off a plot applied to a minimum; flybackPeak :107-114 uses 18.5 V; test bypass.test.ts:163-167 asserts 18.5 and peak < bvdss. decisions.md:1076-1080 states 0.45 V margin, that it rests on VF (1 V row at 10 mA, not guaranteed at ~55 mA), typical-on-minimum, 1.95 V at room temp, and scope check at bring-up. Nothing overstated. Minor: the margin is thin and unquantified for VF at 55 mA; the doc says so, so no action needed beyond the Task 12 scope check. 0.925 is the implementer's own plot reading (my estimate was 0.95), pinned by the test at 18.5 exactly, which only checks the constant.
Tests: bun test h7-seed-prototype-audio-out + bypass test files: 60 pass, 0 fail.
New Critical/Important in fix diff: none.
