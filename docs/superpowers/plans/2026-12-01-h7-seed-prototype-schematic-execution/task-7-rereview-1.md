Task 7 re-review, fix round 1 (893a2db7..7f25e3a6). Tests: audio-in + nodal, 57 pass, 0 fail.

1. ADDRESSED. C1 is KEMET C320C111F3G5TA, 110 pF C0G 1 %; the value is unchanged, so the response is unchanged (parts.ts:311-312; decisions.md CR-SEED-AUDIO-IN-PARTS). Mouser stock 216 is the implementer's lookup; I did not re-query it.
2. ADDRESSED. R_PD is Vishay VR25000002205JA100. The data sheet is cited by document number, revision, page and URL (parts.ts:319-323). The 0207/P10.16 footprint is on disk, and a 0.8 mm drill takes 0.58 mm leads. The 6.3 mm drawn body against the part's 6.5 mm maximum length is recorded for the layout.
3. ADDRESSED.
   - c_seed_x sits between LVL_SENSE_x and the header, and r_seed_bleed_x 1 MOhm runs from the header to GND (audio-in.ts:100-103).
   - The DC test can fail: it requires the header at 0 V and LVL_SENSE at VA/2 for 3 loads x 2 configurations x 2 trims x 2 VA values (test:675-687). My solve gives header 0, sense 6.30.
   - The corner test covers all three loads (test:688-698).
   - The bring-up step is recorded (decisions.md CR-SEED-SEED-COUPLING).
   - The bleed against a DC-coupled Rev7 (10k to 0.5 VCC) pulls the bias by about 1 %, inside the 0.90-2.40 V bound. That is prose arithmetic only; the analysis load returns to GND.
   - Selector property: intact. C_SEED is downstream of the level stage, which is downstream of selector pin 1, and the selector DC test now names the specific nets with no `??` (test:647-655).
4. ADDRESSED.
   - overdrive.ts reads R_S from the block and uses cited figures: vaProtoMax, the pinAbsMax - 0.3 supply, the pinBiasV bounds, and the PCM3060 10 mA rating at SLAS533B p. 2.
   - It can fail: with R_S at 1.0 k the Rev7 bound is 11.7 mA, over the 10 mA rating (test:716).
   - The bound is conservative. It takes the clamp at the rail and a settled-from-rail start, and credits neither the codec's input resistance nor ESR.
   - The Rev5 current is recorded as unrated, and the bring-up rule is recorded.
R_S doubts:
- Inside the loop: confirmed. LVL_SENSE is 3.4946 Vp-p at full trim for Rev5, Rev7 7k and Rev7 13k alike.
- Swing: the op-amp output rises to 4.91 Vp-p on the Rev7 7k load, still inside the 6.81 Vp-p of guaranteed room at a 9 V adapter. The test checks only the Rev5 load (test:298-305), so that is Minor a below.
- Stability: at loop frequencies the load is resistive, because 10 uF is a short there. The only extra loop pole is R_S 2.2k with stray capacitance at LVL_SENSE (about 3.6 MHz at 20 pF), and no analysis of it is recorded. Minor b.
New Critical/Important in the fix diff: none.
Minor:
- a. The swing test covers Rev5 only. Add seed-rev7-low.
- b. No stability note for the in-loop R_S with stray capacitance at the header.
- c. C1's 25 V justification covers DC only. Through C_IN, a step at the jack (no ESD clamp is fitted) puts about 0.6 of it across C1.
- d. With the Seed unpowered and the board powered, the Rev7 overdrive current is 12.6/2200 = 5.73 mA. That is above the stated 5.32 mA and still under 10 mA.
Verdict: all four Important findings ADDRESSED. Task 7 may proceed.
