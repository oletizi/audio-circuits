Task 10 bisect: independent review of 2f6c2d91..83e9f8c9 (commit 83e9f8c9)

Verdicts
- SPEC COMPLIANCE: NOT YET. The code meets every binding behaviour requirement. Two Important findings are about records
  and comments: the new ruling points to the wrong lower-bound computation, and two places still describe the old
  ascending/upward-only method as the one in force (supersede means delete).
- TASK QUALITY: APPROVED, with Minor findings.

Counts: Critical 0, Important 2, Minor 5.

What was checked, and how
- Read: the dispatch, G340 (docs/known-gaps.md:5199), the implementer report, the full diff, and these files in full or
  in the relevant part: tools/pcb/outline-bisect.ts, tools/pcb/size-search-bisect.ts, tools/pcb/size-search-cli.ts,
  tools/pcb/size-search.ts (searchOutline, lines ~215-310), tools/pcb/outline-candidates.ts,
  circuits/h7-seed-bench/layout/board-geometry.ts (OUTLINE_SEARCH, lines 137-150),
  circuits/h7-seed-bench/layout/outline-size.ts (header), docs/h7-seed-bench/decisions.md 428-487, plan decision 13
  (docs/superpowers/plans/2026-12-07-h7-seed-bench-board.md:100), and the first lines of size-search-run3-prior.log.
- Ran: `bun test tests/pcb/outline-bisect.test.ts tests/pcb/size-search-bisect.test.ts tests/pcb/size-search.test.ts`
  -> 19 pass, 0 fail, 441 expect() calls (48 s). `bun run typecheck` -> clean.
  `git diff --quiet 62f46517 HEAD -- circuits/h7-seed-prototype drafted/h7-seed-prototype boards/h7-seed-prototype docs/h7-seed-prototype`
  -> exit 0. `git diff --stat 2f6c2d91 83e9f8c9 -- drafted docs/known-gaps.md docs/superpowers/plans` -> empty (no
  approved criteria file, no known-gaps edit, no plan edit). Commit message carries no AI attribution.
- Not run: the size search, any layout run, the full suite. The 8 pour timeouts in the report were not re-examined;
  none of the files they exercise is in this diff.

Requirement by requirement
1. Largest first; exit 3 when no seed passes there. MET. nextProbe returns index count-1 on an empty map
   (outline-bisect.ts:52-55) and `largest-fails` once that index is "fail". The CLI prints every record's seeds with their
   failing checks (size-search-cli.ts, the records loop), then a DONE line saying what fails is not for want of room,
   then exits 3. The driver logs `LARGEST FAILS: ... not for want of room`.
2. Bisection by index. MET. lo = max failing index (-1 if none), hi = min passing index; probe floor((lo+hi)/2); stop at
   hi == 0 or hi - lo == 1; the answer is hi (outline-bisect.ts:23-61). Checked by hand: the first probe is 51, then the
   bracket (-1, 51) is 52 wide, so at most ceil(log2 52) = 6 more, 7 in all. The test asserts the bound, no repeats and
   the exact threshold for every threshold 0..51, and asserts largest-fails separately.
3. A refused size is never a pass or a fail. MET. searchOutline still throws SEARCH STOPPED on a size with no pass and a
   refused seed (size-search.ts ~297-304). The driver records a verdict only after searchOutline returns, and the CLI
   exits 2 on it. sizeVerdict (size-search-bisect.ts:24-29) refuses a record whose asked seeds are not all judged.
4. Resume by identity. MET. searchOutline is unchanged in how it resumes; each size is matched by width/height and
   identity. The driver keeps no state between launches; it replays from probe 1 and each probe reaches searchOutline,
   which resumes judged seeds.
   - Engine or criteria change: every identity differs. Each replayed probe DISCARDs and re-runs, so the sequence is
     recomputed from new evidence. That is correct.
   - Stop mid-size: probes before the stop replay without an engine run (staging only), and the refused seeds of the
     stopped size are run again.
   - Records from the old ascending walk (size-search.json now holds 150x108 and 155x108, all four seeds judged fail,
     and a 160x108 record with no seeds): they are only read if bisection probes those sizes, and then only through the
     identity check. They are never taken as verdicts otherwise, so they cannot corrupt the bracket. See M4.
5. "End to end at at least two sizes" rule. KEPT, in size-search-bisect.ts:60-68 with the same endToEnd predicate. See M1
   for the one case where it is silently unmet. That case was inherited from the old code.
6. No comment or record still states the old order. NOT MET. See I1 and I2.
7. Tests. The driver tests (size-search-bisect.test.ts) run the real searchOutline, staging, approval and input set,
   with only the engine half stubbed, as size-search.test.ts does. So they exercise the real driver path and not just
   the pure function. They can fail: an ascending order fails `calls[0] === "405x108"` and the <= 7 bound, and a broken
   replay fails `again == []`. No-repeat and the probe bound are asserted over every threshold in the pure-function
   test. The CLI itself is not tested (M5).
8. No fallbacks; typing. No `any`, no `as` casts (only `as const` exists, in board-geometry, untouched), no
   @ts-ignore. Relative .ts imports are used. Files are 61, 85, 120 and 310 lines. The refusals in outline-bisect.ts name
   what is wrong and why. There are placeholder values in log text (M2).

Important

I1. The new ruling's lower-bound pointer contradicts what the code computes.
docs/h7-seed-bench/decisions.md:431-432 says the candidates start from "a computed lower bound (150 mm on the committed
board and approved intent; see the implementation note below)". The implementation note below (decisions.md:448-459)
describes a different bound: the courtyard-area bound (lowerBoundAreas/outlineLowerBound, "max(79.60, 43.13) -> 80").
What the CLI actually computes is OUTLINE_SEARCH.bench.lowerBound in
circuits/h7-seed-bench/layout/board-geometry.ts:142-148, which is zone-fit.ts firstFitDepth: 148.3 mm, rounded up to
150. The prior search log's first line confirms that: "lower bound: 16016.400 mm^2 - the approved intent's first fit,
148.3 mm deep". That bound is recorded in CR-BENCH-CRITERIA-FRACTIONS (R18), decisions.md:484-486 ("Task 10's search
starts there"), and in outline-size.ts:9-10 (Task 10 dispatch resolution R-a).
Failure scenario: someone auditing the start of the search follows the ruling's pointer, finds a method that yields
80 mm, and concludes that either the record or the tool is wrong. They may then "correct" the search to start at 80,
which adds 14 candidates, or the figure to 80. The implementer saw the 150/80 disagreement and left it, but the
pointer is the defect, not the figure. Fix: the ruling should cite firstFitDepth / CR-BENCH-CRITERIA-FRACTIONS (R18) /
dispatch resolution R-a as the bound in force. It should say the implementation note's courtyard-area bound (80) is a
weaker necessary condition that the search does not start from. The plan's decision-13 formula is also no longer
what runs, and the ruling should say so rather than imply it.

I2. The old ascending/upward-only method is still stated as the method in force.
- circuits/h7-seed-bench/layout/outline-size.ts:8: "Task 10's size search steps the depth up in 5 mm from a lower bound."
- circuits/h7-seed-bench/layout/outline-size.ts:13-14: "The search only steps UP, so a bound that overstates the minimum
  loses the shortest board without a signal".
- docs/h7-seed-bench/decisions.md:452 (the implementation note): "which the upward-only search cannot recover".
The consequence these lines draw still holds under bisection, because the search never probes below index 0, so an
overstated bound still loses the shortest board. But each line describes the method as stepping up. The dispatch named
only size-search.ts and size-search-cli.ts. The binding requirement is that no comment or record states the old order.
Failure scenario: a reader of outline-size.ts, the module that owns the board's size, is told the search walks up from
the bound. They then reason about cost ("understating costs only extra steps", line 15) as linear in steps, when under
bisection an understated bound costs at most about one probe. They may then argue against tightening or loosening the
bound on false grounds. Fix: reword to "the search never probes below the lower bound" (true under both orders). The
cost of understating becomes at most one extra probe, not "extra steps".

Minor

M1. size-search-bisect.ts:63-68: the two-sizes rule can end unmet with nothing said.
Scenario: 405 passes, the bisection ends with answer 51 (405) because 400 failed, and 400's failing seeds all have a
"stopped: " entry (stopped at an engine step). Then endToEnd counts 1, there is no larger candidate, the loop ends, and
the CLI exits 0 "DONE: the smallest passing candidate is 405x108". Nothing records that the end-to-end rule was not
met. The old CLI had the same silent end, so this is not a regression. But "a skipped check must never look like a
passing one" (CLAUDE.md) asks for a loud line or a refusal here.

M2. Placeholder values instead of refusals.
- size-search-bisect.ts:53: `span` "none".
- size-search-bisect.ts:57 and size-search-cli.ts:112: `sizeKey(... ?? { width: 0, height: 0 })` makes up a 0x0 size.
- size-search-bisect.ts:62, 75 and size-search-cli.ts:108: "?".
- size-search-bisect.ts:80 and 83: runExtra silently returns when the size is missing, and silently drops a missing
  record. In `run` (lines 49 and 52) the same two conditions throw.
All of these are unreachable today, because candidates.length >= 1 is enforced by nextProbe. They are still defaults
where the project wants a throw, and the inconsistency between run and runExtra is the kind that turns live after a
later edit. Scenario: a future change lets runExtra be reached with an index past the list; the rule's extra run is
skipped with no word, which is M1's silence again.

M3. Driver-test coverage of resume is thinner than the requirement text.
tests/pcb/size-search-bisect.test.ts:30-48 checks a relaunch only after a search that finished (zero engine calls). It
does not check a relaunch after SEARCH STOPPED at a later probe. That case would show that the replayed probes cost no
engine call and that the stopped size's refused seed is re-run. The test asserts no repeats, <= 7 probes and the first
probe, but not the exact probe sequence (for threshold 280, by hand: 405, 275, 340, 305, 290, 280). A change that still finds 280 in <= 7 probes in a
different order would pass. The pure-function test covers resume from every cut, but only for thresholds
[0, 1, 17, 30, 51] (outline-bisect.test.ts:42). That is adequate given the function's purity, but it is not "every
threshold".

M4. Old-walk records left in size-search.json are outside the method and unmarked.
The 150x108 and 155x108 records (judged fail) and the seedless 160x108 record stay in the file. The bisection does not
consult them unless it probes those sizes. The CLI's closing listing prints only outcome.records, so the file and the
log will disagree on which sizes were "tried". Scenario: the committed size-search.json at the end of Task 10 shows a
160x108 record with no seeds, and two fails the method never asked for, with nothing saying they belong to the
superseded walk. A later reader takes the file as the search's record. Fix: either note it in the ruling, or have the
CLI list every record in the file and mark which ones this search used.

M5. The CLI's exit paths have no test.
size-search-cli.ts maps found to 0, largest-fails to 3 (with the failing checks printed) and SEARCH STOPPED to 2. No
test checks this, and it was untested before as well. The binding requirement on exit 3 and its message is held only
by reading the code. Scenario: a later edit swaps the order of the `outcome.kind` checks, or prints before the records
loop, and nothing fails.

Not findings (checked and found sound)
- Non-monotone refusal (outline-bisect.ts:35-43). It cannot be triggered by the driver's own probes, because every probe
  lies strictly between lo and hi. It guards only a hand-built or corrupted map. The message names the contradiction
  and why the search does not continue.
- A runExtra size that is refused throws SEARCH STOPPED and exits 2 even though the answer was found. On relaunch the
  verdicts replay and the extra size is re-run. This is the same as before, and consistent with "a refused size stops
  the search".
- searchOutline's PASS log changed to "a passing run" and the SEARCH STOPPED text changed to "move on to another size".
  Both are faithful, and no existing assertion depended on the old wording (size-search.test.ts passes unchanged).

Re-review, fix round 1 (83e9f8c9..a375bd65, commit a375bd65)

Verdicts
- SPEC COMPLIANCE: APPROVED. I1 and I2 are resolved.
- TASK QUALITY: APPROVED. M1, M2, M3 and M5 are resolved. The fix introduced one new Minor finding (N1), which does not
  block. M4 stays with the controller, as directed.

Open: Critical 0, Important 0, Minor 1 (N1).

What was checked
- Read the fix diff in full and the implementer's "Fix round 1" section.
- Ran `bun test tests/pcb/outline-bisect.test.ts tests/pcb/size-search-bisect.test.ts tests/pcb/size-search-exit.test.ts`
  -> 17 pass, 0 fail, 653 expect() calls. `bun run typecheck` -> clean.
- Grepped circuits/h7-seed-bench, tools/pcb and docs/h7-seed-bench for "ascending", "upward-only", "only steps",
  "steps the depth up" and "implementation note".
- I did not run size-search.test.ts or h7-seed-bench-geometry.test.ts. Their test files were not touched.

Finding by finding
- I1 RESOLVED. The ruling at decisions.md:432-437 now names the bound in force: `OUTLINE_SEARCH.bench.lowerBound`,
  firstFitDepth 148.3 rounding to 150, citing R18 and R-a. It says plan decision 13's formula is not what runs, and
  that the 80 mm courtyard bound is a weaker condition the search does not start from. That matches
  board-geometry.ts:142-148 and the prior log. One wording point, not a finding: "firstFitDepth ... times the 108 mm
  panel side, rounded up to the next 5 mm" applies the rounding to an area. The code rounds the depth
  (area / panelSide) in outlineCandidates. The figure 150 is right.
- I2 RESOLVED. outline-size.ts:8 and :13-15 now say the search never probes below its bound, and that understating
  costs "at most about one extra probe". I checked that claim: going from 52 to 66 candidates (an 80 mm start) takes
  ceil(log2) from 6 to 7, so it holds. The "upward-only" sentence in the note is cut. The note's last line says the
  cut was made and why, which is a record of the change, not a statement that the old method is in force. The
  remaining "ascending" hits are fine. outline-bisect.ts:3 and :12 describe the order of the candidate list and the
  old search's assumption. decisions.md:439 and :449 state that the ascending walk was replaced.
- M1 RESOLVED. size-search-bisect.ts:62-66 returns `found-unmet` with a logged `END-TO-END RULE UNMET` line. The CLI
  maps that to exit 4 with its own DONE line. A test drives the real driver to it (a single-candidate list). Exit 4 is
  justified in size-search-exit.ts:4-9 (not 0, which would read as the rule met; not 2, which would mean unfinished),
  and that holds: a relaunch replays to the same outcome. The new code does not change how the extra-size loop handles
  a refusal (SEARCH STOPPED, exit 2), and that is still correct.
- M2 RESOLVED. Every placeholder ("?", "none", the 0x0 size) is gone. `at()` and `sizeAt()` throw, naming the index
  and list length. runExtra is folded into runSize, so there is one path with the same throws, and the silent skips
  are gone. The bracket's lower end now reads "below" when no size has failed, which is accurate because lo is -1.
- M3 RESOLVED. The exact sequence for threshold 280 (405, 275, 340, 305, 290, 280) is asserted in both the pure test
  and the driver test, and it agrees with my hand computation. The pure resume test now covers every threshold 0..51
  at every cut point. A new driver test stops on a refusal at 305, relaunches, and asserts that the second launch
  calls only 305, 290 and 280 (zero engine calls for the replayed probes), and that the answer is 280.
- M5 RESOLVED. The exit mapping is moved to tools/pcb/size-search-exit.ts (62 lines). Its tests cover 0; 3 with the
  "not for want of room" text and the per-seed failing-checks listing; 4; and 2 for both SEARCH STOPPED and other
  errors. They also cover the refusal of an out-of-range answer index. The CLI is now a thin caller, and its
  print-then-exit order (listing, records path, closing) is plain to read.
- Typing and constraints for the touched lines: no `any`, no `as`, no @ts-ignore; relative .ts imports; files are 93
  and 62 lines. The `type BisectOutcome` import from size-search-exit.ts back to size-search-bisect.ts is type-only, so
  it adds no runtime cycle.

New finding

N1 (Minor). A pointer now names a section title that no longer exists.
circuits/h7-seed-bench/layout/outline-size.ts:13 still reads "THE METHOD (CR-BENCH-OUTLINE-SEARCH's implementation
note, docs/h7-seed-bench/decisions.md)". The fix retitled that section "CR-BENCH-OUTLINE-SEARCH, courtyard-area bound".
decisions.md:436 has the same problem with "the implementation note below", though there the section is the next one,
so a reader still lands on it.
Failure scenario: a reader of outline-size.ts searches decisions.md for "implementation note", finds only the ruling's
own sentence, and may conclude the note was deleted. The project's rule on dead pointers (CLAUDE.md, the G282 /
parts.ts:245 paragraph) is that the pointer is what saves the next agent a question. Fix: cite the new title in both
places.
