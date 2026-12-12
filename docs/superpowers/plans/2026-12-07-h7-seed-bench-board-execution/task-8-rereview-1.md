Task 8 fix round 1, scoped re-review (dd7b8ec4..fcb5bb67)

Finding verdicts

I1 (G312 washer keep-out) - ADDRESSED. circuits/h7-seed-bench/layout/board-geometry.ts:57-58 (WASHER_KEEPOUT_DIAMETER = 7.0), :60-73 (32-gon circumscribing the circle), :117-123 (one keep-out per hole, F.Cu/B.Cu/F.Courtyard/B.Courtyard, forbids copper/vias/footprints, aroundHoleOn "top"); module comment cites G312 (:33-35). tools/pcb/place-keepouts.ts:49-76 turns that into a copper half on both faces and a bottom-footprint half per hole (8 areas, matching the report). Tested at three sizes in tests/circuits/h7-seed-bench-geometry.test.ts:~143-166 (names, layers, forbids, radius >= 3.5, centroid, inside outline) and on the committed board's zones (:~727-735, names only). decisions.md CR-BENCH-MOUNTING cites G312 and is amended. Ran the geometry test: 13 pass 0 fail; isolation test 6 pass.
  Weakness (Minor): the committed-board test checks zone names only, not their layers or keepout flags.

I2 (lower bound counted either-face parts as top) - ADDRESSED. outline-size.ts:231-257 lowerBoundAreas splits parts (codec-path ref with no through-hole pad is either-face; top-only parts on the bottom are refused, spec ruling 6); :265-268 bound = ceil5(max(topOnly/108, total/216)); OUTLINE_SIZE.width = 80 (:283) with the method and figures in source (:289-292); the method is in the module comment and in the new CR-BENCH-OUTLINE-SEARCH implementation note (decisions.md). Test re-measures from the committed board (geometry test :~180-196: 319 parts, 83 either-face, bound equals OUTLINE_SIZE.width, source contains both areas) and covers the max-of-two logic and the bottom-face refusal. CODEC_PATH_IDS (manifest.ts:56-59) is the set unfitted in seed-default, consistent with the either-face definition. The figures 83 and 319 are literals in the test; acceptable, they are measurements the test is meant to fail on.

I3 (R12 provenance) - ADDRESSED. decisions.md CR-BENCH-SEED-POSE now says the Task 8 implementer proposed centring and the controller adopted it as ruling R12 (owner may override), with reasons and cost. seed-pose.ts:9-11 and the test comment (:~8596) cite R12.

Minors m2-m5 - no breakage found. m3 removed only a vacuous assertion; m4 error text now reads SEED.board figures (board-geometry.ts:91); m5 parkOrigin (0, height) (board-geometry.ts:128); m2 test added. The 0.05 mm concern: it is real but narrow. Copper, tracks, vias and bottom footprints are kept out to 3.5. On the top face only a part's courtyard edge, and so any top pad inside it (pads are allowed by the rule area), can sit between 3.45 and 3.5, 0.05 mm inside G312's envelope. This is disclosed in decisions.md and in the report, follows the box version's precedent, and closing it is a footprint swap. I judge it acceptable as a recorded deviation, Minor, not blocking. It does depart from G312's literal "no copper, part or silkscreen", so it should be put to the owner at Task 10 rather than treated as settled.

Binding constraints checked: box paths unchanged (git diff --quiet 62f46517 HEAD on circuits/h7-seed-prototype exits 0); isolation test passes; no .kicad_sch files in the fix diff, so the 14 sheet hashes are untouched; the fix diff has no any/@ts-ignore and only `as const`; files are 123, 147 and 243 lines. TDD RED recorded for the geometry test (missing export). Only one RED is recorded, for the whole round, not separately for I2.

New breakage in the fix diff

None Critical or Important. Minor: the board-file test checks zone names only (above); the 0.05 mm band (above).

Deferred (outside the fix diff)

- Silkscreen under the washer is not kept out (rule areas cannot); G312 names silkscreen. Needs a DRC or silk check at Task 10.
- m1 (hole labels near edge) and the hole-vs-Seed guard for small heights remain open, as the report says.

Verdict

Fix round: all findings addressed, no new Critical/Important breakage.
