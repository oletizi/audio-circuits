# Requirements verdict: h7-seed-stack-audio-out

Reviewer: independent requirements reviewer (agent), part-selection plan Task 9 Step 2. I did not write these
requirements. They were reviewed at commit `6a961676`, `circuits/h7-seed-stack/bom/audio-out.ts` (`bomRequirements`),
against `circuits/h7-seed-bench/blocks/audio-out.ts`, `circuits/h7-seed-bench/output-paths.ts` and
docs/h7-platform/analog.md sections 7.3 to 7.5. Both channels are the same circuit, so each row covers L and R.

**Overall, re-review at `63ff7cdd` (body-height bound): APPROVED.** At `6a961676`: APPROVED.

## Positions

| Designator | Id | Requirement | Verdict | Reason |
| --- | --- | --- | --- | --- |
| C23, C27 | `audio_out_c_so_*` (bom:93-96) | audio-coupling, C0G or film or bipolar electrolytic | PASS | The model's reason for bipolar is polarity (blocks/audio-out.ts:98-99). Every allowed dielectric is non-polar, and every class-2 ceramic is excluded. |
| C24, C28 | `audio_out_c_oin_*` (bom:107-109) | audio-coupling, the same non-polar list | PASS | "bipolar, since the sign across it reverses as the rails come up" (blocks/audio-out.ts:111-112). The constraint carries that. |
| C25, C29 | `audio_out_c_o_*` (bom:114-117) | audio-precision, C0G | PASS | The output's RF filter, C0G per blocks/audio-out.ts:115 and analog.md:211. No tolerance is cited for C_O, and the role's 5 % is the floor. |
| C26, C30 | `audio_out_c_dc_*` (bom:118-125) | audio-coupling, tol <= 20 % | PASS | analog.md:207, :211 and :215 (section 7.5) take C_DC at +/-20 %. The circuit fits an aluminium electrolytic, and the CP_Radial footprint's polarity check binds the polarised part. At most 12.6 V stands across it with the follower saturated, inside the derived 16 V. |
| C31 to C34 | `audio_out_c_u*_hf/bulk` (bom:136-139) | supply | PASS | PWR-11 rail decoupling. |
| C35 | `audio_out_c_vbo` (bom:145) | supply | PASS | The DC bias node's filter (blocks/audio-out.ts:145). It reaches the follower only through R_OCBIAS 100 kOhm against a low-impedance coupled source, so a voltage coefficient on a DC node changes nothing the circuit cites. |
| J10, J11 | `audio_out_sel_out_*` (bom:103-104) | footprint | PASS | A 1 x 3 shunt header. |
| J38, J39 | `bus_audio_out_*` | envelope ESQ-1x4-14-G-D | PASS | As on every board. |
| R29, R37 | `audio_out_r_so_bleed_*` (bom:97) | audio-coupling | PASS | Bias only. |
| R30, R38 / R31, R39 | `audio_out_r_olin/olf_*` (bom:98-99) | audio-precision | PASS | Gain-setting resistors in the audio path. `seedOutPinCurrent` takes R_OLIN at nominal (output-paths.ts:184-187). |
| R32, R40 / R33, R41 | `audio_out_r_cobias/obias_*` (bom:105-106) | audio-coupling | PASS | Bias only. |
| R34, R42 | `audio_out_r_ocbias_*` (bom:110) | audio-coupling | PASS | It carries only the follower's input bias current. No figure takes its tolerance. |
| R35, R43 | `audio_out_r_s_*` (bom:111-113) | audio-coupling | PASS | Zout and the RF corner (analog.md:211) are nominal figures. Its rating comes from the G381 bound, not the role. |
| R36, R44 | `audio_out_r_b_*` (bom:126) | audio-coupling | PASS | Holds the jack at 0 V DC (analog.md:207). The 0.79 Hz corner is nominal. |
| R45, R46 | `audio_out_r_vbo_top/bot` (bom:140-144) | precision-reference | PASS | `biasedFollowerVpp` and `powerDownStepV` take the divider at its 1 % limits (output-paths.ts:136-158). The 1 % binds, and this role carries it. |
| RV3, RV4 | `audio_out_rv_olvl_*` (bom:100-102) | envelope PT6KV-203A2020, audioPath true | PASS | A gain trimmer in the audio feedback (parts.ts:204). |
| U6, U7 | `audio_out_u_olvl`, `audio_out_u_ocom` (bom:134-135) | envelope TLC2272A, audioPath true | PASS | `biasedFollowerVpp` takes the A grade's VIO 1.5 mV (output-paths.ts:139-140; supplies.ts:77). |

No couplings are declared, and none is needed: there is no regulator on this board.

## Checks that found nothing

- Every model comment on the block was searched for tolerances, dielectrics, voltages and ESR (blocks/audio-out.ts:1-147,
  output-paths.ts:130-195). Each one the circuit computes from is carried.
- The output jack has no stated external DC limit in analog.md section 7, so no capacitor on this board needs a
  rating above the derived 16 V.

Review record: `boards/h7-seed-stack-audio-out/requirements-review.json`, sha256
`819c7a9cc932355c9c4a4654263b889bf52a0488a1b3494b3c91bf30512ffdd3` of `canonicalRequirementsJson` at `6a961676`.

## Re-review at `63ff7cdd`, the body-height bound: APPROVED

The revision is `git diff 24349af7 63ff7cdd -- circuits/h7-seed-stack/bom/`. It adds one board-level requirement,
`bodyHeightMaxMm` = `STACK_BODY_HEIGHT_MAX` (bom/conditions.ts:181-197), applied by `boundedStackRequirements`
(:199-206) on power, audio-in, audio-out, bypass and io. Each of those modules changes only the call from
`stackRequirements` to `boundedStackRequirements` and its import. `seed.ts` is byte-identical to `24349af7`.

- **Value and quantity: right.** 13.6 mm is `heightLimit()` (circuits/h7-seed-stack/layout/frame.ts:75-78):
  STANDOFF 16.0 less LEAD_PROTRUSION 1.4 (CR-SEED-LEAD-TRIM) less PART_CLEARANCE 1.0. It is imported, not typed.
  `heightCensus` (layout/heights.ts:133-150) compares every back-face part's `above` against exactly
  `heightLimit()` and subtracts nothing further. `above` is the body's height above its face at the data sheet's
  maximum (heights.ts:5), the same definition the tool reads from `body-height-mm` (`tools/bom/requirement-fit.ts`
  `heightMisfit`, at HEAD). An unstated height is a misfit, not a pass.
- **Source: right.** It cites frame.ts:75-78 with each term's own source, and heights.ts:133 for the comparison.
- **Seed exemption: right.** `REARMOST = "seed"` (heights.ts:114), and the census gives the rearmost board
  `limit = undefined` (heights.ts:134). The owner's open-backed case puts nothing behind it (stack design spec
  :31-36).
- **Which lines it reaches:** the physical kinds in `UPRIGHT_KINDS` (tools/bom/needs.ts:163-166 at HEAD), which are
  radial and disc capacitors, socket strips, pin headers, DIP, TO-92, TO-220 and trimmers.

This board has no laid-down part (circuits/h7-seed-stack/laid-down.ts:19-32 lays down only power U2 and io C87).
Every upright line here sits under 13.6 in the census, so the bound refuses nothing the circuit accepts.

Review record: `boards/h7-seed-stack-audio-out/requirements-review.json`, sha256
`4769b7f80928dbce1004376ff42920aa3f7d066d404a1f2d08dc7a22904dc310` of `canonicalRequirementsJson` at `63ff7cdd`.
