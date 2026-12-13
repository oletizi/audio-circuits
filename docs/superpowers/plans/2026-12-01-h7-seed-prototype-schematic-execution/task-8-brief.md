### Task 8: Audio output: Seed level stages, selectors, common stage, relays

**Files:**
- Create: `circuits/h7-seed-prototype/blocks/audio-out.ts`
- Create: `circuits/h7-seed-prototype/blocks/bypass.ts`
- Test: `tests/circuits/h7-seed-prototype-audio-out.test.ts`

**Interfaces:**
- Produces:
  - `audioOutBlock(): Network`. Ports: `SEED_AUDIO_OUT_L`, `SEED_AUDIO_OUT_R`, `CODEC_OUT_L`, `CODEC_OUT_R`, `FX_OUT_L`, `FX_OUT_R`, `VA_PROTO`, `VMID_PROTO`, `GND`. Selector ids `sel_out_l` and `sel_out_r`, with the same pin order as Task 7.
  - `bypassBlock(): Network`. Ports: jacks J_IN_L, J_IN_R, J_OUT_L and J_OUT_R inside; `FX_IN_L`, `FX_IN_R`, `FX_OUT_L`, `FX_OUT_R`, `RELAY_EN` (contract), `V_COIL`, `GND`.

**Requirements:**
- The common stage carries `analog.md` §7.3-7.4: C_DC 22 µF, R_B 100 kΩ, R_S 100 Ω and C_O 220 pF, cited, with through-hole parts per Task 4.
- The Seed side has a trimmer stage. Its gain makes each Seed revision's full scale give the full design's output level (`analog.md` §7.2, 7.59 Vp-p into 10 kΩ) within the trimmer's range.
- The bypass wiring follows `analog.md` §8: coils off means each input jack is wired to its output jack.
- Polarity per path is counted. Where the Seed path inverts once, `docs/h7-seed-prototype/firmware-notes.md` says the Seed path's samples are negated.

- [ ] **Step 1: Write the failing tests:**
  - `selector outer pins sit at one DC level`;
  - `levelReach` on the output side: `pass` for seed-rev5 and board, and `pass` or `open` for seed-rev7, as in Task 7;
  - bypass continuity with the coils off;
  - polarity matches the firmware note.
- [ ] **Step 2:** Run the tests. Expected: FAIL.
- [ ] **Step 3:** Implement.
- [ ] **Step 4:** Run the tests. Expected: PASS.
- [ ] **Step 5:** Commit: "h7 Seed prototype: audio output stages, selectors and bypass relays".

