# Proposal: parts-selection requirements for the six h7 Seed stack boards

Plan Task 9, Step 1 (`docs/superpowers/plans/2026-12-27-part-selection.md`). This is the **proposer's** record. The
criteria here are reviewed by a separate agent (Step 2), which writes its own verdict file; nothing in this document
is a review, and the proposer does not review it.

**What binds is the code**, not this table: each board's `bomRequirements` export in
`circuits/h7-seed-stack/bom/<board>.ts`, with the shared pieces in `circuits/h7-seed-stack/bom/conditions.ts`. The
tables below were generated from those exports by reading them back through `declaredRequirements`, so the labels,
reasons and sources are the ones the code declares. `tests/bom/board-requirements.test.ts` runs `deriveRequiredNeeds`
on each board's real circuit, conditions and rail-bound dissipation and holds every bought position covered.

## How the requirements were chosen

- **Operating conditions**, every board: ambient 0 to 40 C, "low-voltage, low-power, indoor" (spec section 1;
  `STACK_OPERATING` in `conditions.ts`).
- **A cited requirement becomes a constraint** when the model or its notes either give a reason for it or compute a
  figure from it. Examples: C1 and C_T's C0G at 2 % (the passband budget, analog.md section 6.4); C_IN's C0G ("because
  it sees signal plus DC") and its 5 % (the passband's worst corner); C_DC's 20 % (the output passband and Zout); the
  1 % on r_va_load (the LM2940's 5 mA minimum load: at 5 % it is 4.94 mA), on the relay gate divider (architecture.md
  section 4.9 is computed at the 1 % limits), on the VBUS-sense and HW_REV dividers, on the two bias dividers, and
  (after review) on the 13 io resistors the panel-io, pin-21 and rail figures take at 1 %.
- **A tolerance or dielectric the notes name only as the part family is not carried.** Every resistor in the model is
  an MFR-25FBF52 1 % because CR-SEED-PASSIVES chose that family, not because a figure needs it; off the audio path
  those positions take `control` or `supply` (5 %), following the owner: *"do we really need 5% accuracy and high-end
  ceramics? Especially for parts that aren't in the audio path ..."*. Each place this was done names it in its `why`
  (r_vmid_in's PWR-10 "1 %", r_cc1/r_cc2's USB-01 "1 %", and C_TIP's "C0G", below).
- **Audio path.** Gain-setting resistors and filter capacitors take `audio-precision`; bias, bleed, series and
  coupling positions take `audio-coupling` (no class-2 ceramic). The three bipolar couplers (C_SEED, C_SO, C_OIN) are
  constrained to the non-polar dielectrics, because the model's reason for bipolar is polarity, which film or C0G meet
  as well. C_RF and C_O, which the model names C0G, carry a C0G constraint.
- **Envelopes.** Every active part, relay, trimmer, socket and connector names the device the model names. All are
  tier 1 (the named device from any maker) except the LM2940-12, which is tier 2 as the plan requires, and (after
  review) the Seed sockets. Device names are
  maker-independent where the device is (1N4148, 1N5819, BAT43, 74HC125, H11L1, TN0702, LP0701, MCP6002, TLC2272A,
  LM2940-12), and the order code where only one maker makes it (R-78E3.3-0.5, G6K-2P-Y-DC3, PT6KV-103A2020,
  PT6KV-203A2020, ESQ-114-14-G-D, ESQ-132-14-G-D, 801-43-020-10-012000, Keystone 5001).
- **TLC2272A, not TLC2272.** The A grade is named because the output headroom and power-down step figures take its
  VIO 1.5 mV (`circuits/h7-seed-bench/supplies.ts:77`, `output-paths.ts:131-155`).
- **Footprint positions** for the plain 2.54 mm headers (the four selector headers, the USB data-link header and the
  spare header). The bus sockets are envelopes, because their -14 stack-through tails set the stack and are not
  fixed by the stand-in footprint (`circuits/h7-seed-stack/bus.ts:31-35, :54-58`).

## The LM2940 envelope and its coupling (power board, U2 and C5)

`power_u_va` is the envelope named `LM2940-12`, tier 2, carrying the G382 case (the owner's decision to buy LM2940CT-12
for the model's LM2940CT-12/NOPB). Every parameter is read from the model's own supply figures
(`circuits/h7-seed-bench/supplies.ts`, `LM2940_12` and `railVaBudget()`), not retyped:

| Parameter | Bound | What the stage needs it for |
| --- | --- | --- |
| `vout-nominal-volts` | = 12 V | the fixed 12 V device (power.ts:17-18, :78-79; supplies.ts:39-44) |
| `pinout` | = IN-GND-OUT | pads 1, 2, 3 wired VIN_9V, GND, VA_PROTO (power.ts:79, SNVS769J p. 3) |
| `dropout-ground-current-amps` | <= 50 mA | the regulator's draw in dropout, which `vin9vCurrent` and `vaProtoMin` take (supplies.ts:45-54) |
| `vout-min-volts` | >= 11.4 V | VA_PROTO's least regulated value; the minimum-load check and the headroom take it |
| `vout-max-volts` | <= 12.6 V | VA_PROTO under the TLC2272's 16 V, and the 12.6 V every stack rating is taken at |
| `dropout-max-volts` | <= 0.2 V | VA_PROTO's lowest value in dropout (`vaProtoMin`) |
| `iout-max-amps` | >= 29.07 mA | VA_PROTO's whole load at its highest voltage (`railVaBudget().totalA`) |
| `vin-max-volts` | >= 12.6 V | VIN_9V follows the adapter, at most 12.6 V |
| `min-load-amps` | <= 5.131 mA | the least load r_va_load guarantees while regulating |
| `cout-min-farads` | <= 22 uF | a regulator needing no more output capacitance than the LM2940 |
| `cout-esr-min-ohms` | <= 0.1 ohm | a stable-ESR floor no higher than the LM2940's |
| `cout-esr-max-ohms` | >= 1 ohm | stable up to at least the LM2940's 1 ohm |

The three window bounds point the way that keeps the board's capacitor valid: a substitute's window must contain the
LM2940's, so any capacitor the LM2940 accepts the substitute accepts too. The coupling
`output-capacitor-stability` (`power_u_va`, `power_c_va_out`) then checks the selected pair as spec section 2c says.

`power_c_va_out` is `supply` with an ESR constraint of 0.1 to 1 ohm (source: the SNVS769J p. 15 citation in
`circuits/h7-seed-bench/blocks/power.ts:80-81`). **COUT >= 22 uF is not a separate constraint**, which departs from the
brief: the constraint vocabulary (`tools/bom/requirements.ts`) has tolerance, dielectric, ESR and volts but no
capacitance minimum. The fitted 100 uF at the supply role's 20 % is at least 80 uF, and the coupling checks the
selected capacitor's farads against the selected regulator's `cout-min-farads`. An earlier draft stated it as a 78 %
tolerance bound; that bound binds nothing the role does not, and it put a misleading `tol<=78%` in the line label, so
it was removed.

## Choices the reviewer should look at first

1. **C_TIP (io C81) is `control` with no dielectric constraint**, although `analog.md:335` and the model write "1 nF
   C0G". The notes give no reason for C0G, the position is off the audio path (a slow pedal sweep into an ADC), and a
   class-2 voltage coefficient only moves its 7.2 kHz corner. The spec's "First use" section names this position as
   the expected `control` case. This is the one place a dielectric the model names is not carried.
2. **r_vmid_in, r_cc1, r_cc2 at 5 %.** Their notes write 1 % (PWR-10, USB-01) with no figure computed from it.
3. **The MIDI resistors (superseded after review).** The first draft put RA x4, RB, RD, r_mgp, r_txpu and r_txs at
   5 %. The review showed that the panel-io and rail figures take each of them at 1 %, so they now carry 1 % (see
   "Changes after review", item 3). RC (R127) alone stays 5 %, the owner's G382 choice. The power board's V_MIDI link
   bound (`RESISTOR_LOW = 0.99`) takes RC at 1 % too, so for RC its current figure is slightly low. It is a 0 ohm
   link, so no rating changes.
4. **The op-amps are tier 1.** The model's TLC2272 figures (`supplies.ts:71-79`: supply 16 V, VIO, the input's top
   limit, the output's two swing rows, IDD) are what the headroom checks take, and they could be tier-2 parameters.
   But no figure in the model states the noise or bandwidth the audio stages need, so a tier-2 envelope would admit
   parts on swing alone. They are left tier 1, and that is the largest cost lever left closed (op-amps were 36.90 USD
   of the order).

## Changes after review (verdicts at commit ba9a9496)

The reviewer approved audio-out and bypass and asked for changes on power, audio-in, io and seed. The controller's
rulings were applied as follows. Neither the shared `conditions.ts` nor the audio-out and bypass modules changed.

1. **power U2:** named `LM2940-12`, not `LM2940`. A tier 1 match on the type skips every parameter, so the bare name
   would have admitted an LM2940 of any output voltage. Three parameters were added: `vout-nominal-volts = 12`,
   `pinout = IN-GND-OUT` (a TO-220 LDO with another pin order would pass the physical check and be fitted reversed),
   and `dropout-ground-current-amps <= 50 mA`. The proposal had claimed that every figure the supply analysis takes was
   carried; the dropout allowance was missing.
2. **audio-in C10/C15 (C_IN):** a `volts >= 25` constraint. With the input at its stated -12 V DC limit
   (analog.md:181), the jack side of C_IN sits at -12 V while the other side is at VMID_PROTO, at most
   12.6 x 1.01 / 2 + 1.5 mV = 6.365 V (supplies.ts:255-260). That is 18.37 V across it, and the next standard rating is
   25 V. The tool's rail-derived 16 V does not cover it.
3. **io:** 13 resistors now carry a 1 % tolerance constraint, each citing the figure that takes it at its 1 % limits.
   Those figures are in panel-io-figures.ts (TOL, line 14), pin21.ts (RESISTOR_LOW, line 66) and supplies.ts:154/157.
   The positions are R111, R115, R116, R117, R120, R121, R122, R123 to R126, R128 and R129. The false text "no figure
   rests on its tolerance" is gone. R127 stays 5 % by the owner's G382 decision, now cited with his words.
4. **seed J1/J2:** the repository settles the height: the stack design spec :31-36 and heights.ts:113-150. The owner
   question is withdrawn. The first fix made J1/J2 footprint positions. The re-review failed that: the footprint
   checks package, rows, pins and pitch, but a 1 x 20 strip whose contacts take only thin round leads would pass and
   not hold the Seed's 0.635 mm (0.025 in) square pins. Per the controller's ruling, both are now a tier 2 envelope named
   `801-43-020-10-012000`, with these parameters and no height parameter, `audioPath` false:
   - `pitch-mm` 2.54 (min = max);
   - `pins` 20 (min = max);
   - `rows` 1 (min = max);
   - `accepts-square-lead-mm` >= 0.635.

   The first three cite the footprint (parts.ts:101-102, blocks/seed.ts:1-6). The lead parameter cites the Seed's
   pin size, "its 0.635 square posts" (mechanical-and-controls.md:240-245, FIG-SEED-IN-SOCKETS, from the Daisy Seed
   datasheet v1.2.0 p. 10). It also keeps :216 and decisions.md:207-208 for what the fitted Mill-Max accepts (0.64
   square). The floor was first written 0.64, a rounding of 0.635. That refused sockets stating ".025 in SQ" or
   "0.635 mm square" exactly, such as Samtec SSW and Preci-Dip 801-87, so it was corrected to 0.635. The ruling cited
   :246; at HEAD the posts sentence is line 245, with its datasheet input at 240. The tool's `equals`
   is a string compare, so each numeric value is stated as min and max at the same value.

## Body height on the boards that are not rearmost

The stack is in fabrication, so a taller part could hit the board above it. Power, audio-in, audio-out, bypass and io
declare `bodyHeightMaxMm` (tools/bom/requirements.ts). The seed board declares none: it is `REARMOST`, and the height
census sets it no limit (circuits/h7-seed-stack/layout/heights.ts:114, :133).

- **Value: 13.6 mm.** It is not copied into the requirements. They import `heightLimit()` from
  circuits/h7-seed-stack/layout/frame.ts:75-78 (`STACK_BODY_HEIGHT_MAX` in `circuits/h7-seed-stack/bom/conditions.ts`),
  so the figure has one source.
- **What it measures:** the tallest a part's body may stand above the back face it sits on, at its data sheet's
  maximum. It is the standoff, 16.0, less the next board's trimmed lead protrusion, 1.4, less the clearance, 1.0.
- **Why it is not reduced further:** `heightCensus` (heights.ts:133) compares each back-face part's `above` against
  exactly this limit. `above` is the body's height above the face at the data sheet's maximum (heights.ts:5), and the
  census subtracts nothing more, because the lead trim and the clearance are already inside the limit. So a
  candidate's `parameters["body-height-mm"]` is held to 13.6 unchanged, and the parts check matches the census.

## The positions, board by board

Designators are each board's own (its `DESIGNATORS` export). Bare test pads (`TestPoint_THTPad`) have nothing to buy and
carry no position.

### power (27 positions)

| Designator | Component id | Requirement | Why | Constraints / parameters (source) |
| --- | --- | --- | --- | --- |
| C1 | `power_c_vin` | `supply` | circuits/h7-seed-bench/blocks/power.ts:65 (VIN_9V input bulk, SNVS769J p. 15 Fig. 26 C1): 10 uF bulk | none |
| C2 | `power_c_vin_hf` | `supply` | circuits/h7-seed-bench/blocks/power.ts:67 (VIN_9V, SNVS769J p. 15 Fig. 26): 100 nF high-frequency decoupling | none |
| C3 | `power_c_3v3_hf` | `supply` | circuits/h7-seed-bench/blocks/power.ts:71 (the R-78E3.3's output, RECOM p. I-1 note 4): 100 nF high-frequency decoupling | none |
| C4 | `power_c_3v3_bulk` | `supply` | circuits/h7-seed-bench/blocks/power.ts:72 (the R-78E3.3's output, RECOM p. I-4 C2; 220 uF max load): 10 uF bulk | none |
| C5 | `power_c_va_out` | `supply esr>=0.1,<=1` | circuits/h7-seed-bench/blocks/power.ts:80-81: the LM2940's COUT on VA_PROTO, its stability capacitor. COUT >= 22 uF is held by the fitted 100 uF at the supply role's 20 % (80 uF at least) and checked by the u_va coupling against the regulator's own cout-min-farads; the constraint vocabulary has no capacitance minimum to state it here | {"kind":"esr","minOhms":0.1,"maxOhms":1} (circuits/h7-seed-bench/blocks/power.ts:80-81 (TI SNVS769J p. 15 section 8.1: COUT >= 22 uF, ESR 100 mOhm to 1 ohm; p. 16 Fig. 27)) |
| C6 | `power_c_vmid` | `supply` | circuits/h7-seed-bench/blocks/power.ts:89: the VMID divider node's 10 uF filter (analog.md:148, corner 0.32 Hz) | none |
| C7 | `power_c_vmid_hf` | `supply` | circuits/h7-seed-bench/blocks/power.ts:97 (u_vmid's V+, PWR-11): 100 nF high-frequency decoupling | none |
| C8 | `power_c_vmid_bulk` | `supply` | circuits/h7-seed-bench/blocks/power.ts:98 (u_vmid's V+, PWR-11): 10 uF bulk | none |
| D1 | `power_d_mod` | `envelope:1N5819` | circuits/h7-seed-bench/blocks/power.ts:61-62: VIN_MOD's reverse-polarity Schottky (1N5819RLG; supplies.ts:32-36 takes its vF and VRRM) | audioPath false |
| D2 | `power_d_9v` | `envelope:1N5819` | circuits/h7-seed-bench/blocks/power.ts:63-64: VIN_9V's reverse-polarity Schottky, one per branch (power.md:26) | audioPath false |
| J38 | `bus_power_1` | `envelope:ESQ-114-14-G-D` | J38, the audio part: a Samtec ESQ elevated stack-through socket: lead style -14 is the PC/104 'Stackthrough' tail that carries the bus through to the next board (circuits/h7-seed-stack/bus.ts:31-35, :60-77), so the stack height and mating rest on the part itself, not on the footprint alone (the footprints are stand-ins for the ESQ pad field, bus.ts:54-58) | audioPath false |
| J39 | `bus_power_2` | `envelope:ESQ-132-14-G-D` | J39, the digital part: a Samtec ESQ elevated stack-through socket: lead style -14 is the PC/104 'Stackthrough' tail that carries the bus through to the next board (circuits/h7-seed-stack/bus.ts:31-35, :60-77), so the stack height and mating rest on the part itself, not on the footprint alone (the footprints are stand-ins for the ESQ pad field, bus.ts:54-58) | audioPath false |
| R1 | `power_r_link_coil` | `supply` | circuits/h7-seed-bench/blocks/power.ts:73: 0 ohm link from the 3.3 V rail to V_COIL | none |
| R2 | `power_r_link_led` | `supply` | circuits/h7-seed-bench/blocks/power.ts:74: 0 ohm link from the 3.3 V rail to V_LED | none |
| R3 | `power_r_link_midi` | `supply` | circuits/h7-seed-bench/blocks/power.ts:75: 0 ohm link from the 3.3 V rail to V_MIDI | none |
| R4 | `power_r_link_pu` | `supply` | circuits/h7-seed-bench/blocks/power.ts:76: 0 ohm link from the 3.3 V rail to 3V3_PU | none |
| R5 | `power_r_va_load` | `supply tol<=1%` | circuits/h7-seed-bench/blocks/power.ts:82-83: the LM2940's minimum load across VA_PROTO | {"kind":"tolerance","maxPercent":1} (circuits/h7-seed-bench/supplies.ts:88 VA_RESISTORS.tolerance (1 %) and :195 minLoadResistorA: 11.40 V / (2.2 kOhm x 1.01) = 5.131 mA against the 5 mA the LM2940's output row needs (SNVS769J p. 7); at 5 % it would be 4.94 mA, under it) |
| R6 | `power_r_vmid_top` | `precision-reference` | circuits/h7-seed-bench/blocks/power.ts:85-86: VMID_PROTO's divider, VA_PROTO / 2; 1 % because the stages' headroom figure includes its spread (docs/h7-seed-prototype/decisions.md:586-590; supplies.ts:88) | none |
| R7 | `power_r_vmid_bottom` | `precision-reference` | circuits/h7-seed-bench/blocks/power.ts:87-88: VMID_PROTO's divider, lower leg; 1 % as r_vmid_top (decisions.md:586-590) | none |
| R8 | `power_r_vmid_in` | `supply` | circuits/h7-seed-bench/blocks/power.ts:90-91: the VMID follower's input resistor, which limits the discharge into its input at power-down (analog.md:149); no figure depends on its tolerance (PWR-10's 1 % is the family's, CR-SEED-PASSIVES) | none |
| TP10 | `power_tp_gnd1` | `envelope:5001` | a scope-probe ground loop, Keystone 5001 (circuits/h7-seed-bench/parts.ts:234-241, CR-BENCH-GROUND-LOOP: base, loop and height are the part's own, read from Keystone's catalogue p. 62) | audioPath false |
| TP11 | `power_tp_gnd2` | `envelope:5001` | a scope-probe ground loop, Keystone 5001 (circuits/h7-seed-bench/parts.ts:234-241, CR-BENCH-GROUND-LOOP: base, loop and height are the part's own, read from Keystone's catalogue p. 62) | audioPath false |
| TP12 | `power_tp_gnd3` | `envelope:5001` | a scope-probe ground loop, Keystone 5001 (circuits/h7-seed-bench/parts.ts:234-241, CR-BENCH-GROUND-LOOP: base, loop and height are the part's own, read from Keystone's catalogue p. 62) | audioPath false |
| TP13 | `power_tp_gnd4` | `envelope:5001` | a scope-probe ground loop, Keystone 5001 (circuits/h7-seed-bench/parts.ts:234-241, CR-BENCH-GROUND-LOOP: base, loop and height are the part's own, read from Keystone's catalogue p. 62) | audioPath false |
| U1 | `power_u_3v3` | `envelope:R-78E3.3-0.5` | circuits/h7-seed-bench/blocks/power.ts:69-70: the 3.3 V switching regulator module, RECOM R-78E3.3-0.5 on its own footprint (supplies.ts:61-68) | audioPath false |
| U2 | `power_u_va` | `envelope:LM2940-12+alt` | circuits/h7-seed-bench/blocks/power.ts:78-79: VA_PROTO's 12 V clamp (CR-SEED-VA-PROTO); G382: bought as LM2940CT-12 for the model's LM2940CT-12/NOPB | audioPath false<br>vout-nominal-volts 12 V (circuits/h7-seed-bench/blocks/power.ts:17-18 and :78-79 (VA_PROTO, the LM2940CT-12; CR-SEED-VA-PROTO) and circuits/h7-seed-bench/supplies.ts:39-44 (LM2940CT-12/NOPB): the fixed 12 V device)<br>pinout IN-GND-OUT  (circuits/h7-seed-bench/blocks/power.ts:79 (TI SNVS769J p. 3, TO-220 NDE: 1 IN, 2 GND, 3 OUT): pads 1, 2, 3 of the footprint are wired VIN_9V, GND, VA_PROTO, so a substitute in the same TO-220 must take the same order)<br>dropout-ground-current-amps  <= 0.05 A (circuits/h7-seed-bench/supplies.ts:45-54 LM2940_12.dropoutQuiescentAllowanceA (TI SNVS769J (LM2940, Mar 2000, rev. Dec 2014) p. 9 Fig. 5 (typical), 500 mA trace dropout peak ~48 mA at VIN ~6 V: an allowance, not a maximum): the regulator's own draw in dropout, which vin9vCurrent (supplies.ts:225-234) adds to the VIN_9V diode current and vaProtoMin (:237-240) takes through the diode's drop; a larger ground current lowers VA_PROTO under the headroom figures)<br>vout-min-volts >= 11.4 V (circuits/h7-seed-bench/supplies.ts:42 LM2940_12.voutMin (TI SNVS769J (LM2940, Mar 2000, rev. Dec 2014) p. 7 section 6.7, 12 V output min, 5 mA <= IOUT <= 1 A, full range): VA_PROTO's least regulated value, which the minimum-load check (supplies.ts:195) and the stages' headroom take)<br>vout-max-volts  <= 12.6 V (circuits/h7-seed-bench/supplies.ts:41 LM2940_12.voutMax (TI SNVS769J (LM2940, Mar 2000, rev. Dec 2014) p. 7 section 6.7, 12 V output max, 5 mA <= IOUT <= 1 A, full range): VA_PROTO never above 12.6 V, under the TLC2272's 16 V (circuits/h7-seed-bench/blocks/power.ts:17-18, CR-SEED-VA-PROTO), and the 12.6 V every stack rating is taken at (vaProtoMax))<br>dropout-max-volts  <= 0.2 V (circuits/h7-seed-bench/supplies.ts:44 LM2940_12.dropoutMax (TI SNVS769J (LM2940, Mar 2000, rev. Dec 2014) p. 7 section 6.7, dropout max at IOUT = 100 mA, full range (p. 8 Fig. 1: lower at lower current)): VA_PROTO's lowest value in dropout (vaProtoMin, supplies.ts:237-239) takes it)<br>iout-max-amps >= 0.029072045817021892 A (circuits/h7-seed-bench/supplies.ts:188 railVaBudget().totalA, VA_PROTO's whole load at its highest voltage, 29.07 mA)<br>vin-max-volts >= 12.600000000000001 V (circuits/h7-seed-stack/bom/conditions.ts VIN_MAX_V: VIN_9V follows the adapter, at most 12.6 V (vaProtoTrackingMax, circuits/h7-seed-bench/supplies.ts:208))<br>min-load-amps  <= 0.005130513051305131 A (circuits/h7-seed-bench/supplies.ts:195 railVaBudget().minLoadResistorA: r_va_load's least current while regulating, 5.131 mA (VA_PROTO 11.40 V into 2.2 kOhm +1 %), the load the board guarantees (circuits/h7-seed-bench/blocks/power.ts:82-83, SNVS769J p. 7 section 6.7: the output row is stated for 5 mA <= IOUT))<br>cout-min-farads  <= 0.000022 F (circuits/h7-seed-bench/blocks/power.ts:80-81 (TI SNVS769J p. 15 section 8.1: COUT >= 22 uF, ESR 100 mOhm to 1 ohm; p. 16 Fig. 27); circuits/h7-seed-bench/supplies.ts:57 coutMinF: a regulator needing no more than the LM2940's 22 uF)<br>cout-esr-min-ohms  <= 0.1 ohm (circuits/h7-seed-bench/blocks/power.ts:80-81 (TI SNVS769J p. 15 section 8.1: COUT >= 22 uF, ESR 100 mOhm to 1 ohm; p. 16 Fig. 27): a regulator whose stable ESR floor is no higher than the LM2940's 100 mOhm)<br>cout-esr-max-ohms >= 1 ohm (circuits/h7-seed-bench/blocks/power.ts:80-81 (TI SNVS769J p. 15 section 8.1: COUT >= 22 uF, ESR 100 mOhm to 1 ohm; p. 16 Fig. 27): a regulator stable up to at least the LM2940's 1 ohm) |
| U3 | `power_u_vmid` | `envelope:TLC2272A` | circuits/h7-seed-bench/blocks/power.ts:92-96: the VMID_PROTO follower; VMID_PROTO is the reference every audio stage sits on, so its noise reaches the outputs (analog.md:151); the A grade's VIO 1.5 mV is in the headroom figures (supplies.ts:77) | audioPath true |

Couplings:

- `output-capacitor-stability`: `power_u_va` with `power_c_va_out` (circuits/h7-seed-bench/blocks/power.ts:80-81 (TI SNVS769J p. 15 section 8.1: COUT >= 22 uF, ESR 100 mOhm to 1 ohm; p. 16 Fig. 27): the selected regulator's stated output-capacitor window against the selected capacitor's capacitance and ESR (spec section 2c))

### audio-in (40 positions)

| Designator | Component id | Requirement | Why | Constraints / parameters (source) |
| --- | --- | --- | --- | --- |
| C9 | `audio_in_c_rf_l` | `audio-precision dielectric=C0G` | circuits/h7-seed-bench/blocks/audio-in.ts:84: C_RF 100 pF to GND, the RF filter in the audio path; part of the input's 166 pF per channel that sets the 20 kHz loss from a 10 kOhm source (analog.md:167) | {"kind":"dielectric","allowed":["C0G"]} (circuits/h7-seed-bench/blocks/audio-in.ts:84 and analog.md:167 (section 6.3): C_RF 100 pF C0G (OWN-02)) |
| C10 | `audio_in_c_in_l` | `audio-coupling tol<=5% dielectric=C0G volts>=25` | circuits/h7-seed-bench/blocks/audio-in.ts:86: C_IN 47 nF, the input coupling capacitor (corner 1.35 Hz, analog.md:168). With -12 V on the tip (analog.md:181) and VMID_PROTO on its other side it holds 12 + 6.365 = 18.36 V, so it is rated at least 25 V | {"kind":"dielectric","allowed":["C0G"]} (analog.md:168 (section 6.3): C_IN 47 nF C0G, "C0G because it sees signal plus DC")<br>{"kind":"tolerance","maxPercent":5} (analog.md:190 (section 6.7): the passband's worst corner takes C_IN +/-5 %)<br>{"kind":"volts","min":25} (analog.md:181 (section 6.6, "External DC limit +/-12 V") with VMID_PROTO at its highest (circuits/h7-seed-bench/supplies.ts:255-260): 12 V + 12.6 V x 1.01 / 2 + 1.5 mV = 18.36 V across C_IN, so the next standard rating, 25 V; the rail-derived 16 V does not cover it) |
| C11 | `audio_in_c_div_top_l` | `audio-precision tol<=2% dielectric=C0G` | circuits/h7-seed-bench/blocks/audio-in.ts:88: C1 110 pF across R1, the divider's compensation | {"kind":"tolerance","maxPercent":2} (analog.md:171 (section 6.4, C0G +/-2 % or tighter))<br>{"kind":"dielectric","allowed":["C0G"]} (analog.md:171 (section 6.4, C0G +/-2 % or tighter)) |
| C12 | `audio_in_c_t_l` | `audio-precision tol<=2% dielectric=C0G` | circuits/h7-seed-bench/blocks/audio-in.ts:90: C_T 160 pF from node T to GND, the divider's compensation | {"kind":"tolerance","maxPercent":2} (analog.md:171 (section 6.4, C0G +/-2 % or tighter))<br>{"kind":"dielectric","allowed":["C0G"]} (analog.md:171 (section 6.4, C0G +/-2 % or tighter)) |
| C13 | `audio_in_c_seed_l` | `audio-coupling dielectric=C0G\|film\|bipolar-electrolytic` | circuits/h7-seed-bench/blocks/audio-in.ts:101-102: C_SEED 10 uF, coupling the level stage to the Seed's input pin | {"kind":"dielectric","allowed":["C0G","film","bipolar-electrolytic"]} (circuits/h7-seed-bench/blocks/audio-in.ts:101-102 (CR-SEED-SEED-COUPLING): "bipolar, so its polarity does not rest on the Seed's unpublished pin bias (Rev7)"; docs/h7-seed-prototype/decisions.md:846 ("Bipolar, not polarised")) |
| C14 | `audio_in_c_rf_r` | `audio-precision dielectric=C0G` | circuits/h7-seed-bench/blocks/audio-in.ts:84: C_RF 100 pF to GND, the RF filter in the audio path; part of the input's 166 pF per channel that sets the 20 kHz loss from a 10 kOhm source (analog.md:167) | {"kind":"dielectric","allowed":["C0G"]} (circuits/h7-seed-bench/blocks/audio-in.ts:84 and analog.md:167 (section 6.3): C_RF 100 pF C0G (OWN-02)) |
| C15 | `audio_in_c_in_r` | `audio-coupling tol<=5% dielectric=C0G volts>=25` | circuits/h7-seed-bench/blocks/audio-in.ts:86: C_IN 47 nF, the input coupling capacitor (corner 1.35 Hz, analog.md:168). With -12 V on the tip (analog.md:181) and VMID_PROTO on its other side it holds 12 + 6.365 = 18.36 V, so it is rated at least 25 V | {"kind":"dielectric","allowed":["C0G"]} (analog.md:168 (section 6.3): C_IN 47 nF C0G, "C0G because it sees signal plus DC")<br>{"kind":"tolerance","maxPercent":5} (analog.md:190 (section 6.7): the passband's worst corner takes C_IN +/-5 %)<br>{"kind":"volts","min":25} (analog.md:181 (section 6.6, "External DC limit +/-12 V") with VMID_PROTO at its highest (circuits/h7-seed-bench/supplies.ts:255-260): 12 V + 12.6 V x 1.01 / 2 + 1.5 mV = 18.36 V across C_IN, so the next standard rating, 25 V; the rail-derived 16 V does not cover it) |
| C16 | `audio_in_c_div_top_r` | `audio-precision tol<=2% dielectric=C0G` | circuits/h7-seed-bench/blocks/audio-in.ts:88: C1 110 pF across R1, the divider's compensation | {"kind":"tolerance","maxPercent":2} (analog.md:171 (section 6.4, C0G +/-2 % or tighter))<br>{"kind":"dielectric","allowed":["C0G"]} (analog.md:171 (section 6.4, C0G +/-2 % or tighter)) |
| C17 | `audio_in_c_t_r` | `audio-precision tol<=2% dielectric=C0G` | circuits/h7-seed-bench/blocks/audio-in.ts:90: C_T 160 pF from node T to GND, the divider's compensation | {"kind":"tolerance","maxPercent":2} (analog.md:171 (section 6.4, C0G +/-2 % or tighter))<br>{"kind":"dielectric","allowed":["C0G"]} (analog.md:171 (section 6.4, C0G +/-2 % or tighter)) |
| C18 | `audio_in_c_seed_r` | `audio-coupling dielectric=C0G\|film\|bipolar-electrolytic` | circuits/h7-seed-bench/blocks/audio-in.ts:101-102: C_SEED 10 uF, coupling the level stage to the Seed's input pin | {"kind":"dielectric","allowed":["C0G","film","bipolar-electrolytic"]} (circuits/h7-seed-bench/blocks/audio-in.ts:101-102 (CR-SEED-SEED-COUPLING): "bipolar, so its polarity does not rest on the Seed's unpublished pin bias (Rev7)"; docs/h7-seed-prototype/decisions.md:846 ("Bipolar, not polarised")) |
| C19 | `audio_in_c_uin_hf` | `supply` | circuits/h7-seed-bench/blocks/audio-in.ts:110: U_IN's V+ 100 nF (PWR-11) | none |
| C20 | `audio_in_c_uin_bulk` | `supply` | circuits/h7-seed-bench/blocks/audio-in.ts:111: U_IN's V+ 10 uF (PWR-11) | none |
| C21 | `audio_in_c_ulvl_hf` | `supply` | circuits/h7-seed-bench/blocks/audio-in.ts:110: U_LVL's V+ 100 nF (PWR-11) | none |
| C22 | `audio_in_c_ulvl_bulk` | `supply` | circuits/h7-seed-bench/blocks/audio-in.ts:111: U_LVL's V+ 10 uF (PWR-11) | none |
| J8 | `audio_in_sel_in_l` | `footprint` | circuits/h7-seed-bench/blocks/audio-in.ts:91-92: the left input selector, a 1 x 3 header taking a 2.54 mm shunt; pins, rows and pitch are all it needs | none |
| J9 | `audio_in_sel_in_r` | `footprint` | circuits/h7-seed-bench/blocks/audio-in.ts:91-92: the right input selector, a 1 x 3 header taking a 2.54 mm shunt; pins, rows and pitch are all it needs | none |
| J38 | `bus_audio_in_1` | `envelope:ESQ-114-14-G-D` | J38, the audio part: a Samtec ESQ elevated stack-through socket: lead style -14 is the PC/104 'Stackthrough' tail that carries the bus through to the next board (circuits/h7-seed-stack/bus.ts:31-35, :60-77), so the stack height and mating rest on the part itself, not on the footprint alone (the footprints are stand-ins for the ESQ pad field, bus.ts:54-58) | audioPath false |
| J39 | `bus_audio_in_2` | `envelope:ESQ-132-14-G-D` | J39, the digital part: a Samtec ESQ elevated stack-through socket: lead style -14 is the PC/104 'Stackthrough' tail that carries the bus through to the next board (circuits/h7-seed-stack/bus.ts:31-35, :60-77), so the stack height and mating rest on the part itself, not on the footprint alone (the footprints are stand-ins for the ESQ pad field, bus.ts:54-58) | audioPath false |
| R11 | `audio_in_r_rf_l` | `audio-coupling` | circuits/h7-seed-bench/blocks/audio-in.ts:83: R_RF 1.0 kOhm in series from the left tip; with C_RF a 959 kHz corner (analog.md:167), and the fast-edge current limit (analog.md:182): no figure rests on its tolerance | none |
| R12 | `audio_in_r_pd_l` | `audio-coupling` | circuits/h7-seed-bench/blocks/audio-in.ts:85: R_PD 22 MOhm keeps C_IN charged with no plug (analog.md:163); bias only | none |
| R13 | `audio_in_r_div_top_l` | `audio-precision` | circuits/h7-seed-bench/blocks/audio-in.ts:87: R1 1.50 MOhm, the compensated divider's top leg; its ratio 0.40000 sets the follower's level (analog.md:163) and must match C1/C_T (analog.md:172); 1 % here (CR-SEED-AUDIO-IN) | none |
| R14 | `audio_in_r_div_bot_l` | `audio-precision` | circuits/h7-seed-bench/blocks/audio-in.ts:89: R2 1.00 MOhm, the divider's lower leg to VMID_PROTO; as R1 | none |
| R15 | `audio_in_r_cbias_l` | `audio-coupling` | circuits/h7-seed-bench/blocks/audio-in.ts:93-94: holds the selector's codec-side pin at VMID_PROTO when unselected; bias only | none |
| R16 | `audio_in_r_lin_l` | `audio-precision` | circuits/h7-seed-bench/blocks/audio-in.ts:95: the Seed level stage's input resistor, which sets its gain (circuits/h7-seed-bench/blocks/audio-in.ts:21-23) | none |
| R17 | `audio_in_r_lf_l` | `audio-precision` | circuits/h7-seed-bench/blocks/audio-in.ts:96: the level stage's fixed feedback, which sets its gain (circuits/h7-seed-bench/blocks/audio-in.ts:21-23) | none |
| R18 | `audio_in_r_s_l` | `audio-coupling` | circuits/h7-seed-bench/blocks/audio-in.ts:99-100: R_S 2.2 kOhm inside the loop, so it does not set the gain (circuits/h7-seed-bench/blocks/audio-in.ts:23-25); it bounds the Seed pin's current when overdriven | none |
| R19 | `audio_in_r_seed_bleed_l` | `audio-coupling` | circuits/h7-seed-bench/blocks/audio-in.ts:103-104: holds the Seed pin's side of C_SEED at 0 V with no Seed fitted; bias only | none |
| R20 | `audio_in_r_rf_r` | `audio-coupling` | circuits/h7-seed-bench/blocks/audio-in.ts:83: R_RF 1.0 kOhm in series from the right tip; with C_RF a 959 kHz corner (analog.md:167), and the fast-edge current limit (analog.md:182): no figure rests on its tolerance | none |
| R21 | `audio_in_r_pd_r` | `audio-coupling` | circuits/h7-seed-bench/blocks/audio-in.ts:85: R_PD 22 MOhm keeps C_IN charged with no plug (analog.md:163); bias only | none |
| R22 | `audio_in_r_div_top_r` | `audio-precision` | circuits/h7-seed-bench/blocks/audio-in.ts:87: R1 1.50 MOhm, the compensated divider's top leg; its ratio 0.40000 sets the follower's level (analog.md:163) and must match C1/C_T (analog.md:172); 1 % here (CR-SEED-AUDIO-IN) | none |
| R23 | `audio_in_r_div_bot_r` | `audio-precision` | circuits/h7-seed-bench/blocks/audio-in.ts:89: R2 1.00 MOhm, the divider's lower leg to VMID_PROTO; as R1 | none |
| R24 | `audio_in_r_cbias_r` | `audio-coupling` | circuits/h7-seed-bench/blocks/audio-in.ts:93-94: holds the selector's codec-side pin at VMID_PROTO when unselected; bias only | none |
| R25 | `audio_in_r_lin_r` | `audio-precision` | circuits/h7-seed-bench/blocks/audio-in.ts:95: the Seed level stage's input resistor, which sets its gain (circuits/h7-seed-bench/blocks/audio-in.ts:21-23) | none |
| R26 | `audio_in_r_lf_r` | `audio-precision` | circuits/h7-seed-bench/blocks/audio-in.ts:96: the level stage's fixed feedback, which sets its gain (circuits/h7-seed-bench/blocks/audio-in.ts:21-23) | none |
| R27 | `audio_in_r_s_r` | `audio-coupling` | circuits/h7-seed-bench/blocks/audio-in.ts:99-100: R_S 2.2 kOhm inside the loop, so it does not set the gain (circuits/h7-seed-bench/blocks/audio-in.ts:23-25); it bounds the Seed pin's current when overdriven | none |
| R28 | `audio_in_r_seed_bleed_r` | `audio-coupling` | circuits/h7-seed-bench/blocks/audio-in.ts:103-104: holds the Seed pin's side of C_SEED at 0 V with no Seed fitted; bias only | none |
| RV1 | `audio_in_rv_lvl_l` | `envelope:PT6KV-103A2020` | circuits/h7-seed-bench/blocks/audio-in.ts:97-98: the left level trimmer, a 10 kOhm rheostat in the gain feedback, Piher PT6 on the RM-065 pattern (circuits/h7-seed-bench/parts.ts:193) | audioPath true |
| RV2 | `audio_in_rv_lvl_r` | `envelope:PT6KV-103A2020` | circuits/h7-seed-bench/blocks/audio-in.ts:97-98: the right level trimmer, a 10 kOhm rheostat in the gain feedback, Piher PT6 on the RM-065 pattern (circuits/h7-seed-bench/parts.ts:193) | audioPath true |
| U4 | `audio_in_u_in` | `envelope:TLC2272A` | circuits/h7-seed-bench/blocks/audio-in.ts:121-123: U_IN, the two input followers (analog.md:172); the A grade's VIO 1.5 mV is in the headroom figures (supplies.ts:77) | audioPath true |
| U5 | `audio_in_u_lvl` | `envelope:TLC2272A` | circuits/h7-seed-bench/blocks/audio-in.ts:125-127: the two Seed input level stages; the A grade's VIO 1.5 mV is in the headroom figures (supplies.ts:77) | audioPath true |

### audio-out (39 positions)

| Designator | Component id | Requirement | Why | Constraints / parameters (source) |
| --- | --- | --- | --- | --- |
| C23 | `audio_out_c_so_l` | `audio-coupling dielectric=C0G\|film\|bipolar-electrolytic` | circuits/h7-seed-bench/blocks/audio-out.ts:98-99: C_SO 10 uF, coupling the Seed's left output pin to the level stage | {"kind":"dielectric","allowed":["C0G","film","bipolar-electrolytic"]} (circuits/h7-seed-bench/blocks/audio-out.ts:98-99 (CR-SEED-SEED-OUT-COUPLING): "bipolar, so our VMID_PROTO never reaches the Seed's output pin and no polarity rests on Rev7's unpublished pin bias") |
| C24 | `audio_out_c_oin_l` | `audio-coupling dielectric=C0G\|film\|bipolar-electrolytic` | circuits/h7-seed-bench/blocks/audio-out.ts:111-112: C_OIN 10 uF, coupling the selector centre to the follower | {"kind":"dielectric","allowed":["C0G","film","bipolar-electrolytic"]} (circuits/h7-seed-bench/blocks/audio-out.ts:111-112 (CR-SEED-AUDIO-OUT): "bipolar, since the sign across it reverses as the rails come up") |
| C25 | `audio_out_c_o_l` | `audio-precision dielectric=C0G` | circuits/h7-seed-bench/blocks/audio-out.ts:115: C_O 220 pF to GND at the R_S / C_DC node, the output's RF filter in the audio path (7.2 MHz, analog.md:211) | {"kind":"dielectric","allowed":["C0G"]} (circuits/h7-seed-bench/blocks/audio-out.ts:115 and analog.md:211 (section 7.4): C_O 220 pF C0G) |
| C26 | `audio_out_c_dc_l` | `audio-coupling tol<=20%` | circuits/h7-seed-bench/blocks/audio-out.ts:116-117: C_DC 22 uF aluminium, + toward the op-amp, the output DC block (analog.md:207) | {"kind":"tolerance","maxPercent":20} (analog.md:207 and :211 (the corner and Zout at C_DC -20 %) and analog.md:215 (section 7.5): the output passband's worst corner takes C_DC +/-20 %) |
| C27 | `audio_out_c_so_r` | `audio-coupling dielectric=C0G\|film\|bipolar-electrolytic` | circuits/h7-seed-bench/blocks/audio-out.ts:98-99: C_SO 10 uF, coupling the Seed's right output pin to the level stage | {"kind":"dielectric","allowed":["C0G","film","bipolar-electrolytic"]} (circuits/h7-seed-bench/blocks/audio-out.ts:98-99 (CR-SEED-SEED-OUT-COUPLING): "bipolar, so our VMID_PROTO never reaches the Seed's output pin and no polarity rests on Rev7's unpublished pin bias") |
| C28 | `audio_out_c_oin_r` | `audio-coupling dielectric=C0G\|film\|bipolar-electrolytic` | circuits/h7-seed-bench/blocks/audio-out.ts:111-112: C_OIN 10 uF, coupling the selector centre to the follower | {"kind":"dielectric","allowed":["C0G","film","bipolar-electrolytic"]} (circuits/h7-seed-bench/blocks/audio-out.ts:111-112 (CR-SEED-AUDIO-OUT): "bipolar, since the sign across it reverses as the rails come up") |
| C29 | `audio_out_c_o_r` | `audio-precision dielectric=C0G` | circuits/h7-seed-bench/blocks/audio-out.ts:115: C_O 220 pF to GND at the R_S / C_DC node, the output's RF filter in the audio path (7.2 MHz, analog.md:211) | {"kind":"dielectric","allowed":["C0G"]} (circuits/h7-seed-bench/blocks/audio-out.ts:115 and analog.md:211 (section 7.4): C_O 220 pF C0G) |
| C30 | `audio_out_c_dc_r` | `audio-coupling tol<=20%` | circuits/h7-seed-bench/blocks/audio-out.ts:116-117: C_DC 22 uF aluminium, + toward the op-amp, the output DC block (analog.md:207) | {"kind":"tolerance","maxPercent":20} (analog.md:207 and :211 (the corner and Zout at C_DC -20 %) and analog.md:215 (section 7.5): the output passband's worst corner takes C_DC +/-20 %) |
| C31 | `audio_out_c_uolvl_hf` | `supply` | circuits/h7-seed-bench/blocks/audio-out.ts:124: U_OLVL's V+ 100 nF (PWR-11) | none |
| C32 | `audio_out_c_uolvl_bulk` | `supply` | circuits/h7-seed-bench/blocks/audio-out.ts:125: U_OLVL's V+ 10 uF (PWR-11) | none |
| C33 | `audio_out_c_uocom_hf` | `supply` | circuits/h7-seed-bench/blocks/audio-out.ts:124: U_OCOM's V+ 100 nF (PWR-11) | none |
| C34 | `audio_out_c_uocom_bulk` | `supply` | circuits/h7-seed-bench/blocks/audio-out.ts:125: U_OCOM's V+ 10 uF (PWR-11) | none |
| C35 | `audio_out_c_vbo` | `supply` | circuits/h7-seed-bench/blocks/audio-out.ts:145: VBIAS_OUT's filter, 10 uF into 13.9 kOhm (1.1 Hz) | none |
| J10 | `audio_out_sel_out_l` | `footprint` | circuits/h7-seed-bench/blocks/audio-out.ts:105-106: the left output selector, a 1 x 3 header taking a 2.54 mm shunt; pins, rows and pitch are all it needs | none |
| J11 | `audio_out_sel_out_r` | `footprint` | circuits/h7-seed-bench/blocks/audio-out.ts:105-106: the right output selector, a 1 x 3 header taking a 2.54 mm shunt; pins, rows and pitch are all it needs | none |
| J38 | `bus_audio_out_1` | `envelope:ESQ-114-14-G-D` | J38, the audio part: a Samtec ESQ elevated stack-through socket: lead style -14 is the PC/104 'Stackthrough' tail that carries the bus through to the next board (circuits/h7-seed-stack/bus.ts:31-35, :60-77), so the stack height and mating rest on the part itself, not on the footprint alone (the footprints are stand-ins for the ESQ pad field, bus.ts:54-58) | audioPath false |
| J39 | `bus_audio_out_2` | `envelope:ESQ-132-14-G-D` | J39, the digital part: a Samtec ESQ elevated stack-through socket: lead style -14 is the PC/104 'Stackthrough' tail that carries the bus through to the next board (circuits/h7-seed-stack/bus.ts:31-35, :60-77), so the stack height and mating rest on the part itself, not on the footprint alone (the footprints are stand-ins for the ESQ pad field, bus.ts:54-58) | audioPath false |
| R29 | `audio_out_r_so_bleed_l` | `audio-coupling` | circuits/h7-seed-bench/blocks/audio-out.ts:100: holds the Seed pin's side of C_SO at 0 V; bias only | none |
| R30 | `audio_out_r_olin_l` | `audio-precision` | circuits/h7-seed-bench/blocks/audio-out.ts:101: the output level stage's input resistor, which sets its gain (circuits/h7-seed-bench/blocks/audio-out.ts:11-12) | none |
| R31 | `audio_out_r_olf_l` | `audio-precision` | circuits/h7-seed-bench/blocks/audio-out.ts:102: the output level stage's fixed feedback, which sets its gain (circuits/h7-seed-bench/blocks/audio-out.ts:11-12) | none |
| R32 | `audio_out_r_cobias_l` | `audio-coupling` | circuits/h7-seed-bench/blocks/audio-out.ts:107-108: holds the codec-side pin at VMID_PROTO; bias only | none |
| R33 | `audio_out_r_obias_l` | `audio-coupling` | circuits/h7-seed-bench/blocks/audio-out.ts:109-110: holds the selector centre at VMID_PROTO with no shunt; bias only | none |
| R34 | `audio_out_r_ocbias_l` | `audio-coupling` | circuits/h7-seed-bench/blocks/audio-out.ts:113: biases the follower at VBIAS_OUT; bias only | none |
| R35 | `audio_out_r_s_l` | `audio-coupling` | circuits/h7-seed-bench/blocks/audio-out.ts:114: R_S 100 ohm after the feedback tap, the output impedance and RF filter (analog.md:211); its rating is the G381 bound above, not its tolerance | none |
| R36 | `audio_out_r_b_l` | `audio-coupling` | circuits/h7-seed-bench/blocks/audio-out.ts:118: R_B 100 kOhm holds the jack at 0 V DC (analog.md:207) | none |
| R37 | `audio_out_r_so_bleed_r` | `audio-coupling` | circuits/h7-seed-bench/blocks/audio-out.ts:100: holds the Seed pin's side of C_SO at 0 V; bias only | none |
| R38 | `audio_out_r_olin_r` | `audio-precision` | circuits/h7-seed-bench/blocks/audio-out.ts:101: the output level stage's input resistor, which sets its gain (circuits/h7-seed-bench/blocks/audio-out.ts:11-12) | none |
| R39 | `audio_out_r_olf_r` | `audio-precision` | circuits/h7-seed-bench/blocks/audio-out.ts:102: the output level stage's fixed feedback, which sets its gain (circuits/h7-seed-bench/blocks/audio-out.ts:11-12) | none |
| R40 | `audio_out_r_cobias_r` | `audio-coupling` | circuits/h7-seed-bench/blocks/audio-out.ts:107-108: holds the codec-side pin at VMID_PROTO; bias only | none |
| R41 | `audio_out_r_obias_r` | `audio-coupling` | circuits/h7-seed-bench/blocks/audio-out.ts:109-110: holds the selector centre at VMID_PROTO with no shunt; bias only | none |
| R42 | `audio_out_r_ocbias_r` | `audio-coupling` | circuits/h7-seed-bench/blocks/audio-out.ts:113: biases the follower at VBIAS_OUT; bias only | none |
| R43 | `audio_out_r_s_r` | `audio-coupling` | circuits/h7-seed-bench/blocks/audio-out.ts:114: R_S 100 ohm after the feedback tap, the output impedance and RF filter (analog.md:211); its rating is the G381 bound above, not its tolerance | none |
| R44 | `audio_out_r_b_r` | `audio-coupling` | circuits/h7-seed-bench/blocks/audio-out.ts:118: R_B 100 kOhm holds the jack at 0 V DC (analog.md:207) | none |
| R45 | `audio_out_r_vbo_top` | `precision-reference` | circuits/h7-seed-bench/blocks/audio-out.ts:143: VBIAS_OUT's divider, 24 / 57 of VA_PROTO, which balances the follower's two clipping limits; 1 % because the output headroom is computed with its spread (circuits/h7-seed-bench/output-paths.ts:131-146, biasedFollowerVpp; supplies.ts:88) | none |
| R46 | `audio_out_r_vbo_bot` | `precision-reference` | circuits/h7-seed-bench/blocks/audio-out.ts:144: VBIAS_OUT's lower leg; 1 % as r_vbo_top (circuits/h7-seed-bench/output-paths.ts:131-146; the power-down step, :148-155) | none |
| RV3 | `audio_out_rv_olvl_l` | `envelope:PT6KV-203A2020` | circuits/h7-seed-bench/blocks/audio-out.ts:103-104: the left output level trimmer, a 20 kOhm rheostat in the gain feedback, Piher PT6 on the RM-065 pattern (circuits/h7-seed-bench/parts.ts:204) | audioPath true |
| RV4 | `audio_out_rv_olvl_r` | `envelope:PT6KV-203A2020` | circuits/h7-seed-bench/blocks/audio-out.ts:103-104: the right output level trimmer, a 20 kOhm rheostat in the gain feedback, Piher PT6 on the RM-065 pattern (circuits/h7-seed-bench/parts.ts:204) | audioPath true |
| U6 | `audio_out_u_olvl` | `envelope:TLC2272A` | circuits/h7-seed-bench/blocks/audio-out.ts:135-137: the two Seed output level stages; the A grade's VIO 1.5 mV is in the headroom figures (supplies.ts:77) | audioPath true |
| U7 | `audio_out_u_ocom` | `envelope:TLC2272A` | circuits/h7-seed-bench/blocks/audio-out.ts:139-141: U_OCOM, the two common output followers; the A grade's VIO 1.5 mV is in the headroom figures (supplies.ts:77) | audioPath true |

### bypass (11 positions)

| Designator | Component id | Requirement | Why | Constraints / parameters (source) |
| --- | --- | --- | --- | --- |
| D3 | `bypass_d_bf_in` | `envelope:1N4148` | circuits/h7-seed-bench/blocks/bypass.ts:76: D_BF_IN, the coil's flyback path, circuits/h7-seed-bench/blocks/bypass.ts:21-22 (bypass-relay.md:102); the flyback peak is circuits/h7-seed-bench/bypass-drive.ts:102 flybackPeak | audioPath false |
| D4 | `bypass_d_bz_in` | `envelope:1N5242B` | circuits/h7-seed-bench/blocks/bypass.ts:77: D_BZ_IN, the 12 V Zener in the coil's flyback path, circuits/h7-seed-bench/blocks/bypass.ts:21-22 (bypass-relay.md:102); the flyback peak is circuits/h7-seed-bench/bypass-drive.ts:102 flybackPeak | audioPath false |
| D5 | `bypass_d_bf_out` | `envelope:1N4148` | circuits/h7-seed-bench/blocks/bypass.ts:78: D_BF_OUT, the coil's flyback path, circuits/h7-seed-bench/blocks/bypass.ts:21-22 (bypass-relay.md:102); the flyback peak is circuits/h7-seed-bench/bypass-drive.ts:102 flybackPeak | audioPath false |
| D6 | `bypass_d_bz_out` | `envelope:1N5242B` | circuits/h7-seed-bench/blocks/bypass.ts:79: D_BZ_OUT, the 12 V Zener in the coil's flyback path, circuits/h7-seed-bench/blocks/bypass.ts:21-22 (bypass-relay.md:102); the flyback peak is circuits/h7-seed-bench/bypass-drive.ts:102 flybackPeak | audioPath false |
| J38 | `bus_bypass_1` | `envelope:ESQ-114-14-G-D` | J38, the audio part: a Samtec ESQ elevated stack-through socket: lead style -14 is the PC/104 'Stackthrough' tail that carries the bus through to the next board (circuits/h7-seed-stack/bus.ts:31-35, :60-77), so the stack height and mating rest on the part itself, not on the footprint alone (the footprints are stand-ins for the ESQ pad field, bus.ts:54-58) | audioPath false |
| J39 | `bus_bypass_2` | `envelope:ESQ-132-14-G-D` | J39, the digital part: a Samtec ESQ elevated stack-through socket: lead style -14 is the PC/104 'Stackthrough' tail that carries the bus through to the next board (circuits/h7-seed-stack/bus.ts:31-35, :60-77), so the stack height and mating rest on the part itself, not on the footprint alone (the footprints are stand-ins for the ESQ pad field, bus.ts:54-58) | audioPath false |
| K1 | `bypass_k_byp_in` | `envelope:G6K-2P-Y-DC3` | circuits/h7-seed-bench/blocks/bypass.ts:65-67: K_BYP_IN, the DPDT bypass relay; its contacts carry the audio (coils off, each input jack joins its output jack through two NC contacts, bypass.ts:15-16); coil 3 V, 91 ohm (circuits/h7-seed-bench/parts.ts:67-72), which V_COIL's budget and the link bound take (circuits/h7-seed-bench/supplies.ts rail3v3Loads) | audioPath true |
| K2 | `bypass_k_byp_out` | `envelope:G6K-2P-Y-DC3` | circuits/h7-seed-bench/blocks/bypass.ts:68-70: K_BYP_OUT, the DPDT bypass relay; its contacts carry the audio (coils off, each input jack joins its output jack through two NC contacts, bypass.ts:15-16); coil 3 V, 91 ohm (circuits/h7-seed-bench/parts.ts:67-72), which V_COIL's budget and the link bound take (circuits/h7-seed-bench/supplies.ts rail3v3Loads) | audioPath true |
| Q1 | `bypass_q_byp` | `envelope:TN0702` | circuits/h7-seed-bench/blocks/bypass.ts:71-72: Q_BYP, the relay coils' low-side N-MOSFET driven from the 3.3 V RELAY_EN; TN0702N3-G, VGS(th) 0.5-1.0 V, RDS(on) 2.5 ohm at 3 V (circuits/h7-seed-bench/parts.ts:73-74) | audioPath false |
| R9 | `bypass_r_relay_en` | `control tol<=1%` | circuits/h7-seed-bench/blocks/bypass.ts:73-74: R_RELAY_EN 3.9 kOhm, the gate's series resistor from RELAY_EN | {"kind":"tolerance","maxPercent":1} (docs/h7-platform/architecture.md:266 (section 4.9, R-13 as amended by R-57): R_pd x 1.01 x (3.513 / 0.5 - 1) - R_series x 0.99 <= 100 kOhm, and the gate's 2.58 V at 3V3_D minimum, both taken at the resistors' 1 % limits) |
| R10 | `bypass_r_bpd` | `control tol<=1%` | circuits/h7-seed-bench/blocks/bypass.ts:75: R_BPD 15.0 kOhm, the gate pull-down | {"kind":"tolerance","maxPercent":1} (docs/h7-platform/architecture.md:266 (section 4.9, R-13 as amended by R-57): R_pd x 1.01 x (3.513 / 0.5 - 1) - R_series x 0.99 <= 100 kOhm, and the gate's 2.58 V at 3V3_D minimum, both taken at the resistors' 1 % limits) |

### io (44 positions)

| Designator | Component id | Requirement | Why | Constraints / parameters (source) |
| --- | --- | --- | --- | --- |
| C80 | `io_c_ring` | `control` | circuits/h7-seed-bench/blocks/io.ts:102: 100 nF at the ring to GND (analog.md:331), a slow reference's filter | none |
| C81 | `io_c_tip` | `control` | circuits/h7-seed-bench/blocks/io.ts:104: C_TIP 1 nF to GND, the tip's 7.2 kHz filter on a slow pedal signal (analog.md:335). analog.md names C0G and gives no reason for it; off the audio path a voltage coefficient only moves a corner far above any pedal sweep, so no dielectric is constrained (spec 'First use': C81 in the control role) | none |
| C82 | `io_c_exp` | `supply` | circuits/h7-seed-bench/blocks/io.ts:112: U_EXP's VDD 100 nF | none |
| C83 | `io_c_exp_out` | `control` | circuits/h7-seed-bench/blocks/io.ts:114: 100 nF at EXPR_TIP, the ADC's sample charge (analog.md:339) | none |
| C84 | `io_c_hwrev` | `control` | circuits/h7-seed-bench/blocks/io.ts:124: 100 nF at the HW_REV pin (analog.md:347) | none |
| C85 | `io_c_mididrv` | `supply` | circuits/h7-seed-bench/blocks/io.ts:136: the HC125's VCC 100 nF (SCLS104F p. 14 section 10) | none |
| C86 | `io_c_midiin` | `supply` | circuits/h7-seed-bench/blocks/io.ts:156: the opto's VCC 100 nF (H11L3M/D p. 5) | none |
| C87 | `io_c_shld` | `supply volts>=2000` | circuits/h7-seed-bench/blocks/io.ts:170: C_SHLD 4.7 nF, the USB shield's RF path to GND | {"kind":"volts","min":2000} (circuits/h7-seed-bench/blocks/io.ts:170 and schematic-checklist.md:214 (USB-05, C_SHLD 4.7 nF 2 kV)) |
| C88 | `io_c_vbus_sense` | `control` | circuits/h7-seed-bench/blocks/io.ts:176: 100 nF at the VBUS-sense pin (CR-PEDAL-VBUS-SENSE-CAP) | none |
| D10 | `io_d_refblk` | `envelope:BAT43` | circuits/h7-seed-bench/blocks/io.ts:98-99: U_REFBLK's stand-in, blocking back-feed from the ring into VREF_A (analog.md:307) | audioPath false |
| D11 | `io_d_rclamp` | `envelope:BAT43` | circuits/h7-seed-bench/blocks/io.ts:100: D_RCLAMP, the ring reference's clamp to GND (analog.md:310, :323) | audioPath false |
| D12 | `io_d_midiin` | `envelope:1N4148` | circuits/h7-seed-bench/blocks/io.ts:154: the reverse diode across the opto's LED (CA-033 p. 3 Figure 2, D1 1N914) | audioPath false |
| J20 | `io_usb_links` | `footprint` | circuits/h7-seed-bench/blocks/io.ts:171-173: the USB data links, a 2 x 2 header taking two 2.54 mm shunts; pins, rows and pitch are all it needs | none |
| J21 | `io_j_spare` | `footprint` | circuits/h7-seed-bench/blocks/io.ts:182-183: the spare-pin header, 1 x 7, 2.54 mm; pins, rows and pitch are all it needs | none |
| J38 | `bus_io_1` | `envelope:ESQ-114-14-G-D` | J38, the audio part: a Samtec ESQ elevated stack-through socket: lead style -14 is the PC/104 'Stackthrough' tail that carries the bus through to the next board (circuits/h7-seed-stack/bus.ts:31-35, :60-77), so the stack height and mating rest on the part itself, not on the footprint alone (the footprints are stand-ins for the ESQ pad field, bus.ts:54-58) | audioPath false |
| J39 | `bus_io_2` | `envelope:ESQ-132-14-G-D` | J39, the digital part: a Samtec ESQ elevated stack-through socket: lead style -14 is the PC/104 'Stackthrough' tail that carries the bus through to the next board (circuits/h7-seed-stack/bus.ts:31-35, :60-77), so the stack height and mating rest on the part itself, not on the footprint alone (the footprints are stand-ins for the ESQ pad field, bus.ts:54-58) | audioPath false |
| Q5 | `io_q_midi` | `envelope:LP0701` | circuits/h7-seed-bench/blocks/io.ts:140-141: Q_MIDI, the MIDI OUT high-side P-MOSFET; LP0701N3-G, VGS(th) -0.5 to -1 V, RDS(on) 2 ohm at -3 V (circuits/h7-seed-bench/parts.ts:75-76) | audioPath false |
| R111 | `io_r_ref` | `control tol<=1%` | circuits/h7-seed-bench/blocks/io.ts:101: R_REF 3.30 kOhm to the ring; the reading is ratiometric and calibrated (analog.md:331) | {"kind":"tolerance","maxPercent":1} (circuits/h7-seed-bench/pin21.ts:66 RESISTOR_LOW and :143: the ring current on VREF_A taken at R_REF -1 %, budgeted against the contract's 10 mA (pin21.ts:55-61); circuits/h7-seed-bench/panel-io-figures.ts:196-200 detectHighRatio takes it at +1 %) |
| R112 | `io_r_tip` | `control` | circuits/h7-seed-bench/blocks/io.ts:103: R_TIP 22.0 kOhm in series from the tip (analog.md:335) | none |
| R113 | `io_r_tip_pd` | `control` | circuits/h7-seed-bench/blocks/io.ts:105: 10 MOhm to GND, defining the input with no plug (analog.md:335) | none |
| R114 | `io_r_expin` | `control` | circuits/h7-seed-bench/blocks/io.ts:106: R_EXPIN 2.2 MOhm, limiting a 12 V tip into U_EXP's clamp (analog.md:322) | none |
| R115 | `io_r_exp_out` | `control tol<=1%` | circuits/h7-seed-bench/blocks/io.ts:113: 1.00 kOhm to EXPR_TIP, the ADC pin's filter (analog.md:339, 1.6 kHz) | {"kind":"tolerance","maxPercent":1} (circuits/h7-seed-bench/pin21.ts:66 RESISTOR_LOW and :158: VREF_A's peak charging term (analog.md:268) taken at the resistor's -1 %) |
| R116 | `io_r_det` | `control tol<=1%` | circuits/h7-seed-bench/blocks/io.ts:115: plug detect, ring-normal to EXPR_DETECT (analog.md:340) | {"kind":"tolerance","maxPercent":1} (circuits/h7-seed-bench/panel-io-figures.ts:196-200 detectHighRatio: the no-plug reading against VIH 0.7 VDD (analog.md:340), R_DET at +1 %) |
| R117 | `io_r_det_pd` | `control tol<=1%` | circuits/h7-seed-bench/blocks/io.ts:116: EXPR_DETECT's 100 kOhm to GND (analog.md:340) | {"kind":"tolerance","maxPercent":1} (circuits/h7-seed-bench/panel-io-figures.ts:196-200 detectHighRatio: the 100 kOhm at -1 %, against VIH 0.7 VDD (analog.md:340)) |
| R118 | `io_r_hwrev_top` | `precision-reference` | circuits/h7-seed-bench/blocks/io.ts:122: HW_REV's divider top, R_top 2.49 kOhm; the revision bands are formed from resistors +/-1 % (analog.md:347), so a looser part could read as another revision | none |
| R119 | `io_r_hwrev_bottom` | `precision-reference` | circuits/h7-seed-bench/blocks/io.ts:123: HW_REV's divider bottom, R_bot 20.0 kOhm; as r_hwrev_top (analog.md:347) | none |
| R120 | `io_r_txs` | `control tol<=1%` | circuits/h7-seed-bench/blocks/io.ts:137-138: R_TXS 1.00 kOhm, limiting the HC125's input-clamp current (IIK 20 mA) | {"kind":"tolerance","maxPercent":1} (circuits/h7-seed-bench/panel-io-figures.ts:99-127 midiTxSeries: R_TXS at -1 % for the clamp current and +1 % for the 1OE node against VIL/VIH) |
| R121 | `io_r_txpu` | `control tol<=1%` | circuits/h7-seed-bench/blocks/io.ts:139: R_TXPU 18.0 kOhm, the buffer input's pull-up | {"kind":"tolerance","maxPercent":1} (circuits/h7-seed-bench/panel-io-figures.ts:104 midiTxSeries takes R_TXPU at -1 %, and circuits/h7-seed-bench/supplies.ts:154 the 3.3 V budget at 18 kOhm x 0.99) |
| R122 | `io_r_mgp` | `control tol<=1%` | circuits/h7-seed-bench/blocks/io.ts:142: R_MGP 1.00 kOhm, Q_MIDI's gate pull-up | {"kind":"tolerance","maxPercent":1} (circuits/h7-seed-bench/panel-io-figures.ts:135-136 midiGateCurrentMax at -1 % and :155-158 midiGateTurnOffS at +1 %, against CA-033's 2 us) |
| R123 | `io_r_ra1` | `control tol<=1%` | circuits/h7-seed-bench/blocks/io.ts:143-144: RA, one of four 130 ohm in parallel to MIDI pin 4, which set the MIDI OUT loop current | {"kind":"tolerance","maxPercent":1} (circuits/h7-seed-bench/panel-io-figures.ts:39-50 midiLoopCurrentMax/Min take RA at its 1 % limits (the minimum held against CA-033's 4.472 mA), and :130-132 midiShortCurrentMax at -1 % (panel-io-figures.ts:14, TOL 0.01)) |
| R124 | `io_r_ra2` | `control tol<=1%` | circuits/h7-seed-bench/blocks/io.ts:143-144: RA, one of four 130 ohm in parallel to MIDI pin 4, which set the MIDI OUT loop current | {"kind":"tolerance","maxPercent":1} (circuits/h7-seed-bench/panel-io-figures.ts:39-50 midiLoopCurrentMax/Min take RA at its 1 % limits (the minimum held against CA-033's 4.472 mA), and :130-132 midiShortCurrentMax at -1 % (panel-io-figures.ts:14, TOL 0.01)) |
| R125 | `io_r_ra3` | `control tol<=1%` | circuits/h7-seed-bench/blocks/io.ts:143-144: RA, one of four 130 ohm in parallel to MIDI pin 4, which set the MIDI OUT loop current | {"kind":"tolerance","maxPercent":1} (circuits/h7-seed-bench/panel-io-figures.ts:39-50 midiLoopCurrentMax/Min take RA at its 1 % limits (the minimum held against CA-033's 4.472 mA), and :130-132 midiShortCurrentMax at -1 % (panel-io-figures.ts:14, TOL 0.01)) |
| R126 | `io_r_ra4` | `control tol<=1%` | circuits/h7-seed-bench/blocks/io.ts:143-144: RA, one of four 130 ohm in parallel to MIDI pin 4, which set the MIDI OUT loop current | {"kind":"tolerance","maxPercent":1} (circuits/h7-seed-bench/panel-io-figures.ts:39-50 midiLoopCurrentMax/Min take RA at its 1 % limits (the minimum held against CA-033's 4.472 mA), and :130-132 midiShortCurrentMax at -1 % (panel-io-figures.ts:14, TOL 0.01)) |
| R127 | `io_r_rc` | `control` | circuits/h7-seed-bench/blocks/io.ts:145: RC 10 ohm from pin 5 to GND. The MIDI loop figures take it at 1 % (circuits/h7-seed-bench/panel-io-figures.ts:39-50), but the owner chose a 5 % 1 W part for R127 (docs/known-gaps.md G382: "switch to the 5% resistor"), and his decision binds | none |
| R128 | `io_r_rb` | `control tol<=1%` | circuits/h7-seed-bench/blocks/io.ts:151: RB 220 ohm in the MIDI IN pin 5 line (CA-033 p. 3 Figure 2) | {"kind":"tolerance","maxPercent":1} (circuits/h7-seed-bench/panel-io-figures.ts:181-188 midiInForwardCurrent takes RB at its 1 % limits, against the opto's IF(on) and IF maximum) |
| R129 | `io_r_rd` | `control tol<=1%` | circuits/h7-seed-bench/blocks/io.ts:155: RD 270 ohm, the opto output's load to V_MIDI (H11L3M/D p. 3 RL) | {"kind":"tolerance","maxPercent":1} (circuits/h7-seed-bench/supplies.ts:157 the 3.3 V budget takes RD at 270 ohm x 0.99; so does the V_MIDI link bound (circuits/h7-seed-stack/bom/power.ts RESISTOR_LOW)) |
| R130 | `io_r_cc1` | `control` | circuits/h7-seed-bench/blocks/io.ts:167: CC1 5.1 kOhm to GND, the USB-C sink's Rd; schematic-checklist.md:207 writes 1 % with no figure computed from it | none |
| R131 | `io_r_cc2` | `control` | circuits/h7-seed-bench/blocks/io.ts:168: CC2 5.1 kOhm to GND; as r_cc1 | none |
| R132 | `io_r_shld` | `control` | circuits/h7-seed-bench/blocks/io.ts:169: R_SHLD 1 MOhm, the USB shield's bleed to GND (schematic-checklist.md:214) | none |
| R133 | `io_r_vbus_top` | `precision-reference` | circuits/h7-seed-bench/blocks/io.ts:174: the VBUS-sense divider's top, 12.0 kOhm; its highest pin voltage, 3.498 V under the 3.6 V unpowered limit, is computed at the resistors' 1 % limits (docs/h7-platform/architecture.md:257) | none |
| R134 | `io_r_vbus_bot` | `precision-reference` | circuits/h7-seed-bench/blocks/io.ts:175: the VBUS-sense divider's bottom, 20.0 kOhm; as r_vbus_top (architecture.md:257) | none |
| U17 | `io_u_exp` | `envelope:MCP6002` | circuits/h7-seed-bench/blocks/io.ts:107-111: U_EXP, the expression follower on VREF_A (CR-SEED-EXPRESSION; Microchip DS20001733L) | audioPath false |
| U18 | `io_u_mididrv` | `envelope:74HC125` | circuits/h7-seed-bench/blocks/io.ts:130-135: U_MIDIDRV, one gate of a quad 3-state buffer pulling Q_MIDI's gate low (TI SCLS104F); the spec's own tier 1 example (SN74HC125N or CD74HC125E) | audioPath false |
| U19 | `io_u_midiin` | `envelope:H11L1` | circuits/h7-seed-bench/blocks/io.ts:152-153: U_MIDIIN, the MIDI IN Schmitt-output optocoupler (onsemi H11L3M/D); the spec's own tier 1 example (H11L1M or H11L1 from another maker) | audioPath false |

### seed (4 positions)

| Designator | Component id | Requirement | Why | Constraints / parameters (source) |
| --- | --- | --- | --- | --- |
| J1 | `seed_j_seed_a` | `envelope:801-43-020-10-012000+alt` | circuits/h7-seed-bench/blocks/seed.ts:25: the Seed's contract pins 1-20 socket. Its height does not matter on the stack (stack design spec :31-36; heights.ts:113-150); it must be a 1 x 20 strip at 2.54 mm whose contacts take the Seed's 0.635 mm square pins, which the footprint check alone does not compare | audioPath false<br>pitch-mm >= 2.54 <= 2.54 mm (circuits/h7-seed-bench/parts.ts:101-102 (SEED_SOCKET on Connector_PinSocket_2.54mm:PinSocket_1x20_P2.54mm_Vertical): the Seed's 0.1 in pin rows)<br>pins >= 20 <= 20  (circuits/h7-seed-bench/parts.ts:101-102 (SEED_SOCKET on Connector_PinSocket_2.54mm:PinSocket_1x20_P2.54mm_Vertical); circuits/h7-seed-bench/blocks/seed.ts:1-6 (two 1 x 20 female sockets))<br>rows >= 1 <= 1  (circuits/h7-seed-bench/parts.ts:101-102 (SEED_SOCKET on Connector_PinSocket_2.54mm:PinSocket_1x20_P2.54mm_Vertical); circuits/h7-seed-bench/blocks/seed.ts:1-6)<br>accepts-square-lead-mm >= 0.635 mm (docs/h7-platform/mechanical-and-controls.md:240-245 (FIG-SEED-IN-SOCKETS, from the Daisy Seed datasheet v1.2.0 p. 10: "its 0.635 square posts"): the Seed's pins are 0.025 in (0.635 mm) square posts, so the largest square lead the contacts accept must be at least that; the fitted socket accepts 0.64 square (docs/h7-platform/mechanical-and-controls.md:216 (the 801-43 "accepts 0.64 square pins", catalogue p. 53 FIG. 4); docs/h7-seed-prototype/decisions.md:207-208)) |
| J2 | `seed_j_seed_b` | `envelope:801-43-020-10-012000+alt` | circuits/h7-seed-bench/blocks/seed.ts:26: the Seed's contract pins 21-40 socket. Its height does not matter on the stack (stack design spec :31-36; heights.ts:113-150); it must be a 1 x 20 strip at 2.54 mm whose contacts take the Seed's 0.635 mm square pins, which the footprint check alone does not compare | audioPath false<br>pitch-mm >= 2.54 <= 2.54 mm (circuits/h7-seed-bench/parts.ts:101-102 (SEED_SOCKET on Connector_PinSocket_2.54mm:PinSocket_1x20_P2.54mm_Vertical): the Seed's 0.1 in pin rows)<br>pins >= 20 <= 20  (circuits/h7-seed-bench/parts.ts:101-102 (SEED_SOCKET on Connector_PinSocket_2.54mm:PinSocket_1x20_P2.54mm_Vertical); circuits/h7-seed-bench/blocks/seed.ts:1-6 (two 1 x 20 female sockets))<br>rows >= 1 <= 1  (circuits/h7-seed-bench/parts.ts:101-102 (SEED_SOCKET on Connector_PinSocket_2.54mm:PinSocket_1x20_P2.54mm_Vertical); circuits/h7-seed-bench/blocks/seed.ts:1-6)<br>accepts-square-lead-mm >= 0.635 mm (docs/h7-platform/mechanical-and-controls.md:240-245 (FIG-SEED-IN-SOCKETS, from the Daisy Seed datasheet v1.2.0 p. 10: "its 0.635 square posts"): the Seed's pins are 0.025 in (0.635 mm) square posts, so the largest square lead the contacts accept must be at least that; the fitted socket accepts 0.64 square (docs/h7-platform/mechanical-and-controls.md:216 (the 801-43 "accepts 0.64 square pins", catalogue p. 53 FIG. 4); docs/h7-seed-prototype/decisions.md:207-208)) |
| J38 | `bus_seed_1` | `envelope:ESQ-114-14-G-D` | J38, the audio part: a Samtec ESQ elevated stack-through socket: lead style -14 is the PC/104 'Stackthrough' tail that carries the bus through to the next board (circuits/h7-seed-stack/bus.ts:31-35, :60-77), so the stack height and mating rest on the part itself, not on the footprint alone (the footprints are stand-ins for the ESQ pad field, bus.ts:54-58) | audioPath false |
| J39 | `bus_seed_2` | `envelope:ESQ-132-14-G-D` | J39, the digital part: a Samtec ESQ elevated stack-through socket: lead style -14 is the PC/104 'Stackthrough' tail that carries the bus through to the next board (circuits/h7-seed-stack/bus.ts:31-35, :60-77), so the stack height and mating rest on the part itself, not on the footprint alone (the footprints are stand-ins for the ESQ pad field, bus.ts:54-58) | audioPath false |
## Owner questions

None. The one first raised (the Seed sockets' height) is answered by the repository; see "Changes after review".

## For the controller (not criteria)

- **The catalog's `specs.type` values are order codes today** (`1N4148-TAP`, `TLC2272ACP`, `LM2940CT-12`,
  `SN74HC125N`, `H11L1M`, `TN0702N3-G`, ...). A tier 1 envelope matches on `specs.type === named`, so these entries meet
  no envelope until Task 10 back-fills the device names this proposal uses. The trimmers' entries have no `specs.type`
  at all.
- **A 0 ohm link must state a tolerance to meet any role.** Every role puts a resistor tolerance bound
  (`tools/bom/roles.ts`), and `requirement-fit.ts` treats an unstated tolerance as a misfit. The four power-board links
  (R1 to R4, ZOR-25) take `supply`, so their catalog entry needs a stated tolerance, or the vocabulary needs a decision
  on how a 0 ohm link is judged.
- **The HW_REV bands also take TCR 100 ppm/C** (analog.md:347). The constraint vocabulary has no temperature
  coefficient, so `precision-reference` carries only the 1 %.
