Task 10: promote the compact criteria (G345) and prepare the size search from 165 - implementer report

Status: DONE_WITH_CONCERNS

Commits (all pushed to feature/digital-pedal-platform):
- 55313de8 text-angle review fixes m-1, m-3, m-4, m-6
- dc4fb4b3 promote the owner-approved compact criteria into place (+ APPROVAL.md binding table, 3 tests de-literalised)
- 634bfa61 OUTLINE_SIZE provisional at 165 (R37h), committed board rewritten at 165, geometry test
- 849d93db records: APPROVAL.md "Promoted", LAYOUT-APPROVAL.md paragraph, decisions.md CR-BENCH-COMPACT

Instruction check. CLAUDE.md at HEAD (700 lines): passage-by-passage comparison of lines 1-531 (preamble, What this
project is, Who does what, Practices) against my injected copy. I found no disagreement. Headings 531-700 match. This
was a read of the HEAD text set against the injected text, not a byte diff of two files: the injected copy cannot be
written out without retyping it. CONSTITUTION.md was not in my injected context, so I read it at HEAD and had nothing
to diff it against.

1. PROMOTION
- I copied proposed-compact/floorplan-intent.json and placement-rules.json over the board directory's files.
  sha256 after the copy: f3433b6a...2cec and ed449abe...3ebc. Both equal the APPROVAL.md G345 table.
- `bun circuits/h7-seed-bench/layout/drc-rules.ts` reports "matches", so h7-seed-bench.kicad_dru is UNCHANGED
  (39ef9a32...).
- placement-policy.json and route-fab-floor.txt are untouched.

2. RECORDS
- APPROVAL.md binding table:
  - The rows for intent and rules now carry the new hashes. Required: tools/pcb/approval-record.ts verifyApproval
    refuses every run and size search otherwise, and the size-search tests failed until the table was updated.
  - The table must stay exactly `| file | sha256 |` for the parser, so I could not add a column. A paragraph below the
    table says which approval each row rests on: intent and rules on G345; policy and fab floor on G343; kicad_dru on
    G341.
- APPROVAL.md "Promoted" paragraph, under the G345 amendment. It gives:
  - the commit;
  - both files with their sha256s;
  - the kicad_dru sha256, unchanged;
  - that the replaced files are at 1b50009c (the same bytes as at 2dfa51ca, which the amendment cites);
  - the stale sentence at CHANGES.md:106 about JUNCTION_ROTATION.
- LAYOUT-APPROVAL.md: one paragraph after the table. The table and the owner's words are untouched.
  - I ran verifyLayoutApproval on the current tree. It names intent, rules, anchors, keepouts and volumes.
  - Anchors, keepouts and volumes differ because OUTLINE_SIZE moved to 165 (step 4).
  - kicad-dru does not differ.
  - Run in a scratch worktree at e121d403, it named none.
- docs/h7-seed-bench/decisions.md: new section "CR-BENCH-COMPACT (G344, G345)". It covers what was promoted and from
  where, the first fit, the provisional size, and the size search, prepared and not run.

3. REVIEW FINDINGS
- m-1: corrected the run-stage.ts module comment.
- m-4: footprint-orientations.py refuses `textAngle` unless `textUpright` is false. The message says why: keep-upright
  draws the text 180 degrees away, so the angle set would not be the angle drawn. A test covers it.
- m-3: new test tests/pcb/orientation-approved-unchanged.test.ts, with the fixture
  tests/fixtures/pcb/orientation-rules-1b50009c/placement-rules.json. The fixture is the orientations block at
  1b50009c, extracted with git show.
  - On a scratch copy of the committed board, setOrientations with those rules is compared against the script driven
    with the spec the runner sent at 1b50009c (textUpright false, no textAngle).
  - Each of the 16 junctions' silkscreen texts has the same `(at x y angle)` as that old-path output.
  - Each text's position equals its position before the turn.
  - The whole board is equal with uuids masked.
  - Mutation check: I temporarily made the script move each text by 1 um. The test failed, naming the moved positions.
    The mutation is reverted.
  - Limit: "before" is the old script path run today, not a file produced by the code at 1b50009c. The script path
    taken without a textAngle is unchanged since 1b50009c (git diff checked).
- m-6: measure-first-fit.ts and render-intent.ts pass their bodies through withRequiredRotations. I fixed the stale
  comment.
  - render-intent.ts now REQUIRES an output directory argument and refuses its own directory, because intent.png and
    intent.svg there are approved bytes. Before this change it always wrote over them.
- Run results, both before and after the board rewrite:
  - measure-first-fit gives a first fit of 161.2, binding controls_north's north-edge wire-pad run (44.84 needed,
    44.82 available).
  - render-intent, written to scratch, reproduces intent.png (00e80cb8...) and intent.svg (e5be0559...) byte for byte.
  - Side effect: measure-first-fit's "APPROVED intent" section now reads the promoted files, so it prints the same as
    "PROPOSED". Its R18 comparison now starts from the promoted intent: first fit 123.7. Both are stated in the
    script's comment.

4. SIZE SEARCH, PREPARED AND NOT RUN
- I set OUTLINE_SIZE to 165 because the documented procedure says so. Sources:
  - decisions.md R37h;
  - the G341 consequence in APPROVAL.md ("the provisional outline (OUTLINE_SIZE) and the size search's lower bound are
    140", with the board rewritten).
- OUTLINE_SIZE's source cites G345, the first fit of 161.2, and the earlier search's answer of 180.
- The board is rewritten with `make -C drafted/h7-seed-bench/h7-seed-bench pcb-geometry`, as 1749e2be did. A second run
  writes identical bytes.
- The geometry test returns to its provisional form, with nothing typed in:
  - OUTLINE_SIZE equals the first 5 mm step at or above the first fit, computed through
    OUTLINE_SEARCH.bench.lowerBound, the size search CLI's own derivation.
  - size-search.json is still checked as a whole search (monotone, bracketed), with its answer read from the file and
  quoted in the source.
- The lower bound is computed from the committed intent and rules on every launch, so no CLI change is needed.
  - Candidates: 165..405 in 5 mm steps, 49 sizes.
  - Probe order: 405 first, then 280 if 405 passes.
- Command, from the repository root, with /Applications/KiCad/KiCad.app/Contents/MacOS on PATH and the engine stamped
  (`make krt`):
    nohup bun tools/pcb/size-search-cli.ts drafted/h7-seed-bench/h7-seed-bench --seeds 1,2,3,4 --jobs 4 > build/size-search-compact.log 2>&1 &
  - The --jobs value used for the 180 search is not recorded anywhere. 4 runs a size's four seeds at once.
  - build/ is gitignored.
- What the search overwrites:
  - It rewrites size-search.json after every seed.
  - For each size it probes, it deletes and refills size-search-records/<W>x<H>/. Every old record has a different
    identity now, because the intent, the rules, the anchors, keepouts and volumes, and the board's sha256 all changed.
  - Its staging goes under size-search/, which is gitignored. It does not touch runs/.
- The old 180 records stay recoverable at 094c8be4.

5. TESTS
- `bun run typecheck`: clean.
- Full suite with --timeout 60000: 5169 pass, 16 fail. The 16 are exactly the known set:
  - h7-seed-prototype-board (2), -geometry (4), -intent (5), -tall-parts (2);
  - anchors-check "anchors survive the run";
  - run-layout R30;
  - run-layout "declares every role".
- Three bench tests read the old criteria as literals: 0.406, 137.2 / 140, and J23 at 270. They now read centre_west's
  fraction and each junction's rotation from the committed files. No assertion was loosened.

6. GUARDS
- The box diff against 62f46517 was empty before and after every commit.
- The h7-seed-prototype .kicad_pro was never staged.
- Nothing was written to known-gaps.md, size-search.json, size-search-records/, runs/, the policy or the fab floor.
- I ran no search, placer or router.

CONCERNS
1. Stale records will mix with new ones. A search replaces only the records of the sizes it probes. The old search's
   records for 270, 200, 180, 175, 170 and 165 stay in size-search.json unless the new search probes those sizes, and
   the new order starts 405, then 280. The geometry test reads every record as one search, so after the new search it
   may fail, or pass while mixing the verdicts of two searches. The controller should decide before launch whether to
   start from a size-search.json without the old records. They are recoverable at 094c8be4. I did not edit the file,
   per the constraints.
2. render-intent.ts changed its interface: the output directory is now required. This was needed to run it at all
   without overwriting approved bytes.
3. OUTLINE_SIZE = 165 means the size-dependent rows of LAYOUT-APPROVAL.md (anchors, keepouts, volumes) differ as well as
   intent and rules. The brief anticipated only intent, rules and possibly kicad-dru. This is recorded in that file.
4. The first fit's margin is 0.02 mm (controls_north's north-edge run, 44.84 against 44.82 just below 161.2).

FIX ROUND 1 (review task-10-promote-review.md: I-1, I-2; the controller's size-search reset ruling; minors m-1, m-3)

Status: DONE_WITH_CONCERNS

Commits (pushed):
- e88863bb: `git rm -r` of size-search.json and size-search-records/ (29 files), in a commit of its own. The message says
  the old 180 records are at 094c8be4.
- bef08647: everything else in this round.

I-1 (status texts kept, recorded):
- Command:
  `grep -n 'NOT APPROVED\|NO RUN CAN START\|current runner cannot\|NOT THE FILE ANY RUN READS'`
  on floorplan-intent.json and placement-rules.json. It found:
  - floorplan-intent.json:121 (context.status);
  - placement-rules.json:6 (status);
  - placement-rules.json:63 ("which the current runner cannot produce");
  - placement-rules.json:84 ("WITH THE CURRENT RUNNER NO RUN CAN START").
- Readers checked with two searches over tools/, tests/, circuits/ and lib/ (one also covered
  docs/h7-seed-bench/intent-render/):
  - `grep -rln` for those phrases and for `context.status` / `["status"]`;
  - `grep -rn '["status"]'`.
  The only hits are other files' status fields: digikey-parse, schgen-drawing-trial, size-search.ts's run.json
  checks, and parity-cap.test. Nothing reads either file's status.
- Recorded in APPROVAL.md's "Promoted" paragraph: each text quoted with its file and line, why the bytes are kept, that
  restamping is an owner question not settled here, and that no tool or test reads them.
- decisions.md CR-BENCH-COMPACT has a matching sentence.
- The two criteria files are not edited.

I-2:
- circuits/h7-seed-bench/layout/outline-size.ts: the "still in size-search.json until the search is run again" clause is
  gone. The source now says that a search replaces only the sizes it probes, so the record was emptied before the
  search on the compact criteria, and the old records stay at 094c8be4.
- The geometry test text making the opposite claim is replaced along with the test (below).
- decisions.md "What it does NOT do" now ends with "SETTLED BEFORE LAUNCH", citing e88863bb.

Geometry test (tests/circuits/h7-seed-bench-geometry.test.ts):
- With no size-search.json: OUTLINE_SIZE is provisional and equals the search's first step, computed through
  OUTLINE_SEARCH.bench.lowerBound, and its source quotes the first-fit depth.
- With a size-search.json present: the file must be one whole search. Every size is judged on seeds 1-4, none is
  refused, and none is below the first candidate. It must be monotone and bracketed. OUTLINE_SIZE must be its answer
  and not provisional. An empty file throws by name.
- m-3: an answer equal to the first candidate needs no record 5 mm below it; the first fit brackets it.
- Both branches exercised by a scratch script
  (/private/tmp/claude-501/-Users-orion-work-audio-circuits-work-digital-pedal-platform/c729a991-f777-4832-b741-bdd4bc3b0883/scratchpad/probe-branches.sh,
  log probe-branches.log beside it). The file was removed afterwards and `git status` was clean for the board directory.
  - A: the 094c8be4 record put back. Both size-search tests fail: the provisional source is refused, and the size or
    monotone check fails on the stale record.
  - B: a synthetic record with 165 and 405 passing and no 160 record. There is no "not bracketed" throw. It fails only
    on "OUTLINE_SIZE is still provisional", which is what a search answering 165 before OUTLINE_SIZE is set should
    produce.

m-1: the stale "searched outline" comments and title are corrected in zone-fit.test.ts (header, title, comment) and
size-search.test.ts:68.

Commands and output:
- `bun run typecheck`: `$ tsc --noEmit`, clean.
- `bun test --timeout 60000 tests/circuits/h7-seed-bench-geometry.test.ts tests/pcb/size-search.test.ts
  tests/circuits/h7-seed-bench-zone-fit.test.ts tests/pcb/layout-approval.test.ts` (KiCad on PATH): 40 pass, 0 fail,
  40 tests across 4 files.
- Guard, `git diff --quiet 62f46517 HEAD -- circuits/h7-seed-prototype drafted/h7-seed-prototype
  boards/h7-seed-prototype docs/h7-seed-prototype`: empty, before each commit and after.
- `git ls-files drafted/h7-seed-bench/h7-seed-bench | grep -c size-search`: 0.
- The full suite was not re-run in this round.

Not done (minors not in the coordinator's list): m-2 (two parsers for centre_west.x1) and m-4 (realpath in
render-intent's guard).

Concerns:
1. Earlier concern 1 is settled by the reset.
2. The geometry test's searched branch requires OUTLINE_SIZE.source to contain the answer's width, which is a weak
   check of the source. Whoever sets OUTLINE_SIZE after the search should write the per-size results into the source, as
   1749e2be did.
3. The status-text restamp is an open owner question. Until it is asked, an agent reading the board directory first
   meets files that say they are not approved.
4. The search is not run. The command is unchanged.
