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
`git log`; this report is copied into the commit, so it cannot carry its own hash).
