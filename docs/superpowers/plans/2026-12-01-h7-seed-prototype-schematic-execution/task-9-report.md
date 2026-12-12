Task 9 report: panel, I/O and Seed sockets
==========================================

Status: DONE (with concerns, below). Commit 9727913d on feature/digital-pedal-platform, pushed.

What was built
--------------

- `circuits/h7-seed-prototype/blocks/panel.ts` (176 lines): `panelBlock()`.
  - Six control positions, the full design's `controls.ts` (CR-PEDAL-CONTROL-NODE, `controlPositionNets`,
    `CONTROL_POSITION`, ids from `VARIANT_POSITIONS`) in Task 4's parts: CONTROL_POT on the project footprint
    `h7_seed_prototype:Potentiometer_Alpha_RV16AF-41_Vertical`, BUTTON_KEPT, MFR-25 resistors, CERAMIC_100N.
    Button pull-ups r_pu<n> on 3V3_PU.
  - `CONTROL_FITS`: six `Alternative`s `pos<n>_fit`, `pot: [rv_pos<n>]`, `button: [sw_btn<n>, r_pu<n>]`.
  - Two footswitch inputs (power.md:415, R-22, S-5's 1.20 kOhm): main board j_fsw<f> (1 x 2 header), r_fsw_pu<f>
    (10.0 kOhm, on 3V3_PU), c_fsw<f>, r_fsw<f>; hung board j_fsw<f>_hung (1 x 2 header) and sw_fsw<f> (B3F-1000).
    Both headers carry `FOOTSWITCH_CONNECTION.pins(f)`. `HUNG_BOARDS` names each hung board's parts.
  - Two LEDs: WP7113ID, r_led 100 ohm from V_LED, q_led TN0702N3-G with Task 8's `NFET_PADS` (1 source, 2 gate,
    3 drain), 100 ohm gate series, 10.0 kOhm pull-down.
- `circuits/h7-seed-prototype/blocks/io.ts` (187 lines): `ioBlock()`.
  - Expression: full design's `expr_ref` with MCP6002 (unit B a follower of GND), BAT43 for D_RCLAMP and U_REFBLK;
    Q_REFEN, R_ENG, R_CE not carried (nothing to drive). No ESD.
  - HW_REV: revision 8 of analog.md section 11 (2.49 kOhm top, 20.0 kOhm bottom, 100 nF).
  - MIDI OUT: SN74HC125N gate 1 (OE = TX, A = GND; unused gates OE high, A low, Y open), LP0701N3-G, R_MGP 1.00 kOhm,
    RA 4 x 130 ohm to the ring, RC 10 ohm tip to GND, sleeve GND, 100 nF bypass, R_TXPU 18.0 kOhm.
  - MIDI IN: CA-033 Figure 2: ring to H11L1M anode, tip via RB 220 ohm to cathode, 1N4148-TAP across the LED,
    sleeve NC; RD 270 ohm RX pull-up; 100 nF at VCC.
  - All MIDI supplies and pull-ups on V_MIDI.
  - USB: USB4085 (pads A1..B12, SH), CC 5.1 kOhm, shell 1 MOhm + 4.7 nF 2 kV, VBUS sense 12.0k/20.0k + 100 nF;
    `usb_links` 2 x 2 in series (pad 1 USB_DM, 2 receptacle D-, 3 USB_DP, 4 receptacle D+). No U_USBSW, no U_ESD,
    no C_VBUS. `USB_NOTES` carries "pin 11 USB_EN_N drives nothing" and the operating rule.
  - Spare header 1 x 7: SPARE1-5, EXP_I2C_SCL, EXP_I2C_SDA, no pull-ups.
- `circuits/h7-seed-prototype/blocks/seed.ts` (28 lines): `seedBlock()`, two SEED_SOCKET parts j_seed_a / j_seed_b
  from `socketPads("prototype")`; pins 20 and 40 both GND (S-4), 16-19 on SEED_AUDIO_* nets.
- `circuits/h7-seed-prototype/pin38.ts` (172 lines): `PIN38_NET` (read from the contract), `supplyRoot` (follows 0 ohm
  links), `pin38Findings` (a sweep of every pin on pin 38's net except the socket, plus a role-based trace of LED
  anodes, relay coils, the MIDI OUT loop and gate pull-up, switch pull-ups, MIDI TX/RX pull-ups, MIDI logic supplies).
- `circuits/h7-seed-prototype/panel-io-figures.ts` (150 lines): LED current, MIDI loop / short / gate current, Q_MIDI
  turn-off, opto forward current, plug-detect ratio, HW_REV band, 3.3 V rail capacitance.
- `circuits/h7-seed-prototype/parts.ts`: FOOTSWITCH_HEADER (TSW-102-07-G-S), C0G_1N (K102J15C0GF53L2), RESISTOR_10M
  (VR25000001005JA100), SHIELD_CAP_2KV (S472K69Y5PP63K7R), added to THT_PARTS.
- `circuits/h7-seed-prototype/supplies.ts`: `rail3v3Loads` gains the two footswitch pull-ups, the MIDI buffer ICC +
  R_TXPU, and the MIDI IN receiver ICC + RD; `MIDI_LOGIC` figures.
- `docs/h7-seed-prototype/decisions.md`: new section "The panel, I/O and Seed sockets (plan Task 9)" with
  CR-SEED-PANEL, CR-SEED-PULL-UPS, CR-SEED-IO, CR-SEED-MIDI, CR-SEED-USB, CR-SEED-HW-REV, CR-SEED-IO-PARTS; a Task 9
  paragraph added under CR-SEED-OPEN-ESD.
- `tests/circuits/h7-seed-prototype-panel-io.test.ts` (337 lines, 74 tests).

Rulings made (all "Controller ruling (the owner may override)", in decisions.md)
--------------------------------------------------------------------------------

1. CR-SEED-PULL-UPS: footswitch pull-ups also moved to 3V3_PU (the brief named only button pull-ups; the same S-2
   reasoning applies, and the contract's pin-38 list does permit them). Nothing on the board is on pin 38.
2. CR-SEED-MIDI: U_MIDIDRV's VCC and R_TXPU on V_MIDI, a departure from the full design's 3V3_D (R-23, R-28). Reason:
   pin 38 unrated, and the HC125 (unlike the LVC1G07) has an output clamp to VCC (SCLS104F p. 4 IOK), so with VCC on
   pin 38 R_MGP's current would back-feed an unpowered Seed. Cost recorded: TX high comes from the Seed's 3.3 V and the
   buffer VCC from the R-78E's, unrated against each other; up to 0.19 mA into an unpowered Seed's TX pin.
3. CR-SEED-MIDI: R_MGP 1.00 kOhm instead of 160 ohm (the brief's "its own R_MGP value"). Turn-off 0.80 us at the hot
   threshold with LP0701 CISS + CRSS maxima, under CA-033's 2 us; the HC125 sinks 3.43 mA instead of 22 mA (it has no
   VOL row at 3.3 V; its rows are 6 mA at 4.5 V).
4. CR-SEED-MIDI: MIDI IN values from CA-033 Figure 2 (RB 220 ohm in the pin-5 line, D1 across the LED, sleeve NC) and
   RD 270 ohm (H11L3M/D's RL). Type A from RP-054 p. 1: tip = pin 5, ring = pin 4, sleeve = pin 2.
5. CR-SEED-IO: Q_REFEN, R_ENG, R_CE dropped; MCP6002 unit B a follower of GND; no I2C pull-ups on the spare header.
6. CR-SEED-HW-REV: revision 8 (farthest from the full design's revision 1).
7. CR-SEED-USB: no C_VBUS (it served only the ESD part); shunt orientation recorded.
8. CR-SEED-IO-PARTS: C_SHLD is a Y5P 2 kV disc on the 16 mm disc footprint, body 17.5 mm max (see concerns).

Allocation figures (re-computed by the test)
--------------------------------------------

- LED: 18.2 mA max each (allocation 20 mA).
- MIDI OUT loop: 7.96 mA max (8.46 mA); shorted ring 105.6 mA (112.1 mA); 90 mW per 130 ohm in the short.
- Q_MIDI gate pull-up: 3.43 mA (22.18 mA).
- 3.3 V rail capacitance over power + bypass + panel + io: 10.3 uF (220 uF).
- 3.3 V budget with this task's loads: normal 201.3 mA (x 1.5 = 302 mA < 500 mA), faulted 305 mA, idle 5.08 mA
  (< 10 mA). CR-SEED-3V3-RAILS' 182.6 mA predates these loads; the new entry says so.
- MIDI IN opto IF: 6.12-10.5 mA (3.3 V sender), 4.38-7.47 mA (5 V sender), against 1.76 mA (1.6 mA + 10 %) and 30 mA.
- Plug detect: 0.862 VREF_A (> 0.7). HW_REV band 0.8758-0.9027, matching analog.md's own revision-8 row.

Tests and TDD
-------------

- RED: the test file was written first and run before io.ts, seed.ts, pin38.ts and panel-io-figures.ts existed:
  `error: Cannot find module '../../circuits/h7-seed-prototype/blocks/io.ts'` (0 pass, 1 fail, 1 error). panel.ts had
  been drafted just before the test file, so the RED run did not exercise panel alone. After the modules existed and
  before decisions.md had the entries, the run was 73 pass, 1 fail ("each ruling the blocks cite is recorded").
- GREEN: `bun test tests/circuits/h7-seed-prototype-panel-io.test.ts tests/circuits/h7-seed-prototype-parts.test.ts
  tests/circuits/h7-seed-prototype-power.test.ts`: 189 pass, 0 fail.
- The brief's named tests: every contract signal reaches its function (30 named signal-to-pin checks plus the prototype
  interface check over the sockets); "no relay, LED, MIDI OUT or pull-up current is drawn from Seed pin 38" (18 traced
  loads, all rooted at power_3V3_PROTO; pin 38's net holds only socket pad B18); the negative control (r_pu1 moved onto
  3V3_D is reported); `usb_links` in series on both data lines (each Seed pin's net is only its socket pad and the link
  pin; each receptacle side only the link pin and A/B pins). Also the 64 fit combinations on the panel.
- `bun run typecheck`: clean.
- verify.sh: 17 PASS.
- Full `bun test`: 3842 pass, 1 fail, across 341 files. The one failure is the known one,
  tests/stripboard/temp-scratch.test.ts, whose only offender is schgen-trial/comparator-controls.test.ts (I re-ran it
  alone to confirm).

Exports for Task 10
-------------------

- `panel.ts`: `panelBlock`, `PANEL_PORTS`, `CONTROL_FITS` (six Alternatives), `HUNG_BOARDS`, `LED_RESISTOR_OHMS`.
- `io.ts`: `ioBlock`, `IO_PORTS`, `USB_LINKS` (`{ id: "usb_links", dm: ["1","2"], dp: ["3","4"] }`, Seed side first),
  `USB_NOTES`, `MIDI_TRS_TYPE_A`, `MIDI_VALUES`, `HW_REV_PROTOTYPE`.
- `seed.ts`: `seedBlock`, `SEED_SOCKETS` (`j_seed_a`, `j_seed_b`; use with `checkInterface(..., "prototype", ...)`).
- `pin38.ts`: `PIN38_NET`, `pin38Findings`, `supplyRoot`. The composed rail root is the power block's private
  `3V3_PROTO` under its include prefix (the test uses `prefixedName("power", POWER_NETS.rail3v3)`).
- Ports (ruling D): panel VREF_A, 3V3_PU, V_LED, POS1-6, FSW1, FSW2, LED1, LED2, GND; io VREF_A, V_MIDI, EXPR_TIP,
  EXPR_DETECT, HW_REV, MIDI_UART_TX/RX, USB_DM/DP, USB_VBUS_SENSE, SPARE1-5, EXP_I2C_SCL/SDA, GND; seed every socket net
  (`socketPads("prototype").nets`, including 3V3_D and USB_EN_N, which nothing else joins).

Concerns
--------

1. Two departures from the full design beyond what the brief settled, both recorded as rulings: footswitch pull-ups off
   pin 38, and the MIDI buffer's VCC and R_TXPU off pin 38. If the controller prefers the full design's placement, the
   change is two net names in io.ts and the trace test's expectations; the HC125's output clamp then back-feeds pin 38.
2. The SN74HC125 at VCC 3.3 V: no data-sheet row for VIH, VOL or the sink at that supply (rows at 2, 4.5, 6 V). Task 4
   chose it; this task reduced its sink to 3.43 mA but cannot guarantee VOL.
3. H11L1M IF(on) is guaranteed only at VCC 5 V, 25 C; at 3.3 V only a typical curve. The least loop current (4.38 mA from
   a 5 V sender) is well above it, but it is not a guaranteed figure.
4. RD 270 ohm draws 12.7 mA from V_MIDI while a 0 bit is received; chosen because every H11L row is stated at RL 270 ohm.
   A larger RD would cut that at the cost of an unrated turn-off.
5. C_SHLD: the Vishay S series Y5P 4.7 nF 2 kV is 17.5 mm diameter max; the largest installed 7.5 mm-pitch disc footprint
   draws 16 mm. The layout must keep 0.75 mm more clearance than the courtyard shows. The TDK CK45 (14 mm) had no
   fetchable catalog.
6. A 2 x 2 data-link header admits a shunt across the rows, joining D- to D+. Recorded in USB_NOTES for bring-up.
7. VREF_A taken at 3.3 V nominal for the detect ratio (S-10: its tolerance is unpublished).
8. CA-033 and RP-054 were fetched from midi.org links (RP-054 via the Google Drive link the midi.org page gives).

Fix round 1
-----------

Review: task-9-review.md (two Important, five Minor). The controller's three items are all done; Minors 2, 4 and 5 rode along.

1. Back-feed through the HC125's input clamp (Important). The controller's ruling is implemented in
   `blocks/io.ts`: a new `r_txs` 1.00 kOhm sits between MIDI_UART_TX and U_MIDIDRV pin 1 (net `MIDI_TX_BUF`). `r_txpu`
   moved to the buffer side (MIDI_TX_BUF to V_MIDI), and `MIDI_VALUES.txSeriesOhms` was added.
   `panel-io-figures.ts` gained `midiTxSeries()`, `HC125_INPUT` (SCLS104F p. 4 IIK 20 mA and VIH/VIL rows; p. 5 II
   1 uA) and `SEED_GPIO` (architecture.md:390, DS12110 Table 61: VOL 0.4 V, VOH VDD - 0.4 V at 8 mA, VDD up to
   3.6 V). Figures:
   - board off with the Seed on: clamp current at most 3.64 mA, against 8 mA (the GPIO row) and 20 mA / 4;
   - TX low: 1OE at 0.562 V, against VIL 0.908 V (interpolated at 3.201 V);
   - TX high: 1OE meets VIH 2.42 V (interpolated at 3.399 V) for any Seed VDD of at least 2.78 V.
   CR-SEED-MIDI now records this state and its bound. The false "both supplies come up from the same jack" is
   corrected in place. The paragraph also records the reverse direction: 0.18 mA towards TX and RD towards RX, both
   into FT pins (architecture.md:247). `pin38.ts` now traces the TX pull-up from the HC125's pin 1. A resistor from
   MIDI_UART_TX to the buffer input is no longer counted as a pull-up.
2. C_SHLD (Important). The part is now Vishay S472M47Z5UP63K7R: Z5U, 2 kV, 4.7 nF, 12.0 mm diameter maximum
   (28515 p. 4). It sits on `Capacitor_THT:C_Disc_D12.5mm_W5.0mm_P7.50mm`, read on disk. `bun run parts lookup`
   shows Digi-Key S472M47Z5UP63K7R-ND with 5,938 in stock (Mouser 0). CR-SEED-IO-PARTS gives the reason Z5U is enough:
   this is a shield high-frequency path whose value nothing depends on. It also records the Y5P part as withdrawn.
3. Negative control (Minor 1). The test now asserts both messages. One is the sweep's "panel_r_pu1.a is on 3V3_D,
   Seed pin 38 (contract S-2)". The other is the trace's "switch pull-up panel_r_pu1 is fed from 3V3_D, Seed pin 38
   (contract S-2)", so the trace's finding branch is now exercised.
- Minor 2: `midiLoopCurrentMin()` gives 4.68 mA, asserted to be at least CA-033 p. 5's 4.472 mA.
- Minor 4: the interpolated VIH, VIL and VOL figures for the HC125 at 3.3 V are now a line in CR-SEED-MIDI.
- Minor 5: the run-on sentence is rewritten.
- Not done here: Minor 3 (putting the cross-shunt hazard on the page or silkscreen) is Task 10's. So is the review's
  note that the 64-fit check should also run in the board-codec configuration.

Tests that cover the fix: in tests/circuits/h7-seed-prototype-panel-io.test.ts,
- "R_TXS sits between MIDI_UART_TX and the buffer's 1OE, R_TXPU on the buffer side";
- "board off, Seed on: the clamp current into V_MIDI stays inside the GPIO's 8 mA row and a quarter of the HC125's 20 mA IIK";
- "1OE still meets the interpolated VIL with TX low, and VIH with TX high for any Seed VDD of at least 2.9 V";
- "the loop's least current is at least CA-033's own 3.3 V reference worst case, 4.472 mA";
- "C_SHLD's body fits its footprint";
- the strengthened negative control;
- the contract-reach row for MIDI_UART_TX, which now checks io_r_txs.a.
TDD note: no separate RED run was recorded for this round. The new tests were written in the same edit as the code.

Commands and output:
- `bun test tests/circuits/h7-seed-prototype-panel-io.test.ts tests/circuits/h7-seed-prototype-parts.test.ts
  tests/circuits/h7-seed-prototype-power.test.ts` gives 194 pass, 0 fail (1709 expect() calls).
- `bun run typecheck` is clean.
- The full suite was not re-run for this round.
