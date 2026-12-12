Task 10, R36 review: the closing pass's open-net list from KiCad DRC (cdd5e90e..3b09bce1)

Reviewer: task reviewer, read-only. Nothing edited or committed except this file.

VERDICTS
- Spec: PASS, with one Important gap against "refuse loudly when the list cannot be complete" (I-1). The gap is latent:
  the bench project does not trigger it today.
- Quality: PASS WITH FINDINGS. 1 Important, 6 Minor.

WHAT I RAN (each could have failed)
- `git diff --quiet 62f46517 HEAD -- circuits/h7-seed-prototype drafted/h7-seed-prototype boards/h7-seed-prototype docs/h7-seed-prototype`
  gave exit 0, so the box is untouched.
- `git diff --stat cdd5e90e 3b09bce1 -- drafted .tools build placement-policy.json` is empty. No criteria file, no
  engine file and no invocation record changed.
- `bun test tests/pcb/closing-scope.test.ts tests/pcb/run-closing.test.ts tests/pcb/route-closing.test.ts`: 15 pass,
  0 fail.
- `bun run typecheck`: exit 0.
- TESTS FAIL BEFORE THE FIX. I checked this, not just took it from the report. I extracted cdd5e90e's tools/lib/tests
  into scratch and overlaid the 3b09bce1 tests:
  - run-closing.test.ts: 6 of 7 fail. The no-grid case passes, which is correct, because it was already NOT RUN.
  - closing-scope.test.ts: fails at import, because the module is absent.
- I also put c84bb4f7's closing-scope.ts under the a9262074 test. The {slash} test fails (1 of 6) and the rest pass, so
  the {slash} test went red before its fix.
- Grep of added lines for `as <Type>`, `any`, `@ts-ignore` and `@ts-expect`: the only hits are in prose comments.
- Line counts:
  - tools/pcb/run-layout.ts 414
  - run-closing.ts 116
  - closing-scope.ts 91
  - route-closing.ts 45
  - route-summary.ts 52
  - drc.ts 286
  - tests: 96 and 135
  All are under 500.
- All new imports are relative and end in .ts.

MAPPING DRC ITEMS TO BOARD NETS (tools/pcb/closing-scope.ts)
- netOf (closing-scope.ts:53-64) matches `[` + asDrcPrints(net) + `]` as a substring of each item end's description,
  and accepts exactly one hit. It can go wrong in four ways, and each one fails loudly:
  - zero hits gives a refusal by name;
  - two or more hits give a refusal by name;
  - a wrong single hit needs the true net to be missing from allNets AND another net's bracketed form to appear in
    the description;
  - a truncated or reworded description matches nothing and is refused.
  I found no path where a description is silently assigned to the wrong net.
- Escapes beyond {slash}:
  - asDrcPrints (closing-scope.ts:50) translates only {slash}.
  - Any other KiCad escape stays in the board name. DRC prints the name unescaped, so the escaped form matches nothing
    and the item is refused by name with the place to fix it (closing-scope.ts:57-61). That is correct.
  - One consequence the entry does not state: a root-sheet local net "/X{slash}Y" and a hierarchical "/X/Y" both
    print as "/X/Y". That gives two hits and a refusal ("more than one board net"). It is loud, so not a defect, but
    see m-6.
- Nets with no name:
  - boardNets drops "" (route-closing.ts:23), so a "[<no net>]" end hits nothing and is refused.
  - KiCad does not report net-0 pads as unconnected anyway.
- Items joining two nets: refused (closing-scope.ts:73-75). The message says why.
- Items with an end that has no description: drc-report.ts itemRefs (drc-report.ts:72-73) silently DROPS a ref without
  a string description. One good end still names the net. If every end is dropped, the `?? []` at closing-scope.ts:70
  gives an empty list, which is refused "names no item". So the `?? []` leads to a refusal, not to a fallback.
- Zone-only items: "Zone [/GND] on B.Cu, priority 0" pairs are handled and tested (closing-scope.test.ts:218-219). The
  real g341-seed1 probe had /GND island items and read 21 nets, the same 21 as drc-routed, so the zone form was met on
  a real report. That probe is in the report, not in a test (see m-4).

REFUSALS: WHAT IS MISSING, WHERE TO FIX IT, WHY IT IS NOT DEFAULTED
Every refusal carries WHY (closing-scope.ts:40-42), and the DrcRefusal ones also carry their guard tag. These two say
less than the rule asks:
- "names no item" (closing-scope.ts:71) gives no place to fix it. See m-2.
- The pinned-version refusal reused from drc.ts:621-629 gives the wrong why for this caller. See m-1.

DEAD PATH
- openNetsOf, CLOSING_WHY, and the routeOutput/routeLog inputs are gone. A repo grep finds no remaining caller. The
  `openNetsOf` in tools/stripboard/complete.ts is an unrelated local function.
- route-summary.ts's exports (summaryMinOf, isStringList, padPairNets, refuseCapped) are all still used by
  route-order.ts firstPassVerdict (route-order.ts:43, 196-224), so none of them is dead.
- One stale phrase is left. See m-3.

FINDINGS

IMPORTANT

I-1. A project that sets unconnected_items to "ignore" makes the scope silently empty. The closing pass is then
recorded NOT RUN ("KiCad DRC finds no unconnected item"), not REFUSED.
- How: parseReport (drc-report.ts:189-211) refuses an ignored check only for REQUIRED_ACTIVE_CHECKS
  (items_not_allowed, courtyards_overlap, missing_courtyard; drc-report.ts:45). drcOpenNets (closing-scope.ts:88-90) does not look at parsed.ignoredChecks. When KiCad ignores the
  check, it writes an empty unconnected_items and lists the key under ignored_checks.
- Why it matters: this is exactly a list that "cannot be complete" being read as complete, which R36 says must be
  refused by name.
- Latent today. I measured that drafted/h7-seed-bench/h7-seed-bench/h7-seed-bench.kicad_pro rule_severities has 3
  keys and no unconnected_items, so KiCad's default (error) applies. Any change there is a criteria edit under
  APPROVAL.md.
- drc-routed shares the same blind spot. drc-policy.ts counts unconnectedItems.length, so an ignored check would also
  grade it pass. That is pre-existing, but the new code inherits it rather than closing it.
- Settle by: in drcOpenNets, refuse (DrcRefusal "ignored-checks") when parsed.ignoredChecks includes
  "unconnected_items", with a test beside the existing refusals (closing-scope.test.ts:265-273). Whether to extend the
  same refusal to drc-routed is the controller's call. It is outside this task's diff.

MINOR

m-1. The reused requirePinnedVersion gives the wrong reason when the closing scope calls it.
- drc.ts:621-629 says the version is pinned because "this module's leg 2 wording and report keys were measured on" it,
  and that a release "may have reworded the parity-fetch diagnostic".
- For the closing scope, the version matters because the item-description format ("Pad n [net] of REF", the {slash}
  unescape) was measured on 10.0.5.
- The refusal fires correctly but tells the reader the wrong reason. Either take a caller-supplied why, or add the
  closing scope's reason in closing-scope.ts around the call.

m-2. The "names no item" refusal (closing-scope.ts:71) does not say where to fix it.
- Nothing in this repository can fix it; it means KiCad wrote an item with no refs.
- It could say so, and say that the report at <path> should be inspected and itemRefs (drc-report.ts:72) checked,
  since itemRefs drops refs that have no description.

m-3. route-summary.ts:11-13 still says "here as in both callers". There is one caller now (firstPassVerdict). The rest
of the module header was updated in this diff, so this phrase was missed.

m-4. No test runs real kicad-cli against the description format. The two facts the mapping depends on are only in the
report and decisions.md, as a probe:
- DRC prints "[Net-(U15-NR/SS)]" for the board's "{slash}" name;
- zone items read "Zone [net] on ...".
- tests/pcb already has real-KiCad tests (for example pour-refill-configurations.test.ts and run-layout.test.ts).
- A small fixture board with one {slash} net and one cut pour, run through drcOpenNets with the default invoker, would
  turn the probe into a check that re-runs. A format drift would then show as a red test instead of a refused
  candidate mid-search.
- Mitigation as it stands: a drift refuses loudly, and the pinned-version guard applies.

m-5. The first-pass verdict keeps the same 20-name cap.
- decisions.md:1615-1616 says the first-pass verdict "still reads JSON_SUMMARY_MIN (at most 30 fine-pitch nets)". 30
  is more than 20.
- So firstPassVerdict (route-order.ts:224 refuseCapped) can still refuse whenever more than 20 of the fine-pitch nets
  are open, which is the same defect class R36 fixed for the closing pass.
- Not in R36's scope, but the parenthetical reads as if the cap cannot bite there. The entry should say plainly that it
  can.

m-6. Ambiguous {slash} names are not tested.
- The test comment at closing-scope.test.ts:239 claims "/A" and "/C[1]" are kept distinct, but no assertion targets
  that case. The case that exists ("Pad 1 [/A] of R1 [/GND]") is a constructed two-net description.
- A case with board nets "/X{slash}Y" and "/X/Y" would pin the refusal behaviour of the one collision asDrcPrints
  introduces.
- Test-coverage only. The behaviour is already loud.

m-7. The scope DRC's own invocation is not recorded as a chain step.
- run-layout.ts:955 runs kicad-cli inside the openNets lambda. Its argv and exit appear in run.json only indirectly:
  through the report path in the closing step's note, or through the refusal text.
- Every other external call in the chain is a recorded step. Recording the scope DRC too (argv, exit, report path)
  would make a slow or failing scope DRC visible in the manifest.

TESTS ASSERT WHAT THEY CLAIM
- closing-scope.test.ts covers:
  - 25 nets, uncapped and sorted;
  - zone, track and via ends;
  - brackets and braces inside a name;
  - {slash};
  - each mapping refusal;
  - the exact kicad-cli argv and report path;
  - non-zero exit, a missing report, a foreign version, and a missing board.
  Each name matches its assertion.
- run-closing.test.ts covers:
  - no grid: the source is not asked;
  - 27 nets: the pass runs on all of them, the four other nets are "!"-excluded, and the note names the 27 nets and the
    report;
  - a refusing source: the step is REFUSED and the verdict is fail;
  - a net not on the board: REFUSED;
  - nothing open: NOT RUN;
  - the exact argv;
  - route.py failing: the run stops there.
  The fixture board carries every MANY net, so the "!" list is exact.

DECISIONS.MD ENTRY (decisions.md:1593-1730)
- It states the failures plainly: "NEITHER RUN REACHES ZERO. Both fail."
- It says that in (a) route.py's gate reverted the closing pass and in (b) the pass gained nothing, and it gives the
  per-net residue, the checks and the time and memory costs.
- It records the R36 label collision with volume-check.ts.
- It states the cost if wrong, including the only-{slash} refusal.
- One phrase leans toward self-assessment: "The fix does what it is for". The following clause, that the result did not
  change, carries the weight, so this is not a finding.
- m-5 above is the one place it understates a residual risk.

CONSTRAINTS
- The engine is unpatched.
- No criteria file under drafted/h7-seed-bench/h7-seed-bench/ changed.
- The box is untouched.
- The uncommitted drafted/h7-seed-prototype/h7-seed-prototype/h7-seed-prototype.kicad_pro modification was present at
  session start. It is outside HEAD, so the box `git diff 62f46517 HEAD` check is unaffected. I left it alone.
