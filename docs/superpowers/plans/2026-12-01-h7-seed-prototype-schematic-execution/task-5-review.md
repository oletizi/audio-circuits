### Spec Compliance

Reviewed commit 3d9da59a (base 14f6803d), from the diff and the files at HEAD. I fetched TI SNVS769J (LM2940) into a new directory in the scratchpad and read it, using pdftotext and a render of page 9. I re-ran the figures by importing `supplies.ts` with bun from a scratch script. I did not run the test suite.

- ✅ **Ports.** `circuits/h7-seed-prototype/blocks/power.ts:98` exposes VIN_9V, VIN_MOD, V_COIL, V_LED, V_MIDI, 3V3_PU, VA_PROTO, VMID_PROTO and GND. That is the brief's list plus the controller's 3V3_PU. Test: `tests/circuits/h7-seed-prototype-power.test.ts:47`.
- ✅ **Focused check 1: the diode is in series between J_DC and VIN_MOD, and VIN_MOD is the Seed's VIN (S-1).**
  - `power.ts:30` takes `contractNet("VIN_MOD")`. `contractNet` (`circuits/h7-platform/pedal/nets.ts:47`) refuses any name that is not a contract signal. `module-interface.json` gives pin 39 (seedLabel VIN) the signal `VIN_MOD`.
  - `power.ts:60` is `diode("d_mod", jack, VIN_MOD, ...)`. `build.ts:93` confirms the argument order is (anode, cathode).
  - The test at `:52` pins the membership exactly: VIN_MOD holds only `d_mod.cathode`, and the jack's +V net holds only `j_dc.2` and the two anodes. Nothing bypasses a diode.
  - J_DC has centre on GND and sleeve on +V, citing PWR-01.
- ✅ **Focused check 2: no load lands on the Seed pin-38 net.**
  - Pin 38's contract signal is `3V3_D`, and no component in the block touches it.
  - u_3v3 (R-78E3.3-0.5) runs from VIN_9V (`power.ts:68`) and feeds V_COIL, V_LED, V_MIDI and 3V3_PU through one 0 Ω link each (`:72-75`).
  - The u_vmid op-amp is on VA_PROTO.
  - Test at `:66-80`. It scans unit pins only for `3V3_D`; see the Minor issues.
- ⚠️ **Focused check 3: the VA_PROTO bound.**
  - **The bound holds.** SNVS769J p. 7 §6.7 confirms the 12 V row: 11.40 / 12 / 12.6 V for 5 mA ≤ IOUT ≤ 1 A over the range.
    - The input row is 13.6 V minimum, so on S-1's 9-12 V the part never regulates.
    - p. 14 §7.4.1 says the output tracks the input below VOUT + 1 V.
    - The pass element is in series, so in tracking VA_PROTO ≤ VIN_9V ≤ 12.6 V − vF. That is under 12.6 V even with the 12 V adapter 5 % high.
    - In regulation it is ≤ 12.6 V.
    - Above 26 V, §7.3.2's overvoltage shutdown (typically 30 V) turns the output off. The ruling honestly says the board is not protected above 26 V; the LM2940C's absolute maximum is 45 V for ≤ 1 ms (p. 4).
  - **The 5 mA condition is met.** `r_va_load` at 2.2 kΩ + 1 % gives 11.40 / 2222 = 5.13 mA at the regulated minimum. The test (`:152`) computes this from the cited figures (`supplies.ts:164`). In tracking mode VA_PROTO is below 11.40 V and the load falls under 5 mA. That does not matter, because the bound there comes from tracking, not from the row.
  - **Spot-checked against the data sheet:**
    - 12.6 V max, 5 mA ≤ IOUT ≤ 1 A, p. 7: matches.
    - Dropout ≤ 200 mV at 100 mA over the full range, p. 7: matches.
    - Input 6-26 V, p. 4 §6.3: matches.
    - TO-220 NDE pins 1 IN, 2 GND, 3 OUT, p. 3: matches.
    - COUT ≥ 22 µF with ESR 100 mΩ to 1 Ω, §8.1: matches.
    - The 15 mA quiescent figure matches its row, but it is applied outside that row's condition. See Important 1.
  - **The test does not compute the bound.** `vaProtoMax()` (`supplies.ts:173`) returns the constant, so the test's `toBe(voutMax)` is a tautology; only `< 16` is a real assertion. See Minor.
- ✅ **Focused check 4: headroom arithmetic.** At 9 V:
  - vin9vCurrent = 136.3 mA, so vF = 0.34 + 0.26·log10(1.363) = 0.375 V.
  - VA_PROTO min = 9 − 0.375 − 0.2 = 8.425 V.
  - VMIDhi = 8.425·0.505 + 0.0015 = 4.256 V, so up = 8.425 − 0.75 − 4.256 = 3.419 V.
  - down = (8.425·0.495 − 0.0015) − 0.15 = 4.019 V.
  - Output = 2·min = **6.84 Vp-p**, against 7.677 Vp-p needed. 20·log10(7.677/6.84) = 1.00 dB, which the ruling quotes as 0.98 dB (it divides by the unrounded swing).
  - Re-run with bun: 9 V gives 6.838, 9 V − 5 % gives 6.388, and 12 V − 5 % gives 9.232 Vp-p. All three match the ruling's table.
  - The "recorded finding" test (`:178-181`) is a real assertion: `toBeLessThan(7.677)` on computed values fails if the swing rows, dropout, divider spread or vF change enough to close the gap.
  - The finding itself is stated plainly in decisions.md:584-593.
  - The swing rows (SLOS190H) were not spot-checked here.
- ✅ **Focused check 5: the budget test.**
  - `rail3v3Budget` and `railVaBudget` sum loads built from the cited figures. No total is hard-coded.
  - architecture.md:221 states the rule as "declared loads × 1.5 must fit the limit". The tests apply it as `normalA * 1.5 < ratedA` (`:134`), `totalA * 1.5 < 1 A` (`:148`) and `vin9vCurrent * 1.5 < 1 A` (`:163`). That is the rule as written.
  - Some 3.3 V inputs are point figures: the full design's 8.46, 112.1 and 22.18 mA, and 20 mA per LED. Each cites a power.md line and is labelled an allocation for Task 9, which is acceptable.
- ⚠️ **Focused check 6: allocations are recorded where later tasks will find them.**
  - Most are in place:
    - VA_ALLOCATION is exported (`supplies.ts:85`).
    - The LED, MIDI and gate allocations are in decisions.md:511-517.
    - The 3.3 V capacitance left for Tasks 8 and 9 is at :510.
    - Task 7 keeping the 0.40000 divider is at :586.
    - The plan says rulings bind from decisions.md (plan line 26).
  - Two are missing or questionable:
    - The report's "output stage ≤ 500 µA sink" allocation is not stated as an allocation in decisions.md. It appears only as the row used (:573, :576).
    - The package count may omit a stage (Minor 1).
- ✅ **Through-hole and provenance.** Every component is checked on disk for a through-hole footprint, an MPN and a source (`:120`). The new parts are entered in THT_PARTS with their rulings.
- ✅ **3.3 V: no dummy load.** The ruling is consistent with RECOM note 3 as the report quotes it. I did not fetch the RECOM sheet.

### Strengths

- **Diode tests are exact.** The diode-in-series test pins net membership exactly, so a bypass path or an extra load on VIN_MOD would fail it. It does not stop at checking that the diode exists.
- **The two-diode arrangement is argued from rule 6.** Separate diodes keep VIN_9V's capacitors from back-feeding VIN_MOD, and the ports cannot be kept apart any other way.
- **Choosing the LM2940-12 as a clamp is sound and well argued.**
  - Being a tracking LDO, it bounds VA_PROTO by construction.
  - The 5 mA row condition was noticed and met with a dedicated load, not assumed.
  - The 15 V alternative is rejected with numbers.
- **The 9 V shortfall is surfaced honestly.** The supporting test would fail if the shortfall disappeared, and the full-scale thresholds (VA ≥ 9.27 V, adapter ≥ 9.84 V) are given.
- **Every figure in `supplies.ts` carries its source string.** Allocations are labelled as allocations, with the task that holds them.

### Issues

**Critical:** none.

**Important (cannot be trusted until fixed):**

1. **The LM2940 quiescent current is used outside its stated condition, in the very operating mode the ruling says is the only one.**
   - `supplies.ts:45` takes `quiescentMaxA` = 15 mA from the row whose condition is "VOUT + 2 V ≤ VIN ≤ 26 V, IOUT = 5 mA, TJ = 25 °C" (SNVS769J p. 7).
   - CR-SEED-VA-PROTO (decisions.md:544-547) rules that on every S-1 adapter the part is in dropout or tracking.
   - SNVS769J p. 1 and §7.1 say: *"Higher quiescent currents only exist when the regulator is in the dropout mode (VIN − VOUT ≤ 3 V)."*
   - p. 9 Fig. 5 (typical) shows the quiescent current rising in dropout to about 40-50 mA at a 100 mA load, and to about 135 mA at 1 A.
   - No guaranteed figure is published for dropout. So the 136 mA d_9v current and its vF of 0.375 V (decisions.md:491-495; `vin9vCurrent`, `supplies.ts:178`) rest on a figure that does not apply.
   - The conclusions probably survive: even 135 mA of ground current keeps d_9v × 1.5 under 1 A, and VA_PROTO min moves by only a few mV. That makes the 9 V shortfall marginally worse.
   - The constraint is still explicit: a figure is not stood in for, and what depends on a missing figure stays open.
   - **Fix:**
     - Record that the dropout ground current has no guaranteed figure.
     - Either carry Fig. 5 as a labelled typical allowance (and name the bring-up measurement that settles it), or use a stated conservative bound.
     - Re-derive the d_9v current and the headroom table from it.
     - Correct the decisions.md text, which calls the 15 mA "the LM2940's 15 mA quiescent maximum".

**Minor:**

1. **The VA_PROTO package allocation may omit a stage** (`supplies.ts:85-89`; decisions.md:559-563).
   - It counts u_vmid plus three signal duals: common input, Seed input level and Seed output level.
   - Plan Task 8 also builds a "common stage". This ruling's own headroom analysis is about "the op-amp that produces the jack's output level", which in the full design is the output difference amplifier (analog.md:94, :198).
   - If Task 8's common stage holds an op-amp, the count is five packages, not four.
   - The margin is large (23.8 mA against 1 A), so no pass or fail changes. But a later task told to "hold" four packages would appear to breach it.
   - **Fix:** confirm the stage list against Tasks 7 and 8 and amend the count.
   - Separately, the budget will not re-check itself when those blocks land unless they edit VA_ALLOCATION. Consider having the board-level task count TLC2272 packages on VA_PROTO from the composed network.
2. **The "≤ 500 µA sink per output stage" allocation is in the report only.** It should go into decisions.md as an allocation Task 8 holds, beside the 1 mA per channel (decisions.md:576 states only the row used).
3. **`vaProtoMax()` is a constant, so the test cannot fail on the tracking case.**
   - The tracking case (VA ≤ VIN_9V at the adapter's high end) is argued in prose and not computed. A test that computed the tracking maximum from the adapter max and tolerance would back the "every input" claim.
   - decisions.md:545 says VIN_9V "is below 12 V" on S-1 adapters. With a 12 V adapter 5 % high it is about 12.25 V, still below the 13.6 V regulation threshold, so the conclusion stands but the sentence is not exact.
4. **The pass-through drop uses the dropout row.** That row is ≤ 0.2 V at 100 mA, defined at the edge of regulation. The prototype operates in deep tracking at about 24 mA. Fig. 1 suggests this is conservative, but no row guarantees it. It is noted in the source string; the headroom table should say so too.
5. **Two test checks are narrower than their names.**
   - The no-dummy-load test (`:82-88`) only catches a resistor oriented `a` = rail, `b` = GND. One oriented `a` = GND, `b` = rail escapes.
   - The `3V3_D` scan (`:78`) reads unit pins only, not package pins.
6. **The quoted full-scale threshold is slightly low.** `stageHeadroom(9.27)` = 7.674 Vp-p, still under 7.677, so the threshold is about 9.273 V. This is a rounding detail in the quoted 9.27 V and 9.84 V figures.
7. **The temperature range is not recorded.** LM2940C (CT) parts are specified from 0 to 125 °C (p. 4 §6.3), and the 11.40-12.6 V "full range" row covers that range only. It is irrelevant on a bench, but worth a clause in the ruling.

### Assessment

**Task quality: Needs fixes.**

The block meets the brief. The diode is in series to the contract VIN_MOD, nothing touches pin 38, the ports are complete, the budgets are computed with the 1.5× rule as architecture.md states it, and the VA_PROTO bound under 16 V is correct. The headroom finding is honest, and its test is a real assertion.

One data-sheet figure, the LM2940's 15 mA quiescent current, is applied outside its stated condition, in exactly the dropout mode the ruling says the part always runs in. The data sheet warns explicitly that quiescent current is higher there. The numbers that depend on it (d_9v current, vF, the VA_PROTO minimum) need re-deriving with the gap recorded, though the pass or fail outcomes are expected to hold.

Minor 1 and 2 should be settled before Tasks 7 and 8 start, since those tasks are told to hold these allocations.
