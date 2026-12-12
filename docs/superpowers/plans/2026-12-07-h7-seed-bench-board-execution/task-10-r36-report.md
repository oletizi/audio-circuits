Task 10, R36 report: the closing pass's open-net list, and two measurements

STATUS: DONE. The defect is fixed and both measurements ran. NEITHER RUN REACHES 0 UNCONNECTED, and both fail.

COMMITS (pushed to feature/digital-pedal-platform):
- c84bb4f7: the closing pass reads its open nets from KiCad DRC.
- a9262074: the closing scope matches a {slash} net the way KiCad DRC prints it.
- 3b09bce1: decisions.md CR-BENCH-ROUTE-CLOSING-SCOPE, which holds the fix and both measurements.

TESTS:
- bun test tests/pcb tests/krt tests/circuits/h7-seed-bench* --timeout 60000: 1081 pass, 3 fail. The 3 failures are
  exactly the known box ones: anchors-check "anchors survive the run", run-layout R30 "seed input locks J1 and J2" and
  input-set "declares every role".
- bun run typecheck: clean.

THE FIX
- New file tools/pcb/closing-scope.ts. The closing scope is now the nets in KiCad DRC's unconnected_items, read from
  `kicad-cli pcb drc --refill-zones` on the whole-board pass's board, staged beside the canonical project
  (stageBoard). The report goes to runs/<seed>/closing-scope/closing-scope-drc.json.
- That list has no cap. It is the same key drc-routed grades.
- Refusals are by name and are never narrowed to a partial list. The step is recorded REFUSED, the run carries on, and
  the verdict is fail. They cover:
  - a DRC exit other than 0, or no report written;
  - an incomplete report, or one from a KiCad other than the pinned version;
  - an item that names no item;
  - an item end that matches no board net, or more than one;
  - an item that joins two nets.
- run-closing.ts takes the open-net source as an injected dependency, `openNets`. run-layout.ts wires in drcOpenNets.
- The summary-based route-closing.ts openNetsOf is deleted, along with its tests.
- drc.ts now exports requirePinnedVersion.
- Found while probing: board and route.py net names use the {slash} escape ("Net-(U15-NR{slash}SS)"), but DRC prints
  "/". The first version would have refused on g341-seed1, so it was fixed in a9262074.
  - Only {slash} is translated, because it is the only escape measured.
  - Any other escape is refused by name.
- Not used: route.py's uncapped --json-out, because it is not in placement-policy.json route.allowed. No engine patch
  was made, so the engine identity and invocations.json are unchanged.
- Test first: run-closing.test.ts drives a 27-net scope through closingStep, and closing-scope.test.ts covers 25 nets,
  {slash} and every refusal. Both failed before the fix.
- Probed with real KiCad on g341-seed1's whole-board board: 21 nets in 5 s, the same 21 that drc-routed reports.

MEASUREMENTS
- Setup: 405 x 108, seed 1, routing only, from g341-seed1/runs/1/placement (sha256 e13b48ad...). One router process
  ran at a time.
- Baseline g341-seed1: 36 unconnected, and the closing pass was REFUSED.

(a) r36-closing (scratchpad/routing-fix/r36-closing): FAILS with 36 unconnected and 0 DRC errors.
- The closing pass RAN on all 21 open nets, with 180 nets excluded by "!".
- route.py's IMPROVEMENT GATE REJECTED and REVERTED it: it connected /SEED_AUDIO_OUT_R and /VMID_PROTO, but
  disconnected pads went from 49 to 52. The final board is therefore the whole-board board.
- Unconnected items by net: /3V3_CODEC 5, /GND 4, U14A-OUT_A 3, U14B--IN_B 3, /CODEC_OUT_R 2, /V_COIL 2, U16A--IN_A 2,
  U16B--IN_B 2, and 13 nets with 1 each.
- kept-parts: 127 findings (/GND 48, /3V3_CODEC 18).
- /GND islands: 4, the same as the baseline. They are {U8.8, C38.2, U10.2, C46.2}, R53.2, R55.2 and R73.2.
- Checks:
  - FAIL: drc-routed, engine-connected, kept-parts, model-parity-drc.
  - REFUSED: schematic-parity (R44).
  - PASS: the other 15.
  - Verdict: fail.
- Time: 2964 s in total. Fine-pitch took 273 s, the whole-board pass 857 s, the scope DRC about 5 s, and the closing
  pass 1774 s.
- Peak memory: 5.19 GiB for the closing pass, and 4.34 GiB for the whole-board pass.

(b) r36-wholegrid (scratchpad/routing-fix/r36-wholegrid): FAILS with 33 unconnected and 0 DRC errors. It ran on a
scratch copy of run-layout.ts with gridArgs added to the whole-board pass and no other change.
- The whole-board pass at 0.05 left 33 unconnected items over 18 nets.
- The closing pass RAN on those 18 nets. Its gate accepted, but it changed nothing (45 to 45 disconnected pads).
- Unconnected items by net: /3V3_CODEC 4, /GND 3, U14A--IN_A 3, U14B-+IN_B 3, then 2 each on /CODEC_OUT_R, U14A-OUT_A,
  U14B--IN_B, U14B-OUT_B, U16A--IN_A and U16B--IN_B, and 1 each on 8 nets.
- Newly open compared with (a): Net-(C48-Pad2), Net-(C62-Pad2), Net-(C67-Pad2) and Net-(U7B-+).
- kept-parts: 118 findings.
- /GND islands: 3. They are {U8.8, C38.2, U10.2, C46.2}, C70.2, and U7.4.
- Checks: the same set as (a). Verdict: fail.
- Time: 3249 s in total. The whole-board pass took 2172 s and the closing pass 745 s.
- Peak memory: 6.44 GiB for the whole-board pass, and 5.34 GiB for the closing pass.

PROPOSAL (not made): (b) is not recommended. 33 against 36 is not a clearance, and it more than doubles the whole-board
time.
- If the controller takes (b) anyway, placement-policy.json route.allowed --grid-step needs its reason widened to name
  the whole-board pass, under G338. That adds no option and loosens no criterion.
- APPROVAL.md would then have to be re-bound in the same commit.
- The runner would need one argument added to the whole-board routeArgvFor call.
- None of this was edited.

CONCERNS
1. On this placement the fixed closing pass delivers nothing. In (a), route.py's improvement gate reverts it, because
   pad count is the gate's measure. In (b) it gains nothing. The fix removes a refusal, but it does not clear the board.
   The residue is the U8 pad 8 island and the U14/U16 op-amp nets in the packed codec block.
2. Each candidate now pays a closing pass of about 12-30 minutes, at about 5.2-5.3 GiB peak, whenever there are open
   nets. Before this fix, those runs were refused instead. Size-search runtime grows by that much per failing seed.
3. Label collision: "R36" is already the volumes ruling in tools/pcb/volume-check.ts. The new decisions entry says so.
4. Runs graded before c84bb4f7 with 20 or fewer open nets took their closing scope from route.py's summary. Runs from
   now on take it from KiCad DRC. Those two sources can differ by nets that route.py's summary omits, so earlier
   size-search records were made under the older rule. No criteria file and no engine file changed, so no record's
   identity changed.
5. Only the {slash} escape is translated. A net that carries any other KiCad escape will refuse the closing pass by
   name until that escape is measured.

BOX: untouched. `git diff --quiet 62f46517 HEAD` was clean on all four paths before every commit. The box closing step
is NOT RUN because its policy has no grid, so the new DRC never runs on a box board. The pre-existing modification to
h7-seed-prototype.kicad_pro was left alone and not committed.

FIX ROUND 1 (review task-10-r36-review.md)

STATUS: DONE. Commit 099d854b, pushed. No router runs. The box guard was clean before the commit.

- I-1, FIXED. A report whose ignored_checks names unconnected_items now refuses instead of reading its empty list as
  zero.
  - The check is drc-policy.ts unconnectedIgnored. verdictOf carries it as `refused`.
  - checkStatusOf grades drc-routed, drc-unrouted and model-parity-drc "refused".
  - drcOpenNets throws DrcRefusal "ignored-checks", so route-closing is REFUSED rather than NOT RUN.
  - Tests that fail before the fix: tests/pcb/unconnected-ignored.test.ts (new) and closing-scope.test.ts.
  - It is NOT added to REQUIRED_ACTIVE_CHECKS, because fab-standard.ts would then demand the key at error in every
    board project.
- m-1, FIXED: closing-scope.ts checks the version with its own reason, the description format it reads. drc.ts
  requirePinnedVersion is private again.
- m-2, FIXED: the "names no item" refusal now says where to look (the report, and drc-report.ts itemRefs).
- m-3, FIXED: route-summary.ts names its one caller.
- m-5, FIXED: the decisions.md wording is corrected in place, with a [Corrected] note, to say the first-pass verdict
  CAN still hit the 20-name cap. The cap itself is unchanged.
- m-6, FIXED (tests): names containing one another ("/C" and "/C[1]", "/N1" and "/N10") are each matched to the one net
  they name, and "/X{slash}Y" with "/X/Y" is refused as more than one board net.
- m-7, FIXED: a run.json step "closing-scope" is recorded before route-closing.
  - It carries the argv, exit, report path, net count and seconds.
  - On failure it carries the reason. That reason is deliberately not prefixed "REFUSED: ", so size-search.ts
    refusedStepsOf counts the refusal once, on route-closing.
  - The step is absent when no grid is stated.
- m-4: parked by the coordinator.
- decisions.md has a FIX ROUND 1 section recording all of the above.

TESTS:
- bun run typecheck: clean.
- bun test tests/pcb tests/krt tests/circuits/h7-seed-bench* tests/circuits/h7-seed-prototype-board.test.ts
  --timeout 60000: 1098 pass, 5 fail.
  - 3 are the known box failures.
  - The other 2 are in tests/circuits/h7-seed-prototype-board.test.ts, which I added to the run because it imports
    drc-policy verdictOf; it is outside the required set. Its failures are "the board agrees with the whole model" and
    "the committed model partition ... byte-identical".
  - Both failing assertions are on boardAgainstModel and the partition file, not on any DRC verdict. No box file
    changed in this work. So I classify them as box-state failures unrelated to this change, NOT VERIFIED against the
    pre-change commit.
  - The required set alone is the 3 known failures.

Line counts after the change: run-layout.ts 415, run-closing.ts 146, closing-scope.ts 112, drc-policy.ts 170.
