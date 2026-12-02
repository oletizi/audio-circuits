### Spec Compliance

- ✅ **Transcription, ADC driver (analog.md §6.1, §6.5).** `adcDrvBlock` (circuits/h7-platform/pedal/adc-drv.ts) is included unchanged (codec-path.ts:130 `CODEC_PATH_REUSED`). Checked against analog.md:159 and :176 part by part: C_AC 22 uF + toward U_IN, R_IN = R_FA 10.0k, C_FA 47p, VBIAS_x 2 x 2.00k from 5V_A with 10 uF per channel, R_O 100 ohm, 2.2 nF at the pin, U_ADC on 5V_A. IN_FOLLOW_x is rebound to CODEC_IN_x (codec-path.ts:138-139). The test confirms CODEC_IN_x's only member is `adc_drv_c_ac_x.a` and that VINL/VINR join codec pins 25/26 and R_O (test:133-140).
- ✅ **Transcription, difference amp (analog.md §7.1, line 198).** codec-path.ts:59-75 has C_A 10u on both legs, R1 = R2 = 20.0k, R_F = R_G = 19.1k, C_F = C_G = 47p, and R_G/C_G to VMID_PROTO per the ruling. It uses out.ts's ids and nets but stops at the op-amp output. **Leg check:** VOUTx+ -> C_A+ -> R_D1 -> OUT_INV_x -> `in-`, and VOUTx- -> C_A- -> R_D2 -> OUT_NI_x -> `in+` (codec-path.ts:66-69, :82-83). This matches analog.md:198 and out.ts. The codec drives pin 20 = VOUTL+ and 19 = VOUTL- (codec.ts, unchanged). The test traces this for all four legs, and a swap would fail it (test:91-96). §7.3-7.4 parts are absent, asserted at test:108-109.
- ✅ **Reused blocks wired as the pedal wires them.** pedal-board.ts:112 binds every port by identity under the prefixes codec_sup / codec / sai_iso / adc_drv. This block does the same, with only three rebinds: PF_TRIP -> GND and IN_FOLLOW_L/R -> CODEC_IN_L/R (codec-path.ts:134-140). The ports that join the blocks all meet on same-named nets: 5V_A_CODEC (supply r_5va -> codec, codec_sup), 3V3_CODEC, XO_OUT, CODEC_RST_N, BCK/LRCK/DOUT/DIN_CODEC, VINL/R, VOUTx±. `git diff --stat 6e351f72 71d1460e` touches no file under circuits/h7-platform/.
- ✅ **SAI reaches the contract nets through the isolation buffer.** sai-iso.ts (unchanged) runs DOUT/LRCK/BCK_CODEC -> U_ISO_M -> 470 ohm -> contractNet(CODEC_DOUT/LRCK/BCK), and contractNet(CODEC_DIN) -> U_ISO_C -> DIN_CODEC. module-interface.json:1850/1905/1958/2013 give pins 32-35 as CODEC_DOUT/DIN/LRCK/BCK. The four nets are ports, through `contractNet` (codec-path.ts:144).
- ✅ **"All SMD" reads the pads.** test:156-163 calls `footprintPadKinds(fp, DIR, PROJECT_FOOTPRINT_LIBRARIES)`, which parses the `.kicad_mod` on disk (lib/kicad/footprint-pads.ts). It asserts `tht: 0` and `smd > 0` for every component, with no exception, as ruled. It does not match on names. `withFootprints` is strictly exhaustive in both directions (footprints.ts:9-24), and so it covers "every component has a footprint" as well.
- ✅ **PF_TRIP tied inactive, as a ruling.** CR-SEED-PF-TRIP in decisions.md cites codec-sup.ts's Q_PFR gate and power.md:142. Test:142-146 asserts that q_pfr pin 1 is on GND and that no PF_TRIP net is left.
- ✅ **Supply per the ruling.** `ldo5v(VIN_9V, "5V_A")` plus R_5VA 0 ohm to 5V_A_CODEC (codec-path.ts:50-56). VIN_9V is Task 5's net after the diode (blocks/power.ts:62). U_OUT is on VA_PROTO and U_ADC on 5V_A (test:118-131).
- ✅ **The budget and headroom tests compute from cited figures and could fail.** codec-supplies.ts cites each figure (analog.md:105/:142, power.md:474-478). I recomputed them independently with `bun -e`: VA 28.85 + 6 = 34.85 mA, x 1.5 = 52.3 mA; d_9v extra 67.55 mA and 250.0 mA at 8.55 V; LDO input 8.107 V; U_OUT 7.566 / 7.118 / 9.952 Vp-p at VA_PROTO 8.359 / 7.907 / 10.769 V. All match decisions.md's table and the report, and the dB figures (-0.13, -0.66) also check out. The 12 V pass and the 9 V shortfall tests (test:184-192) move with any figure. The d_9v and LDO-dropout tests have real margins.
- ✅ **Headroom figure.** `codecOutputHeadroom` (codec-supplies.ts:62-69) follows `stageHeadroom`'s VMID spread method and adds U_OUT's offset at noise gain 2 and the 0.35 V edge at RL = 10k. The 9 V shortfall is recorded rather than hidden.
- ⚠️ **The ports go beyond the brief's list.** VA_PROTO and VMID_PROTO are added. The controller ruling requires them, since U_OUT is on VA_PROTO and R_G returns to VMID_PROTO, so this is correct, but the brief's Produces line is now out of date.

### Strengths
- The reused blocks are byte-for-byte the pedal's, with footprints applied to each block's own ids before `include()`. Their ids are re-checked against each block's own `build()` (test:148-154), so nothing is copied.
- The leg-assignment test traces the circuit rather than looking up named nets, and it stops at supplies and at feedback nodes. It would catch a swapped leg on either channel.
- The task did not paper over the dispatch's infeasible first ruling (U_OUT on 5.024 V cannot swing 7.677 Vp-p). It stopped and asked, and the cost of the second ruling is recorded: the shared VMID_PROTO follower couples the channels.
- The extensions to supplies.ts are behaviour-preserving: `vin9vCurrent` and `vaProtoMin` delegate with 0.

### Issues

**Critical:** none.

**Important:** none.

**Minor:**
1. The VA_PROTO budget test is mostly tautological. Its first expectation recomputes `codecVaExtraA`'s own formula (test:171), and the second has about 19x margin (52 mA against 1 A). The test is honest but weak. It is acceptable because the brief asked only that the budget be tested with the 1.5x rule.
2. **C_AC's polarity rests on a DC level this task does not set.** EEE-FT1E220AR is placed + toward CODEC_IN_x, with VBIAS_x about 2.51 V on its other side. In the full design, U_IN holds that side at VMID_x (about 4.2 V). On the prototype it holds only if Task 8 keeps the codec side of the input selector at VMID_PROTO (about 3.9-6.3 V). This dependency is not recorded for Task 8. Recommend a line in CR-SEED-CODEC-PATH-SUPPLY or in the Task 8 brief.
3. The LDO's dissipation is not re-checked for the prototype. power.md:480's table (0.433 W at 12 V) assumes the full design's RθJA 63.4 °C/W. On the Seed board VIN_9V reaches 12.6 V. The part is unfitted and this was not in the brief. Worth a sentence when the part is fitted.
4. VMID_PROTO's TLC2272 follower now carries both channels' R_G signal current (about 51 uA peak each, analog.md:150). The coupling cost is recorded. Task 5's allocation for u_vmid's channels is not revisited, but the amounts are far inside it.
5. decisions.md carries the computed figures in prose (8.36 V, 7.57 Vp-p and so on) and names the test as the authority. The test does not assert those exact values, so if they drift, the prose goes stale silently (CLAUDE.md: "a figure in prose is a transcription with a date on it"). The hedge is present, and the values are correct today (recomputed above).
6. The offset term takes noise gain 2. At DC both inputs are AC-coupled, so the stage's DC noise gain is 1. The figure is therefore conservative by about 1.6 mV, which is negligible. It is noted only so that nobody "corrects" it the wrong way.

### Assessment

**Task quality: Approved.**

Every focused check passes on evidence:
- The ADC driver and the difference amplifier transcribe analog.md §6 and §7.1 with the correct leg assignment, and a test would catch a swap.
- The reused blocks are unchanged and wired by identity, as pedal-board.ts wires them. Only the ruled PF_TRIP and IN_FOLLOW rebinds differ.
- The SAI nets reach pins 32-35 through U_ISO_M and U_ISO_C.
- The SMD assertion reads pads from the footprint files.
- The budget and headroom figures recompute exactly from cited sources, and the headroom tests can fail.

No file under circuits/h7-platform/ changed. The minor items are things to record or hand forward (Task 8's input DC level especially), not defects in this block.
