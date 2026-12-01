Task 1 report: the carrier loopback rulings, from the data sheet

Status: see the end of this file.

## Fetches

Each saved in its own new directory under the session scratchpad (task1-dl/pcm3060/, task1-dl/tps7a49/), text extracted with pdftotext (no Python run on them).

1. PCM3060 data sheet. URL https://www.ti.com/lit/ds/symlink/pcm3060.pdf. Attempt 1 of 3: succeeded (curl, 709,659 bytes, 49 pages). Document SLAS533B, "MARCH 2007 - REVISED MARCH 2008" (PDF title "... datasheet (Rev. B)"). Read:
   - p. 2: Absolute Maximum Ratings (analog input voltage VINL, VINR, VCOM, VOUTx: -0.3 V to VCC + 0.3 V; input current +/-10 mA); Recommended Operating Conditions (analog output load resistance AC-coupled 5 kOhm min, DC-coupled 10 kOhm min).
   - p. 3: Electrical Characteristics, reference output (VCOM 0.5 VCC, 7-12.5-18 kOhm, +/-1 uA) and ADC (full scale 0.6 VCC Vp-p; centre 0.5 VCC; input impedance 10 kOhm typical only; gain error +/-2 typ, +/-8 max % of FSR).
   - p. 4: ADC HPF (-3 dB 0.019 fS/1000); DAC analog output (output voltage single-ended 0.8 VCC, differential 1.6 VCC Vp-p; centre single-ended 0.5 VCC, differential 0.48 VCC; load impedance AC 5 kOhm, DC 10 kOhm min; gain error +/-2 typ, +/-6 max % of FSR).
   - p. 8: Table 1 Terminal Functions (MODE; VOUTx- "must be open in single-ended mode").
   - p. 23: Analog Inputs To ADC ("0.6-VCC Vpp input with 10-kOhm input resistance, typically"), Analog Outputs From DAC ("each capable of driving 0.8-VCC Vpp (1.6-Vpp in differential) typical with a 10-kOhm dc-coupled load"), VCOM Output.
   - p. 24: Mode Control table (pulldown resistor to DGND: 3-wire parallel control, differential VOUTX).
   - p. 40: Figure 34 (a), (b), (c).
   - p. 41: Design and Layout Considerations: VINL, VINR Pins (series-resistor divider, "about 10% gain error" for 9.1 kOhm); VCOM Pin; VOUTx Pins; MODE Pin.
2. TPS7A49 data sheet. URL https://www.ti.com/lit/ds/symlink/tps7a49.pdf. Attempt 1 of 3: succeeded (curl, 1,850,802 bytes). Document SBVS121E, "AUGUST 2010 - REVISED MAY 2015". Read:
   - p. 5: 6.1 Absolute Maximum Ratings (IN pin to GND 36 V).
   - p. 6: 6.5 Electrical Characteristics (VDO 260 mV typ at 100 mA; 333 typ / 600 max mV at 150 mA, VIN = 95 % VOUT(nom); overall accuracy +/-2.5 % for VOUT(nom) + 1 V <= VIN <= 35 V; IGND 49 typ / 100 max uA at 0 mA, 800 uA typ at 100 mA).

Total fetching time: one call, under a minute.

## Rulings (decisions.md, appended before "## What this document does not carry")

- CR-CARRIER-LOOPBACK-FORM: analog; VOUTx+ to VINx per channel; codec_sup, codec, sai_iso included; in_fe, adc_drv, out not carried. D2, O-2/D20, D21, D22 untouched.
- CR-CARRIER-LOOPBACK-ATTENUATOR: series 10.2 kOhm 1 % VOUTx+ to VINx; shunt 10.2 kOhm 1 % VINx to VBIAS_x; VBIAS_x = 2 x 2.00 kOhm 0.1 % from 5V_A_CODEC to GND + 10 uF X7R, one per channel (AIO-10), not VCOM (CODEC-03).
- CR-CARRIER-UNUSED-DAC-LEG: VOUTL- and VOUTR- open, one Connector:TestPoint each (SLAS533B gives the output load as a minimum only; open meets it; p. 41 asks open only for single-ended mode).
- CR-CARRIER-CODEC-SUPPLY: pedal's TPS7A4901 circuit, VIN_MOD in (after F1), 5V_A_CODEC out, no R_5VA, test pad on 5V_A_CODEC; minimum VIN_MOD for regulation 5.624 V; draw through F1 56.98 mA.
- CR-CARRIER-PF-TRIP: PF_TRIP to GND.
- CR-CARRIER-BLOCKS: carrier, codec_5v, codec_sup, codec, sai_iso, loopback.
- CR-CARRIER-DESIGNATORS: the 35 included designators keep the pedal's numbers (U6-U11, R26-R40, C32-C43, D6, Q5), none colliding with cut one's (checked by the test against both DESIGNATORS maps); new parts continue at J9, F2, U12, R41, C44, TP9, D7, Q6. Cost: gaps U3-U5, R9-R25, C5-C31, D1-D5, Q1-Q4.

### The attenuator arithmetic (VCC = 5.024 V)

- The pedal's MODE strap (220 kOhm to DGND, CODEC-06, D2) puts the codec in hardware mode with DIFFERENTIAL outputs (p. 24). One leg's full scale = 1.6 x 5.024 / 2 = 4.0192 Vp-p (also p. 23's 0.8 VCC). ADC full scale = 0.6 x 5.024 = 3.0144 Vp-p. Divider must be < 0.75.
- Nominal (input resistance 10 kOhm typical, VBIAS_x an AC ground): 10.2 || 10 = 5.0495 k; G = 5.0495 / 15.2495 = 0.33113; ADC 1.3309 Vp-p = 0.4415 FS = -7.10 dBFS.
- Bound (input open, series -1 %, shunt +1 %, VBIAS Thevenin 1.0 k in series with the shunt): G = 11.302 / 21.400 = 0.52813; 2.1227 Vp-p = 0.7042 FS; x 1.06 (DAC gain error max) x 1.08 (ADC gain error max) = 0.8061 FS (-1.87 dBFS). The test sweeps the bound's complex gain 0.1 Hz to 100 kHz and confirms it peaks at DC.
- DAC minimum load: >= series R alone, 10.2 k x 0.99 = 10.098 k >= 10 k, independent of the ADC's input resistance.
- DC level: the differential leg centres at 0.48 VCC = 2.4115 V, not 0.5 VCC = 2.512 V. Input open: VINx = 2.4115 + 0.1005 x 10.2 / 21.4 = 2.4594 V, offset -52.6 mV (1.74 % of range); with 10 k to 0.5 VCC (indicative; SLAS533B does not draw the input internals) -34.3 mV. Removed by the ADC's 0.91 Hz digital HPF. Swing + offset at the bound 1.114 V < 1.507 V half-FS.
- VINx absolute maximum: the network's source is a weighted mean of VOUTx+ and VBIAS_x, both within the pin rating; Thevenin >= 10.098 || 11.097 = 5.287 k, so the worst pin current is (5.024 + 0.3) / 5.287 k = 1.007 mA < 10 mA.
- Gain is recorded as conditional until bring-up measures it.

### The supply arithmetic

- Min VIN_MOD for regulation: 5.024 + 0.600 = 5.624 V (the 150 mA maximum, the only maximum). Accuracy spec condition: 6.024 V. Both under minV 7.93 V.
- F1 draw: 36 (codec VCC) + 17.15 (codec domain) + 0.12 (LDO feedback) + 2.512 (two VBIAS dividers) + 0.40 (DAC drive peak into both attenuators) + 0.8 (IGND typical, allowance) = 56.98 mA.
- With the module at maxPeakCurrentMa 674 mA: 730.98 mA < 750 mA hold. With the module at its 729 mA brown-out peak (VIN_MOD 7.32 V): 785.98 mA > 750 mA hold. Recorded as the cost; ruling says the carrier's bench VIN_MOD is 7.93-12.6 V and F1 is not changed.

## Files changed

- circuits/h7-platform/carrier-rulings.ts (new): LOOPBACK_FORM, LOOPBACK_ATTENUATOR, UNUSED_DAC_LEG, CARRIER_CODEC_SUPPLY, CARRIER_PF_TRIP_NET, CARRIER_BLOCKS, CARRIER_DESIGNATORS. Imports no board model (avoids a cycle: pedal-rulings imports carrier-board, and the carrier model will import these).
- tests/circuits/h7-carrier-rulings.test.ts (new): 26 tests.
- docs/h7-platform/decisions.md: seven CR-CARRIER-* entries appended before "## What this document does not carry".
- docs/h7-platform/open-items.md: CARRIER-LOOPBACK-FORM status "form chosen (CR-CARRIER-LOOPBACK-FORM); the gain conditional until bring-up", with a dated sentence in its item cell (same line).

## Tests

- `bun test tests/circuits/h7-carrier-rulings.test.ts`: 26 pass, 0 fail (before the decisions entries were written: 18 pass, 8 fail, as expected; before the constants existed: module not found).
- The new test plus every test citing decisions.md/open-items.md (21 files): 173 pass, 0 fail. The first run caught one blank-line citation (power.md:478); fixed to :477.
- `bun run typecheck`: clean.
- `bun test` (full): 3435 pass, 1 fail; the failure is the pre-existing tests/stripboard/temp-scratch.test.ts flagging "schgen-trial/comparator-controls.test.ts: 1 unnamed site(s)".
- Port verifier (PEDALS_REPO=/Users/orion/work/pedals-work/digital-pedal-platform bash docs/superpowers/plans/2026-11-10-digital-pedal-platform-port-execution/verify.sh): 17 PASS.
- Control bytes counted in all four changed files: 0.

Commit: 5addfa7d, pushed to origin/feature/digital-pedal-platform.

Status: DONE_WITH_CONCERNS (concerns below).

## Left unruled, and concerns

- The F1 hold (0.75 A) no longer covers the module's 729 mA brown-out peak plus the codec supply (785.98 mA). Recorded in CR-CARRIER-CODEC-SUPPLY as its cost, with the bench condition (VIN_MOD >= 7.93 V). The controller may want to revisit CR-CARRIER-VIN rather than rely on the bench condition.
- Power-down: VBIAS_x's 10 uF can hold VINx above VCC + 0.3 V for some ms if 5V_A_CODEC falls faster than 10 ms; current bounded at 0.25 mA. The carrier's fall rate is not analysed; recorded under "Not settled by this".
- The per-leg DAC swing in differential mode (0.8 VCC p-p) is read from the p. 23 text and the 1.6 VCC differential figure halved; the p. 4 table gives the per-leg 0.8 VCC figure only for single-ended mode.
- The ADC input resistance is typical only; the bound avoids needing its range, but the nominal level depends on it.
- CR-CARRIER-DESIGNATORS reads "next numbers free" as "next above the highest in use", leaving gaps; filling gaps was declined because a gap number (e.g. U4) names a different part on the pedal.

## Fix 1 (controller ruling on concern 1)

Change: CR-CARRIER-CODEC-SUPPLY's input moves from VIN_MOD to VIN_IN, ahead of F1. F1 now carries the module alone: 674 mA at the contract peak and 729 mA at the brown-out peak, both under the 0.75 A hold, as CR-CARRIER-VIN sized it. The codec branch's 56.98 mA is drawn from the bench supply beside F1, which architecture.md:356 covers ("the supply, not the board, sets the limit"). Cost if wrong, now recorded in the ruling: a fault in the codec branch is limited only by the bench supply's current limit, not by F1. The LDO's own 220 mA minimum ILIM (SBVS121E p. 6, read in the original fetch) bounds only its output side. The bench range is unchanged: the earlier "7.93 V or above for F1's sake" condition is gone, and minV still applies for the module. The 785.98 mA figure is kept in the constant as the through-F1 case, for the record.

Edits: decisions.md, inside the appended CR-CARRIER-CODEC-SUPPLY entry only. Lines 2407, 2413 and 2415 were amended in place, and the old line 2417 (Costs) became two lines (F1 alone; Costs). The diff hunks are @@ -2407, -2413 and -2415,3 +2415,4. Nothing before line 2360 moved. carrier-rulings.ts: `inputNet: "VIN_IN"`, `notThrough: "f_vin"`, `besideF1Ma`, `f1` restated for the module alone, `ldoCurrentLimitMinMa` and a cited `currentLimit` entry. Test: reads cut one's `f_vin` from `h7Carrier()` and checks its pins are VIN_IN then VIN_MOD; checks the architecture.md:356 quote; checks the F1 arithmetic for the module alone.

Commands and output:
- `bun run typecheck`: `$ tsc --noEmit`, clean.
- The new test plus the 20 line-citing test files (scratchpad task1-citing.sh): `173 pass`, `0 fail`, `Ran 173 tests across 21 files.`
- Port verifier: 17 PASS.
- Control bytes in decisions.md: 0.

Commit a5ff37d9, pushed.
