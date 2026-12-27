# Requirements verdict: h7-seed-stack-bypass

Reviewer: independent requirements reviewer (agent), part-selection plan Task 9 Step 2. I did not write these
requirements. They were reviewed at commit `6a961676`, `circuits/h7-seed-stack/bom/bypass.ts` (`bomRequirements`),
against `circuits/h7-seed-bench/blocks/bypass.ts`, `circuits/h7-seed-bench/bypass-drive.ts` and
docs/h7-platform/architecture.md section 4.9.

**Overall: APPROVED.**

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
