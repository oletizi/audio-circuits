# Unresolved questions: the card model

The continuation of `unresolved.md`, in the same numbered series and format. These entries
were recorded on 2026-12-09 at the final review of the P1 transcription plan, from the
card model (`circuits/cat22/`) and its checks (`transcription-simulated.md`). Each records a
decision point for a later plan; none is decided here.

## Simulating the whole card

### U31. What the card model needs before a whole-card simulation

**Decided 2026-12-09 by the operator: route (b), plus an SFD108 model.** `cat22Card` gains
composition options: a block subset, ideal rails in place of the power supply, and the
record-mode link. The line amplifier and power supply stay unmodelled, because they are
off the noise-reduction path. The large-signal plan
(`docs/superpowers/plans/2026-12-09-cat22-large-signal.md`) carries it out. The text below
is kept as the record of the question.

**SFD108: modelled 2026-12-09** (large-signal plan, Task 3). Germanium by secondary
listings; parameters Estimated from the KiCad-Spice-Library OA91 line; no detector-threshold
claim may rest on it (`devices.md`, "SFD108"). A compressor block now emits a netlist. U31
stays open for the five types off the noise-reduction path (BFR40, BFR80, IS920, BZY88 C6V8,
BZY88 C9V1), which still have no model, so the stock card still throws at netlist emission.

**Encoder composition: implemented** (large-signal plan, Task 6). `cat22Card` takes a
required `composition` (`"stock"` or `"encoder"`) and `mode` (`"record"` or `"none"`)
(`circuits/cat22/index.ts`, `composition.ts`). The encoder leaves out the line amplifier,
the power supply and the meter amplifier; their rails are ports at `CAT22_ENCODER_RAILS`,
the sheet's labels. Mode `"record"` merges pin 7 into pin 8 (S1 as an ideal closed contact).
The encoder converges and runs AC and transient (`transcription-simulated.md`, "Encoder
composition"). U31 stays open for the five unmodelled types, which the encoder deliberately
leaves out, so the stock composition still throws at netlist emission.

- **Question.** `cat22Card` (`circuits/cat22/index.ts`) cannot be simulated today. Every call
  includes the line amplifier (Q704 BFR40, Q703 BFR80) and the power supply (D600, D601
  IS920; ZD600 BZY88 C6V8; ZD601 BZY88 C9V1). Those types have no model (`devices.md`,
  "Types with no model"), so netlist emission throws. Every compressor also holds an
  SFD108 (D107, D207, D307, D407), which has no model either. The function has no option
  to leave out the blocks off the noise-reduction path, to drive the rails as ideal
  sources, or to set the record mode: S1's link from pin 8 to pin 7, with the encoder
  output on pin 4 (`sheet/exclusions.ts`, the mode switches). Which route a large-signal
  plan takes is open:
  - (a) model all six unmodelled types, each with its provenance, so the stock card
    simulates whole, power supply included;
  - (b) add composition options to `cat22Card`: a block subset, ideal rails in place of the
    power supply, and the mode link.
  Under either route SFD108 needs a model, because it sits inside every compressor's
  rectifier and integrator.
- **Blocks.** Any simulation of the full card: the encoder response from pin 10 to pin 4,
  the band 3/4 rise through the compressors, and every large-signal check.
- **Would close it.** An operator decision between (a) and (b) at the start of the
  large-signal plan. Then, for SFD108 under either route and for the five other types
  under (a): a datasheet or measured parameters, each classed and with its basis.

### U32. A per-designator model override

**Closed 2026-12-09** (large-signal plan, Task 4). Decided keying: by sheet designator, with
an evidence class and a basis recorded per entry (`CAT22_MODEL_OVERRIDES`,
`circuits/cat22/model-overrides.ts`), applied before `TYPE_MODELS` through the same polarity
check. The override covers Qn01 and Qn02 only (Q101, Q102, Q201, Q202, Q301, Q302, Q401,
Q402), which take SPF321_SHUNT: by their sheet roles (`gain_element_shunt_fet1/2`) they are
the shunt-FET attenuator, the variable resistors. Qn03 (`gain_element_amp_input_fet`) is the
make-up amplifier's input FET, an amplifier use like Q180, and keeps SPF321 with Q180 and
Q708. SPF321_SHUNT's parameters stay Estimated until fitted (U5). See `devices.md`, "Model
overrides". The text below is kept as the record of the question.

- **Question.** `buildBlock` chooses a part's model by its printed type alone
  (`circuits/cat22/build.ts`, `TYPE_MODELS` in `type-models.ts`). The compressor FETs
  Qn01-Qn03 therefore take the same SPF321 mapping as Q180, the band 1 follower biased near
  pinch-off, and Q708 in the line amplifier (`devices.md`, "Type mapping"). The compressor
  FET needs its own variable-resistor model, or per-band selected parameters (U5): the
  card's compressor FETs are factory-selected. That needs a per-designator override: a map
  from role or designator to model, each entry with its basis, applied before the type
  table. How to key it (role or designator) and how it records its basis are open.
- **Blocks.** A compressor gain-law model distinct from the follower's (U5); any
  compression-behaviour claim, which the SPF321 stand-in's provenance forbids.
- **Would close it.** A design decision in the plan that brings the compressor FET model,
  made before that model is registered.

### U33. Nodes with no DC path

- **Question.** Nine nodes of the card have no DC path: the junction of C532 and C531 (the
  addition stage, `summation_clipper_coupling_mid`), the four junctions of each
  compressor's series input pair Cn00-Cn01, and the four junctions of each compressor's
  limiter coupling pair Cn05-Cn04 (`compressor_band<n>_limiter_coupling_mid`). This entry
  first listed five; the limiter pairs were found when the isolated compressor would not
  solve (ngspice: "singular matrix: check node compressor_band3_limiter_coupling_mid"). A
  whole-card operating point or transient run is singular at each.
- **Blocks.** A whole-card `.op` or `.tran` (U31).
- **Would close it.** A modelling choice with its provenance: for example a leakage
  resistance from the electrolytics' datasheet class, or an initial condition stated per
  node. Recorded in the card model, not in a test.
- **Status: open.** The card model now carries a leakage resistor across each of the
  eighteen capacitors, 5.33 Mohm, "numerical stabilization", Estimated (`model-additions.md`;
  `circuits/cat22/model-additions.ts`); the summing-node test uses them in place of its
  1e9 ohm stand-in, and no capacitor-only node remains (asserted). It stays open because the
  value is material: over ×0.1 to ×10, the band 3 limiter node tp25 moves 0.145 V (927% of its value
  at ×1, a node near 0 V), tp58 in the summation fixture 3.53%, and the band 3 limiter
  junction 3.17%, each over the 1% the large-signal plan set (`transcription-simulated.md`,
  "Model additions: sensitivity"). The band 3 detector trace moves at most 0.030%. The
  summing node's line response moves 0.041 dB between ×0.1 and ×10 and the lift 0.023 dB
  (Simulated), through the addition stage's DC bias (tp58) and the loading of D531, D532 and
  R537. The operator ruled 0.05 dB for that check, and it passes. U33 stays open: there is no
  measured leakage at working bias, so the additions' value is not established.

## Discrepancies found by simulation

### U34. Test point 60 (Q531's collector) reads high

- **Question.** In the full-summing-node simulation, test point 60 sits at 3.81 V
  (Simulated), against 3.0 V ± 0.5 V in the 360 manual (p. 60, note 2, and p. 61)
  [ed-360-manual]: outside the manual's tolerance (`transcription-simulated.md`, "Lift at
  the full summing node", the operating-point paragraph). Q531's bias rests on the BC414B
  stand-in's gain and Vbe. Whether the gap comes from the stand-in, the reading, or the
  test's DC assumptions (every compressor output held at 6.8 V) is not established. The
  addition stage's DC also depends on the U33 leakage resistors across C531 and C532: tp58
  moves 3.5% over ×0.1 to ×10 of their value (`transcription-simulated.md`, "Model additions:
  sensitivity"), so any comparison of tp58 or tp60 with the manual carries that uncertainty.
- **Blocks.** Confidence in the clipper threshold Q531 sets (D531/D532), and so in any
  large-signal claim about the summed clipper.
- **Would close it.** Re-reading the addition stage's bias parts at 300 dpi; a
  simulation with the compressors in place of the held outputs (U31); or a measured BC168
  hFE and Vbe.
- **The refit card (refit plan, Task 3).** In the whole encoder (mode record, pin 10 at
  0 V), with the refit values and SPF321_SHUNT (VTO -3 V, IDSS 1.5 mA), tp60 is **2.725 V**,
  inside 3.0 V ± 0.5 V. tp59 is 6.948 V (p. 61: 6.6 V) and tp58 2.746 V (Simulated;
  `encoder-bias-diagnostic.md`, "Fitted values"; `refit.md`).
  - Here the compressors stand in place of the held outputs. Their outputs sit at
    7.51-7.62 V and the common line at 7.57 V, not 6.8 V.
- **The original fit (fitting plan, Task 4), superseded by the refit above.** With the
  original fitted values (BETA 1.11e-4), tp60 was 2.993 V, tp59 6.756 V and tp58 3.012 V, with
  outputs at 7.36-7.45 V and the common line at 7.38 V.
- **Common to both fits.**
  - The 3.81 V figure comes with the held-output assumption, and each encoder figure with its
    fitted values. All rest on the BC414B stand-in.
  - Which input caused the gap is still not established. U34 stays open for the
    operator to decide.

### U36. The encoder's record-mode routing: under 1 dB with placeholder AOT values

**Closed 2026-12-10** (fitting plan, Task 4), and still closed at the refit card (refit plan,
Task 3). With the refit values (`CAT22_SUPPLIED`) and SPF321_SHUNT (VTO -3 V, IDSS 1.5 mA),
pin 10 to pin 4 at 1 kHz (small signal) is 5.1308 per volt in mode record and 1.6786 in mode
none: **9.705 dB** apart, more than the 1 dB asserted (Simulated;
`tests/circuits/cat22-encoder-fitted.test.ts`, `encoder-bias-diagnostic.md`, "Fitted
values"; `refit.md`). The NR signal (pin 8) is 1.5073 per volt in record. Every shunt FET
rests off (Vgs -3.38 to -3.49 V, against VTO -3 V). With mode none, pin 7 is 73.7 dB below
pin 8.
- **Original fit's figures** (BETA 1.11e-4, superseded): 4.9882 and 1.6786, **9.460 dB**; pin 8
  1.445 per volt in record; Vgs -3.23 to -3.46 V; pin 7 73.5 dB below pin 8.

The text below is kept as the record of the question.

- **Question.** Large-signal plan Task 6 asked that pin 10 to pin 4 at 1 kHz differ by more
  than 1 dB between mode `"record"` and mode `"none"`. With the placeholder AOT values (10k
  each) the difference was 0.375 dB with the stand-in SPF321_SHUNT, and is 0.715 dB with the
  fitted one (Simulated; `transcription-simulated.md`, "Encoder composition";
  `fitted-fet-moves.md`). The link itself is there: pin 7 follows pin 8 in record and sits
  46.5 dB below it in none (40.7 dB with the stand-in). The NR signal is 0.066 of the input
  (0.033 with the stand-in), and every compressor's shunt FETs rest fully on (Vgs about
  +0.48 V; `encoder-bias-diagnostic.md`).
- **Controller ruling (Task 6 fix round 1): a plan defect.** The 1 dB check assumed a live NR
  signal, which the placeholder values do not give. Task 6 now asserts that record and none
  differ by more than 0.1 dB, and that with mode none pin 7 is at least 20 dB below pin 8.
  **The 1 dB expectation moves to the fitting plan**, which re-asserts it with fitted AOT
  values.
- **Cause of the FET bias: the placeholder values are sufficient to explain the bias
  (sweep); the cause is not established** (`encoder-bias-diagnostic.md`, "Placeholder sweep").
  - Rn01 and Rn02 ×10 lift the common source from 1.67 V to 6.32 V (band 3). Every shunt FET
    then goes to Vgs -3.34 to -3.42 V, past SPF321_SHUNT's VTO (-3.058 V for the stand-in,
    -3 V fitted), so all are off.
  - Rn11 and Rn12 alone move Vgs by at most 0.005 V.
  - ×0.1 leaves every FET on.

  The sweep does not test gate polarity, the SPF321_SHUNT model or the control-divider
  topology; it shows that the placeholder values suffice to explain the bias. The fitted
  values show every shunt FET off at rest (common source 6.19-6.31 V), consistent with that;
  they do not test those three either.
- **Blocks.** The 1 dB routing claim and any claim on the NR contribution at low level.
- **Would close it.** The fitting plan's AOT values, then the 1 dB check re-asserted.

## Reference curves

### U37. The level reference: volts RMS at pin 10 against Dolby Level

**Closed 2026-12-11 by operator decision** (acfx `docs/a-type-encoder/research/README.md`,
"Operator decisions"; the operator approved the working relation with its classes as stated).

- Relation: Dolby Level = 300 mV RMS at pin 10 at 850 Hz, -10.46 dBV.
- Classes: Documented at tp33, Simulated from pin 10 to tp33, Estimated for the RMS reading.

The text below is kept as the record of the question.

Recorded 2026-12-10 (fitting plan, Task 6; `reference-curve-proposal.md`, "The level
reference").

- **Question.** The proposed reference curves state input level as volts RMS of a sine at
  pin 10, the card input. What level at pin 10 is Dolby Level (185 nWb/m)?
- **What the records give.**
  - Dolby Level should give 300 mV at the reference point, the filter driver output
    (test point 33, Output 1). Maximum input sensitivity is 300 mV for Dolby Level
    (`src-360-manual` pp. 39, 41 [ed-360-manual]; `manuals.md`; `transcription.md`,
    "R583 (U7)").
  - The Cat. 35 check feeds the module oscillator's 850 Hz sine, 290-310 mV a.c., into pin 10.
    Output 1 then reads 290-310 mV (pp. 57, 68).
  - Simulated: tp33 / pin 10 is +0.025 dB at 1 kHz. Over 20 Hz to 20 kHz it runs from
    -0.11 dB to +1.47 dB (`transcription-simulated.md`, "Why the card-input figures
    differ"; the phase record in `reference-curve-proposal.md`).
  - So at 850 Hz, Dolby Level is about 300 mV RMS at pin 10, -10.46 dBV.
- **Why it stays open.**
  - The manual's "mV a.c." is not stated as RMS (U4). The RMS reading is the plan's
    Estimated assumption (`CAT35_MEASUREMENT_ASSUMPTION`). For a sine, the open point is
    the meter's scale, not the waveform.
  - The pin 10 to tp33 path includes R502, which has only a working value (Estimated, U6).
    Its effect on the 850 Hz ratio is not recorded separately.
  - The ratio depends on frequency, so "Dolby Level at pin 10" holds at 850 Hz, the
    oscillator frequency, and not across the band.
  - The host's input stages, which set the line level that reaches pin 10, are outside the
    card model.
- **Blocks.** Stating reference curves in dB re Dolby Level, and acfx's reference-level
  behaviour (§9.3, "Reference-level changes") resting on a documented relation.
- **Would close it.** Any one of:
  - the operator approves the working relation above, with its classes stated: Documented
    at tp33, Simulated from pin 10 to tp33, and Estimated for RMS;
  - documentation of the Cat. 35 test set's meter law;
  - a measured unit.
- **Status: closed by operator decision (2026-12-11).**

## Tools

### U35. The drawing and parts tools do not know the jfet kind

- **Question.** The card model uses the component kind `jfet` (SPF321), which the
  repository's drawing and parts tools do not handle yet. `tools/bom/fit.ts`
  `TYPE_BINDING_KINDS` lacks it, so a JFET's printed type would not be checked against a
  catalogue entry. The comment at `tools/bom/needs.ts` above its final throw calls that
  throw unreachable, which a jfet now reaches. The guide checklist and `SYMBOL_BY_KIND`
  (`lib/kicad/sheet-agreement.ts`) throw for jfet. Recorded only; no tools code was changed.
- **Blocks.** A drawn schematic, guide or parts list of the CAT22 card, the drawing plan.
- **Would close it.** The drawing plan adding jfet to each tool, with a test, and
  correcting the stale comment.
