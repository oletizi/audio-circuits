# Requirements verdict: h7-seed-stack-audio-in

Reviewer: independent requirements reviewer (agent), part-selection plan Task 9 Step 2. I did not write these
requirements. They were reviewed at commit `6a961676`, `circuits/h7-seed-stack/bom/audio-in.ts` (`bomRequirements`),
against `circuits/h7-seed-bench/blocks/audio-in.ts` and docs/h7-platform/analog.md sections 6.2 to 6.7. Both channels
are the same circuit, so each row covers L and R. These are the proposer's requirements and I have not rewritten them.

**Overall, re-review at `63ff7cdd` (body-height bound): APPROVED.** Re-review at `a00bd6dd`: APPROVED. At `6a961676` the verdict was CHANGES REQUIRED, for C10 and C15.
The original review below is kept as written. The re-review is at the end.

## Positions

| Designator | Id | Requirement | Verdict | Reason |
| --- | --- | --- | --- | --- |
| C9, C14 | `audio_in_c_rf_*` (bom:99-103) | audio-precision, C0G | PASS | The RF filter is in the audio path. The model names C0G (blocks/audio-in.ts:84; analog.md:167), and the role's 5 % covers the 166 pF budget, whose worst corner (analog.md:190) states no C_RF tolerance. |
| C10, C15 | `audio_in_c_in_*` (bom:106-110) | audio-coupling, C0G, tol <= 5 % | **FAIL** | See "C_IN" below. The dielectric and tolerance constraints are right. A voltage rating is missing. |
| C11, C16 | `audio_in_c_div_top_*` (bom:114-118) | audio-precision, C0G, tol <= 2 % | PASS | Carries analog.md:171 (section 6.4) exactly: "C0G +/-2 % or tighter (+/-5 % breaks the passband budget)". |
| C12, C17 | `audio_in_c_t_*` (bom:121-124) | audio-precision, C0G, tol <= 2 % | PASS | As C1. |
| C13, C18 | `audio_in_c_seed_*` (bom:137-141) | audio-coupling, C0G or film or bipolar electrolytic | PASS | The model's reason is polarity (blocks/audio-in.ts:101-102, CR-SEED-SEED-COUPLING). Every allowed dielectric is non-polar, and every class-2 ceramic is excluded. |
| C19 to C22 | `audio_in_c_u*_hf/bulk` (bom:153-156) | supply | PASS | PWR-11 rail decoupling. |
| J8, J9 | `audio_in_sel_in_*` (bom:125-126) | footprint | PASS | A 1 x 3 shunt header. The footprint fixes pins, rows and pitch. |
| J38, J39 | `bus_audio_in_*` | envelope ESQ-1x4-14-G-D | PASS | As on every board (circuits/h7-seed-stack/bus.ts:31-35). |
| R11, R20 | `audio_in_r_rf_*` (bom:96-98) | audio-coupling | PASS | No figure takes its tolerance. The 959 kHz corner and the fast-edge current (analog.md:165, :182) are computed at nominal. |
| R12, R21 | `audio_in_r_pd_*` (bom:104-105) | audio-coupling | PASS | Bias only (analog.md:163). |
| R13, R22 / R14, R23 | `audio_in_r_div_top/bot_*` (bom:111-120) | audio-precision | PASS | The ratio sets the follower's level, and the model states 1 % (blocks/audio-in.ts:87, "1 % here", CR-SEED-AUDIO-IN). |
| R15, R24 | `audio_in_r_cbias_*` (bom:127-128) | audio-coupling | PASS | Bias only. |
| R16, R25 / R17, R26 | `audio_in_r_lin/lf_*` (bom:129-130) | audio-precision | PASS | Gain-setting resistors in the audio path, which is the spec's case for this role. |
| R18, R27 | `audio_in_r_s_*` (bom:134-136) | audio-coupling | PASS | Inside the loop, so it does not set the gain (blocks/audio-in.ts:23-25). The overdrive bound takes it at nominal. |
| R19, R28 | `audio_in_r_seed_bleed_*` (bom:142-143) | audio-coupling | PASS | Bias only. |
| RV1, RV2 | `audio_in_rv_lvl_*` (bom:131-133) | envelope PT6KV-103A2020, audioPath true | PASS | A gain trimmer in the audio feedback, named as parts.ts:193 fits it. audioPath true is correct. |
| U4, U5 | `audio_in_u_in`, `audio_in_u_lvl` (bom:151-152) | envelope TLC2272A, audioPath true | PASS | The A grade's VIO is in the headroom figures (supplies.ts:77). |

## C_IN (C10, C15): FAIL, a voltage rating the circuit needs and the role does not carry

The model fits `C_IN 47 nF C0G 50 V` (blocks/audio-in.ts:86; analog.md:168). The input's stated limit is
**"External DC limit +/-12 V"** (analog.md:181, section 6.6), and this board's own conditions take it
(bom/audio-in.ts:22-23, `INPUT_LIMIT_V`). With -12 V DC on the tip, IN_RF sits at -12 V, because R_RF is in series and
R_PD 22 MOhm is its only DC load. The other side, IN_AC, sits at VMID_PROTO, because R1 and R2 carry only the
follower's bias current. VMID_PROTO is at most 12.6 V / 2 x 1.01, about 6.4 V (supplies.ts:255-260). So C_IN can hold
about 18.4 V DC.

The rating the tool derives for every capacitor on this board is
`requiredCapacitorVolts(12.6)` = 12.6 x 1.2 = 15.1, rounded up to **16 V** (`tools/bom/ratings.ts:29-44`). A 16 V C0G
part would therefore pass C_IN and sit above its rating at a stated input condition. Nothing in the requirement
prevents that: the position has no `volts` constraint (bom/audio-in.ts:106-110).

The model's 50 V carries it, and so does the owner's G382 choice of the KEMET C315 at 25 V
(docs/known-gaps.md:6030-6040). The requirement needs a `volts` constraint covering the ~18.4 V. The next standard
rating is 25 V, the one the owner accepted. Its source should cite analog.md:181 and VMID_PROTO.

Checked and not failed for the same reason: C_RF (C9, C14) sees at most the 12 V limit, inside 16 V. C1 and C_T sit
between nodes that the DC divider holds equal.

## Re-review at `a00bd6dd`: APPROVED

The revision is `git diff 6a961676 a00bd6dd -- circuits/h7-seed-stack/bom/audio-in.ts`. It changes only `c_in_*`'s
`why` and constraints, and adds the constants that compute them (bom/audio-in.ts:95-112).

**C10, C15: resolved.** C_IN now carries `volts >= 25` (bom/audio-in.ts:134-139). The figure is computed, not typed:

- `INPUT_LIMIT_V` 12 (analog.md:181);
- plus VMID_PROTO's highest, `VA_MAX_V x (1 + VA_RESISTORS.tolerance) / 2 + TLC2272.vioMax`, which is 12.6 x 1.01 / 2
  + 1.5 mV = 6.365 V. That is `stageHeadroom`'s `vmidHi` (supplies.ts:255-260);
- so 18.37 V across C_IN, and `STANDARD_CAPACITOR_VOLTS` gives the first rating at or above that, 25 V. This matches
  my figure and the owner's G382 part.

The rating is taken from the same table the rail rule uses, and it refuses instead of defaulting when nothing is
large enough. No margin factor is applied above the DC figure. 25 V still leaves 36 %, and the stated limit is
already a worst case, so this is not a defect. The C0G and 5 % constraints are unchanged.

Nothing else broke. Every other position is unchanged from the original review, and the coverage test passes at
`a00bd6dd`.

Review record: `boards/h7-seed-stack-audio-in/requirements-review.json`, sha256
`4ec058da921facdd2de89137610792b9108d5bb3fd443977448ae4bc473cb61c` of `canonicalRequirementsJson` at `a00bd6dd`.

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

Review record: `boards/h7-seed-stack-audio-in/requirements-review.json`, sha256
`b0bb56607949af16a2fca1da60d6bdb2324ba65f5412e4090644edfa1d1c061a` of `canonicalRequirementsJson` at `63ff7cdd`.
