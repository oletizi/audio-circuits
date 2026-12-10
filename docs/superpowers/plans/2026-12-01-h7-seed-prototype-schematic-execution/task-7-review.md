Task 7 review: audio input (base 71d1460e, head 893a2db7)

### Spec Compliance

- ✅ `audioInBlock()` has exactly the planned ports (circuits/h7-seed-prototype/blocks/audio-in.ts:67-69, 105-120). Test at tests/circuits/h7-seed-prototype-audio-in.test.ts:43-45.
- ✅ Selectors `sel_in_l` and `sel_in_r`: pin 1 is SEL_SEED_x (Seed side), pin 2 is IN_COMMON_x (the follower), pin 3 is CODEC_IN_x (audio-in.ts:86-87). Test at test:48-55.
- ✅ The full design's 0.4 divider is kept: R1 1.50 MΩ ∥ C1 110 pF, and R2 1.00 MΩ to VMID_PROTO with C_T 160 pF (audio-in.ts:82-85).
- ✅ `Figure`, `CODEC_PATHS`, `CheckResult` and `stageGain` match the brief's shapes (levels.ts:39-62, 122-159; nodal.ts:284). `stageGain` has an optional 5th argument, which does no harm.
- ⚠️ The signatures of `levelReach` and `pinSafety` differ from the brief's. The brief has `(path, network, trimSweep)`; the code has `(path: LevelPath, trims)`, with the network inside `LevelPath` (levels.ts:64-73, 213, 228). This generalises the interface for Task 8 and the levels.ts header states it, but no ruling records it as a departure from the brief.
- ✅ A check on a provisional figure returns `pass` only when every corner passes, `fail` only when every corner fails, and `open` otherwise, carrying `settledBy` (levels.ts:187-203). Checking only the corners is enough. Each pin extreme is monotonic in every figure. Reach is an interval-overlap test, and the parameters for which it holds form a convex set.
- ✅ The safety check works in pin voltages: pin bias ± (sourceVpp/2) × (largest stage gain over the sweep) × headerToCodecGain, compared with the absolute-maximum range (levels.ts:228-241). The brief requires this.
- ✅ The sweep must have at least 101 evenly spaced settings or it is refused (levels.ts:167-176). A test shows 50 settings are refused (test:143-145).
- ✅ The monotonicity test is a real assertion. It requires strict increase at each of the 101 settings, on both channels (test:105-110).
- ✅ Selector DC: both outer pins equal each other and equal VA/2 to 1e-9, in both configurations, at both VA_PROTO limits, at trim 0 and 1 (test:75-90). Pin 3 sits on VMID_PROTO through r_cbias_x (audio-in.ts:88). The C_AC + side is more than 1 V above its − side in board-codec (test:91-99).
- ✅ Polarity: counted from the 1 kHz phase, the board path and the Seed Rev5 path each invert once, at trims 0, 0.5 and 1 (test:215-228). Rev7 is not counted because its network is unpublished. That is the correct handling.
- ✅ Negative controls (test:196-213):
  - A provisional target that passes at one bound and fails at the other gives `open` with `settledBy`.
  - With the pin 0.1 V past its maximum the check gives `fail`; with it 0.1 V inside, `pass`. The arithmetic is right: 2.5 + (2/2) × 2 = 4.5 V.
- ✅ Expected check results:
  - levelReach and pinSafety are both `pass` for seed-rev5 and for board.
  - Rev7 levelReach is `pass` at every corner. Rev7 pinSafety is `open`.
  - My focused run reproduced all of these.
- ✅ VA allocation: two TLC2272 duals (`u_in`, `u_lvl`), so u_vmid + 2 + Task 8's 2 = 5. The per-channel output-current test passes (test:230-245).
- ✅ Every part in the block is through-hole, checked against the footprint files on disk (test:58-64).
- ❌ "Every fitted Seed-default part ... orderable": C1 (KEMET C326C111GAG5TA, 110 pF) is placed with 0 stock at Digi-Key and no stated stock at Mouser (parts.ts C0G_110P; decisions.md CR-SEED-AUDIO-IN-PARTS). See Important 1.
- ⚠️ "Nothing from memory / an unfetchable data sheet is never stood in for": R_PD 22 MΩ (KOA RK1/4LCT52R226G) gets the 0207 footprint with no data sheet read. See Important 2.

### Strengths

- The nodal solver is correct. I checked it against an independent complex-impedance calculation of the jack-to-follower path, with the full RF filter, C_IN, compensated divider and C_T: both give |H| = 0.4030473 at +0.5435°, agreeing to 1e-15. The level stage's ratio header/SEL_SEED is −0.681818, −0.909091 and −1.136364 at trims 0, 0.5 and 1, exactly −(15k + t·10k)/22k with an imaginary part near 1e-17.
- The solver refuses what it cannot model:
  - parts it has no model for, by name;
  - a potentiometer with no trim;
  - a trim outside 0 to 1;
  - an op-amp output on a fixed net;
  - singular or floating nodes.
  An ending of the trimmer's travel is a node merge, not a huge conductance. Hand-worked solver tests exist (tests/circuits/h7-seed-prototype-nodal.test.ts).
- Putting R_S inside the loop makes the gain to the header independent of the Seed's load, so Rev5's and Rev7's load assumptions cannot change the gain figure.
- The provisional-figure logic cannot certify a pass on a one-sided assumption. Rev7 safety honestly comes out `open`, and its `settledBy` names the measurement that settles it, including the DC resistance from pin 16/17 to VINx with the board unpowered.
- Rev5 still passes both checks with the trimmer at its ±20 % tolerance, and that is tested (test:134-141).
- The derivations are recorded in rulings with page-level citations, and the implementer's concerns are stated openly.

### Issues

**Critical**: none.

**Important** (cannot be trusted until fixed or ruled):

1. **C1 110 pF is placed in the Seed-default build but is not shown to be orderable.** The constraint requires every fitted Seed-default part to be orderable. The plan's own precedent is the 12.288 MHz THT oscillator, which showed 0 stock and was ruled *"found, not orderable, not placed"* and put in `OPEN_PART_CHOICES` (parts.ts, CR-SEED-OSCILLATOR). C1 has 0 at Digi-Key and "stock not stated" at Mouser, yet it was placed and described as "orderable on lead time" with no lead time read. Fix one of two ways:
   - choose a stocked part, for example a stocked 100 pF + 10 pF C0G pair, or a recomputed C1/C_T pair (C_T is chosen with node T's 2-8 pF parasitic in mind anyway, analog.md:172);
   - or move C1 into `OPEN_PART_CHOICES` with a ruling, the same way the oscillator was handled.

2. **R_PD 22 MΩ footprint is stood in for, not left open.** No KOA data sheet was read ("Mouser lists no data sheet"), and the footprint is set to 0207 with a note that the layout must check it. The constraint says what depends on an unfetchable data sheet stays open and the record says so, and `OPEN_PART_CHOICES` exists for exactly this case. There is also no sign that KOA's own site was tried for the RK series data sheet. Fix one of two ways:
   - fetch KOA's RK data sheet and confirm the body size and lead pitch against the footprint;
   - or record R_PD's footprint as an open choice. The part number itself can stay.

3. **The Rev7 pin-bias bound silently assumes the Seed sets the codec pin's DC, which ignores the DC this board puts on the header.** The level stage holds SEED_AUDIO_IN_x at VMID_PROTO: about 4.2 V at a 9 V adapter, up to 6.3 V at 12.6 V. A focused `solveDc` with the Rev7 stand-in load at VA_PROTO 12.6 V gives header = 6.30 V.
   - The ruling says the 0.90-2.40 V bias bound holds "whether Rev7 couples the pin through a capacitor or drives it at its centre". It does not cover a Rev7 that DC-couples pin 16/17 to VINx without a stiff bias.
   - The ruling's own stand-in load is exactly that case: 10 kΩ "with nothing between". There the PCM3060 pin sits at VMID_PROTO, above its 4.575 V maximum at every trim and with no signal.
   - The issue-36 requirement is that the check works in codec-pin voltages including DC bias and the header-to-codec transfer. Here the DC transfer from the header to the codec is not modelled for Rev7; `headerToCodecGain` is an AC figure only.
   - The result is still `open`, so this is not a false pass. But its detail names only the signal swing at the 0.90 V corner. The bring-up guidance ("set the trimmer from a measured level, not to its end") would not protect a DC-coupled Rev7, because there the hazard does not depend on trim.
   - Fix:
     - widen or recast the Rev7 bias figure so the DC-coupled case is one of its corners, or state that case in the open detail;
     - make the bring-up instruction explicit: measure the DC resistance from pin 16/17 to VINx before a Rev7 is ever seated on a powered board.

4. **Overdrive into the Seed's codec pin is unbounded by any rated figure.** Past full scale, the follower and the level stage swing toward 0 V and VA_PROTO. Through Rev5's C33, that moves the WM8731 pin by about ±VMID_PROTO around 1.65 V, far past −0.3 to 3.6 V. Only R_S 1 kΩ and the chip's internal clamps then limit it, a few mA with no rating to compare against.
   - The spec's check is defined at the jack's full scale, so the brief's `pinSafety` is satisfied.
   - But the full design avoids an AC-coupled codec pin for this reason (analog.md §4, cited by the implementer), and the part at risk is the owner's Seed.
   - The ruling records it as "a limit, not a verified protection". This needs an explicit controller ruling either way: accept it and tell the owner, or add a clamp at the header. Concern 4 alone is not enough.

**Minor:**

5. **The VA_ALLOCATION test is circular.** test:71 asserts `1 + duals.length + 2 === 5`, which hard-codes Task 5's and Task 8's counts. It does not count packages across the board. Task 8, or the top-level assembly, should count the TLC2272s in the composed network.
6. **The output-current test is AC-only.** test:230-245 checks only the AC current. With the Rev7 stand-in, 10 kΩ to GND, the level stage also sources about 0.63 mA DC at VA_PROTO 12.6 V, so the true peak is about 0.87 mA. That is still within 1 mA, but by less than the reported 0.24 mA suggests.
7. **The WM8731 source is the Wolfson Rev 4.0 (2005) data sheet from a SparkFun mirror,** because Cirrus v4.9 refused the fetch. The ruling records this honestly and cites the document's revision and pages. I judge it acceptable: it is the manufacturer's own data sheet for the same part, and the figures used do not normally change between revisions (abs max AVDD + 0.3, 1.0 Vrms × AVDD/3.3, RINLINE min, VMID = AVDD/2). The ruling should still say it was not cross-checked against the current revision and that the host is a third party.
8. **Rev5's AVDD is taken at its 3.3 V nominal for the abs max and the bias,** while Rev7's VCC is taken at its ruled low bound. The difference is inconsistent but immaterial now: the low-side margin is 0.2 V, or 0.06 V at +20 % trimmer tolerance, and the bias and the abs max both move with AVDD.
9. **Two hazards from VMID_PROTO's DC at the Rev5 header are unchecked.**
   - C33 sits permanently at VMID_PROTO − 1.65 V, up to about 4.65 V, and its voltage rating on the Seed is not stated anywhere checked.
   - At power-up, VMID_PROTO (τ ≈ 0.5 s, power.ts:84-88) couples through C33/20 kΩ (τ = 44 ms) into the WM8731 pin. That is roughly a 0.5 V transient, which matters if the Seed is unpowered when the board powers.
   Both should be recorded as open observations.
10. **Unmodelled parasitic at node T:** +0.07 dB at 1 kHz, negligible against 0.5 dB. The passband re-check (analog.md §6.7) for the TLC2272 and THT parts is deferred and should be named in the plan, not only in the report.
11. The selector DC test uses `v.get(seedSide) ?? v.get(common)` (test:83-84). That is a fallback in test code, which is allowed, but it could mask a renamed net. Asserting the specific net name per configuration would be stricter.

### Assessment

**Task quality: Needs fixes.**

The engineering core is sound and I verified it:
- The nodal solver matches an independent hand calculation to 1e-15 on the real follower path and exactly on the level stage.
- levelReach and pinSafety compute pin-voltage extremes as the brief requires.
- The provisional logic cannot yield a certified pass.
- The sweep and monotonicity are enforced and asserted.
- The selector DC levels and C_AC polarity are tested at both supply limits.
- The negative controls exist and fail correctly.
- Two TLC2272 duals fit the five-dual budget.

On the implementer's own concerns:
- WM8731 Rev 4.0: acceptable as recorded.
- Parasitic at node T: minor.
- The 110 pF part and the 22 MΩ footprint each break a plan constraint in a way the plan has already handled differently for the oscillator (Important 1-2).
- The 1 kΩ-into-the-codec-pin concern points at a real hardware risk that needs a ruling, not a footnote (Important 4).

Separately, the Rev7 bias bound misses the case where the board's own VMID_PROTO DC reaches a DC-coupled PCM3060 (Important 3). The check stays `open`, so nothing is falsely certified, but its stated cause and the bring-up guidance are incomplete in a way that could damage a Seed.
