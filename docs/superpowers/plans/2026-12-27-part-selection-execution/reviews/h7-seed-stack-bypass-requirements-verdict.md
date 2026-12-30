# Requirements verdict: h7-seed-stack-bypass

Reviewer: independent requirements reviewer (agent), part-selection plan Task 9 Step 2. I did not write these
requirements. They were reviewed at commit `6a961676`, `circuits/h7-seed-stack/bom/bypass.ts` (`bomRequirements`),
against `circuits/h7-seed-bench/blocks/bypass.ts`, `circuits/h7-seed-bench/bypass-drive.ts` and
docs/h7-platform/architecture.md section 4.9.

**Overall, re-review at `63ff7cdd` (body-height bound): APPROVED.** At `6a961676`: APPROVED.

## Positions

| Designator | Id | Requirement | Verdict | Reason |
| --- | --- | --- | --- | --- |
| D3, D5 | `bypass_d_bf_in/out` (bom:42, :44) | envelope 1N4148 | PASS | The flyback path's diode (blocks/bypass.ts:21-22, :76, :78). The named device from any maker. |
| D4, D6 | `bypass_d_bz_in/out` (bom:43, :45) | envelope 1N5242B | PASS | The 12 V Zener sets the flyback clamp that `flybackPeak` (bypass-drive.ts:102) takes, and the named device fixes it. |
| J38, J39 | `bus_bypass_*` | envelope ESQ-1x4-14-G-D | PASS | As on every board. |
| K1, K2 | `bypass_k_byp_in/out` (bom:33-34) | envelope G6K-2P-Y-DC3, audioPath true | PASS | Its NC contacts carry the audio with the coils off (blocks/bypass.ts:15-16), so audioPath true is correct. The coil's 91 ohm and 3 V are in V_COIL's budget (supplies.ts:139-143) and `coilDrive` (bypass-drive.ts:16, :65). The named device fixes both. |
| Q1 | `bypass_q_byp` (bom:35-37) | envelope TN0702 | PASS | VGS(th) and RDS(on) are taken from it (parts.ts:73-74). It is a TO-92 `to92-by-type` line, whose pinout the TN0702N3-G order fixes, and Microchip is its only maker. |
| R9 | `bypass_r_relay_en` (bom:38-40) | control, tol <= 1 % | PASS | architecture.md:264-266 (section 4.9, R-13 amended by R-57) computes the least tolerated pull-up (87.4 kOhm against the 100 kOhm criterion) and the gate's 2.58 V at the resistors' 1 % limits. The model writes "3.9 kOhm 1 %, R-13" (blocks/bypass.ts:73-74). Carried. |
| R10 | `bypass_r_bpd` (bom:41) | control, tol <= 1 % | PASS | As R9 (blocks/bypass.ts:75, "15.0 kOhm 1 %, R-13"). |

No couplings are declared, and none is needed.

## Checks that found nothing

The block's comments and `bypass-drive.ts` were searched for tolerances, voltages and dielectrics. The coil's -10 %
(bypass-drive.ts:16) is a property of the named relay, and the named relay is what the envelope requires.

Review record: `boards/h7-seed-stack-bypass/requirements-review.json`, sha256
`7573c4fa9b24f67476c5b80b5d46134682fa99aa0c3e6df9443667598fee0447` of `canonicalRequirementsJson` at `6a961676`.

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

Review record: `boards/h7-seed-stack-bypass/requirements-review.json`, sha256
`173c7f9b92fb253ef067ee903cff30c1de9f14c946d162cdb2afcb41b1c0d599` of `canonicalRequirementsJson` at `63ff7cdd`.
