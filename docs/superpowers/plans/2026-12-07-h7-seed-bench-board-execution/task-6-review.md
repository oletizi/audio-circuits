Task 6 review: an enclosure-free mechanical profile in the shared tooling (46e7eee3..9d4326ac)

Reviewer: task reviewer (not the implementer). Read: task-6-brief.md, task-6-report.md, the review package diff,
spec "The layout" and rulings 6-8 in docs/superpowers/specs/2026-12-05-h7-seed-bench-board-design.md, plan item 16
(CR-BENCH-PROFILE-SHAPE), and the touched files at HEAD.

Checks I ran myself (each could have failed):
- bun test tests/pcb/mechanical-profile.test.ts tests/pcb/face-check.test.ts: 8 pass, 0 fail, 53 expect() calls.
- bun run typecheck: clean.
- git diff --quiet 62f46517 HEAD -- circuits/h7-seed-prototype drafted/h7-seed-prototype boards/h7-seed-prototype
  docs/h7-seed-prototype: exit 0. The owner's dirty h7-seed-prototype.kicad_pro is still unstaged (git status).
- git show --stat fb0050fc: the golden commit holds only the golden script, NOTES and the two JSON files, no tools/pcb change.
- Diff scan for `as Type`, `any`, `@ts-ignore`: none (only `as const` and import aliases).
- docs/known-gaps.md: not touched.
- Commit messages: no AI attribution.
- Line counts: largest touched file tools/pcb/height-rules.ts at 383; all under 500.

Not re-run (relayed from the implementer, not confirmed by me): full bun test (16 known failures), make check
(3 .vrt failures), the golden script reproducing its files byte for byte, and the h7 box-view SVG cmp.


VERDICT 1: SPEC COMPLIANCE - ✅ (against the brief), with the test gaps under Important below

Interfaces, item by item:
- LayoutData = BoxLayoutData | BenchLayoutData, BenchFrame {thickness, tolerance, fittedFace "top", source}: ✅
  tools/pcb/layout-data.ts. Both/neither refused, naming CR-BENCH-PROFILE-SHAPE: ✅.
- FrameRules / EnclosureRules split from BoxRules; MechanicalProfile; profileRules(data, where): ✅ height-rules.ts.
- heightsFit / volumesClear take the profile: ✅.
- Bench: no face-room finding, detail names "face rooms (no enclosure, G333)": ✅ (height-check.ts notJudged, surfaced
  in run-checks-layout.ts heightsResult and the CLI).
- Bench: pot bodies, lead over body, Seed bottom-side parts, every volume judged in the frame's z: ✅.
- Bench: throughPanel/openFits/referenceFit/hungBoards non-empty refuses with "an enclosure notion under the bench
  profile": ✅, enforced both in layoutCheckInputsFrom and inside heightsFit/volumesClear (tested both ways).
- heights.seed.side required under bench; top-side Seed judged against top-face parts under its plan, no back-plate
  finding: ✅ height-pairs.ts seedFindings.
- partsOnFace(boardPath, refs, "top"): string[] in face-check.ts: ✅.
- layoutChecks: six box checks unchanged under box; bench adds `faces` after volumes: ✅ in code, ❌ untested (I-1).
- inputSet binds `bench-frame` in place of `box`: ✅ (tested).
- renderBoard draws the bench view: ✅ in code; ⚠️ Cannot verify from diff that it renders - no test or run draws it
  (M-4).
- Step 1 golden committed before any code change: ✅ (fb0050fc). Both boards captured with heights, volumes,
  kept-parts and the input set's roles and sha256s: ✅.
- The spec's three named tests and the three refusal tests, plus the face-check test: ✅ present and passing.
- No existing test edited: ✅ (the diff adds tests only).
- RED recorded: ✅ in the report (import-error RED: missing BENCH_INPUT_ROLES export and missing face-check.ts). This
  is the weakest form of RED - it proves the modules were absent, not that any assertion fails against the old
  behaviour - but it satisfies the brief's "run them and expect FAIL".
- Box results unchanged, proven by a test that could fail: ✅. The golden is deep-equal on full finding detail strings
  (3,808 lines for h7, including every face-room finding), so any change to box judgements, figures or wording fails it.


VERDICT 2: TASK QUALITY

Critical: none.

Important

I-1. tools/pcb/run-checks-layout.ts:131-141 (layoutChecks) - the bench check list is untested, and its fallback is
broader than the decision record says.
  - No test anywhere calls layoutChecks (grep of tests/ for layoutChecks: no hits). The brief's interface "layoutChecks
    returns ... under bench: anchors-unmoved, kept-parts, heights, volumes, faces, policy, model-parity-drc" is
    asserted nowhere; the spec's "a bench fixture with no enclosure data passes" test calls heightsResult /
    volumesResult / facesResult directly. If the `bench` flag at :133 regressed, `faces` would vanish from every bench
    run and no test would fail - an omitted check is exactly what Review Focus 4 and the spec's "a check that did not
    run" forbid.
  - Line 133 is `await layout().then((i) => i.profile.kind === "bench", () => false)`. `layout()` is the whole of
    layoutCheckInputs: layout data, model, geometry, population, heights parse, AND requireProfileHeights. So a bench
    board with valid bench data that refuses for any other reason - including the very refusal this task adds
    (a throughPanel entry under bench) - is listed with the box's six checks and no `faces`, though `faces` needs only
    the population and the model. The verdict is still not a pass (the refused checks keep it from passing), so this is
    not a false green; the cost is that the run's record lists the wrong check set and the face findings surface only
    after the heights are fixed.
  - docs/h7-seed-bench/decisions.md reading (b) says "a board whose layout data cannot be read has no profile". The code
    applies it to any failure of the assembled inputs, not only to unreadable layout data. The record understates the
    behaviour.
  - Concrete fix: decide the profile from loadLayoutData alone (it is what tells the profile), and add a test that
    asserts the seven names in order under bench and the six under box (the box half could use the staged pt2399
    config already in box-profile-golden.ts).

I-2. tools/pcb/layout-check-inputs.ts:42 and :47 - two refusals now point at the wrong file. The designator refusal lost
the model path (`config.model`), and the crossBoard "main" refusal now names `${where}`, which is the LAYOUT DATA
module, while the defect it describes (a crossBoard naming no "main") is in the GEOMETRY module. The binding constraint
is that a throw names where to fix it; this one misdirects to a file that cannot hold the fix. The implementer flagged
it (concern 4) as "wording only", but it is a regression in the refusal's teaching content, introduced by moving the
body into layoutCheckInputsFrom. Fix: give layoutCheckInputsFrom a geometry label and a model label (or a `sources`
object) and keep the old messages; the async wrapper already has both from `config`.

I-3. Known defects recorded only in the gitignored report. Concern 3 (tools/pcb/run-checks.ts:264-266, stoppedChecks
lists TASK_9_CHECKS only, so a STOPPED bench run lists no `faces`) and concern 4 (I-2) exist only in
.superpowers/sdd/.../task-6-report.md, which `.gitignore:47` ignores. Project rule (CLAUDE.md "Anything a later
reader would need ... is recorded, committed, in the change that found it"; "a defect you are not fixing goes in a
comment beside the code") is broken: the next task's agent will not find either. On the merits of concern 3: the
stopped verdict is fail regardless (runFailed), so it is cosmetic for the verdict but wrong for the run record a
Task 10 approval binds; it should either be fixed now (stoppedChecks takes the profile kind, or run-layout passes the
bench list) or carried by a comment at run-checks.ts:264 naming Task 10.

Minor

M-1. tools/pcb/input-set.ts:71 - `InputSet.roles` widened from `Record<InputRole, InputEntry>` to
`Record<string, InputEntry>`. With noUncheckedIndexedAccess off (tsconfig.json), `set.roles["box"]` on a bench board
types as InputEntry but is undefined at runtime. Current consumers (run-layout.ts:181, input-set.ts:171, tests) only
spread or iterate, so nothing breaks today. A union `Record<InputRole, InputEntry> | Record<BenchInputRole, InputEntry>`
would keep the keys checked.

M-2. docs/h7-seed-bench/decisions.md, CR-BENCH-PROFILE-SHAPE block - headed "Controller ruling", but carries
implementer-added rules the plan's item 16 does not state: the box profile now refuses a top-side Seed
(requireProfileHeights), and the bench "not judged" list adds "the Seed against the back plate". Both are sensible and
neither changes a box result, but they sit under a controller attribution. Separate them, or mark them as the
implementer's like the two readings below them.

M-3. tests/fixtures/pcb/layout-checks/NOTES.txt (bench section): "No part of the fixture is under either" - so in the
"passes" test the top-side Seed judgement produces no finding at all, and the pass is vacuous for that judgement. The
obstruction test does carry a positive control (R1 fits under the Seed), so the judgement is exercised; noting it so
nobody reads the pass test as covering it. No test covers a bench Seed with side "bottom".

M-4. tools/pcb/box-view.ts (bench branch) and render-board.ts:60-61 - no test and no recorded run draws the bench view.
The box view was proven unchanged (implementer's cmp), but the bench branch (outline-extent framing, the key lines,
the `bench-view` stem) has never produced a picture. The pt2399 fixture has no geometry, so it cannot be drawn there;
Task 7's data is the first chance. CLAUDE.md "look at the output" - say so in Task 7/10 rather than treat it as shown.
Also viewKind and writeBoxView each load the layout data (two loads per render; harmless).

M-5. tools/pcb/run-checks-layout.ts:131-133 - layout inputs are now loaded eagerly before anchors-unmoved, where they
were lazily loaded by kept-parts before. Same results for the golden; only the order of work changes. Falls away with
the I-1 fix.


THE IMPLEMENTER'S CONCERNS, ON THEIR MERITS

1. h7 golden staged with a regenerated model partition and the kicad_pro from git at 62f46517. Sound. The committed
   partition is stale (baseline failure), a refusal would bind no roles, the committed files are only read, the
   owner's dirty kicad_pro is avoided, and NOTES.txt plus the script header record why. The regenerated partition is a
   deterministic function of the frozen model, so the golden is stable. Accept.

2(a). An alternative with no seed-default choice holds every option's parts to the top face. Agree. Each option is
   fitted in some build, ruling 6 says every fitted part on the top face, and the alternative reading would leave the
   button pull-ups unjudged. It also matches keptRefs, which already treats every option's parts as relevant. One
   spec-level gap the controller should see (not this task's defect, since the brief defines the set as seed-default):
   a THROUGH-HOLE part that is in notFitted["seed-default"] but fitted in board-codec escapes the face check. Today the
   codec path is all SMD by codec-footprints.ts, except the codec-path test pads (CODEC_PATH_TEST_PADS in
   circuits/h7-seed-bench/manifest.ts); if those pads are through-hole, ruling 6's "unfitted surface-mount footprints
   may go on either face" does not cover them.

2(b). A board whose layout inputs cannot be assembled gets the box's six checks. Acceptable as a verdict (never a
   pass) but mis-scoped and mis-recorded: see I-1.

3. stoppedChecks omits `faces` for a bench run. Real; verdict unaffected; must be recorded durably or fixed: see I-3.

4. Two refusal messages lost their file pointer. More than wording: one now names the wrong file. See I-2.

5. Top-side Seed uses the body volume's zMin as its PCB face nearest the board. Correct mirror of the box convention,
   and it is stated in seedFindings' doc comment (height-pairs.ts), so it is recorded where Task 7 will meet it. Task 7
   should confirm its real Seed volume follows it; a wrong zMin would show as every part under the Seed exceeding
   (loud), not as a silent pass.


CRITERIA AUTHORSHIP

bench-layout-data.json is test figures, labelled so in NOTES.txt, and judges only the tooling, not a real board's
layout. The faces set definition is from the brief; the two readings are flagged for the controller rather than
adopted silently. No acceptance criterion for the bench board's own layout was authored here.
