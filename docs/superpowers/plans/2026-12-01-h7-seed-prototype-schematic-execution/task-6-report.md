Task 6 report: the board codec's path, footprinted and unfitted

Status: DONE (see "Full suite" below for the run result).

Ruling note. The first dispatch put the difference amplifiers on 5V_A. I stopped with NEEDS_CONTEXT:
5V_A is 5.024 V (power.md:474), but U_OUT must swing 7.677 Vp-p (analog.md:203), and no source gives a
reference near 2.5 V. The controller then ruled that U_OUT goes on VA_PROTO with R_G returning to
VMID_PROTO, and that the ADC driver stays on 5V_A from ldo5v(VIN_9V) plus R_5VA. The ruling is recorded
as CR-SEED-CODEC-PATH-SUPPLY.

What I built

- circuits/h7-seed-prototype/blocks/codec-path.ts: `codecPathBlock()`.
  - Ports: CODEC_IN_L/R, CODEC_OUT_L/R, CODEC_DOUT/DIN/LRCK/BCK (contractNet), 3V3_D, VIN_9V, VA_PROTO,
    VMID_PROTO, GND.
  - It includes the full pedal's codec, codec_sup, sai_iso and adc_drv blocks unchanged, under the same
    prefixes pedal-board.ts gives them. Each one gets `withFootprints` before `include()`, so every map
    is keyed by the block's own (pre-prefix) ids. codec, codec_sup and sai_iso use
    CODEC_PATH_BLOCK_FOOTPRINTS; adc_drv uses a map built from CODEC_PATH_PACKAGES.
  - Ports are bound by identity, with three exceptions:
    - PF_TRIP goes to GND (CR-SEED-PF-TRIP).
    - IN_FOLLOW_L goes to CODEC_IN_L and IN_FOLLOW_R to CODEC_IN_R: the ADC driver's input is the codec
      side of each input selector.
  - `supply`: `ldo5v(VIN_9V, "5V_A")` (power.md:474) and r_5va 0 ohm to 5V_A_CODEC (power.md:489,
    PWR-15). ldoVmidBlock is not included, so there is no tp_5v_a test pad on this board.
  - `diff`: two difference amplifiers wired as out.ts wires them, using out.ts's ids.
    - Values verbatim from analog.md:197-198: C_A 10 uF on both legs, R1 = R2 = 20.0 k, R_F = R_G =
      19.1 k, C_F = C_G = 47 pF. The inverting leg comes from VOUT+.
    - U_OUT is an OPA1688 dual on VA_PROTO, decoupled with 100 nF + 10 uF (PWR-11).
    - R_G and C_G return to VMID_PROTO.
    - The output node is CODEC_OUT_x itself. There is no DC block, R_S, C_O or R_B; those belong to
      Task 8's common stage.
- circuits/h7-seed-prototype/codec-supplies.ts: the cited figures and the calculations behind the budgets
  and headroom below.
  - OPA1688: IQ maximum 2 mA per channel (analog.md:142), guaranteed linear edge 0.35 V (analog.md:105,
    SBOS724A section 7.5), offset 1.6 mV at noise gain 2.
  - 5V_A: 5.024 V with 0.6 V dropout (power.md:474); load 60.75 mA (power.md:476); LDO ground current
    0.8 mA typical (power.md:478).
- circuits/h7-seed-prototype/supplies.ts: added `vin9vCurrentWith` and `vaProtoMinWith`, which take an
  extra load. `vin9vCurrent` and `vaProtoMin` now delegate to them with 0, so their values are unchanged
  and Task 5's tests still pass.
- docs/h7-seed-prototype/decisions.md: a new section "The board codec's path (plan Task 6)" with:
  - CR-SEED-CODEC-PATH-SUPPLY: the ruling, the departure from per-channel VMID_x and its cost, the
    budgets and the headroom table.
  - CR-SEED-PF-TRIP.
  - CR-SEED-CODEC-PATH-FOOTPRINTS: the package sizes and where each comes from. No new footprint name was
    needed; all are Task 4's verified CODEC_PATH_PACKAGES.

Figures (results of the test's calculations on the day this was written)

- VA_PROTO: Task 5's 28.8 mA plus U_OUT's 6 mA = 34.8 mA. Times 1.5 that is 52.3 mA, well under the
  LM2940's 1 A.
- d_9v: the codec path adds 67.6 mA. At a 9 V adapter 5 % low the diode carries 250 mA; times 1.5 that
  is 375 mA, under its 1.0 A.
- 5V_A LDO input at a 9 V adapter 5 % low: 8.11 V, above the 5.62 V it needs.
- U_OUT's guaranteed swing on VA_PROTO, against 7.677 Vp-p needed:

  | Adapter | VA_PROTO min | U_OUT guaranteed swing | vs 7.677 Vp-p |
  |---|---|---|---|
  | 9 V | 8.36 V | 7.57 Vp-p | 0.13 dB short |
  | 9 V − 5 % | 7.91 V | 7.12 Vp-p | 0.66 dB short |
  | 12 V − 5 % | 10.77 V | 9.95 Vp-p | passes |

  This matches what Task 5 found for the Seed path's stages. The test asserts both the 12 V pass and the
  9 V shortfall.

Tests: tests/circuits/h7-seed-prototype-codec-path.test.ts has 13 tests.
- The ports.
- Each VOUTx+ reaches only diff_u_out's in- for its channel, and each VOUTx- only its in+. This is a
  trace through series R and C that stops at supplies and at feedback nodes.
- Section 7.1's values; that CODEC_OUT_x has only U_OUT's output and its feedback parts on it; and that
  VMID_PROTO's only members are the four R_G/C_G parts.
- U_OUT on VA_PROTO and U_ADC on 5V_A from the LDO on VIN_9V; VA_PROTO's only loads are U_OUT and its
  decoupling.
- CODEC_IN_x reaches C_AC, and VINL/VINR join the codec and R_O.
- PF_TRIP: Q_PFR's gate is on GND.
- Every id of codec, codec_sup, sai_iso and adc_drv appears under its prefix.
- Every component has a footprint with zero through-hole pads and at least one SMD pad, read from the
  installed library. There are no exceptions.
- The five supply checks: the VA budget, the d_9v budget, LDO dropout, the 12 V pass and the 9 V
  shortfall.

TDD
- RED: before implementation the test failed with "Cannot find module
  '../../circuits/h7-seed-prototype/blocks/codec-path.ts'" (0 pass, 1 fail).
- GREEN: 13 pass, 0 fail, 200 expect() calls.

Checks
- `bun run typecheck`: clean.
- tests/circuits/h7-seed-prototype*: 120 pass, 0 fail.
- verify.sh: 17 PASS.
- Full suite: 3625 pass, 1 fail, across 3626 tests. The one failure is the pre-existing
  tests/stripboard/temp-scratch.test.ts failure, which names schgen-trial/comparator-controls.test.ts; I
  re-ran it alone to confirm. tests/draught/draw.test.ts passed.

No file under circuits/h7-platform/ was edited, so no committed h7 page can change.

Concerns
1. The 9 V adapter shortfall on the board-codec output, the same finding Task 5 recorded for the Seed
   path. The figures are in the table above.
2. Both channels share one VMID_PROTO follower on the board-codec build, so L and R can couple through
   it; per-channel followers could be added later (recorded in the ruling).
3. U_OUT's real load is Task 8's common-stage input. The 0.35 V edge is guaranteed only at RL = 10 kOhm,
   so Task 8 should keep its input impedance at or above that, or re-run `codecOutputHeadroom`.
4. The 5V_A load reuses the full design's 60.75 mA, which includes 6 uA for a supervisor the prototype
   does not have. The LDO ground current is a typical figure; power.md publishes no maximum.
5. U_OUT is a sixth op-amp package on VA_PROTO, beyond Task 5's five-dual allocation, but only on the
   board-codec build. Task 10's population manifest should treat it as part of the codec path.
6. Prefix ambiguity: "codec" is also a prefix of "codec_sup_...". This is inherited from pedal-board.ts,
   which uses the same pair of prefixes.
