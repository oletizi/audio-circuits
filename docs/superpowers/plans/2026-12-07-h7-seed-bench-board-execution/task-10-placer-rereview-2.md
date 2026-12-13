Task 10, R33 fix rounds 2 and 3 - scoped re-review 2 (129276ac..4b8daf3e)

Scope:
- re-review 1's Important record finding, and M-a and M-c;
- rulings R33c, R33d and R33e;
- the record's account of run-fix3, and the kept-parts explanation.

Out of scope: I3/R33a. Its pids 14952, 71237 and 71242 were not touched.

Inputs:
- review-129276ac..4b8daf3e.diff (6a00f718, 67d2aed6, d4363bb8, 2c929357, 422988e9, 4b8daf3e);
- the report's "FIX ROUND 2" and "FIX ROUND 3" sections;
- scratchpad/placer-fix/run-fix2/runs/1 and run-fix3/runs/1, with their logs, drc.json and kept-parts.txt;
- upstream b2466d57d, read with `git show` only.

Labels: MEASURED = I ran it or read the figure from a log or artifact; READ = from the code.

Tests, MEASURED:
- Command: bun test tests/krt tests/pcb/route-order.test.ts.
- Result: 57 pass, 0 fail, 251 expect() calls, across 8 files.
- I read the new tests and probes first. Every probe runs with -B into a temp directory. Every older tests/krt test uses a
  temp repo root or a -B probe. `git -C .tools/krt status --short` was identical before and after.

Scratch scripts, read-only: scratchpad/rv-unconn.py (drc.json by net) and scratchpad/rv-kept.py (kept-parts.txt by net
and by finding tail).

=====================================================================================================================
VERDICTS
=====================================================================================================================

SPEC COMPLIANCE: COMPLIANT.
- The re-review 1 record finding, M-a and M-c are fixed.
- R33c, R33d and R33e are each implemented as ruled:
  - R33c uses only the policy-allowed --nets "!" patterns, with no policy edit;
  - R33d is a backport narrower than upstream in what it takes, plus the extra doors it found;
  - R33e takes its width from the floor input with nothing typed.
- Each change is committed with a pin line, the identity is re-recorded, and there are tests.

TASK QUALITY: NEEDS A RECORD FIX. The code is sound. The run-fix3 record misstates the ground cost and leans on HANDS-OFF
lines for nets that in fact ended connected (R2-1, Important).

Findings in this re-review: Critical 0, Important 1, Minor 4.

=====================================================================================================================
1. EARLIER FINDINGS
=====================================================================================================================

Re-review 1, R1 (the run-fix1 routed half): FIXED.

The paragraph is rewritten (decisions.md, "FIX ROUND 1 PROOF RUN, ROUTED HALF (corrected ...)") and now:
- states drc-routed FAILED on 28;
- gives the per-net breakdown, 16 on /3V3_CODEC;
- names the four nets the second pass broke;
- adds /VINL to the open list;
- says plainly that fewer open pad pairs did not mean better codec routing.

CR-BENCH-ROUTE-ORDER's false clause ("route.py skips a net already routed") is shown STRUCK, with the reason. It is not
silently replaced.

M-a (refusal surfaced as a traceback): FIXED.
- How it works (READ):
  - cap_farads raises UnreadableCapValue, a ValueError subclass.
  - place_seed catches only that class around seed_from_intent, prints one line "place_seed: REFUSED: <message>" and exits
    2, writing nothing.
  - run-stage.seedPlacement returns {refused, step} only when no board was written AND that line is present; any other
    failure to write still throws.
  - run-layout records it as stoppedAt "place-seed: REFUSED: ..." and runs nothing after.
- This is a stop, not a fallback.
- Tests:
  - placer-patches: exit 2, the line, no "Traceback";
  - route-order.test.ts: seedRefusalOf reads the line, and a traceback is not a refusal.

M-c (duplicate stderr write): FIXED.

M-b: parked by the controller. Not re-judged.

=====================================================================================================================
2. R33c, R33d, R33e
=====================================================================================================================

R33c: the second pass excludes the nets the first pass fully connected.

Correct and narrow (READ, tools/pcb/route-order.ts firstPassVerdict / secondPassNets; run-layout.ts):
- The second pass's --nets is "*" plus "!<literal name>" for each first-pass net the first pass connected.
- --nets is placement-policy.json route.allowed, and every argv still goes through checkArgv. No policy edit.
- A first-pass net the first pass left open stays in the second pass, by design and as stated.
- A connected net whose name begins with "!" is refused by name rather than escaped ambiguously.

"Fully connected" is read, never typed (MEASURED):
- The input is the LAST JSON_SUMMARY_MIN line of the first pass's own log.
- A net is open if it appears in failed_single, open_single or pad_pairs_open.nets.
- A missing line or a missing list refuses the second pass by name.
- The run-fix1, run-fix2 and run-fix3 first-pass logs all carry those keys.
- pad_pairs_open covers multipoint stragglers as well as single ones (route.py ~3538-3583). /3V3_CODEC appears there in
  run-fix1's main pass.

It works (MEASURED, run-fix3 route.log:6356): the IMPROVEMENT GATE's "lost" list is empty, where it was 6 in run-final, 4
in run-fix1 and 3 in run-fix2.

Minor M2-1, below, is about what the verdict does not read.

R33d: hands-off nets are never ripped (route-hands-off.patch). Compared with upstream b2466d57d (git show).

What the patch takes from upstream:
- the repair_planes hands_off_nets parameter, joined into the never-rip set with the same print;
- the board stash (`pcb_data._hands_off_names`) that a sub-run sharing the board reads back;
- both finalize legs passing hands_off_nets;
- the pre-existing-candidacy skip.

What it leaves out:
- #1620, other poured nets in the never-rip set. Not this ruling's.
- protected_nets.negated_net_names / stash_hands_off as functions. The same logic is inlined in batch_route, using the
  same split_net_patterns / net_pattern_matches, so an active-low literal such as "!RESET" is still not a negation.
- the RUN_LEDGERS entry. There is no RUN_LEDGERS at v0.21.3 (grep).

What it adds beyond upstream, each tied to a door found in testing or to a name requirement:
- the reconcile sub-runs get the set explicitly;
- the reconcile hint filter skips hands-off names, because it filtered the EXPANDED list, in which no "!" survives;
- an exact --rip-existing-nets match on a hands-off net is not taken, and is printed;
- the HANDS-OFF lines, both the repair-planes pad line and the routing_diagnostics wall line. Upstream only lets the tap
  fail.

These additions are reasonable. The --rip-existing-nets refusal is stricter than upstream, and only bites when a caller
both excludes and asks to rip the same net. As narrow as the found doors allow.

Tests fail unpatched:
- The probe asserts XRING is not ripped, keeps all of its segments, and that a "HANDS-OFF: /GND is walled in by
  hands-off net(s) XRING" line appears.
- Unpatched, the implementer measured the join sub-run ripping XRING (5 of 7 segments kept), and the HANDS-OFF line
  cannot exist there.
- The assertions are behavioural: segment counts on the written board. I did not re-run the unpatched engine.

Named when left open: a pad left untapped behind hands-off copper gets a HANDS-OFF pad line, and a blocked route gets a
wall line. Both are useful. Both are mid-run diagnostics, NOT a list of what ended open (see R2-1 and M2-2).

R33e: the via-to-pad bridge never goes below the floor (via-pad-bridge-floor.patch).

READ:
- The width is the config's track_width when it has one.
- Otherwise it is fab_floors(n_copper)['track_width'], the active tier's NOMINAL track. Under --fab-overrides that is
  the installed override, 0.25 on both h7 boards; on a 2-layer board with no overrides it is 0.127, as before.
- A board with no copper layers raises, naming why.
- A bridge whose width (min of that, the pad, and the via) is below fab_floor_for_param('track_width') is not laid, and
  "Via->pad bridge NOT laid: ... below the fab track floor" is printed.

Is the "or 0.127" replacement free of a forbidden fallback? Yes, for the width:
- `getattr(config, 'track_width', 0) or fab_floors(...)['track_width']` chooses between two floor-derived inputs, the
  caller's config and the installed tier/overrides.
- No number is typed.
- The R33e ruling names this source.

One residue, Minor M2-3: `_vp_floor = fab_floor_for_param('track_width', n) or 0.0`.

Tests (MEASURED by the implementer as failing unpatched; READ here):
- close_soft_joints is the engine's own function, called under set_default_fab_tier with a 0.25 track.
- A 1.0 mm pad gets [0.25].
- A 0.2 mm pad gets [] plus the named line.
- Unpatched, both got 0.127, which these assertions would fail.

MEASURED effect: run-fix3 routed-survey PASS, and drc-routed has 0 error violations (run-fix2: one 0.127 mm /GND track).

=====================================================================================================================
3. THE RECORD ON RUN-FIX3
=====================================================================================================================

Figures checked, MEASURED from run-fix3 run.json, drc.json and kept-parts.txt:
- verdict fail; stoppedAt null;
- drc-routed FAIL with 0 errors and 11 unconnected items;
- per net: /GND 3, and 1 each on /CODEC_OUT_L, /VOUTL+, /VOUTR+, /VOUTR-, Net-(U16A-+IN_A), Net-(U8-DOUT), Net-(U8-LRCK1)
  and Net-(U8-MD/SDA/DEMP);
- routed-survey PASS; engine-drc PASS;
- engine-connected FAIL; kept-parts FAIL with 69 findings; model-parity-drc FAIL; schematic-parity refused;
- 27 "HANDS-OFF" lines in route.log.

All of these match the record. The record says the verdict is fail, and states the cost: protection leaves some
second-pass nets and a ground tap open. That much is honest.

R2-1 (Important, record). The record misstates the ground cost, and its HANDS-OFF examples are nets that ended connected.

Where: docs/h7-seed-bench/decisions.md, "FIX ROUND 3 PROOF" (422988e9 / 4b8daf3e).

1. Three ground pads are left floating, not one tap, and they are not "one island".
   - The record calls the 48 /GND findings "one /GND island - U8.8, C44.2 and C71.2", and names "the U8.8 ground tap" as
     the cost.
   - MEASURED, kept-parts.txt: U8 pad 8, C44 pad 2 and C71 pad 2 each report "not joined by copper to 159 of the net's 159
     other pad(s)". Each is joined to NO other ground pad, including the other two.
   - They are three isolated pads. The 45 other lines each say "not joined to 3 ... (C71.2, C44.2, U8.8)", and the
     drc.json has 3 separate /GND unconnected items.
   - Compare run-fix2's Q2.1 and Q2.2, which report "158 of 159": they ARE one 2-pad island.
   - route.log:5689-5691 shows all three ending "STILL FLOATING". Only U8.8 gets a HANDS-OFF pad line (route.log:5508).
     C44.2 and C71.2 had vias placed (5500, 5503) and stayed floating.
   - C44 and C71 are decoupling caps (C44 at U10's 3.3 V, C71 at U16), so two decaps' ground terminals are open on this
     board.
   - The record mentions neither. Whether hands-off copper caused those two is not shown either way.

2. The HANDS-OFF lines are not the nets left open, and the record's examples prove it.
   - The record says the 27 lines "name the nets the 23 excluded nets now wall in (e.g. /CODEC_OUT_L, /EXPR_TIP, /POS1)".
     Its cost sentence says protection "leaves some second-pass nets ... open behind them, named".
   - MEASURED: the 27 lines name 21 distinct subjects (20 nets plus the U8.8 pad). Of the 20 nets, 13 are in the run's
     improvement-gate "gained" list, i.e. they ENDED CONNECTED:
     - /EXPR_TIP and /POS1 (two of the record's three examples);
     - /CODEC_DIN, /CODEC_DOUT, /RELAY_EN, /LED2, /EXPR_DETECT;
     - /SEED_AUDIO_IN_R, /SEED_AUDIO_OUT_L, /SEED_AUDIO_OUT_R;
     - Net-(U16B-+IN_B), Net-(U14A-+IN_A).
   - Conversely, Net-(U16A-+IN_A) ended open and has no HANDS-OFF line.
   - Each line's own text ("and stays open where they block it") is a mid-run hint, not an outcome (M2-2).

Failure scenario: a reader takes from the record that protecting the 23 nets costs one ground pad and a handful of nets
named by HANDS-OFF lines. They then:
- miss two floating decap grounds;
- misjudge which nets the protection actually left open;
- weigh R2 or a change to the hands-off policy against the wrong cost.

Settle it:
- name the three floating ground pads, C44.2 and C71.2 included;
- drop "one island" for this run (run-fix2's Q2.1/Q2.2 was one);
- list the final open nets from drc.json rather than from HANDS-OFF lines;
- replace the examples with nets that ended open.

=====================================================================================================================
4. THE KEPT-PARTS EXPLANATION
=====================================================================================================================

Run-fix2 ("48 of 70 are ONE /GND island (Q2.1, Q2.2) reported from each of 46 kept ground pads plus the two"): CORRECT.
MEASURED:
- 46 lines read "2 of the net's 159 other pad(s) (Q2.1, Q2.2)".
- Q2.1 and Q2.2 each read "158 of 159", so they are joined to each other.
- The other 22 lines are on 8 nets, matching the record.
- It is a per-pad counting unit, as stated.

Run-fix3 ("48 of 69 ... one /GND island - U8.8, C44.2 and C71.2, reported from the 45 other kept ground pads"): THE
COUNTING-UNIT POINT IS RIGHT, THE ISLAND IS NOT.
- 45 lines name the same three missing pads, and the three report themselves.
- But the three are separately isolated (R2-1, part 1).
- The other 21 lines are on 8 nets, matching the record.

=====================================================================================================================
MINOR
=====================================================================================================================

M2-1. firstPassVerdict does not read the engine's `terminal_restores_broken`.
- Where: tools/pcb/route-order.ts firstPassVerdict.
- The engine's own CLAUDE.md defines a run's open set as failed_single + open_single + the pad deficit, and says
  terminal_restores entries other than `full` "ship broken".
- JSON_SUMMARY_MIN carries terminal_restores_broken. The verdict ignores it.
- pad_pairs_open only walks failed_single and failed_multipoint stragglers (route.py ~3539-3541), and that whole report
  sits in a `try/except Exception: pad_pairs_open_report = []`.
- Failure scenario: a first-pass net is ripped as a victim and restored as a stub, or the pad-pairs sweep raises. The net
  is then read as connected, made hands-off, and the second pass can never finish it.
- It is empty in every proof run here, and the final DRC would still show the net open. But it would show it unexplained,
  and frozen.
- Fix: read terminal_restores_broken too, and refuse when pad_pairs_open is absent although failures exist.

M2-2. The HANDS-OFF wall line's own wording overclaims.
- Where: route-hands-off.patch, routing_diagnostics.preexisting_blocker_hint.
- "... and stays open where they block it" is printed at a mid-run blockage. 13 of the 20 named nets ended connected in
  run-fix3.
- Something like "is blocked here by" would not assert an outcome the line cannot know.

M2-3. `_vp_floor = fab_floor_for_param('track_width', n) or 0.0`.
- Where: via-pad-bridge-floor.patch.
- If the floor cannot be resolved, this reads it as 0, and the below-floor guard is silently off. That is the kind of
  default the project forbids, in the one guard R33e exists for.
- It is unreachable today ('track_width' is in _PARAM_FLOOR_KEY and in every tier's floor dict, READ). It should raise,
  as the no-copper-layers case beside it already does.

M2-4. No run-ledger reset for the hands-off stash.
- Where: route-hands-off.patch.
- `pcb_data._hands_off_names` is unioned and never cleared. At v0.21.3 there is no RUN_LEDGERS mechanism; upstream
  #1621 registered the name there.
- On a PCBData that persists across runs (the GUI's case), one run's exclusions become the next run's hands-off set.
- Not reachable from this repository's CLI runs, which parse a fresh board per step.
