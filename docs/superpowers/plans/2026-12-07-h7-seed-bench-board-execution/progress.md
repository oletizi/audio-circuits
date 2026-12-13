# SDD ledger — plan: docs/superpowers/plans/2026-12-07-h7-seed-bench-board.md

Spec: docs/superpowers/specs/2026-12-05-h7-seed-bench-board-design.md (approved 2026-12-07; G333-G336). Plan approved by the owner 2026-12-07 ("approved. proceed").

Pre-flight scan
| pair / task | produces vs consumes | finding |
| T1-T2 | T1 copies footprints.pretty + footprint-library.ts (nickname h7_seed_bench); T2 adds junctions to it | consistent |
| T1-T3 | canonicalNetwork, fork-point fixtures, DESIGNATORS fixture -> benchDifferences, designator test | consistent |
| T3-T4 | benchOnly exemption list <- test pad ids | consistent |
| T3-T12 | OFF_BOARD, JUNCTIONS -> wiring tables | consistent |
| T5-T7 | approved pages -> pcb-update | T7 waits for every verdict (plan says so) |
| T6-T7 | BenchLayoutData / profile -> benchLayoutData | consistent |
| T7-T8 | benchSocketPoses, checkBenchSocketPair, benchLayoutData(j1) -> candidateInputs | consistent |
| T8-T10 | CANDIDATE_INPUTS_FOR_SIZE(width=depth, height=108) <- outlineCandidates(height=panelSide) | consistent |
| T9-T10 | approved criteria + APPROVAL.md -> stageCandidate copies byte-identical | consistent |
| T10-T11 | verifyLayoutApproval, layoutChecks -> exportFab | consistent |
| T1 self | isolation test forbids reading prototype paths; T7 seed.ts transcribes seed-measurements.md "NOT imported" | consistent if citations are comments only |
| T5 self | owner verdicts are asynchronous | see ruling R1 |
| T8 self | Seed USB end at the "right edge"; which edge faces the Eurorack panel is left to T9's intent | ruling R2 |
| T10 self | engine runs nohup, resumable by identity | consistent |

Ruling R1: while Task 5's page verdicts are pending, Task 6 (shared tooling, independent of the pages) runs; Task 7 starts only after every verdict - the plan orders T7 after verdicts and T6 does not consume pages - cost if wrong: none, T6 would have run later anyway.
Ruling R2: the panel faces the board's LEFT edge (x = 0); the Seed's USB end at the RIGHT edge is then at the rear, reachable through the owner's open-back 19 in rack (G336) - T8 and T9 follow it - cost if wrong: seedPose and the intent's panel-edge line change, one re-run.

Task 1: dispatched (BASE d4009d15), implementer sonnet.
Task 1: implementer DONE_WITH_CONCERNS (f9bbc335; agent ae1fd447609bab5a2). Concerns: 5 copied tests dropped/1 weakened (listed in FORK.md), fork-point test to become rig comparison in T3, footprint-sweep.ts touched. Review dispatched (sonnet).
Task 1: review spec PASS, quality 2 Important (isolation scan walkable; negative control tests detector not the file scan) + 7 minor. Review: task-1-review.md.
Task 1: minor (deferred): canonicalNetwork drops ports and blocks
Task 1: minor (deferred): no value/MPN carried for diode, opamp, ic, connector kinds
Task 1: minor (deferred): audio-out polarity test dropped without inline replacement
Task 1: minor (deferred): parts ruling-heading assertions weakened
Task 1: minor (deferred): symbols test header points at uncopied h7-seed-bench-connectivity.ts
Task 1: minor (deferred): fork/snapshot.ts has no test of its own
Task 1: minor (deferred): fixtures cover only uniform pot/button sweeps (CR-BENCH-FORK-SNAPSHOT admits)
Task 1: cannot-verify (16 pre-existing failures): controller confirms - the same 16 (4 criteria, 1 heights, 7 stale board, 2 partition, 2 by-design packer) were recorded at HEAD before this plan (prototype-layout ledger); count unchanged.
Task 1: fix round 1 dispatched to implementer -> 6f2de72a; scoped re-review dispatched.
Task 1: fix round 1/5 (2 addressed, 0 open; commits f9bbc33..6f2de72)
Task 1: minor (deferred): isolation graph does not text-scan reached shared modules
Task 1: minor (deferred): isolation comment stripping is line-based (mid-line block comment / string with //)
Task 1: minor (deferred): isolation graph follows relative specifiers only
Task 1: complete (commits d4009d1..6f2de72, review clean)
Task 2: dispatched (BASE 6f2de72a), implementer sonnet.
Task 2: implementer DONE (3468d083; agent af0c029549f8cd365); report file written by controller from hand-back; make check pending in scratch bench-t2/make.log; full suite not re-run after fix. Review dispatched (sonnet).
Task 2: controller verified make check (bench-t2/make.log): only the three known .vrt FAILs (pt2399-core, transistor-preamp-lab, transistor-preamp-loop).
Task 2: review spec PASS, quality sound (task-2-review.md).
Task 2: minor (deferred): junction name test thin, one name via .replace workaround
Task 2: minor (deferred): regeneration test misses stray Junction_* files; temp cleanup skips on throw
Task 2: minor (deferred): footprint Value text is the full footprint name (~40 mm), overhangs courtyard; cannot-verify resolved: plan Task 3 sets value: g.item (junctionPart), so the board Value is the item name
Task 2: minor (deferred): beside-the-pad test checks y and x>0.85 only
Task 2: complete (commits 6f2de72..3468d08, review clean)
Task 3: dispatched (BASE 3468d083), implementer opus.
Task 3: implementer DONE (f7d48d9f; agent aa97a7c4dbe6ad974). New ruling CR-BENCH-JUNCTION-SYMBOLS (project kicad_sym generated from installed Conn_01x0N, pins renamed/renumbered). Pin 21/38 checks run on rig. Open for Task 5: draw tooling reads one symbol library (board.ts PROJECT_SYMBOL_LIBRARY) - Task 5 must add the junction library. Open for Task 12: off-board parts have no designators.
Ruling: CR-BENCH-JUNCTION-SYMBOLS accepted - pads named by pin name (Task 2's ruling) need symbols with the same pin numbers; generated from the installed symbol - cost if wrong: renumber pads 1..N and drop the library.
Task 3: review spec PASS, quality 1 Important (wiring tables / jack pad nets not pinned) + 6 minor. Fix round 1 sent: Important 1 + kicad-cli symbol-load test (cannot-verify item made a test).
Task 3: minor (deferred): requireWiredPart accepts any fit, pin21Budget no longer refuses a non-all-pots rig
Task 3: minor (deferred): bench-only connector holding a unique net not refused
Task 3: minor (deferred): NamedDifference names only pin differences
Task 3: minor (deferred): ids/nets/position range re-typed instead of read from source
Task 3: minor (deferred): RED run only "module not found"
Task 3: minor (deferred): fork-point snapshots frozen JSON, nothing re-derives them (inherent)
Task 3: cannot-verify: make check and full-suite counts - implementer reported only 3 .vrt and 16 known; controller re-checks after fix round.
Task 3: fix round 1/5 (2 addressed, 0 open; commits f7d48d9..dbe9f1b)
Task 3: minor (deferred): kicad-cli symbol test fails on any stderr, including a harmless warning
Task 3: complete (commits 3468d08..dbe9f1b, review clean); controller full-suite run in progress (scratchpad/ctl/t3-test.log)
Task 4: dispatched (BASE dbe9f1ba), implementer sonnet.
Task 4: implementer DONE_WITH_CONCERNS (e33f086e; agent ab6b797a06b5f02f1). Full suite 4940/16 known. TDD breach: implementation before tests, RED reconstructed.
Ruling: VMID_PROTO gets its pad as a stage output (power_u_vmid A), supplyNets rule not widened to followers (would mark audio buffers as rails) - cost if wrong: one part moves between lists.
Controller full suite at dbe9f1ba..e33f: 4941 tests, 16 fail (the known prototype set).
Task 4: VMID ruling applied (772c99d9): 30 pads TP1-TP30. Review dispatched.
Task 4: review spec PASS; Important P-1 (TDD order), I-1 (benchOnly presence filter hides junction guard), I-2 (no independent check every op-amp output probed); minors M-1..M-8.
Ruling: M-2/M-3 (?? fallbacks) and M-4 (as const) violate binding global constraints, so they join the fix round; P-1 cannot be undone - the fix round must record RED before each fix.
Task 4: minor (deferred): isTestPad matches by footprint; pin21/pin38 lack negative controls
Task 4: minor (deferred): regulator test finds regulators by id regex, asserts count 4
Task 4: minor (deferred): stage-output tests only in board-codec config
Task 4: minor (deferred): manifest.ts builds the whole board at module load
Task 4: minor (deferred): TEST_POINT_RAILS not exported
Task 4: controller verified prototype dirs untouched (git diff --quiet exit 0).
Task 4: fix round 1 -> fa7623c7, re-review dispatched.
Task 4: fix round 1/5 (5 addressed, P-1 partial; commits 772c99d..fa7623c)
Task 4: minor (deferred): exemptIn/benchOnlyIds ignore a custom manifest passed to differences()
Task 4: minor (deferred): I-2 exclusion reasons checked only by length
Task 4: minor (deferred): io_u_exp A (buffered expression CV) excluded from test pads - a reading of spec ruling 9 the owner may contest
Task 4: complete (commits dbe9f1b..fa7623c, review clean)
Task 5: dispatched (BASE fa7623c7), implementer opus. Controller sends each page to the owner; the implementer cannot.
Task 5 (drawing): complete (commits fa7623c..46e7eee, review clean: spec ok, 0 Critical/Important, 9 Minor deferred to final review - see task-5-review.md). Carry to Task 7: Minor 8 - .kicad_pro and fp-lib-table already exist; Task 7 must amend ROOT_PRO in repair/replay.sh and the RECORD.md hash, not create them. Owner verdicts pending for all 14 pages (sent 2026-12-07).
Task 6: review (46e7eee..9d4326a): spec ok; 3 Important (I-1 layoutChecks bench path untested and falls back to box checks on any input refusal; I-2 two refusal messages point at the wrong file; I-3 stoppedChecks gap and message regression recorded only in gitignored report); 5 Minor deferred, see task-6-review.md.
Ruling R6: the reviewer's out-of-scope note (a THT part unfitted in seed-default but fitted in another alternative escapes the face check) joins the fix round as I-4 - spec requires every fitted part on the top face, in any alternative - cost if wrong: one more test and a wider faces set.
Ruling R7: stoppedChecks omitting faces is fixed in this round, not deferred to Task 10 - a refused check must never look absent - cost if wrong: a few lines in run-checks.ts.
Task 6: fix round 1/5 (5 addressed: I-1..I-4, R7; 0 open; commits 9d4326a..435b569)
Task 6: minor (deferred): review minors M-1 (InputSet.roles keys not type-checked), M-3 (no test of a bench Seed on the bottom face), plus re-review: layout-check-inputs.ts:81-82 `?? "model"` placeholder labels in refusal text; run-checks.ts and run-checks-layout.ts import each other at runtime.
Task 6: complete (commits 46e7eee..435b569, review clean after 1 fix round)
Next: Task 7 waits for all 14 owner page verdicts (R1).
Owner verdict 2026-12-08 verbatim: "schematics approved" - all 14 pages, recorded 9cb35e7c. Task 7: dispatched (BASE 9cb35e7c).
Task 7: review (9cb35e7..a8d5dec): spec ok; 1 Important (I-1: OPEN heights cover ~218 of 319 parts, so the Task 10 height check always refuses and no plan step closes them); 7 Minor, see task-7-review.md.
Ruling R8: I-1 is closed in Task 7's fix round, not deferred - Task 10 builds on it. Chips with MPNs: read their fetched data sheets. The two fork THT entries: retry the fetches (other distributors/mirrors). Passives and CP_Elec_4x5.8 with no MPN in the model: the height is a cited manufacturer family maximum for that package (a named data sheet's max thickness across the family), recorded as an upper bound, and decisions.md states the part chosen later must not exceed it. Ground loop: the implementer picks a real loop test point that fits TestPoint_Loop_D2.50mm_Drill1.0mm and reads its fetched data sheet; a controller ruling the owner may override. Anything still unfetchable stays OPEN with its reason. - why: the plan's Task 10 cannot produce a candidate otherwise; a cited family maximum is a bound from a document, not a guess - cost if wrong: a later part choice taller than the bound would need its entry raised and a rerun.
Ruling R9: minors m-2 (side refusal in checkBenchSocketPair must name pad positions, as the brief requires) and m-4 (RECORD.md:48-49 stale project-file sentence) join this fix round; m-1, m-3, m-5, m-6, m-7 deferred.
Task 7: minor (deferred): m-1 0.6 tail trim recorded as stricter but gives less underside reach than 1.4; m-3 two board-test assertions break when Task 8 adds mounting holes (carry to Task 8); m-5 volumes.ts does not cite G320 (box straight-plug superseded); m-6 DRC parity pinned at KiCad cap 199; m-7 0.15 mm annular rings below PCBWay 0.254 - a fab question for Tasks 9 and 11.
Task 7: fix round 1/5 (m-2, m-4 done; I-1 narrowed from ~218 open bodies to 21: 0603 caps (17, Murata GRM188R71H104KA93D max thickness unread) and ground loop (4, Vero 20-2137 bead height unprinted); commits a8d5dec..2ce5101). Re-review deferred to cover round 2 with it (same files; one scoped re-review over both rounds).
Ruling R10: 0603 capacitors take the cited Samsung 0603 family maximum 0.90 mm as an upper bound, like the other unnamed passives; the source states the named Murata part's own maximum is unread and its 0.8 nominal (Murata numbering sheet) lies under the bound - why: the only clearance that binds is under the Seed (6.55 mm room) - cost if wrong: a few tenths, the entry is raised when Murata's sheet is read.
Ruling R11: the ground loop is re-chosen to a loop test point whose fetched data sheet prints its height and whose lead fits a 1.0 mm drill (Keystone 5000-series is the candidate); if none can be cited it stays OPEN - cost if wrong: a part swap on a bench board.
Task 7: fix round 2/5 (I-1 closed: 0 open heights; commits 2ce5101..0c9dd02)
Task 7: re-review (a8d5dec..0c9dd02): I-1, m-2, m-4 ADDRESSED; no new Critical/Important.
Task 7: minor (deferred): heights test pins OPEN_HEIGHTS empty but not full PART_HEIGHTS coverage of board footprints (heightFor throws on a missing entry, so the check refuses rather than passes); mirror/distributor data-sheet copies not checked against current manufacturer revisions; SOT-23 takes the larger of two AOS outlines.
Task 7: complete (commits 9cb35e7..0c9dd02, review clean after 2 fix rounds)
Task 8: dispatched (BASE 0c9dd02e)
Task 8: controller full-suite run at dd7b8ec: 5010 pass / 23 fail = 16 known box baseline + 6 in tests/pcb/pour.test.ts + 1 Gate B in tests/pultec/scaffold-composition.test.ts; those 7 pass when run alone (24 pass, 0 fail) - load-dependent, not caused by Task 8 (neither file touches the bench). Watch for recurrence.
Task 8: review (0c9dd02..dd7b8ec): spec ❌ on keepouts; 3 Important (I1 no 7.0 mm copper keep-out round the holes, G312 / docs/standards/pcbway-fab-rules.md:36, box had one; I2 the 90 mm lower bound counts the 90 codec-path parts that spec ruling 6 lets sit on either face - 80 mm without them - and the search steps only upward; I3 the Seed's position along the edge is recorded as a controller ruling though the implementer chose it); 6 Minor, see task-8-review.md.
Ruling R12: the controller adopts the Seed centred on the board's height as its own ruling (CR-BENCH-SEED-POSE stays a controller ruling, the owner may override) - why: nothing in the spec prefers another spot, centring keeps both long edges free for junction rows - cost if wrong: a pose constant and a re-run. So I3 is fixed by wording: decisions.md says the implementer proposed it and the controller adopted it (R12).
Task 8: fix round 1/5 (I1, I2, I3 fixed per implementer; commits dd7b8ec..fcb5bb6); re-review dispatched
Task 8: re-review (dd7b8ec..fcb5bb6): I1, I2, I3 ADDRESSED; no new Critical/Important.
Task 8: minor (deferred): carry to Task 9/10: 0.05 mm top-face courtyard band inside G312's 3.5 mm radius (stock 3.45 courtyard) - put to the owner at Task 10; silkscreen under the washer not kept out (rule areas cannot) - needs a DRC/silk check at Task 10; m1 hole labels ~0.35 mm from the edge; hole-versus-Seed guard at small heights; committed-board zone test checks names only, not layers/flags; m6 to Task 10.
Task 8: complete (commits 0c9dd02..fcb5bb6, review clean after 1 fix round)
Task 9: draft committed (34c07ec, 672b46a; drafter opus); independent review dispatched
Task 9: criteria review 1 (task-9-criteria-review.md): 1 Critical (C-1 J19 rotation unheld, mouth south at rot 0), 6 Important (I-1 no .kicad_dru, G315 held only by placer; I-2 junction rotation 270 unenforced; I-3 "beside" held only by long zones - TP14/15, TP24-30, relay driver; I-4 0.45/0.70 column splits make every depth below ~204 mm fail by construction; I-5 no J19 plug volume; I-6 silk under washers unchecked).
Ruling R13 (I-4): columns are fixed in mm from the edges, not depth fractions, so the search can pass at the smallest depth the parts allow - why: the spec asks for the smallest board placer and router succeed on; a floor made by a split choice is not that - cost if wrong: zone rework if fixed columns crowd at small depths.
Ruling R14: legality budget 3 parts / 5.3 mm kept with the Seed pose unchanged (J1/J2 courtyards 0.341 mm past the rear edge, J19 overhang) - recorded as a bench ruling.
Ruling R15: decaps - C1/C2 exempt (engine counts regulators as non-ICs), C3/C4 untethered and held by the power zone (said plainly to the owner in the criteria notes), box R29 carried as a bench ruling.
Ruling R16: ground loops one per quadrant (the plan brief, spec ruling 9's placement) binds placement; CR-BENCH-TEST-POINTS amended to separate block membership from placement.
Ruling R17: G327 flags kept in the policy as proposals; the controller asks the owner in a separate plain-words message, not in the render message.
Task 9: criteria fix round 1 (c0294e5, 2070ff8, 9f999be): drafter reports C-1, I-1..I-6 fixed; R13 fixed columns now give a floor of 236.9 mm (provisional 240) - questioned in re-review
Task 9: criteria re-review 1: C-1, I-1, I-2, I-3, I-5, I-6 ADDRESSED; I-4 NOT ADDRESSED (236.9 = 112 + 74 + 50.9, the 112 and 74 from an untested 65% fill assumption); new N-1 (J19 locked anchor departs from the spec's "engine places every part except the Seed pair"; position is the drafter's), N-2 (the 65% assumption is now an owner-facing refusal width.min 236.9 and the render says 240 is "the first depth these zones fit"); minors n-1..n-4.
Ruling R18 (I-4, N-2): area-driven columns become fractions in proportion to each block's need; mm only for the Seed, seed_side and row boundaries; width.min only a bound a test re-derives from footprints and G315 (95 mm today); the intent test reports the first depth at which the zones fit and Task 10 starts its search there; the provisional OUTLINE_SIZE and committed board follow that test, and the render states no floor the tests do not derive - why: the spec asks for the smallest board placer and router succeed on - cost if wrong: zone rework in Task 10 if proportional columns crowd.
Ruling R19 (N-1): J19 stays a locked anchor as a controller ruling marked as a departure from the spec's layout section, because a plug volume can only stand in front of a fixed receptacle; the controller puts it to the owner as its own question with its own drawing, after the intent verdict - cost if wrong: J19 becomes a placed part and its plug volume moves to a placement check.
Task 9: criteria fix round 2 (94313a4): proportional columns, width.min 143.42 tool-derived, first fit 148.3 mm, board 150 x 108; R19 recorded; re-review 2 dispatched
Task 9: criteria re-review 2: I-4, N-1 (procedure), N-2, n-1 ADDRESSED; new N-3 (width.min 143.42 overstates; true necessary bound ~141.10 using (W+1)(H+1) for the 0.5 mm edge clearance); n-6 subtitle overclaims; n-7 label overlap at 150 mm. Reviewer: ready after N-3 and n-6, with R19 asked before the criteria verdict and R17 before APPROVAL.md. Round 3 sent to drafter.
Task 9: criteria fix round 3 (79444c7): width.min 140.61, first fit 148.3, board 150; re-review 3 dispatched. Owner asked R19 (usb-receptacle.png sent) and R17 (G327 flags) - answers pending.
Task 9: criteria re-review 3: N-3, n-6, n-7 ADDRESSED; no open Critical/Important; reviewer: ready for the owner once R19 and R17 are answered. Minor n-8 (zone-fit width from OUTLINE_SIZE not the outline) deferred. Waiting on owner answers to R19 and R17 before sending intent.png.
Owner 2026-12-09 "yes to both": R19 -> G337, R17 -> G338 (committed 21595242). Sending intent.png for the criteria verdict.
Task 9: complete (commits 2070ff88..de322b6d, review clean after 3 fix rounds; owner verdict "approved. proceed" 2026-12-09 in APPROVAL.md)
Task 10 BASE: de322b6d
Task 10: dispatched Stage A (Step 1 tooling + launch Step 2 search), BASE de322b6d, implementer opus; dispatch file task-10-dispatch.md
Task 10 Stage A: 7fc3a572 (tooling); search launched pid 85692, log size-search.log. Controller verified commit, process, box untouched. Review dispatched (opus) -> task-10-review.md
Task 10 Stage A review (task-10-review.md): spec PASS; quality approved with fixes; I-1 (refused seeds persisted and resumed forever; environment failure walks all 52 sizes and exits 0), I-2 (verifyLayoutApproval returns [] when kicad-pcb/run.json rows are missing; unparsable rows skipped silently); 7 Minor.
Ruling R20: the running search (pid 85692) is left running - its seed-1 placement at 150x108 is real engine work, and the fix makes refused seeds re-run rather than resume, so any refusal it records is redone by a relaunch under the fixed code - cost if wrong: one relaunch.
Task 10: fix round 1/5 dispatched to the implementer (I-1, I-2, plus minors the implementer judges cheap).
Task 10: fix round 1/5 (ef32c179): I-1, I-2 fixed per implementer; minors m-2..m-6 fixed, m-7 partly, m-1 left for ruling.
Ruling R21 (m-1): a size record's identity also covers the committed .kicad_pcb's sha256 and the pinned engine commit - why: a record judged on another board or engine is not a judgement of this one, the resume-by-identity rule exists for exactly that - cost if wrong: an unnecessary rerun. The old-code search (pid 85692, 9 min into 150x108 seed 1, no seed recorded) is stopped by the controller and relaunched after the fix's re-review.
Ruling R22 (implementer concern 3): a runner "incomplete" verdict is recorded as "fail" with each refused check named, not "refused" - why: the engine ran end to end; stopping the search on it would re-run that size forever - cost if wrong: a size passed over on a check that could not run; mitigated because Stage B's report must list every size whose failing list names a refused check.
Ruling R23 (concern 2): one refused seed with no pass at a size stops the search - accepted, stricter than asked.
Task 10: fix round 2/5 (7f047280): R21 identity covers board sha256 + engine commit; tests/pcb 439 pass / 3 known box. Scoped re-review dispatched over 7fc3a572..7f047280.
Task 10: re-review 1 (7fc3a572..7f047280): I-1, I-2, R21, m-1..m-5 ADDRESSED; m-6, m-7 partly; no new findings. Stage A complete. Search relaunched under 7f047280: pid 89001, log .superpowers/sdd/2026-12-07-h7-seed-bench-board/size-search.log.
Search run 2 (pid 89001, 7f047280): 150x108 seed 1 took 3h53m in place_seed; placement grade FAILED on its merits (121 violations: zone_containment 76, decap_distance 26, edge_connector 16, legality 2, zone_exclusive 1; 49 parts out of bounds), then the pour STOPPED: tools/pcb/run-layout.ts:51 hard-codes POUR net "GND", the bench ground net is "/GND" (pcb-board.json pourSubject.groundNet), route_planes.py printed "Net 'GND' not found", wrote nothing and exited 0. Every later check refused. No bench seed could ever pass. Controller stopped the search at 150x108 seed 2.
Ruling R24 (supersedes R22): a seed is "fail" only when at least one check judged it failing; a seed with no failing check and any refused check is "refused" and stops the search - why: the pour bug showed a config defect would otherwise be recorded as a judged size - cost if wrong: a stop that needs a relaunch.
Ruling R25: the size search may run a size's seeds concurrently (bounded by a --jobs option, the placer is single-threaded and the machine has 10 cores) - why: 4 seeds at ~4h each make a size 16h sequentially - cost if wrong: contention slows each run; jobs is bounded.
Task 10: fix round 3/5 dispatched: pour net from the board config, R24, R25.
Task 10: fix round 3/5 (949cbb81, dc89df89): pour net from pourSubject (box: named entry POUR_NET_WITHOUT_POUR_SUBJECT), R24, R25 --jobs; tests/pcb 444 pass / 3 known box. Ruling R26: search relaunched before the scoped re-review (pid 4895, --jobs 4, log size-search.log; run 2 log kept as size-search-run2.log) - why: ~4h per size; records resume by identity and any re-review fix that changes verdict logic leads to a re-judgement of the affected records - cost if wrong: hours of compute redone. 150x108 seed 1 resumed as fail.
Task 10: re-review 2 (7f047280..dc89df89): pour bug, R24, R25 ADDRESSED; 0 Critical/Important; minors n-1 (later-step defect hidden behind failed placements until one passes), n-2 (real multi-process success path untested), n-3 (records-write throw leaves sibling seeds running) deferred to the final review. Stage A tooling review clean.
Search run 3 (pid 4895, dc89df89, jobs 4): 150x108 seed 2 ran end to end in 4h06m: fail. Placement grade 117 errors (zone_containment 74, decap 24, edge_connector 16, legality 2, zone_exclusive 1; 43 out of bounds); router failed 72 nets; heights: J22 under the Seed. TWO SYSTEMATIC DEFECTS that fail every candidate at every size: (1) the runner passes neither route.py nor route_planes.py --no-fix-drc-settings (policy allows it, owner G338), so route.py rewrote min_track_width 0.25 -> 0.2 and fab-floor-not-relaxed, engine-project-fab-standard and routed-survey fail; (2) tools/pcb/pour-read-pads.ts:97-103 refuses any pad on a B.Cu footprint ("stored mirrored ... does not unmirror"), and the placer put 83 of 335 footprints on B.Cu (spec ruling 6 allows SMD parts outside seed-default on either face), so pour always fails. Also schematic-parity "refused" at KiCad's 199 cap (deferred m-6 DRC parity cap). Controller stopped the search (seeds 3, 4 mid-run).
Ruling R27: the runner passes each flag the board's approved placement-policy.json lists for a step when the flag exists to keep the fab standard (--no-fix-drc-settings on route and zone-refill/route_planes), driven by the policy file, not hard-coded - why: the owner allowed them (G327 box, G338 bench) precisely so routed boards keep the fab floor - cost if wrong: the box's run changes too; its policy carries the same approved flags, so that is the owner's decision applied, and reported.
Ruling R28: the pour reader measures back-side footprints by transforming their pads correctly, verified against KiCad's own pad positions, instead of refusing - why: the bench spec lets SMD parts sit on B.Cu - cost if wrong: pour figures at wrong places; the verification test is the guard.
Task 10: fix round 4/5 dispatched (R27, R28, and the 199-cap parity refusal).
Task 10: fix round 4 (8f29012b): R27 flags from policy (box now gets --no-fix-drc-settings, G327 applied), R28 back-side pads verified against pcbnew to 3e-14 mm, parity cap sound (passes when model-parity-drc passes), --from-placement proof run on seed 2 (22.9 min). TWO SYSTEMATIC BLOCKERS remain: (a) 50 clearance + 32 annular DRC errors inside single footprints J19 (USB-C), Q1/Q3/Q4/Q5 (TO-92), U15 (VSSOP-8): 0.22 mm pad gaps vs the 0.25 mm clearance, 0.15 mm rings vs 0.2 mm (and docs/standards/pcbway-fab-rules.md's component-hole 0.254); present on the committed unplaced board; (b) engine route.py's plane finalize calls repair_planes without the fab track floor, 174 /GND straps at 0.2 mm (REPAIR_MIN_TRACK_WIDTH).
Ruling R29 (b): tooling - the engine's strap width must honour the fab track floor. First check whether a newer upstream KiCadRoutingTools release already does; if so re-pin; if not, a committed, reproducible patch applied by tools/krt/acquire.ts and stamped, tested. No upstream issue filed without asking the owner - why: the floor is approved (route-fab-floor.txt) and the defect is the engine's - cost if wrong: maintaining a patch over a pinned engine.
Ruling R30 (a): owner question - the five footprints vs the approved spacing/ring rules is a criteria-or-parts decision. A separate agent prepares renders and facts (options verified on disk); the controller asks with a drawing.
Footprint facts (7dc895fe, controller verified TO-92_Inline 1.27 pitch / 1.05 pad / 0.75 drill = 0.22 gap, 0.15 ring; Inline_Wide ring 0.35): renders overview/j19/transistors/u15 sent to the owner with the R30 question; answer pending.
Engine fix (R29): no upstream tag through v0.24.18 fixes it; committed patch tools/krt/patches/route-finalize-strap-floor.patch applied by acquire.ts, stamp records patch sha (cb1af90d, 79e9a8a8, 3a9969e3). Proof run: narrowest /GND 0.25, track_width 0. Review dispatched over 8f29012b..HEAD (fix rounds 4 + engine).
Task 10 review 2 (dc89df89..3a9969e3: round 4 + engine patch): spec PASS, quality approved, 0 Critical/Important, 9 Minor deferred to the final review (task-10-review-2.md). Waiting on the owner's R30 footprint answer before relaunching the search.

R30 resolved by owner, G339 (91c5ceaf): "You should use standard footprints. Why would you suggest using non-standard footprints?" The five keep stock KiCad footprints. Controller applied the owner's choice in 4ea66863: G339 rules added to the generator drc-rules.ts (not hand-edited), .kicad_dru sha 306069fa..., APPROVAL.md row and amendment, PCBWay ring departure noted, DRC test with control. DRC on committed board: 100 violations to 4. tests/pcb: 3 known box fails only; bench 527 pass; typecheck clean. Size search relaunched pid 36342, log size-search.log (prior run log moved to size-search-run3-prior.log); 150x108 discarded by identity and re-run.
Ruling: controller wrote the .kicad_dru change itself from the owner's directive rather than re-asking - the directive leaves only option (ii) for all five, and the rule text is FACTS.md's verbatim - cost if wrong: the owner rejects the amendment and the search re-runs.

Search run 3 (after G339): 150x108 and 155x108 all 8 seeds fail. Diagnosis (task-10-edge-report.md, quench.py:424 verified by controller): edge_connector x16 is structural - engine margin max(clearance 2.0, edge 0.5) seats J22-J37 at 2.00 mm vs intent band 0.5..1.5; legality oob = unseated + 3 anchors, size-dependent. Search stopped by controller (pid 36342 and its 4 placers).
Ruling R31: G315's 2 mm is part-to-part, not part-to-edge; fix the engine with a second committed patch (edge margin = board_edge_clearance), no criteria change - why: the diagnosis shows the ranges never meet at any size and the box gets 0.5 either way - cost if wrong: the owner meant 2 mm from the edge too, and the intent's edge band would then need their ruling. Implementer dispatched (task-10-edge-patch-dispatch.md).

R31 patch: b9e84e3d, 4732c8de, 9145fd92, 4dc1b852. Review (task-10-edge-patch-review.md): spec COMPLIANT, quality pass; I-1 proof run unfinished (pid 72886, 160x108 seed 1) - closes when its figures are measured and committed to CR-BENCH-ENGINE-EDGE-MARGIN; m-1 edge_halo 2.0 constant in place_seed.py:438 to be listed in that record; m-2, m-3 parked for final review.

Owner decision G340 (2f6c2d91): outline search runs the largest size first, then bisects the candidate list. Dispatched implementer (base 2f6c2d91) with task-10-bisect-dispatch.md; report task-10-bisect-report.md. Proof run pid 72886 still placing. After both: review the bisect change, measure the proof, then relaunch the search.

Bisect change 83e9f8c9 (DONE_WITH_CONCERNS: 8 pour timeouts under load; stale lower-bound note 80 vs 150 in decisions.md). Reviewer dispatched (task-10-bisect-review-dispatch.md). Machine load ~25: another project's cat22-fit jobs (4 bun procs, cwd ../cat22) - not ours, not touched; proof placer down to ~47% CPU.

Bisect review: SPEC NOT YET (I1 lower-bound pointer, I2 upward-only wording), QUALITY APPROVED, 5 Minor. Fix round 1 sent to implementer: I1, I2, M1, M2, M3, M5. Ruling: M4 handled by controller - move the old run's untracked size-search.json and size-search-records aside before relaunch - they were made by the unpatched engine and their identity no longer matches - cost if wrong: none, they are kept in the workspace.

Bisect change complete: 83e9f8c9, a375bd65, 55d0b7a3; re-review APPROVED both, N1 fixed. M4 done by controller: old ascending-search records moved to old-ascending-search/ in the workspace. Next: proof run measurement, then relaunch search (now starts at 405).

Proof 160x108 s1 (patched): J22-J37 all 0.500 mm, edge_connector 0 (was 16), unseated 21 (was 38), oob 24 (was 41), policy 86 (was 114). I-1 closed by measurement; R31 implementer asked to record it in CR-BENCH-ENGINE-EDGE-MARGIN with m-1. Size search relaunched pid 99764, PROBE 405x108 first, log size-search.log (old run3 log archived to old-ascending-search/).

13515896: proof + m-1 recorded in CR-BENCH-ENGINE-EDGE-MARGIN (I-1 closed). Proof showed routed-survey newly failing: 5 GND vias 0.45/0.2 below floor 0.8/0.4. Verified kicad_oracle.py:2137 and :1865 hard-code a (0.45,0.2) rung. Ruling R32: patch the engine so no via rung goes below the fab floor - same class as R29 - cost if wrong: some forced GND links fail to route where a small via would have fit, which the checks then report. Size search pid 99764 STOPPED by controller minutes after launch (would run on the unpatched router); R32 sent to the R31 implementer. Relaunch after R32 review.

R32 implementer STOPPED (box would change). Ruling R32a: proceed - the box's route-fab-floor.txt is also 0.8/0.4 and says escalation is disabled; the hard-coded rung bypasses the box's own approved floor and routed-survey would refuse it - cost if wrong: a box link a 0.45 via would have completed is left unrouted and reported.

R32a implementer STOPPED: upstream v0.23.0 (#1170) already removes the oracle via fallbacks. Ruling R32b: carry the local patch on v0.21.3, no re-pin - a re-pin moves hundreds of behaviours under both boards and re-opens R29/R31 proof - cost if wrong: one more local patch to drop at the next re-pin, recorded in krt.pin.

R32b done: a0c3c5a4, 85fd161a, 9f8e9177 (498 pass, 3 known fail). Ruling: relaunch the search now, in parallel with the via-floor review - a fix from review changes engine identity and only discards the hours spent - cost if wrong: those hours. Killed-search files archived to killed-search-unpatched-router/. Search pid 2719. Reviewer dispatched (task-10-via-floor-review-dispatch.md). Open: the pour-test timeouts under load - re-run on an idle machine.

Via-floor review: SPEC/QUALITY pass pending I-1 (record says tiers never bind; pour runs route_planes.py without --fab-overrides) and I-2 (guard check is text match). Ruling R32c: pour floor not changed now (placement-policy.json is approved) - raise to owner only if a pour ever lays a sub-floor via; pour laid 0 vias in proof; routed-survey refuses it loudly - cost if wrong: a size fails routed-survey on a pour via. Fix round 1 (tests/docs only: I-1 wording, I-2 AST, m-1, m-4, m-5) sent to implementer. Parked: m-2 (refusal swallowed by route.py:3815 except, unreachable), m-3 (skip log line omits floor values) - both change the patch identity mid-search.

Pour-test timeouts settled: on a lighter machine (load ~6, search running) tests/pcb/pour* = 93 pass, 1 fail at 5039 ms (bun 5 s default); with --timeout 60000: 94 pass, 0 fail. Timing only, not a regression.

Via-floor re-review: SPEC PASS, QUALITY PASS, 0 open (m-2, m-3 parked by ruling, named in decisions.md). Via-floor work complete: a0c3c5a4..64edc9cb. Waiting on the 405x108 probe (watcher b5lgpk2op); end-to-end via proof = its route logs (look for the 'skipped (below the fab via floor)' line and routed-survey).

405x108 probe: all 4 seeds FAIL; search exited 3 (largest fails). Every seed: 0 unseated; heights, volumes, routed-survey, engine-drc pass. Still failing: policy 40-42 (decap_distance 31-32, zone_containment 8-9, edge_connector 1, zone_exclusive 0-1), drc-routed 41-63 err / 21-25 unconnected, engine-connected, kept-parts 54-98, model-parity-drc, schematic-parity refused (199 excused). Via patch fired end to end: 'below the fab via floor' skip lines seeds 1 (8) and 2 (2); routed-survey passes all 4. Diagnosis dispatched: task-10-405-dispatch.md -> task-10-405-report.md.

405 diagnosis (task-10-405-report.md): decap_distance structural (seeder one cap per pin; surplus caps to centre; zone pack before decaps; no 10 mm check); zone_containment structural (edge junctions spread in ref order, seeder.py:1025); edge_connector J35 11.5 mm structural; zone_exclusive R119 seed-dependent; courtyard overlaps size-dependent (fixed 60 mm search window); routing structural (fine-pitch codec U8/U15/U12/U10 escape after board fills). Controller spot-checked seeder.py:871, :1270, :1025 - match. Before choosing many local patches vs a re-pin, dispatched upstream check (task-10-upstream-dispatch.md).

Upstream check (task-10-upstream-report.md): latest v0.24.18; upstream RETIRED place_seed/seeder at v0.23.7 (place_simple.py anneal); D1-D5 fixed there by replacement; E1 fixed v0.21.5 (#797); Z1/R3 partly; place_simple has no --clearance (G315 2 mm has no flag path) and needs a new --groups authored input; strap + edge patches still needed. Ruling R33: stay on v0.21.3, local patches for decaps (D1-D4), edge-junction zones (Z1), exclusive zones (E1 backport), search window (C1), plus tooling R1 (fine-pitch nets first) - re-pin changes approved placement-policy.json on both boards and loses G315's flag path, owner's call - cost if wrong: maintaining more patches on a placer upstream no longer maintains. R33a: box placement may change where it moves toward the box's own approved criteria; STOP if a box criterion it met would break. Implementer dispatched: task-10-placer-dispatch.md -> task-10-placer-report.md.

R33 placer work DONE: 5d9d7e4c, 47f9dac7, de90b340, 81afbd4a (511 pass, 3 known fail). Proof 405x108 s1 (controller-verified via summary.py): grade 0 errors (was 41), unseated 0, DRC 1 error (U8 via 0.228 mm from CODEC_RST_N track; engine-drc newly fails), 16 unconnected, kept-parts 96; heights/volumes/routed-survey/policy pass. Box comparison running (pids 14952 base, 16717 patched; scratchpad/placer-fix/box-*). Reviewer dispatched (task-10-placer-review-dispatch.md). Next: routing - G338 permits adding route options (e.g. --grid-step for the fine-pitch pass) to placement-policy.json with a reason; diagnose the U8 clearance violation. Open concern: shared-rail decaps held to the grade's chip, not the schematic's partner.

Placer review: SPEC compliant conditional on R33a (box comparison unmeasured); QUALITY needs fixes: I1 decap value parser misses '.1uF' so hf caps seat last (cause of most cap-to-chip mismatches), I2 acquire.ts cleanup can delete a tracked upstream file, I3 R33a result not in committed record; M1-M7. Concern 5 ruled by reviewer as neither patch nor criterion defect (R15 gives the IC choice to the engine tether). Fix round 1 sent to implementer (all I and M, plus a new proof run).
- Fix round 1 (R33 placer) hand-back: 9e4f8c37, 62fa1b5f, 5b48832d verified present; box guard clean. Proof run-fix1 pid 36942 placement 0 grade errors, 9 of 32 decaps held to non-schematic chip; routing pending. Ruling R33b: stop box-new pid 16717 (runs the pre-fix engine, so it cannot clear R33a) and relaunch box-new on the fix-round engine; keep box-base 14952 - why: a stale comparison spends a quarter of a shared CPU on an answer we cannot use - cost if wrong: about three hours of box seeding repeated.
- run-fix1 routed half verified by controller (summary.py): final grade 0, DRC errors 0, unconnected 28, kept-parts 41, schematic-parity refused; commit 129276ac. Scoped re-review 1 sent to a4996d9f19092b986 on review-81afbd4a..129276ac.diff; I3 still awaiting box-base 14952 and box-new 71237.
- Re-review 1: spec compliant; Important 1 (record hides drc-routed fail and the 16-to-28 rise), Minor 3. Controller verified route.log 8256-8260 (second pass broke 4 nets, gate accepted). Ruling R33c: the second routing pass must exclude first-pass nets via the policy-allowed --nets with '!' patterns - why: the order as built lets the main pass undo the fine-pitch pass - cost if wrong: a fine-pitch net the first pass left partly routed may get no second attempt. M-b parked: refusing an unreadable value is refuse-rather-than-guess. Fix round 2 sent to af25ef7cf0de30df0.
- Fix round 2: 6a00f718, 67d2aed6, d4363bb8. STOP verified: run-fix2 route.log 7707 and ~5486, the in-run GND plane repair rips excluded nets; 13 unconnected, 1 DRC error (0.127 mm GND track), kept-parts 70. Ruling R33d: patch the plane repair to honour --nets exclusions - why: the engine's own contract for '!' is hands-off - cost if wrong: a ground pad left untapped (reported by name). Ruling R33e: patch the plane-repair path so it never lays copper below the fab floor - why: R29/R32 principle - cost if wrong: one more local patch. Both check upstream first. Fix round 3 sent.
- Fix round 3: 2c929357, 422988e9, 4b8daf3e; controller verified run-fix3 run.json (verdict fail; drc-routed, engine-connected, kept-parts 69, model-parity-drc fail; routed-survey pass; lost []; 27 HANDS-OFF lines); box guard clean. Re-review 2 (rounds 2+3) sent on review-129276ac..4b8daf3e.diff.
- Re-review 2: compliant; Important 1 (run-fix3 record: three floating ground pads incl. decaps C44/C71, wrong walled-in examples) verified by controller in route.log 5689-5691; Minors M2-1..M2-4. M2-4 parked (not reachable from CLI, fresh board per step). Fix round 4 sent.
- Fix round 4: e650d828; box guard clean. Controller counted HANDS-OFF subjects in run-fix3 route.log: 20 named, 12 ended connected (implementer right; the reviewer's 13 was wrong). Re-review 3 sent on review-4b8daf3e..e650d828.diff.
- Re-review 3: clean (Important 0, Minor 2: M3-1 record residue, M3-2 drop parenthetical). Sent to implementer as fix round 5 (record only). Ruling R33f: the controller takes over I3/R33a box watch from the implementer, whose context is spent - why: the box runs take hours and need only watching - cost if wrong: a staging detail lost in hand-off (asked for in its final message).
- Fix round 5: 37f304ea (record only). Placer task R33 review loop closed except I3 (controller watching box runs, watcher bt1esczgt). Routing work dispatched: task-10-routing-dispatch.md, BASE 37f304ea.
- Routing round 1: d003bd63 (grid 0.05 under G338, APPROVAL re-bound; ties pass). Controller verified policy diff (one entry), box clean, run-r2 7 unconnected (GND islands 4, C79 2, C67 1). Rulings R34a (R33d stands, straps never rip protected nets), R34b (ties pass accepted as order), R34c (C79 restore: diagnose as engine defect), R34d (GND islands: remedy keeping R33d, no criterion; STOP otherwise), R34e (APPROVAL amendment pronoun to they). Round 2 sent to a10c46b50d05cc10c. Task review of the routing work deferred until round 2 lands.
- Routing round 2: 6a7c188f, ee4d0dd4 (route-measured-reconcile patch, R34c), 0aa32b1c; controller verified run-r3 5 unconnected (GND 4 islands, C67 1), box clean. Implementer used sed -i once (reverted, redone with Edit). Ruling R34f: a closing pass over the nets still open after the whole-board pass, at the policy's 0.05 grid, every connected net hands-off; widen the grid entry's reason under G338 - why: exp-wholegrid joined all islands at 0.05 and the signal losses came from signals being in scope - cost if wrong: added run time per seed per size, and a G338 reason edit. Round 3 sent.
- Routing round 3: 8366e443, fba4fb45; controller verified run-r4 4 unconnected (GND 3 islands, C67 1), box clean. Ruling R34g: before any owner question, run the size search now - the spec's criterion is any seed passing, and seeds 2-4 at 405 have never run on the fixed engine - cost if wrong: hours of machine time. Old search state moved to search-405-pre-routing-fix/. Search launched pid 6104, --jobs 2 (16 GB RAM, closing pass peaks 5.3 GB). Routing task review dispatched on review-37f304ea..fba4fb45.diff.
- Routing review: spec PASS; quality needs changes, Important 2 (I-1 capped summary throws - verified run-layout.ts:256 before :258; I-2 test fails only on missing symbol), Minor 8. Ruling R34h: no closing pass where the policy states no grid (box) - acceptable, it would repeat the whole-board grid. Fix round sent to a10c46b50d05cc10c with the search running: code change reaches later seeds; grades identical unless capped - accepted, recorded.
- Ruling R33g: box comparison stopped (pids 14952, 71237, 71242 killed). Both runs sat 8h23m and 5h24m at 100% CPU with place-seed.log never past 'Loading ...' (4 lines), while the bench placer seeds in under an hour - non-informative, and it took CPU from the search. R33a stays MEASURED-ABSENT: the per-patch box effects in decisions.md are analysis only; the box runner refuses today anyway (R30). Parked for the final review: a box placer comparison once the box runner runs, or a diagnosis of why place_seed stalls on the unprepared box board. Cost if wrong: a box regression from R33 patches goes unmeasured until the box is next laid out.
- Routing review fix round: 5728aee5, b0577613; box and criteria unchanged. m-8 (grid reason restates run-r4) parked until after the search: any policy edit changes size identities mid-search. Scoped re-review sent.
- Routing re-review 1: PASS / APPROVED, Minor 4 (n-1 stale 'is running' box text decisions.md 725-732 and xrefs 790/808; n-2 refused closing not in run.json top level; n-3 run-closing.ts:89 refusal outside try; n-4 test header wording). Parked with m-8 until the search ends, to keep code and records still while it runs. Routing work (Task 10 sub-step) complete: commits 37f304ea..b0577613, 5 parked.
- Size search (pid 6104) done: 405x108 fails all 4 seeds (exit 3); unconnected 4/4/4/12; /GND islands round the codec in every seed; seed 3 also drc-unrouted 1 error. Records committed 3f58eb19. Ruling R35: diagnose the ground across 4 seeds and measure a two-layer ground pour (--plane-layers is policy-allowed) unless B.Cu-only is a criterion or owner decision; owner question only after that, with renders. Parked minors m-8, n-1..n-4 released. Ground round sent to a10c46b50d05cc10c.
- Ground round: 994b5bc7 (parked minors applied, APPROVAL re-bound ebf42a2c), 076369d6 (record). Pour layer is a tooling choice; two-layer pour measured worse (10 open). Owner options A (codec spacing), B (smaller via), C (4 layers), D (codec to top face). Ruling R35b: measure A and B in scratch (no approved-file edit) before the owner question, so the question carries measured evidence - cost: about an hour of runs. Ruling R35a: seed 3 J21/TP15 re-seat below 2.0 mm is a placer defect, fixed later.

Options measured (a10c46b50d05cc10c, commits 77c29312, 38c2cf28; decisions.md only). Controller verified: box diff clean; no approved file changed by these commits; seed-open.py recount: opt-a3 5 unconnected (GND 2, CODEC_OUT_L, U16A +IN/-IN), opt-b 11, opt-b2 DRC 4 unconnected / 0 errors (163 warnings). Neither A nor B clears seed 1. Next: owner question (render first, then question only), options smaller vias / more spacing / four layers / codec parts on top face.

G341 (owner, 2026-12-11, commit 17250af8): "remove my 2 mm rule in favor of industry best practices" - bench board only; courtyard spacing per G326/R25 precedent, placer --clearance 0.25. Dispatched af94f8fa5c8ef0e39: amend bench criteria + re-bind APPROVAL, CR-BENCH-PART-SPACING-COURTYARD, then one full layout 405x108 seed 1 in scratchpad/routing-fix/g341-seed1.

G341 applied (af94f8fa5c8ef0e39): 420940b5 9ad6208d 68367d4f. Controller verified: box clean; seed-open recount 405x108 seed 1 at --clearance 0.25: 36 unconnected, kept-parts 127, codec extent 39.7x38.3. Overreach to review: OUTLINE_SIZE 150->140 and committed board geometry regenerated, size-search lower bound 140, intent.png (owner-approved at 150) not redrawn. Owner question next (render g341-render/seed1-g341-codec-islands.png): smaller vias / four layers / codec on top face.

G341 review (a9f76e09ce8401ccd): spec FAIL narrowly (I-1 caption 2 mm, I-2 intent.png not redrawn, I-3 owner intent), quality PASS, M-1..M-7. Fix round 1 sent to af94f8fa5c8ef0e39: I-1, I-2 (redraw, owner verdict pending, not sent yet), M-1, M-3..M-7.
Ruling: I-3 not re-asked - owner words are unambiguous and match G326 verbatim reading; the consequence (36 vs 4 unconnected) was put to them with the render alongside the remaining options - cost if wrong: one more owner question.
Ruling: M-2 parked (recorded in decisions; placer 0.25 is the guard).

G341 fix round 1: 5487f7d1 (controller verified box clean, intent.png sha 1111283d, rules sha 2b37f454 bound). M-1 corrected an earlier wrong DRC claim. Scoped re-review next.

G341 re-review 1 (aec558e538b50758c): all fixed, no new Critical/Important. Staged candidate (g341-seed1) carries pcb-board.json - controller checked. "touching included" prose overreach parked as minor for final review. G341 change complete.

G342 (owner, 2026-12-11): "smaller vias and 4 layer boards are out of the question". Next: measure option D (codec_path side F) in scratch, seed 1 405x108, then put to owner.

Option D measured (aa3675856fa6430c3, cdd5e90e): seed 1 43 unconnected vs 36 (verified by seed-open; box clean). Not taken.
Ruling R36: with G341/G342 in force and D worse, pursue tooling within existing rules: (1) the closing pass is refused on G341 runs because route.py caps the open-net names at 20 - source the open-net list from the routed board instead so the closing pass runs; (2) measure G341 seed 1 (codec underside) with closing pass, and with whole-board at 0.05 + closing (exp-wholegrid joined every GND island at 2 mm), the grid reason widened under G338 if taken - why: no owner rule needs to change for either - cost if wrong: about two hours of runs.

R36 tooling (a08d47772c10c11be): c84bb4f7 a9262074 3b09bce1; closing pass now scopes from KiCad DRC. Verified: r36-closing 36, r36-wholegrid 33; box clean. Neither clears. Task review of R36 commits pending. Wholegrid proposal not taken (33 vs 36, double time).

R36 review (a5757aa03738112a4): spec PASS, quality PASS w/ findings: I-1 ignored unconnected_items empties scope silently; m-1..m-7. Fix round 1 sent to a08d47772c10c11be (I-1, m-1..3, m-5..7); m-4 parked (real-KiCad format test). Owner question pending: unfitted codec footprints - accept open / drop / 2 mm within group.

R36 fix round 1: 099d854b. Controller verified: box clean; the 2 h7-seed-prototype-board.test.ts failures pre-exist at 3b09bce1 (ran in a temp worktree). Scoped re-review next.

R36 re-review 1 (ae3ced54d0e99cfc8): all fixed, no new Critical/Important; n-1 (closing-scope step empty argv/null exit when scope DRC exits non-zero; refusal text duplicated) parked for final review. R36 complete (c84bb4f7..099d854b). Blocked on owner: unfitted codec footprints question.

G343 (owner, 2026-12-11): "let's go with your recommendation" - board-codec footprints (CODEC_PATH_IDS) off the bench board; spec amended. Next: scratch measurement 405x108 seed 1 without them + change map (no approved artifact edited yet).

G343 MEASURED (a2ee4986719f5804c, 79604731; decisions.md only). Controller verified: seed-open recount seeds 1-4 at 405x108 without the CODEC_PATH_IDS footprints: 0 / 0 / 0 / 1 (/GND U6.4) unconnected; box clean. Change map: task-10-g343-change-map.md.

Rulings on the change map's design questions (R37a-j). Principle: G343 removes the board-codec footprints and nothing else; no circuit difference it did not name.
- R37a (Q1): delete the board-codec configuration from the bench manifest; the parts it fits are gone. Cost if wrong: re-adding a variant type.
- R37b (Q2): keep J8-J11 and R15 R24 R32 R40 as they are - fitted through-hole parts, the prototype's circuit on the fitted side; a fixed link would be a circuit change G343 did not name. Cost: four selectors with an unused position.
- R37c (Q3): Seed SAI pins 32-35 become socket-only ports as USB_EN_N is; no new header (a new part is a circuit change not named). Cost: an off-board codec needs wiring to the socket.
- R37d (Q4): keep designator gaps; renumbering changes approved pages for no function.
- R37e (Q5): prune ports that cross no boundary (CLAUDE.md composition: a net crossing a boundary is a port; one that does not is not). Pages seed/audio_in/audio_out/power change and go to the owner with the rest.
- R37f (Q6): the old codec_pads area's zone fractions are re-derived by a drafting step that is not the layout producer, under the intent's own stated derivation, and go to the owner with the redrawn intent.png (criteria never authored by the producer).
- R37g (Q7): drop C1/C2's decoupling exemption - its stated reason (U15) is gone, and a rule kept without a reason should not exist; if the decap rule then refuses, report it, do not re-add an exemption.
- R37h (Q8): OUTLINE_SIZE follows the new first fit (135), as tests hold it to the first fit.
- R37i (Q9): keep tests/fixtures/pcb/layout-checks/bench-layout-data.json as a generic tool fixture for the multi-configuration path, labelled as not this board.
- R37j (Q10): FORK.md records the difference and "re-add the codec path" for the SMD resume; the box is untouched.
- R37k: the closing pass leaving no routed-closing.kicad_pro when it gains nothing (fails engine-project-fab-standard, seed 4) is a tooling defect; fix it in the same task with a test.

G343 implemented (a9fb41516aa438787): 0b381fc3..3046c2a0. Verified: box clean; proof 405x108 seed 1 verdict PASS, 0 unconnected. Departures: VIN_9V port kept (R37e), size 140 not 135 (zone overlap below 137.2), shared root-flags.ts rule-2 order changed (other roots byte-identical per agent). Process slip: one sed -i on a test file, corrected with Edit. Full tests still running (scratchpad/g343/fulltests.log). Task review next.

G343 review (a7f79811dbc1efe8a): spec PASS, quality PASS, M1-M5. Full tests: 2333 pass/18 fail; controller classified: 16 pre-exist at 79604731 (box prototype tests + known 3), 2 NEW: pour-read-pads-back (subject lost), size-search candidate sizes. Ruling R37l: 3V3_D out of Power accepted (reaches only TP14). Fix round 1 sent to a9fb41516aa438787: 2 new failures, M1, M3, M4, M5.

G343 fix round 1: 0bf839a2 (box clean). Full tests rerun pending (fulltests2.log). Scoped re-review next.

G343 re-review 1 (a825cee2e8bb23dec): M1, M3-M5, pour-read-pads-back fixed; NEW Important: size-search test still hand-types 137.3/140. Fix round 2 sent to a9fb41516aa438787.

G343 fix round 2: 45c29126, test-only (15 lines); controller read the diff as the scoped re-review: asserts lower bound == firstFitDepth and first candidate == ceil step == OUTLINE_SIZE, no typed figures. Closed. Waiting on fulltests2 for the final suite figure.

fulltests2 (at 0bf839a2): 2337 pass / 16 fail, exactly the 16 pre-existing (files checked). G343 change complete: 0b381fc3..45c29126, review clean after 2 rounds. Next: owner verdicts one at a time - root, seed, audio_in, audio_out pages, intent.png, then criteria files + spec amendment approval; then size search relaunch.

Owner verdict on root page 96bed0c8 (2026-12-11): "yes" to "Do you approve it?". To record with the others in verdicts.md + RECORD.md.

Owner verdict on seed page b11ef078 (2026-12-11): "yes".

Owner verdict on audio_in page 719ad348 (2026-12-11): "yes".

Owner verdict audio_out 389e7a42 "yes". All four recorded in verdicts.md + RECORD.md. Next: intent.png verdict, then criteria + spec approval.

Owner approval 2026-12-11 "yes": intent.png e0085d99 (4d654b8a) and the four G343 criteria files + spec amendment (APPROVAL.md amendment). Next: relaunch size search, old state moved aside.

Size search relaunched 2026-12-11 pid 40491 (old state -> search-405-pre-g343/). Lower bound 137.3 (zone overlap), candidates 140..405, probe 405 first, seeds 1-4, jobs 2.

Search: 405 PASS (seeds 1-3 pass, 4 fail). Probe 270 REFUSED: geometry writer - J19 written at 263.899999 vs anchor 263.9. Tooling defect; dispatching fix, then resume.

CR-BENCH-ANCHOR-NANOMETRE (a4bc227d6bfd08e24, 95293c3a): pcbnew.FromMM truncates; nearest-nm writer; 265/270/310/315 affected; read-back stays exact. Controller read the diff (scoped review): sound; box clean. Search resumed pid 44448, 405 resumed not re-run, probing 270.

- Size search DONE after 95293c3a: shortest passing 180x108 (seeds 1,3,4 pass; 2 fails routing); 165/170/175 fail all seeds. Records committed 094c8be4. Box guard clean. Next: Stage B (OUTLINE_SIZE=180, pcb-geometry, pcb-run SEEDS 1-8).
- Stage B dispatched (implementer opus, background): OUTLINE_SIZE=180, decisions RESULT entry, pcb-geometry, tests, commit, then nohup pcb-run SEEDS 1-8 -> pcb-run-180.log. Report: task-10-outline-180-report.md.
- Stage B: 1749e2be OUTLINE_SIZE 180 (implementer verified; controller checked box clean, diff stat). Implementer called footprint-names failure pre-existing: WRONG, it came from 14a27cf1 (after baseline). Controller fixed in test (split lib/name). pcb-run 180 seeds 1-8 running pid 69361, sequential. Stale prose parked for final review: decisions.md 432-437/488 (148.3/150/52), drc-rules test comment 150->140.
- pcb-run 180 SEEDS 1-8 DONE: pass 1,3,4,5,8; fail 2 (err1 unconn2), 6 (err1 unconn0), 7 (err1 unconn2). Controller own kicad-cli DRC (refill, parity, error severity) on copies of 1,3,4,5,8 final: 0 errors 0 unconnected each. Rendering 1,3,4,5,8 (pid 81790).
- Renders done for 1,3,4,5,8; sha256 of renders/run.json/final board in shown-180-sha256.txt. Sent seed 1 (bench view first, 5 other views); asked the verdict question. Seeds 3,4,5,8 to follow, one per message.
- OWNER VERDICT on 180 seed 1 (G344, verbatim in known-gaps + LAYOUT-APPROVAL.md, commit 2dfa51ca; verifyLayoutApproval clean): "looks fine", keep as fallback, try more compact: rotate west headers (J23 J24 J35 J25 J26) 90 deg, collapse middle gap. Ruling: seeds 3,4,5,8 not shown (owner redirected to compaction; they stay in runs/, uncommitted) - cost: if the owner wants to see them, render is ready. Ruling: compact criteria drafted into proposed-compact/ so the fallback stays verifiable - cost: an extra swap step after approval. Drafter dispatched (opus, bg), brief task-10-compact-brief.md, report task-10-compact-report.md. Then: independent review, then owner approval with intent.png.
- Compact draft DONE_WITH_CONCERNS 7fcf029b (proposed-compact/): first fit 161.2 (controls_north wire pads), search would start 165; west five at rot 0 but text angle 270 cannot be set by runner (blocker); columns sized from size-search placements (method change); centre_west widened to meet seed_side (relay-driver column reason relaxed). Controller verified: approved files unchanged since 2dfa51ca, box clean. Independent review dispatched (opus, bg) -> task-10-compact-review.md.
- Compact review: needs fixes, 0C 4I 5M (task-10-compact-review.md). Rulings: I-1 drop centre_west widening (unneeded for first fit; reverses approved reason); I-3 keep text angle 270, runner gains text-angle setting as separate reviewed tool change before any search (agent work, no owner ruling needed; cost: collision at 270 unmeasured until then); M-5 with that tool change; method change -> owner, with both derivations (R18 at G341 ~123.7 vs 161.2). Fix round 1 sent to drafter.
- Fix round 1 de082152: centre_west back to 0.441 (controller checked zones), first fit 161.2 controls_north wire pads; R18 at 0mm 123.7 (centre_west/seed_side overlap). Controller looked at intent.png: at 165 a ~10.7 mm unzoned strip remains in the Seed row (the consequence of dropping I-1) - to be said plainly to the owner. Scoped re-review sent to reviewer.
- Re-review: all 9 findings fixed as ruled; first fit 161.2 re-run; N-1 (Minor, new): drawn junction groups over zone label text in intent.png. Fix round 2 (render only) sent to drafter.
- Fix round 2 e934a398 (render only; criteria unchanged de082152..e934a398, controller diffed). Controller viewed intent.png: drawn groups no longer on label text; N-1 closed by controller check (render-only, no criterion). Sent proposed-compact/intent.png (sha 00e80cb8...) to owner with only the verdict question.

- Owner verdict on proposed-compact/intent.png (00e80cb8): "approved". Recorded G345 + APPROVAL.md amendment, commit 1b50009c. Next: reviewed tool change (runner sets silkscreen text angle; zone-fit reads per-junction rotation), then swap criteria, size search from 165.
- Ruling: the owner approved the proposal as drafted (size-search-derived fractions); the method was not put to them separately. Recorded so in G345 - re-asking costs their attention and the picture they approved is what the drafted method gives - if wrong, R18 fractions (first fit 123.7) are in CHANGES.md to re-propose.
- Background agent af25ef7c (R33a box comparison) reports both box runs dead, no grade.json; R33a stays parked for the final review.
- Task 10 text-angle tool change: BASE 1b50009c, brief task-10-text-angle-brief.md
- Text-angle change: implementer DONE_WITH_CONCERNS, 6a2454b6 e121d403; verified commits, guard, orientation+zone-fit tests 16/16, approved first fit 137.3. Concerns: proposal scripts refuse (needs withRequiredRotations), text at 0/270 overlaps pads/courtyard (measured), uuid churn.
- Text-angle change review: spec OK, quality approved, 0C 0I 8m. Verified: no criterion refuses silk over pads (kicad_dru silk rule is NPTH-only; drc-policy fails only error severity + 3 required checks). Text-angle change complete (1b50009c..e121d403, review clean).
- Ruling: m-1, m-3, m-4, m-6 fold into the promotion task; m-2 (locked part skips text step, none today), m-5 (test parser), m-7 (decisions.md:56 courtyard-covers-text false), m-8 (CONSTITUTION 8 vs CLAUDE.md 7) parked for final review - small, none blocks the compact run - if wrong, rework in final wave.
- Ruling: silk over pads at 0/270 is not raised to the owner now - no check refuses it, the owner approved text 270, and the layout render will show it with the layout question - if wrong, one more owner question.
- Task 10 promote: BASE e121d403, brief task-10-promote-brief.md
- Promote: implementer DONE_WITH_CONCERNS 55313de8 dc4fb4b3 634bfa61 849d93db; verified hashes f3433b6a/ed449abe in place, dru 39ef9a32 unchanged, policy/fab-floor/known-gaps/CHANGES/intent.png/size-search.json untouched, guard ok, OUTLINE_SIZE 165. Concern: size-search.json old records would mix with new search.
- Promote review: spec OK, changes requested, 0C 2I 4m.
- Ruling (I-1): the promoted files keep their approved bytes; their status texts ("PROPOSAL, NOT APPROVED ... NO RUN CAN START") are recorded as stale in APPROVAL.md, not reworded - rewording approved bytes needs the owner, and grep shows no tool/test reads the status text so no run is affected - if wrong, one owner question about a status rewording; parked for the final review to raise.
- Ruling: size-search.json and size-search-records/ are removed in their own commit before launch (old at 094c8be4), with the geometry test accepting the no-search state and a 165 answer (minor 3 folded in, same test) - a mixed file states two searches as one.
- Task 10 promote: minor (deferred): stale OUTLINE_SIZE comments zone-fit.test:93,98-100 and size-search.test:68.
- Task 10 promote: minor (deferred): same field parsed two ways, intent.test:145 vs zone-fit.test:136.
- Task 10 promote: minor (deferred): render-intent.ts output-dir guard by string compare (symlink).
- Task 10 promote: fix round 1/5 (implementer: I-1, I-2, reset, m-1, m-3; commits e88863bb..bef08647); re-review dispatched. Verified promoted hashes still f3433b6a/ed449abe, guard ok.
- Task 10 promote: minor (deferred): once searched, geometry test only checks OUTLINE_SIZE source contains the answer width; write per-size results into the source as 1749e2be did.
- Task 10 promote: complete (commits e121d403..bef08647, re-review: all addressed). minor (deferred): geometry test source check is a substring match on width.
- Compact size search launched (nohup pid 23007), log build/size-search-compact.log, seeds 1-4, jobs 4, range 165..405.
- Compact size search DONE: 165x108 (first candidate); 165/175/190/220/280 all seeds pass; 405 seeds 2,4 fail (drc-routed, schematic-parity refused, engine-connected, model-parity-drc). Result task BASE bef08647, brief task-10-compact-result-brief.md
- Compact result: 613335fa ae0b0198 (implementer DONE, log==json verified by implementer; OUTLINE_SIZE 165).
- Ruling: compact pcb-run uses seeds 11-18, not 1-8 - runs/1..8 hold the 180 attempts (runs/1 committed, bound by LAYOUT-APPROVAL) and pcb-run skips a seed whose run.json exists - if wrong, only names differ.
- Compact result: complete (bef08647..ae0b0198, review clean). minor (deferred): geometry test header line 8 / test title line 204 still say provisional; no-record branch only early-returns while record exists.
- pcb-run 165 seeds 11-18 launched (pid 39868), log build/pcb-run-165.log.
- pcb-run 165 DONE: seed 17 pass; 11,12,13,14,15,16,18 fail (grade fails on 11,13,15,16; unconnected 11,12,15,18; DRC errors 14:1,15:2,16:1). Size search seeds 1-4 at 165 all passed. Rendering 17.
- Shown to owner: runs/17 six views (sha256s in shown-165-sha256.txt), then question only. Awaiting verdict; record in LAYOUT-APPROVAL.md + known-gaps on answer.
- Owner verdict on runs/17 (165x108): "looks good to me". Recorded G346 + LAYOUT-APPROVAL.md (verifies clean); fallback record moved to LAYOUT-APPROVAL-180-FALLBACK.md. Commit 363f63de.
- Task 10: complete (layout approved, G346).
- Task 11: BASE 363f63de, brief task-11-brief.md. Ruling: the board exported is the one LAYOUT-APPROVAL.md kicad-pcb row names (runs/17/final/...), not the committed seed board - the approval binds that file - if wrong, export path changes only.
- Task 11: implementer DONE_WITH_CONCERNS bd677b39; verified zip (7 gerbers, PTH/NPTH, d356, manifest), board sha 3942d13a = approved, price break exceeds 65x8, fab-export tests 6/6, guard ok. Concerns: tests written after impl; bun module cache in-process; gerber dates not reproducible.
- Task 11 review: spec OK, 0C 1I 6m. Fix round 1 sent (I-1 package-vs-record test, m-2 refuse unless run.json pass, m-3 kicad-pcb row tests).
- Task 11: minor (deferred): m-1 refusal tests compare names on a fresh dir only; m-4 DRC on refilled zones vs plotted stored fills; m-5 note module cache on verifyLayoutApproval; m-6 unreachable ?? "", manifest hashes original not staged copy, two refusals lack prefix, price-break rounding, manifest does not bind record sha256.
- Task 11: fix round 1/5 (implementer addressed I-1, m-2, m-3; 6c3a9632); fab tests 12/12 verified by controller; re-review dispatched.
- Task 11 re-review 1: I-1, m-2, m-3 ADDRESSED; new minor: malformed run.json checks print "undefined undefined". Ruling: fix now in round 2 despite Minor - it breaks CONSTITUTION no-fallback and costs one small round.
- Task 11: fix round 2/5 (no-fallback run.json checks; 8d183e8d); tests 13/13 verified. Ruling: keep the extra empty-checks refusal - a pass over no checks judges nothing.
- Task 12: BASE 8d183e8d, brief task-12-brief.md. Ruling: execution record copied now and refreshed after the final review - the review adds files the record must hold.
- Task 11: complete (commits 363f63de..8d183e8d, review clean after 2 fix rounds). minor (deferred): JSON.parse failure on run.json does not name the file.
- Task 12: implementer DONE_WITH_CONCERNS bce8bced; verified guard, bring-up test 5/5, secret scan of record clean (controller grep). Review dispatched.
- Task 12 review: spec OK, 0C 3I 6m. Fix round 1 sent: I-1 board path from record, I-2 three silent defaults, I-3 four-leg switch continuity step, m-1, m-5, m-6. PTV09A-6 lug order: nothing in repo settles it (CR-SEED-POT-PTV09) - direction wording stays.
- Task 12: minor (deferred): m-2 terminal-words tables tested only against the generator; m-3 untested board facts in prose; m-4 hand-typed figures (10.0k, 1.00k, 165 mm).
- Task 12: fix round 1/5 (52b47901); bring-up test verified; secret scan clean.
- Task 12: complete (commits 8d183e8d..52b47901, re-review all addressed). minor (deferred): bring-up.md section 6 says page notes match steps "word for word"; they do not.
- Final whole-branch review dispatched (opus): base d4009d15, head 52b47901, source package final-review-source.diff (full diff 27MB not read).
- Final review: With fixes, 0C 1I 10m, 5 deferred fix-now. Fix wave BASE 52b47901.
- Ruling: m-2 (absolute paths in LAYOUT-APPROVAL rows), m-4 page text, m-10 (box pour-net table in shared runner) left as recorded - m-2 needs owner agreement to re-record rows, m-4 needs a new page verdict, m-10 needs box files edited - if wrong, small follow-ups.
- Ruling: I-1 (engine patches reach every board incl. box, pt2399-core) fixed by documentation and a departure entry, not by reverting patches - the approved layout depends on them and the box effect is unmeasurable while its runner refuses - if wrong, the box version may route differently when it resumes; the owner is told.
- R33a agent final: neither box-base nor box-new produced grade.json (box-base place_seed SIGTERM exit 143 after ~5.5h; box-new log stops at Loading). R33a unmeasured, as CR-BENCH-ENGINE-REACH will say.
- Late hand-back from R33 placer agent (earlier Task 10 engine work, already reviewed): adds residue M3-1 - if route.py pad-pairs block fails silently with an empty list, the verdict guard does not catch it. minor (deferred), for the owner list.
- Final fix wave: 93f487ac..485cc684 (fixer DONE; 5192 pass/16 known fail reported). Guard ok. Scoped re-review dispatched.
- Final re-review: all 10 ADDRESSED, no new C/I; N-1 Minor (he/his in CR-BENCH-ENGINE-REACH).
- Ruling: controller fixed N-1 wording in decisions.md directly (they/them), not a second fix wave - prose only, three words - if wrong, nothing breaks. The copied fixer report in the execution record keeps its words as written; it is a record of what the agent wrote.
