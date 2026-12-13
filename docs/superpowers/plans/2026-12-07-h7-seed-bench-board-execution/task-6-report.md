Task 6 report: an enclosure-free mechanical profile in the shared tooling

STATUS: DONE_WITH_CONCERNS (the concerns are listed at the end; none blocks)

COMMITS (pushed to feature/digital-pedal-platform)
- fb0050fc PCB tooling: box-profile golden results before the bench profile
- 9d4326ac PCB tooling: an enclosure-free mechanical profile and a face check; box results unchanged

FILES
Created:
- tests/pcb/box-profile-golden.ts (the script that writes the golden; also exports the staging helpers the test uses)
- tests/fixtures/pcb/box-profile-golden/{pt2399.json,h7-prototype.json,NOTES.txt}
- tests/fixtures/pcb/layout-checks/bench-layout-data.json (test figures; NOTES.txt in that directory says so)
- tools/pcb/face-check.ts (partsOnFace, facesFitted)
- tests/pcb/mechanical-profile.test.ts, tests/pcb/face-check.test.ts
Modified:
- tools/pcb/layout-data.ts: LayoutData = BoxLayoutData | BenchLayoutData; BenchFrame; both or neither refused (CR-BENCH-PROFILE-SHAPE)
- tools/pcb/height-rules.ts: FrameRules, EnclosureRules, MechanicalProfile, BoxProfile/BenchProfile; boxRules now returns the box
  profile (and refuses an undefined box); benchRules; profileRules(data, where); requireProfileHeights; seed record's optional `side`
- tools/pcb/height-check.ts: heightsFit takes the profile; no face rooms under bench; notJudged(profile)
- tools/pcb/height-pairs.ts: helpers take the frame/profile; seedFindings handles a top-side Seed and gives no back-plate finding on the bench
- tools/pcb/volume-check.ts: volumesClear takes the profile
- tools/pcb/layout-check-inputs.ts: `profile` in place of `box`; new layoutCheckInputsFrom(data, model, where, boards?)
- tools/pcb/run-checks-layout.ts: heightsResult/volumesResult/facesResult exported; bench list adds `faces` after `volumes`
- tools/pcb/input-set.ts: BENCH_INPUT_ROLES with `bench-frame` in `box`'s place; roles typed Record<string, InputEntry>
- tools/pcb/box-view.ts, tools/pcb/render-board.ts: bench view (outline, holes, Seed outline, volumes, courtyards), file bench-view.svg/png
- tests/fixtures/pcb/layout-checks/NOTES.txt, docs/h7-seed-bench/decisions.md (CR-BENCH-PROFILE-SHAPE, plus two implementer readings)

No existing test was edited.

How the existing tests stay unedited and typed: BoxLayoutData declares `bench?: undefined` and BenchLayoutData `box?: undefined`,
so the existing `h7.box` reads type-check as `LayoutBox | undefined`; boxRules accepts that and refuses undefined. boxRules
returns the box MechanicalProfile, so existing calls `heightsFit(board, rules, boxRules(...), ...)`, `potFindings(..., box, ...)`
and `mainFrame(box)` pass the profile unchanged.

RED (before implementation; tests/pcb/mechanical-profile.test.ts and face-check.test.ts)
  SyntaxError: Export named 'BENCH_INPUT_ROLES' not found in module '.../tools/pcb/input-set.ts'.
  error: Cannot find module '../../tools/pcb/face-check.ts' from '.../tests/pcb/face-check.test.ts'
  0 pass, 2 fail, 2 errors. Ran 2 tests across 2 files.

GREEN
  tests/pcb/mechanical-profile.test.ts + face-check.test.ts: 8 pass, 0 fail, 53 expect() calls.
  These include: a bench fixture with no enclosure data passes; a body or access obstruction still fails; the box profile's
  results are unchanged (both boards, deep-equal to the golden); bench-frame bound in box's place; both/neither refused;
  throughPanel/openFits/referenceFit/hungBoards refused under bench (through the inputs and through heightsFit/volumesClear called
  directly); a bench Seed without side refused; a fitted part on B.Cu fails the face check, the unfitted C9 there passes, and the
  bench model's codec U8 (TSSOP-28) is outside the fitted set while J1 is in it.
  tests/pcb (all): 396 pass, 3 fail - the 3 are pre-existing (confirmed failing identically in a worktree at fb0050fc): anchors
  survive the run; R30 seed input locks J1/J2; the h7 prototype's input set declares every role.

Box results unchanged, three ways:
- the golden test (above);
- re-running tests/pcb/box-profile-golden.ts on the new code reproduced both golden files byte for byte (git diff empty);
- the h7 prototype's box-view SVG rendered by the base code (worktree at fb0050fc) and by the new code: cmp identical.

FULL CHECKS
- bun run typecheck: clean.
- bun test: 4973 pass, 16 fail, 4989 tests across 434 files. All 16 are prototype-board tests, the known baseline:
  tests/circuits/h7-seed-prototype-intent.test.ts 5, -geometry.test.ts 4, -board.test.ts 2, -tall-parts.test.ts 2 (stale
  committed board/partition since the pot swap), tests/pcb/anchors-check.test.ts 1 and tests/pcb/run-layout.test.ts 2 (anchor
  poses vs committed board; stale committed model-partition.json). None new.
- make check: only the 3 known .vrt failures (pt2399-core, transistor-preamp-lab, transistor-preamp-loop).

BOX-UNTOUCHED CHECK
  git diff --quiet 62f46517 HEAD -- circuits/h7-seed-prototype drafted/h7-seed-prototype boards/h7-seed-prototype docs/h7-seed-prototype
  exit 0. The owner's dirty h7-seed-prototype.kicad_pro was not touched or staged. drafted/ was not touched.

CONCERNS
1. The h7 golden's input set is taken with the model partition REGENERATED in scratch: the committed
   drafted/h7-seed-prototype/.../model-partition.json is stale against the model (pot swap), so inputSet refuses the committed
   directory outright (a baseline failure). A refusal would hold none of the roles, so the golden stages the kicad_pro from git at
   62f46517 and a regenerated partition; the committed files are only read. The pt2399 input set is staged from git at 46e7eee3.
2. Two readings I took where the plan is silent, recorded in docs/h7-seed-bench/decisions.md under CR-BENCH-PROFILE-SHAPE as
   the implementer's, for the controller to confirm: (a) an alternative with no seed-default choice leaves none of its options
   out of the faces set (every option's parts held to the top face; the other reading would leave button pull-ups unjudged);
   (b) a board whose layout data cannot be read gets the box's six layout checks, refused as before, with no `faces` entry.
3. stoppedChecks (tools/pcb/run-checks.ts, not in my file list) lists TASK_9_CHECKS only, so a STOPPED bench run omits `faces`
   from its refused list. Its verdict is fail regardless. Tasks 10+ may want it listed.
4. Two refusal messages in layoutCheckInputs no longer name the model/geometry module path (they now name the layout data
   source), because the body moved into layoutCheckInputsFrom. Wording only; no test asserts it.
5. The bench Seed's top-side judgement uses the body volume's zMin as the Seed's PCB face nearest the board (mirror of the box's
   zMax). Task 7's real bench Seed volume must follow that convention; the bench test data does.

Fix round 1

STATUS: DONE_WITH_CONCERNS
COMMIT: 435b5699 PCB tooling, bench profile fix round 1: check list by profile, faces in any configuration, stopped runs (pushed)

What changed
- I-1: layoutChecks now gets its check names from layoutCheckNames(config). That function reads the profile from loadLayoutData alone.
  A bench board whose model, geometry or heights refuse still lists faces, refused. Only unreadable layout data falls back to the
  box's six checks. BENCH_LAYOUT_CHECKS is exported. New tests in tests/pcb/layout-checks-profile.test.ts cover:
  - box six, unchanged;
  - bench seven;
  - a bench board with throughPanel still lists faces, refused;
  - unreadable layout data lists six, each refused with the reason.
- I-2: layoutCheckInputsFrom(data, model, sources {layoutData, model}, panel? {geometry, boards}). The designator refusal names the
  model module again, and the missing-"main" refusal names the geometry module. Both are tested.
- I-3: R6, R7, the reading that matches the new code, and the implementer's additions (review M-2: top-side Seed in a box refuses;
  the extra "not judged" text; no-choice alternatives; the bench view drawn only on a scratch board, M-4) are recorded in
  docs/h7-seed-bench/decisions.md. Rulings and implementer additions are kept in separate sections.
- I-4 / R6: facesFitted returns {seedDefault, otherConfigurations, others}: parts fitted in seed-default, and parts fitted only in
  another configuration. fittedOnFace / faceFindings hold:
  - seed-default parts to the top face whatever their mounting;
  - other-configuration parts to the top face when through-hole;
  - other-configuration SMD parts free to sit on either face, by spec ruling 6.
  partsOnFace is kept and holds every listed part.
- R7: stoppedChecks(reason, layout) takes the profile's names. run-layout passes layoutCheckNames(config).

RED, assertion level: a scratch probe test that uses only HEAD (9d4326ac) exports, run with `bun test <scratch>/red-behaviour.test.ts`:
  (fail) R6: C9 (THT, fitted in board-codec) on B.Cu fails      - Expected - 3 / + Received + 1 (no finding)
  (fail) I-1: a bench board whose heights refuse still lists faces
         Received: [ "anchors-unmoved", "kept-parts", "heights", "volumes", "policy", "model-parity-drc" ]
  (fail) R7: a stopped bench run lists faces                    - Expected to contain: "faces"
  0 pass, 3 fail
RED, the committed tests before implementation (`bun test tests/pcb/face-check.test.ts tests/pcb/layout-checks-profile.test.ts`):
  SyntaxError: Export named 'faceFindings' not found in module .../tools/pcb/face-check.ts
  SyntaxError: Export named 'layoutCheckNames' not found in module .../tools/pcb/run-checks-layout.ts
  0 pass, 2 fail, 2 errors

GREEN
- `bun test tests/pcb/face-check.test.ts tests/pcb/layout-checks-profile.test.ts tests/pcb/mechanical-profile.test.ts`:
  14 pass, 0 fail, 83 expect() calls.
- `bun test tests/pcb`: 402 pass, 3 fail. These are the same 3 pre-existing prototype-board failures (anchors survive the run; R30;
  the h7 input set).
- `bun run typecheck`: clean.
- `bun tests/pcb/box-profile-golden.ts` then `git diff --quiet tests/fixtures/pcb/box-profile-golden`: the golden is still byte-identical.
- `git diff --quiet 62f46517 HEAD -- circuits/h7-seed-prototype drafted/h7-seed-prototype boards/h7-seed-prototype docs/h7-seed-prototype`:
  exit 0.
- Full `bun test` and `make check` were not re-run in this round. Only tests/pcb and typecheck were run.

Concerns
1. R6 is applied together with spec ruling 6's exception: a surface-mount part fitted only outside seed-default may sit on either
   face. If R6 is meant to hold every part fitted anywhere, surface-mount included, the exception is one line in
   tools/pcb/face-check.ts to remove. "Surface-mount" is read as "no pad passes through the board", so an SMD footprint with a
   plated mounting hole is held to the top face.
2. Review minors M-1 (InputSet.roles typed Record<string, InputEntry>) and M-3 (no bench Seed side "bottom" test) were not
   addressed. They were not among the four fixes asked for.
