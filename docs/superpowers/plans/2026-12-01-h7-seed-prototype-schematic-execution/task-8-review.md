### Spec Compliance

- ✅ Ports and selector pin order: `blocks/audio-out.ts:116-118, :133`; `blocks/bypass.ts:217`. Tested, exact.
- ✅ Common stage per §7.3-7.4, checked one connection at a time against `analog.md:127-128, :207, :211`. The follower's output (feedback tap) goes to R_S 100 Ω, then to the R_S/C_DC node. C_O 220 pF C0G runs from that node to GND. C_DC 22 µF (+ toward the op-amp) runs from it to FX_OUT_x, and R_B 100 kΩ from FX_OUT_x to GND (`audio-out.ts:142-146`). The network after the follower is intact and identical to the full design's after U_OUT; the values are tested verbatim.
- ⚠️ The follower (`u_ocom`, `audio-out.ts:139-141, :167-173`) goes beyond the spec's wording. The spec describes the common stage as "DC block, series resistor, RF filter and bleed, as `analog.md` §7.3-7.4" (spec:188-190). I judge the ruling sound: the passive network plus the 10 kΩ jack load presents 9.19 kΩ, under the carried 10 kΩ OPA1688 load. VA_ALLOCATION already gave "the common output stage" a dual. It is recorded as a controller ruling the owner may override (decisions.md CR-SEED-AUDIO-OUT). It is a unity follower, so it does not change polarity. The AC coupling (C_OIN and R_OCBIAS to VBIAS_OUT) keeps the centre at VMID_PROTO, which the spec's DC-level clause requires. The 0.421 VA bias is argued from SLOS190H's input ceiling, and `biasedFollowerVpp` re-derives it.
- ✅ Seed output level stage: C_SO bipolar in series, R_SO_BLEED, inverting gain 1.80-2.80 (`audio-out.ts:126-132`). The Seed pin DC is tested at 0 V for Rev5 and with no Seed, at both VA limits and both trim ends. The coupling corner and the WM8731's ≥10 kΩ load are tested.
- ✅ levelReach: rev5 pass (also at trimmer ±20 %), board pass, rev7 not-fail. The test allows `open`; the implementer reports pass at every corner. Target is 7.59 Vp-p into 10 kΩ (analog.md §7.2).
- ✅ Selector outer pins at one DC level: both configurations, VA 8.396 and 12.6 V, trim 0 and 1 (test "selector outer pins sit at one DC level"). r_cobias and r_obias hold pin 3 and the centre with the part unfitted or no shunt on.
- ✅ Centre load ≥ 10 kΩ, asserted at 20 Hz, 1 kHz and 20 kHz (83 kΩ).
- ✅ VA_ALLOCATION: five duals and eight channels, now counted over the composed power, audio-in and audio-out blocks.
- ✅ 9 V headroom stated plainly: the 12 V pass and the 9 V shortfall are both asserted.
- ✅ Bypass per §8, against `bypass-relay.md:86-101`. K_BYP_IN 3/2/4 = IN_TIP_L/BYP_L/FX_IN_L and 6/7/5 = IN_TIP_R/BYP_R/FX_IN_R. K_BYP_OUT is the same on the jack and FX_OUT side. Coils run 1 to V_COIL and 8 to RELAY_DRV (`bypass.ts:256-261`). With the coils off, IN_TIP_x reaches OUT_JACK_x only through BYP_x. Only jacks and relays touch the jack nets; the test asserts this, and a negative control with NC and NO swapped fails it. With the coils on, the effect path is selected.
- ✅ G6K-2P-Y contact mapping. I fetched Omron K106-E1-11 and read p. 6 myself. The G6K-2P-Y "Terminal Arrangement/Internal Connections (BOTTOM VIEW)" has the same numbering as the 2F-Y's top view, with coil + at 1 and − at 8. Its contacts are drawn the same way, so `RELAY_CONTACTS` (3-2, 6-7 off; 3-4, 6-5 on) matches.
- ✅ Suppressor orientation matches `bypass-relay.md:102`, with `diode(id, anode, cathode)` per `build.ts:93`: 1N4148 anode on DRV, Zener anode on V_COIL, cathodes joined.
- ✅ Jack ESD left open. CR-SEED-OPEN-ESD has a Task 8 note, and a test asserts that no ESD part is present.
- ✅ Polarity is counted and consistent. The test takes the inversions from the model's phase, input path plus output path, at three trims and both channels. Task 7's record (decisions.md:767) says the input inverts once on each path; the output adds one more, so each path inverts twice. The firmware note's table therefore says 2 and "no" for both paths. The note is written for a non-engineer and names a bench check with an asymmetric waveform. It matches the brief's conditional ("where it inverts once ... negated"): that condition does not arise here.
- ✅ No duplicated solver: `output-paths.ts` uses `levels.ts`, `nodal.ts` and the real `diffBlock`.

Focused run: the audio-out, bypass and audio-in test files give 108 pass, 0 fail.

### Strengths

- Each hardware figure is re-derived in code with its source (coil drive, flyback, follower swing, pin-current bound), and the shortfalls are asserted as shortfalls rather than hidden.
- The bypass continuity test is derived from a contact table and has a negative control.
- The VA_ALLOCATION count changed from arithmetic to counting the actual composed blocks, which is a stronger test than before.
- `pinSafety` refuses a path with no pin, loudly, rather than passing it.

### Focused checks

1. **§7.3-7.4 and the follower:** sound and recorded. The network after the tap is intact and polarity is unchanged (see above).
2. **Bypass and G6K mapping:** correct, and I verified it against the data sheet's p. 6 myself.
3. **Relay drive at 85 °C:** not a defect for a bench prototype. I re-ran `coilDrive()`: 2.853 V at 25 °C against a 2.4 V must-operate, and 2.801 V against 2.978 V at an 85 °C coil. Interpolating, the shortfall begins only above roughly 70 °C of coil temperature. That is far beyond a room-temperature bench, even counting coil self-heating before a re-pull-in. The estimate is also pessimistic: the gate's minimum is 2.58 V, not 2.0 V, and the curve on p. 4 of the TN0702 data sheet shows RDS at VGS 2 V flat near 3.6 Ω typical at 70 mA. The record is honest about all of this: the 50 mA row condition, V_COIL's "typical" ±3 %, and the unpublished 3V3_D. No change is needed. If the full design's 70 °C claim is ever wanted on this board, that would be CR-SEED-NFET's decision.
4. **TN0702 pads:** I fetched DSFP-TN0702 C080813 and read all five pages. Only two drawings bear on the pins. The p. 1 "Pin Configuration" is a perspective photograph naming SOURCE, GATE and DRAIN without numbers. The p. 5 N3 outline numbers the leads 1-2-3 in its front and bottom views without naming them. **No drawing in this revision ties a name to a number**, so the mapping does rest on reading the photo. The implementer's reading (S, G, D left to right, flat face toward the viewer) agrees with the outline's numbering. I checked the KiCad `TO-92_Inline` on disk: the flat-face silk line is at y = +1.85 and pad 1 is at x = 0, so pad 1 is on the left seen from above with the flat toward the viewer. Microchip's current product page refused the fetch (403), so I could not read a newer revision. The planned diode-test bench check before fitting is the right control, and the weakness is recorded.
5. **Power-down pop:** recorded, with a bring-up observation, but **the figure quoted is the full design's, not the prototype's**. See Important 1.
6. **Edits to earlier files:**
   - `LevelPath.pin` optional: the only producer, `input-paths.ts:106`, still sets it, and the earlier `pinSafety` fixture tests still pass.
   - `supplies.ts`: adds only a budget term, so the budget becomes more conservative. The existing tests are inequalities and still pass.
   - `diffBlock` export: one keyword.
   - Task 7 test: asserts 2 locally. The total of 5 is now asserted over the composed blocks in the Task 8 test, so nothing was lost.
   - All of these preserve behaviour.
7. **Polarity, note and Task 7:** consistent (see above).

### Issues

**Critical:** none.

**Important (cannot be trusted until fixed):**

1. **The power-down step recorded for the prototype is understated.** CR-SEED-BYPASS and the report both say "`analog.md` §8 tables a power-down step of up to 4.10 V ... that pop is not prevented". That 4.10 V comes from the full design's output collapsing from its VMID of 4.27 V (`analog.md:233`). On this board C_DC holds VBIAS_OUT, which is 0.421 × VA_PROTO. I computed that from the code: 5.37 V worst case at VA_PROTO's 12.6 V maximum with 1 % resistors, and 3.53 V at a 9 V adapter. So at a 12 V adapter the step that can reach the jack is about 5.4 V, roughly 30 % more than the figure recorded. The hazard is recorded, but its size on this board is not.
   - **Fix (doc only):** state the prototype's own bound in CR-SEED-BYPASS, "about VBIAS_OUT, up to 5.37 V at VA_PROTO 12.6 V, 3.5 V at 9 V". Cite the full design's 4.10 V only as context. Correct the report's line as well.

**Minor:**

1. `flybackPeak()` takes the coil current at −40 °C but compares it against BVDSS at 25 °C. On p. 4's curve BVDSS is about 0.95× at −40 °C, roughly 19 V, so 18.05 V still clears it. The corners are inconsistent, though, and the margin narrows to about 1 V. It is irrelevant on a room-temperature bench; either note it or use 25 °C for both.
2. The follower departs from the spec's literal "passive network" description of the common stage. It is recorded as a controller ruling. Make sure the owner sees it among the Task 8 rulings he may override, since it is a circuit addition rather than a value choice.

### Assessment

**Task quality: Needs fixes.**

The circuit, the bypass wiring, the relay mapping, the polarity count and the edits to earlier tasks' files are all correct, and they are well tested against data sheets I checked myself. The one fix needed is in the record: the unprevented power-down pop is quoted at the full design's 4.10 V, but this board's own figure is about 5.4 V at a 12 V adapter. That is a figure an agent copied from one design to another, and per CLAUDE.md a carried figure is a claim to test. The fix is a few lines in `decisions.md` and needs no code change. Once it is made, the task can be approved.
