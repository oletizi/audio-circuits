Task 6 review: the h7 Seed stack's conditions, bom.json files and set (58fcf7fe..8793e932)

Reviewer read: the brief, constraints.md, the task report; all seven circuits/h7-seed-stack/bom/*.ts at HEAD; the six
bom.json files, bom-set.json, the set Makefile and the perfboard.json diffs; the resistor/pot declarations in
circuits/h7-seed-bench/blocks/{io,audio-in,audio-out,bypass,power}.ts (and the audio-out nets/channel function in
full); docs/h7-platform/analog.md (sections 3, 6.6, 10.1-10.2), power.md:409 and :460; the head of
tools/bom/rail-bound.ts; and TI SLOS190H (TLC2272) pp. 4-6 and 17, fetched from ti.com. No tests re-run, nothing
mutated.

Spec compliance: ✅ (structure), with one bound that does not meet the ruling (C1 below)

- Rails taken from the model: yes. conditions.ts imports vaProtoTrackingMax, vaProtoMax, rail3v3MaxV and RAIL_MAX_V
  rather than retyping; the one literal (io_VBUS 5.5 V) is cited. 12.6 V is the highest rail on every board; the
  1270 ohm threshold arithmetic is right (12.6^2 / 0.125).
- Every part the rail refuses has a bound: yes. I listed every resistor and pot in the five blocks: the only
  resistors below 1270 ohm are the four 0R links (power), io r_exp_out, r_det, r_txs, r_mgp (1k), r_ra1-4 (130),
  r_rc (10), r_rb (220), r_rd (270), audio-in r_rf (1k), audio-out r_s (100). The trimmers are the two rheostats on
  each audio board. All are bounded; nothing else needs one. The tool would refuse a missing one anyway.
- ratedWatts 0.25 with the parts-list design's words: yes.
- Purchasing: all six bom.json and bom-set.json carry prototype, 0.1, 100, 0.15, 0.5, matching the constraints
  word for word. sets 1, six boards.
- excluded: exactly the ESQ-132-14-G-D and ESQ-114-14-G-D lines per board, `why` verbatim with the owner's words.
- extras: one socket per DIP part. The BOM.md DIP rows are U3 (power), U17/U18/U19 (io), U4/U5 (audio-in), U6/U7
  (audio-out), and the extras match them in count and pin count. Ids follow parts/socket-dip16-open-frame-tin-7.62mm.
- lines left empty; set Makefile includes make/bom-set.mk.
- No tools/ change; the new files sit in circuits/h7-seed-stack/bom/, which the freeze glob
  `circuits/h7-seed-stack/*.ts` does not match.

Bounds checked

| Part | Claim | My check | Verdict |
|---|---|---|---|
| audio_out_r_s_l/r (100 ohm) | 30 mA, "no maximum is published"; 0.09 W, required 0.25 | SLOS190H p. 5, 6.1 Absolute Maximum Ratings: "Output current, IO ±50 mA", plus total current into VDD+ ±50 mA. A maximum IS published. Note 4 (unlimited short duration) means the part survives a short, which is not a cap below 50 mA. With C_DC in series, a shorted jack carries sustained AC that clips at the output's current limit. At 50 mA: 0.05^2 x 100 = 0.25 W, required 0.5 W. Also Fig. 20's axis tops at 16 mA, not 12 (its curve is about 12.5 mA); Fig. 21 tops at 15 mA (curve about 15 mA at -75 C) | ❌ Critical (C1) |
| io_r_rc (10 ohm) | 79.98 mA, ring shorted to tip; 0.064 W | Arithmetic right (3.399 / 42.5). Premise ignores an external source on the tip: our MIDI OUT cabled to another CA-033 3.3 V MIDI OUT (a common mis-patch) puts their pin-5 driver, idle high at 3.3 V through their RC 10 ohm, onto our tip and our RC 10 ohm to GND: up to 3.47 / 20 = 0.17 A, 0.29 W, before doubling, if their driver can source it. A logic gate's output resistance limits that in practice, but the basis does not say so. The sibling io_r_rb bound does consider an external transmitter, so the two bases are inconsistent | Important (I1) |
| io_r_rb (220 ohm) | 20 mA from a 5.25 V transmitter through 42.5 ohm; 0.088 W | The arithmetic is right. It pairs 5 V supply with 3.3 V-class series resistance, which is conservative. Zero-impedance source: 0.2506 W required (reported). The H11L1M LED's forward drop, credited as 0, would bring that under 0.25. The judgement is stated | OK, stated judgement |
| io_r_ra1-4 (130 ohm) | 3.399 V; 0.0889 W, required 0.178 | Ring shorted to GND with Q_MIDI on: right. At -1 % it is 0.0898 W, required 0.180. The link current already uses -1 %, so the two are inconsistent but the effect is negligible | OK |
| io_r_det (1k) | 8.513 V | -5 V ring limit (analog.md:331) plus the pin at VREF_A. Conservative: a pin with 100k to GND would not sit at VREF_A while the ring is at -5 V | OK |
| io_r_exp_out (1k) | 3.513 V | MCP6002 on VREF_A into 100 nF at 0 V; the steady worst case is an unpowered ADC pin clamping, still at most VREF_A | OK |
| io_r_txs (1k) | 3.513 V | TX high with V_MIDI unpowered, as blocks/io.ts:138 names | OK |
| io_r_mgp, io_r_rd | 3.399 V | Whole of V_MIDI across, the right worst case | OK |
| power_r_link_coil/led/midi/pu (0R) | 0.110 / 0.0687 / 0.127 / 0.00275 A | 0 W whatever the figure. Sources checked: rail3v3Loads lookup throws on a missing name; LED is 100 ohm with Vf 0 (panel.ts:31); MIDI sums the right loads; PU is 8 x 10k (panel.ts:17-27). Fine for checking the jumper's current rating | OK |
| audio_in_r_rf (1k) | 1 mA (judgement) | IN_RF's only DC load is r_pd 22M (audio-in.ts:85), so no DC stands across it. Even the whole 12 V across 1k at infinite frequency is 0.144 W (required 0.288). 1/4 W holds it to 11.2 mA, so the judgement has about an 11x margin | OK |
| audio_in_rv_lvl (10k rheostat) | 0.573 mA | Topology confirmed at audio-in.ts:95-99: ccw = LVL_FB, wiper = cw = SENSE, r_lin from SEL_SEED to INV. Series current = r_lin's | OK |
| audio_out_rv_olvl (20k rheostat) | 0.806 mA | Topology confirmed at audio-out.ts:101-103. The C_SO power-up offset is included | OK |

Rails: 12.6 V is the right highest rail and the right bound for unbounded resistors. I checked the resistors that can
see an external jack voltage, which can exceed the rail in sign: r_pd 22M, r_div_top 1.5M (behind c_in), r_b 100k,
r_tip 22k, r_tip_pd 10M, r_expin 2.2M, and r_ref 3.3k (8.5 V at a -5 V ring, 22 mW). None comes near 0.125 W.

Findings

Critical

- C1. circuits/h7-seed-stack/bom/audio-out.ts:14-18, :24-25, :40-41. The audio_out_r_s bound rests on a premise the
  datasheet refutes. "No maximum is published" is false: SLOS190H p. 5 table 6.1 gives output current IO ±50 mA. Under
  the controller's ruling, a judgement "takes the worst case", and the only published ceiling is 50 mA. That puts
  0.25 W in the 100 ohm, so the tool asks for 0.5 W, over 1/4 W. That is the "stops the task for the owner" condition.
  The 30 mA figure is twice a typical curve, a judgement that is not the worst case the datasheet offers, and the
  report never mentions the IO rating. The cited axis is also misquoted: Fig. 20's axis tops at 16 mA, not 12.
  Remedy: put this to the owner rather than re-pick a figure. Options include a 1/2 W part on R35/R43 (the model's
  part, so the owner's call), or ruling a sustained shorted output out of the design envelope with his words in the
  basis. Either way, correct the basis text and module comment to cite the ±50 mA rating.

Important

- I1. circuits/h7-seed-stack/bom/io.ts:23, :71-77. The io_r_rc basis bounds only internal shorts and ignores an
  external driver on the MIDI OUT tip. The MIDI IN bound considers exactly that kind of driver. The out-to-out
  mis-patch against a 3.3 V CA-033 transmitter idealises to 0.29 W in RC before doubling. A real source is
  impedance-limited, but nothing in the basis says what limits it. The platform's own analysis (power.md:460) covers
  only cable shorts, so this is a judgement the model does not settle. Either state it in the basis (for example,
  "mis-patch to another transmitter is outside the design; the platform analyses only cable shorts, power.md:460"),
  or bound it by a stated source impedance, or raise it with C1.

Minor

- M1. circuits/h7-seed-stack/bom/conditions.ts:42. io_VBUS is 5.50 V, while analog.md:494 takes VBUS at 5.555 V
  (5.50 + 1 %). It has no effect, since 12.6 V bounds everything and r_vbus_top/bot are rated over the rail, but the
  figure should match the platform's.
- M2. The capacitor rule follows from 12.6 V x 1.2 = 16 V. A jack-side coupling capacitor can see more: c_in with
  the jack at -12 V and its divider side near VMID is about 18 V, or about 22 V once multiplied by 1.2. The report
  says every model capacitor is 35 V or more, which would cover it; I did not check every capacitor's rating.
  Worth a sentence in conditions.ts so the 16 V figure is not read as the stack's real capacitor requirement.
- M3. circuits/h7-seed-stack/bom/io.ts:95. raBound returns an inline object type instead of `PartBound`, the
  type the other modules use.
- M4. The RA per-part figure uses nominal 130 ohm, while the link currents use -1 % (0.0889 vs 0.0898 W).
  Negligible, but inconsistent.
- M5 (carried from the report, outside this task). A pcb-branch board's `make check` does not run the BOM check hook,
  so a stale BOM.md on the six stack boards is caught only by the set's `make check` comparing its own BOM.md. This
  bears on Review Focus 5 and should go to the controller.

⚠️ Cannot verify

- That every stack capacitor is rated 35 V or more (M2). I did not read each catalog entry.
- The real short-circuit current of the TLC2272 at VA 12.6 V and 0 C: TI gives only typical curves, plus the ±50 mA
  absolute maximum.
- What the bus actually carries per board beyond the tool's port check (taken from the report and the tool's
  refusal behaviour).

Verdict: Changes requested (C1 must go to the owner; I1 needs a stated judgement or a bound).
