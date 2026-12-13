### Task 6: The board codec's path, unfitted

**Files:**
- Create: `circuits/h7-seed-prototype/blocks/codec-path.ts`
- Test: `tests/circuits/h7-seed-prototype-codec-path.test.ts`

**Interfaces:**
- Consumes:
  - `codecBlock`, `codecSupBlock` and `saiIsoBlock` (`circuits/h7-platform/pedal/`), unchanged;
  - Task 1 `withFootprints`;
  - Task 4 `CODEC_PATH_FOOTPRINTS`.
- Produces: `codecPathBlock(): Network`. Ports:
  - `CODEC_IN_L`, `CODEC_IN_R`: the ADC driver's inputs, the codec side of the input selectors;
  - `CODEC_OUT_L`, `CODEC_OUT_R`: the difference amplifiers' outputs, the codec side of the output selectors;
  - the four contract SAI nets;
  - `3V3_D`, `VIN_9V`, `GND`.

**Requirements:**
- The codec's supply chain is included: the 5V_A source the codec block needs, from `VIN_9V`.
- `PF_TRIP`, which the prototype has no supervisor for, is tied to its inactive level. That is a ruling, citing `codec-sup.ts`'s use of it.
- The ADC driver is transcribed from `analog.md` §6.
- Each difference amplifier is transcribed from `analog.md` §7.1, with these values verbatim and cited: R1 = R2 = 20.0 kΩ, R_F = R_G = 19.1 kΩ, C_F = C_G = 47 pF, and the inverting leg from VOUT+.
- Its output is the codec side of the output selector. §7.3-7.4's DC block and output network belong to the common stage (Task 8), not here.

- [ ] **Step 1: Write the failing test.**
  - VOUTL+ reaches the inverting input of the left difference amplifier, and VOUTL− its non-inverting input.
  - Every component has a footprint.
  - None is through-hole, except the through-hole oscillator if Task 4 found one: every other part is SMD by package.
  - The reused blocks' part ids appear unchanged under their include prefix.
- [ ] **Step 2:** Run the test. Expected: FAIL.
- [ ] **Step 3:** Implement.
- [ ] **Step 4:** Run the test. Expected: PASS.
- [ ] **Step 5:** Commit: "h7 Seed prototype: the board codec's path, footprinted and unfitted".

