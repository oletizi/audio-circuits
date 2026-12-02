Task 9 review: panel, I/O and Seed sockets (a862ad75..9727913d)
================================================================

Reviewed at HEAD 9727913d. Focused run: `bun test tests/circuits/h7-seed-prototype-panel-io.test.ts` gives 74 pass, 0 fail. The full suite was not re-run. Data sheets were fetched into scratchpad/ds9 (TI SCLS104F, onsemi H11L3M/D, MMA CA-033, Vishay 28515) and read with pdftotext, with Python run under `-I`.

### Spec Compliance

- ✅ **Contract signals against the spec's "Per function" table and module-interface.json** (checked). I listed the JSON's pins and compared them with spec lines 146-158. The pins are 4 LED2, 5 LED1, 6 FSW1, 9 FSW2, 14/15 MIDI TX/RX, 21 VREF_A, 22-27 POS1-6, 28 EXPR_TIP, 29 HW_REV, 30 EXPR_DETECT, 31 USB_VBUS_SENSE, 36/37 USB_DM/DP, 1,2,3,7,10 SPARE1-5, 12/13 I2C, 8 RELAY_EN, 39 VIN_MOD and 20/40 GND. Each one gets its net from `contractNet()` (io.ts:57-68, panel.ts:263-277). The sockets come from `socketPads("prototype")` (seed.ts:422-426), and `checkInterface(..., "prototype")` passes over the composed board (test:1276-1279). USB_DM and USB_DP land on socket B pads 16/17, which are pins 36/37 (test:1338-1339). GND pins 20 and 40 are both GND (test:1281-1284).
- ✅ **Six `pos<n>_fit` Alternatives** with `pot: [rv_pos<n>]` and `button: [sw_btn<n>, r_pu<n>]`, ids taken from `VARIANT_POSITIONS` (panel.ts:290-303, 339-342). The test fits all 64 combinations (test:1365-1383). ⚠️ It runs `fittedNetwork` for `seed-default` only. The controller ruling says "in each configuration", but it also names that as the board test's job, so Task 10 should carry it.
- ✅ **Pull-ups on 3V3_PU.** The six button pull-ups and the two footswitch pull-ups (CR-SEED-PULL-UPS) are on 3V3_PU (panel.ts:325, 352). The LEDs are on V_LED (panel.ts:376). V_LED, V_MIDI and 3V3_PU are Task 5's names (power.ts:33-35, 72-75).
- ✅ **Footswitches on hung boards** through `FOOTSWITCH_CONNECTION.pins(f)` (pedal-rulings.ts:214-217; panel.ts:347-360). They use 1 x 2 TSW headers on both sides and have 1.20 kOhm in series (S-5).
- ✅ **TN0702 pads** use Task 8's `NFET_PADS` (panel.ts:261, 378).
- ✅ **usb_links** is in series on both data lines (io.ts:193-195). I read PinHeader_2x02 on disk: pads 1(0,0), 2(2.54,0), 3(0,2.54), 4(2.54,2.54). Each pair is therefore one row. The id and pin pairs are exported (io.ts:96).
- ✅ **Pin 11 USB_EN_N drives nothing.** Only the socket pad is on that net, and `USB_NOTES` says so (io.ts:100; test:1286-1289). ⚠️ "On the page" falls to Task 10.
- ✅ **No jack ESD (OWN-03).** The test asserts it (test:1477-1481), and decisions.md adds a Task 9 paragraph under CR-SEED-OPEN-ESD.
- ✅ **HW_REV revision 8** is used, not `HW_REV_STRAP`'s revision. Its band of 0.8758-0.9027 sits inside 7.5/9 to 8.5/9 (test:1470-1475).
- ✅ **Spare header** carries SPARE1-5 plus SCL and SDA, with no pull-ups (io.ts:202-207).
- ✅ **Task 5 allocations are asserted.** LED ≤ 20 mA (18.2 mA). MIDI loop ≤ 8.46 mA (7.96 mA). Gate pull-up ≤ 22.18 mA (3.43 mA). 3.3 V capacitance ≤ 220 uF (10.3 uF). See test:1408-1425.
- ✅ **3.3 V budget**, recomputed from `rail3v3Loads()`. The loads are: relay coils 109.94 mA, LEDs 40.00 (allocation), MIDI loop 8.46 (allocation), gate pull-up 22.18 (allocation), buttons 2.06, footswitches 0.687, HC125 ICC + R_TXPU 0.271, H11L1M ICC + RD 17.716. Normal is 201.31 mA, and x 1.5 = 301.97 mA < 500 mA. Faulted is 304.95 mA and idle 5.08 mA. Each figure carries its source: SCLS104F p. 5 ICC 80 uA at 6 V, and H11L3M/D p. 3 ICC 5.0 mA at 5 V, which are bounding maxima.
- ✅ **Pin-38 test covers every load class.** It traces 2 LED anodes, 2 relay coils, Q_MIDI's source and R_MGP, 8 switch pull-ups, R_TXPU, RD and both MIDI logic VCC pins. It asserts every root is `power_3V3_PROTO` (test:1299-1309), and that pin 38's net holds only `seed_j_seed_b.18` (test:1311-1313). The negative control can fail (test:1315-1324). It only drives the sweep half; see Minor 1.
- ✅ **Pinouts checked against data sheets.**
  - SN74HC125N DIP-14 (SCLS104F p. 3: 1 1OE, 2 1A, 3 1Y, 4 2OE, 5 2A, 7 GND, 8 3Y, 9 3A, 10 3OE, 11 4Y, 12 4A, 13 4OE, 14 VCC). Gate 1 has OE = TX and A = GND. Gates 2-4 have OE high, A low and Y open, which matches the data sheet's guidance on unused inputs and outputs.
  - H11L1M (1 anode, 2 cathode, 4 VO, 5 GND, 6 VCC) matches its p. 1.
  - The TRS Type A mapping (tip pin 5, ring pin 4) is used the right way round on both jacks. The MIDI IN sleeve is NC and the MIDI OUT sleeve is GND, as CA-033 p. 3 requires.

### Strengths

- The pin-38 guard is a structural sweep: anything on pin 38's net other than the socket is a finding, so it cannot miss a load class. The role trace on top of it gives a positive statement of where each load is fed from.
- Every allocation is re-derived in code from cited figures (`panel-io-figures.ts`) rather than written into prose. The turn-off method reproduces the full design's (power.md:460).
- The R_MGP change is well reasoned. 1.00 kOhm x 310 pF (CISS + CRSS maxima) gives 0.80 us, under CA-033's 2 us, and cuts the HC125 sink from 22 mA (no data-sheet row covers it) to 3.43 mA.
- MIDI OUT conforms to CA-033's own 3.3 V worst case. My computation: (3.201 V − 1.9 V) / (32.5·1.01 + 10·1.01 + 2 Ω RDS(on) + 220·1.05) = **4.68 mA**. CA-033 p. 5's reference design gives 4.472 mA at its worst case. The maxima (7.96 mA, and 105.6 mA into a short) are under CA-033 p. 5's 0.111 A.
- MIDI IN works at 3.3 V by the H11L data sheet. VCC's operating range is 3 to 15 V (H11L3M/D p. 3), and V_MIDI is 3.201-3.399 V. The least forward current, 4.38 mA from a 5 V sender, is 2.7 times IF(on) max of 1.6 mA. That IF(on) figure is stated at 5 V, and Fig. 2's typical curve falls at a lower VCC. The departure is recorded honestly as not guaranteed.
- V_MIDI is 3.3 V: `r_link_midi` is a 0 ohm link from the R-78E-0.5's 3V3_PROTO (power.ts:74).

### Issues

**Critical:** none.

**Important (cannot be trusted until fixed):**

1. **Moving U_MIDIDRV's VCC to V_MIDI creates a back-feed path that the ruling does not record (CR-SEED-MIDI, decisions.md:1196-1204; io.ts:150-157).**
   - **Input thresholds:** the move is sound on thresholds, though not guaranteed. SCLS104F p. 4 §6.3 gives VIH only at VCC 2 / 4.5 / 6 V (1.5 / 3.15 / 4.2 V). Linear interpolation gives about 2.42 V at 3.399 V, against the Seed's TX high of about VDD. The same table sets VI between 0 and VCC. Whenever the Seed's 3.3 V is above V_MIDI, VI exceeds VCC; V_MIDI can be as low as 3.201 V on RECOM's typical ±3 %. The ruling calls this "unrated against each other", which is fair.
   - **What is not recorded:** the state where the Seed is powered and V_MIDI is not. The spec (lines 226-233) records that the owner will power the Seed from an ST-Link or its own USB-C port. In that state TX idles high into 1OE. The HC125's input clamp diode to VCC (SCLS104F §8.3.3, Fig. 8-1) then feeds the unpowered V_MIDI, and with it the whole 3V3_PROTO net through the 0 ohm links: V_COIL, V_LED, 3V3_PU, the H11L1M and the R-78E's output.
   - **What limits it:** only the GPIO's drive. The absolute maximum IIK is ±20 mA (SCLS104F p. 4 §6.1).
   - **Why this ruling owns it:** in the full design the buffer shared the Seed's 3V3_D, so this path did not exist. It is introduced by the ruling meant to stop back-feed.
   - **The record contradicts it:** "Both supplies come up from the same jack" is false in that state.
   - **Fix:** record the state, and bound the clamp current. One way is a series resistor between MIDI_UART_TX and 1OE, sized against VIL with R_TXPU on the buffer side. The reverse direction is already fine, and the ruling's 0.19 mA is an upper bound: the Seed's FT pins take ≤ 4.0 V unpowered with 0 mA positive injection (architecture.md:247). The same holds for RD's 270 ohm into the RX pin.
2. **C_SHLD's footprint does not match the part, and the same data sheet has a part that fits (parts.ts:644-651; CR-SEED-IO-PARTS).**
   - **The collision:** I read C_Disc_D16.0mm_W5.0mm_P7.50mm on disk. Its courtyard is x −4.5 to 12, which is 16.5 mm. The S472K69Y5PP63K7R body is 17.5 mm maximum, so it extends 0.5 mm past the courtyard on each side. A neighbour placed at courtyard spacing can physically collide with it. Nothing in the model or the DRC carries the "keep 0.75 mm more" note into layout.
   - **It is not forced:** Vishay 28515 p. 4 (Z5U, 2000 VDC) lists 4700 pF as S472#47Z5UP6###R, **12.0 mm** diameter, 4.5 mm thick. The 15th digit 7 gives 7.5 mm spacing. That fits the on-disk `C_Disc_D12.5mm_W5.0mm_P7.50mm`. Y5V, 2000 VDC, S472Z43Y5VP6###R is 11.0 mm.
   - **What the record says:** the ruling looked only at the X7R table ("no 2 kV 4700 pF") and at the TDK part.
   - **Fix:** choose the Z5U part on the 12.5 mm footprint, noting that USB-05's shield RC tolerates the dielectric swing as a class 2 ceramic, the same argument already made for Y5P. Otherwise, draw a 17.5 mm project footprint in `h7_seed_prototype`.

**Minor:**

1. **The negative control does not exercise the trace (test:1315-1324).** Moving `panel_r_pu1.a` onto 3V3_D is caught by the sweep message "panel_r_pu1.a is on 3V3_D". The assertion `some(includes("panel_r_pu1"))` passes on that alone. The trace's finding branch (pin38.ts:808) is never driven. To prove it, also assert the "switch pull-up panel_r_pu1 is fed from" message.
2. **No minimum for the MIDI OUT loop current is asserted.** Only the maxima are tested. A floor check would guard RA, RC and V_MIDI against drift, for example ≥ CA-033's 4.472 mA, which I compute at 4.68 mA.
3. **The cross-shunt hazard on `usb_links` is inherent to the spec's 2 x 2 header.** No pad assignment prevents a 1-3 or 2-4 shunt. It is recorded only in `USB_NOTES`, a TypeScript string. Task 10 must put it on the page or silkscreen where the builder sees it. The consequence is low: on the Seed side, D+ and D- are shorted, an SE1 state with no enumeration; on the receptacle side, the host reads a charging-port signature.
4. **The HC125 at 3.3 V has no data-sheet row.** The record says "unrated" but not what an interpolated VIH and VOL give: about 2.42 V VIH, and VOL at 3.43 mA. One line would help the bring-up check.
5. **A run-on sentence in decisions.md:1196-1197:** "...(SCLS104F p. 4, IOK), its output clamps to its VCC: with VCC on pin 38...".

### Assessment

**Task quality: Needs fixes.**

Every requirement is met. The contract mapping checks out against the JSON and the spec table. MIDI IN and MIDI OUT can be shown to work at 3.3 V by CA-033 and the parts' data sheets, to the same degree as CA-033's own 3.3 V reference. The pin-38 guard covers every load class and can fail.

Two items cannot be trusted as they stand:

- The V_MIDI ruling fixes one cross-domain back-feed and adds another, unbounded and unrecorded. It occurs in the state the owner says he will use: the Seed powered from its own USB or an ST-Link with the board off.
- C_SHLD's body overruns its courtyard. The same Vishay document offers a 12 mm part on an installed footprint.

Both are small to fix. The minors can ride along.
