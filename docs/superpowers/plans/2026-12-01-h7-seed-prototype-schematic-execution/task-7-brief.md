### Task 7: Audio input: common stage, selectors, Seed level stages

**Files:**
- Create: `circuits/h7-seed-prototype/blocks/audio-in.ts`
- Create: `circuits/h7-seed-prototype/levels.ts`
- Test: `tests/circuits/h7-seed-prototype-audio-in.test.ts`

**Interfaces:**
- Produces:
  - `audioInBlock(): Network`. Ports: `FX_IN_L`, `FX_IN_R`, `CODEC_IN_L`, `CODEC_IN_R`, `SEED_AUDIO_IN_L`, `SEED_AUDIO_IN_R`, `VA_PROTO`, `VMID_PROTO`, `GND`.
  - Selector header ids `sel_in_l` and `sel_in_r`. Pin 1 is the Seed side, pin 2 the centre (the common stage's output), pin 3 the codec side.
- `levels.ts` exports:
  - `type Figure = { status: "verified"; value: number; source: string } | { status: "provisional"; low: number; high: number; basis: string; settledBy: string }`. A verified figure comes from a published circuit or data sheet. A provisional one is a bounded assumption, says what it rests on, and names the measurement that settles it.
  - `CODEC_PATHS: Readonly<Record<"seed-rev5" | "seed-rev7" | "board", { inFullScaleVpp: Figure; outFullScaleVpp: Figure; headerToCodecGain: Figure; pinBiasV: Figure; pinAbsMax: { low: number; high: number; source: string } }>>`. `headerToCodecGain` is the transfer from the Seed's header pin to the codec chip's pin. For `board` it is 1 (no Seed between). For seed-rev5 it comes from `SCH-R5` sheet 4. For seed-rev7 it is provisional.
  - `stageGain(network: Network, from: string, to: string, trim: number): number`, a nodal solution at 1 kHz, with `trim` from 0 to 1 over the trimmer's travel.
  - `type CheckResult = { status: "pass" } | { status: "fail"; detail: string } | { status: "open"; detail: string; settledBy: string }`. A check that rests on a provisional figure can return `pass` only when it passes at both ends of that figure's bounds. Otherwise it is `open`, never `pass`.
  - `levelReach(path, network, trimSweep): CheckResult` and `pinSafety(path, network, trimSweep): CheckResult`.

**Requirements** (spec, "What each selector pin carries" and "Levels and polarity"):
- The common stage takes the jack's full scale of 7.63 Vp-p (`analog.md` §6.5).
- The codec side reaches the board codec's full scale (`analog.md` §6.1: 0.6 VCC).
- The Seed side, through a trimmer, reaches each Seed revision's full scale.
- Data sources:
  - WM8731 full scale from its data sheet (Cirrus Logic);
  - PCM3060 from SLAS533B;
  - the Seed's own input network from `SCH-R5` sheet 4.

  Rev7's onboard network is unpublished (contract S-11, "U"). Its `headerToCodecGain` and `pinBiasV` are provisional: Rev5's figures with a ruled margin each way, recorded as a ruling. The trimmer range is chosen to cover those bounds. Nothing in this plan claims a Rev7 figure as verified, and Rev7's checks are expected to come out `open`.
- Both outer pins of a selector sit at the same DC level.
- **The safety check works in pin voltages, not gains.** For each path it computes the codec pin's extremes: the DC bias, plus or minus half of 7.63 Vp-p times the stage gain and times `headerToCodecGain`. It then compares them with the pin's absolute-maximum range from the data sheet.
- **The trim sweep covers the whole travel.** It runs over at least 101 evenly spaced trim settings from 0 to 1, and a test asserts the stage gain is monotonic in trim over that sweep. That is what justifies treating the endpoints as the bounds of the adjustment.

- [ ] **Step 1: Write the failing tests:**
  - `selector outer pins sit at one DC level`;
  - `stage gain is monotonic over the trimmer's travel`;
  - `levelReach` is `pass` for seed-rev5 and board, meaning some trim gives full scale within 0.5 dB;
  - `levelReach` for seed-rev7 is `pass` only if it passes across the whole provisional bound, and otherwise `open` naming the bring-up measurement. The test asserts it is not `fail`, and that an `open` result carries `settledBy`;
  - `pinSafety` is `pass` for seed-rev5 and board. For seed-rev7 it is `pass` or `open`, never `fail`;
  - negative control: a `CheckResult` from a provisional figure that passes at one bound and fails at the other is `open`, not `pass`;
  - negative control: a fixture stage whose extreme trim puts the pin 0.1 V past its absolute maximum returns `fail`;
  - polarity: the inversions counted from the jack to each codec side.
- [ ] **Step 2:** Run the tests. Expected: FAIL.
- [ ] **Step 3:** Implement, recording each value's derivation as a ruling or citation.
- [ ] **Step 4:** Run the tests. Expected: PASS.
- [ ] **Step 5:** Commit: "h7 Seed prototype: audio input stages and selectors".

