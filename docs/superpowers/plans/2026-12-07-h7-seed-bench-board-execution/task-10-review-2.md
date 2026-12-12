Task 10 review 2: fix round 4 (R27, R28, the parity cap, --from-placement) and the engine strap patch (R29)

Range: dc89df89..3a9969e3 (8f29012b, cb1af90d, 79e9a8a8, 3a9969e3). Commit 7dc895fe (docs/h7-seed-bench/footprint-question/)
is out of scope and was not reviewed.
Reviewer: independent, read-only. Did not run the full suite, make krt, the size search or a layout run.

VERDICTS

SPEC COMPLIANCE: PASS. Each piece does what its ruling requires.
TASK QUALITY: APPROVED, with Minor findings only.

Counts: Critical 0, Important 0, Minor 9.

WHAT I CHECKED, AND HOW

- Box trees: `git diff --quiet 62f46517 HEAD -- circuits/h7-seed-prototype drafted/h7-seed-prototype boards/h7-seed-prototype
  docs/h7-seed-prototype` exits 0. The working-tree .kicad_pro modification is pre-existing and uncommitted.
- Targeted tests, run here: tests/pcb/pour-read-pads-back.test.ts, tests/pcb/pour.test.ts and tests/krt/ gave 47 pass, 0 fail.
  tests/pcb/run-layout-from-placement.test.ts gave 3 pass, 0 fail. `bun run typecheck` is clean.
- Typing: no `any`, no `as` casts other than one `as const`, no ts-ignore in the changed TS. Imports are relative `.ts`. Every
  changed file is under 500 lines (run-layout.ts 333, acquire.ts 384).
- Live engine tree: .tools/krt HEAD is 749cfa83. Its `git diff` is the committed patch line for line, and the patch's sha256
  (68c8a28d...) is the one in .built-commit and in build/krt/invocations.json.
- Engine code read at the pinned commit: repair_planes' `min_track_width` default is `defaults.REPAIR_MIN_TRACK_WIDTH` (0.2)
  (repair_planes.py:733). `fab_floor_for_param(p, n)` with no tier and no overrides reads the process-wide tier and overrides
  that the CLI sets (fab_tiers.py:96-118), and with overrides the ladder is one hard rung. The two `_rdp_engine(` calls the
  patch edits (route.py:4099, 4185) are the only repair_planes calls in route.py. `defaults` is `routing_defaults`
  (route.py:96).

R27: FAB-KEEPING FLAGS FROM THE POLICY. PASS.
- `fabKeepingFlags` (tools/pcb/run-layout.ts:79-83) reads the board's placement-policy.json through `operationPolicy`. It
  intersects the policy's `required` and `allowed` lists with a class list, `FAB_STANDARD_KEEPING_FLAGS`, which names no
  board. Nothing is hard-coded per board.
- The flag goes only on the two engine argvs: the pour (route_planes.py under `zone-refill`) and the route. It does not go on
  the kicad-cli refill. Both argvs still pass `checkArgv` against the policy, and each step records the addition as a
  deviation naming R27.
- pt2399-core: its policy lists the flag nowhere, so its argv does not change. Tested on the policy, and on a real run's argv
  in run-layout-from-placement.test.ts.
- Box: its policy lists the flag on route (line 145) and zone-refill (line 164) under G327, so box runs now carry it. This is
  the owner's decision applied, as R27 says, and the implementer's report states it. In practice a box run still stops at
  the pour on "GND" against "/GND", so nothing downstream of the pour changes for the box today.

R28: BACK-SIDE PADS. PASS.
- The reader now accepts B.Cu footprints with no unmirroring. It still refuses any other footprint layer
  (pour-read-pads.ts:104-107).
- The claim that KiCad stores a flipped footprint's pad local positions and angles already mirrored is tested against an
  independent reference. pcbnew's GetPosition / GetOrientationDegrees / GetSize (tools/pcb/pad-positions.py) are read from
  the same saved file.
- WOULD THE TEST CATCH A WRONG TRANSFORM? Yes:
  - Its footprints are pad-numbering-asymmetric: TSSOP-28, SSOP-8, SOT-23-3, SOT-23, SOT-23-5. A wrong transform, such as an
    added local mirror or a mis-signed rotation, puts pad N at a different pad's position.
  - The match keys on ref AND number AND position within 1e-6 mm (pour-read-pads-back.test.ts:62), so that pad fails.
  - It asserts four distinct back-side rotations, equal pad counts, more than 40 pads, the angle mod 360 and the size.
  - The flips are made by pcbnew (setOrientations/setSides), so the file under test is in KiCad's own stored form.
  - It ran green here.

Parity cap: SOUND, as the report argues. A capped schematic-parity passes only when model-parity-drc passes, and is refused
otherwise. It never decides a seed alone, and it can pass on a DRC-clean candidate. No change was made, which is correct.

--from-placement: NARROW. PASS.
- It is one optional parameter threaded into `engineHalfOf`, which skips only `seedPlacement` and runs the same
  `routeAndCheck`. It is not a copy of the runner.
- `runLayout` refuses it with more than one seed or with an `engineHalf` (run-layout.ts:318-320).
- The CLI refuses a missing board or more than one seed.
- The record names the source board and its sha256 in the seeding step's place.
- `stageBoard` copies the given board into the run's directory, so the source placement is never written to.

R29: ENGINE PATCH. PASS.
- Minimal: one file, +19 lines. It computes `max(REPAIR_MIN_TRACK_WIDTH, fab track floor)` once and passes it at both
  finalize calls.
- A board without --fab-overrides routes as before: the 2-layer floor is 0.10 and 4-layer 0.0762, so the max is 0.2, which
  equals repair_planes' own default.
- Refuses loudly if it no longer applies:
  - `git reset --hard`, then checkout, then `git apply --check` per patch. A failure throws a teaching message and leaves the
    tree unstamped.
  - A patch missing from disk refuses before any command.
  - Both cases are tested with a fake runner.
- A build without the patch is detectable from the stamp:
  - The stamp is `commit+<basename>@sha256:<digest>` (`buildIdentity`), and `ensureBuilt` compares the whole identity, so a
    bare-commit stamp or an edited patch re-acquires. Tested.
  - `loadEngine` refuses when invocations.json's engineCommit differs from the stamp. The committed invocations.json now
    carries the patched identity, so an unpatched build refuses to run.
- The size search identity changes with it: `sizeIdentity(..., engineCommit)` takes `loadEngine(...).commit`, the stamp
  identity (size-search.ts:242, 254). The search also deletes `runs/<seed>` before each seed (size-search.ts:273), so a
  manifest made under the old engine cannot be read back as a new judgement.
- No upstream issue was filed. The decision is recorded as CR-BENCH-ENGINE-STRAPS.

FINDINGS

Critical: none.
Important: none.

Minor

m-1. The R27 argv wiring has no positive test.
- Where: tools/pcb/run-layout.ts:183-184 and :203-204. tests/pcb/run-layout-from-placement.test.ts:22-31 tests only
  `fabKeepingFlags`' return value, and the from-placement test checks only that pt2399's argv LACKS the flag.
- Failure: someone drops `...pourKeep` or `...routeKeep` from an argv, and every test still passes. The regression does
  surface, loudly but late, as fab-floor-not-relaxed and engine-project-fab-standard failing on a bench run after hours of
  seeding.
- Fix: a stubbed-engine test that asserts the bench policy's argv ends in the flag.

m-2. `fabKeepingFlags` matches `f.flag` exactly, while `argvProblems` splits entries into tokens.
- Where: run-layout.ts:81; policy-flags.ts:59.
- Failure: a policy that lists the flag inside a multi-token entry (the policy format allows "--a --b") passes `checkArgv` but
  is silently NOT appended. The engine then relaxes the project floors with no deviation recorded.
- Fix: use the same tokenisation.

m-3. A runtime failure of the patched code is swallowed by the engine's finalize handler, and the runner does not look for it.
- Where: the patch raises RuntimeError on zero copper layers. That, an ImportError of `fab_tiers` after a future re-pin, or
  any other error inside the patched block is caught at route.py:4579. The handler prints "plane finalize pass FAILED", and
  route.py exits 0.
- Failure: straps are never laid, and the run records "fail" on engine-connected or kept-parts with the cause buried in
  route.log. It is not a false pass, but it is a skipped step that reads as a placement or routing failure.
- Fix: the runner could treat "plane finalize pass FAILED", or the absence of "Plane finalize: strap min width" when krt.pin
  carries the patch, as a refusal of the route step.

m-4. The blast radius is understated.
- Where: CR-BENCH-ENGINE-STRAPS (docs/h7-seed-bench/decisions.md) and the krt.pin comment both say "a board with no
  --fab-overrides routes exactly as before".
- Why it misleads: that is true, but every board this repository routes passes --fab-overrides (policy route.required), and
  every floor file says track_width 0.25. So pt2399-core's and the box's straps also move from 0.2 to 0.25.
- This is the intended correction, but it is not said. A reader comparing an old pt2399 run with a new one would find no
  record of why the strap widths changed.

m-5. R27 and R28 are cited in committed code, but no committed document records them.
- Where: run-layout.ts:69 and pour-read-pads.ts:10 cite "ruling R27/R28". Those resolve only to the gitignored
  .superpowers/.../progress.md. R29 got CR-BENCH-ENGINE-STRAPS; R27 and R28 got no CR entry.
- The R27 consequence for another plan's board (box runs now carry --no-fix-drc-settings under G327) is stated only in the
  gitignored report.
- The plan's execution record is due to be committed at plan end (CLAUDE.md), which mitigates this. Until then the
  citation is a dead pointer for anyone outside this workspace.

m-6. A `--from-placement` run.json is indistinguishable from a seeded one except by reading a step's deviation text.
- Where: run-layout.ts:288-300. LayoutRun has no field for it, and `verdict` can be "pass".
- Failure: run it in a real board directory (not scratch). It writes `runs/<seed>/run.json`. `make pcb-run` then SKIPs that
  seed (run-layout-cli.ts:38), and layout-approval would accept that manifest for a candidate whose placement no seed made.
- Separately, `SearchOptions.run` is typed `RunOptions` and so accepts `fromPlacement`, but `seedInProcess` ignores
  `options.run`. A caller who set it would have it silently dropped. No CLI exposes this.
- Fix: a first-class `fromPlacement` field in LayoutRun, which consumers refuse.

m-7. The patch's tests are textual. Behaviour rests on the proof run.
- Where: tests/krt/acquire-patches.test.ts:131-138 counts two `min_track_width=_strap_w9` lines in the patch text.
- Not covered: whether the patched engine actually lays straps at or above the floor. That is evidenced only by the
  scratch proof run (narrowest /GND 0.25 mm, track_width DRC 0), which is not a re-runnable check.
- Fix: a krt-preflight fixture operation with a ground plane and a 0.25 floor would make it one.

m-8. `loadEngine` trusts the stamp without comparing it to krt.pin's current `buildIdentity`. This predates the patch but now
matters more.
- Where: tools/pcb/engine-invocations.ts:39-60.
- Failure: someone edits the patch file and starts a run or search without `make krt`/`make krt-preflight`. The stamp and
  the committed invocations.json still agree, so the run proceeds on the old patch. It records the old identity, so this
  is detectable afterwards but not refused up front.

m-9. Small items.
- The B.Cu/F.Cu refusal (pour-read-pads.ts:106) says what and why, but not where to fix.
- `git reset --hard` does not remove untracked files. A future patch that ADDS a file would fail `git apply --check` on the
  second acquisition and refuse, loudly but confusingly. `git clean` of that patch's paths, or `git apply --3way`, is the
  remedy if that ever happens.
- The bench placement-policy.json still words the flag entries as "PROPOSED" (lines 154, 173), while
  `proposals_needing_acceptance[0].status` says ACCEPTED. This is a criteria file and is not this round's to edit.

NOT FINDINGS (checked and sound)
- Pour net, R24 and R25 from earlier rounds are untouched by this range.
- The pour test change: the In1.Cu fixture still proves the refusal path exists.
- acquire.ts ordering: identity first, then drop the stamp, clone, reset, checkout (with fetch retry), check and apply each
  patch, cargo, venv, build, library seen, stamp last. That matches the module's stamp-is-written-last invariant.
- The invocations.json diff changes only engineCommit, as `make krt-preflight` regenerates it.
