Task 8 report: the pedal's digital and controls group (codec_sup, codec, sai_iso, expr_ref, controls_a, controls_b, fsw_led, usb, midi_i2c)

Status: DONE_WITH_CONCERNS (concerns at the end). Every block is modelled and tested. Nothing the sources name is invented; what is left out is listed with its open row.

Injected instructions vs disk: the injected CLAUDE.md agrees with the file on disk at HEAD for the passages used here (the schematic generator is deleted; TOOLING.md's loop draws). No drawing was rendered in this task.

## Commits (branch feature/digital-pedal-platform, each pushed)

- e95a80f: rulings (CR-PEDAL-DIGITAL-READINGS) and model helpers.
- 43e19cb: codec_sup.
- 102d2cf: codec, plus the default-population check (pedal/population.ts).
- fa2a903: sai_iso.
- 8a23094: expr_ref, plus the value formatter widened to 10M.
- 0ac1e1a: controls_a and controls_b, plus the board's variant-exemption checks.
- a727070: fsw_led.
- d4c9e35: usb.
- 82ddd96: midi_i2c, plus the board's group checks and UNDRAWN_CONNECTOR_NETS.
- 6b7c378: open-items narrowed.

## Files

Created:
- circuits/h7-platform/pedal/{codec-sup,codec,sai-iso,expr-ref,controls,fsw-led,usb,midi-i2c,population}.ts
- tests/circuits/h7-pedal-{codec-sup,codec,population,sai-iso,expr-ref,controls,fsw-led,usb,midi-i2c}.test.ts

Modified:
- circuits/h7-platform/pedal/build.ts
- circuits/h7-platform/pedal-board.ts
- circuits/h7-platform/pedal-parts.ts (SN74LVC3G34.symbolPins)
- tests/circuits/h7-pedal.test.ts
- lib/kicad/value-notation.ts and tests/kicad/value-notation.test.ts
- docs/h7-platform/decisions.md
- docs/h7-platform/open-items.md

Block files are 50 to 170 lines each. pedal-board.ts is 194 lines and h7-pedal.test.ts 323. No `any`, no `as` casts, no ts-ignore.

## Parts per block

Each part's provenance cites its lines. Each test expectation quotes the text its cited line must contain (h7-pedal-expect.ts).

`chk` is schematic-checklist.md. `dec` is decisions.md; `dec:2196` to `dec:2211` are the bullets of CR-PEDAL-DIGITAL-READINGS.

### codec_sup (B6), 11 parts

Ports: 5V_A_CODEC, 3V3_CODEC, CODEC_RST_N, PF_TRIP, XO_OUT, GND.

- **U_CVDD**, TPS7A2433DBVR:
  - Pins 1 IN = 5V_A_CODEC, 2 GND, 3 EN = 5V_A_CODEC, 4 NC, 5 OUT = 3V3_CODEC.
  - Sources: analog:387; parts:98.
  - EN and pin 4 come from the data sheet (dec:2196, dec:2197).
- **C_CVDDIN and C_CVDDOUT**, 1 uF CL10B105KO8NNNC (analog:387; parts:99).
- **D_CVCL**, PMEG4005AEA,115: anode on 3V3_CODEC, cathode on 5V_A_CODEC (analog:401; parts:100).
- **R_CBLD**, 3.60 k 0603WAF3601T5E, to GND (analog:401; parts:101).
- **U_XO**, part constant `SG_210STF` (`circuits/h7-platform/pedal-parts.ts`): MPN X1G0041710019, the Epson SG-210STF 12.288000 MHz L; symbol `Oscillator:SG-5032CAN`, Epson's same-pinout part, standing in by CR-PEDAL-SYMBOL-SG-210STF (the SG-210STF's own stock symbol spells pin 4 "Vcc"). (Corrected in fix round 1; it read only "drawn with the SG-5032CAN stand-in".)
  - Pins 1 ST = 3V3_CODEC, 2 GND, 3 OUT = XO_OUT, 4 VCC.
  - Sources: analog:374, :383; parts:97.
- **C_XO**, 100 nF GRM188R71H104KA93D (analog:374; parts:104).
- **U_CRST**, TLV803EA29DBZR: pins 1 GND, 2 RESET = CODEC_RST_N, 3 VDD = 3V3_CODEC (analog:407; parts:102).
- **C_CRST**, 100 nF (analog:407; parts:104).
- **R_CRST**, 4.70 k 0603WAF4701T5E, from CODEC_RST_N to 3V3_CODEC (analog:63; parts:103).
- **Q_PFR**, AO3400A: gate PF_TRIP, source GND, drain CODEC_RST_N (analog:63; source from dec:2198).
- Not modelled: R_RST_PD (CR-PEDAL-POPULATION, analog:63/:411).

### codec (B7), 13 parts

Ports: 5V_A_CODEC, 3V3_CODEC, CODEC_RST_N, XO_OUT, BCK_CODEC, LRCK_CODEC, DOUT_CODEC, DIN_CODEC, VINL, VINR, VOUTL+, VOUTL-, VOUTR+, VOUTR-, GND.

**U_CODEC**, PCM3060PWR, all 28 pins:

| Pins | Net | Source |
| --- | --- | --- |
| 24 VCC | 5V_A_CODEC | chk:88; power:489 |
| 7 VDD | 3V3_CODEC | analog:370 |
| 8, 16, 22, 23 | GND | chk:93 |
| 15 RST | CODEC_RST_N | chk:94 |
| 27 IFMD | 3V3_CODEC | chk:99 |
| 6, 9 SCKI | XO_OUT | chk:106 |
| 5, 10 BCK | BCK_PIN, the pins joined | chk:106 |
| 4, 11 LRCK | LRCK_PIN, the pins joined | chk:106 |
| 3 DOUT | DOUT_PIN | chk:106 |
| 12 DIN | DIN_CODEC | chk:106 |
| 13, 14 ZERO | NC | chk:106 |
| 17 to 20 | the VOUT nets | chk:110 |
| 25, 26 | VINL, VINR | chk:110 |
| 1 | CODEC_FMT | chk:103 |
| 2 | CODEC_DEMP | chk:104 |
| 21 | CODEC_VCOM | chk:92 |
| 28 | CODEC_MODE | chk:98 |

Its other parts:
- **Decoupling**: 100 nF + 10 uF on each of VCC, VDD and VCOM, to GND (chk:88, :92). No MPN; parts.md has none (G245).
- **R_MODE** 220 k to GND (chk:98); **R_FMT** 4.7 k to 3V3_CODEC (chk:103); **R_DEMP** 4.7 k to GND (chk:104). The values are read from PCM3060_VALUES.
- **R_BCK, R_LRCK, R_DOUT**, 33 ohm, from the pin nets to BCK_CODEC, LRCK_CODEC and DOUT_CODEC (analog:486; dec:2203).

Not modelled (CR-PEDAL-POPULATION): the MODE 0 ohm (chk:98), the DEMP pull-up (chk:104), and the two I2C links (chk:105). The module comment names each one and its line.

### sai_iso (B8), 11 parts

Ports: 3V3_D, 3V3_CODEC, BCK_CODEC, LRCK_CODEC, DOUT_CODEC, DIN_CODEC, CODEC_DOUT, CODEC_DIN, CODEC_LRCK, CODEC_BCK, GND.

- **U_ISO_M**, SN74LVC3G34DCTR, with four model units (arch:255; parts:115; dec:2200 and dec:2201):

  | Unit | A (input) | Y (output) |
  | --- | --- | --- |
  | 1 | DOUT_CODEC | ISO_DOUT |
  | 2 | LRCK_CODEC | ISO_LRCK |
  | 3 | BCK_CODEC | ISO_BCK |
  | power | GND = GND | VCC = 3V3_D |

- **47 k biases**: three to GND, one on each U_ISO_M input (arch:255; oi:45).
- **470 ohm series resistors**: three, from each ISO_* output to CODEC_DOUT, CODEC_LRCK and CODEC_BCK (arch:255; R-10; oi:45).
- **U_ISO_C**, SN74LVC1G34DBVR: pins 1 NC, 2 A = CODEC_DIN, 3 GND, 4 Y = DIN_CODEC, 5 VCC = 3V3_CODEC (arch:256; parts:116).
- **R_BIAS_DIN**, 47 k from CODEC_DIN to GND (arch:256; dec:2202).
- **C_ISO_M** (on 3V3_D) and **C_ISO_C** (on 3V3_CODEC), 100 nF each. The values are read from LOGIC_DECOUPLING.

### expr_ref (B13), 23 parts

Ports: VREF_A, EXPR_TIP, HW_REV, EXPR_DETECT, GND.

- **J_EXP**, NMJ6HCD2 (`switch`): T = EXP_TIP_J, R = EXP_RING, S = GND, RN = EXP_RN, TN and SN NC. Contacts: with no plug, R touches RN; with a plug in, none. Sources: chk:197; analog:340; dec:2204.
- **Two PESD12VL1BA**: pin 1 on the tip or ring line, pin 2 on GND (chk:201; dec:2206).
- **U_REFBLK**, LM66100DCKR: pins 1 VREF_A, 2 GND, 3 REF_CE, 4 GND, 5 GND, 6 REF_OUT (analog:307-314; parts:109).
- **Q_REFEN**, 2N7002: gate REF_ENG, source GND, drain REF_CE (analog:309-310).
- **R_ENG**, 100 k from VREF_A to REF_ENG.
- **R_CE**, 100 k from REF_OUT to REF_CE (analog:308, :320).
- **D_RCLAMP**: cathode REF_OUT, anode GND (analog:310).
- **R_REF**, 3.30 k 1206W4F3301T5E, from REF_OUT to EXP_RING.
- **C_RING**, 100 nF (analog:331).
- **The tip chain** (chk:196; analog:311, :335, :339):
  - R_TIP 22.0 k;
  - C_TIP 1 nF and R_TIP_PD 10 M to GND;
  - R_EXPIN 2.2 M;
  - U_EXP, MCP6001, a follower on VREF_A, with 100 nF at VDD (dec:2207);
  - R_EXP_OUT 1.00 k to EXPR_TIP, then C_EXP_OUT 100 nF to GND.
- **Plug detect**: R_DET 1 k from EXP_RN to EXPR_DETECT, and R_DET_PD 100 k from the pin to GND (analog:340; dec:2205).
- **HW_REV**: R_HWREV_TOP 20.0 k, R_HWREV_BOTTOM 2.49 k and C_HWREV 100 nF, read from HW_REV_STRAP (analog:347, :351; CR-PEDAL-HW-REV).

### controls_a and controls_b (B14), 18 parts each

Ports: VREF_A, 3V3_D, POS1 to POS3 or POS4 to POS6, GND.

Per position n, as CR-PEDAL-CONTROL-NODE draws it (`controlPositionNets`, CONTROL_POSITION):
- **RV_POSn**, RV16AF-41 B10K, linear: ccw GND, wiper POSn_NODE, cw VREF_A.
- **R_PUn**, 10.0 k from 3V3_D to the node.
- **SW_BTNn**, TC-6610: from the node to POSn_BTN.
- **R_BTNn**, 1.00 k from POSn_BTN to GND.
- **R_POSn**, 10.0 k from the node to POSn.
- **C_POSn**, 100 nF from POSn to GND.

Sources: analog:364; power:417; mech:300; parts:131, :132; dec:1977-1980. The ids come from VARIANT_POSITIONS, and an id missing from that list throws.

### fsw_led (B15), 18 parts

Ports: 3V3_D, 3V3_P, FSW1, FSW2, LED1, LED2, GND.

Per footswitch n:
- **J_FSWn**: HEADER_2 from FOOTSWITCH_CONNECTION, pin 1 FSWn_SW, pin 2 GND.
- **R_FSW_PUn**, 10.0 k from 3V3_D to the node.
- **C_FSWn**, 100 nF from the node to GND.
- **R_FSWn**, 1.20 k 0603WAF1201T5E, from the node to FSWn.
- Sources: power:415; chk:183; parts:137; mech:398.

Per LED n:
- **LEDn**, WP7113ID: anode LEDn_A, cathode LEDn_K.
- **R_LEDn**, 100 ohm 0603WAF1000T5E, from 3V3_P to the anode.
- **Q_LEDn**, AO3400A: gate LEDn_G, source GND, drain on the cathode.
- **R_LEDn_G**, 100 ohm from LEDn to the gate.
- **R_LEDn_PD**, 10.0 k from the gate to GND.
- Sources: chk:187; power:458; parts:135-136; CR-PEDAL-LED-MOSFET; dec:2208.

### usb (B16), 13 parts, the carrier's ids and nets

Ports: 3V3_D, USB_VBUS_SENSE, USB_EN_N, USB_DM, USB_DP, GND.

- **J_USB**, the stock 16P receptacle: SBU pins NC, SH on USB_SHIELD.
- **R_CC1 and R_CC2**, 5.1 k (chk:207).
- **R_SHLD** 1 M and **C_SHLD** 4.7 nF (chk:214).
- **U_ESD**, USBLC6-2SC6 (chk:213; parts:146), with **C_VBUS** 100 nF.
- **U_USBSW**, TS3USB221RSER: S on GND, port 2 NC (arch:258; CR-PEDAL-USBSW).
- **R_USBEN**, 10.0 k.
- **C_USBSW**, 100 nF.
- **R_VBUS_TOP and R_VBUS_BOT**, 12.0 k over 20.0 k (arch:257).
- **C_VBUS_SENSE**, 100 nF (CR-PEDAL-VBUS-SENSE-CAP).

The test compares every part with the carrier model's part of the same id: kind, parameters, part and every pin's net. They are identical.

### midi_i2c (B17), 14 parts

Ports: 3V3_D, 3V3_P, MIDI_UART_TX, MIDI_UART_RX, EXP_I2C_SCL, EXP_I2C_SDA, MIDI_PIN4, MIDI_PIN5, GND.

- **U_MIDIDRV**, SN74LVC1G07DBVR: pins 1 NC, 2 MIDI_UART_TX, 3 GND, 4 Y = MIDI_GATE, 5 3V3_D.
- **C_MIDIDRV**, 100 nF.
- **R_TXPU**, 18.0 k from MIDI_UART_TX to 3V3_D (R-28).
- **Q_MIDI**, AO3401A: gate MIDI_GATE, source 3V3_P, drain MIDI_DRAIN.
- **R_MGP**, 160 ohm from MIDI_GATE to 3V3_P.
- **RA**, four 130 ohm from MIDI_DRAIN to MIDI_PIN4.
- **RC**, 10 ohm from MIDI_PIN5 to GND.
- **J_MIDI**: the not-fitted header, pins from NOT_FITTED_CONNECTORS.
- **R_SCL_PU and R_SDA_PU_EXP**, 2.40 k 0603WAF2401T5E, to 3V3_D.
- **TP_3V3_D**.
- Sources: power:460, :413; parts:138-144; chk:217; dec:1022, :2052-2056, :2210.

## Left out, and why

Each item below is named in its block's module comment with its open row.

- **R_RST_PD**: CR-PEDAL-POPULATION class 1.
- **CODEC-06's MODE 0 ohm, CODEC-09's DEMP pull-up, and CODEC-10's two links**: CR-PEDAL-POPULATION class 1.
- **The MIDI OUT loop's connector and the CA-033 ferrites**: no source names them. Open row MIDI-OUT-CONNECTOR; CR-PEDAL-MIDI.
- **The MIDI IN receiver and its network**: the open row is MIDI-IN-RECEIVER-STOCK, and the governing ruling is CR-PEDAL-MIDI. As a result, MIDI_UART_RX reaches only its socket pad and the header's pin 3.
- **An I2C expansion connector**: open row I2C-EXPANSION-CONNECTOR; CR-PEDAL-I2C-EXPANSION.
- **No placeholder was modelled.**

## Rulings written (decisions.md)

**CR-PEDAL-DIGITAL-READINGS** is new, at lines 2190-2214, appended after the last CR-PEDAL entry with nothing inserted above it.
- It is labelled "Controller ruling (the owner may override)", and it is drafted for the controller to adopt or strike.
- Each choice has its cost if wrong.

One bullet per choice:
- **2196**: U_CVDD's EN is tied to IN, from the data sheet (fetched; see below).
- **2197**: U_CVDD's pin 4 is left open.
- **2198**: Q_PFR's source is on GND, read from analog:411.
- **2199**: decoupling capacitors placed "at" a supply go from that rail to GND.
- **2200**: U_ISO_M's gate order is arch:255's listed order: DOUT, LRCK, BCK.
- **2201**: U_ISO_M's supply is a fourth model unit, `power`.
  - Reason: an `ic` takes no package pins.
  - SN74LVC3G34.symbolPins keys GND and VCC under `power`, where they were under `package`.
  - The symbol is unchanged, and h7-pedal-parts' per-unit test still passes.
- **2202**: every 47 k bias goes to GND. U_ISO_C's bias is read from arch:256's "static low".
- **2203**: the 33 ohm resistors sit at the codec pins, one per signal, after BCK1/BCK2 and LRCK1/LRCK2 are joined. This also names the pin and strap nets.
- **2204**: the expression jack's pins and contacts. TN and SN are not connected.
- **2205**: EXPR_DETECT's 100 k goes at the pin, after the 1 k.
- **2206**: each PESD has pin 1 on the line and pin 2 on GND.
- **2207**: U_EXP is a follower, and its output filter's order is ruled.
- **2208**: the LED gate pull-down sits on the gate, from R-13's formula.
- **2209**: the USB path takes the carrier's ids and private net names.
- **2210**: the 3V3_D test pad goes on the midi_i2c page.
- **2211**: MIDI_PIN4 and MIDI_PIN5 are ports of the block and the board (UNDRAWN_CONNECTOR_NETS).
  - This amends CR-PEDAL-MIDI and CR-PEDAL-NETS, written in this entry rather than inserted into theirs.

Control bytes in decisions.md after the edit: 0, counted.

## Data sheet fetched

- **Document:** TI SBVS386E (TPS7A24), "SBVS386E – AUGUST 2019 – REVISED SEPTEMBER 2022".
- **URL and fetch:** https://www.ti.com/lit/ds/symlink/tps7a24.pdf, fetched 2026-11-13 with curl and read with pdftotext. It sits in the scratchpad only; it is not committed.
- **p. 3, Table 5-1:**
  - EN: "Do not float this pin. If not used, connect EN to IN."
  - NC: "No internal connection. ... This pin can be floated but the device has better thermal performance with this pin tied to GND."
- **p. 11, section 7.3.1:** "If independent control of the output voltage is not needed, connect the enable pin to the input of the device."

## SHARED_NETS

- **Corrections: none.** Every list in pedal/nets.ts held against the built blocks.
- **New board test** (h7-pedal.test.ts) checks:
  - the group is built;
  - the lists for 3V3_D, VREF_A, 3V3_CODEC, 5V_A_CODEC and PF_TRIP;
  - (existing test, over the whole board) every shared net reaches exactly its built listed blocks.
- **SOCKET_ONLY_NETS** is down to SPARE1-5 and RELAY_EN, which waits for Task 10.
- **AWAITING_NETS:**
  - 5V_A_CODEC was removed.
  - It now holds VINL, VINR, VOUTL+, VOUTL-, VOUTR+ and VOUTR-, which wait for adc_drv and out in Task 10.
  - XO_OUT and the four *_CODEC SAI nets passed through it between commits.
- **New list, UNDRAWN_CONNECTOR_NETS:**
  - It holds MIDI_PIN4 and MIDI_PIN5.
  - These are board ports for good, until a source names the connector.
  - The board test checks that they are exactly CR-PEDAL-MIDI's loopNets and are reached only by midi_i2c.
  - The root-port test now expects SOCKET_ONLY + AWAITING + UNDRAWN.

## The default-population check (circuits/h7-platform/pedal/population.ts)

The signature is `checkDefaultPopulation(n: Network): string[]`, which equals `populationFindings(n, VARIANT_PART_IDS)`. It finds the one PCM3060 by MPN, so it works on the board and on the codec block alone.

Its rules:
- **MODE (pin 28)** meets exactly one part: the 220 k, whose other end is pin 8's net (DGND).
- **DEMP (pin 2)** has the 4.7 k pull-down to DGND, and no resistor from it to pin 7's net (VDD).
- **Pins 1 and 2**: no component joins either to EXP_I2C_SCL or EXP_I2C_SDA, and neither pin sits on those nets.
- **NOT_FITTED_PARTS ids:** no component carries one, after its block prefix is stripped.
- **Both fits:**
  - On a pot's wiper node, a push button or a resistor to 3V3_D is a "both fits" finding.
  - A finding is exempt only if both of its parts are in the exemption list. That list is VARIANT_PART_IDS, imported, and nothing else.

Its results, in tests/circuits/h7-pedal-population.test.ts (11 tests):
- `h7Pedal()` has no findings, and neither does the codec block alone.
- Each of the three brief-required controls is a test-only copy of the codec block with one change, and each is rejected:
  - a 0 ohm from CODEC_MODE to GND;
  - a 4.7 k from CODEC_DEMP to 3V3_CODEC;
  - a 0 ohm from CODEC_FMT (pin 1) to EXP_I2C_SCL.
- Extra controls:
  - removing the 220 k is rejected;
  - each NOT_FITTED_PARTS id, added as a part, is rejected.
- Exemption controls:
  - With no exemption, the board reports 12 findings: the pot against the button, and the pot against the pull-up, at each of the six positions.
  - VARIANT_PART_IDS less "sw_btn4" leaves exactly that finding.
  - A pot and a button outside the variant ids (on the codec block) are rejected.

## Open items

Edited in place: no line added, because tests cite rows by line number. Control bytes: 0.

- **INTERFACE-PARTS-TO-MODEL** (oi:45) is narrowed.
  - Modelled on the pedal: the SAI isolation, the 33 ohm, the LED gate pull-downs, and the USB switch with its divider.
  - Still to model: the relay gate's 15.0 k and its 3.9 k, which go in jacks_byp.
  - No figure is re-derived.
  - Status: "open — the pedal's parts modelled except the relay gate's; no figure re-derived".
  - The phrases the sai_iso test reads from the row are kept.
- **PEDAL-POWER-PARTS-TO-MODEL** (oi:62).
  - The digital group's parts move to "Also modelled".
  - Still to model: Q_PFG, the coil parts and the CA-033 ferrites.
  - Status: no rating re-derived.
- **PEDAL-ANALOG-PARTS-TO-MODEL** (oi:83).
  - Newly modelled: the expression and codec-domain parts.
  - Still to model: the analog stages.
  - Status: "open — expression and codec-domain parts modelled; analog stages not; nothing re-derived".
- **No quantity row closed.** VBUS-HOTPLUG, MIDI-OUT-CONNECTOR, MIDI-IN-RECEIVER-STOCK and I2C-EXPANSION-CONNECTOR are untouched and stay open.

## TDD evidence

**RED.** All nine test files and the board-test changes were written before any block. `bun test tests/circuits/h7-pedal` gave 65 pass, 10 fail:
- Nine of the failures were "Cannot find module '../../circuits/h7-platform/pedal/<block>.ts'", for codec-sup, codec (twice: codec and population), sai-iso, expr-ref, controls, fsw-led, usb and midi-i2c.
- The tenth was h7-pedal.test.ts: "SyntaxError: Export named 'UNDRAWN_CONNECTOR_NETS' not found".

To keep each commit green, two pieces of test were held back and landed with the blocks they need:
- the board-test changes, until midi_i2c;
- the population test's two board-variant tests, until controls.

**GREEN at each commit:**

| Commit | Block tests | Board test |
| --- | --- | --- |
| codec_sup | 2/2 | 31 |
| codec + population | 13 | 40 total with board |
| sai_iso | 3/3 | 45 with board and parts |
| expr_ref | 4/4 | 33 with board |
| controls | 5/5 | 44 with board and population |
| fsw_led | 3/3 | 32 with board |
| usb | 4/4 | 33 with board |
| midi_i2c | 3/3 | all h7-pedal*: 134 pass, 0 fail |

**Failures that surfaced during GREEN, and their fixes:**
- **Two population-control message mismatches.** These were fixed in the finding wording. The checks themselves did not change.
- **10 M was refused** by lib/kicad/value-notation.ts, whose proven range ended below 10M.
  - The fix widens it to take 10M itself, with tests: 10M formats as "10M", and 10.5M is refused.
  - This was a deliberate edit with a test beside it, as the file's header requires.
- **VREF_A was left in SOCKET_ONLY_NETS** when expr_ref landed, and the board test caught it.

## Checks (after the last commit)

- **typecheck:** `bun run typecheck` is clean (`tsc --noEmit`).
- **make check:** `make -C boards/h7-pedal check` printed "built and validated, 219 components"; pcb-test 32 pass, 0 fail. The NOTICE about no sch/netlist pair prints as before.
- **Port verify.sh:** PEDALS_REPO=/Users/orion/work/pedals-work/digital-pedal-platform bash docs/superpowers/plans/2026-11-10-digital-pedal-platform-port-execution/verify.sh gave 17 PASS and no FAIL.
- **Module verify-root:** `bash draughting/pages/verify-root.sh drafted/h7-platform/h7-module` printed "every check passed".
- **Carrier page sha256:** c9355a88d72d589edccc457b3648e0141baf9f5cceb231adb94c3af69061d8f8, unchanged.
- **Drafted pages:** no file under drafted/ changed.
- **Full bun test:** run once after the last commit; result below.

- Full bun test, run once after 6b7c378: 3307 pass, 1 fail, 3308 tests across 310 files. The one failure is the pre-existing tests/stripboard/temp-scratch.test.ts, which flags only "schgen-trial/comparator-controls.test.ts: 1 unnamed site(s)".

## Concerns

1. **The default-population check's both-fits rule is my design.** The brief named the exemption, not the rule it exempts from.
   - The rule I chose: "a pot's wiper node also carrying a push button or a resistor to 3V3_D". architecture.md:230 says the two fits are prevented by their overlapping footprints, and this is that union's signature.
   - The exemption is exactly VARIANT_PART_IDS, and its controls show that.
   - A reviewer may want a different rule.
2. **SN74LVC3G34.symbolPins changed** from `package` to `power` for GND and VCC.
   - Why: the model's `ic` kind cannot take package pins.
   - Task 2's per-unit test and every lowering path pass with it. Task 9 draws U_ISO_M with four units.
   - The ruling is at dec:2201.
3. **lib/kicad/value-notation.ts was widened to include 10M.** It is shared by every board; existing callers are unaffected below 10M.
4. **UNDRAWN_CONNECTOR_NETS** makes MIDI_PIN4 and MIDI_PIN5 root ports.
   - On the root drawing (Task 11) they become hierarchical pins that go nowhere.
   - The root's ERC or the port-label check may need to be told they are deliberate. That is a drawing-side question I did not test.
5. **The expression jack's switch contacts are partly unverified.**
   - Pin letters: read from the installed KiCad symbol (`Connector_Audio:NMJ6HCD2` extends AudioJack3_Switch; pins T, R, S, TN, RN, SN).
   - Not checked: Neutrik's data sheet for which normal is which. I did not fetch it.
   - Modelled: only the R–RN contact the source states. TN and SN are NC.
6. **U_CVDD pin 4 is left open**, although the data sheet says thermal performance improves when it is tied to GND. This is the U_LDO precedent, and it is ruled.
7. **Every ruling in CR-PEDAL-DIGITAL-READINGS was drafted by me.** Each needs the controller to adopt or strike it.
8. **Capacitance on 3V3_D and VREF_A was noted, not checked.**
   - The direct capacitance is now 3 × 100 nF on 3V3_D (C_ISO_M, C_USBSW, C_MIDIDRV) and 100 nF on VREF_A (C_EXP).
   - Their limits are R-24's 10 uF and R-18's 4 uF.
   - No test sums them, and the quantity rows stay open.
9. **Pre-existing failures, not mine:**
   - tests/stripboard/temp-scratch.test.ts flags "schgen-trial/comparator-controls.test.ts: 1 unnamed site(s)".
   - make check at boards/pt2399-core was not run.


---

## Fix round 1 (review task-8-review.md: Important 1, Minors 1-8)

I1. population.ts: a network with no PCM3060 now returns the finding "no PCM3060 (MPN PCM3060PWR) in this network, so the codec's MODE, DEMP, I2C-link and reset rules could not run ...", in place of []. Control: the codec block with u_codec removed returns exactly that finding.

Minor 1. New rule: CODEC_RST_N (the codec's pin 15 net) meets no resistor to GND (analog.md:63, :411; R-53). Control: a 10 kohm "test_only_rst_pd" from CODEC_RST_N to GND on a copy of the codec block is rejected, naming the part and "RST (pin 15)".

Minor 2. The both-fits exemption is now pairs, by full id. `populationFindings(n, variants: VariantPosition[])` builds the exempt (pot, alternative) pairs from one VARIANT_POSITIONS entry at a time. On the board, both ids carry the prefix of the controls block holding that position (`CONTROL_BLOCK_POSITIONS`, newly exported from controls.ts and used by the two block builders). In a network with no blocks, the ids are bare. No prefix stripping is done for the exemption. `checkDefaultPopulation` passes VARIANT_POSITIONS; a test checks that its pot-fit and button-fit ids are exactly VARIANT_PART_IDS. New rule (arch:230's other half, no exemption): no pot wiper or push-button node meets a resistor to VREF_A. Controls, each failing as required:
- rv_pos1 added on POS4_NODE in controls_b reports rv_pos1 beside sw_btn4 (and beside r_pu4).
- A resistor "fsw_led_r_pu1" from 3V3_D to controls_a's rv_pos1 wiper node, placed in the fsw_led block, is reported.
- controls_a with r_pu1 pulled up to VREF_A is reported ("up to VREF_A").
- VARIANT_POSITIONS with sw_btn4 removed leaves exactly that finding (replaces the VARIANT_PART_IDS-less-one control).
Population test: 16 pass.

Minor 3. The BCK1/BCK2 and LRCK1/LRCK2 join now cites architecture.md:213 ("BCK1/BCK2 tied and LRCK1/LRCK2 tied"):
- in decisions.md:2203, edited in place, which says the only reading is where each join sits relative to its 33 ohm;
- in u_codec's provenance and module comment;
- in the codec test's expectation, which replaces the decisions.md:2203 cite for the join.

Minor 4. The Costs line (decisions.md:2212, edited in place) now has a clause for the `power` unit (renamed, or moved onto the package if `ic` ever takes package pins; no netlist change) and one for the U_EXP follower and its filter order.

Minor 5. The jack bullet (decisions.md:2204, edited in place) now says Neutrik's NMJ6HCD2 data sheet was not fetched. Which physical contact each of RN, TN and SN is stays open and binds at layout; EXP_RN, and so EXPR_DETECT, depend on it. New open-items row EXPR-JACK-CONTACT-MAP (open-items.md:130, appended at the end of the table, status "open — data sheet not fetched"). The insertion moved the conflict section down one line, so the one citation past it, TEST_PADS' `open-items.md:144` in pedal-rulings.ts, is now :145 (the same "Why neither is picked" line). No other code or test cites a line past 129.

Minor 6. `withMpn` is now one exported function in pedal/build.ts. The four copies (codec-sup, expr-ref, fsw-led, midi-i2c) are deleted, and so are the PartSpec imports left unused. The power-group blocks' copies (Task 6) were not touched.

Minor 7. codec.ts names its VDD net `"3V3_CODEC"` directly. The test still checks that IFMD (pin 27) equals PCM3060_VALUES.ifmd and pin 7's net.

Minor 8. The report's U_XO entry is corrected above: part constant SG_210STF, MPN X1G0041710019, symbol Oscillator:SG-5032CAN per CR-PEDAL-SYMBOL-SG-210STF.

Adoption: decisions.md:2213's Set by line now reads "Drafted by the Task 8 implementer; adopted by the controller after the Task 8 review."

All decisions.md edits were made within existing lines (line count unchanged; 0 control bytes). open-items.md: one row added at the table's end; 0 control bytes.

Checks:
- `bun test tests/circuits/h7-pedal`: 140 pass, 0 fail.
- h7-vdda-noise, h7-module and h7-carrier tests: 63 pass.
- typecheck: clean.
- `make -C boards/h7-pedal check`: 219 components, pcb-test 32 pass.
- Port verify.sh: 17 PASS.
- The full suite was not re-run this round.
