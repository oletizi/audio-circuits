Task 10: routing near the codec. Implementer's report.

STATUS: DONE_WITH_CONCERNS. Measured improvement, routing NOT fixed. The size search stays blocked at 405 x 108. Seed 2
was not run, because the dispatch makes it conditional on seed 1's routing being fixed.

COMMIT
- d003bd63 "h7 Seed bench: route the codec's ties first, at a 0.05 mm grid (Task 10)". Pushed to
  feature/digital-pedal-platform.
- Files: tools/pcb/route-order.ts, tools/pcb/run-layout.ts, tools/pcb/policy-flags.ts,
  drafted/h7-seed-bench/h7-seed-bench/placement-policy.json (one route.allowed entry under G338),
  drafted/h7-seed-bench/h7-seed-bench/APPROVAL.md (re-bound with an amendment), docs/h7-seed-bench/decisions.md
  (CR-BENCH-ROUTE-DIAGNOSIS, CR-BENCH-ROUTE-GRID, CR-BENCH-ROUTE-TIES, the seed 1 routing proof),
  tests/pcb/route-grid.test.ts (new), tests/pcb/route-ties.test.ts (new), tests/pcb/route-order.test.ts.
- `git diff --quiet 62f46517 HEAD -- circuits/h7-seed-prototype drafted/h7-seed-prototype boards/h7-seed-prototype
  docs/h7-seed-prototype` exits 0. The box's .kicad_pro was not touched: it was already modified in the worktree when I
  started and is not in the commit. No engine patch, no re-pin, no placement change. None of the forbidden files was
  edited.

TESTS
- `bun test tests/pcb tests/krt --timeout 60000`: 531 pass, 3 fail. The three failures are the known box failures:
  anchors-check "anchors survive the run", run-layout R30 "seed input locks J1 and J2", and input-set "declares every
  role".
- `bun run typecheck`: clean.
- New tests: tests/pcb/route-grid.test.ts covers the grid step read from the policy, the refusal when it is not one
  literal, an allowed flag held to its literal value, and the bench policy stating 0.05 while the box states none.
  tests/pcb/route-ties.test.ts covers tie detection (the pour, neighbouring pads and a cross-body pair are not ties) and
  the pass order.

1. DIAGNOSIS OF THE 11 ITEMS OPEN ON RUN-FIX3
(recorded in decisions.md CR-BENCH-ROUTE-DIAGNOSIS)
- Six U8 pin nets were left open by the fine-pitch pass: Net-(U8-MD/SDA/DEMP) (pin 2), Net-(U8-DOUT) (3),
  Net-(U8-LRCK1) (4/11), /VOUTR- (17), /VOUTR+ (18) and /VOUTL+ (20).
  - MEASURED: route-fine-pitch.log lines 67-75, 125-144, 196-205, 248-265 and 369-390.
    - Each line reads "No route found after ~5012 iterations" and "no rippable blockers found".
    - The blockers are the neighbouring U8 pads.
    - The boxed_in verdict is "boxed_in_static" at grid 0.1, clearance 0.25, track 0.3.
  - The 0.025 mm rescue tried all six and left all six open. For /VOUTR+ it reports "No route found after 6408631
    iterations".
  - Re-running that pass alone in scratch reproduced the same six exactly.
  - At --grid-step 0.05 the same pass connected all six.
  - So the cause is grid resolution against the 0.65 mm pitch, not a hands-off exclusion.
  - INFERRED: 0.05 divides 0.65 and 0.1 does not.
- /CODEC_OUT_L and Net-(U16A-+IN_A) are U16 pins 1 and 3, at (280.625, 65.605) and (280.625, 63.065).
  - route.log 2875: "HANDS-OFF: /CODEC_OUT_L is walled in by hands-off net(s) /5V_A, /VINR, Net-(U8-BCK1),
    Net-(U8-MC/SCL/FMT)".
  - Net-(U16A-+IN_A) has no HANDS-OFF line. Its phase-3 blockers are Net-(U14A--IN_A) and Net-(U16B--IN_B).
- /GND at U8.8: route.log 5504-5508 reads "needs rip", then "HANDS-OFF: pad U8.8 left untapped".
  - INFERRED from the 0.05 board: U8's pins 5/10 (Net-(U8-BCK1)) and 6/9 (/XO_OUT) are each one net on one pad row.
    Each loop encloses pin 8. Net-(U8-BCK1) ran west round pins 6-9 at x 279.1-279.25.
- C44.2 and C71.2: "pinched fill island", vias placed at (292.10, 60.80) and (290.00, 64.50), then "STILL FLOATING".
  Not diagnosed further.
- Via room: the router's "via 0.80mm is large for 0.65mm pitch" warning stands. A via change is out of scope, and none
  was tried.

2. THE FIXES
Both are in decisions.md, each with what it changes for the box and the cost if wrong.
- CR-BENCH-ROUTE-GRID (preference b, G338): --grid-step 0.05 on the fine-pitch passes only, read from the policy.
  - Cost measured on the 29-net pass alone: peak memory 2.9 GB at 0.1 and 4.1 GB at 0.05, and 105 s against 186 s.
  - Box: its policy lists none, so it is unchanged.
- CR-BENCH-ROUTE-TIES (preference a, tooling only): ties first, then every fine-pitch net (ties included), then the
  whole board.
  - The ties are found geometrically.
  - On this board they are /VIN_9V, /XO_OUT, Net-(U8-BCK1) and Net-(U8-LRCK1).
  - Box: a box run would route its ties first too. The box is refused before seeding (R30), so no box run has routed
    either way.
- Two variants were measured and not taken:
  - Ties hands-off to the second fine-pitch pass (runner run run-r1): that pass left 3 open, and the run ended at 12
    unconnected.
  - The pour net in the fine-pitch pass (exp-g05-gnd): U8.8 and /XO_OUT stayed open, and the run ended at 11
    disconnected pads.
- Grid alone, by hand (exp-g05): 10 unconnected (KiCad DRC after refill).

3. PROOF RUNS
All runs are under scratchpad/routing-fix/. The runner runs are staged as size-search stages 405 x 108, and use
--from-placement run-fix1/runs/1/placement (sha256 4fa81d64...). Each is compared against run-fix3.

run-fix3, the baseline:
- 11 unconnected: /GND 3, and one each on /CODEC_OUT_L, Net-(U16A-+IN_A), Net-(U8-DOUT), Net-(U8-LRCK1),
  Net-(U8-MD/SDA/DEMP), /VOUTL+, /VOUTR+ and /VOUTR-.
- DRC errors 0. kept-parts 69. Gate lost [].

run-r2 (routing-fix/run-r2/runs/1), the committed code:
- Fine-pitch passes: ties 4/4, then 29/29 connected, so 0 open.
- drc-routed FAIL on 7 unconnected:
  - /GND 4: pour islands holding C44.2, C47.2 and U13.3 alone, and C71.2, U14.4 and U16.4 together. The plane finalize
    could not strap them ("exact-fill strap unroutable" near (264.00, 51.36), (285.05, 61.24) and (295.74, 54.22), and
    "HANDS-OFF: /GND is blocked here by ... /VOUTR+, /VOUTR-, Net-(U8-LRCK1), Net-(U8-V_{COM})").
  - Net-(C79-Pad1) 2: J34.SW and C79.1, far from the codec. The plane finalize ripped it while re-routing
    Net-(C62-Pad2), logged "original copper restored", and KiCad finds it open. Not diagnosed further.
  - Net-(C67-Pad2) 1: R80.1 to C67.2. "HANDS-OFF: ... blocked by /3V3_CODEC, /5V_A, Net-(U8-MC/SCL/FMT)".
- DRC errors 0. kept-parts 50 findings. The whole-board pass's IMPROVEMENT GATE lost ["/GND"].
- Every signal net run-fix3 left open is now connected. U8.8 is on the main ground.
- Checks: fail drc-routed, engine-connected, kept-parts and model-parity-drc. schematic-parity refused (199 excused,
  R44). Pass: grade, drc-unrouted, engine-drc, isolated-copper, pour, model, fab-floor-not-relaxed,
  engine-project-fab-standard, routed-survey, anchors-unmoved, heights, volumes, faces, orientations and policy.
- min_clearance_used is 0.25 in every pass.
- Verdict fail.

run-r1 (routing-fix/run-r1/runs/1), the rejected variant:
- 12 unconnected: /3V3_CODEC 1, /5V_A_CODEC 2, /CODEC_OUT_L 1, /CODEC_OUT_R 1, /GND 1, /VA_PROTO 1, Net-(C79-Pad1) 3,
  Net-(U15-FB) 1 and Net-(U16B-+IN_B) 1.
- DRC errors 0. kept-parts 94. Gate lost ["/GND"]. Same check statuses as run-r2. Verdict fail.

Seed 2 full layout: NOT RUN (see status).

4. CONCERNS
- The remaining blocker is not at U8's pins. It is the B.Cu ground pour round the codec cluster (U8, U13, U14, U16):
  - The pour is cut into islands by copper that the whole-board pass and its plane finalize may not rip. That is R33d
    hands-off working as ruled.
  - The candidates are the controller's and the owner's to weigh, not mine:
    - let the finalize's straps rip hands-off copper, which reverses R33d;
    - a tap order for the codec's ground pads;
    - placement, which is not mine.
- Net-(C79-Pad1): the log says "original copper restored" where KiCad says open. It may be an engine restore defect. I
  did not check it against the engine's contract or upstream.
- CR-BENCH-ROUTE-TIES is a pass-order design choice beside R33c. The second fine-pitch pass may rip and re-route a
  tie, because the tie is in its scope and is accounted for by its own summary. The whole-board pass still holds every
  connected fine-pitch net hands-off. The controller may want to rule on it.
- The policy's sha256 changed. Untracked size-search records that bind the old hash (read only, not touched) no longer
  match the approval.
- The improvement 11 -> 7 is one seed on one placement. The variants ranged from 7 to 12, so the order effect is
  sensitive. The committed variant was run once, through the runner (run-r2, 7). A close variant run by hand (exp-tie,
  with the ties outside the second fine-pitch pass's scope) left the same 7 items open.

========================================================================================================================
Round 2 (rulings R34a-e)
========================================================================================================================

STATUS: STOPPED under R34d, with an engine defect fixed (R34c).
- Seed 1 routing still fails, with 5 unconnected items (run-r2 had 7).
- No remedy I measured for the /GND islands reaches zero while keeping R33d and the criteria.
- Seed 2 NOT RUN.

COMMITS (all pushed to feature/digital-pedal-platform)
- 6a7c188f: R34b recorded in CR-BENCH-ROUTE-TIES. R34e: the APPROVAL.md amendment now reads "their words". APPROVAL.md
  binds no hash of its own.
- ee4d0dd4: krt route-measured-reconcile.patch (R34c).
  - The tenth krt.pin line, applied by tools/krt/acquire.ts and carried in the stamp identity.
  - build/krt/invocations.json re-recorded (`make krt-preflight`, all 5 operations held).
  - New test tests/krt/route-measured-reconcile-patch.test.ts with probe tests/krt/measured-open-probe.py.
  - route-hands-off-patch.test.ts: its pin check now slices 7..9.
- 0aa32b1c: decisions.md ROUTING ROUND 2 (the run-r3 proof, the R34d measurements, the stop).
- Box diff against 62f46517 is clean. No criteria file, placement or box file was touched.

TESTS
- tests/pcb (--timeout 60000): 482 pass, 3 fail. The 3 are the known box failures.
- tests/krt (--timeout 60000): 51 pass, 0 fail. At the default 5 s timeout, three placer exclusive-zone tests time out
  at about 5003 ms. All pass at 60 s.
- typecheck: clean.

R34c, NET-(C79-PAD1): A DEFECT AGAINST THE ENGINE'S OWN CONTRACT
- What happened in run-r2:
  - The plane finalize's join sub-run ripped Net-(C79-Pad1) as "PRE-EXISTING" copper while re-routing Net-(C62-Pad2).
  - The re-route landed "rerouted PARTIAL".
  - repair_planes then printed "DISCONNECTED ... (issue #293) - re-route them before shipping: Net-(C79-Pad1),
    Net-(C52-Pad2)".
  - The final reconciliation retried Net-(C67-Pad2), /GND and Net-(C52-Pad2), but not C79.
  - JSON_SUMMARY_MIN omitted C79, while check_connected.py on the route step's own output found it in 3 components.
- The "original copper restored" line comes from a later sub-run. It reads is_existing_route from the shared rip
  registry and makes no connectivity claim.
- The contract this breaks, in the engine's own words:
  - repair_planes #293: "surface it loudly so the pipeline reconnects it";
  - route.py: "No silent casualties";
  - #655: "catch it by MEASUREMENT". But #655 enrols only nets with zero copper.
- Upstream, checked with git show only: v0.24.18 and the default branch (61dd9fb76, 2026-12-10) are the same.
- The fix: route.measured_open_nets, plus enrolment in the final reconciliation.
  - It covers in-scope nets with two or more pads, some copper and no pour of their own, that are open by
    check_net_connectivity.
  - It is scoped to the expanded --nets, so a "!"-negated net is never enrolled. R33d holds.
- The test: an open net with copper is named. A joined net, a copperless one, a pour-owning one, a one-pad one and an
  out-of-scope one are not. With the patch reversed in .tools/krt, the probe fails with "ImportError: cannot import name
  'measured_open_nets'".
- Box effect: a box route whose finalize breaks a signal net now retries it instead of shipping it silently. No box
  criterion is loosened.

PROOF run-r3 (routing only, the same placed board and method, 10 patches; compared with run-r2)
- drc-routed FAIL on 5 unconnected items (7), 0 error violations:
  - /GND 4: the same islands. C44.2, C47.2 and U13.3 each alone; C71.2, U14.4 and U16.4 together.
  - Net-(C67-Pad2) 1.
- Net-(C79-Pad1) is connected. route.log 5334: "Measured-open backstop ... enrolling: Net-(C79-Pad1)".
- Fine-pitch passes: 4/4, then 29/29 connected.
- Whole-board gate lost ["/GND"]. kept-parts 50 findings.
- Checks that fail: drc-routed, engine-connected, kept-parts, model-parity-drc. schematic-parity is refused (R44). All
  the rest pass.
- Verdict fail.

R34d, THE /GND ISLANDS (measured; scratch runs started from run-r3's fine-pitch output, KiCad DRC after refill)
- What cuts each island: B.Cu copper within about 2.5 mm of it.
  - C44.2 (U10's 3.3 V decap): ringed by /3V3_CODEC (11 pieces) and /CODEC_OUT_R.
  - C47.2: /3V3_CODEC and the U14/U16 input nets.
  - U13.3: /3V3_CODEC, /CODEC_DIN, /DIN_CODEC, /VINR and Net-(U16B-+IN_B).
  - C71/U14/U16: /5V_A_CODEC, /3V3_CODEC, Net-(U8-BCK1), Net-(U8-MC/SCL/FMT) and the U14/U16 nets.
  - So each is cut by a mix of hands-off fine-pitch copper and whole-board-pass copper.
- Candidate (i)/(ii), routing-fix/exp-gndfine: the pour net in the second fine-pitch pass's scope, never excluded from
  the whole-board pass.
  - The fine-pitch pass connected 30 of 30.
  - The final result was the SAME 5 items. Gate lost ["/GND"].
  - Why: the islands do not exist yet when that pass's finalize runs. The pour is whole until the whole-board pass cuts
    it, so there is nothing to strap.
- Candidate (iii), routing-fix/exp-wholegrid: the whole-board pass at the policy's 0.05 grid as well.
  - All islands joined. Gate lost [].
  - But 5 signal nets opened, 6 items: /CODEC_OUT_L, Net-(U14A-OUT_A), /CODEC_DOUT, Net-(U16A-+IN_A),
    Net-(U16B-+IN_B).
  - Cost: 1545 s and 5.8 GB peak for that pass, against about 8 minutes at 0.1.
  - Not taken.
  - INFERRED: the islands are a strap grid-resolution limit, not topological. But at 0.05 the dense U14/U16 area
    leaves signals open, so the residue moves rather than clears.
- Nothing else the policy allows was left untried: --nets is used in both candidates and --grid-step in (iii).
- STOP: the remaining routes are not mine.
  - A per-region grid or order for the whole-board pass: route.py takes no region option, so this would be an engine
    change, not a defect fix.
  - More room round U8, U10, U13, U14 and U16 in the placement: a criteria and placement question.

CONCERNS
- The 0.05 whole-board result (islands gone, signals open) is one run. I did not try combining it with anything else.
- The fine-pitch placer tests need --timeout 60000. The default timeout fails them, at about 5 s, on this shared
  machine.
- Earlier in round 2, a `sed -i` wrote to tests/krt/route-hands-off-patch.test.ts against the no-sed-writes rule. I
  reverted it with `git checkout` and removed the .bak file, then made the change with the Edit tool. The committed
  change was made with Edit alone.

========================================================================================================================
Round 3 (ruling R34f)
========================================================================================================================

STATUS: STOPPED under R34f. The closing pass is implemented, but seed 1 still has 4 unconnected items. Seed 2 NOT RUN.

COMMITS (pushed; box diff against 62f46517 is clean)
- 8366e443: the closing pass.
  - New file tools/pcb/route-closing.ts, plus the route-closing step in run-layout.ts.
  - placement-policy.json: the --grid-step reason text is widened under G338. Nothing else in the file changed.
  - APPROVAL.md re-bound (8515315b...) with an amendment that says "their words".
  - Tests: tests/pcb/route-closing.test.ts (new). run-layout-from-placement now expects the route-closing step, recorded
    as NOT RUN on pt2399-core.
- fba4fb45: decisions.md CR-BENCH-ROUTE-CLOSING (the measurements, the per-item causes, the stop).

TESTS
- `bun test --timeout 60000 tests/pcb tests/krt`: 537 pass, 3 fail. The 3 are the known box failures.
- typecheck: clean.
- At the default 5 s timeout, three placer exclusive-zone tests in tests/krt time out at about 5 s. That is machine load:
  two box placer runs share this machine.

PROOF run-r4 (routing only, run-fix1's placed board, all ten patches; compared with run-r3)
- drc-routed FAIL: 4 unconnected (5), 0 error violations.
  - /GND 3: islands {C44.2, C71.2, U14.4, U16.4}, {C47.2} and {U13.3}. The closing pass merged C44.2's island into the
    C71/U14/U16 island.
  - Net-(C67-Pad2) 1.
- Gate lost lists: route-fine-pitch [], route ["/GND"], route-closing [].
- The closing pass's scope was /GND and Net-(C67-Pad2). 199 nets were "!"-excluded.
- Closing pass cost: 282 s and 5.08 GiB (5,328,720 KiB; first written as "5.33 GB") peak (sampled every 2 s). The whole-board pass at 0.1 takes about 8 minutes.
- kept-parts 50 findings.
- Checks: fail drc-routed, engine-connected, kept-parts and model-parity-drc. schematic-parity refused (R44). Every
  other check passes.
- Verdict fail.

PER-ITEM CAUSE (measured, from route-closing.log)
- /GND, the C44/C71/U14/U16 island:
  - The 1.0 mm strap (284.57, 67.70)-(284.58, 68.70) is "exact-fill strap unroutable".
  - Both ends are boxed in, by /5V_A_CODEC track and the /VA_PROTO pad.
  - HANDS-OFF: /GND is blocked by /VOUTR+, /VOUTR-, Net-(U16A--IN_A), Net-(U8-LRCK1) and Net-(U8-V_{COM}).
  - C71.2 was left untapped.
- /GND, C47.2: the straps at (264.00, 50.11) and (267.62, 53.28) are unroutable.
- /GND, U13.3:
  - Left untapped (HANDS-OFF).
  - The straps at (298.86, 55.66) and (297.46, 54.13) are unroutable; the endpoint cells at C55.2 and C45.2 are
    blocked.
  - One join attempt was boxed by the Net-(U15-FB) pad.
- All three /GND islands: the oracle's only via that would fit, 0.45/0.2, was "skipped (below the fab via floor)". The
  floor is 0.8/0.4, a criterion. I do not propose changing it.
- Net-(C67-Pad2): C67.2 at (264.33, 28.40) to R80.1 at (290.99, 73.00), a 52 mm diagonal across the codec cluster.
  HANDS-OFF: blocked by /3V3_CODEC, /FSW1, /LED2, Net-(C52-Pad2), Net-(U14B-OUT_B) and Net-(U16B--IN_B).

FOR THE OWNER: the remaining items are placement and criteria, with the measurements above as the evidence.
- Three ground pins of the codec cluster's decoupling caps and op-amps are cut off. A strap could join each one only
  through copper that is already connected, or with a via below the approved floor.
- One output-path net runs 52 mm across the cluster.

========================================================================================================================
Review fix round (task-10-routing-review.md; rulings R34h, R33g)
========================================================================================================================

STATUS: DONE, with one item deliberately not applied (m-8, below). No layout run was made, and the size search
(pid 6104) was not touched.

COMMITS (pushed; box diff against 62f46517 is clean)
- 5728aee5, code:
  - I-1: tools/pcb/run-closing.ts.
  - I-2: tests/krt/reconcile-probe.py.
  - m-5: tools/pcb/route-summary.ts.
  - m-2: comments and notes.
  - m-1: krt.pin comment.
  - Tests: tests/pcb/run-closing.test.ts, and the reconcile patch test extended.
- b0577613, record: decisions.md R33g (CR-BENCH-ENGINE-BOX-COMPARISON), R34h, and REVIEW FIX ROUND; corrections to
  CR-BENCH-ENGINE-MEASURED-RECONCILE, -ROUTE-GRID, -ROUTE-TIES and -ROUTE-CLOSING.

TESTS
- `bun test --timeout 60000 tests/pcb tests/krt`: 544 pass, 3 fail. The 3 are the known box failures.
- typecheck: clean.
- At the default 5 s timeout, tests/krt's placer tests time out. That is machine load (the size search and box placer
  runs).

I-1, FIXED
- The runner now checks the grid first. With no grid it does NOT RUN the closing pass and never reads the summary
  (R34h).
- A capped, missing or non-JSON summary is recorded as route-closing REFUSED, with its named reason. Refill and every
  check then run on the whole-board board, and the verdict is "fail".
- Tested through closingStep, which is the step the runner runs; the engine is passed in. The full runner drives only
  the no-grid path (pt2399-core). The capped path would need a layout run, and none is allowed while the search runs.
- Seeds before and after 5728aee5 grade the same, unless a summary is capped or unreadable. Such a seed threw before;
  it is graded "fail" after. Size identity is unchanged: no criteria or engine file changed.

I-2, FIXED: a behaviour test
- The probe runs route.py's __main__ with the plane finalize wrapped to break a routed net (XNET), leaving copper.
  Mode 'xy' also breaks the "!"-excluded YNET.
- Patched: "Measured-open backstop ... enrolling: XNET"; the reconciliation is "/GND, XNET"; XNET ships connected.
  YNET is never enrolled.
- Unpatched (measured on a scratch copy of the engine with the patch reversed, routing-fix/engine-unpatched):
  - no backstop line;
  - the reconciliation is "/GND" alone;
  - JSON_SUMMARY_MIN names only /GND open;
  - XNET ships open.
  That is the C79 silent casualty.
- Why a wrapped finalize: a finalize that really breaks a net needs a congested board. On a throwaway board, only the
  break is reproduced. The gate, the enrolment, the call-site scope, the sub-run and the summary are the engine's own.

MINORS
- m-1: scope corrected to "nets this run routed", in the record and krt.pin. The patch docstring is not edited, because
  that would change the engine identity mid search.
- m-2: comments and notes now name the closing pass.
- m-3: units corrected everywhere: 5,328,720 KiB = 5.08 GiB; the /usr/bin/time byte figures are given as GiB.
- m-4: each strap is one failed link after its nearest-approach attempt.
- m-5: one shared summary reader, with a named refusal for a line that is not JSON.
- m-6: the bench closing argv is tested, and the no-grid NOT RUN case is recorded as R34h.
- m-7: run times added. The ties pass takes 10-11 s. The reconcile measurement takes 0.15 s over 201 nets, plus each
  enrolled net's retry.
- m-8: NOT APPLIED, and this needs your decision.
  - Restating the grid reason changes placement-policy.json's sha256.
  - size-search.ts sizeIdentity binds the candidate's input set. Every later size in the running search would get a new
    identity, and a resume would DISCARD and re-run every size judged under 8515315b.
  - I made the edit and reverted it uncommitted. The run-r4 result stands in CR-BENCH-ROUTE-CLOSING.
  - Schedule the restatement after the search if you still want it.

R33g: recorded as CR-BENCH-ENGINE-BOX-COMPARISON
- R33a is MEASURED-ABSENT. box-new/place-seed.log stops at its 4th line ("Loading"). box-base/place-seed.log has the
  same 4 lines, then "place_seed exit 143". The durations are your figures.
- The R33 placer entries' box paragraphs are analysis only. Parked, and the cost if wrong is stated.

========================================================================================================================
Ground round (size search 3f58eb19: 405x108 fails on all 4 seeds)
========================================================================================================================

RENDER (KiCad-rendered via kicad-cli pcb export svg, then rsvg-convert and magick; layers B.Cu, F.Cu, Edge.Cuts and
B.Fab; seed 1's final refilled board, x 250-310 mm, y 22-80 mm; island pads circled and labelled, A/B/C plus the two
open ends of Net-(C67-Pad2)):
/private/tmp/claude-501/-Users-orion-work-audio-circuits-work-digital-pedal-platform/c729a991-f777-4832-b741-bdd4bc3b0883/scratchpad/routing-fix/seed1-codec-islands.png

COMMITS (pushed; box diff against 62f46517 is clean)
- 994b5bc7: parked minors.
  - m-8: the policy reason restated. APPROVAL.md re-bound (ebf42a2c...) with an amendment that says "their words".
  - n-1: the stale box text struck, and its cross-references repointed.
  - n-2: a refused step is named in the size search's `failing`.
  - n-3: the closing scope builder runs inside the refusal path.
  - n-4: the test comment corrected.
- 076369d6: decisions.md GROUND ROUND.
- No tooling change to the pour layer is committed. The measurement edit is reverted.

TESTS: typecheck clean. The touched suites pass: size-search, size-search-bisect, run-closing, layout-approval,
approval-custom-rules and route-grid, 35 pass. The full suite was last run green (544/3, the 3 known box failures) at
5728aee5.

1. ISLANDS AND OPEN NETS, BY SEED (KiCad drc.json; kept-parts groups; B.Cu copper within 2.5 mm, by pass)
- Seed 1: 4 unconnected.
  - Islands: {C44.2, U14.4, U16.4, C71.2}; U13.3 alone; C47.2 alone.
  - Net-(C67-Pad2): 52 mm diagonal, blocked by hands-off nets.
  - Cutting copper: fine-pitch /3V3_CODEC, /5V_A_CODEC, /3V3_D, /VINR, U8-BCK1; whole-board /CODEC_OUT_R, /CODEC_DIN
    and the U14/U16 nets.
- Seed 2: 4 unconnected.
  - U8.8 alone, ringed only by fine-pitch nets: U8-BCK1, /XO_OUT, /3V3_CODEC, U8-LRCK1, /DIN_CODEC.
  - Also open: /CODEC_OUT_L, /CODEC_OUT_R, U16B--IN_B (hands-off blockers named in route-closing.log).
- Seed 3: 4 unconnected.
  - U8.8 alone, ringed only by fine-pitch nets.
  - Also open: /CODEC_DIN, U14A-OUT_A, U16A-+IN_A.
- Seed 4: 12 unconnected.
  - Six ground pads each alone: U8.16, U11.1, U12.4, C46.2, R73.2, U16.4.
  - Also open: U16A--IN_A 2, U16B-+IN_B 2, U14A--IN_A 1, U14A-OUT_A 1.
- So the ties pass freed U8.8 on seed 1's placement but not on seeds 2 and 3.
- In every seed the ground repair logs the blocked pads "left untapped; hands-off net(s) within 10mm were not ripped".
- Seed 3's error: courtyards_overlap between J21 (340.09, 46.72) and TP15 (344.2, 47.3), 0.8456 mm against the 2.0
  rule. drc-unrouted fails on the same report.
  - It is a placement fault. place-seed.log line 66 says the polish walked J21 out of its zone and it was "re-seated
    in-zone against the polished board".
  - INFERRED: the post-polish re-seat (_try_place) falls back below 2.0 mm when its zone offers nothing at full
    clearance. The log does not print the clearance J21 got.

2. THE POUR LAYER: A TOOLING CHOICE, NOT A CRITERION
- It is set in tools/pcb/run-layout.ts: POUR_LAYER = "B.Cu", "the pour the brief names", carried from the phase-1
  probe.
- It is not in the spec, floorplan-intent.json, placement-rules.json or pcb-board.json, and no owner decision in
  known-gaps sets it. G314 declines pour thresholds only.
- The policy allows --plane-layers.
- MEASURED, ground pour on both layers, seed 1, routing only (run-g1):
  - drc-routed FAIL on 10 unconnected (against 4 with B.Cu only): /GND 4, /CODEC_OUT_L 2, /CODEC_OUT_R 1,
    /SEED_AUDIO_OUT_L 1, /SEED_AUDIO_OUT_R 1, U15-NR/SS 1.
  - engine-drc now FAILS too: a /3V3_CODEC via-to-via drill clearance at (291.00, 58.90)-(291.00, 58.25).
  - Run time: ties 15 s, fine-pitch 231 s, whole-board 1033 s, closing 476 s. About 29 minutes of routing against
    about 15.
  - Seeds 2-4 were not run, because seed 1 did not clear.

3. OPTIONS FOR THE OWNER (facts only; nothing within tooling, the allowed flags or an engine defect has cleared it)
- A. More room round U8, U10, U13, U14, U16.
  - The zone is not the limit. The resolved codec_path zone is 240 x 56 mm (x 164-405, y 26-82). The placer packs the
    83 parts' centres into about 52 x 53 mm on seeds 1, 2 and 4, and 71 x 53 mm on seed 3.
  - Spreading them would need a placement rule: a larger part-to-part spacing for that block (placement-rules.json
    separation; G315's 2 mm is a minimum). Otherwise it is a placer behaviour change.
  - Not measured.
- B. A smaller via near the codec.
  - Touches route-fab-floor.txt (via 0.8/0.4) and docs/standards/pcbway-fab-rules.md: the adopted floor is a drill of
    at least 0.3 mm; PCBWay's standard tier publishes 0.15 mm, surcharged below 0.2.
  - Evidence: the router's own "via 0.80mm is large for 0.65mm pitch ... Try via <= 0.45mm"; and on seed 1 every
    ground strap's 0.45/0.2 via rung is "skipped (below the fab via floor)".
  - Not measured.
- C. A second copper layer for ground (four layers, an inner ground plane).
  - Touches the board stackup (h7-seed-bench.kicad_pcb is two copper layers), the fab standard and floor (four-layer
    rules and price) and the spec.
  - Evidence: every island is the B.Cu pour cut by B.Cu signal copper, and an inner plane carries no signal routing.
    A pour on F.Cu as well does not substitute for it (measured above, worse).
  - Not measured.
- D. The codec block on the top face (floorplan-intent.json codec_path side B -> F).
  - Spec ruling 6 put it on B "by room". On the top it would no longer share the pour's layer.
  - The top face carries every through-hole fitted part.
  - Not measured.
- E. Seed 3's courtyard error is separate: the placer's post-polish re-seat. An engine question, not the owner's.

========================================================================================================================
Options measured (seed 1, scratch only; ruling R35a recorded)
========================================================================================================================

STATUS: neither option clears seed 1, so seeds 2-4 were not run.
- No approved file in the repository was edited.
- Each option ran from its own staged scratch copy under scratchpad/routing-fix/. Only that copy's files were edited,
  and its APPROVAL.md rows were re-hashed there alone, with a note saying so.

COMMITS (pushed; box diff against 62f46517 is clean)
- 77c29312: R35a, plus option B.
- 38c2cf28: option A.
- Both are decisions.md only.

BASELINE: size-search 405x108 runs/1, 4 unconnected (/GND 3, Net-(C67-Pad2) 1).

B. VIA FLOOR 0.45/0.2, WHOLE BOARD (routing only, from seed 1's size-search placement)
- Edits to the scratch copy:
  - route-fab-floor.txt: via 0.45, drill 0.2, annular 0.125.
  - h7-seed-bench.kicad_dru: a via rule. It was needed: measured on a one-via board, the project's board-setup minimums
    flag a 0.45/0.2 via three times, and the custom rule overrides them.
- 0.45/0.2 leaves a 0.125 mm ring, below the 0.15 mm via ring PCBWay publishes for its standard tier.
- Through the runner (opt-b), confounded:
  - The fine-pitch threshold is the floor's via diameter, so at 0.45 no part is fine-pitch, and the ties and fine-pitch
    passes did not run.
  - 11 unconnected: /3V3_CODEC 2, and one each on /DOUT_CODEC, /GND, /VOUTR+, /VOUTR-, /XO_OUT, U15-NR/SS, U8-DOUT,
    U8-LRCK1, U8-MODE. 0 DRC errors. kept-parts 85.
  - Fail: drc-routed, engine-connected, kept-parts, model-parity-drc. schematic-parity refused. All else passes.
  - Time 1392 s.
  - Vias below 0.8/0.4: 110 (108 at 0.45/0.2, 2 at 0.6/0.35). 90 inside the codec block's extent (part centres +2 mm),
    20 elsewhere.
- B2, by hand (opt-b2): the four passes ordered by the approved 0.8 threshold, routed at the 0.45/0.2 floor.
  - KiCad DRC after refill: 4 unconnected (/GND 1, /3V3_CODEC 1, U15-FB 1, U16B--IN_B 1), 0 errors.
  - /GND went from 3 islands to 1, and three signal nets opened.
  - Time: ties 10 s, fine-pitch 126 s, whole board 516 s, closing 325 s.
  - 87 vias at 0.45/0.2: 38 inside the codec extent, 49 elsewhere (44 of them on /SEED_AUDIO_OUT_L and _R). A
    codec-area-only exception would not have covered them.
  - The runner's checks were not run on B2.

A. MORE SPACING
- NO BLOCK-SCOPED SPACING EXISTS. The intent's block keys carry none, and the placer has one --clearance.
- Measured WHOLE-BOARD, labelled so: the scratch policy requires --clearance 3.0 (opt-a3). Full layout, seed 1.
- Placement:
  - Graded with 0 errors over 8 rules, 0 unseated.
  - The codec_path part centres span 66 x 55 mm, against 52 x 53 mm. The packing changed, so 4.0 was not tried.
  - place_seed took 2304 s.
- Routing: 5 unconnected, 0 errors.
  - /GND 2: U8.8 alone and U9.2 alone, both ringed by fine-pitch-pass copper (/XO_OUT, U8-BCK1, U8-LRCK1, /3V3_CODEC,
    /5V_A_CODEC, U15-FB).
  - Also open: /CODEC_OUT_L, U16A-+IN_A, U16A--IN_A.
  - kept-parts 60. Fail: drc-routed, engine-connected, kept-parts, model-parity-drc. schematic-parity refused. Grade
    and policy pass.
  - Routing took 1374 s. The whole layout took about 61 minutes.

R35a: recorded in decisions.md
- Seed 3's J21/TP15 overlap (0.8456 mm against G315's 2.0) is a placer defect: the post-polish re-seat.
- The clearance the re-seat used is inferred, not printed.
- To be fixed later by a patch that refuses or names a sub-clearance re-seat. Not fixed now.

FACTS FOR THE OWNER QUESTION
- Seed 1 open items: 4 as built; 11 for option B through the runner, 4 for B2 by hand; 5 for option A at 3.0 mm.
- Every one still has ground pads cut off round the codec.
- C (four layers) and D (the codec block on the top face) were not measured.
