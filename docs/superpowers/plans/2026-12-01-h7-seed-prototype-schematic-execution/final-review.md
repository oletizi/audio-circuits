Final whole-branch review: h7 Seed prototype schematic plan (plan 1 of 2)
=========================================================================

Range: 6e486543..3353254a (40 commits). Branch feature/digital-pedal-platform.
Reviewer did not evaluate any drawing; drawings are the owner's and are approved verbatim
(docs/schematic/verdicts.md). Nothing here is a statement about any page.

Verdict: FIXES NEEDED (one Important, small and mechanical; otherwise ready)
---------------------------------------------------------------------------

Counts: Critical 0, Important 1, Minor 5.

The model integrates cleanly across tasks, the global constraints hold, and every check the
brief named is green. The one Important finding is a safety figure in `decisions.md` (which
binds) that understates a Rev7 codec-pin excursion, because `pinSafety` reports the first
failing corner rather than the worst. That is the controller-parked item, and this review
promotes it.

Checks run by this reviewer
---------------------------

- `bun run typecheck`: exit 0.
- `bun test`: 3902 pass, 1 fail, 3903 tests across 344 files. The only failure is
  `tests/stripboard/temp-scratch.test.ts` ("every mkdtemp site ...", offender
  `schgen-trial/comparator-controls.test.ts`). That predates this branch and is not in the range's diff.
- `PEDALS_REPO=/Users/orion/work/pedals-work/digital-pedal-platform bash docs/superpowers/plans/2026-11-10-digital-pedal-platform-port-execution/verify.sh`:
  exit 0, 17 PASS.
- `bun test tests/circuits/drafted-kicad-round-trip.test.ts`: 20 pass, 0 fail (the h7-seed-prototype entry included).
- `git diff --stat 6e486543 HEAD -- drafted/h7-platform circuits/h7-platform docs/h7-platform`: only
  `circuits/h7-platform/interface-check.ts` (+27/-1) and `circuits/h7-platform/socket-pads.ts` (+13/-1).
  Both are shared-tooling capability additions (the `"prototype"` board kind), and
  `tests/circuits/h7-interface-check.test.ts` adds five tests for them. The module and pedal paths are untouched: the
  new branches are guarded by `board === "prototype"`, and a test asserts module and pedal keep pins 16-19 nc. No
  `drafted/h7-platform` page changed, so every committed h7 page keeps its sha256. `module-interface.json` and
  `docs/h7-platform/decisions.md` are not in the diff.
- `git log 6e486543..HEAD --format=%B`: no Co-Authored-By, Claude-Session, "Generated with" or Anthropic line.
- A static sweep of every `.ts` in the range found these. Every relative import carries `.ts`. Every `.ts` file is under 500 lines;
  `population.ts` is the largest source file at 371. No `any` and no `@ts-ignore`. One `as` cast, in test code (M2). Every non-test `??` is an index
  guard, a test-only analysis default or a string fallback inside an error message. None is a data fallback.
- Scripts that recompute figures, run in the scratchpad:
  - every `pinSafety` corner for Rev7;
  - Rev7's jack-to-header gain at both input loads: 0.45801 at 7 kOhm and at 13 kOhm, so `inputPath`'s
    choice of the 7 kOhm load costs nothing;
  - `overdrivePinCurrent`: 4.98 mA on Rev5, 5.32 mA on Rev7;
  - `railVaBudget().totalA`: 29.07 mA;
  - the bring-up designators against `DESIGNATORS`. All 35 checked agree, among them J1, J2, J8-J11, J17-J20, RV1-RV10, R83, R98,
    R120, D1, D2, U1, U2, U3, U5, U10, U12, U18, U19, C5, C46 and Q1-Q5.
- About 40 figures in `bring-up.md` were grep-checked against `decisions.md`. They agree, apart from the Rev7
  -0.66 V figure (I1).

Important
---------

### I1. `pinSafety` reports the first failing corner, and `decisions.md` states that corner as the swing. The worst Rev7 corner is -1.06 V, not -0.66 V

- **Where:**
  - `circuits/h7-seed-prototype/levels.ts:189-201`: `combine` puts `failures[0]` in the detail;
  - `levels.ts:241-248`: the outcomes are per corner, in `corners()` order;
  - `docs/h7-seed-prototype/decisions.md:783` and `:904`, which bind;
  - `docs/h7-seed-prototype/bring-up.md:360-362`.
- **Evidence (recomputed here):** `pinSafety(inputPath("seed-rev7", "L"), trimSweep(101))` is `open`, and its
  detail quotes "-0.657 to 2.457 V (bias 0.900 V)". That is the corner with `headerToCodecGain` low (0.8912) and the bias low
  (0.90 V). The other failing corner, with `headerToCodecGain` high (1.1220) and the bias at 0.90 V, swings
  **-1.060 to 2.860 V**. The four corners, at the trim's highest gain 0.4580:
  - gain 0.8912, bias 0.90 V: -0.657 to 2.457 V (fails);
  - gain 0.8912, bias 2.40 V: 0.843 to 3.957 V (passes);
  - gain 1.1220, bias 0.90 V: -1.060 to 2.860 V (fails);
  - gain 1.1220, bias 2.40 V: 0.440 to 4.360 V (passes).
- **Why it matters:** `decisions.md` binds (the execution README says so). It says, without a hedge, *"at the bias's
  0.90 V bound and full trim the pin swings to -0.66 V"* (line 783) and *"the pin would swing to -0.66 V"* (line 904).
  At that same bias bound and full trim, the provisional figures allow -1.06 V. The record therefore understates
  an absolute-maximum excursion on a Seed pin by 0.4 V, and the understatement comes from the code, not from a
  transcription. `bring-up.md` hedges ("-0.66 V or lower ... not necessarily the worst"), and its calibration
  steps rest on measurement, not on this number, so no builder step is wrong today. But the binding record is
  wrong, and the next reader of `CheckResult.detail` gets the mildest failure, not the worst.
- **Fix:**
  1. In `combine` (`levels.ts`), report the worst failing corner: have each corner return its overshoot past
     `absMax` (for `levelReach`, its distance outside the tolerance) beside the message, and pick the largest.
     Keep "passes at k of n corners".
  2. Add a test in `tests/circuits/h7-seed-prototype-audio-in.test.ts` asserting that the Rev7 detail quotes the -1.060 V bottom.
  3. Correct `decisions.md:783` and `:904` to -1.06 V, say which corner it is (bias 0.90 V, header gain +1 dB), and
     drop the hedge in `bring-up.md:361`.
  This is three small edits and one test.

Minor
-----

### M1. The execution README is stale for Task 12, and two plan-amendment commits are misattributed

- **Where:** `docs/superpowers/plans/2026-12-01-h7-seed-prototype-schematic-execution/README.md`: lines 59, 72, 85-87, and
  the ranges at 49 and 57.
- **Evidence:**
  - The Task 12 row still reads *"spec pass, quality changes needed ... fix round 1 follows `task-12-review.md`"*.
    The "What is added afterwards" paragraph says the re-review is *"added once it has run"*. But `task-12-rereview-1.md`
    is committed (3353254a), and the ledger records "Task 12: complete".
  - The re-review list at line 72, "(1, 4, 4b, 5, 7, 8, 9)", omits 12.
  - `2a978af9` ("Plan 1: Task 4b inserted") falls inside Task 4's range `cc6a49c6..28d31d4a`.
  - `60840b49` ("Task 10b inserted; pin-38 load in the board-codec build ruled") falls in no task's range: Task 10
    ends at `ff358db1` and Task 10b starts *after* `60840b49`.
  - Apart from those two, the table matches `git log`.
  - The README does say it is not findings ("This is not findings. Do not cite it as evidence") and that
    `decisions.md` binds (lines 3-10 and 97), as required.
- **Fix:**
  - Task 12 row: "clean after fix round 1 (6448e515, 80d629c2, 3353254a); re-review 1: all nine addressed, one new minor fixed by the controller".
  - Add 12 to the re-review list.
  - Replace "What is added afterwards" with what was added.
  - Add a note that `2a978af9` and `60840b49` are plan amendments, not task work.

### M2. An `as` cast in test code

- **Where:** `tests/circuits/h7-seed-prototype-power.test.ts:75`, `netOf(link[0] as Component, "a")`.
- **Why:** the global constraint is "no `as` casts", with no exemption for tests. The line before it already asserts
  `link.length === 1`, so the cast is not needed for safety. It is only there to satisfy `noUncheckedIndexedAccess`.
- **Fix:** `const [only] = link; if (only === undefined) throw new Error("no 0 ohm link to " + branch)`, then use
  `netOf(only, "a")`.

### M3. Seed pin 21 (VREF_A) is unrated on a Seed, and its load is neither budgeted nor carried to bring-up

- **Where:**
  - loads: `circuits/h7-seed-prototype/blocks/panel.ts:106` (six pot tops), `blocks/io.ts:95, 107, 109, 119`;
  - the contract: `module-interface.json` S-2, *"No published current rating on pin 38 or pin 21 ... the Seed is
    confirmed at first bring-up"*.
- **Evidence:**
  - `pin38.ts` and its test bound pin 38 thoroughly. Pin 21, named in the same exception, has only a reach test
    (`tests/circuits/h7-seed-prototype-panel-io.test.ts:114-118`).
  - `decisions.md:1263` notes the HW_REV divider's 0.15 mA "(S-2: pin 21 is unrated on a Seed too)". No
    figure sums pin 21's load: six fitted pots alone are 6 x 3.3 V / 10 kOhm, about 2 mA, plus the expression ring
    reference, U_EXP and the HW_REV divider.
  - No external-capacitance sum is checked against the contract's 4 uF either.
  - `bring-up.md` has no pin 21 step.
  - The loads are the contract's permitted ones and the current is small, so the risk is low. But S-2 asks for
    confirmation at first bring-up, and this board is the first Seed bring-up.
- **Fix:** add a `pin21Budget()` (worst-case current with all six positions on pots, and the capacitance on VREF_A),
  with a test against the contract's 10 mA / 4 uF figures (architecture.md:227) as the reference. Add a bring-up
  line: measure VREF_A at pin 21 with no load and with every pot fitted, and record the drop.

### M4. `footprintPadKinds` silently ignores pad types it does not know

- **Where:** `lib/kicad/footprint-pads.ts:69-71`.
- **Evidence:** only `thru_hole`, `np_thru_hole` and `smd` are counted. Any other pad type (KiCad's `connect`, for
  example) is dropped without a word. A footprint of only `np_thru_hole` holes plus such pads would be called
  through-hole. No footprint on this board triggers it: the 64-combination population test passes on real files.
  But the through-hole check is a safety gate for anti-goal 3, and a gate that skips what it cannot classify is
  a quiet pass.
- **Fix:** throw on an unrecognised pad type, naming the footprint file and the type. Count `np_thru_hole`
  separately, so that `isThroughHole` requires at least one plated `thru_hole` pad. This also covers the parked Task 1
  minor, "np_thru_hole and mixed tht+smd footprints untested", if a test is added for each.

### M5. `supplies.ts:50` says VA_PROTO's load is "~25 mA"; the model computes 29.07 mA

- **Where:** `circuits/h7-seed-prototype/supplies.ts:50`, against `railVaBudget().totalA` (recomputed: 0.02907 A) and
  `decisions.md:568` ("~29 mA").
- **Why minor:** the argument it supports ("lies under the 100 mA trace") holds either way. It is the parked Task 5
  minor. It is listed because it is a figure in one module restated differently in another, which the brief asked about.
  It is the only such disagreement found.
- **Fix:** change "~25 mA" to "~29 mA (`railVaBudget`)", or drop the figure and cite the function.

Cross-task integration: what was checked and holds
--------------------------------------------------

- **Population.** Task 2's `fittedNetwork` and `populationFindings` are consumed as specified:
  - by Task 10's `MANIFEST` and `AUDIO_PATHS` (`manifest.ts`);
  - by Task 7's and Task 8's analysis networks (`input-paths.ts:44-53` and `output-paths.ts` each carry a
    selectors-only manifest);
  - by the board test.

  The `drivers` addition to `AudioPaths` and the `projectLibraries` parameter are recorded deviations. Each has a
  test: a completeness check of drivers against every op-amp output on a selector net, with its own control, and a
  test that the check refuses without the project library. The selector pin convention (1 Seed, 2 centre, 3 codec)
  is the same in `population.ts:97`, `blocks/audio-in.ts:90`, `blocks/audio-out.ts:104` and `bring-up.md` section 2.
- **Composition.**
  - `board.ts` includes the six codec-path blocks under the prefixes `codecPathParts()` gives. `CODEC_PATH_IDS`
    is derived from the same source, and the test compares it with the board's codec blocks.
  - The one non-identity binding, `adc_drv.IN_FOLLOW_x = CODEC_IN_x`, is asserted (board test, line 73).
    `inputAnalysis` uses the same binding, so the level analysis and the board agree.
- **Interface.**
  - `PROTOTYPE_RESERVED_NETS` is the single source for pins 16-19. It is read by `socketPads("prototype")`,
    `blocks/seed.ts`, `blocks/audio-in.ts:45` and `blocks/audio-out.ts`, and checked by
    `checkInterface(board, "prototype")`.
  - Seed paths end at socket A pads 16-19, and SAI paths at socket B pads 12-15, which are pins 32-35 (asserted).
- **Figures.** Each figure below agrees between the code (recomputed) and `decisions.md`, and between `decisions.md`
  and `bring-up.md`:
  - overdrive currents, 4.98 / 5.32 mA;
  - level-stage ranges, 0.682-1.136 and 1.80-2.80;
  - jack-to-pin ratios, 0.2748-0.4580, and Rev5's target 0.3707;
  - the power-down steps, 5.37 / 4.61 / 3.58 V;
  - flyback, 18.05 V against 18.5 V;
  - the MIDI figures, 3.64, 4.68 and 7.96 mA, 0.562 V and 2.42 V;
  - the relay coil, 2.85 V and 2.80 V against 2.978 V.

Spec coverage (the part plan 1 owns)
------------------------------------

Each requirement has an implementation and a test that could fail:
- the whole board in the model: every component has a footprint and a designator;
- two configurations and no others;
- every Seed-default part through-hole: all 64 control-fit combinations, plus the SMD negative control;
- Seed jack-to-jack paths in both channels;
- PCM3060 jack to SAI pins 32-35 and back;
- no net with two drivers: the both-sides selector control and the two-oscillator control;
- negative controls for an SMD part on the Seed path, a codec footprint on the wrong net, and a manifest id not on
  the board;
- the selectors' DC level, in both configurations at both VA_PROTO limits;
- level reach and pin safety per codec;
- polarity counted and stated in `firmware-notes.md`;
- pins 16-19 as a named departure;
- USB data links off, with each link pin on its own net in the fitted Seed default;
- nothing the Seed default fits on pin 38;
- GND pins 20 and 40 joined;
- HW_REV differs from the full design's;
- the spare header;
- the page notes, bound to the sheets.

Layout, gerbers, the Seed's back-plate clearance and the measured connector positions are plan 2's, as the plan
header says.

Electrical safety a builder meets
---------------------------------

- **Pins 16/17.** Rev5 is bounded by `pinSafety`, which passes. Rev7 is open and carried to `bring-up.md` 5.2 and
  9.3, with the minimum-trim start in 4.3. Overdrive current is bounded by `overdrive.ts` (R_S inside the loop) and
  by the "never past full scale" rule in bring-up section 9. See I1 for the figure.
- **Pins 18/19.** AC-coupled through C_SO with a bleed, so no DC reaches the Seed. These are outputs, not
  overdrive targets.
- **Pin 38.** Designed out in the Seed default (`pin38Findings`, a sweep and a trace). The board codec's U12/C46 on
  pin 38 is ruled and carried to bring-up 5.3.
- **VIN.** S-1's 9-12 V and the 17 V limit lead bring-up section 1, with 9 V first under CR-SEED-BENCH-9V. The surge
  measurement is 7.1. D1/D2 block reverse polarity, and the jack is wired centre negative (`blocks/power.ts:58`).
- **Supply clamping.** The LM2940-12 holds VA_PROTO at or under 12.6 V against the TLC2272's 16 V, and is tested.
  Its dropout current is carried to 6.2.
- **Relay drive.** The coil voltage, the hot shortfall and the flyback margin are computed and carried to 8.1-8.3.
- **MIDI back-feed.** R_TXS bounds the current into an unpowered V_MIDI at 3.64 mA (11). The rail voltage that
  current produces is stated as not computed.
- **USB.** The links are off by default and modelled so. The operating rule and the cross-shunt hazard are printed
  on the io page and carried to bring-up 7. Pin 11 drives nothing (asserted).
- **Not covered.** Pin 21 (M3).

Parked minors: promotions
-------------------------

- **Promote: the controller-parked `pinSafety` first-corner item.** This is I1. It is promoted because the binding
  record states the mild corner as the swing, and the fix is cheap.
- **Promote (optional, cheap, documentation only): the Task 5 VA_PROTO "~25 mA".** This is M5. It is the one
  cross-module figure disagreement found.
- **Fold into M4 if M4 is taken: the Task 1 "np_thru_hole and mixed tht+smd footprints untested" minor.**
- **Keep parked: all the others.** Each is either test-internal, already covered by a board-level test, or its
  consequence is carried to the bring-up notes:
  - the Task 2 driver-list items: covered by the board's completeness test and its control;
  - Task 3's socket-pads to checker dependency: architectural, harmless;
  - the Task 4 and 4b wording items;
  - the Task 7 and 8 margin notes: carried to bring-up;
  - the Task 9 HC125 interpolation: carried to bring-up 11;
  - the Task 10 test-fallback items;
  - the Task 10b items. On the Task 10b item "panel.ts:32 comment says AO3400A": the comment reads "the TN0702N3-G
    ... for the AO3400A", which names the full-design part being substituted. It is accurate, not stale.
