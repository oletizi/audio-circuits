# Requirements verdict: h7-seed-stack-io

Reviewer: independent requirements reviewer (agent), part-selection plan Task 9 Step 2. I did not write these
requirements. They were reviewed at commit `6a961676`, `circuits/h7-seed-stack/bom/io.ts` (`bomRequirements`, lines
153-226), against `circuits/h7-seed-bench/blocks/io.ts`, `circuits/h7-seed-bench/panel-io-figures.ts`,
`circuits/h7-seed-bench/pin21.ts`, `circuits/h7-seed-bench/supplies.ts` and docs/h7-platform/analog.md sections 9.6
to 11. These are the proposer's requirements and I have not rewritten them.

**Overall, re-review at `a00bd6dd`: APPROVED.** At `6a961676` the verdict was CHANGES REQUIRED, for 14 resistor
positions. The original review below is kept as written. The re-review is at the end.

## The failure, stated once

The proposal's own rule (proposal "How the requirements were chosen") is that a cited tolerance becomes a constraint
when the model computes a figure from it. The proposal applies that rule to the VBUS-sense divider and to the bypass
gate divider. It missed `panel-io-figures.ts` and `pin21.ts`. Both are model files whose figures
`tests/circuits/h7-seed-bench-panel-io.test.ts` re-runs, and both take this board's resistors at their 1 % limits
(`TOL = 0.01`, "CR-SEED-PASSIVES: MFR-25FBF52, 1 %", panel-io-figures.ts:13-14; `RESISTOR_LOW = 0.99`, pin21.ts:65-66).
The positions below are `control` (5 %) with no tolerance constraint, so the parts bought would not be the parts those
figures describe. Two of the `why` lines are also factually wrong. The RA lines say "no figure rests on its tolerance"
(bom/io.ts:155), but three figures do.

At 5 % most of these figures probably still clear their limits. For example, `detectHighRatio` comes to about 0.86
against VIH 0.7, and `midiLoopCurrentMin` to about 4.65 mA against CA-033's 4.472 mA. I worked those out by hand.
Hand arithmetic is not a check that re-runs, and the model is frozen, so its figures cannot be re-taken there at 5 %.
So either the constraint is carried (tol <= 1 %, citing the figure), or the figures are re-taken at 5 % in a
re-runnable form outside the frozen model and cited. Choosing between those is the proposer's call.

## Positions

| Designator | Id | Requirement | Verdict | Reason |
| --- | --- | --- | --- | --- |
| C80 | `io_c_ring` (bom:163) | control | PASS | The notes fit 100 nF X7R (analog.md:331, blocks/io.ts:102). It holds a slow ratiometric reference. |
| C81 | `io_c_tip` (bom:165-168) | control, no dielectric constraint | PASS | The departure is accepted; see below. |
| C82 | `io_c_exp` (bom:172) | supply | PASS | VDD decoupling. |
| C83 | `io_c_exp_out` (bom:175) | control | PASS | The notes fit X7R (analog.md:339, blocks/io.ts:114). |
| C84 | `io_c_hwrev` (bom:182) | control | PASS | `hwRevBand` takes only its charge sharing, 4 pF / 100 nF (panel-io-figures.ts:208-216), which no tolerance changes materially. |
| C85, C86 | `io_c_mididrv`, `io_c_midiin` | supply | PASS | VCC bypass. |
| C87 | `io_c_shld` (bom:214-216) | supply, volts >= 2000 | PASS | USB-05 "C_SHLD 4.7 nF 2 kV" (blocks/io.ts:170, schematic-checklist.md:214). Carried. |
| C88 | `io_c_vbus_sense` (bom:221) | control | PASS | The notes fit X7R (blocks/io.ts:176). |
| D10, D11 | `io_d_refblk`, `io_d_rclamp` (bom:160-161) | envelope BAT43 | PASS | pin21.ts:68-73 takes the BAT43's leakage, and `detectHighRatio` takes its drop, so the named device is right. |
| D12 | `io_d_midiin` (bom:203) | envelope 1N4148 | PASS | Reverse protection across the opto LED. |
| J20, J21 | `io_usb_links`, `io_j_spare` (bom:217-218, :222) | footprint | PASS | Plain 2.54 mm headers. |
| J38, J39 | `bus_io_*` | envelope ESQ-1x4-14-G-D | PASS | As on every board. |
| Q5 | `io_q_midi` (bom:191-193) | envelope LP0701 | PASS | `midiGateTurnOffS` takes its CISS, CRSS and VGS(th) (panel-io-figures.ts:142-158). It is `to92-by-type`, and Microchip is the only maker. |
| R111 | `io_r_ref` (bom:162) | control | **FAIL** | pin21.ts:20, :143 take R_REF at -1 % for the VREF_A load, budgeted against the contract's 10 mA with a 1.5 x margin (pin21.ts:55-61). `detectHighRatio` takes it at +1 % (panel-io-figures.ts:190-200). |
| R112 | `io_r_tip` (bom:164) | control | PASS | No figure takes its tolerance. The 0.47 % loading error comes from the 10 MOhm (analog.md:335). |
| R113 | `io_r_tip_pd` (bom:169) | control | PASS | Defines the input with no plug. |
| R114 | `io_r_expin` (bom:170) | control | PASS | It limits a 12 V tip to microamps (analog.md:322), orders inside the clamp's rating. |
| R115 | `io_r_exp_out` (bom:174) | control | **FAIL** | pin21.ts:25, :158 take the op-amp's output resistor at -1 % for the VREF_A peak term (analog.md:268's dynamic term). |
| R116 | `io_r_det` (bom:176) | control | **FAIL** | `detectHighRatio` takes it at +1 % (panel-io-figures.ts:190-200) against VIH 0.7 VDD (analog.md:340). |
| R117 | `io_r_det_pd` (bom:177) | control | **FAIL** | As R116: `detectHighRatio` takes the 100 kOhm at -1 %. |
| R118, R119 | `io_r_hwrev_top/bottom` (bom:179-181) | precision-reference | PASS | The bands are formed at 1 % (analog.md:347; `hwRevBand`, panel-io-figures.ts:202-216). See the TCR note below. |
| R120 | `io_r_txs` (bom:189) | control | **FAIL** | `midiTxSeries` takes R_TXS at -1 % for the clamp current and at +1 % for the 1OE node against VIL/VIH (panel-io-figures.ts:90-127). |
| R121 | `io_r_txpu` (bom:190) | control | **FAIL** | `midiTxSeries` takes R_TXPU at -1 % (panel-io-figures.ts:104), and the 3.3 V budget takes it at 0.99 (supplies.ts:154). |
| R122 | `io_r_mgp` (bom:194) | control | **FAIL** | `midiGateCurrentMax` takes R_MGP at -1 % and `midiGateTurnOffS` at +1 % against CA-033's 2 us (panel-io-figures.ts:134-158). |
| R123 to R126 | `io_r_ra1` to `io_r_ra4` (bom:195-198) | control | **FAIL** | `midiLoopCurrentMax/Min` take RA at -1 % and +1 % (panel-io-figures.ts:34-50; the minimum is held against CA-033's 4.472 mA), and `midiShortCurrentMax` takes it at -1 % (:129-132). The `why` "no figure rests on its tolerance" (bom:155) is false. |
| R127 | `io_r_rc` (bom:199-200) | control | PASS | The loop figures also take RC at 1 %, but the owner chose a 5 % 1 W part for R127 (docs/known-gaps.md G382, :6022-6040: *"switch to the 5% resistor"*). His decision outranks a figure in the model. The `why` should not repeat "no figure rests on its tolerance", but the role is right. |
| R128 | `io_r_rb` (bom:201) | control | **FAIL** | `midiInForwardCurrent` takes RB at its 1 % limits (panel-io-figures.ts:179-188) against the opto's IF(on) and IF maximum. |
| R129 | `io_r_rd` (bom:206) | control | **FAIL** | The 3.3 V rail budget takes RD at 0.99 (supplies.ts:157). The board's MIDI link bound takes it at -1 % too (bom/power.ts:50). |
| R130, R131 | `io_r_cc1/2` (bom:208-211) | control | PASS | The checklist's 1 % (schematic-checklist.md:207) has no figure computed from it, and a USB Type-C sink's Rd needs nothing tighter than 5 %. |
| R132 | `io_r_shld` (bom:212) | control | PASS | A static bleed. |
| R133, R134 | `io_r_vbus_top/bot` (bom:219-220) | precision-reference | PASS | architecture.md:257 computes 3.498 V against the 3.6 V limit at the 1 % limits. |
| U17 | `io_u_exp` (bom:171) | envelope MCP6002 | PASS | pin21.ts:74-75 takes its IQ. audioPath false is correct: it is a slow control signal. |
| U18 | `io_u_mididrv` (bom:184-186) | envelope 74HC125 | PASS | The spec's own tier 1 example. `midiTxSeries` takes the HC family's VIH, VIL and II. |
| U19 | `io_u_midiin` (bom:202) | envelope H11L1 | PASS | The spec's own tier 1 example. |

## The departure: C81 (C_TIP) as `control` with no C0G constraint. Accepted.

analog.md:335 and blocks/io.ts:104 write "1 nF C0G" and give no reason. I looked for one and found none: no figure
takes C_TIP's value or its voltage coefficient. The tip carries a slow pedal sweep, 0 V to VREF_A, into a follower and
an ADC. A class-2 voltage coefficient moves only the 7.2 kHz corner, which sits far above any sweep. Its
insulation resistance is orders above the 10 MOhm in parallel with it. The spec's "First use" names this position as
the expected `control` case, and the owner's question (spec, "The owner's words") is about exactly this position. The
tip's +/-12 V external limit (analog.md section 10.2) is inside the derived 16 V rating.

## Notes (not failures)

- **HW_REV TCR.** analog.md:347 forms the bands from "+/-1 % plus TCR 100 ppm/C x 65 C", and the constraint vocabulary
  has no temperature coefficient (proposal, "For the controller"). At the stack's declared 0 to 40 C, a part keeps
  inside the stated +/-0.65 % for any TCR up to about 430 ppm/C (15 C either side of 25 C), and 1 % resistors do not
  in practice come with a larger one. This is a gap in the vocabulary. The criterion is not loosened by it.

## Re-review at `a00bd6dd`: APPROVED

The revision is `git diff 6a961676 a00bd6dd -- circuits/h7-seed-stack/bom/io.ts`. It changes only resistor positions
and the false `MIDI_LOOP` text.

**All 14 previous FAILs: resolved.** Each now carries `tolerance <= 1` with a source naming the figure that takes it.
I checked each source against the file it cites:

| Positions | Source cited (verified) |
| --- | --- |
| R111 `io_r_ref` | pin21.ts:66 and :143 (ring current at -1 %); panel-io-figures.ts:196-200 `detectHighRatio` (+1 %) |
| R115 `io_r_exp_out` | pin21.ts:66 and :158 (the peak charging term at -1 %) |
| R116, R117 `io_r_det`, `io_r_det_pd` | panel-io-figures.ts:196-200 `detectHighRatio` (+1 % / -1 %) |
| R120 `io_r_txs` | panel-io-figures.ts:99-127 `midiTxSeries` |
| R121 `io_r_txpu` | panel-io-figures.ts:104; supplies.ts:154 |
| R122 `io_r_mgp` | panel-io-figures.ts:135-136 and :155-158 |
| R123 to R126 `io_r_ra1` to `io_r_ra4` | panel-io-figures.ts:39-50 and :130-132 |
| R128 `io_r_rb` | panel-io-figures.ts:181-188 `midiInForwardCurrent` |
| R129 `io_r_rd` | supplies.ts:157; bom/power.ts `RESISTOR_LOW` |

R127 `io_r_rc` stays `control` at 5 %. Its `why` now says the loop figures take it at 1 % and that the owner's G382
choice of a 5 % part binds. That is right: the owner's decision outranks a figure in the model. It also removes the
claim that no figure rests on its tolerance.

Nothing else broke. The capacitors, the semiconductors, the HW_REV and VBUS dividers, R112 to R114, R130 to R132 and
the headers are unchanged from the original review. With these constraints, power's V_MIDI link bound
(`RESISTOR_LOW = 0.99`) now describes the RA, r_mgp, r_txpu and r_rd parts actually bought. The coverage test passes at
`a00bd6dd`.

Review record: `boards/h7-seed-stack-io/requirements-review.json`, sha256
`d75e6da1f6cda6fd868d06ec64c65aed78effe0197562df2d325d495d2fdd7d5` of `canonicalRequirementsJson` at `a00bd6dd`.
