# Requirements verdict: h7-seed-stack-power

Reviewer: independent requirements reviewer (agent), part-selection plan Task 9 Step 2. I did not write these
requirements. They were reviewed at commit `6a961676`, `circuits/h7-seed-stack/bom/power.ts` (`bomRequirements`), with
the shared pieces in `circuits/h7-seed-stack/bom/conditions.ts`, against `circuits/h7-seed-bench/blocks/power.ts`,
`circuits/h7-seed-bench/supplies.ts` and the notes they cite. These are the proposer's requirements and I have not
rewritten them. Each FAIL says what the circuit needs and why.

**Overall, re-review at `63ff7cdd` with the tool at `6fa994a9`: APPROVED** (see the last section). At `63ff7cdd` with the tool before `6fa994a9`: CHANGES REQUIRED (U2). Re-review at `a00bd6dd`: APPROVED. At `6a961676` the verdict was CHANGES REQUIRED, for one position,
U2. The original review below is kept as written. The re-review is at the end.

## Positions

| Designator | Id | Requirement | Verdict | Reason |
| --- | --- | --- | --- | --- |
| C1 | `power_c_vin` | supply | PASS | VIN_9V input bulk (blocks/power.ts:65). The circuit names no dielectric or tolerance. |
| C2 | `power_c_vin_hf` | supply | PASS | HF decoupling on VIN_9V (blocks/power.ts:67). |
| C3 | `power_c_3v3_hf` | supply | PASS | R-78E output decoupling (blocks/power.ts:71). |
| C4 | `power_c_3v3_bulk` | supply | PASS | R-78E output bulk, 220 uF max load (blocks/power.ts:72). 10 uF at 20 % stays far under that. |
| C5 | `power_c_va_out` | supply, ESR 0.1 to 1 ohm | PASS | The ESR window matches the citation (blocks/power.ts:80-81, SNVS769J p. 15). The COUT >= 22 uF departure is judged below. |
| C6 | `power_c_vmid` | supply | PASS | A filter on the DC reference node. analog.md:148 itself fits X7R there, so class 2 is what the notes chose. |
| C7 | `power_c_vmid_hf` | supply | PASS | PWR-11 decoupling (blocks/power.ts:97). |
| C8 | `power_c_vmid_bulk` | supply | PASS | PWR-11 bulk (blocks/power.ts:98). |
| D1, D2 | `power_d_mod`, `power_d_9v` | envelope 1N5819, tier 1 | PASS | supplies.ts:31-37 takes the 1N5819's vF, IO and VRRM, so the named device is correct. audioPath false is correct. |
| J38, J39 | `bus_power_1`, `bus_power_2` | envelope ESQ-114-14-G-D / ESQ-132-14-G-D | PASS | The -14 stack-through tail sets stack height and mating (circuits/h7-seed-stack/bus.ts:31-35). It is the part, not the footprint, so an envelope and not `footprint` is right. |
| R1 to R4 | `power_r_link_*` | supply | PASS | 0 ohm links (blocks/power.ts:73-76). No tolerance matters. The proposer flags (proposal, "For the controller") that a 0 ohm link needs a stated tolerance to meet any role. That is a catalog or vocabulary matter, not a criterion defect. |
| R5 | `power_r_va_load` | supply, tol <= 1 % | PASS | supplies.ts:195 computes the guaranteed minimum load at +1 %, 5.131 mA against the 5 mA row. At 5 % it is 4.94 mA. The constraint is required and carried. |
| R6, R7 | `power_r_vmid_top/bottom` | precision-reference | PASS | `stageHeadroom` takes the divider at 1 % (supplies.ts:255-260). A ratio-setting reference is this role. |
| R8 | `power_r_vmid_in` | supply | PASS | Its discharge limit, 0.43 mA against 10 mA (analog.md:149), has orders of margin. No model figure takes its tolerance (checked: no use in supplies.ts, output-paths.ts or the levels code). |
| TP10 to TP13 | `power_tp_gnd*` | envelope 5001 | PASS | Keystone 5001 test loop (parts.ts:234-241). The geometry is the part's own. |
| U1 | `power_u_3v3` | envelope R-78E3.3-0.5 | PASS | A module on its own footprint, and supplies.ts:61-68 takes its figures. |
| U2 | `power_u_va` | envelope LM2940, tier 2 | **FAIL** | See "U2" below. |
| U3 | `power_u_vmid` | envelope TLC2272A, audioPath true | PASS | VMID_PROTO's noise reaches every output (analog.md:151), so audioPath true is right. The A grade's VIO is in `stageHeadroom` (supplies.ts:77, :259). |

Coupling `output-capacitor-stability` (`power_u_va`, `power_c_va_out`): PASS. It names the right pair and its source
(blocks/power.ts:80-81). `tools/bom/coupling.ts:39-80` checks the selected capacitor's farads and ESR against the
selected regulator's window.

## U2 (`power_u_va`, circuits/h7-seed-stack/bom/power.ts:110-153, :197-199): FAIL

The window and supply bounds match their sources:

- `vout-min-volts >= 11.4` matches supplies.ts:42.
- `vout-max-volts <= 12.6` matches supplies.ts:41.
- `dropout-max-volts <= 0.2` matches supplies.ts:44.
- `iout-max-amps >= 29.07 mA` matches `railVaBudget().totalA`, supplies.ts:188-200.
- `vin-max-volts >= 12.6` matches supplies.ts:208-210.
- `min-load-amps <= 5.131 mA` matches supplies.ts:195.
- `cout-min-farads <= 22 uF`, `cout-esr-min-ohms <= 0.1` and `cout-esr-max-ohms >= 1` match blocks/power.ts:80-81 and
  supplies.ts:57. Pointed this way, a substitute's window contains the LM2940's, so `c_va_out`'s own ESR constraint
  stays valid for any regulator that passes.

The position still fails, for three reasons:

1. **The name admits every LM2940 output voltage as "the named device".** `tools/bom/requirement-fit.ts:104` returns no
   misfit at all when `specs.type === envelope.named`, so no parameter is checked for a part whose type is the name. The
   name is `LM2940`, and the proposal says Task 10 back-fills device names into `specs.type`. An LM2940CT-5.0 or -10
   entry would then carry the same type and pass U2 unchecked. The circuit needs the 12 V device (blocks/power.ts:17-18,
   CR-SEED-VA-PROTO; supplies.ts:39-44 "LM2940CT-12/NOPB"). The name has to identify it, or an `equals` parameter has to
   fix the output voltage in a way the named-device shortcut cannot skip.
2. **No pinout for a tier-2 substitute.** The model cites the pinout (blocks/power.ts:79, "SNVS769J p. 3 (TO-220 NDE:
   1 IN, 2 GND, 3 OUT)"). Spec section 2b requires a different device to have "the same pinout in the same footprint".
   The TO-220 physical check compares only package and pin count (`tools/bom/fit.ts:163-165`). Common TO-220 LDOs put
   the pins in other orders (ADJ/GND, OUT, IN, for example). Such a part would meet every listed parameter and be
   fitted reversed. The envelope must carry the pin order, for example an `equals` parameter citing power.ts:79.
3. **A figure the supply analysis takes from the regulator is not carried.** `LM2940_12.dropoutQuiescentAllowanceA`
   (supplies.ts:45-54, 50 mA in dropout) feeds `vin9vCurrent` (supplies.ts:225-234). That figure sets the VIN_9V diode
   current and, through `schottkyVf`, `vaProtoMin` (supplies.ts:237-240), which is the VA_PROTO value the headroom
   figures take. A substitute with a larger ground current in dropout invalidates both. The proposal says "Every
   parameter is a figure the model's own supply analysis takes from it". This one is missing. A bound such as
   ground current in dropout <= 50 mA, citing supplies.ts:45-54, would carry it.

## The departure: COUT >= 22 uF held without its own constraint (C5). Accepted.

The constraint vocabulary has no capacitance minimum (`tools/bom/requirements.ts:20-24`). The requirement is still
carried, in two places that both bind:

- The line's value is 100 uF, and value is part of a line's key (spec section 2), so no other value can be selected.
  At the supply role's 20 % that is at least 80 uF, well above 22 uF, across the stated 0 to 40 C.
- The coupling compares the selected capacitor's `specs.farads` with the selected regulator's `cout-min-farads`
  (`tools/bom/coupling.ts:56-70`) and fails on an unstated value.

The earlier `tol<=78%` stand-in was rightly removed: it bound nothing the role does not already bind.

## Notes (not failures)

- `RESISTOR_LOW = 0.99` in the V_MIDI link bound (bom/power.ts:24, :46-51) takes RA, r_mgp, r_txpu and r_rd at their
  1 % low end. The proposal itself flags this (choice 3). It is a 0 ohm link, so the rating is unaffected. But if
  those io positions stay at 5 %, this basis describes parts that are not bought. See the io verdict, which fails those
  positions for figures in the model.

## Re-review at `a00bd6dd`: APPROVED

The revision is `git diff 6a961676 a00bd6dd -- circuits/h7-seed-stack/bom/power.ts`. Only `LM2940_PARAMETERS` and the
envelope's name changed. `circuits/h7-seed-stack/bom/conditions.ts` is byte-identical to `6a961676`.

Each previous FAIL on U2 against the revision:

1. **Name: resolved.** The name is now `LM2940-12` (bom/power.ts:213), so another output voltage no longer passes on
   its type. A tier-2 part also has to meet `vout-nominal-volts equals 12` (bom/power.ts:111-115), sourced to
   blocks/power.ts:17-18 and :78-79 and supplies.ts:39-44.
2. **Pinout: resolved.** `pinout equals IN-GND-OUT` (bom/power.ts:116-120) cites blocks/power.ts:79 (SNVS769J p. 3).
   The pad wiring is in the model: `"1": VIN_9V, "2": GND, "3": VA`, blocks/power.ts:78.
3. **Ground current: resolved.** `dropout-ground-current-amps <= 0.05` (bom/power.ts:121-126) is
   `LM2940_12.dropoutQuiescentAllowanceA` (supplies.ts:54). The model's figure is the same, and so is its stated use
   (`vin9vCurrent` :225-234, `vaProtoMin` :237-240). The named LM2940-12 itself publishes no maximum in dropout
   (supplies.ts:45-53). Being the named device, it is not held to the parameter (`tools/bom/requirement-fit.ts:104`),
   and that is correct: the model's allowance was read from its own curve. A substitute must state a maximum of
   50 mA or less.

Nothing else broke. The other nine parameters, the ESR constraint on C5, the coupling and every other position are
unchanged from the original review. `tests/bom/board-requirements.test.ts` passes at `a00bd6dd`, and it checks for the
new parameter names.

Review record: `boards/h7-seed-stack-power/requirements-review.json`, sha256
`cc71728c7dea08a8fb607708b18ea4caf94934fa8140d0f131af8d038d3765ed` of `canonicalRequirementsJson` at `a00bd6dd`.

## Re-review at `63ff7cdd`, the body-height bound: CHANGES REQUIRED

The revision is `git diff 24349af7 63ff7cdd -- circuits/h7-seed-stack/bom/`. It adds one board-level requirement,
`bodyHeightMaxMm` = `STACK_BODY_HEIGHT_MAX` (bom/conditions.ts:181-197), applied by `boundedStackRequirements`
(:199-206) on power, audio-in, audio-out, bypass and io. Each of those modules changes only the call from
`stackRequirements` to `boundedStackRequirements` and its import. `seed.ts` is byte-identical to `24349af7`.

- **Value and quantity: right.** 13.6 mm is `heightLimit()` (circuits/h7-seed-stack/layout/frame.ts:75-78):
  STANDOFF 16.0 less LEAD_PROTRUSION 1.4 (CR-SEED-LEAD-TRIM) less PART_CLEARANCE 1.0. It is imported, not typed.
  `heightCensus` (layout/heights.ts:133-150) compares every back-face part's `above` against exactly
  `heightLimit()` and subtracts nothing further. `above` is the body's height above its face at the data sheet's
  maximum (heights.ts:5), the same definition the tool reads from `body-height-mm` (`tools/bom/requirement-fit.ts`
  `heightMisfit`, at HEAD). An unstated height is a misfit, not a pass.
- **Source: right.** It cites frame.ts:75-78 with each term's own source, and heights.ts:133 for the comparison.
- **Seed exemption: right.** `REARMOST = "seed"` (heights.ts:114), and the census gives the rearmost board
  `limit = undefined` (heights.ts:134). The owner's open-backed case puts nothing behind it (stack design spec
  :31-36).
- **Which lines it reaches:** the physical kinds in `UPRIGHT_KINDS` (tools/bom/needs.ts:163-166 at HEAD), which are
  radial and disc capacitors, socket strips, pin headers, DIP, TO-92, TO-220 and trimmers.

**FAIL: U2 (`power_u_va`), a laid-down part held to an upright height.** By the owner's G357 (docs/known-gaps.md:5575;
circuits/h7-seed-stack/laid-down.ts:19-32), the LM2940CT-12 stands 17.01 (TI SNVS769J p. 41, NDE0003B) upright. That is over 13.6, which is why the owner
ruled it laid down. Its footprint was changed so that it stands 4.70 on TO-220-3_Horizontal_TabDown, and the census reads 4.70 on TO-220-3_Horizontal_TabDown from that
footprint's record (layout/heights.ts:44-56). The bound reaches this line anyway, because its physical kind is in
`UPRIGHT_KINDS`: `TO220` matches `Horizontal_TabDown` (tools/bom/footprints.ts:54), and `DISC_CAPACITOR` takes any
suffix, `_LaidDown` included (:49-50). It then compares the candidate's per-part `body-height-mm`, which is
"its datasheet maximum above the face it sits on", a single number with no mounting attached.

- If that figure is the data sheet's standing height, the bound refuses U2, the LM2940CT-12 included, although the
  census and G357 accept it.
- If the figure is the laid-down one, the catalog entry is wrong for every vertical use of the same part.

Either way this line is not compared on the quantity the census compares. The bound's value is right. Its reach is
wrong. Remedy, for the proposer or the tool's owner: a laid-down line must be held to the height its footprint
gives, or left out of the bound, as an axial part is. A per-part standing height must not be compared against it.
No review record is written for this board. The record committed at `a00bd6dd` no longer matches
the requirements, and `checkRequirementsReview` refuses it, as it should.

## Re-review with the tool at `6fa994a9`: APPROVED

The requirements are unchanged: their `canonicalRequirementsJson` still hashes to `e47aec74765b3761585902e0469d3a68f6a64b99c3e510632a4bf4eafe8949ae`, the bytes
reviewed at `63ff7cdd`. What changed is how the tool applies the bound (commit `6fa994a9`):

- `tools/bom/footprints.ts` parses a mounting from the footprint name. A TO-220 `Vertical` is upright and
  `Horizontal_TabDown`/`Horizontal_TabUp` lie down. A disc with no variant is upright, `_LaidDown` lies down, and
  any other variant refuses instead of being guessed.
- `tools/bom/needs.ts` `isUpright` bounds a disc or TO-220 line only when it is upright. Every other kind is
  decided by `UPRIGHT_KINDS`, as before.

1. **U2 is now held as the census holds it.** I ran `deriveRequiredNeeds` on the board's real circuit.
   `power_u_va` derives as `TO-220-3_Horizontal_TabDown`, mounting `laid-down`, with no `bodyHeightMaxMm`. The census reads
   4.70 from that footprint's own record (circuits/h7-seed-stack/layout/heights.ts:44-56), far under 13.6. So the
   board's limit is met by the footprint, and the part's standing height (G357, laid-down.ts:19-32) is not compared
   against it. A different part on the same laid-down footprint has the body the footprint is drawn for (a TO-220
   tab-down, or a disc of the footprint's diameter), and its thickness is far inside 13.6. Leaving it out of the
   bound is the same treatment an axial part gets.
2. **Every other upright line is checked as before.** In the same run, each of these lines carries
   `bodyHeightMaxMm` 13.6: the radial electrolytics (C1, C4, C5, C6, C8), the upright 100 nF discs (C2, C3, C7), both bus socket strips (J38, J39) and the DIP U3. The axial resistors and diodes, the R-78E module and the test loops stay outside the bound, as before.

Review record: `boards/h7-seed-stack-power/requirements-review.json`, sha256
`e47aec74765b3761585902e0469d3a68f6a64b99c3e510632a4bf4eafe8949ae` of `canonicalRequirementsJson` at `63ff7cdd`.
