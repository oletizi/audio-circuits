Task 10, G341 (bench part spacing is the courtyard): task review of 17250af8..68367d4f

Reviewer: fresh task reviewer, read-only. Inputs: task-10-g341-report.md and review-17250af8..68367d4f.diff, checked
against the tree at HEAD 68367d4f.

VERDICTS
- Spec compliance: FAIL, narrowly. One bench claim of the 2 mm survives (I-1), and the owner-approved render now
  disagrees with the committed criteria (I-2). Everything else G341 asked for is in place and matches R25 / G326 on the
  box. The fix is small: one caption line, a redraw, and putting the page to the owner.
- Code quality: PASS. Minor findings only.

WHAT WAS CHECKED, AND THE RESULT
1. Box version untouched. `git diff --quiet 62f46517 HEAD -- circuits/h7-seed-prototype drafted/h7-seed-prototype
   boards/h7-seed-prototype docs/h7-seed-prototype` exits 0. The owner's uncommitted h7-seed-prototype.kicad_pro is
   still only in the working tree.
2. APPROVAL.md hashes. I computed them with shasum -a 256 at HEAD, and all five match the table
   (APPROVAL.md:28-32):
   - floorplan-intent.json 71f850b8...
   - placement-rules.json b294d8c0...
   - placement-policy.json b49e22de...
   - route-fab-floor.txt 637984b8... (unchanged)
   - h7-seed-bench.kicad_dru 39ef9a32...
   The amendment (APPROVAL.md:95-132) quotes G341 word for word as docs/known-gaps.md:5228 has it, and gives the previous
   hashes. It follows the same pattern as the G339 and G338 amendments.
3. It matches the box board's implementation:
   - min_gap_mm is 0.0 (placement-rules.json:13). The box's is also 0.0.
   - place --clearance must be 0.25, and any other value is forbidden (placement-policy.json:114-116, :131). This
     matches h7-seed-prototype placement-policy.json:106-122.
   - The .kicad_dru carries courtyard_clearance min 0mm at error (h7-seed-bench.kicad_dru:3-7).
   - The amendment is at APPROVAL.md:95-132.
   - The record says G315 still binds other boards (placement-rules.json:15, decisions.md CR-BENCH-PART-SPACING-COURTYARD).
4. Nothing outside G341 was loosened:
   - route-fab-floor.txt and the bench .kicad_pro are unchanged.
   - In the policy, only the place --clearance entries changed, plus texts naming the courtyard rule. The grade's
     forbidden --clearance stays forbidden.
   - The washer rule and the three G339 rules in the .kicad_dru are byte-identical.
   - In the intent, only width.min changed, plus texts. No zone, fraction, block or budget changed.
   - tools/pcb/courtyard-rule.ts is unchanged and still refuses 0 for pt2399-core (tests/pcb/courtyard-rule.test.ts:115).
   - The only callers of minPartGapMm are pt2399-core's (tests/pcb/settled-board.ts:62).
5. Typecheck: `bun run typecheck` is clean.
6. Committed board diff: the only changed lines are the J1, J2 and J19 positions, two mounting-hole positions, the
   Edge.Cuts polygon and the keep-out polygon points. Each moved -10 in x.

FINDINGS

Critical: none.

Important

I-1. The render generator still says "2 mm apart". docs/h7-seed-bench/intent-render/intent.ts:178 writes this caption
on the owner's page: "...starting at ${FIRST_FIT} mm, the first depth at which no zone is too small for the area its
parts need 2 mm apart...". FIRST_FIT is now computed at gap 0 (intent.ts:41). The next redraw would therefore print
139.7 next to a 2 mm claim that G341 removed. This is the one place on the bench that still states the old rule. It
was missed because docs/ was outside the sweep. The fix is to make the caption say what zone-fit now computes, for
example "...the area its parts' courtyards need (G341: courtyards may touch)".

I-2. The owner-approved page now disagrees with the committed criteria, and it has not gone back to the owner.
- APPROVAL.md:7 records renders/intent.png, sha256 551308d0. It still has that hash at HEAD, so it was not redrawn.
- intent.svg still says "150 x 108 mm" and "148.3 mm, the first depth at which no zone is too small for the area" its
  parts need 2 mm apart.
- At HEAD, OUTLINE_SIZE is 140 (outline-size.ts:204), the first fit is 139.7, and the spacing is G341's.
- The zones as fractions are unchanged, so the zones the owner approved still hold. The page's provisional panel and
  its caption no longer describe the committed state.
- The implementer disclosed this (report line 51, APPROVAL.md:132, intent.ts:6-7). Disclosing it does not settle it.
  Under CLAUDE.md "Derived artifacts are regenerated every run", a known-stale render is not left in place.
- Settle it this way: fix I-1, redraw with `bun docs/h7-seed-bench/intent-render/intent.ts`, and send the page to the
  owner per EVALUATING-DRAWINGS.md, with a question only. Record the new sha256 in an APPROVAL.md amendment, or state
  there that the 150 page is superseded and awaiting their look.

I-3. G341 may not be the change the owner was choosing, and this needs to go to the owner with the seed 1
measurement.
- docs/known-gaps.md:5230-5236 records the context. The owner was choosing among four options, one of them "more space
  between the codec parts". They were told "the more-space option changes G315's 2 mm rule, which allows 2.0 only".
  G341 followed.
- The brief's reading is R25's: courtyards may touch, and the placer runs at 0.25. Under it the codec block packs
  TIGHTER. Its extent is 39.7 x 38.3 against 51.7 x 52.8, and seed 1 goes from 4 to 36 unconnected items
  (decisions.md, MEASURED UNDER G341).
- The new policy still forbids any --clearance but 0.25 (placement-policy.json:131). So the "more space" option the
  owner was weighing is still blocked: G341 swapped one exact-value spacing for another.
- The implementation follows the brief, so this is not an implementation defect. It is a possible misreading of what
  the owner asked for. CR-BENCH-PART-SPACING-COURTYARD "COST IF WRONG" covers only "a non-zero gap". It does not say
  that this reading moves the codec block the opposite way from the option under discussion.
- Settle it with an owner question, in plain words, carrying the measurement: under G341 the placer may only set parts
  0.25 apart; seed 1 packs the codec parts tighter and routes worse; was the intent to allow MORE room there? Do not
  start a seed 2-4 or size-search campaign under the new spacing until it is answered.

Minor

M-1. The courtyard test does not tell the custom rule apart from KiCad's built-in check.
- h7-seed-bench.kicad_pro:17 sets the built-in courtyards_overlap to error.
- At min 0, the custom rule enforces nothing beyond that check. drc-rules.ts:9-12 says so itself.
- The G341 test (tests/circuits/h7-seed-bench-drc-rules.test.ts:158-164) would therefore pass with the custom rule
  deleted. Only the byte-equality test (:23-31) binds the rule text.
- The tests say only what they assert ("fail DRC at error"). The drc-rules.ts comment "the test shows it firing" and
  placement-rules.json enforced_by "shows it firing on two overlapping courtyards" claim slightly more than that.
- Fix: say "an overlap fails DRC at error", or assert the rule name if KiCad quotes it.

M-2. DRC's detection floor is coarser than "never overlap". A 0.01 overlap was not reported and a 0.1 overlap was
(decisions.md). So DRC enforces "never overlap" only above some threshold between 0.01 and 0.1, and the placer's 0.25
is the real guard. This is recorded honestly and the test claims nothing finer. It is noted so nobody reads the DRC
rule as exact.

M-3. Two records undercount what moved on the board. The decision entry ("J1, J2 and J19 moved 10 mm west; nothing
else") and the report (line 50) omit that the east mounting holes MH2 and MH3 also moved, from x 145 to x 135
(.kicad_pcb diff). This is a consequence of the outline, but "nothing else" is not accurate.

M-4. board-geometry.ts:144 finds the rules by filename, `path.join(path.dirname(intent), "placement-rules.json")`,
instead of reading the `rules` key that pcb-board.json declares. It works for the committed tree and for the
size-search staging directories, which carry a copy. It is still a second, implicit statement of where the rules file
lives.

M-5. partGapMm (zone-fit.ts:54) is a reader for the approved rules file, but it sits in the zone-fit module.
drc-rules.ts, board-geometry.ts, intent.ts and the USB test import it from there. A small module for reading the
rules, or a home beside mounting-hardware's reader, would fit better. Its refusal is good: it names the field, the file
(`where`) and why there is no default.

M-6. A regex in tests/circuits/h7-seed-bench-zone-fit.test.ts:53 is loose. `/never|not default|rather than default/`
matches only through "rather than default"; "never" does not occur in the message. Use one exact phrase.

M-7. Stale context in two documents:
- docs/superpowers/plans/2026-12-07-h7-seed-bench-board.md:410 still lists "the 2 mm finger spacing (G315)" as a
  requirement on the Task 9 draft. It is a historical brief, but a reader of the plan gets no pointer to G341. A
  one-line note would do.
- APPROVAL.md:34-39 still explains "the first four hashes" as if the table held the original ones. Earlier amendments
  left it the same way.

SCOPE BEYOND THE BRIEF (item 4)
- OUTLINE_SIZE 150 -> 140: REQUIRED. tests/circuits/h7-seed-bench-zone-fit.test.ts:94 asserts
  OUTLINE_SIZE.width == ceil(firstFit / 5) * 5. firstFit reads the gap from the rules, so G341 forces 140. The
  constant is the provisional outline for the criteria render, not an approved figure.
- Committed .kicad_pcb geometry regenerated: REQUIRED for consistency. The board is built from
  BOARD_GEOMETRY_SOURCE (OUTLINE_SIZE). The zone-fit test reads its width from the board's Edge.Cuts for the anchor
  overhang credit. APPROVAL.md does not bind the board file. The change is confined to the outline, the keep-outs, the
  anchors and the east holes (M-3).
- Size-search lower bound 140 (tests/pcb/size-search.test.ts:54-56): REQUIRED. It is computed from the same
  firstFitDepth, and the test pins the computed figure.
- width.min 140.61 -> 80.94 in the approved intent: a re-derivation of a figure the test holds equal to widthFloor.
  It was in scope once the gap changed, and it is re-bound. The consequence is a real semantic change, and it was found
  and tested (h7-seed-bench-intent.test.ts:132-140): the parts' floor is no longer the binding refusal. Depths 85-135
  are now refused by the resolver's "codec_pads is empty or inverted". Nothing is accepted that was refused before. The
  owner should still hear this in the I-2/I-3 message.
- renders/intent.png not redrawn: NOT acceptable as left (I-1, I-2).
- What must go back to the owner: the redrawn intent page (I-2), and the question whether G341's reading serves the
  "more space" option it answered (I-3). The re-bind of the four criteria files under G341 follows the earlier
  amendments' precedent and needs no separate approval, but it should be named in the same message.

QUALITY CHECKLIST
- No `any`, `as Type` casts or @ts-ignore in the added lines. The one added `?? NaN` is in a test, where it can only
  make the test fail.
- Imports are relative .ts paths.
- Every changed file is under 300 lines. The largest are zone-fit.ts (260) and h7-seed-bench-intent.test.ts (244).
- No fallbacks. The gap is read, never typed, and refused when missing or negative, with the reason.
- Refusals name what is missing, where, and why it is not defaulted.
