Task 6 report: the h7 Seed stack's conditions, bom.json files and set

Status: DONE_WITH_CONCERNS. Commit 8793e932, pushed to origin/feature/digital-pedal-platform.

1. Rails (identical on all six boards)

Every stack board declares the same supplies. The bus headers put every rail on every board, and every board's circuit declares each of these nets as a port; `railBoundResistorWatts` checks that. Each figure is imported from the model's supply code, not retyped:

| Port | Volts | Source |
|---|---|---|
| power_VIN_JACK, VIN_MOD | 12.6 | `vaProtoTrackingMax()` (circuits/h7-seed-bench/supplies.ts): S-1 "9-12 V", +5 % (power.md:252); no Schottky drop credited |
| VA_PROTO | 12.6 | `vaProtoMax()`: the larger of tracking 12.6 V and the LM2940's 12.6 V maximum |
| V_COIL, V_LED, V_MIDI, 3V3_PU | 3.399 | `rail3v3MaxV()`: R-78E3.3 at +3 % |
| VREF_A | 3.513 | `RAIL_MAX_V` (circuits/h7-platform/rail-budget.ts), the module maximum pin21.ts budgets VREF_A at |
| io_VBUS | 5.5 | docs/h7-platform/architecture.md:257 (the VBUS-sense crossing is checked at VBUS 5.50 V) |

- ratedWatts is 0.25 W. The basis quotes the parts-list design's Decisions table: "1/4 W is the smallest size the layouts assume" (docs/superpowers/specs/2026-09-30-bom-design.md:31). Every stack resistor is on an R_Axial_DIN0207 footprint.
- The bounding rail is 12.6 V, so the threshold is 12.6^2 / (0.25/2) = 1270 ohm. Every resistor at or above that is rated over the whole rail, with no bound.
- Capacitor rule: 12.6 V x 1.2 gives 16 V needed on every board. Every model capacitor is rated 35 V or more.

2. Bounds (every resistor or trimmer the rail refuses)

P is the bound's dissipation; "required" is what the tool asks for after doubling, with a 0.25 W floor. No part exceeds 1/4 W, so nothing is BLOCKED.

| Board | Part (desig.) | Ohms | Bound | P | Required |
|---|---|---|---|---|---|
| power | power_r_link_coil (R1) | 0 | 0.1099 A | 0 | 0.25 |
| power | power_r_link_led (R2) | 0 | 0.06867 A | 0 | 0.25 |
| power | power_r_link_midi (R3) | 0 | 0.1271 A | 0 | 0.25 |
| power | power_r_link_pu (R4) | 0 | 0.002747 A | 0 | 0.25 |
| io | io_r_exp_out (R115) | 1000 | 3.513 V | 0.0123 | 0.25 |
| io | io_r_det (R116) | 1000 | 8.513 V | 0.0725 | 0.25 |
| io | io_r_txs (R120) | 1000 | 3.513 V | 0.0123 | 0.25 |
| io | io_r_mgp (R122) | 1000 | 3.399 V | 0.0116 | 0.25 |
| io | io_r_ra1..4 (R123-R126) | 130 | 3.399 V | 0.0889 | 0.25 (doubled 0.178, the largest) |
| io | io_r_rc (R127) | 10 | 0.07998 A | 0.064 | 0.25 |
| io | io_r_rb (R128) | 220 | 0.02 A | 0.088 | 0.25 |
| io | io_r_rd (R129) | 270 | 3.399 V | 0.0428 | 0.25 |
| audio-in | audio_in_r_rf_l/r (R11, R20) | 1000 | 0.001 A | 0.001 | 0.25 |
| audio-in | audio_in_rv_lvl_l/r (RV1, RV2) | 10k rheostat | 0.5727 mA | 0.00328 | 0.25 |
| audio-out | audio_out_r_s_l/r (R35, R43) | 100 | 0.03 A | 0.09 | 0.25 |
| audio-out | audio_out_rv_olvl_l/r (RV3, RV4) | 20k rheostat | 0.8056 mA | 0.013 | 0.25 |

How each bound is reached. The full text is in each bound's `basis` in circuits/h7-seed-stack/bom/<board>.ts, computed from imported model figures.

- **0 ohm links.** These carry the most current each branch can draw.
  - coil: supplies.ts "relay coils, two" = 2 x 3.399 / (91 x 0.9 x 0.755).
  - LED: 2 x 3.399 / (100 x 0.99), from panel.ts r_led 100 ohm, with LED Vf and FET Rds taken as 0. This is above the 20 mA/LED allocation.
  - MIDI, everything on V_MIDI at once:
    - the RA group at -1 % with the ring shorted to GND: 105.6 mA;
    - r_mgp: 3.43 mA;
    - r_txpu: 0.19 mA;
    - r_rd: 12.7 mA;
    - HC125 ICC: 80 uA;
    - H11L1M ICC: 5 mA.
  - PU: the eight 10 kOhm pull-ups held at once (panel.ts).
  - Missing load names throw; no figure is defaulted.
- **exp_out.** The MCP6002 output (supplied from VREF_A) against the ADC pin and its 100 nF: at most VREF_A across it.
- **det.** The ring-normal contact meets the ring, and the ring's external DC limit is +/-5 V (analog.md:331). The Seed pin is at most 3.513 V, so 5 + 3.513.
- **txs.** The larger of two cases:
  - TX high with V_MIDI unpowered (3.513 V; this is the case io.ts names for this resistor);
  - TX low with the input at V_MIDI.
- **mgp, rd, RA.** The whole of V_MIDI across each, at the worst switch state. For RA, that is the ring shorted to GND with Q_MIDI fully on.
- **rc.** Ring shorted to tip: 3.399 / (32.5 + 10).
- **rb.** Judgement: the remote is a MIDI transmitter at 5 V +5 % with the least series resistance CA-033 gives (its 3.3 V values, 32.5 + 10 ohm), opto LED drop 0: 5.25 / 262.5. A non-compliant source with zero series resistance would put 0.1253 W on it, doubled 0.2506 W, just over 1/4 W. The basis states the judgement.
- **audio-in r_rf.** IN_RF follows the jack at DC, so no DC voltage stands across r_rf.
  - Judgement: the jack at the platform's +/-12 V external limit (analog.md:181).
  - IN_RF's least impedance in the audio band is 48.1 kOhm at 20 kHz, computed from the block's capacitors in code. That gives 0.25 mA.
  - Declared at 1 mA to cover content above 20 kHz. A hot-plug step is a transient of at most 3.4 uJ.
- **audio-in rv_lvl (rheostat).** The trimmer carries r_lin's current. Both ends of r_lin are held within 0..VA_PROTO, so the bound is 12.6 / 22k.
- **audio-out rv_olvl (rheostat).** The trimmer carries r_olin's current. OLVL_IN is coupled through C_SO, so it can sit one Seed output swing (taken as 3.513 V) outside 0..VA: (12.6 + 3.513) / 20k.
- **audio-out r_s.** This bound rests on a judgement, and it is the main concern (section 9).
  - With the output jack shorted, r_s carries the TLC2272's short-circuit current.
  - TI SLOS190H has no IOS row. p. 5 note 4 says the output may be shorted to either supply, with unlimited duration at or below 25 C.
  - The only figures are typical curves on p. 17 (Figs. 20 and 21), whose axes top out at 12 mA and 15 mA.
  - Taken at 30 mA, twice the larger. A 1/4 W part holds r_s up to 35.4 mA.
  - I fetched and read the datasheet because the model is silent on IOS.

3. bom.json contents (all six)

- purchasing: prototype, shrinkage 0.1, stockQuantity 100, maxStockUnitPrice 0.15, maxStockOverage 0.5.
- lines: {} (empty).
- excluded: exactly two lines per board:
  - `connector ESQ-132-14-G-D PinSocket_2x32_P2.54mm_Vertical`
  - `connector ESQ-114-14-G-D PinSocket_2x14_P2.54mm_Vertical`
  - Each `why` is verbatim: I have my own seed modules I will use for this prototype build. I can also order the buss headers, standoffs, and screws myself.
- extras, one socket per DIP part. Each `why` names the part and cites the owner's approval of DIP sockets in the plan's constraints:
  - power: socket-dip8 x1 (U3 TLC2272ACP)
  - io: socket-dip8 x1 (U17 MCP6002), socket-dip14 x1 (U18 SN74HC125N), socket-dip6 x1 (U19 H11L1M)
  - audio-in: socket-dip8 x2 (U4, U5)
  - audio-out: socket-dip8 x2 (U6, U7)
  - seed, bypass: none. Neither board has a DIP part; the G6K relays are not on a Package_DIP footprint.
- boards/h7-seed-stack-set:
  - bom-set.json: the six boards in order, sets 1, the same purchasing.
  - Makefile: includes make/bom-set.mk (the shape tests/bom/bom-set-mk.test.ts uses).

4. Catalog ids introduced (none exist yet; Task 7 creates them)

- socket-dip8-open-frame-tin-7.62mm (power 1, io 1, audio-in 2, audio-out 2: 6 per set)
- socket-dip14-open-frame-tin-7.62mm (io 1)
- socket-dip6-open-frame-tin-7.62mm (io 1)

5. Unchosen line keys per board (Task 7's work list)

power (12):
- capacitor .1uF K104K15X7RF53L2 C_Disc_D5.0mm_W2.5mm_P2.50mm (C2, C3, C7)
- capacitor 10uF ECA-1VM100 CP_Radial_D5.0mm_P2.00mm (C1, C4, C6, C8)
- capacitor 100uF UPJ1V101MPD CP_Radial_D8.0mm_P3.50mm (C5)
- connector 5001 TestPoint_Loop_D2.50mm_Drill1.0mm (TP10-TP13)
- diode 1N5819RLG D_DO-41_SOD81_P10.16mm_Horizontal (D1, D2)
- ic LM2940CT-12/NOPB TO-220-3_Horizontal_TabDown (U2)
- ic R-78E3.3-0.5 Converter_DCDC_RECOM_R-78E-0.5_THT (U1)
- opamp TLC2272ACP DIP-8_W7.62mm (U3)
- resistor 0R ZOR-25-R-52-0R R_Axial_DIN0207_L6.3mm_D2.5mm_P10.16mm_Horizontal (R1-R4)
- resistor 2.2K MFR-25FBF52-2K2 R_Axial_DIN0207_L6.3mm_D2.5mm_P10.16mm_Horizontal (R5)
- resistor 10K MFR-25FBF52-10K R_Axial_DIN0207_L6.3mm_D2.5mm_P10.16mm_Horizontal (R8)
- resistor 100K MFR-25FBF52-100K R_Axial_DIN0207_L6.3mm_D2.5mm_P10.16mm_Horizontal (R6, R7)

seed (1):
- connector 801-43-020-10-012000 PinSocket_1x20_P2.54mm_Vertical (J1, J2)

io (27):
- capacitor 1000pF K102J15C0GF53L2 C_Disc_D5.0mm_W2.5mm_P2.50mm (C81)
- capacitor 4700pF S472M47Z5UP63K7R C_Disc_D12.0mm_W4.5mm_P7.50mm_LaidDown (C87)
- capacitor .1uF K104K15X7RF53L2 C_Disc_D5.0mm_W2.5mm_P2.50mm (C80, C82-C86, C88)
- connector TSW-102-07-G-D PinHeader_2x02_P2.54mm_Vertical (J20)
- connector TSW-107-07-G-S PinHeader_1x07_P2.54mm_Vertical (J21)
- diode 1N4148-TAP D_DO-35_SOD27_P7.62mm_Horizontal (D12)
- diode BAT43-TAP D_DO-35_SOD27_P7.62mm_Horizontal (D10, D11)
- ic H11L1M DIP-6_W7.62mm (U19)
- ic LP0701N3-G TO-92_Inline (Q5)
- ic SN74HC125N DIP-14_W7.62mm (U18)
- opamp MCP6002-I/P DIP-8_W7.62mm (U17)
- resistor lines, all MFR-25FBF52-* (or VR25 for 10M) on R_Axial_DIN0207_L6.3mm_D2.5mm_P10.16mm_Horizontal: 10R (R127), 130R (R123-R126), 220R (R128), 270R (R129), 1K (R115, R116, R120, R122), 2.49K (R118), 3.3K (R111), 5.1K (R130, R131), 12K (R133), 18K (R121), 20K (R119, R134), 22K (R112), 100K (R117), 1M (R132), 2.2M (R114), 10M VR25000001005JA100 (R113)

audio-in (17):
- capacitor 100pF C315C101G1G5TA (C9, C14); 110pF C320C111F3G5TA (C11, C16); 160pF C326C161FAG5TA (C12, C17); .047uF FG16C0G1H473JNT00 (C10, C15); .1uF K104K15X7RF53L2 (C19, C21), all on C_Disc_D5.0mm_W2.5mm_P2.50mm
- capacitor 10uF ECA-1VM100 CP_Radial_D5.0mm_P2.00mm (C20, C22)
- capacitor 10uF UES1H100MPM C_Radial_D8.0mm_H11.5mm_P3.50mm (C13, C18)
- connector TSW-103-07-G-S PinHeader_1x03_P2.54mm_Vertical (J8, J9)
- opamp TLC2272ACP DIP-8_W7.62mm (U4, U5)
- potentiometer 10K linear PT6KV-103A2020 Potentiometer_Runtron_RM-065_Vertical (RV1, RV2)
- resistor lines on DIN0207: 1K (R11, R20), 2.2K (R18, R27), 15K (R17, R26), 22K (R16, R25), 1M (R14, R15, R19, R23, R24, R28), 1.5M (R13, R22), 22M VR25000002205JA100 (R12, R21)

audio-out (15):
- capacitor 220pF K221J15C0GH5TL2 (C25, C29) and .1uF K104K15X7RF53L2 (C31, C33), both on C_Disc_D5.0mm_W2.5mm_P2.50mm
- capacitor 10uF ECA-1VM100 CP_Radial_D5.0mm_P2.00mm (C32, C34, C35)
- capacitor 10uF UES1H100MPM C_Radial_D8.0mm_H11.5mm_P3.50mm (C23, C24, C27, C28)
- capacitor 22uF UPJ1V220MDD CP_Radial_D5.0mm_P2.00mm (C26, C30)
- connector TSW-103-07-G-S PinHeader_1x03_P2.54mm_Vertical (J10, J11)
- opamp TLC2272ACP DIP-8_W7.62mm (U6, U7)
- potentiometer 20K linear PT6KV-203A2020 Potentiometer_Runtron_RM-065_Vertical (RV3, RV4)
- resistor lines on DIN0207: 100R (R35, R43), 20K (R30, R38), 24K (R46), 33K (R45), 36K (R31, R39), 100K (R34, R36, R42, R44), 1M (R29, R32, R33, R37, R40, R41)

bypass (6):
- diode 1N4148-TAP D_DO-35_SOD27_P7.62mm_Horizontal (D3, D5)
- diode 1N5242B D_DO-35_SOD27_P7.62mm_Horizontal (D4, D6)
- ic G6K-2P-Y-DC3 Relay_DPDT_Omron_G6K-2P-Y (K1, K2)
- ic TN0702N3-G TO-92_Inline (Q1)
- resistor 3.9K MFR-25FBF52-3K9 (R9)
- resistor 15K MFR-25FBF52-15K (R10)

The exact line keys are in each board's BOM.md and in `make bom`'s output.

Excluded on every board: J38 (ESQ-114-14-G-D) and J39 (ESQ-132-14-G-D).

Nothing to buy (bare test pads, TestPoint_THTPad_D2.0mm_Drill1.0mm):
- power: TP1-TP9
- seed: TP14, TP15
- audio-in: TP16-TP19
- audio-out: TP20-TP23
- io, bypass: none

6. Accounting check

A scratch script loaded each board's network and DESIGNATORS and checked that every model part's designator appears in exactly one place (a line, an excluded line, or nothing-to-buy), and that nothing reported is outside the model. All six boards pass:

| Board | Parts | Lines | Excluded | Unchosen | Nothing to buy |
|---|---|---|---|---|---|
| power | 36 | 14 | 2 | 12 | 9 |
| seed | 6 | 3 | 2 | 1 | 2 |
| io | 44 | 29 | 2 | 27 | 0 |
| audio-in | 44 | 19 | 2 | 17 | 4 |
| audio-out | 43 | 17 | 2 | 15 | 4 |
| bypass | 11 | 8 | 2 | 6 | 0 |

7. make output

- `make -C boards/h7-seed-stack-<board> bom` runs on each of the six. Each writes BOM.md and exits 1, with "N line(s) with no part chosen" (the counts above).
  - The boards with sockets also report their socket ids as unknown catalog ids.
  - Upload files are withheld, as Task 5 intends.
- `make -C boards/h7-seed-stack-set bom` runs and exits 1: "The set is incomplete until every member is." It writes BOM.md and withholds the upload files.
- `make -C boards/h7-seed-stack-set check` exits 0: "BOM.md and upload files are current."
- `bun run typecheck` passes.
- `bun run test`: 4641 pass, 6 skip, 3 fail. That matches the brief's baseline; the three failures are print-pdf, bench-isolation and the controls round-trip.
- Both freeze guards exit 0.

8. Files changed

Added:
- circuits/h7-seed-stack/bom/conditions.ts, power.ts, seed.ts, io.ts, audio-in.ts, audio-out.ts, bypass.ts
- boards/h7-seed-stack-{power,seed,io,audio-in,audio-out,bypass}/bom.json and BOM.md
- boards/h7-seed-stack-set/bom-set.json, Makefile, BOM.md

Modified: boards/h7-seed-stack-{power,seed,io,audio-in,audio-out,bypass}/perfboard.json (added `"bomConditions"`).

No test was added: these are data modules, exercised by `make bom`.

9. Concerns

1. **audio_out_r_s (R35, R43) rests on a judgement.** TI publishes no maximum short-circuit current for the TLC2272. I took 30 mA, twice the top of the typical curves' axes. If the real short-circuit current can exceed 35.4 mA, a 1/4 W part is not enough for a sustained output short with signal present. A reviewer or the owner should weigh this. It could be settled by a bench measurement, or by accepting that a sustained output short is outside the design.
2. **io_r_rb (R128) assumes a MIDI-compliant remote transmitter.** A zero-resistance 5.25 V source on the MIDI IN tip would ask for 0.2506 W, just over 1/4 W.
3. **The basis texts are not quoted from the datasheets.** Bounds in the 3.3 V domain use 3.399 V for the R-78E branches and 3.513 V for VREF_A and Seed-driven logic. For the 0 ohm links the figure dissipates 0 W whatever it is; it is there for whoever checks the chosen jumper's current rating.
4. **Every board declares 12.6 V as its highest rail, including io and seed,** because the bus carries VA_PROTO and VIN_MOD to every board. That is conservative: every capacitor needs 16 V, and every unbounded resistor is rated over 12.6 V.
5. **A pcb board's `make check` does not run the BOM check hook.** make/board.mk's pcb branch runs only netlist-agrees, pcb-circuit and pcb-test, and `checkBoardBom` is reached only from tools/perfboard/check.ts, which is the VeroRoute boards' path. So a stale BOM.md or an unknown catalog id on the six stack boards is not caught by their `make check`. Only the set's `make check` compares the set's own BOM.md. This bears on Review Focus 5 and was not in this task's scope to change.
6. **Bound figures are computed in code.** They come from imported supply figures and the io block's MIDI_VALUES, so they track the model. Two exceptions are hardcoded with their source cited: the LED (100 ohm) and pull-up (10 kOhm, count 8) values, from blocks/panel.ts, which exports no constant for them.


Fix round 1 (review task-6-review.md): commit 40623c53, on 8793e932, pushed

Status: BLOCKED-for-owner on two parts. Both bounds now state the honest worst case, and the fix work is done.

A. I1: io_r_rc (R127, 10 ohm) is BLOCKED for the owner.

- **Scenario.** This board's MIDI OUT is patched into another CA-033 3.3 V MIDI OUT, tip to tip.
  - The remote's pin 5 idles high from its UART buffer through its own RC 10 ohm (CA-033 p. 2 Figure 1, the value blocks/io.ts cites for this board's RC).
  - That current goes into this board's tip and RC 10 ohm to GND.
- **Judgements.**
  - The remote's supply is taken at 3.3 V + 5 % = 3.465 V.
  - Its buffer is taken as ideal: CA-033 fixes the series resistor, not the buffer's output resistance.
- **Arithmetic.** 3.465 / (10 + 10) = 0.1733 A. 0.1733^2 x 10 = 0.300 W, doubled to 0.600 W, which is over 1/4 W. A 1/2 W part would not be enough either.
- **What happens now.** The bound states this figure, so the tool refuses the io board and the set (output below).
- **The owner's options.**
  - fit a part rated at least 0.6 W on R127; or
  - rule the out-to-out mis-patch outside the design, with his words in the basis. The platform's own analysis, power.md:460, covers only cable shorts.
- **The board's own worst fault** (ring shorted to tip) is 80 mA, 0.064 W.

io_r_rb (R128) was rechecked against the same transmitter. 3.465 / (32.5 + 10 + 220) = 13.2 mA. That is inside its existing 20 mA bound (5.25 V through 262.5 ohm, 0.088 W, doubled 0.176 W), and docs/h7-seed-prototype/decisions.md:1199 puts a CA-033 3.3 V sender at 6.12 to 10.5 mA. The bound is unchanged; the basis now says this.

Also corrected, found while reading decisions.md:
- io_r_txs (R120) now takes the Seed GPIO's VDD maximum of 3.6 V (`SEED_GPIO.vddMaxV`, circuits/h7-seed-bench/panel-io-figures.ts), the figure `midiTxSeries` uses. It previously took 3.513 V. That gives 0.013 W.
- io.ts's module comment now names the single remote-transmitter judgement and the block.

B. C1 text: audio_out_r_s (R35, R43) is BLOCKED for the owner, and its value is unchanged.

- The module comment, the constant's comment and the basis now cite SLOS190H p. 5 section 6.1: output current IO +/-50 mA, absolute maximum.
- They also correct Fig. 20's axis to 16 mA (Fig. 21: 15 mA).
- They state that at 50 mA r_s takes 0.25 W, 0.5 W after doubling, over 1/4 W.
- The bound is still 30 mA, held for the owner's ruling, and the text says so.

C. A pcb board's make check now runs its parts-list check (controller ruling on concern 5).

What changed:
- tools/cli/perfboard-bom-verb.ts: on a board, `bom --check` now runs `checkBoardBom` instead of refusing.
  - With no bom.json it exits 0: "no bom.json, so there is no parts list to check".
  - When current it exits 0: "BOM.md and upload files are current".
  - Otherwise it prints "FAIL <perfboard.json>: parts list (bom.json)" with the report and exits 1.
  - It writes nothing in any case. A set directory behaves as before.
- make/board.mk: the pcb branch's `check` gains a `pcb-bom` prerequisite, which runs `bun "$(CLI)" bom --check -C "$(CURDIR)"`.
  - The perfboard branch's `pcb-bom` refuses, the same way its `pcb-test` does.
  - `pcb-bom` is added to .PHONY.
- TOOLING.md ("Board kinds") and the make/perfboard.mk header describe it.

Tests:
- tests/cli/perfboard-bom-verb.test.ts: the old "refuses on a board" test is replaced by two tests.
  - Fresh passes, a stale BOM.md fails naming the board, and nothing is written or removed.
  - No bom.json passes, untouched (no writes, no removes).
- tests/bom/pcb-bom-mk.test.ts, new, using `make -n` on a scratch board:
  - a pcb board's `check` runs `bom --check`;
  - a perfboard board's `check` runs `perfboard.ts check` and not `bom --check`.
  - Each takes about 0.5 s.

Commands and output:
- `bun test tests/cli/perfboard-bom-verb.test.ts`: 10 pass.
- `bun test tests/bom/pcb-bom-mk.test.ts`: 2 pass.
- `bun test ./integration/perfboard/board-kind-make.test.ts`: 4 pass.
- `bun run typecheck`: passes.
- `bun run test`: 4644 pass, 6 skip, 3 fail. That is 3 more passes (the new tests); the failures are the same three known ones (print-pdf, bench-isolation, controls round-trip).
- Both freeze guards exit 0.

`make -C boards/h7-seed-stack-<board> check` on the six boards. Each now runs pcb-bom:

| Board | Exit | Result |
|---|---|---|
| seed | 0 | "BOM.md and upload files are current." |
| bypass | 0 | "BOM.md and upload files are current." |
| power | 2 | `bom.json names catalog id "socket-dip8-open-frame-tin-7.62mm", which does not exist in parts/.` |
| audio-in | 2 | same, socket-dip8 |
| audio-out | 2 | same, socket-dip8 |
| io | 2 | refuses: the io_r_rc bound, the tool's own message quoting the basis (section A) |

- For power, audio-in and audio-out, no staleness line is reported, so their committed BOM.md matches a fresh rendering.
- The unknown-id failure is checkBoardBom's existing rule, the same one a perfboard board's check applies. It clears when Task 7 creates the socket catalog entries.
- The incompleteness itself does not fail the check.
- The io failure clears when the owner rules.

`make -C boards/h7-seed-stack-io bom` and `make -C boards/h7-seed-stack-set bom` now fail with "FAIL ... resistor "io_r_rc" (10 ohms), bounded at at most 0.17325 A through it, dissipates up to 0.3 W, which requiredResistorWatts doubles to 0.6 W - above the 0.25 W ...". So the committed io BOM.md and set BOM.md are the ones from 8793e932 and cannot be regenerated until the owner rules.

Housekeeping: running `make check` locally rewrote the six tests/fixtures/h7-seed-stack-*.net files. Only the export date and tool-version lines changed. I reverted them and did not commit them.

Not addressed (Minor, not in this round's brief): M1 (VBUS 5.50 vs 5.555 V), M2 (a note on the 16 V capacitor figure), M3 (raBound's return type), M4 (RA at nominal versus -1 %).
