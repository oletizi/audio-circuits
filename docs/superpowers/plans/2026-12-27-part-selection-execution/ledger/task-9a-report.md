# Task 9a report: the proposer's requirements for the six h7 Seed stack boards

Status: DONE (Step 1 only. No review was written, and `checkRequirementsReview` is not called.)

Commit: 6a961676 "Part selection: proposed requirements for the six h7 Seed stack boards", pushed to
feature/digital-pedal-platform.

## What was written

- `circuits/h7-seed-stack/bom/conditions.ts` holds the shared pieces:
  - `STACK_OPERATING` (0 to 40 C, "low-voltage, low-power, indoor");
  - the constructors `role`, `constrained`, `envelope`, `envelopeWith` and `footprintOnly`;
  - `tlc2272a`, `diode1n4148`, `busPositions` and `stackRequirements`.

  No constructor has default arguments.
- Each of `power.ts`, `audio-in.ts`, `audio-out.ts`, `bypass.ts`, `io.ts` and `seed.ts` in
  `circuits/h7-seed-stack/bom/` now exports `bomRequirements` beside `bomConditions`.
- `tests/bom/board-requirements.test.ts` loads each board the way `evaluate()` in run.ts does:
  1. the circuit module, DESIGNATORS and PIN_NUMBERS;
  2. the bomConditions module, then `declaredBomConditions`;
  3. `railBoundResistorWatts` and `highestRailVolts`.

  It then runs `declaredRequirements` and `deriveRequiredNeeds`. It asserts that the covered component ids equal the
  bought ids (every component not on NO_PART_FOOTPRINTS), and that the position keys equal the bought ids. Spot checks
  cover C1/C_T (2 %, the verbatim analog.md:171 source), c_va_out's ESR window, the coupling, and the LM2940 parameter
  names.
- The proposal is at `docs/superpowers/plans/2026-12-27-part-selection-execution/proposals/h7-seed-stack.md`. Its
  tables were generated from the exports through `declaredRequirements`, so they cannot drift from the code.

Positions per board: power 27, audio-in 40, audio-out 39, bypass 11, io 44, seed 4 (165 in all).

Verification:
- `bun test tests/bom`: 439 pass, 0 fail. The new file passes 8 of 8, also at `--timeout 1000`.
- `bun run typecheck`: clean.
- Both freeze guards exit 0.
- No control bytes in any written file (counted).

## Departures from the brief, for the reviewer and controller

1. **c_va_out: COUT >= 22 uF is not a constraint.** The vocabulary has no capacitance minimum. A 78 % tolerance proxy
   was drafted, then removed: it bound nothing the supply role's 20 % does not, and it put `tol<=78%` in the label. The
   requirement is carried by the fitted 100 uF at 20 % (80 uF or more) and by the coupling's `cout-min-farads`. The
   ESR constraint (0.1 to 1 ohm) is carried, sourced to the power.ts:80-81 SNVS769J p. 15 citation.
2. **C_TIP (io C81) is `control`, with no C0G constraint.** analog.md:335 names C0G with no reason. The position is off
   the audio path, and the spec's "First use" section names it as the expected control case. This is the one dielectric
   the model names that is not carried.
3. **Tolerances named only as the part family are not carried.** This applies to CR-SEED-PASSIVES' 1 %, PWR-10's
   r_vmid_in and USB-01's r_cc1/r_cc2: no figure is computed from them. A 1 % is carried wherever a figure takes it:
   - r_va_load (the 5 mA minimum load);
   - the relay gate divider (architecture.md:266);
   - the VBUS-sense, HW_REV, VMID and VBIAS_OUT dividers.
4. **Footprint positions for the six plain headers** (sel_in x2, sel_out x2, usb_links, j_spare). The plan's wording
   says every connector gets an envelope. The brief allows `footprint` for pin headers, and these headers need nothing
   beyond pins, rows and pitch. The bus sockets and the Seed sockets are envelopes.
5. **The LM2940 envelope has more parameters than the four the brief lists.** It adds `vin-max-volts` (>= 12.6 V) and
   `min-load-amps` (<= 5.131 mA, the load r_va_load guarantees). Every value is read from `supplies.ts`
   (`LM2940_12`, `railVaBudget()`). The three cout-window bounds point the way that makes a substitute's window
   contain the LM2940's.

## Owner question (plain words)

1. The Seed module plugs into two 20-pin sockets on the seed board. The full pedal design picked a low-profile socket
   so the module sits at an exact height in its enclosure. On the stack, does the Seed's height matter, or will any
   standard 0.1-inch 20-pin female socket strip the Seed's pins plug into do? Until he answers, the envelope names the
   Mill-Max 801-43-020-10-012000 only (about 24.54 USD of the order).

## For the controller

- **The catalog's `specs.type` values are order codes** (`1N4148-TAP`, `TLC2272ACP`, `LM2940CT-12`, `SN74HC125N`,
  `H11L1M`, `TN0702N3-G`, `LP0701N3-G`, `BAT43-TAP`, `1N5819RLG`, `MCP6002-I/P`). The trimmers have no type at all.
  Tier 1 matches on `specs.type === named`, and the proposal names devices (1N4148, TLC2272A, LM2940, 74HC125, H11L1,
  TN0702, LP0701, BAT43, 1N5819, MCP6002). Until Task 10 back-fills the types, no existing entry meets these
  envelopes.
- **A 0 ohm link needs a stated tolerance to meet any role.** This affects power R1 to R4, the ZOR-25 links. Every role
  bounds resistor tolerance, and an unstated tolerance is a misfit.
- **The V_MIDI link bound in power.ts takes the MIDI resistors at their 1 % low end** (`RESISTOR_LOW = 0.99`). With
  those resistors at `control` (5 %), the figure is about 4 % low. The link is 0 ohm, so no rating changes, but the
  basis text no longer describes the parts bought. It was not changed here.
- **The op-amps are tier 1.** The model's TLC2272 figures could serve as tier-2 parameters, but nothing in the model
  states the noise or bandwidth the stages need. This is the largest cost lever left closed.
- The HW_REV bands also take TCR 100 ppm/C. The vocabulary has no temperature coefficient.

## Fix round after the review (verdicts at ba9a9496)

Commit: a00bd6dd "Part selection: stack requirements revised after the independent review", pushed.

1. **power U2:** the envelope is now named `LM2940-12`, and it is still tier 2. Three parameters were added:
   `vout-nominal-volts` equals "12", `pinout` equals "IN-GND-OUT" (power.ts:79, SNVS769J p. 3), and
   `dropout-ground-current-amps` <= 0.05 A (supplies.ts:45-54; `vin9vCurrent` :225-234 and `vaProtoMin` :237-240 use
   it). The test now expects the new name and the new parameter names.
2. **audio-in C10/C15:** a volts >= 25 constraint. It is computed in code:
   - `INPUT_LIMIT_V` 12 + VA_MAX_V x 1.01 / 2 + VIO 1.5 mV = 18.37 V.
   - The rating is the next value in tools/bom/ratings.ts `STANDARD_CAPACITOR_VOLTS`, 25 V. If the table has none, the
     module throws.
   - Sources: analog.md:181 and supplies.ts:255-260. The `why` shows the arithmetic against the rail-derived 16 V.
3. **io:** 13 resistors take control plus a 1 % tolerance constraint, each citing its figure:
   - R111: pin21.ts:66/:143 and detectHighRatio;
   - R115: pin21.ts:158;
   - R116, R117: detectHighRatio;
   - R120: midiTxSeries;
   - R121: midiTxSeries :104 and supplies.ts:154;
   - R122: midiGateCurrentMax and midiGateTurnOffS;
   - R123 to R126: midiLoopCurrentMax/Min and midiShortCurrentMax;
   - R128: midiInForwardCurrent;
   - R129: supplies.ts:157 and the V_MIDI link bound.

   The false "no figure rests on its tolerance" text is removed. R127 stays 5 % and cites G382 with the owner's words.
4. **seed J1/J2:** these are now `footprint` positions; the line is a socket-strip. The `why` cites the stack design
   spec :31-36 and heights.ts:113-150. It also records the 801-43's 0.025-0.037 in lead range (decisions.md:207-208),
   because the footprint check does not compare mating. The owner question is withdrawn from the proposal.

The proposal tables were regenerated from the code. A "Changes after review" section was added, and the stale MIDI
note was corrected.

Checks:
- `bun test tests/bom`: 439 pass, 0 fail.
- typecheck is clean.
- Both freeze guards exit 0.

**Shared module:** `circuits/h7-seed-stack/bom/conditions.ts`, `audio-out.ts` and `bypass.ts` are byte-identical to
6a961676 (`git diff 6a961676` on them is empty). The audio-out and bypass requirements and their recorded hashes are
unaffected. The untracked `boards/h7-seed-stack-{audio-out,bypass}/requirements-review.json` files were left unstaged:
they are the reviewer's or controller's.

## Second fix round (seed J1/J2)

Commit: see `git log` after a00bd6dd, "Part selection: the Seed sockets take a tier 2 envelope on pitch, pins, rows and lead", pushed.

J1/J2 (`seed_j_seed_a/b`) are now tier 2 envelopes named `801-43-020-10-012000`, with `audioPath` false and no height
parameter:
- `pitch-mm` min = max 2.54;
- `pins` min = max 20;
- `rows` min = max 1;
- `accepts-square-lead-mm` min 0.64.

The first three cite parts.ts:101-102 and blocks/seed.ts:1-6. The lead parameter cites mechanical-and-controls.md:216
and decisions.md:207-208. Numeric values are stated as min/max because the tool's `equals` compares strings. The proposal's "Changes after review"
item 4 and the envelope lists were updated, and its tables regenerated. `bun test tests/bom` 439 pass, typecheck clean,
both freeze guards exit 0. Only seed.ts and the proposal changed; conditions.ts, power, audio-in, io, audio-out and
bypass are untouched.

## Third fix (footprint sweep)

Cause: tests/kicad/footprint-sweep.ts:278 collects any string assigned to a constant whose name ends in `FOOTPRINT`.
seed.ts named its citation constant `FOOTPRINT`. I renamed it to `SOCKET_PART_SOURCE`. No string value changed, so the
seed requirements' bytes, and the hash recorded over them, are unchanged. board-requirements, including
`checkRequirementsReview`, passes.

Checks:
- `bun test tests/kicad/footprint-names.test.ts tests/bom`: 459 pass.
- typecheck is clean.
- `bun run test`: 4822 pass, 3 fail, the known print-pdf, bench-isolation and controls round-trip ones.
- Both freeze guards exit 0.

## Fourth fix (Seed socket lead floor)

`accepts-square-lead-mm` on `seed_j_seed_a/b` is now min 0.635. It cites mechanical-and-controls.md:240-245
(FIG-SEED-IN-SOCKETS, from the Daisy Seed datasheet v1.2.0 p. 10, "its 0.635 square posts") and keeps :216 and
decisions.md:207-208 for what the fitted socket accepts. The ruling cited :246; at HEAD the posts sentence is line 245.

`bun test tests/bom` fails only on board-requirements for the seed review hash, as expected until the reviewer records
it again. Typecheck is clean and both freeze guards exit 0.

Hazard found: the shared scratchpad's head.md and foot.md were overwritten by another agent's proposal, Task 9b
(pt2399/staged). My first regeneration therefore wrote that text into the h7 proposal. I restored the proposal from
HEAD before editing it directly, so nothing wrong was committed. My scratch files are now under scratchpad/t9a/.

## Body-height bound (commit 63ff7cdd)

Power, audio-in, audio-out, bypass and io now declare `bodyHeightMaxMm`. The value comes from `STACK_BODY_HEIGHT_MAX`
in conditions.ts, imported from `heightLimit()` in circuits/h7-seed-stack/layout/frame.ts:75-78:
- it is 13.6 mm, the standoff 16.0 less the next board's trimmed lead protrusion 1.4 and the clearance 1.0;
- it measures the tallest a part's body may stand above the back face it sits on, at its data sheet's maximum;
- it is the very limit `heightCensus` (heights.ts:133) compares each part's `above` against, with nothing further
  subtracted.

Seed (REARMOST) has no bound, and its requirement bytes are unchanged. The five boards go through a new
`boundedStackRequirements` constructor. The proposal has a new "Body height" section.

Checks:
- `bun test tests/bom`: 477 pass, 5 fail. The 5 are the five review hashes, as expected until they are recorded again.
- `bun run typecheck`: one error, in tests/bom/run.test.ts:58. That file is the concurrent agent's uncommitted edit,
  not staged or touched by me.
- Both freeze guards exit 0.
