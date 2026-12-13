Task 10, R33 fix round 4 - scoped re-review 3 (4b8daf3e..e650d828)

Scope:
- re-review 2's R2-1 (the run-fix3 record), M2-1, M2-2 and M2-3;
- M2-4's cost line (parked by the controller);
- the implementer's capped-list refusal added to M2-1.

Out of scope: I3. pids 14952, 71237 and 71242 were not touched.

Inputs:
- review-4b8daf3e..e650d828.diff (e650d828);
- the report's "FIX ROUND 4" section;
- the patched engine in .tools/krt, read only. Its stamp carries route-hands-off@90ef1c98 and via-pad-bridge-floor@9c756bc4,
  the new identity, and the checkout carries the new text;
- py_router/route_summary.py summary_min, read to judge the M2-1 refusals.

Tests, MEASURED: bun test tests/krt tests/pcb/route-order.test.ts gave 59 pass, 0 fail, 256 expect() calls, across 8
files. I had read every tests/krt file and tests/pcb/route-order.test.ts in earlier
rounds, and read this round's changes before running. `git -C .tools/krt status --short` was identical before and after.

CORRECTION TO MY RE-REVIEW 2: I wrote that 13 of the 20 HANDS-OFF-named nets ended connected. The list I gave beside that
figure has 12 names:
- /EXPR_TIP, /POS1, /CODEC_DIN, /CODEC_DOUT, /RELAY_EN, /LED2, /EXPR_DETECT;
- /SEED_AUDIO_IN_R, /SEED_AUDIO_OUT_L, /SEED_AUDIO_OUT_R;
- Net-(U16B-+IN_B), Net-(U14A-+IN_A).

The 13 was my miscount. 12 is right, and the record states 12.

=====================================================================================================================
VERDICTS
=====================================================================================================================

SPEC COMPLIANCE: COMPLIANT.
- R2-1, M2-1, M2-2 and M2-3 are fixed against the criteria re-review 2 stated.
- M2-4's cost line says what the controller asked.
- No approved criteria file is in the diff.

TASK QUALITY: ACCEPTABLE.
- No new defect in code behaviour.
- Two Minor findings: one guard that cannot fire for the failure it names, and one stale parenthetical in the record.

Findings: Critical 0, Important 0, Minor 2.

=====================================================================================================================
EARLIER FINDINGS
=====================================================================================================================

R2-1 (the run-fix3 record): FIXED. In decisions.md's FIX ROUND 3 PROOF paragraph, the record now:
- marks the "one island" statement CORRECTED, with the reason. U8.8, C44.2 and C71.2 are three separately floating
  ground pads, each "not joined to 159 of 159", with three separate DRC items and all three "STILL FLOATING".
- names C44 and C71 as decoupling caps whose ground terminals float.
- says only U8.8 got a HANDS-OFF line, and that what kept C44.2 and C71.2 floating is not shown.
- says the HANDS-OFF lines are mid-run hints and not the nets left open. Of the 20 named nets, 12 ENDED CONNECTED, listed
  by name, which matches my own list.
- says Net-(U16A-+IN_A) ended open with no HANDS-OFF line.
- withdraws /EXPR_TIP and /POS1 as examples.
- lists the nets that ended open from drc.json. The nine, plus the three /GND pads, match my measurement of run-fix3's
  drc.json in re-review 2.
- states the cost in those terms.

The run-fix2 one-island statement is kept, correctly.

M2-1 (verdict ignored terminal_restores_broken): FIXED (READ).
- firstPassVerdict requires terminal_restores_broken as a name list and treats a listed net as open.
- route_summary.summary_min builds that list as the names whose restore outcome is 'full_open' or 'stub', which is what
  the engine documents as "ships broken".
- Test: a /VINL restored broken is read as open, so the second pass may finish it.
- The extra "failures but no pad_pairs_open" refusal is Minor M3-1.

M2-2 (HANDS-OFF wording overclaimed): FIXED.
- The route-blockage line now reads "HANDS-OFF: <net> is blocked here by hands-off net(s) ... (the step's --nets
  excludes them; they are never ripped)", with no outcome claim. The comment says why.
- The checkout's routing_diagnostics.py:543 carries it. The probe test asserts the new text.
- The repair-planes pad line ("left untapped") is printed at the tap's FAILED point and describes that repair's result,
  so it is not an overclaim.

M2-3 (`or 0.0` on the bridge floor): FIXED (READ, checkout pcb_modification.py:591-592).
- `_vp_floor = fab_floor_for_param('track_width', n)`. A None now raises a RuntimeError naming the missing floor and
  saying "it is not read as 0", beside the no-copper-layers raise.
- No default remains in the guard.

M2-4 (parked): the cost line is present in CR-BENCH-ENGINE-HANDS-OFF. It says:
- the stash is never cleared;
- v0.21.3 has no RUN_LEDGERS;
- a PCBData that outlives a run (the GUI's case) would carry one run's exclusions into the next;
- "It cannot be reached from this repository's CLI: every route step parses a fresh board."

That is what the controller asked.

=====================================================================================================================
THE CAPPED-LIST REFUSAL
=====================================================================================================================

Verdict: RIGHT, NAMED, AND NOT A FALLBACK.

Right (READ, route_summary.summary_min):
- JSON_SUMMARY_MIN caps every name list at name_cap 20, with a literal "+N more" marker. This applies to failed_single,
  open_single, pad_pairs_open.nets and terminal_restores_broken.
- A capped list does not name every open net. Reading it as complete would put the unnamed open nets among the
  "connected" and exclude them, freezing them open behind their own partial copper. That is the R33c hazard.
- CAPPED = /^\+\d+ more$/ matches exactly the marker _names emits.
- On the bench the first pass has 29 nets, so the cap is reachable when more than 20 of them fail.

Named: the error says which log, that a name list is capped, and why excluding the unnamed nets would be wrong (R33c).

Not a fallback:
- Nothing is substituted. The second pass is not run, and the throw propagates out of runLayout.
- tools/pcb/size-search.ts:281-283 catches a run that throws and records that seed as verdict "refused", with the
  message. It is never a pass or a fail, and it is re-run on resume.
- It is a stop, visible in the size record.

Unlike M-a's seed refusal, it does not reach a run.json stoppedAt, because no manifest is written for a run that throws.
That matches how the runner treats its other pre-check throws; it is not a finding.

=====================================================================================================================
MINOR
=====================================================================================================================

M3-1. The "failures but no pad_pairs_open" refusal cannot fire for the failure it names.

- Where: tools/pcb/route-order.ts firstPassVerdict, the `else` branch. The decisions.md FIX ROUND 4 paragraph says the
  refusal fires "when the first pass reports failures but no pad_pairs_open.nets list (route.py builds that list in a
  block that can fail silently)".
- Why it cannot fire (READ):
  - route.py's pad-pairs block, on an exception, sets `pad_pairs_open_report = []`.
  - summary_min then always emits `'pad_pairs_open': {'count': len(pairs), 'nets': _names(...)}` from
    `merged.get('pad_pairs_open') or []`.
  - So the silent failure produces a PRESENT, EMPTY list. isStringList accepts it, and the branch, which tests for an
    ABSENT list, is never taken.
- The branch only fires for a summary with no pad_pairs_open key at all, which this engine's summary_min never prints.
- The residual risk is the one M2-1 described:
  - a multipoint straggler is listed only through pad_pairs_open;
  - failed_multipoint is not in the MIN line;
  - multipoint_deficit is component-MST based and "NOT reconcilable" with pad pairs. It read 0 on run-fix1's main pass
    while pad_pairs_open named /3V3_CODEC.
  - So if that block raised, an open multipoint net would be read as connected and frozen.
- Empty in every proof run, and the final DRC would still show the net open.
- Fix options:
  - correct the record and comment to say the guard covers an absent key only;
  - or add a check that does fire, e.g. refuse when `failed` exceeds the number of nets the lists name, or when
    pad_pairs_open.count is 0 while `failed` > len(failed_single);
  - or name the limit in the cost line.

M3-2. A stale parenthetical in the corrected record.

- Where: decisions.md, FIX ROUND 3 PROOF: "12 of those 20 ENDED CONNECTED (...; re-review 2 and the controller give
  13)".
- The disagreement is resolved. The controller's recount is 12, and re-review 2's 13 was a miscount of a 12-name list
  (see the correction above).
- Left as written, a later reader sees an open dispute over a figure that is settled.
- Strike the parenthetical, or replace it with "re-review 2's 13 was a miscount; 12 confirmed".
