# Task 12 report: bring-up notes and the plan's execution record

## Status

DONE_WITH_CONCERNS (concerns below; none blocks the files).

## What was done

- **Created `docs/h7-seed-prototype/bring-up.md`.** Fourteen sections, written for the person building and
  first powering the board: each check says what to do, what to measure and what to expect, with the source
  cited by file and symbol or `CR-SEED-*` ruling. It carries everything the brief lists:
  - shunt positions per configuration (section 2; `MANIFEST`, `SELECTOR_PIN`: pin 1 Seed side, 2 centre, 3
    codec side; J8-J11 audio selectors, J20 USB data links off in both);
  - the USB operating rule, verbatim from the spec lines 277-282 (checked mechanically against the spec text,
    whitespace-normalised);
  - ST-Link as the expected load path (owner quote and spec lines 229-237);
  - the Seed's USB reached from the underside (spec lines 242-250);
  - one fit per control position, the pull-up only with the button (section 3; `CONTROL_FITS`, designators
    per position);
  - trimmer settings for Rev5 and the board codec (sections 9.1, 9.2; see concern 1);
  - the Rev7 calibration procedure, all five of the brief's sub-steps, plus the output-side pin 18/19
    measurement and the recording step that turns `CODEC_PATHS["seed-rev7"]` provisional figures into verified
    ones (section 9.3). The only check Tasks 7/8 reported `open` is Rev7 input pin safety; the procedure covers it.
- **Every one of the sixteen carried items is in bring-up.md, cited**, with an index table (section 14) mapping
  item -> ruling -> section.
- **Every `NOTES` line** (board.ts) is carried: the four `USB_NOTES` lines quoted verbatim (checked by script
  against the constant), the pin 11 line (one of them), and the codec page's population note pointed to by its
  constants (`NOT_FITTED_PARTS`, `CODEC10_SHEET_NOTE`) rather than copied.
- **Created `docs/superpowers/plans/2026-12-01-h7-seed-prototype-schematic-execution/README.md`**, following the
  text-handling and h7-carrier-loopback execution records: says it is not findings, that the `CR-SEED-*` rulings
  in `docs/h7-seed-prototype/decisions.md` bind, lists every task (1-4, 4b, 5-10, 10b, 11, 12) with commit range
  and review outcome, lists the files beside it, and says the review diffs are deliberately absent.
- **Copied the workspace files** into that directory: `plan-path`, `progress.md`, `constraints.md`,
  `task-12-carried.md`, every task brief, report, review and re-review, and `task-11-fix1-report.md`; this report
  is copied too. Not copied: the twenty `review-*.diff` packages. Before copying, every file was grepped for the
  git user's email address and for secret patterns (api key, secret, password, token, private key blocks, ghp_,
  sk-, AKIA, Bearer): no hits, so nothing was withheld. (Paths under the user's home directory do appear in the
  files, as in earlier committed execution records.)

## Verification

- A script (scratchpad `check-bringup.ts`) checked: every designator cited in bring-up.md against `DESIGNATORS`
  (every one matches the intended component id, and every reference in the doc is in the checked table); every `USB_NOTES` line present verbatim; the USB rule verbatim in
  both spec and doc; every `CR-SEED-*` cited is a `###` heading in decisions.md; no control bytes; forbidden
  words: only "good", inside the owner's verbatim quote about the Seed's USB port (not about a drawing).
- `bun run typecheck`: clean.
- `bun test`: 3902 pass, 1 fail, 3903 tests across 344 files; the one failure is the pre-existing
  `tests/stripboard/temp-scratch.test.ts` "every mkdtemp site" (confirmed by running that file alone). This task
  changes only documentation.
- `verify.sh`: 17 PASS.

## Concerns

1. **No trimmer position is held by the model, so none is stated.** The brief asks for "the trimmer settings for
   Rev5 and the board codec, from the model". The model holds each stage's gain law over the travel and the
   level each path must reach, and `levelReach` shows some setting reaches it; it holds no setting. bring-up.md
   says so, gives the target ratio and level the trimmer is set to by measurement (Rev5 input: 0.3707
   jack-to-pin of a 0.2748-0.4580 range; Rev5 output: 7.59 Vp-p at the jack of a 5.01-7.79 range, so near the
   top of travel; all from CR-SEED-AUDIO-IN / -AUDIO-OUT), and notes the trimmers' +/-20 % tolerance makes a dial
   position approximate anyway. **The board codec path has no trimmer** (CR-SEED-AUDIO-IN / -AUDIO-OUT check
   results, "no trimmer"), which bring-up.md states with its two fixed levels. A nominal trim fraction could be
   computed from the model with `stageGain`, but no tool prints one and I did not invent one.
2. **Carried item 8 says "about 70 C ambient"; the ledger ruling says "~70 C coil temperature", and decisions.md
   (CR-SEED-BYPASS) states the shortfall only at an 85 C coil.** bring-up.md follows the ledger (coil temperature,
   about 70 C) and cites both. decisions.md itself never names 70 C; if that figure should bind, it belongs in
   CR-SEED-BYPASS.
3. **Carried item 9 ("VMID_PROTO follower: check for oscillation (T5/T7)")** maps to two recorded items, neither of
   which is literally the VMID follower: T5's is VA_PROTO (the LM2940's output capacitor ESR floor,
   CR-SEED-VA-PROTO bring-up item 2), T7's is the in-loop R_S at the Seed input level stage (Task 7 re-review minor
   b, recorded only in the re-review, not in decisions.md). bring-up.md 6.3 scopes all three: VA_PROTO, VMID_PROTO
   (U3 pin 1) and U5's outputs, and cites the re-review file in the execution record by path.
4. **Carried item 13's "no floor on MIDI OUT loop current"** was closed in Task 9 fix round 1 (`midiLoopCurrentMin`,
   4.68 mA, CR-SEED-MIDI); bring-up.md gives the measurement against 4.68-7.96 mA rather than calling the floor
   missing.
5. **bring-up.md copies some figures** (pop bounds, trim ranges, flyback, overdrive currents, MIDI levels), each
   with its source named, and says the source wins. No test binds bring-up.md to the model, so the copies can go
   stale if a ruling's figures move. The `USB_NOTES` quotes in particular are verbatim copies of a constant; a
   test asserting they match would close that, and was not added (outside the brief's two files).
6. **Part-number designators** (RV5-RV10, SW1-SW6, R83..R98 etc.) are copied from `designators.ts`; verified by
   script at the time of writing, unbound thereafter. `designators.ts` says designators are never regenerated.
7. **Owner-facing instructions not sourced from a figure:** "do not pull the adapter with headphones or a
   sensitive amplifier on the output" (a consequence of the unprevented pop, section 10.3) and "handle the jacks
   with that in mind" (no ESD). Both are advice, not figures.

## Commits

One commit on 8567b7f7, "h7 Seed prototype: bring-up notes and the plan's execution record" (the hash is in
`git log`; this report is copied into the commit, so it cannot carry its own hash). That commit is 080b73d8.

## Fix round 1

Review: `task-12-review.md` (spec PASS; quality CHANGES NEEDED; 1 Important, 8 Minor). All nine were addressed in
`docs/h7-seed-prototype/bring-up.md` and the execution README:

- **I1, fixed.** Section 1 now opens with the rule the builder follows: *a 9-12 V adapter, and never more than
  17 V with a Seed fitted*. It cites contract S-1 (`module-interface.json` `seedExceptions`: VIN rated to 17 V,
  "Seed benches run on 9–12 V supplies only (O-15)"), D1 feeding pin 39 (CR-SEED-POWER-ENTRY), and the spec's
  Decisions table. 12 V is recommended for the full output level. The board's own 26 V figure is last, labelled
  as what the board survives without a Seed and not as a usable input.
- **M1, fixed.** Section 9.3 says "-0.66 V or lower", and that -0.66 V is the first failing corner the check
  reports, not necessarily the worst. Making `pinSafety` report the worst corner would be a code change and is
  left to the controller.
- **M2, fixed.** Section 4.3 now says minimum gain keeps a *small* first signal safe, and that on a Rev7 minimum
  gain alone does not make a full-scale signal safe (pointing to 9.3).
- **M3, fixed without a ruling.** bring-up.md no longer cites the execution record anywhere (grep for
  `execution/`: 0).
  - The R_S stability item cites CR-SEED-AUDIO-IN and CR-SEED-SEED-OVERDRIVE for the facts (R_S inside the
    loop), and states that decisions.md records no stability analysis. The 3.6 MHz figure is dropped, since its
    only source is the re-review.
  - The 70 C coil figure is replaced by M4's sourced ambient figure.
  - If the controller wants either item to bind, it belongs in CR-SEED-BYPASS or CR-SEED-SEED-OVERDRIVE. I did
    not write rulings.
- **M4, fixed.** Section 8.2 cites `docs/h7-platform/power.md:448`: an 85 C coil is "70 °C ambient plus
  self-heating" for the same relay. So in a box at about 70 C the drive is short. Where the shortfall begins is
  said to be in no source, and none is invented.
- **M5, fixed.** "About 1-1.2 dB" now names its two sources: the level stage, 1.04 dB (CR-SEED-VA-PROTO), and
  the common output follower, about 1.2 dB (CR-SEED-AUDIO-OUT). The 9.87 V adapter is labelled as the level
  stage's figure; the follower needs somewhat more, and no source computes how much.
- **M6, fixed by ordering, not ruled.** EC-SEED-BENCH / R-50 (power.md:72-79) limits a Seed bench to 9 V until
  bring-up measures a Seed's VIN current. Section 1 now has a Seed fitted start on 9 V and move to 12 V only
  after section 7.1's measurement. Section 7.1 now takes that measurement on 9 V, including the plug-in surge.
  The doc says R-50's stated reasons are the full design's own (Q_MSW, and its hot-plug bound), and that no
  ruling says whether it applies to this board, so the notes follow it until one does. The index row for item
  12 is updated.
- **M7, fixed.** README: "Tasks 2, 3, 6, 10 and 10b were clean at first review and had no fix round."
- **M8, fixed.** Section 4.2 now has the builder touch all three leads together before the diode test, so a
  charged gate cannot make the part read as wrongly pinned. This is advice, as the review says.
- **README** also: the Task 12 row gives the review outcome, task-N-review now lists 12, and "What is added
  afterwards" says the re-review comes next.
- **Copied again** into the execution directory: `task-12-review.md`, the current `progress.md`, and this
  report. The same email/secret scan was run; its only hit is this report's own description of the scan.

Checks after the fix round are in the hand-back.

Concerns left for the controller:

1. Whether R-50 / EC-SEED-BENCH applies to this board is unruled. The doc follows it, which costs the builder
   nothing but a 9 V first bench.
2. `pinSafety` reports the first failing corner, not the worst one (M1's root).
3. Whether the 70 C coil figure and the R_S stability item should be recorded in decisions.md (M3's root).
