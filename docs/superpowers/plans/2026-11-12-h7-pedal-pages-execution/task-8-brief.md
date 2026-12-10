### Task 8: Model the digital and controls group

Blocks: codec_sup, codec, sai_iso, expr_ref, controls_a, controls_b, fsw_led, usb and midi_i2c. U_ISO_M is the 4-unit 74LVC3G34, which needs Task 1.

**Files:** one file per block under `circuits/h7-platform/pedal/`; `pedal-board.ts`; the tests.

**Sources:**
- `analog.md` :63, :360, :370-407 and :486;
- `chk` CODEC-xx (:88-110), USB-xx (:205-217) and AIO-xx;
- `architecture.md` :137-178, :230 and :257;
- `bypass-relay.md` where relevant;
- the inventory's §1.3 B6–B8 and B13–B17;
- Task 3's constants.

The MIDI IN receiver, and any MIDI connector no source names, are left out of the model with a refusal-style comment naming the open row. Never model a placeholder.

- [ ] **Step 1: Write the failing tests:**
  - per block: its parts, values and ports;
  - the PCM3060's straps and decoupling against `chk:88-105`;
  - `checkDefaultPopulation(n: Network): string[]`, in `circuits/h7-platform/pedal/population.ts`, returns no findings for `h7Pedal()`. It asserts: MODE (pin 28) meets exactly the 220 kΩ and nothing else but its DGND end; DEMP (pin 2) meets the 4.7 kΩ pull-down and no pull-up to VDD; no component joins codec pin 1 or pin 2 to EXP_I2C_SCL or EXP_I2C_SDA;
  - **controls**, each a test-only copy of the codec block with one change, each of which `checkDefaultPopulation` must reject: a 0 Ω added from MODE to DGND; a 4.7 kΩ added from pin 2 to VDD; a 0 Ω added from pin 1 to EXP_I2C_SCL;
  - the SAI isolation: U_ISO_M and U_ISO_C directions and resistors against INTERFACE-PARTS-TO-MODEL's figures (`oi:45`);
  - the HW_REV divider against Task 3's constant;
  - the USB path against the carrier's equivalent where the sources make them the same circuit.
- [ ] **Step 2: Run them and confirm they fail.**
- [ ] **Step 3: Implement one block per commit.**
- [ ] **Step 4: Verify.** Narrow INTERFACE-PARTS-TO-MODEL. Commit and push.

