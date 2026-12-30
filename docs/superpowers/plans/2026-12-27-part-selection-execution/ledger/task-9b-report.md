# Task 9b report (proposer): requirements for pt2399-core and transistor-preamp-staged

Status: DONE. The proposal is committed and pushed. The review, the review records and the verdict files are the
reviewer's step, so none were written here.

Commit: 2d5aca07 on feature/digital-pedal-platform (pushed).

## What changed

- `circuits/pt2399-core/pt2399-core.ts`: a `bomRequirements` export, a local `role()` helper and two citation
  constants, placed after `BOM_RAIL`, plus two type imports. 24 positions. Nothing else in the module changed.
- `circuits/transistor-preamp/staged-board.ts`: a `bomRequirements` export, small helpers and path constants,
  appended, plus two type imports. 30 positions. The file is 456 lines.
- `tests/bom/board-requirements.test.ts`: `derive()` now follows `evaluate()` in `tools/bom/run.ts`:
  - it reads conditions from the circuit module when `perfboard.json` names no `bomConditions` module;
  - it uses `resistorDissipation` (the simulated arm) when no rail bound is declared.

  There are new describes for the two boards: full coverage, exact position keys, operating conditions and no
  couplings. There are also spot checks of the pt2399 filter and integrator roles, the PT2399 envelope, the 2N3904
  envelopes, the panel pot names, and the pot's header becoming a footprint line. No `checkRequirementsReview` was
  added for these two boards.
- `docs/superpowers/plans/2026-12-27-part-selection-execution/proposals/pt2399-and-staged-preamp.md`: the per-board
  tables (designator, id, label, why, constraints), generated from the exports by reading them back through
  `declaredRequirements`.

## Verification

- `bun test tests/bom`: 449 pass, 0 fail. `board-requirements.test.ts` alone gives 18 pass at `--timeout 1000`.
- `bun run typecheck`: clean.
- Both freeze guards exit 0.
- One failure exists elsewhere and predates this change: `tests/kicad/footprint-names.test.ts` ("every swept value
  that is not a KiCad lib id ..."). It fails on a string in `circuits/h7-seed-stack/bom/seed.ts`, last changed in
  2b730988. That commit is not mine and that file was not touched.

## Positions

- **pt2399-core, 24 positions:**
  - `audio-precision`, 15: C6, C8, C9, C11 to C14, R1 to R3, R5 to R8.
  - `audio-coupling`, 3: C7, C10, R4.
  - `supply`, 5: C1 to C5.
  - envelope `PT2399`, tier 1, audio path: U1.
  - footprint: J1.
  - No constraints.
- **transistor-preamp-staged, 30 positions:**
  - `audio-precision`, 3: R10, R11, R12.
  - `audio-coupling`, 15: R1 to R9 and C1 to C3, C5 to C9.
  - `supply`, 1: C4.
  - envelope `2N3904`, tier 1, audio path: Q1 to Q3.
  - envelopes `25K linear panel potentiometer` (RV5, RV7) and `1K linear panel potentiometer` (RV6).
  - footprint: J1 to J3.
  - No constraints. The tool declares each pot's 3-pin header as a footprint line itself.

## Key findings

- **The PT2399 datasheet refutes an earlier note in the repository.** I read V1.6, p. 3, in the chipdip copy that
  `docs/parts/sourcing-notes.md:556` names. It makes pins 9-12 the modulator/demodulator integrators, so C13 and C14
  carry the delayed audio. Commit `05e62e0` called all five 100 nF positions "not signal path, so ordinary X7R is
  right". That claim is false for C13 and C14. It stands for C1, C4 and C5: REF is the 1/2 VCC reference, and CC0
  and CC1 are "Current control" pins.
- **No position on either board carries a constraint.** Neither circuit's notes cite a tolerance, dielectric, ESR or
  voltage that a part must meet. The staged design states "5% resistors" for stage 1's bench resolution
  (fixed-stage-one spec :42-44). It also records the operator's decision "Capacitor voltage ratings are not a
  concern for the test boards" (staged spec :42).
- **The panel pot envelopes cannot match yet.** The pot catalog entries carry no `specs.type`, so these tier 1
  envelopes fail at selection until the researcher records a type equal to the envelope's name. The h7 trimmers are
  in the same state.

## Owner questions (plain words; strictest requirement held meanwhile)

1. **Delay board, C13 and C14.** These are the two 0.1 uF capacitors across the delay chip's two internal
   amplifiers (pins 9-10 and 11-12). The chip uses them to turn the audio into its stored form and back. On the board
   you built, did they go in as ordinary small ceramic capacitors, and did the delay sound right with them? Until he
   answers, they are held at `audio-precision`: film or C0G, within 5 %.
2. **Staged preamp, the three panel pots.** The circuit fixes only their value and linear track. The knobs on the
   order are bored for a 6.35 mm (1/4 in) solid round shaft. Should the pots be held to that shaft? Until he answers,
   the envelope names the element and taper only. The envelope vocabulary cannot carry a shaft requirement, and the
   knobs are an extra in bom.json, not a position.

## For the reviewer to look at first (also in the proposal)

- Stage 1's R1 to R3 at `audio-coupling`, not `audio-precision`.
- R11 at `audio-precision`.
- C1 and C7 (the emitter bypasses) at `audio-coupling`.
- C3, C4 and C5 on pt2399 at `supply`, based on the datasheet's pin functions.

## Revision after review (verdict at 4c7093cc)

Commit: 76e54602 (pushed). pt2399-core was approved and `pt2399-core.ts` was not touched. Changed:

- `circuits/transistor-preamp/staged-board.ts`, `bomRequirements` only. Line numbers above it are unchanged, so every
  citation still holds.
- The test assertion for the pot names.
- The proposal.

RV5, RV6 and RV7 changes:

- **Name:** each is now a tier 2 envelope named by element, taper and shaft: `25K linear panel potentiometer,
  6.35 mm solid round shaft`, and the same with `1K`. I chose this over naming the fitted RV16AF part, because that
  would pin the current choice (Settled 2). A pot with another shaft cannot carry this name, so tier 1 stays honest.
- **Parameters:** `shaft-diameter-mm` with min and max 6.35, and `shaft-type` equals `solid round`. Both cite the
  bom.json knob extras, `parts/knob-19mm-set-screw-6.35mm-shaft.json` and `docs/parts/sourcing-notes.md:36`.
- **audioPath:** stays true, with a `no-model` check keyed on the named type. Any other type admitted under tier 2
  needs its own check added, and until then the tool refuses it.

Proposal:

- Owner question 2 (the shaft) is withdrawn.
- Owner question 1 is reworded as directed. C13/C14 stay at audio-precision.
- A "Changes after review" section is added.

Verification:

- `bun test tests/bom`: 450 pass, 0 fail.
- Typecheck is clean.
- Both freeze guards exit 0.

The catalog's pot entries still state no type or shaft parameters, so selection needs the researcher to record them.
