# h7 Seed prototype: decisions

Rulings for the through-hole Daisy Seed prototype (`circuits/h7-seed-prototype/`), under the spec
`docs/superpowers/specs/2026-12-01-h7-seed-tht-prototype-design.md` and its plan
`docs/superpowers/plans/2026-12-01-h7-seed-prototype-schematic.md`. This file is not
`docs/h7-platform/decisions.md`, which this prototype never edits.

Every entry below is a **Controller ruling (the owner may override)** unless it says otherwise.

## Part choices (plan Task 4)

Each part entry names the full-design part it replaces (the spec's "What is left to the builder":
*"Circuit values and through-hole substitutes, each named against the full-design part it
replaces"*), the data sheet it was read from (document number, revision, page, URL), the footprint
as found on disk under `/Applications/KiCad/KiCad.app/Contents/SharedSupport/footprints`, and one
orderable source. Sources were read with the repository's `parts` tool (`bun run parts lookup`,
Mouser Search API and Digi-Key Product Information API) on 2026-12-01; prices are the smallest
break on that day and will move. The parts are declared in `circuits/h7-seed-prototype/parts.ts`
and checked by `tests/circuits/h7-seed-prototype-parts.test.ts`, which reads each footprint file
and asserts it is through-hole.

Symbols are not chosen here: a symbol is checked pin for pin against its data sheet, which is the
work of the block that draws the part. (No block did; plan Task 10b set every symbol, CR-SEED-SYMBOLS below.)

### CR-SEED-OPAMP

Controller ruling (the owner may override).

- **Replaces:** OPA1688IDR (SOIC-8; U_VMID, U_IN, U_OUT, U_ADC; `docs/h7-platform/parts.md:105`),
  in the common stages and the Seed-side level stages.
- **Part:** Texas Instruments **TLC2272ACP**, dual, rail-to-rail output.
- **Data sheet:** TI SLOS190H (February 1997, revised March 2016),
  https://www.ti.com/lit/ds/symlink/tlc2272.pdf. p. 1 "Output Swing Includes Both Supply Rails";
  p. 5 section 6.1 supply voltage VDD+ 8 V, VDD− −8 V (absolute maximum), section 6.3 recommended
  supply ±2.2 V to ±8 V (4.4 V to 16 V single), common-mode input VDD− to VDD+ − 1.5 V; p. 31
  package option addendum, TLC2272ACP, PDIP (P), 8 pins.
- **Why:** the full design's OPA1688 has no through-hole package. The prototype runs from a 9-12 V
  adapter (contract S-1), inside the TLC2272's 16 V, and its output swings to both rails, which the
  stages near the supply need. The input is not rail-to-rail at the top (VDD+ − 1.5 V), so every
  stage biases its inputs at mid-rail, as the full design's stages do.
- **The supply margin is zero, and that is recorded (fix round 1, after review).** In SLOS190H the
  ±8 V supply (16 V single) is both the p. 5 section 6.1 absolute maximum and the p. 5 section 6.3
  recommended maximum: there is no headroom between where the part is specified and where it may
  be damaged. A 12 V adapter (contract S-1's top) minus a Schottky drop is inside it; anything that
  raises VA_PROTO past 16 V is outside the absolute maximum. **The full design's survival of 18 V DC
  continuously plus reverse polarity (`docs/h7-platform/power.md:68`, the owner's) is therefore not
  carried by this op-amp alone.** Task 5 must keep VA_PROTO under 16 V by a through-hole clamp or
  regulator it cites from a data sheet (CR-SEED-SUPPLIES); the op-amp choice is not changed.
- **Footprint:** `Package_DIP:DIP-8_W7.62mm` (8 through-hole pads).
- **Orderable:** Digi-Key 296-7109-5-ND (tube), 699 in stock, 5.35 USD at 1. Mouser
  595-TLC2272ACP listed 9 in stock.

### CR-SEED-EXPRESSION

Controller ruling (the owner may override).

- **Replaces:** MCP6001T-I/OT (U_EXP, SOT-23-5), PMEG4005AEA,115 (D_RCLAMP, SOD-323) and
  LM66100DCKR (U_REFBLK, an ideal diode in SC-70), `docs/h7-platform/parts.md:106`, `:109`,
  `:113`; `docs/h7-platform/analog.md:307-314`.
- **U_EXP → Microchip MCP6002-I/P**, the dual of the MCP6001's own family, one unit used.
  Data sheet Microchip DS20001733L (2002-2020),
  https://ww1.microchip.com/downloads/en/DeviceDoc/MCP6001-1R-1U-2-4-1-MHz-Low-Power-Op-Amp-DS20001733L.pdf:
  p. 1 "Rail-to-Rail Input/Output", MCP6002 in 8-lead PDIP; p. 3 supply 1.8 V to 6.0 V. The same
  document the full design's MCP6001 cites, so its figures carry over. Footprint
  `Package_DIP:DIP-8_W7.62mm`. Orderable: Mouser 579-MCP6002-I/P, 5,736 in stock, 0.45 USD.
- **D_RCLAMP and U_REFBLK → Vishay BAT43-TAP** Schottky, DO-35. Data sheet Vishay document 85660,
  Rev. 2.2, 12-May-2025, https://www.vishay.com/docs/85660/bat42.pdf: p. 1 case DO-35
  (DO-204AH), VRRM 30 V; p. 2 VF 260 mV typical, 330 mV maximum at 2 mA. Footprint
  `Diode_THT:D_DO-35_SOD27_P7.62mm_Horizontal`. Orderable: Mouser 78-BAT43-TAP, 33,566 in stock,
  0.50 USD.
- **The LM66100 substitution is named, and it costs something.** No through-hole ideal diode was
  found. A plain Schottky in its place blocks back-feed into VREF_A as the LM66100 does, but drops
  up to 330 mV at 2 mA (data sheet p. 2) where the LM66100 drops almost nothing, so the ring
  reference sits that much below VREF_A and the expression reading's top end falls with it. With a
  plain diode, Q_REFEN, R_ENG and R_CE (which only serve the LM66100's CE) have nothing to drive;
  whether they stay is the expression block's to rule.
- **Q_REFEN, if kept:** CR-SEED-NFET's TN0702N3-G replaces the 2N7002.

### CR-SEED-RELAY

Controller ruling (the owner may override).

- **Replaces:** G6K-2F-Y DC3 (surface mount; K_BYP_IN, K_BYP_OUT; `circuits/h7-platform/pedal-parts.ts:132`,
  `docs/h7-platform/parts.md:122`).
- **Part:** Omron/ARATAS **G6K-2P-Y-DC3**, the same G6K family in its through-hole (P) form, DPDT,
  non-latching, 3 V coil.
- **Data sheet:** Omron Cat. No. K106-E1-11, https://omronfs.omron.com/en_US/ecb/products/pdf/en-g6k.pdf.
  PDF p. 3 "Coil: Single-side Stable Models": 3 VDC rated current 33.0 mA, coil resistance 91 Ω,
  must operate 80 % maximum, maximum voltage 150 %; PDF p. 6 G6K-2P-Y dimensions and PCB mounting
  holes.
- **Coil voltage matched to the coil supply:** the coils run from V_COIL, 3.3 V (CR-SEED-SUPPLIES),
  as the full design runs its 3 V coils from 3V3_P (`docs/h7-platform/bypass-relay.md:56`,
  EC-COIL-RAIL). 3.3 V is 110 % of rated, under the 150 % maximum and over the 80 % must-operate.
- **Footprint:** `Relay_THT:Relay_DPDT_Omron_G6K-2P-Y` (8 through-hole pads).
- **Orderable:** Mouser 653-G6K-2P-Y-DC3 (Aratas), 923 in stock, 4.39 USD. Digi-Key: no exact match.

### CR-SEED-NFET

Controller ruling (the owner may override).

- **Replaces:** AO3400A (SOT-23; Q_BYP the relay driver, and the LED switches,
  `docs/h7-platform/parts.md:123`, CR-PEDAL-LED-MOSFET) and 2N7002,215 (Q_REFEN, `parts.md:110`).
- **Part:** Microchip (Supertex) **TN0702N3-G**, N-channel, TO-92.
- **Data sheet:** Supertex Doc. DSFP-TN0702, C080813,
  https://ww1.microchip.com/downloads/en/DeviceDoc/TN0702%20C080813.pdf. p. 1 TO-92, pin
  configuration drawn source, drain, gate (no lead numbers stated), VGS ±20 V; p. 2 BVDSS 20 V,
  VGS(th) 0.5 V to 1.0 V, RDS(on) 2.5 Ω maximum at VGS 3.0 V and 200 mA.
- **Why:** driven from a 3.3 V GPIO, as the full design drives the AO3400A. A 2N7000 is not
  specified to switch at 3.3 V gate drive; this part's on-resistance is specified at 3.0 V. The two
  coils at 3.3 V draw 2 × 36.3 mA (33.0 mA at 3 V, CR-SEED-RELAY), well inside the 200 mA test
  current. Which lead is which pad on the footprint is the block's to rule from the p. 1 drawing.
- **Footprint:** `Package_TO_SOT_THT:TO-92_Inline` (3 through-hole pads).
- **Orderable:** Mouser 689-TN0702N3-G, 1,121 in stock, 1.52 USD.

### CR-SEED-RELAY-DRIVER

Controller ruling (the owner may override). The coil suppressors, as the full design has them
(`docs/h7-platform/bypass-relay.md` EC-COIL-RAIL; `parts.md:124-125`).

- **D_BF_IN, D_BF_OUT (1N4148W-7-F, SOD-123) → Vishay 1N4148-TAP**, DO-35. Data sheet Vishay
  document 81857, Rev. 1.6, 07-Nov-2024, https://www.vishay.com/docs/81857/1n4148.pdf: p. 1 case
  DO-35 (DO-204AH), VR 75 V, IF(AV) 150 mA. Footprint `Diode_THT:D_DO-35_SOD27_P7.62mm_Horizontal`.
  Orderable: Mouser 78-1N4148-TAP, 56,347 in stock, 0.26 USD. The same part serves the MIDI IN
  input's reverse diode.
- **D_BZ_IN, D_BZ_OUT (BZT52C12-7-F) → onsemi 1N5242B**, 12 V, 500 mW. Data sheet onsemi
  1N5221B/D, Rev. 5, November 2023, https://www.onsemi.com/pub/Collateral/1N5221B-D.PDF: p. 2
  1N5242B VZ 11.4 / 12.0 / 12.6 V; p. 1 case 017AG, p. 5 JEDEC DO-204 variation AH (DO-35).
  Footprint `Diode_THT:D_DO-35_SOD27_P7.62mm_Horizontal`. Orderable: Mouser 512-1N5242B, 45,231 in
  stock, 0.17 USD. (Nexperia BZX79-C12 was looked at; its data sheet URL returned a web page, not
  the PDF, so it was not chosen.)

### CR-SEED-MIDI-OUT

Controller ruling (the owner may override). The full design's MIDI OUT (`circuits/h7-platform/pedal/midi-i2c.ts`;
`docs/h7-platform/power.md:460`, R-26): an open-drain buffer pulls the high-side P-MOSFET's gate low.

- **U_MIDIDRV (SN74LVC1G07DBVR, open-drain buffer) → TI SN74HC125N**, one gate of a quad 3-state
  buffer, wired as an open-drain buffer: input A on GND, OE driven by MIDI_UART_TX. Data sheet TI
  SCLS104F (August 1984, revised April 2021), https://www.ti.com/lit/ds/symlink/sn74hc125.pdf:
  p. 11 Table 8-1 function table (OE L, A L → Y L; OE H → Y Z), so TX low pulls the gate low and TX
  high leaves it to its pull-up, the SN74LVC1G07's behaviour; p. 4 VCC 2 V to 6 V; p. 16 addendum
  SN74HC125N, PDIP (N), 14 pins. No through-hole non-inverting open-drain buffer for 3.3 V was found
  (SN74HC07N: no exact match at either supplier; SN74LS07N needs a 5 V TTL supply). Unused gates are
  the block's to tie off. Footprint `Package_DIP:DIP-14_W7.62mm`. Orderable: Digi-Key 296-1572-5-ND
  (tube), 9,580 in stock, 1.50 USD (Mouser 595-SN74HC125N showed 0 in stock).
- **Q_MIDI (AO3401A) → Microchip LP0701N3-G**, P-channel, TO-92. Data sheet Microchip
  DS20005447A (2018),
  https://ww1.microchip.com/downloads/en/DeviceDoc/LP0701-P-Channel-Enhancement-Mode-Lateral-MOSFET-Data-Sheet-20005447A.pdf:
  p. 2 BVDSS −16.5 V, VGS ±10 V, VGS(th) −0.5 V to −1 V, RDS(on) 2 Ω maximum at VGS −3 V and
  −150 mA; p. 6 Table 3-1 TO-92 pins 1 source, 2 gate, 3 drain. With the source on the 3.3 V V_MIDI
  rail the gate sees −3.3 V when pulled low, beyond the −3 V the on-resistance is specified at. The
  Microchip TP0606N3-G and TP2104N3-G, also looked at, are specified only at −5 V and −10 V.
  Footprint `Package_TO_SOT_THT:TO-92_Inline`. Orderable: Mouser 689-LP0701N3-G, 2,833 in stock,
  1.87 USD.

### CR-SEED-MIDI-IN

Controller ruling (the owner may override).

- **Replaces:** nothing ruled. The full design names no MIDI IN receiver; only TI ISOM8710 is cited
  to show 2.0 mA can be met (open row MIDI-IN-RECEIVER-STOCK; `circuits/h7-platform/pedal/midi-i2c.ts`).
- **Part:** onsemi **H11L1M**, Schmitt-trigger optocoupler, open-collector output.
- **Data sheet:** onsemi H11L3M/D, Rev. 4, September 2024,
  https://www.onsemi.com/pub/Collateral/H11L3M-D.PDF: p. 1 PDIP6, pins 1 anode, 2 cathode, 5 GND,
  6 VCC; p. 3 VCC operating range 3 V to 15 V, IF(on) 1.6 mA maximum for the H11L1M (at VCC 5 V).
- **Why:** it runs from 3.3 V (6N137-class parts do not), and a 1.6 mA maximum turn-on current sits
  below the 2.0 mA the full design aims to meet. The turn-on threshold at 3.3 V is a curve on p. 4,
  not a table figure; the MIDI block confirms it.
- **Footprint:** `Package_DIP:DIP-6_W7.62mm`.
- **Orderable:** Mouser 512-H11L1M, 34,786 in stock, 1.28 USD.

### CR-SEED-MIDI-JACK

Controller ruling (the owner may override), implementing the owner's *"TRS--type A"* (spec, Decisions).

- **Replaces:** nothing; the full design's MIDI is an unfitted 1 × 4 header (`architecture.md` line 341).
- **Part:** Same Sky **SJ1-3523N**, 3.5 mm stereo (three conductors), right angle, through-hole,
  no switch.
- **Data sheet:** Same Sky SJ1-352XN, dated 09/12/2024, https://www.cuidevices.com/product/resource/sj1-352xn.pdf:
  p. 1 part-number key (3 = no switch), p. 2 the SJ1-3523N's terminals. Digi-Key parameters: mating
  diameter 3.50 mm, 3 conductors, through hole, right angle.
- **Footprint:** `Connector_Audio:Jack_3.5mm_CUI_SJ1-3523N_Horizontal` (8 through-hole pads).
- **Orderable:** Mouser 490-SJ1-3523N, 25,784 in stock, 1.20 USD.

### CR-SEED-USB-C

Controller ruling (the owner may override).

- **Replaces:** `USB_C_RECEPTACLE` (`circuits/h7-platform/parts.ts`, no MPN, CR-CARRIER-USB-C).
- **Part:** GCT **USB4085-GF-A**, USB Type-C receptacle, USB 2.0, through-hole, top mount.
- **Data sheet:** GCT USB4085 product specification, Rev B, 05/04/23,
  https://gct.co/files/specs/usb4085-spec.pdf: p. 1 "USB Type C Receptacle, Through-hole, PCB Top
  Mount"; section 4.1 ratings. Mouser description "USB Type C, 2.0, Rec, TH"; Digi-Key parameters
  "Specifications: USB 2.0", 24 contacts (16 + 8 dummy), through hole.
- **Footprint:** `Connector_USB:USB_C_Receptacle_GCT_USB4085` (20 through-hole pads, none SMD).
  The pad names against the `Connector:USB_C_Receptacle_USB2.0_16P` symbol's pins are the USB
  block's to check.
- **Orderable:** Mouser 640-USB4085-GF-A, 176,354 in stock, 0.91 USD.

### CR-SEED-HEADERS

Controller ruling (the owner may override). The Seed sockets, the selector headers, the USB data
links and the spare header (spec, "Per function" and "The audio paths").

- **Seed sockets:** the full design's **Mill-Max 801-43-020-10-012000** (`MODULE_SOCKET`,
  `docs/h7-platform/parts.md:158`, R-61), unchanged, given its footprint
  `Connector_PinSocket_2.54mm:PinSocket_1x20_P2.54mm_Vertical`. Mill-Max's product sheet for the
  same series (801-43-012-10-002000, https://mm.digikey.com/Volume0/opasdata/d220001/medias/docus/7258/801-43-012-10-002000.pdf,
  p. 1): through-hole solder mount, accepts 0.025-0.037 in leads. Digi-Key parameters for the
  20-position part: 20 positions, 2.54 mm pitch, single row, through hole. Orderable: Mouser
  575-80143020100120, 1,008 in stock, 14.68 USD each (two per board).
- **Selector headers, 1 × 3:** Samtec **TSW-103-07-G-S**, the catalog's
  `parts/pin-header-3position-2.54mm.json` (its evidence: Samtec's product page, 3 pins, 2.54 mm).
  Footprint `Connector_PinHeader_2.54mm:PinHeader_1x03_P2.54mm_Vertical`. Orderable: Mouser
  200-TSW10307GS.
- **USB data links, 2 × 2:** Samtec **TSW-102-07-G-D**. Footprint
  `Connector_PinHeader_2.54mm:PinHeader_2x02_P2.54mm_Vertical`. Orderable: Mouser 200-TSW10207GD,
  22,138 in stock, 0.28 USD.
- **Spare header, 1 × 7:** Samtec **TSW-107-07-G-S**. Footprint
  `Connector_PinHeader_2.54mm:PinHeader_1x07_P2.54mm_Vertical`. Orderable: Mouser 200-TSW10707GS,
  4,469 in stock, 0.63 USD.
- **Shunts** (not a board part, so no footprint): Samtec **SNT-100-BK-G**, 2.54 mm. Six per board:
  four selectors and two USB data links (the data-link shunts are left off by default, spec
  "What the prototype does instead"). Orderable: Mouser 200-SNT100BKG, 208,731 in stock, 0.20 USD.
- **Data sheet for the TSW family:** Samtec TSW/HTSW series catalog page,
  https://suddendocs.samtec.com/catalog_english/tsw_th.pdf, p. 1 (2.54 mm pitch, 1 to 50
  positions per row).

### CR-SEED-SUPPLIES

Controller ruling (the owner may override). Chosen here for Task 5.

- **Replaces:** TPS62933FDRLR (U_PRAIL, the surface-mount 3V3_P buck, `parts.md:87`), which the
  full design runs the coils, the LEDs and the MIDI OUT loop from (spec, "Left to the builder by
  the builder check").
- **Part:** RECOM **R-78E3.3-0.5**, a through-hole switching regulator module.
- **Data sheet:** RECOM R-78E-0.5, REV. 9/2025, https://recom-power.com/pdf/Innoline/R-78E-0.5.pdf:
  p. I-1 selection guide R-78E3.3-0.5, input 6-28 VDC, output 3.3 VDC, 0.5 A; minimum load 2 %
  (note 3: below it the ripple may exceed specification); p. I-2 output accuracy ±3.0 % typical;
  PDF p. 3 pin drawing +Vin, GND, +Vout.
- **What it feeds:** V_COIL, V_LED, V_MIDI and 3V3_PU, all 3.3 V, never Seed pin 38 (contract S-2).
  One module, because the full design puts all of these on one 3.3 V rail (3V3_P) and its values
  (coil voltage, LED and MIDI resistors) are sized for it. A module rather than a linear regulator
  because the drop from 9-12 V to 3.3 V at the coil current would heat a linear part; the full
  design uses a buck for the same rail. Whether V_COIL, V_LED, V_MIDI and 3V3_PU are one net or
  filtered branches of it, and the budget against 0.5 A with the 1.5× rule, are Task 5's. Task 5
  should also check the 2 % (10 mA) minimum load.
- **VA_PROTO and VMID_PROTO: no part chosen here, and an obligation on Task 5 (revised in fix
  round 1, after review).** The full design runs its op-amps from VIN_A, the input after its
  reverse diode, unregulated (`docs/h7-platform/analog.md:142`, *"12 mA on VIN_A"*), and its
  mid-rail from a divider buffered by an op-amp (U_VMID, `parts.md:105`). That arrangement is not
  enough here: the TLC2272's 16 V is its absolute maximum as well as its recommended maximum
  (SLOS190H p. 5, sections 6.1 and 6.3; CR-SEED-OPAMP), and the full design's 18 V survival
  (`power.md:68`) is not carried by the op-amp alone. **Task 5 must keep VA_PROTO under 16 V in
  every input condition it rules, with a through-hole clamp or regulator cited from its data
  sheet**, and choose that part. VMID_PROTO is buffered by one TLC2272 unit; Task 5 rules the
  filtering and the divider. **Discharged by CR-SEED-VA-PROTO** (Task 5): an LM2940CT-12 holds
  VA_PROTO at or under 12.6 V; the branches and budget are CR-SEED-3V3-RAILS.
- **The board codec's own 5V_A** is not this part: it is the full design's TPS7A4901 LDO, surface-mount
  and unfitted, whose footprint is `CODEC_PATH_PACKAGES.ldoDgn8` (CR-SEED-CODEC-FOOTPRINTS).
- **Footprint:** `Converter_DCDC:Converter_DCDC_RECOM_R-78E-0.5_THT` (3 through-hole pads).
- **Orderable:** Mouser 919-R-78E3.3-0.5, 20,712 in stock, 3.58 USD.

### CR-SEED-REVERSE-DIODE

Controller ruling (the owner may override). The spec leaves *"the reverse-polarity diode"* to the
builder (Decisions: *"A series reverse-polarity diode is the builder's to add"*).

- **Replaces:** nothing in the prototype's source; it plays the full design's PMEG4030ER role
  (D_AIN, D_MIN, `parts.md:55`) for the one supply branch.
- **Part:** onsemi **1N5819RLG**, Schottky, axial.
- **Data sheet:** onsemi 1N5817/D, Rev. 11, August 2021, https://www.onsemi.com/pub/Collateral/1N5817-D.PDF:
  p. 2 1N5819 VRRM 40 V, IO 1.0 A, vF 0.34 V maximum at 0.1 A; case 59-10, whose outline note
  says JEDEC DO-41 applies (body diameter 4.10-5.20 mm).
- **Footprint:** `Diode_THT:D_DO-41_SOD81_P10.16mm_Horizontal`.
- **Orderable:** Mouser 863-1N5819RLG, 10,113 in stock, 0.56 USD.

### CR-SEED-FOOTSWITCH

Controller ruling (the owner may override), implementing the spec's Decisions row: *"a through-hole
6 × 6 tact switch replaces it"*.

- **Replaces:** Schurter LSH 1301.9314.24 (build B, 4.30 mm; `parts.md` section 6), gull-wing
  surface mount.
- **Part:** Omron/ARATAS **B3F-1000**, 6 × 6 mm through-hole tactile switch, 4.3 mm, 0.98 N.
- **Data sheet:** Omron Cat. No. A070-E1-08, https://omronfs.omron.com/en_US/ecb/products/pdf/en-b3f.pdf:
  p. 1 ordering table (B3F-1000, flat, 4.3 mm, 0.98 N {100 gf}); p. 3 operating force 0.98 ± 0.29 N,
  pretravel 0.25 mm; p. 4 dimensions (4.3 ± 0.2 mm).
- **Why this one:** the same 4.3 mm height as the LSH build B it replaces, so the stack-up rework the
  spec asks for (§5, builder check) starts from a known height. The rework itself is the layout's.
- **Footprint:** `Button_Switch_THT:SW_TH_Tactile_Omron_B3F-100x` (4 through-hole pads, 6.5 × 4.5 mm).
- **Orderable:** Mouser 653-B3F-1000, 61,400 in stock, 0.35 USD.

### CR-SEED-DC-BLOCK

Controller ruling (the owner may override).

- **Replaces:** EEE-FT1E220AR (C_DC, 22 µF 25 V surface-mount aluminium, `analog.md` §7.3,
  `parts.md:108`).
- **Part:** Nichicon **UPJ1V220MDD**, 22 µF 35 V radial, the catalog's
  `parts/electrolytic-22uf-35v-radial-5x11mm.json` (5 × 11 mm, 2.0 mm leads; its evidence records
  the source of each figure).
- **Footprint:** `Capacitor_THT:CP_Radial_D5.0mm_P2.00mm`.
- **Orderable:** as the catalog entry's sources record.

### CR-SEED-PASSIVES

Controller ruling (the owner may override). Through-hole resistors, small ceramics and trimmers
follow the catalog's existing families; each value's part number is chosen by the block that sets
the value.

- **Resistors:** Yageo MFR-25FBF52-&lt;value&gt;, 1/4 W 1 % 0207 (`docs/parts/sourcing-notes.md`,
  Lessons 2026-09-30, from Yageo's MFR data sheet), footprint
  `Resistor_THT:R_Axial_DIN0207_L6.3mm_D2.5mm_P10.16mm_Horizontal`.
- **Ceramics:** Vishay K series radial MLCC, size 15, 2.5 mm leads
  (`parts/ceramic-100nf-50v-x7r-radial-2.5mm.json`, Vishay document 45171), footprint
  `Capacitor_THT:C_Disc_D5.0mm_W2.5mm_P2.50mm`.
- **Trimmers:** the RM-065 pattern (`parts/trimmer-*-rm065.json`), footprint
  `Potentiometer_THT:Potentiometer_Runtron_RM-065_Vertical`.

### CR-SEED-KEPT

Controller ruling (the owner may override). Full-design parts that are already through-hole, kept
and given footprints.

- **WP7113ID** (LED1, LED2): Kingbright DSAF0012 / 1101005042, Rev. V.14A, 01/08/2026,
  https://www.KingbrightUSA.com/images/catalog/SPEC/WP7113ID.pdf, p. 1: a **5 mm** (T-1 3/4) lamp,
  2.54 mm lead spacing, recommended PCB layout 2 × Ø0.9 at 2.54 mm. Footprint `LED_THT:LED_D5.0mm`.
  Orderable: Mouser 604-WP7113ID, 84,079 in stock, 0.21 USD.
- **NMJ6HCD2** (the four audio jacks and the expression jack): footprint
  `Connector_Audio:Jack_6.35mm_Neutrik_NMJ6HCD2_Horizontal` (6 through-hole pads). Orderable:
  Mouser 550-22302, 58,053 in stock, 2.18 USD.
- **TC-6610-17-100G** (the control-position button fit): it is through-hole. HCTL drawing rev A
  (`docs/h7-platform/mechanical-and-controls.md:404`, its `[hctl]` link), PCB mounting drawing
  6.5 × 4.5 mm, 4 × Ø1.0 holes; pins 1-2 and 3-4 joined. Footprint
  `Button_Switch_THT:SW_PUSH_6mm` (pads 1, 1 and 2, 2 on 6.5 × 4.5 mm, Ø1.1 drills). Orderable:
  LCSC C2845265 (`mechanical-and-controls.md:404`); neither Mouser nor Digi-Key lists it.

### CR-SEED-OSCILLATOR

Controller ruling (the owner may override). The spec: *"Whether a through-hole 12.288 MHz 3.3 V
oscillator can stand in for the leadless one is the builder's to find; if one exists, its footprint
goes beside the leadless one."*

- **Found: one exists.** CTS **MXO45HSLV-3C-12M288000**, 12.288 MHz, half-size 8-pin metal DIP.
- **Data sheet:** CTS DOC# 008-0278-0, Rev. L,
  https://www.ctscorp.com/Files/DataSheets/Passives/FCP/Clock-Oscillators/clock-ocillators-MXO45LV_MXO45HSLV-datasheet.pdf:
  p. 1 ordering code 45HSLV = 8-pin DIP, standard output, no enable; p. 2 supply 2.97 / 3.3 / 3.63 V,
  ICC 17 mA maximum at 1-20 MHz, output HCMOS, VOH ≥ 0.9 VCC, VOL ≤ 0.1 VCC into a CMOS load;
  p. 4 DIP-8 drawing, pins 1, 4, 5, 8 on a 7.62 mm square, pin 4 GND, 5 output, 8 VCC.
- **It matches the SG-210STF's supply and output** (3.3 V, CMOS output; the SG-210STF's pins are
  `circuits/h7-platform/pedal-pin-tables.ts`'s). Its pin 1 carries no enable on the HSLV variant, so
  the SG-210STF's ST net has no counterpart on it.
- **But it is hard to buy, and that is recorded rather than hidden.** p. 1: *"legacy thru-hole
  clock oscillators ... not recommended for new design activity"*. Mouser 774-MXO45HSL3C12M288 and
  Digi-Key 110-MXO45HSLV-3C-12M288000-ND both showed **0 in stock with a first price break of
  1,000** on 2026-12-01. Through-hole 12.288 MHz oscillators that were in stock were Digi-Key
  Marketplace listings (SCTF SXOB12.288B20F30TNN, TGS RB12M28800L100), which the sourcing notes'
  counterfeit rule and the `parts source` tool both refuse; their data sheets were not read.
- **Ruling (fix round 1, after review): found, not orderable, NOT placed.** A part the builder
  cannot buy is not a choice, so no through-hole oscillator footprint goes on the board. The
  SG-210STF (`Oscillator:Oscillator_SMD_SeikoEpson_SG210-4Pin_2.5x2.0mm`) stays the board's only
  oscillator, and there is no oscillator `Alternative` in the manifest. The CTS part is listed in
  `OPEN_PART_CHOICES` with this reason, not in `THT_PARTS`. Revisit only if a through-hole
  12.288 MHz 3.3 V part appears at a standard supplier in hobby quantities.

### CR-SEED-CODEC-FOOTPRINTS

Controller ruling (the owner may override), under controller ruling B for this task.

- `CODEC_PATH_BLOCK_FOOTPRINTS` (`circuits/h7-seed-prototype/codec-footprints.ts`) gives every part
  of `codecBlock`, `codecSupBlock` and `saiIsoBlock` a footprint, one map per block keyed by
  component id; `CODEC_PATH_FOOTPRINTS` is their union. Each IC's footprint is its data sheet's
  package (cited beside each constant): PCM3060PWR TSSOP-28 (SLAS533B p. 7, p. 43); TPS7A2433DBVR
  and SN74LVC1G34DBVR SOT-23-5 (SBVS386E p. 22, SCES519O p. 19); TLV803EA29DBZR SOT-23-3
  (SLVSES2J p. 28); AO3400A SOT23 (AOS Rev 3.1 p. 1); PMEG4005AEA SOD323 (Nexperia v.4 p. 1);
  SG-210STF 2.5 × 2.0 mm (Epson Ver2.16 p. 2); SN74LVC3G34DCTR SSOP-8 DCT, 2.95 × 2.80 mm
  (SCES366L p. 1, p. 12).
- **Passives with no package in the documents** are sized by the nearest documented role, so the
  ruling is visible: the codec block's 100 nF decoupling and every codec-domain and SAI-isolation
  100 nF at 0603, as C_XO and C_CRST are (`analog.md:441`); its 10 µF bulk parts at 1206, as the
  10 µF X7R parts `parts.md:57` and `:83` name are; every resistor in the three blocks at 0603, as
  R_CRST and R_CBLD are (`analog.md:438-439`).
- `CODEC_PATH_PACKAGES` names the packages Task 6's parts will need, whose ids do not exist yet:
  the OPA1688's SOIC-8 (SBOS724A p. 3), the TPS7A4901's DGN (SBVS121E p. 24, outline DGN0008D
  pp. 33-35), the EEE-FT1E220AR's size code B, 4.0 × 5.8 mm (Panasonic ABA0000C1240, 10-Feb-26,
  p. 4), 0603 and 0805 resistors (`analog.md:163` gives 0805 for its 0.1 % divider), and 0603,
  0805 and 1206 ceramics.
- **The DGN footprint is the D outline without thermal vias.** The repository's TPS7A4901 pin table
  (`circuits/h7-platform/pedal-pin-tables.ts`) names the DGN0008B footprint with thermal vias; the
  data sheet's own outline pages are DGN0008D, and the vias are plated holes that would make the
  footprint read as partly through-hole.

### CR-SEED-POT

> **Superseded by the pot swap** (docs/known-gaps.md G329-G331): see CR-SEED-POT-PTV09 below.

Controller ruling (the owner may override). Plan Task 4b; this entry was CR-SEED-OPEN-POT, open
in Task 4 for want of a footprint.

- **Part:** Alpha (Taiwan) **RV16AF-41 B10K**, kept (`docs/h7-platform/parts.md:131`, the full
  design's control-position pot fit; `CONTROL_POT` spreads `circuits/h7-platform/pedal-parts.ts`'s
  `RV16AF_41`, symbol `Device:R_Potentiometer`).
- **Drawing:** Taiwan Alpha Electronic Co., Ltd., *16mm Rotary Type, Metal Shaft Series*, page 3,
  row RV16AF-41, PCB MOUNTING HOLE DETAIL, with the front view beside it. Fetched from
  https://static.rapidonline.com/pdf/571098_v1.pdf (Rapid Electronics' copy for their 571098,
  RV16AF-41-17K-B; the same document lists the whole RV16AF series). **The document prints no
  document number and no revision**; its PDF metadata gives creation 2019-07-24. That is what there
  is to cite, and it is said here rather than supplied.
- **Footprint:** `h7_seed_prototype:Potentiometer_Alpha_RV16AF-41_Vertical`
  (`circuits/h7-seed-prototype/footprints.pretty/`). Figures, each from the PCB MOUNTING HOLE
  DETAIL unless said:
  - three pin holes **Ø1.2 +0.2/−0** ("3-Ø1.2"), drilled 1.2, at **5** pitch ("5", "5");
  - the pin row **16** from the shaft axis ("16");
  - the detail's **Ø7.5 +0.2/−0** hole on the shaft axis and **Ø3 +0.2/−0** hole **7.8** from it
    are **not** in the footprint (ruling below);
  - the body **Ø17** (front view), the Fab outline, centred on the axis;
  - pad numbers **1, 2, 3 left to right**, as the CIRCUIT diagram beside the detail draws them.
    **The detail itself numbers no hole**, so that order is read from the diagram, not from a label
    on a hole; the block that wires the pot (ccw 1, wiper 2, cw 3,
    `POTENTIOMETER_PIN_NUMBERS`) and Plan 2 should check it against a fitted part.
  - Not on the drawing, so chosen and said: a 0.5 mm copper ring (2.2 mm pads), pad 1 square,
    origin on pad 1, courtyard 0.5 mm outside the body circle and the pads.
- **Ruling (fix round 1, after review): the Ø7.5 and Ø3 holes are panel features, not board
  holes, and the footprint leaves them out.** They take the M7 bushing and the anti-rotation tab,
  which seat on the panel. Evidence: the catalog's p. 3 side view bends the leads back behind the
  body (10.7 + 5 from the mounting face), so nothing of the pot passes through the board;
  `docs/h7-platform/mechanical-and-controls.md:50` puts the board 10.7 below the panel's inner face,
  where the mounting face seats; and `:298` centres the button land on the pot axis, where a Ø7.5
  hole (3.75 from the axis, 3.85 at +0.2) would cut `Button_Switch_THT:SW_PUSH_6mm`'s pads (3.95
  from the axis, 2 mm copper). The board carries only the three pin holes; the panel drilling is
  the enclosure's.

### CR-SEED-DC-JACK

Controller ruling (the owner may override). Plan Task 4b; this entry was CR-SEED-OPEN-DC-JACK, open
in Task 4 for want of a footprint.

- **Part:** Same Sky (formerly CUI Devices) **PJ-057AH**, kept, because the full design's
  mechanical figures and its enclosure hole are built on it (`mechanical-and-controls.md:165`;
  `layout-carry-forward.md:73`, which also requires a plastic-bodied jack, sleeve +V). The
  installed PJ-063AH, which Same Sky describes as "shielded" (its data sheet, dated 09/30/2025,
  p. 1), was not substituted.
- **Data sheet:** Same Sky PJ-057AH, date 09/12/2024, revision 1.06 (p. 3 revision history:
  "CUI Devices rebranded to Same Sky", 09/12/2024), https://www.cuidevices.com/product/resource/pj-057ah.pdf.
  p. 1: 2.0 mm centre pin, 24 Vdc, 5.0 A, right angle, through hole. p. 2: mechanical drawing,
  Recommended PCB Layout (Top View), SCHEMATIC.
- **Footprint:** `h7_seed_prototype:BarrelJack_CUI_PJ-057AH_Horizontal`
  (`circuits/h7-seed-prototype/footprints.pretty/`). Figures, from p. 2's Recommended PCB Layout
  unless said, measured from the jack's front face along the peg axis:
  - locating peg hole **Ø2.10 +0.10/−0.00** at **3.00**, `np_thru_hole`, drilled 2.10 (the
    housing's peg is Ø1.80 ± 0.10, side view);
  - pin **2** at **7.50** and pin **1** at **13.75**, on the peg axis; pin **3** at **10.75** and
    **4.80** off that axis;
  - three slots **3.0 × 0.8** ("3-(3.0x0.8)"); pins 1 and 2 drawn long across the axis, pin 3 long
    along it, so the drills are oval 0.8 × 3.0 and 3.0 × 0.8. The terminals are 2.40 wide
    (front and side views) and 0.30-0.40 thick (p. 2 material table), inside the slots;
  - the body **14.3** deep (side view, "14.3±0.30") and **9.00** wide (front view, centred on the
    pin axis), the Fab outline;
  - pad numbers from p. 2's SCHEMATIC: **1 centre pin, 2 sleeve, 3 the switched contact**, which
    are `Connector:Barrel_Jack_Switch`'s pin numbers (1 centre, 2 sleeve, 3 switch, read on disk)
    and agree with `Connector:Barrel_Jack`'s 1 and 2, the full design's `DC_JACK` symbol. Pad 3 is
    unconnected where the block uses the two-pin symbol.
  - Not on the drawing, so chosen and said: a 0.5 mm copper ring around each slot (pads
    1.8 × 4.0), pad 1 rectangular, origin on pad 1, courtyard 0.5 mm outside the body and pads.
- **Orderable:** Mouser 490-PJ-057AH, 4,632 in stock, 1.10 USD (Task 4, 2026-12-01).

## Supplies (plan Task 5)

The block is `powerBlock()` in `circuits/h7-seed-prototype/blocks/power.ts`. Every figure below is
carried, with its source, in `circuits/h7-seed-prototype/supplies.ts`, and
`tests/circuits/h7-seed-prototype-power.test.ts` recomputes it on every run; the figures quoted here are
that test's inputs and results on the day this was written, and the test is the authority if they drift.
Data sheets were fetched and read on 2026-12-01.

### CR-SEED-POWER-ENTRY

Controller ruling (the owner may override).

- **J_DC** (PJ-057AH, CR-SEED-DC-JACK): pad 1, the centre pin, on GND; pad 2, the sleeve, on the
  jack's +V net `VIN_JACK` ("centre pin GND, sleeve +V", `docs/h7-platform/schematic-checklist.md:117`,
  PWR-01; `layout-carry-forward.md:73`); pad 3, the switched contact, unconnected.
- **Two series 1N5819RLG Schottkys** (CR-SEED-REVERSE-DIODE) from `VIN_JACK`: `d_mod` to **VIN_MOD**,
  the Seed's VIN (contract pin 39, S-1), and `d_9v` to **VIN_9V**, which feeds every other supply (and
  Task 6's 5V_A source). One diode per branch, as the full design has D_AIN and D_MIN
  (`docs/h7-platform/power.md:26`), because the plan's ports keep VIN_MOD and VIN_9V apart and
  `architecture.md:291` (rule 6) forbids back-feeding VIN_MOD from the analog side's capacitors: with
  one diode both would be one net.
- **Reverse polarity:** each diode blocks up to its 40 V VRRM (onsemi 1N5817/D Rev. 11 p. 2).
- **Not budgeted: d_mod.** The Seed's VIN current is not bounded by published data
  (`power.md:74`, open item SEED-VIN-SWITCH-ON); the bring-up measurement settles it against the
  1N5819's 1.0 A.
- **d_9v's current** at a 9 V adapter is 177 mA (R-78E input at its lowest listed efficiency, 75 %,
  plus the VA_PROTO branch and a 50 mA allowance for the LM2940's quiescent current in dropout, which
  has no guaranteed figure: CR-SEED-VA-PROTO); × 1.5 = 265 mA, inside 1.0 A. Its drop is
  the 0.1 A and 1.0 A vF rows log-interpolated (`power.md:252`'s method), 0.404 V at 25 °C maxima; no
  cold allowance is added. Task 6's codec supply, when fitted, adds to this branch and is Task 6's to
  budget.

### CR-SEED-3V3-RAILS

Controller ruling (the owner may override). Settles what CR-SEED-SUPPLIES left to Task 5.

- **One R-78E3.3-0.5 rail, four branches.** The module's output is the private net `3V3_PROTO`;
  V_COIL, V_LED, V_MIDI and 3V3_PU (controller ruling C: the six button pull-ups) each reach it through
  one 0 Ω link, Yageo **ZOR-25-R-52-0R** (Yageo ZOR data sheet V.2, 1 Apr 2024, p. 3: ZOR-25 6.3 × 2.3
  mm, ≤ 10 mΩ, 10 A; Mouser 603-ZOR-25-R-520R, 36,907 in stock, 0.12 USD), on the 0207 resistor
  footprint. The full design puts these loads on one rail, 3V3_P, and its values are sized for that; the
  links keep the four port names apart without filtering anything, and let bring-up measure each branch
  by lifting its link. None of it is Seed pin 38 (contract S-2).
- **Capacitors:** 100 nF radial MLCC across the output, the condition RECOM states its ripple at (REV.
  9/2025 p. I-1 note 4), and 10 µF aluminium in the place of p. I-4's optional 10 µF C2. 10.1 µF of the
  module's 220 µF maximum capacitive load (p. I-1) is used here; Tasks 8 and 9 own the rest.
- **Budget at 3.399 V** (3.3 V + the ±3.0 % typical accuracy, p. I-2, the only accuracy figure RECOM
  publishes): relay coils 2 × 3.399 V / (91 Ω × 0.9 × 0.755) = 109.9 mA (Omron K106-E1-11 PDF p. 3, and
  `power.md:441`'s −10 % and cold factors); LEDs 40 mA (`power.md:442`'s 20 mA cap each); MIDI OUT loop
  8.46 mA (`power.md:443`); Q_MIDI gate pull-up 22.18 mA (`power.md:444`); six 10 kΩ pull-ups 2.06 mA.
  **Normal 182.6 mA, × 1.5 = 274 mA, against 0.5 A.** Faulted (MIDI pin 4 shorted, 112.1 mA,
  `power.md:446`) 286.3 mA. The LED, MIDI and gate figures are the full design's, held here as
  allocations: Task 9's resistors must keep within them.
- **No dummy load for the 2 % minimum load (10 mA).** With the coils, LEDs and MIDI loop off and no
  button held, the rail draws nothing. RECOM p. I-1 note 3: below 2 % *"the ripple of the product may
  exceed the specification, but doesn't affect the reliability of the product"*. Every load on this rail
  is switched or digital (relay coils, LEDs, a MIDI current loop, GPIO pull-ups); none is an analog
  reference or supply, which are all on VA_PROTO. How far the ripple exceeds 50 mVp-p below 2 % RECOM
  does not say; a resistor burning 10 mA continuously to avoid an unquantified, reliability-neutral
  effect on loads that do not need low ripple is not fitted. If bring-up finds the ripple matters, the
  remedy is that resistor. The test asserts no resistor joins a 3.3 V branch to GND.

### CR-SEED-VA-PROTO

Controller ruling (the owner may override). Discharges CR-SEED-SUPPLIES' and CR-SEED-OPAMP's obligation
to keep VA_PROTO under the TLC2272's 16 V.

- **Part:** Texas Instruments **LM2940CT-12/NOPB**, 1 A low-dropout regulator, TO-220, on VIN_9V.
  **Data sheet:** TI SNVS769J (March 2000, revised December 2014), https://www.ti.com/lit/ds/symlink/lm2940-n.pdf:
  p. 3 TO-220 (NDE) pins 1 IN, 2 GND, 3 OUT, tab GND; p. 4 section 6.3 input 6-26 V; p. 7 section 6.7
  12 V output **11.40-12.6 V** for 5 mA ≤ IOUT ≤ 1 A over temperature, dropout ≤ 200 mV at 100 mA,
  LM2940C quiescent ≤ 15 mA **only for VOUT + 2 V ≤ VIN** (see the dropout quiescent bullet below);
  p. 14 section 7.4.1, the output tracks the input below VOUT + 1 V;
  p. 15 section 8.1, COUT ≥ 22 µF with ESR 100 mΩ to 1 Ω. Footprint
  `Package_TO_SOT_THT:TO-220-3_Vertical` (3 through-hole pads). **Orderable:** Digi-Key
  LM2940CT-12/NOPB-ND, 1,933 in stock, 2.12 USD; Mouser 926-LM2940CT-12/NOPB showed 0 in stock.
- **The bound, two cases, both computed by `vaProtoMax()`:** tracking (below regulation, p. 14) VA_PROTO
  is at most VIN_9V, itself at most the largest S-1 adapter with the full design's 5 % tolerance
  (`power.md:252`), 12 V × 1.05 = **12.6 V**; no diode drop or dropout is credited, because the 1N5817/D
  and SNVS769J publish only their maxima. Regulating, it is at most the 12 V row's **12.6 V**. The larger,
  12.6 V, holds **for any input up to the LM2940's 26 V: 3.4 V under the TLC2272's 16 V** (SLOS190H p. 5). The 1N5819 (40 V) and R-78E (28 V) take the same 26 V. Above 26 V
  the board is not protected; the Seed's own limit is 17 V (S-1) in any case.
- **A clamp rather than a supply, in practice.** On S-1's 9-12 V adapters the LM2940 never regulates:
  its 12 V row needs 13.6 V in (p. 7), so it passes VIN_9V through less its dropout (p. 14). It costs ≤ 0.2 V of
  headroom and exists only for the overvoltage case. A plain Zener or TVS clamp was not taken: at an
  18 V adapter it would have to dissipate the difference continuously.
- **Why 12 V:** the highest fixed LM2940 whose maximum (12.6 V) leaves clear margin under 16 V; the
  15 V part's 15.75 V maximum would leave 0.25 V.
- **r_va_load 2.2 kΩ** (MFR-25FBF52-2K2, Mouser 603-MFR-25FBF52-2K2, 15,667 in stock). Not habit: the
  12.6 V maximum is stated only for IOUT ≥ 5 mA, and SLOS190H publishes no minimum supply current for
  the op-amps, so the resistor alone holds the condition: 11.40 V / (2.2 kΩ × 1.01) = 5.13 mA. It
  dissipates at most 73 mW of its 250 mW.
- **c_va_out:** Nichicon **UPJ1V101MPD**, 100 µF 35 V, 8 × 11.5 mm. Nichicon CAT.8100M (UPJ), PDF
  p. 6: impedance ≤ 0.26 Ω at 20 °C and ≤ 0.65 Ω at −10 °C, 100 kHz, so its ESR is under p. 15's 1 Ω
  ceiling. **The 100 mΩ floor is not bounded by the catalog**, which gives no minimum; bring-up checks
  VA_PROTO for oscillation. Footprint `Capacitor_THT:CP_Radial_D8.0mm_P3.50mm` (Mouser lists 3.5 mm
  lead spacing). Orderable: Mouser 647-UPJ1V101MPD, 1,607 in stock, 0.43 USD.
- **The LM2940's quiescent current in dropout has no guaranteed figure.** The 15 mA maximum above is
  stated only for VOUT + 2 V ≤ VIN; on every S-1 adapter the part is in dropout, where *"Higher
  quiescent currents only exist"* (p. 1; p. 13 section 7.1) and no maximum is published. The supplies
  carry a **50 mA allowance, read from the typical p. 9 Fig. 5** (drawn for the 5 V part at TJ 25 °C):
  the 500 mA trace's dropout peak, about 48 mA at VIN about 6 V, rounded up. The 100 mA trace, which
  VA_PROTO's ~29 mA load lies under, peaks at about 12 mA in dropout; the larger trace is carried
  because the curve is typical, for another output voltage, and its labels were read differently in
  review (which read about 40-50 mA at 100 mA). It is ground current: it loads d_9v and the adapter, not
  the LM2940's output rating. **Settled by bring-up** (below).
- **Budget** at 12.6 V: **five** TLC2272 packages × 3 mA (SLOS190H p. 8, IDD maximum per package, full
  range) = 15 mA; eight signal channels × 1 mA = 8 mA; the VMID divider 0.06 mA; r_va_load 5.79 mA.
  **28.8 mA, × 1.5 = 43.3 mA, against 1 A.**
- **Allocations Tasks 7 and 8 hold** (`VA_ALLOCATION` in `supplies.ts`):
  - **Five TLC2272 duals on VA_PROTO** (controller ruling, fix round 1): u_vmid, and one dual each for
    the common input stage (Task 7), the Seed input level stages (Task 7), the Seed output level stages
    (Task 8) and the common output stage (Task 8).
  - **≤ 1 mA per signal channel** at peak, the −1 mA VOM+ row the headroom is taken on.
  - **≤ 500 µA sink per output stage** at peak, load and feedback network together: the 500 µA VOM−
    row the headroom is taken on. The jack load alone is 3.84 V / (100 Ω + 10 kΩ ∥ 100 kΩ) = 0.42 mA
    (`analog.md:94`), leaving about 80 µA for a feedback network; beyond it the next row is 5 mA at
    1.5 V and the headroom below no longer holds. The test checks the jack load against this allocation.
- **VMID_PROTO:** VA_PROTO / 2 from 2 × 100 kΩ (`schematic-checklist.md:130`, PWR-09), 10 µF at the node
  (`analog.md:148`), buffered by u_vmid unit A through 10.0 kΩ (PWR-10; `analog.md:149`), V+ decoupled
  by 100 nF + 10 µF (PWR-11). The full design's divider is 0.1 % for its codec-bias matching (δ,
  `analog.md` §3); VMID_PROTO biases AC-coupled stages, so 1 % (CR-SEED-PASSIVES), whose spread the
  headroom figure below includes. Unit B follows the same node and drives nothing: the prototype has
  one VMID_PROTO, where the full design has VMID_L and VMID_R.

**The headroom, and what a 9 V adapter cannot give.** Taken on SLOS190H's guaranteed rows (p. 8
section 6.6, the same rail drops as the 5 V table): the output reaches VDD+ − 0.75 V at −1 mA and
VDD− + 0.15 V at 500 µA; the input stays below VDD+ − 1.5 V (p. 5). VMID_PROTO is VA/2 with the 1 %
divider's spread and the TLC2272A's 1.5 mV offset. The op-amp that produces the jack's output level
must swing **7.677 Vp-p** (`analog.md:94`, :203: 7.59 Vp-p into 10 kΩ, §7.2, after the 100 Ω series
resistor), carrying about 0.42 mA into the load, which is why the −1 mA row applies.

| Adapter | VA_PROTO minimum | Output op-amp, guaranteed | Needs |
|---|---|---|---|
| 9 V | 8.40 V | **6.81 Vp-p** | 7.677 Vp-p |
| 9 V − 5 % | 7.94 V | **6.36 Vp-p** | 7.677 Vp-p |
| 12 V − 5 % | 10.81 V | 9.20 Vp-p | 7.677 Vp-p |

(Fix round 1: re-derived with the 50 mA dropout quiescent allowance and five op-amp packages; the
d_9v drop rose from 0.375 V to 0.404 V at 9 V.)

**A 9 V adapter cannot give the output stage its full level on the data sheet's guaranteed rows**:
6.81 Vp-p is 1.04 dB short of 7.677 Vp-p. Output full scale needs VA_PROTO ≥ 9.27 V, which is an
adapter of at least 9.87 V. The input side passes at 9 V **only if Task 7 keeps the full design's
0.40000 divider before the follower** (`analog.md:170`), so the follower sees 3.05 Vp-p; a follower
taking the jack's 7.63 Vp-p directly would need VA_PROTO ≥ 10.74 V (an adapter ≥ 11.33 V), because the
TLC2272's input stops 1.5 V below its supply. **A 12 V adapter (S-1's top) gives every stage its full
level.** The spec says *"9 V power"* and S-1 allows 9-12 V; which adapter the prototype is built and
measured with is the owner's to choose, and a 9 V bench will clip the output about 1 dB below full
scale unless the fitted parts beat their guaranteed rows. The test asserts both the 12 V pass and the
9 V shortfall, so a change to either figure is seen.

**Bring-up items for Task 12** (the measurements that settle what this section could not close from
published data):

1. **LM2940 quiescent (ground) current in dropout**, at the adapter fitted and VA_PROTO's real load:
   current into u_va pin 1 less current out of pin 3. Settles the 50 mA Fig. 5 allowance above; if it
   exceeds 50 mA, re-run the d_9v current, drop and headroom.
2. **VA_PROTO for oscillation** with c_va_out fitted (the 100 mΩ ESR floor the Nichicon catalog does
   not bound).
3. **The Seed's VIN current through d_mod** (open item SEED-VIN-SWITCH-ON), against the 1N5819's 1.0 A.
4. **3.3 V ripple at light load** (R-78E below its 2 % minimum load), and whether any branch is
   affected (CR-SEED-3V3-RAILS).

### CR-SEED-SUPPLY-PASSIVES

Controller ruling (the owner may override). The supplies' capacitors.

- **10 µF bulk:** Panasonic **ECA-1VM100**, 10 µF 35 V radial aluminium, the catalog's
  `parts/electrolytic-10uf-35v-radial-5x11mm.json` (Panasonic M-A data sheet, 5.0 × 11.0 mm, 2.0 mm
  leads), footprint `Capacitor_THT:CP_Radial_D5.0mm_P2.00mm`. It replaces the full design's
  CL31B106KBHNNNE 10 µF 50 V X7R (`parts.md:57`, `analog.md:148`) at the VMID node and the op-amp
  bulk, and serves as c_vin (the LM2940's input capacitor, SNVS769J p. 15 Fig. 26, which the adapter
  cable makes necessary) and c_3v3_bulk. 35 V covers the 26 V the supplies are ruled for. Orderable:
  Mouser 667-ECA-1VM100, 2,345 in stock, 0.30 USD.
- **100 nF:** Vishay **K104K15X7RF53L2**, the catalog's `parts/ceramic-100nf-50v-x7r-radial-2.5mm.json`
  (CR-SEED-PASSIVES' family), in the place of the full design's CL21B104KBCNNNC 0805
  (`parts.md:82`).
- **Resistors** (CR-SEED-PASSIVES): MFR-25FBF52-100K (Mouser 603-MFR-25FBF52-100K, 27,452 in stock),
  -10K (603-MFR-25FBF52-10K, 69,403) and -2K2 (603-MFR-25FBF52-2K2, 15,667), each read with
  `bun run parts lookup` on 2026-12-01.

## The board codec's path (plan Task 6)

The block is `codecPathBlock()` in `circuits/h7-seed-prototype/blocks/codec-path.ts`; its supply figures
are in `circuits/h7-seed-prototype/codec-supplies.ts`, and `tests/circuits/h7-seed-prototype-codec-path.test.ts`
re-runs every one. The figures below are that test's results on the day this was written; the test is the
authority if they drift. Every part here is surface-mount and not fitted in the Seed default.

### CR-SEED-CODEC-PATH-SUPPLY

Controller ruling (the owner may override). Given in Task 6 after the implementer showed that the
dispatch's first ruling, the difference amplifiers on 5V_A, could not carry the stage's level: 5V_A is
5.024 V (`power.md:474`) and U_OUT must swing 7.677 Vp-p (`analog.md:203`).

- **The difference amplifiers (U_OUT, an SMD OPA1688 dual, unfitted, `analog.md` section 7.1's values
  verbatim) are supplied from VA_PROTO, and R_G and C_G return to VMID_PROTO**, Task 5's buffered mid-rail
  (`blocks/power.ts`: VA_PROTO / 2 from 2 × 100 kΩ, buffered by a TLC2272 follower through 10 kΩ, as
  U_VMID). Why: the codec side of each output selector then sits at the same DC level as the Seed side (the
  spec's "both outer pins of a selector sit at the same DC level"), and VMID_PROTO is a low-impedance
  follower output, not the shared high-impedance node `analog.md:150` argues against.
- **Departure from the full design, and its cost.** The full design has U_OUT on VIN_A (`analog.md:138`)
  and one VMID follower per channel, VMID_L and VMID_R (`analog.md:146-150`), so the two channels share no
  reference impedance. Here both channels' R_G return to the one VMID_PROTO follower, so on the
  board-codec build the channels can couple through its output impedance. Per-channel followers could be
  added later. VA_PROTO's five-dual allocation (CR-SEED-VA-PROTO) is unchanged: U_OUT is a sixth package on
  the rail, present only on the board-codec build.
- **The ADC drivers stay on 5V_A** (`analog.md:139`), from the full design's LDO on VIN_9V (`ldo5v`,
  `circuits/h7-platform/pedal/ldo-vmid.ts`; `power.md:474`) and R_5VA to 5V_A_CODEC (`power.md:489`), with
  a VBIAS_x node per channel (`analog.md:159`). The full design's `adcDrvBlock` is included unchanged. The
  full design's `ldo_vmid` block is not included, so its 5V_A test pad is not on this board.
- **Budgets with the board-codec configuration fitted** (1.5× rule, `architecture.md:221`):
  - VA_PROTO: Task 5's 28.8 mA plus U_OUT, 2 × 2 mA IQ maximum (SBOS724A, `analog.md:142`) and 2 × 1 mA of
    output allocation (CR-SEED-VA-PROTO's per-channel figure) = 34.8 mA; × 1.5 = 52.3 mA against the
    LM2940's 1 A.
  - The VIN_9V diode d_9v (CR-SEED-POWER-ENTRY left this to Task 6): plus U_OUT's 6 mA and the 5V_A LDO's
    input, `power.md:476`'s 60.75 mA (which includes 6 µA for the full design's supervisor, absent here) and
    0.8 mA ground current (`power.md:478`, typical, taken as an allowance) = 67.6 mA more; at a 9 V adapter
    5 % low 250 mA, × 1.5 = 375 mA, against 1.0 A.
  - The 5V_A LDO's input at a 9 V adapter 5 % low is 8.11 V, above the 5.62 V its 5.024 V output and 0.6 V
    dropout (`power.md:474`) need.
- **Headroom: U_OUT on VA_PROTO**, computed by `codecOutputHeadroom()` with `analog.md:105`'s method:
  SBOS724A's guaranteed linear edge, 0.35 V from each rail at RL = 10 kΩ; VMID_PROTO's 1 % divider spread
  and TLC2272A offset; U_OUT's 1.6 mV offset at noise gain 2. VA_PROTO's minimum includes the codec path's
  extra current through d_9v.

  | Adapter | VA_PROTO minimum | U_OUT, guaranteed | Needs |
  |---|---|---|---|
  | 9 V | 8.36 V | **7.57 Vp-p** (−0.13 dB) | 7.677 Vp-p |
  | 9 V − 5 % | 7.91 V | **7.12 Vp-p** (−0.66 dB) | 7.677 Vp-p |
  | 12 V − 5 % | 10.77 V | 9.95 Vp-p | 7.677 Vp-p |

  **A 9 V adapter does not give the board-codec path's output its full level on the guaranteed edge**, as
  CR-SEED-VA-PROTO found for the Seed path's TLC2272 stages; a 12 V adapter does. The edge is stated at
  RL = 10 kΩ, and U_OUT's real load is the common output stage's input (Task 8), not known here. The test
  asserts both the 12 V pass and the 9 V shortfall.

### CR-SEED-PF-TRIP

Controller ruling (the owner may override). `codecSupBlock()` (`circuits/h7-platform/pedal/codec-sup.ts`)
drives Q_PFR's gate, which pulls CODEC_RST_N low, from PF_TRIP, *"high when tripped"* (`power.md:142`).
The prototype has none of the full design's power-fail circuits (spec, Non-goals), so nothing drives
PF_TRIP. **It is tied to GND, its inactive level**, by binding the block's PF_TRIP port to GND: Q_PFR is
held off, and the codec's reset comes from U_CRST and R_CRST alone (EC-CODEC-RESET, `analog.md:63`). The
block itself is unchanged. The cost: on the board-codec build there is no codec reset on a power-fail trip,
so the codec's behaviour as its supply collapses is that of the U_CRST supervisor only.

### CR-SEED-CODEC-PATH-FOOTPRINTS

Controller ruling (the owner may override), under CR-SEED-CODEC-FOOTPRINTS. The parts Task 6 places (the
5V_A LDO and R_5VA, the reused ADC drivers, the difference amplifiers) take Task 4's named packages
(`CODEC_PATH_PACKAGES`), applied with `withFootprints`:

- OPA1688 (U_ADC, U_OUT): SOIC-8 (SBOS724A p. 3). TPS7A4901: DGN0008D without thermal vias.
  EEE-FT1E220AR (C_AC): size code B.
- 10 µF X7R (C_A, C_VBIAS, C_LIN, C_LOUT, op-amp bulk): 1206, as `parts.md:57` and `:83` give.
- 100 nF: 0805 (`parts.md:82`). 10 nF C_NR, C_FF: 0805 (`parts.md:84`, CL21).
- 0.1 % resistors (R_VBIAS, R1, R2, R_F, R_G): 0805, as `analog.md:163` gives its 0.1 % divider.
  R_5VA: 0805 (`power.md:489`).
- Every other resistor, and the small C0G capacitors (C_F 47 pF, C_VIN 2.2 nF): 0603, CR-SEED-CODEC-FOOTPRINTS'
  size for parts the documents give no package.

No new footprint name was needed; every one is a `CODEC_PATH_PACKAGES` constant Task 4 verified on disk,
and the test reads each file and asserts it has SMD pads and no through-hole pad.

## The audio input (plan Task 7)

The block is `audioInBlock()` in `circuits/h7-seed-prototype/blocks/audio-in.ts`; the codec figures and the
checks are `circuits/h7-seed-prototype/levels.ts` (on the nodal solver `nodal.ts`), the analysis networks are
`input-paths.ts`, and the overdrive bound is `overdrive.ts`. `tests/circuits/h7-seed-prototype-audio-in.test.ts`
re-runs every check and `tests/circuits/h7-seed-prototype-nodal.test.ts` checks the solver against hand-worked
answers. The figures quoted below are those tests' results on the day this was written; the tests are the
authority if they drift. Data sheets were fetched and read on 2026-12-02. Revised in fix round 1 after review:
the Seed pin is now AC-coupled (CR-SEED-SEED-COUPLING), R_S is 2.2 kOhm (CR-SEED-SEED-OVERDRIVE), and C1 and R_PD
are different parts (CR-SEED-AUDIO-IN-PARTS).

### CR-SEED-AUDIO-IN

Controller ruling (the owner may override).

- **The common input stage is the full design's, verbatim** (`analog.md` sections 6.2-6.4): R_RF 1.0 kOhm,
  C_RF 100 pF and R_PD 22 MOhm at the jack; C_IN 47 nF; the compensated 0.40000 divider, R1 1.50 MOhm with C1
  110 pF across it, R2 1.00 MOhm with C_T 160 pF at node T; a unity follower. **R2 returns to VMID_PROTO**, the
  prototype's one mid-rail (CR-SEED-VA-PROTO). The divider is kept, as CR-SEED-VA-PROTO requires: the follower
  sees 3.08 Vp-p at full scale, inside the TLC2272's guaranteed follower swing at a 9 V adapter (5.31 Vp-p).
  **R1 and R2 are 1 % here, not 0.1 %**: the ratio may move about 0.1 dB, which the Seed paths' trimmers take up
  and which sits inside the board path's 0.5 dB reach tolerance.
- **The selectors** (`sel_in_l`, `sel_in_r`): pin 1 the Seed level stage's input, pin 2 the follower's output, pin 3
  `CODEC_IN_x`, the + side of the full design's C_AC (`codec-path.ts`). **All three sit at VMID_PROTO DC**: pin 2
  as the follower of a node biased to it, pin 1 through the level stage's input resistor to its virtual node at
  VMID_PROTO, and pin 3 through **r_cbias_x 1 MOhm to VMID_PROTO**, which holds it when the shunt is on the Seed
  side and the ADC driver is not fitted. VMID_PROTO (at least 4.15 V at a 9 V adapter) is above VBIAS_x
  (5V_A / 2, 2.51 V), so C_AC's polarity holds. The test solves the DC network in both configurations at
  VA_PROTO's 9 V minimum and its 12.6 V maximum.
- **The Seed level stage** (one per channel, a TLC2272 unit): inverting about VMID_PROTO, R_LIN 22.0 kOhm in,
  feedback R_LF 15.0 kOhm plus a 10 kOhm trimmer wired as a rheostat, so the gain is -(15 k + trim x 10 k) / 22 k,
  0.682 to 1.136 over the travel and monotonic in it (the test sweeps 101 settings). Jack to Seed pin that is
  0.2748 to 0.4580. **Why this range:** Rev5 needs 0.3707 (2.828 Vp-p from 7.63 Vp-p); Rev7's provisional bounds
  (CR-SEED-REV7-PROVISIONAL) need 0.300 to 0.417; the top is held down by the pin safety check. Then **R_S
  2.2 kOhm** inside the loop (the feedback is taken at LVL_SENSE_x, after it), so it does not change the gain
  (CR-SEED-SEED-OVERDRIVE), and **C_SEED** to the Seed pin with a 1 MOhm bleed (CR-SEED-SEED-COUPLING).
- **Polarity:** the Seed path inverts once (the level stage) between the jack and the Seed's codec; the board path
  inverts once (U_ADC, `analog.md` section 6.5). Both reach their codec with the same polarity. Whether the Seed
  path is non-inverting jack to jack depends on Task 8's output side, which counts it and, if it inverts once,
  says in the firmware note that the Seed path's samples are negated.
- **VA_PROTO allocation** (CR-SEED-VA-PROTO): two TLC2272 duals, `u_in` (the common stage) and `u_lvl` (the Seed
  level stages), as VA_ALLOCATION gives this task; each with 100 nF + 10 uF on VA_PROTO (PWR-11). Peak output
  current at full scale and full trim: follower 0.16 mA (driving the ADC driver), level stage 0.16 mA into Rev5's
  input and 0.32 mA into Rev7's 7 kOhm stand-in, each under the 1 mA per channel. With C_SEED in place no op-amp
  here sources DC into a load: the level stage's only DC path is its own feedback to a virtual node at VMID_PROTO.
- **Check results** (`levelReach` and `pinSafety`, 101 trim settings, both channels; `pinSafety` uses the Seed
  codec pin's own bias, which C_SEED now makes true for every revision):

  | Path | levelReach | pinSafety |
  |---|---|---|
  | seed-rev5 | pass | pass (pin -0.10 to 3.40 V at full trim, against -0.3 to 3.6 V) |
  | board | pass (3.045 Vp-p against 3.014, +0.09 dB, no trimmer) | pass |
  | seed-rev7 | pass at every corner of the provisional bounds | **open**: 2 of 4 corners pass; the worst, at the bias's 0.90 V bound with the header gain at its +1 dB bound (1.122) and full trim, swings the pin -1.06 to 2.86 V. Corrected in the final review from -0.66 V, which was the first failing corner `pinSafety` happened to report (header gain at -1 dB), not the worst; `pinSafety` now quotes the worst corner |

  With the trimmer at either end of its +/-20 % tolerance (Piher PT6 p. 1) seed-rev5 still passes both; at +20 %
  the pin's low extreme is -0.24 V, 0.06 V inside the -0.3 V maximum.
- **Not modelled:** the 2-8 pF parasitic at node T that `analog.md:172` counts on, so the follower's 1 kHz gain
  reads 0.403 rather than 0.400 (+0.07 dB); op-amp swing and offset, checked separately on the guaranteed rows. The
  input passband (`analog.md` section 6.7) is **not re-derived** for the TLC2272 and these through-hole parts; that
  re-check is open for the plan.
- **Open observation (review fix round 1, item 9):** at power-up VMID_PROTO rises with a time constant of about
  0.5 s (power.ts, 2 x 100 kOhm and 10 uF) and couples through C_SEED and C33 into Rev5's 20 kOhm input (36 ms):
  roughly 6.3 V x 36 / 500 = 0.45 V of transient at the WM8731 pin, inside its -0.3 to 3.6 V range about its
  1.65 V bias when the Seed is powered; with the Seed unpowered its range is not stated. Not tested; measured at
  bring-up if it matters.

### CR-SEED-AUDIO-IN-PARTS

Controller ruling (the owner may override). Through-hole parts for the values CR-SEED-AUDIO-IN sets. Read with
`bun run parts lookup` and `search` on 2026-12-02; stock moves.

- **C_RF 100 pF C0G 2 % 100 V:** KEMET **C315C101G1G5TA**, 2.54 mm leads; Mouser 80-C315C101G1G, 9,994 in stock,
  1.25 USD; Digi-Key 399-13906-ND, 1,152.
- **C1 110 pF C0G 1 % 25 V:** KEMET **C320C111F3G5TA**, 2.54 mm leads; Mouser 80-C320C111F3G5TA, **216 in stock**.
  The value is unchanged, so no response is re-derived. Fix round 1: the first choice, C326C111GAG5TA (2 %, 250 V),
  showed no stock at either supplier. 25 V is enough: C1 sits between two nodes at VMID_PROTO and carries only the
  signal's share across R1 (0.6 of a step at the jack).
- **C_T 160 pF C0G 1 % 250 V:** KEMET **C326C161FAG5TA**, 2.54 mm leads; Mouser 80-C326C161FAG5TA, 433 in stock,
  1.38 USD.
- **C_IN 47 nF C0G 5 % 50 V:** TDK **FG16C0G1H473JNT00**, 2.5 mm leads; Mouser 810-FG16C0G1H473JNT0, 398 in stock.
- **R_PD 22 MOhm 5 %:** Vishay **VR25000002205JA100** (VR25, high-ohmic); Mouser 594-VR2522M5%, 2,591 in stock,
  0.40 USD; Digi-Key BC4881CT-ND, 345. **Data sheet:** Vishay document 28907, revision 03-Jun-2025,
  https://www.vishay.com/docs/28907/vr25vr37vr68.pdf: p. 2, VR25 at +/-5 % covers 100 kOhm to 22 MOhm (E24); p. 8,
  body diameter 2.5 mm max, L1 6.5 mm max, L2 7.5 mm max, leads 0.58 mm. **Footprint**
  `Resistor_THT:R_Axial_DIN0207_L6.3mm_D2.5mm_P10.16mm_Horizontal`: its 10.16 mm pitch clears L2's 7.5 mm and its
  0.8 mm drills take the 0.58 mm leads; its drawn body is 6.3 mm against the VR25's 6.5 mm maximum, a 0.2 mm
  difference the layout's courtyard check sees. Fix round 1: the first choice, KOA RK1/4LCT52R226G, had no data
  sheet that could be fetched (none at Mouser; KOA's site returned no PDF).
- **C_SEED, 10 uF 50 V bipolar:** Nichicon **UES1H100MPM** (CR-SEED-SEED-COUPLING); Mouser 647-UES1H100MPM, 9,704 in
  stock; Digi-Key 493-15033-ND, 10,445. **Data sheet:** Nichicon CAT.8100N,
  https://www.nichicon.co.jp/english/series_items/catalog_pdf/e-ues.pdf: p. 1 bi-polarized, rated 16-50 V, lead
  spacing 3.5 mm and lead diameter 0.6 mm at 8 mm diameter; p. 2 UES1H100MPM, 10 uF 50 V, 8 x 11.5 mm. **Footprint**
  `Capacitor_THT:C_Radial_D8.0mm_H11.5mm_P3.50mm`, the non-polarised radial outline at that size.
- **Resistors, MFR-25FBF52** (CR-SEED-PASSIVES): -1K (Mouser 93,158 in stock), -1M (13,029), -1M5 (Mouser 0,
  **Digi-Key 13-MFR-25FBF52-1M5-ND, 2,108**), -22K (14,567), -15K (11,798), -2K2 (15,667, CR-SEED-SUPPLY-PASSIVES).
- **Trimmers, 10 kOhm linear:** Amphenol Piher **PT6KV-103A2020** (Mouser 531-PT6KV-10K, 10,889 in stock, 0.62
  USD), the RM-065 pattern of CR-SEED-PASSIVES. Piher PT6 data sheet
  (https://www.pk-components.de/fileadmin/Datenblaetter/PIHER/11-PT6v03.pdf, p. 1): tolerance +/-20 % for
  220 Ohm to 1 MOhm, residual resistance 0.5 % Rn, 0.1 W linear.
- **Footprints:** the ceramics take CR-SEED-PASSIVES' `Capacitor_THT:C_Disc_D5.0mm_W2.5mm_P2.50mm` (the KEMET
  parts' leads are 2.54 mm); the resistors the 0207 footprint; the trimmers
  `Potentiometer_THT:Potentiometer_Runtron_RM-065_Vertical`; the selectors CR-SEED-HEADERS' 1 x 3 header.

### CR-SEED-SEED-COUPLING

Controller ruling (the owner may override), fix round 1, after review: the level stage held the Seed pin at
VMID_PROTO (4.2-6.3 V), and a Rev7 that couples pin 16/17 straight to its PCM3060 input would put that pin above its
4.575 V maximum at every trim, with no signal.

- **C_SEED, 10 uF bipolar, between each Seed level stage (after R_S, at LVL_SENSE_x) and SEED_AUDIO_IN_x**, and
  **R_SEED_BLEED 1 MOhm from SEED_AUDIO_IN_x to GND**, so none of our DC reaches the Seed pin whatever the revision
  couples it to. The test solves the DC network with each Seed load, both configurations, trim 0 and 1, and
  VA_PROTO at 8.40 V and 12.6 V: the Seed pin sits at 0 V and LVL_SENSE_x at VMID_PROTO.
- **Bipolar, not polarised:** our side sits at VMID_PROTO (4.15-6.30 V); the Seed side is at the bleed's 0 V on a
  Rev5 (C33 blocks the WM8731's 1.65 V) but at Rev7's unpublished pin bias if Rev7 DC-couples it, and during
  power-up our side starts from 0 V. A bipolar part takes either sign, so no polarity rests on the unknown.
  DC across it is at most 6.3 V plus a Rev7 bias, against its 50 V rating.
- **The bleed** holds the Seed pin's side at a DC level with no Seed fitted or a Rev5's C33 in series. On a Rev7
  that DC-couples the pin to a 10 kOhm input at its 0.5 VCC centre, 1 MOhm pulls that centre by about 1 %.
- **The corner** of C_SEED into the Seed's input is below 20 Hz in every case the test solves (pin voltage over
  LVL_SENSE at 20 Hz above 0.707): Rev5, C_SEED in series with C33 2.2 uF (1.80 uF) into the WM8731's 20 kOhm
  minimum, 4.4 Hz (0.977 at 20 Hz); Rev7, 10 uF into the 7 kOhm and 13 kOhm stand-ins (`analog.md:190`'s spread of
  the PCM3060's 10 kOhm typical), 2.3 Hz and 1.2 Hz (0.994 and 0.998 at 20 Hz). A coupling capacitor inside a Rev7,
  if it has one, adds a corner this cannot bound.
- **`pinSafety` now rests on the Seed codec pin's own bias** (Rev5 1.65 V verified; Rev7's provisional 0.90-2.40 V
  unchanged), which C_SEED makes true; the results are in CR-SEED-AUDIO-IN's table.
- **Bring-up step for Task 12, before a Rev7 is seated:** with the board unpowered, measure the DC resistance from
  Seed pin 16 and pin 17 to the codec's input (PCM3060 VINL, VINR). That says whether the Rev7 couples the pin
  through a capacitor or DC-couples it, which settles part of CR-SEED-REV7-PROVISIONAL's pin bias.

### CR-SEED-SEED-OVERDRIVE

Controller ruling (the owner may override), fix round 1, after review: driving the Seed level stage past full scale
can push current into the Seed codec's input pin. **Accepted, with a computed bound**, rather than prevented by a
clamp at the header.

- **The bound** (`overdrivePinCurrent`, `overdrive.ts`; the test asserts it): the level stage's output swings at
  most 0 to 12.6 V (VA_PROTO's maximum; SLOS190H p. 1, output swing includes both rails, which over-states the p. 8
  guaranteed rows); C_SEED (and C33 on Rev5) carries a rail-to-rail step to the pin from its bias; the pin's clamp is
  taken at its supply rails with no diode drop, since neither data sheet gives the clamp's forward voltage (WM8731
  Rev 4.0 p. 6 and SLAS533B p. 2 give only -0.3 V to supply + 0.3 V); only R_S limits the current.
  Peak = max(bias + 12.6 V - supply, 12.6 V - bias) / R_S.
- **R_S raised from 1.0 kOhm to 2.2 kOhm** so the bound sits inside the PCM3060's rating. It is inside the loop, so
  the gain is unchanged; the op-amp swings an extra 2.2 mV per uA of load, inside its headroom (the test checks
  the level stage's output swing at a 9 V adapter).
- **Results:** Rev5 (bias 1.65 V, AVDD 3.3 V) **4.98 mA peak, unrated**: the WM8731's data sheet states no input
  current. Rev7 (bias 0.90-2.40 V, VCC at its ruled 4.275 V low) **5.32 mA peak**, inside the PCM3060's
  **+/-10 mA** (SLAS533B p. 2, input current, any pin except supplies). Each peak is a transient on an overdriven
  edge, decaying with R_S and the series coupling capacitance.
- **Bring-up rule for Task 12:** every level trimmer starts at minimum, and the input is not driven past full scale
  with a Seed fitted.

### CR-SEED-REV7-PROVISIONAL

Controller ruling (the owner may override). Rev7's onboard network between pins 16-19 and its PCM3060 is
unpublished (contract S-11; split spec section 16 lists no Rev7 schematic). Nothing here is a verified Rev7
figure; each is a bounded assumption in `CODEC_PATHS["seed-rev7"]`, and a check resting on one passes only if it
passes at every corner of the bounds, else it is open.

- **What is published:** DS120 p. 12 (Daisy Seed datasheet v1.2.0): the PCM3060 in *"H/W Mode, Single-ended
  VoutX"*, *"Analog VCC 4.5V provided by on board LDO"*. SLAS533B p. 3: input full scale 0.6 VCC, centre 0.5 VCC,
  input impedance 10 kOhm; p. 4: single-ended output 0.8 VCC; p. 2: VINL/VINR -0.3 V to VCC + 0.3 V, input current
  +/-10 mA.
- **Full scales:** 0.6 x 4.5 V and 0.8 x 4.5 V, each **+/-5 %** for the LDO, whose accuracy is unpublished: input
  2.565 to 2.835 Vp-p, output 3.42 to 3.78 Vp-p. The absolute maximum is taken at the low VCC: 4.575 V.
- **headerToCodecGain:** Rev5's (SCH-R5 sheet 4: R24 0R, C33 2.2 uF into the WM8731's 20 kOhm minimum, 0.99999 at
  1 kHz) **+/-1 dB**: 0.891 to 1.122. The Seed level trimmer covers the whole bound (CR-SEED-AUDIO-IN).
- **pinBiasV:** Rev5's 1.65 V **+/-0.75 V**: 0.90 to 2.40 V, wide enough to hold the PCM3060's own centre, 0.5 VCC
  (2.14 to 2.36 V over the VCC bound). This is the bias the Rev7's own network sets: since fix round 1, C_SEED keeps
  our VMID_PROTO off the pin (CR-SEED-SEED-COUPLING), so a DC-coupled Rev7 is not a corner this bound misses.
- **The input load,** for the op-amp current and C_SEED's corner only: a resistance straight to AC ground at the
  pin, 7 kOhm and 13 kOhm (`analog.md:190`'s spread of the PCM3060's 10 kOhm typical), with nothing between.
- **Result:** Rev7's level reach passes at every corner; its **pin safety is open**: at the bias's 0.90 V bound, the
  header gain's +1 dB bound and the trimmer's full travel the pin would swing to -1.06 V (to 2.86 V at the top). Corrected
  in the final review from -0.66 V: `pinSafety` then reported the first failing corner (header gain at -1 dB), not the
  worst, and now reports the worst; the result (open) and the ruling below are unchanged. **Settled by** bring-up on a Rev7 Seed (Task 12): with
  the board unpowered, the DC resistance from pin 16/17 to VINL/VINR (CR-SEED-SEED-COUPLING's step); then the 1 kHz
  transfer from pin 16/17 to VINL/VINR, the DC level at VINL/VINR with the Seed running, and the codec's VCC; or an
  Electrosmith statement of the network. Until then, on a Rev7 the trimmer starts at minimum and is set from a
  measured level, not turned to its end.
- **WM8731's source.** Cirrus's current WM8731 data sheet (v4.9) refused the fetch (access denied, 2026-12-02); the
  Rev5 figures are read from Wolfson's **WM8731 Production Data Rev 4.0, February 2005**, hosted by a third party
  (SparkFun, https://cdn.sparkfun.com/datasheets/Dev/Arduino/Shields/WolfsonWM8731.pdf), and **not cross-checked
  against the current revision**: p. 6 analogue inputs AGND - 0.3 V to AVDD + 0.3 V, no input current stated; p. 7
  line input 1.0 Vrms x AVDD/3.3 at 0 dB, RINLINE 20 kOhm minimum, 30 kOhm typical, VMID AVDD/2; p. 8 line output
  1.0 Vrms x AVDD/3.3; p. 20 the line inputs biased internally to VMID. The Rev5 input full scale assumes the
  WM8731's line input gain at 0 dB, which firmware sets. Rev5's AVDD is taken at its 3.3 V nominal for both the bias
  and the absolute maximum, which move together with it.

## The audio output (plan Task 8)

The blocks are `audioOutBlock()` in `circuits/h7-seed-prototype/blocks/audio-out.ts` and `bypassBlock()` in
`circuits/h7-seed-prototype/blocks/bypass.ts`; the analysis networks and output level paths are
`circuits/h7-seed-prototype/output-paths.ts` (on Task 7's `levels.ts` and `nodal.ts`), and the coil-drive figures
`circuits/h7-seed-prototype/bypass-drive.ts`. `tests/circuits/h7-seed-prototype-audio-out.test.ts` and
`tests/circuits/h7-seed-prototype-bypass.test.ts` re-run every check; the figures below are their results on the day
this was written, and the tests are the authority if they drift. Data sheets were fetched and read on 2026-12-02.
The polarity count is stated for the firmware in `docs/h7-seed-prototype/firmware-notes.md`.

### CR-SEED-AUDIO-OUT

Controller ruling (the owner may override). Per channel x = L, R:

- **The Seed level stage** (a TLC2272 unit, `u_olvl`): C_SO from Seed pin 18 or 19 (CR-SEED-SEED-OUT-COUPLING), then
  inverting about VMID_PROTO, R_OLIN 20.0 kOhm in, feedback R_OLF 36.0 kOhm plus a 20 kOhm trimmer as a rheostat:
  gain -(36 k + trim x 20 k) / 20 k, 1.80 to 2.80, monotonic over the travel (the test sweeps 101 settings). Its output
  is the selector's Seed-side pin, at VMID_PROTO DC through the feedback. **Why this range:** codec pin to jack, Rev5
  needs 2.73 (7.59 Vp-p from the WM8731's 2.828 Vp-p, through Rev5's network and the common stage); Rev7's provisional
  bounds need 1.82 to 2.53. **Why 20 kOhm in:** the WM8731's line output is specified into 10 kOhm (Rev 4.0 p. 8), and
  Rev5's R29 47 kOhm in parallel with R_OLIN leaves the codec 13.9 kOhm at 1 kHz (14.5 kOhm at 20 Hz); with the 10
  kOhm trimmer of Task 7 no input resistance both met that and gave the 1.5:1 range, hence the 20 kOhm trimmer
  (CR-SEED-AUDIO-OUT-PARTS).
- **The selectors** (`sel_out_l`, `sel_out_r`): pin 1 the level stage's output, pin 2 the centre, pin 3 `CODEC_OUT_x`,
  Task 6's difference amplifier output. All three sit at VMID_PROTO DC: pin 3 through **r_cobias_x 1 MOhm to
  VMID_PROTO**, which holds it when U_OUT is not fitted (U_OUT's own output sits at VMID_PROTO through R_G when it is);
  the centre through **r_obias_x 1 MOhm** with no shunt on. The test solves DC in both configurations at VA_PROTO's
  9 V minimum (8.396 V) and its 12.6 V maximum, trim 0 and 1.
- **The common output stage** is `analog.md` sections 7.3-7.4 verbatim (C_DC 22 uF, R_B 100 kOhm, R_S 100 Ohm after
  the feedback tap, C_O 220 pF C0G), **after a TLC2272 unity follower** (`u_ocom`). The follower is there for the Task 6
  carry: SBOS724A guarantees the OPA1688's 0.35 V edge only into 10 kOhm (`analog.md:119`), and the passive network
  alone presents about 9.2 kOhm. With the follower, the stage driving the selector sees 83 kOhm (the centre's 90.9 kOhm
  in parallel with r_cobias_x), asserted at 20 Hz, 1 kHz and 20 kHz to be at least 10 kOhm. The follower is
  non-inverting, so the board path keeps `analog.md:198`'s polarity.
- **The follower is AC-coupled and biased at VBIAS_OUT, 0.421 VA_PROTO**, not at VMID_PROTO: C_OIN 10 uF bipolar
  (UES1H100MPM) from the centre, R_OCBIAS 100 kOhm to VBIAS_OUT, a 33 kOhm / 24 kOhm divider from VA_PROTO with 10 uF
  at the node, shared by both channels. **Why:** a follower's input stops 1.5 V under VDD+ (SLOS190H p. 5) and its
  output reaches 0.15 V over GND at 500 uA (p. 8); centred on VA_PROTO / 2 it would clip first at the top, at
  **5.31 Vp-p** guaranteed at a 9 V adapter. Centred at 0.421 VA_PROTO, the two limits balance: **6.64 Vp-p** at a 9 V
  adapter, against the level stage's own 6.81. The coupling keeps the centre at VMID_PROTO, as the selector requires.
  The divider draws 0.22 mA at 12.6 V, now in `railVaBudget()` (29.1 mA, x 1.5 = 43.6 mA against the LM2940's 1 A).
- **Headroom** (SLOS190H guaranteed rows; the op-amp must swing 7.677 Vp-p, `analog.md:203`): at a 12 V adapter 5 %
  low, the level stage 9.20 Vp-p and the follower 8.70 Vp-p, both pass. **At a 9 V adapter neither does**: level stage
  6.81 Vp-p, follower 6.64 Vp-p (6.36 and 6.12 at 9 V - 5 %), about 1.2 dB short, as CR-SEED-VA-PROTO found for the
  Seed path and CR-SEED-CODEC-PATH-SUPPLY for U_OUT. The test asserts both the 12 V pass and the 9 V shortfall.
- **VA_PROTO allocation** (CR-SEED-VA-PROTO): two TLC2272 duals, `u_olvl` and `u_ocom`, each with 100 nF + 10 uF.
  **The count is now real**: the test counts the duals on VA_PROTO over `powerBlock`, `audioInBlock` and
  `audioOutBlock` (u_vmid, u_in, u_lvl, u_olvl, u_ocom: five) and their signal channels (eight), replacing Task 7's
  test line that added Task 8's two by hand. Peak output current at full level, trim 1, 1 kHz and 20 kHz: the follower
  442 uA (Seed path) and 428 uA (board path), the level stage 114 uA, each under VA_ALLOCATION's 500 uA sink figure.
- **Check results** (`levelReach`, 101 trim settings, both channels; codec pin to FX_OUT_x into 10 kOhm):

  | Path | levelReach | jack level over the trim travel |
  |---|---|---|
  | seed-rev5 | pass (also with the trimmer at -20 % and +20 %, Piher PT6 p. 1) | 5.01 to 7.79 Vp-p against 7.59 |
  | board | pass (no trimmer) | 7.593 Vp-p, `analog.md:203`'s figure |
  | seed-rev7 | pass at every corner of the provisional bounds | 5.40 to 8.40 Vp-p at the low source bound, 7.51 to 11.69 at the high |

  `pinSafety` is not applied on the output side: no codec pin is downstream of an output stage, so an output path
  names none, and `pinSafety` now refuses a path without one (`levels.ts`, `LevelPath.pin` optional) rather than pass
  it. The current into the Seed's output pin is bounded instead (CR-SEED-SEED-OUT-COUPLING).
- **Passband** (not re-derived for the full chain, only codec pin to jack, the codecs' own responses not counted):
  within 0.5 dB at 20 Hz and 20 kHz on every path (`analog.md:80`'s requirement); Rev5 -0.36 dB at 20 Hz, most of it
  the Seed's own C54 2.2 uF into R29 in parallel with R_OLIN; board -0.01 / -0.06 dB.
- **Polarity:** codec pin to jack, the Seed path inverts once (the level stage) and the board path once (U_OUT). With
  the input side's one each (CR-SEED-AUDIO-IN), **both paths invert twice jack to jack**, so neither path's samples are
  negated. The test counts it from the model's phase at three trims and checks `firmware-notes.md`'s table. The count
  takes each codec's own conversion as not inverting; the firmware note names the bench check.
- **Rev7, provisional** (CR-SEED-REV7-PROVISIONAL's method on the output side): Rev7's network between its PCM3060 and
  pins 18/19 is unpublished, so its path drives the header itself, at the PCM3060's single-ended full scale (0.8 VCC,
  4.5 V +/-5 %: 3.42 to 3.78 Vp-p) times Rev5's codec-to-header gain (0.9949 at 1 kHz, computed into this stage) +/-1
  dB: 3.03 to 4.22 Vp-p. Settled by measuring Rev7's pin 18/19 level at codec full scale (Task 12), or an Electrosmith
  statement of the network.
- **Rev5's output network, as read:** SCH-R5 sheet 4 (DS105 p. 15, "Schematic 4 of 4"), CODEC_LOUT through C54 2.2 uF
  to a node with R29 47 kOhm to AGND, then R30 100 Ohm to AUDIO_OUT_L; C55, R28 and R31 for R. **Read from the sheet's
  105 ppi raster**, where the designators are legible only just; the values (2.2 uF, 47 K, 100 R) are clear. The
  WM8731's output resistance is not published; its line output is taken as an ideal source.

### CR-SEED-SEED-OUT-COUPLING

Controller ruling (the owner may override), given in the Task 8 dispatch: mirror Task 7's CR-SEED-SEED-COUPLING on the
output side.

- **C_SO, 10 uF bipolar (UES1H100MPM), in series at the input of each Seed output level stage**, from SEED_AUDIO_OUT_x
  (pin 18 or 19), and **R_SO_BLEED 1 MOhm from the pin to GND**, so our VMID_PROTO never reaches the Seed's output pin,
  whatever Rev7's unpublished network couples it to. Bipolar for the reason C_SEED is: the Seed side sits at Rev5's
  R29-held 0 V, or at a Rev7's unknown bias if it DC-couples the pin.
- **Corner:** C_SO into R_OLIN is 0.8 Hz. From the codec pin to the level stage's output at 20 Hz against 1 kHz, the
  test asserts above 0.707: Rev5 (with its own C54 and R29) 0.961, Rev7 (the header driven directly) 0.999.
- **DC:** the test solves DC with Rev5's network and with no Seed, VA_PROTO at 8.396 V and 12.6 V, trim 0 and 1: the
  Seed pin sits at 0 V.
- **The current our side can put into the Seed's output pin** (`seedOutPinCurrent`): C_SO settles to VMID_PROTO less
  the pin's DC; when the level stage's inverting node leaves VMID_PROTO (power-down, every rail falling to 0 V; or the
  stage unpowered), that step reaches the pin through C_SO with only R_OLIN to limit it, the pin taken as held at its
  rail. VMID_PROTO's highest, 12.6 V through the 1 % divider, 6.36 V: **0.318 mA**. Rev7: inside the PCM3060's +/-10
  mA (SLAS533B p. 2, any pin except supplies). Rev5: the WM8731 data sheet rates no pin current; Rev5's own R30 100 Ohm
  and C54 sit between the pin and the codec, and are not credited.

### CR-SEED-AUDIO-OUT-PARTS

Controller ruling (the owner may override). Through-hole parts for the values CR-SEED-AUDIO-OUT sets. Read with
`bun run parts lookup` on 2026-12-02; stock moves.

- **Trimmers, 20 kOhm linear:** Amphenol Piher **PT6KV-203A2020** (Mouser 531-PT6KV-20K, 1,049 in stock, 0.54 USD),
  the same PT6 family as Task 7's 10 kOhm (Piher PT6 data sheet p. 1, +/-20 % for 220 Ohm to 1 MOhm), footprint
  `Potentiometer_THT:Potentiometer_Runtron_RM-065_Vertical`. Tested at both ends of the +/-20 %: Rev5 still reaches
  (top gain 2.56 at -20 %, -0.41 dB from 7.59 Vp-p).
- **C_O, 220 pF C0G 5 % 100 V:** Vishay **K221J15C0GH5TL2** (document 45171, rev. 05-Sep-2025, p. 2 ordering code: 221
  = 220 pF, J +/-5 %, size 15, C0G, H = 100 VDC, 5 = 0.50 mm leads, T tape, L2 straight 2.5 mm); Mouser
  594-K221J15C0GH5TL2, 17,933 in stock, 0.40 USD; Digi-Key BC1058TR-ND. CR-SEED-PASSIVES' ceramic family and footprint
  `Capacitor_THT:C_Disc_D5.0mm_W2.5mm_P2.50mm`. KEMET's C315C221 parts showed 0 in stock.
- **C_DC:** CR-SEED-DC-BLOCK's UPJ1V220MDD (35 V; at most 12.6 V across it). **C_SO, C_OIN:** CR-SEED-AUDIO-IN-PARTS'
  UES1H100MPM. **VBIAS_OUT's 10 uF:** CR-SEED-SUPPLY-PASSIVES' ECA-1VM100.
- **Resistors, MFR-25FBF52** (CR-SEED-PASSIVES), Mouser stock on 2026-12-02: -20K (30,806), -36K (62,327), -100R
  (42,941), -100K (27,367), -1M (13,029), -33K (24,963), -24K (78,644); for the bypass block -3K9 (3,288) and -15K
  (11,798).

### CR-SEED-BYPASS

Controller ruling (the owner may override). `bypassBlock()` is the full design's `jacks_byp`
(`circuits/h7-platform/pedal/jacks-byp.ts`, `bypass-relay.md` section 2.1) in Task 4's through-hole parts.

- **Jacks:** the four NMJ6HCD2 (CR-SEED-KEPT) as TS, the right input's tip-normal on the left tip (`bypass-relay.md:125`).
  **No jack ESD part**: CR-SEED-OPEN-ESD is open and applies here; the jacks are left without it, and the test asserts
  that no part but the jacks and relays touches a jack net. Task 9 holds the MIDI, USB and DC jacks.
- **Relays:** G6K-2P-Y-DC3 (CR-SEED-RELAY). The through-hole part's terminal numbers and internal connections match the
  G6K-2F-Y's (Omron K106-E1-11 PDF p. 6: the G6K-2P-Y drawing is a bottom view, the G6K-2F-Y's a top view, the same
  numbers on the same contacts, coil + at 1), so `bypass-relay.md:97-101`'s pin map is carried unchanged. Coils on
  V_COIL. `RELAY_CONTACTS` in the block states each state's contact pairs; the test derives continuity from it:
  **coils off, IN_TIP_x reaches OUT_JACK_x and neither reaches FX_IN_x or FX_OUT_x; coils on, the reverse**; a relay
  with NC and NO swapped fails it (a negative control).
- **Drive:** Q_BYP the TN0702N3-G (CR-SEED-NFET; pads CR-SEED-RELAY-DRIVER-PINS), R_RELAY_EN 3.9 kOhm and R_BPD 15.0
  kOhm (`bypass-relay.md:113-114`, R-13), suppressors 1N4148-TAP and 1N5242B per coil (CR-SEED-RELAY-DRIVER).
  **Q_PFG is not carried**: the full design's power-fail override has nothing to drive it here (spec Non-goals), so the
  prototype has no relay release on a power-fail trip; the relays release when RELAY_EN falls or the Seed loses power,
  through R_BPD. **What that costs, on this board** (fix round 1; `powerDownStepV`, `output-paths.ts`): C_DC holds the
  follower's DC, VBIAS_OUT = 0.421 VA_PROTO, against the jack's 0 V, and when the follower collapses that whole voltage
  can step onto the jack. Its upper bound, the divider's 1 % resistors at their limits plus the TLC2272A's offset, is
  **5.37 V at VA_PROTO's 12.6 V maximum, 4.61 V at a 12 V adapter 5 % low and 3.58 V at a 9 V adapter's 8.396 V**.
  (The full design's figure, 4.10 V into 10 kOhm from its 4.27 V mid-rail, `analog.md:233`, is context only: it is a
  time-domain result for another bias.) The full design prevents it by opening the output relay before the analog
  rail reaches VMID + 0.1 V (R-PF-1). Here nothing orders the coil supply's fall (the R-78E on VIN_9V) against
  VA_PROTO's (the LM2940 on VIN_9V) or the Seed's, so the pop is not prevented by design. **Bring-up (Task 12):** watch
  the output jack into 10 kOhm as the adapter is pulled, at the adapter used, and compare the step against these
  bounds.
- **Coil voltage** (`coilDrive()`): V_COIL at 3.201 V (3.3 V less RECOM's +/-3 % typical, the only accuracy it
  publishes), coil 91 Ohm -10 %, both coils through the FET at its VGS = 2.0 V row, 5.0 Ohm (DSFP-TN0702 p. 2): **2.85 V
  at 25 C against the 2.4 V must-operate** (K106-E1-11 p. 3). The gate reaches 2.58 V on the full design's figure
  (`architecture.md:266`, the same divider at a 3V3_D of 3.274 V); the Seed's 3V3_D tolerance is unpublished
  (contract S-2). The 5.0 Ohm row is stated at 50 mA; the coils draw about 70 mA, so it is not a guaranteed figure
  at this current.
- **Not carried: the full design's hot relay claim.** At an 85 C coil (`power.md:448`'s 2.978 V must-operate) with
  the FET's resistance raised by its 0.75 %/C maximum tempco, the coil sees **2.80 V, under 2.978 V**; the full design
  meets it with the AO3400A's 68.8 mOhm. The test asserts the shortfall. On a bench at room temperature the 25 C
  margin holds. A lower-resistance through-hole driver would close it; that is CR-SEED-NFET's choice, not changed here.
- **Flyback** (`flybackPeak()`): 3.399 V + VF 1 V + VZ 13.65 V (1N5242B 12.6 V max at 20 mA plus 30 Ohm x the 55 mA
  cold coil current, onsemi 1N5221B/D Rev. 5 p. 2) = **18.05 V against the TN0702's BVDSS at the same -40 C, 18.5 V**
  (20 V minimum, p. 2, x 0.925 read off p. 4's typical "BVDSS Variation with Temperature"; fix round 1, which had
  compared the -40 C current against the 25 C 20 V). **Margin 0.45 V**, and it rests on VF: Vishay 81857's only row is
  1 V at 10 mA, not guaranteed at 55 mA, and a typical curve applied to a minimum. At room temperature the margin is
  about 1.95 V. Bring-up can confirm the drain's peak at turn-off on a scope.
- **Bring-up for Task 12:** with the coils on, RELAY_GATE and RELAY_DRV (expect RELAY_DRV well under 0.4 V); both
  relays pull in at the lowest V_COIL measured; continuity jack to jack with the board unpowered.

### CR-SEED-RELAY-DRIVER-PINS

Controller ruling (the owner may override). Settles the TN0702's lead-to-pad mapping CR-SEED-NFET left to the block.

- **Pads on `Package_TO_SOT_THT:TO-92_Inline`: 1 source, 2 gate, 3 drain** (`NFET_PADS` in `blocks/bypass.ts`).
- **Evidence:** Supertex DSFP-TN0702 C080813 (https://ww1.microchip.com/downloads/en/DeviceDoc/TN0702%20C080813.pdf),
  p. 1 "Pin Configuration": a photograph of the TO-92 with its flat face toward the viewer, leads labelled, left to
  right, SOURCE (left), GATE (the label under the lead ends, by elimination the middle lead) and DRAIN (right); p. 5
  the outline DSPD-3TO92N3, front view, numbering the leads 1, 2, 3 left to right. The KiCad footprint (read on disk)
  draws the flat face's edge on the silkscreen at +y with pads 1, 2, 3 at x = 0, 1.27, 2.54 mm: seen from above with
  the flat face toward the viewer, pad 1 is left.
- **How strong it is:** the drawing is a photograph, not a numbered table, and the GATE label is placed by
  elimination. **Bring-up check, before fitting Q_BYP (Task 12):** a meter's diode test across the leads, red on the
  lead taken as source and black on the drain, shows the body diode's forward drop (VSD up to 1.0 V, p. 2), and no
  other pair does.

## The panel, I/O and Seed sockets (plan Task 9)

The blocks are `panelBlock()`, `ioBlock()` and `seedBlock()` in `circuits/h7-seed-prototype/blocks/` (`panel.ts`,
`io.ts`, `seed.ts`); the figures they are checked against are `circuits/h7-seed-prototype/panel-io-figures.ts`, the
pin-38 check is `circuits/h7-seed-prototype/pin38.ts`, and the 3.3 V loads this task adds are in `supplies.ts`
(`rail3v3Loads`). `tests/circuits/h7-seed-prototype-panel-io.test.ts` re-runs every one over the panel, I/O and Seed
blocks composed with Task 5's `powerBlock` and Task 8's `bypassBlock`; the figures below are its results on the day this
was written, and the test is the authority if they drift. Data sheets were fetched and read on 2026-12-02.

### CR-SEED-PANEL

> **Superseded by the pot swap** (docs/known-gaps.md G329-G331): see "Superseding rulings for the entries the RV16AF-41 and the 10.7 depth carried" (the pot fit) below.

Controller ruling (the owner may override).

- **Control positions** are the full design's (`controls.ts`; CR-PEDAL-CONTROL-NODE, `controlPositionNets`,
  `CONTROL_POSITION`; ids from `VARIANT_POSITIONS`), in Task 4's parts: the RV16AF-41 on its project footprint
  (CR-SEED-POT), the TC-6610 (CR-SEED-KEPT), MFR-25 resistors and the 100 nF radial X7R for C_POS. Both fits are on the
  board; each position is one population `Alternative` `pos<n>_fit`, options `pot: [rv_pos<n>]` and
  `button: [sw_btn<n>, r_pu<n>]` (`CONTROL_FITS`, exported for Task 10's manifest). The pull-up is in the button option,
  so it is never fitted beside a pot, where it would pull the wiper towards the digital supply. The fit stays per effect
  with no default (`pedal-population.ts:13`): a build choice independent of the two audio configurations, one fit per
  position. The test fits all 64 combinations on the panel and checks each wiper node has a pull-up exactly when a
  button is fitted.
- **Footswitches** are the full design's `fsw_led` inputs (power.md:415, R-22, CTL-04): 10.0 kOhm pull-up, 100 nF at the
  node, R_FSW 1.20 kOhm to the contract pin (S-5's series resistance). Each switch, the B3F-1000 (CR-SEED-FOOTSWITCH), is
  on its **own hung board** (spec "Outline") with a 1 x 2 header, and the main board has the mating 1 x 2 header:
  `FOOTSWITCH_CONNECTION`'s pins, 1 FSW<f>_SW and 2 GND, on both (`HUNG_BOARDS` names each hung board's two parts). The
  header is Samtec **TSW-102-07-G-S** (the TSW family of CR-SEED-HEADERS; footprint
  `Connector_PinHeader_2.54mm:PinHeader_1x02_P2.54mm_Vertical`, on disk; Mouser 200-TSW10207GS, 238,627 in stock). The
  two headers are joined by a two-wire lead, which is not a board part, like the shunts.
- **LEDs**: WP7113ID, R_LED 100 ohm (power.md:458, R-27) from **V_LED**, the TN0702N3-G as the low-side switch for the
  AO3400A (CR-SEED-NFET), pads 1 source, 2 gate, 3 drain as Task 8 reads them (`NFET_PADS`, CR-SEED-RELAY-DRIVER-PINS),
  gate through 100 ohm from LED<l> with 10.0 kOhm to GND (CR-PEDAL-LED-MOSFET). **18.2 mA** at the rail's highest
  (3.399 V), 1.6 V forward (power.md:458's allowance) and the resistor 1 % low: inside the 20 mA allocation.

### CR-SEED-PULL-UPS

Controller ruling (the owner may override).

- **The six button pull-ups go to 3V3_PU** (controller ruling C, CR-SEED-3V3-RAILS), not 3V3_D: each draws 0.33 mA while
  its button is held, and Seed pin 38 has no published rating (contract S-2).
- **The two footswitch pull-ups go to 3V3_PU too.** The contract lists footswitch pull-ups as a permitted pin-38 load,
  but the reason the button pull-ups moved applies to them unchanged (0.33 mA each while held, an unrated pin), and the
  plan's test is that no pull-up current is drawn from pin 38. They add 0.69 mA to the 3.3 V budget.
- **Nothing on this board is on Seed pin 38.** With the MIDI parts on V_MIDI (CR-SEED-MIDI) and no USB switch
  (CR-SEED-USB), 3V3_D reaches only its socket pad; the test asserts it, and `pin38Findings` traces every LED anode,
  relay coil, MIDI OUT loop and gate pull-up, switch pull-up, MIDI TX and RX pull-up and MIDI logic supply to the
  R-78E's output. Its negative control, a button pull-up moved onto the pin-38 net, is reported.

### CR-SEED-IO

Controller ruling (the owner may override).

- **Expression** is the full design's `expr_ref` (analog.md sections 10-11, CTL-08 to CTL-10) with CR-SEED-EXPRESSION's
  substitutes: U_EXP an MCP6002 (unit A the follower; unit B a follower of GND driving nothing, inside its VSS - 0.3 V
  input range, DS20001733L p. 3), and a BAT43 for each of D_RCLAMP and U_REFBLK. **Q_REFEN, R_ENG and R_CE are not
  carried**: they only drive the LM66100's CE, and the plain diode has none (CR-SEED-EXPRESSION left this to the block).
  The cost CR-SEED-EXPRESSION names stands: the ring reference sits up to 330 mV below VREF_A. Plug detect still reads
  high with no plug: **0.862 VREF_A** at the pin (`detectHighRatio`: the diode's 330 mV maximum, the resistors 1 % the
  wrong way), above VIH 0.7 VDD (DS12110 Table 60, analog.md:340), taking VDD equal to VREF_A at the Seed's nominal 3.3 V,
  since S-10 leaves its tolerance unpublished.
- **No jack ESD part on J_EXP, the MIDI jacks or the USB-C**: CR-SEED-OPEN-ESD (OWN-03) is open and applies to every jack
  this task holds; the test asserts no PESD or USBLC6 part is in the block. The DC jack is Task 5's and carries none either.
- **Spare header**: SPARE1-5 on pins 1-5 and EXP_I2C_SCL, EXP_I2C_SDA on 6 and 7 of the 1 x 7 TSW-107 (CR-SEED-HEADERS),
  bare. The full design's 2.40 kOhm I2C pull-ups (power.md:413) are not fitted: the I2C expansion bus is a non-goal, and
  on this board they would be a pin-38 load. An experiment on the header that needs them brings its own.

### CR-SEED-MIDI

Controller ruling (the owner may override). The owner's *"TRS--type A"* (spec, Decisions).

- **Type A, read from its source:** MMA/AMEI **RP-054**, *Specification for use of TRS Connectors with MIDI Devices*,
  last revised 05/17/2018 (MMA approval 06/08/2018), p. 1 Pin-out Correspondence drawing: a female TRS jack's **tip is
  DIN pin 5, ring pin 4, sleeve pin 2** (`MIDI_TRS_TYPE_A`). Fetched from the MIDI Association's link at
  https://midi.org/specification-for-use-of-trs-connectors-with-midi-devices. The SJ1-3523N footprint's pads are named T,
  R and S on disk. RP-054 p. 1 also advises protection circuitry against a DC-coupled headphone driver plugged into a
  MIDI output; the series RA and RC are the only protection here.
- **MIDI OUT** is the full design's (power.md:460, R-26) with CR-SEED-MIDI-OUT's parts: SN74HC125N gate 1, A on GND,
  OE from MIDI_UART_TX (TX low pulls the gate low: SCLS104F p. 11 Table 8-1), Q_MIDI the LP0701N3-G (DS20005447A p. 6
  Table 3-1: 1 source, 2 gate, 3 drain), RA four 130 ohm to the ring, RC 10 ohm from the tip to GND, the sleeve on GND
  (CA-033 p. 3: the shield may be tied to ground on a MIDI Out). Unused gates 2-4: OE to VCC, A to GND, Y open
  (SCLS104F p. 12 section 9.1), 100 nF at VCC (p. 14 section 10).
- **R_MGP is 1.00 kOhm, not 160 ohm.** The full design sized 160 ohm to turn the AO3401A off inside CA-033's 2 us
  (power.md:460: its 1.00 kOhm and 270 ohm were rejected for that). The LP0701 has CISS 250 pF and CRSS 60 pF maximum
  (DS20005447A p. 3), so 1.00 kOhm turns it off in **0.80 us** at the hot threshold, the full design's method (|VGS(th)|
  0.5 V less 60 C x 4 mV, p. 2; R_MGP 1 % high; the rail's highest). And the SN74HC125's only VOL rows are 6 mA at VCC
  4.5 V and 7.8 mA at 6 V (SCLS104F p. 5); 160 ohm would ask it to sink 22 mA at 3.3 V, where no row applies. At 1.00
  kOhm it sinks **3.43 mA**, inside the 22.18 mA allocation. Not guaranteed: VOL at VCC 3.3 V; if it is under 1.2 V,
  Q_MIDI sees at least 2 V, whose RDS(on) row is 4 ohm (p. 2), negligible beside the loop's 250 ohm.
- **Loop current at its highest 7.96 mA** (allocation 8.46 mA): the rail's highest, RA and RC 1 % low, a CA-033
  receiver's 220 ohm 5 % low and 1.4 V (power.md:443's figures). **Into a shorted ring 105.6 mA** (allocation 112.1 mA);
  each 130 ohm then takes 90 mW of its 250 mW.
- **MIDI IN** is CA-033 p. 3 Figure 2 with the H11L1M (CR-SEED-MIDI-IN): ring (pin 4) to the opto's anode, tip (pin 5)
  through RB 220 ohm to its cathode, D1 a 1N4148-TAP across the LED (cathode on the anode), the sleeve unconnected
  (CA-033 p. 3: no DC path to the receiver's ground; the optional 0.1 uF is not fitted), no ferrites. **RD 270 ohm**, the
  RL every DC and switching row of H11L3M/D p. 3 is stated at, from MIDI_UART_RX to V_MIDI, with 0.1 uF at VCC (p. 5 test
  circuit). Forward current from a CA-033 3.3 V sender **6.12 to 10.5 mA**, from a 5 V sender **4.38 to 7.47 mA**,
  against IF(on) 1.6 mA with note 2's 10 % guard band and the 30 mA maximum (p. 2). **Not guaranteed:** IF(on) is
  stated at VCC 5 V and 25 C; at 3.3 V only the typical p. 4 Fig. 2 applies (it falls below the 5 V value), and Fig. 3
  raises it about 1.24 times at 85 C, still under the 4.38 mA least.
- **Every MIDI part is on V_MIDI**: Q_MIDI's source and R_MGP (the loop and gate current, as the full design has them on
  3V3_P), and also U_MIDIDRV's VCC, R_TXPU and the receiver's VCC and RD. **The full design puts U_MIDIDRV and R_TXPU on
  3V3_D** (R-23, R-28); here that is Seed pin 38, unrated (S-2), and R_TXPU is a pull-up. The SN74HC125, unlike the
  SN74LVC1G07, has no Ioff: it rates an output clamp current for VO > VCC (SCLS104F p. 4, IOK), so its output clamps to
  its VCC. With VCC on pin 38, a powered V_MIDI would push R_MGP's current into an unpowered Seed's 3.3 V. On V_MIDI the
  gate never rises above the buffer's VCC. The cost while both are powered: TX's high level comes from the Seed's 3.3 V
  and the buffer's VCC from the R-78E's (3.201-3.399 V), and the two are unrated against each other.
- **The SN74HC125 at 3.3 V has no data-sheet row** (SCLS104F p. 4 section 6.3 states VCC 2, 4.5 and 6 V). Interpolated
  linearly: VIH 2.42 V at V_MIDI's highest, VIL 0.91 V at its lowest. VOL at the 3.43 mA R_MGP sink has only the 6 mA at
  4.5 V row (0.33 V). These are the figures bring-up checks against, not guaranteed ones.
- **Fix round 1, after review: the Seed powered with the board off, and R_TXS.** The owner will power the Seed from an
  ST-Link or its own USB port (spec lines 226-233), so the board can be off while the Seed runs. **"Both supplies come up
  from the same jack" was wrong for that state.** In it, TX idles high into the HC125's 1OE, and the HC125's input clamp
  to VCC (SCLS104F p. 4 section 6.1, IIK +/-20 mA; section 8.3.3) feeds the unpowered V_MIDI and, through the 0 ohm
  links, all of 3V3_PROTO: V_COIL, V_LED, 3V3_PU, the H11L1M and the R-78E's output. The ruling (controller): keep the
  buffer on V_MIDI and put **R_TXS 1.00 kOhm** in series between MIDI_UART_TX and 1OE, with R_TXPU moved to the buffer side
  (1OE to V_MIDI). `midiTxSeries` (panel-io-figures.ts) computes, and the test asserts:
  - **Board off, Seed on:** at most **3.64 mA** from TX into V_MIDI (TX at VDD's 3.6 V maximum, V_MIDI at 0 V, no diode
    drop credited, R_TXS 1 % low). That is inside the GPIO's 8 mA row (VOH >= VDD - 0.4 V at 8 mA, DS12110 Table 61,
    architecture.md:390, the contract's figure) and under a quarter of the HC125's 20 mA. What that current raises
    3V3_PROTO to depends on the unpowered R-78E and the loads on the rail, which are not published; it is not computed.
  - **TX low:** 1OE at most **0.562 V** (0.4 V VOL, divided towards V_MIDI's 3.399 V through R_TXS 1 % high and R_TXPU 1 %
    low, plus II 1 uA, SCLS104F p. 5) against the interpolated VIL **0.908 V** at V_MIDI's 3.201 V.
  - **TX high:** 1OE stays above the interpolated VIH **2.42 V** for any Seed VDD of at least **2.78 V**; the Seed's
    nominal is 3.3 V, and its tolerance is unpublished (S-2, S-9).
  - The reverse direction: with the Seed unpowered and V_MIDI up, R_TXPU and R_TXS in series can feed at most 0.18 mA towards the
    Seed's TX pin, and RD 270 ohm towards its RX pin. Both are FT pins, which take up to 4.0 V unpowered with 0 mA
    positive injection (architecture.md:247, DS12110 Tables 21-22).
- **The loop's least current is 4.68 mA** (`midiLoopCurrentMin`: the rail's lowest, RA and RC 1 % high, Q_MIDI at its
  VGS -2 V row of 4 ohm, a CA-033 receiver's 1.9 V and 220 ohm 5 % high), at least CA-033 p. 5's own 3.3 V reference
  worst case of 4.472 mA.
- **The 3.3 V budget** (`rail3v3Loads`) gains the footswitch pull-ups (0.69 mA), the buffer's ICC (80 uA, SCLS104F p. 5,
  6 V) and R_TXPU (0.19 mA), and the receiver's ICC (5.0 mA, H11L3M/D p. 3 at 5 V) and RD (12.7 mA while a 0 is
  received): **normal 201.3 mA, x 1.5 = 302 mA against 0.5 A; faulted 305 mA; idle 5.08 mA**, still under the 10 mA
  minimum-load figure CR-SEED-3V3-RAILS rules on. CR-SEED-3V3-RAILS' 182.6 mA was before these loads.
- **Capacitance on the 3.3 V rail** over the power, bypass, panel and I/O blocks: 10.3 uF (Task 5's 10.1 uF and this
  task's two 100 nF), against the R-78E's 220 uF (`rail3v3CapacitanceF`).

### CR-SEED-USB

Controller ruling (the owner may override), under the spec's "What the prototype does instead".

- **The receptacle** is the GCT USB4085-GF-A (CR-SEED-USB-C), pads A1-A12, B1-B12 and SH as the footprint names them on
  disk, wired as the full design's `usb` block: CC1 and CC2 5.1 kOhm to GND (USB-01), D+ and D- each joined across A and B,
  SBU open, VBUS on no rail (USB-02), the shell through 1 MOhm and 4.7 nF 2 kV to GND (USB-05), and the VBUS sense divider
  12.0 kOhm over 20.0 kOhm with 100 nF to USB_VBUS_SENSE, pin 31 (architecture.md:257, CR-PEDAL-VBUS-SENSE-CAP).
- **Not carried:** U_USBSW (the TS3USB221 is leadless, R-14), so **pin 11 USB_EN_N drives nothing** and R_USBEN is not
  fitted; U_ESD (USBLC6-2SC6, no through-hole form; CR-SEED-OPEN-ESD) and its VBUS bypass C_VBUS, whose only purpose is the
  ESD part's pin 5. `USB_NOTES` carries this for the page and the bring-up notes.
- **The USB data links** `usb_links`, the 2 x 2 TSW-102-07-G-D (CR-SEED-HEADERS), in series on both lines: pad 1 USB_DM
  (pin 36), pad 2 the receptacle's D-, pad 3 USB_DP (pin 37), pad 4 the receptacle's D+. A shunt along a row of the
  footprint (pads 1-2 at y 0, 3-4 at y 2.54, read on disk) joins one line. **A shunt across the rows would join D- to D+**;
  no 2 x 2 arrangement prevents that, so the bring-up notes say which way they go. `USB_LINKS` exports the id and the two
  pin pairs for Task 10's population setting. The shunts are off by default; the operating rule is the spec's.

### CR-SEED-HW-REV

Controller ruling (the owner may override). The spec: *"a divider giving the prototype its own HW_REV value ... the
builder picks a value the full design does not use"*.

- **Revision 8** of analog.md section 11's table: R_top **2.49 kOhm** from VREF_A, R_bot **20.0 kOhm** to GND, 100 nF at
  pin 29; nominal ratio 0.8893. The full design's pedal and module straps are revision 1 (`HW_REV_STRAP`, `ID_STRAP`), and
  revision 8 is the code farthest from it.
- **Band** (`hwRevBand`, analog.md section 11's method: 1 % plus 0.65 % TCR non-tracking, ADC +/-1 % of full scale,
  leakage, charge sharing): **0.8758 to 0.9027**, inside its decode thresholds 7.5/9 and 8.5/9, and equal to the table's
  own band for revision 8, which the computation reproduces. The divider draws 0.15 mA from VREF_A, as the full design's
  revision 1 does 0.15 mA (S-2: pin 21 is unrated on a Seed too).

### CR-SEED-IO-PARTS

Controller ruling (the owner may override). Read with `bun run parts lookup` on 2026-12-02; stock moves.

- **C_TIP 1 nF C0G:** Vishay **K102J15C0GF53L2** (document 45171's K series; the suffix F53L2 is the catalog's
  K104K15X7RF53L2 one, `parts/ceramic-100nf-50v-x7r-radial-2.5mm.json`), footprint
  `Capacitor_THT:C_Disc_D5.0mm_W2.5mm_P2.50mm`; Mouser 594-K102J15C0GF53L2, 17,917 in stock.
- **The tip's 10 MOhm:** Vishay **VR25000001005JA100** (document 28907 p. 2: VR25 to 22 MOhm at 5 %, as RESISTOR_22M),
  the 0207 footprint; Mouser 594-5043DM10M00J, 291 in stock; Digi-Key BC4869CT-ND, 880. The MFR-25FBF52-10M lookup gave
  no stock figure at Mouser and no match at Digi-Key.
- **C_SHLD 4.7 nF 2 kV (fix round 1, after review):** Vishay **S472M47Z5UP63K7R**, S series, document 28515 rev.
  08-Sep-2025 (https://www.vishay.com/docs/28515/sseries.pdf): p. 4, Z5U 2000 VDC 4700 pF, **diameter 12.0 mm max**,
  thickness 4.5 mm max; p. 2 ordering code, M = +/-20 %, 6 = 0.60 mm leads, 3 = bulk, 7 = 7.5 mm lead spacing. Footprint
  `Capacitor_THT:C_Disc_D12.5mm_W5.0mm_P7.50mm` (on disk: pitch 7.5 mm, 1.0 mm drills, outline 12.5 x 5.0 mm), which
  covers the body. Digi-Key S472M47Z5UP63K7R-ND, 5,938 in stock; Mouser 594-S472M47Z5UP63K7R showed 0. **Why Z5U is
  enough:** C_SHLD is the shell's high-frequency path to GND beside R_SHLD 1 MOhm (USB-05); nothing about the USB
  signals or any level rests on its value, so a class 2 dielectric's swing with temperature and voltage changes only how
  low that path's corner sits. The full design's own part is a class 2 X7R. **First chosen and withdrawn:** the Y5P
  S472K69Y5PP63K7R, 17.5 mm across on the 16.0 mm footprint, whose body overran its courtyard (review). Neither this
  document's X7R table (p. 6, no 2 kV 4700 pF part) nor the TDK CK45-B3DD472KYVNA (its catalog could not be fetched) was
  taken.
- **Footswitch headers:** TSW-102-07-G-S (CR-SEED-PANEL).
- **Resistors, MFR-25FBF52** (CR-SEED-PASSIVES), Mouser stock on 2026-12-02: -5K1 (8,301), -12K (5,312), -20K (30,806),
  -2K49 (4,472), -1K2 (11,969), -100R (42,936), -18K (7,780), -1K (93,153), -130R (4,056), -10R (14,330), -220R
  (13,792), -270R (18,493), -10K (69,134), -3K3 (16,387), -22K (14,562), -2M2 (10,626), -100K (27,362), -1M (13,029).
- **Data sheets read for this task:** onsemi H11L3M/D Rev. 4 (Sep 2024), https://www.onsemi.com/pub/Collateral/H11L3M-D.PDF;
  TI SCLS104F (Aug 1984, rev. Apr 2021), https://www.ti.com/lit/ds/symlink/sn74hc125.pdf; Microchip DS20005447A (2018),
  the LP0701 link in CR-SEED-MIDI-OUT; MMA/AMEI CA-033 (issued Aug 1 2014),
  https://midi.org/wp-content/uploads/wpforo/default_attachments/1709416667-ca33-MIDI-10-Electrical-Specification-Update.pdf;
  RP-054 above; Vishay 28515 above.

### CR-SEED-PIN21-LOAD

> **Superseded by the pot swap** (docs/known-gaps.md G329-G331): see "Superseding rulings for the entries the RV16AF-41 and the 10.7 depth carried" below.

Controller ruling (the owner may override). Added in the final review's fix round (finding M3): pin 21's load had
been neither budgeted nor carried to bring-up.

- **Why it needs a budget.** Seed pin 21, VREF_A, has **no published current rating** on a Seed (contract S-2,
  `circuits/h7-platform/module-interface.json`: *"No published current rating on pin 38 or pin 21 ... the Seed is
  confirmed at first bring-up"*), and its capacitance limit on a Seed is unpublished too (S-10). This board is the
  first Seed bring-up. So the load is budgeted against the **contract's VREF_A limits**, the ones our own module
  guarantees, as the reference: **10 mA continuous with the 1.5x rule, 15 mA for at most 1 ms, 4 uF external
  capacitance** (module-interface.json, VREF_A `limits`; architecture.md:221 and :227). The 4 uF is verified in the
  contract (`maxExternalCapacitanceUf`, value 4).
- **The budget** is `pin21Budget` (`circuits/h7-seed-prototype/pin21.ts`), tested in
  `tests/circuits/h7-seed-prototype-pin21.test.ts`. It sums every component on VREF_A in the composed board (all six
  positions with pots, the worst case; a button puts nothing on VREF_A) and refuses any it cannot classify. Computed
  at **3.513 V**, the full design's module maximum that the contract's declared loads use; **not a Seed figure** (S-10:
  the Seed's pin 21 tolerance is unpublished), and every current scales with it. Following the full design's
  FIG-VREF-LOAD (analog.md:256-268) with this board's parts:

  | Load | Basis | mA |
  |---|---|---|
  | Six pot tops (RV16AF-41 B10K) | 6 x 3.513 V / 8.0 kOhm (-20 %, R-16's allowance) | 2.635 |
  | Ring reference (BAT43 for the LM66100) | -5 V on the ring through R_REF 3.30 kOhm -1 %, the diode drop taken as 0: 2.606; plus D_RCLAMP's leakage at the BAT43 maximum, 100 uA at 25 V and 100 C (Vishay 85660 Rev. 2.2 p. 2) | 2.706 |
  | U_EXP (MCP6002, both amplifiers) | 2 x 170 uA, IQ maximum per amplifier (DS20001733L p. 3) | 0.340 |
  | HW_REV divider (revision 8) | 3.513 V / (2.49 + 20.0 kOhm) -1 % | 0.158 |
  | **Continuous** | | **5.838** |

  **x 1.5 = 8.76 mA, under 10 mA.** The peak adds U_EXP charging its 1.00 kOhm / 100 nF output filter from 0 V,
  3.513 V / 0.99 kOhm = 3.548 mA: **9.39 mA, under 15 mA** (the full design's own conservative sum, analog.md:268).
  **Capacitance on VREF_A: 0.1 uF** (C_EXP alone; C_RING and the HW_REV capacitor sit behind resistors), **under
  4 uF**. No contract limit is exceeded. The full design declares 6.49 mA; this board's figure is lower mainly because
  the BAT43's leakage maximum is far under the PMEG's allowance and the LM66100's enable network is not carried
  (CR-SEED-IO).
- **What this does not settle.** The 10 mA and 4 uF are our module's figures. On a Seed, pin 21 is an LDO output
  shared with the Seed's own analog loads (S-10), with no published rating, so the budget shows only that this board
  asks no more of pin 21 than the contract allows our module. **Recorded at** bring-up (section 7.2): pin 21 measured
  seated with every pot fitted and the reading recorded. No published figure gives a threshold to settle it against;
  the final re-review dropped an earlier two-reading comparison whose two readings came through different supply routes.

## The board (plan Task 10)

The board is `circuits/h7-seed-prototype/board.ts` (`h7SeedPrototype()`), its manifest and audio paths
`circuits/h7-seed-prototype/manifest.ts`, its designators `circuits/h7-seed-prototype/designators.ts`, its declaration
`boards/h7-seed-prototype/`, and its test `integration/circuits/h7-seed-prototype.test.ts`.

### CR-SEED-BOARD

Controller ruling (the owner may override).

- **Thirteen blocks, thirteen pages.** power, seed, bypass, audio_in, audio_out, then the codec path's six (codec,
  codec_sup, sai_iso, adc_drv, supply, diff), then panel and io. `include()` refuses a network that itself holds
  blocks (`lib/model/include.ts`: *"Include the inner blocks directly in the parent instead"*), so the board includes
  the codec path's six blocks directly (`codecPathParts`, `blocks/codec-path.ts`), under the prefixes
  `codecPathBlock()` gives them, so the ids are Task 6's. Every port binds to the root net of its own name except
  adc_drv's IN_FOLLOW_x, bound to CODEC_IN_x as Task 6 binds it.
- **USB_EN_N, contract pin 11, is a root port**, as the pedal's socket-only spares are (`SOCKET_ONLY_NETS`): nothing on
  this board loads it (CR-SEED-USB), so its net is the socket pad alone.
- **The manifest** (`MANIFEST`): Seed default does not fit the whole codec path (every component of those six blocks,
  the SG-210STF included); board codec fits all of it. No oscillator alternative (CR-SEED-OSCILLATOR). Every selector on
  `seed` in the Seed default and `codec` in the board codec; `usbLinks` `"off"` in both. The six control-fit
  alternatives (`pos<n>_fit`, prefixed `panel_`) are given **no choice** in `MANIFEST`, since the fit is per effect with
  no default (`circuits/h7-platform/pedal-population.ts:13`); a build's manifest is `withControlFits(MANIFEST, fits)`,
  and the test runs all 64 combinations in both configurations.
- **The audio paths run with the relays energised.** Each path passes through a relay as two of its waypoints, COM then
  NO on the input relay and NO then COM on the output relay, from `RELAY_CONTACTS["coils on"]`; the test refuses any
  other relay step, with a control routed through NC. The bypass is never an audio path (Task 8 tests it).
- **The codec output is checked leg by leg**: one path from VOUT+ through C_A and R1 to U_OUT's inverting input, one
  from VOUT- through C_A and R2 to its non-inverting input, each on to the jack. The clock is two paths, the SG-210STF's
  output to SCKI1 (pin 6) and SCKI2 (pin 9). DIN runs from Seed pin 33 to PCM3060 pin 12, the direction it is driven.
- **Drivers** (`AUDIO_PATHS.drivers`): per channel U_IN's output (the input selector's centre), U_OLVL's (the output
  selector's pin 1), U_OUT's (its pin 3), and the SG-210STF's output. The test holds the list complete: every op-amp
  output on any selector pin's net is in it, each output selector's pins 1 and 3 nets carry one, and each input
  selector's centre does. The input selectors' outer pins carry no driver (pin 1 goes into R_LIN, pin 3 into C_AC), so
  only their centre can be listed.
- **VA_PROTO, per configuration**: the Seed default supplies `VA_ALLOCATION`'s five TLC2272 packages from VA_PROTO; the
  board codec adds U_OUT, the OPA1688, as a sixth, which CR-SEED-CODEC-PATH-SUPPLY's budget covers.
- **Pin 38, qualified.** CR-SEED-IO's *"Nothing on this board is on Seed pin 38"* holds for the Seed default. The board
  codec's path, as Task 6 built it from the full design's `sai_iso`, puts U_ISO_M (SN74LVC3G34) and C_ISO_M on 3V3_D,
  Seed pin 38, as the full design does (architecture.md:255). The test asserts those two are the only pin-38 loads in
  the board-codec build. Whether a logic buffer's supply on pin 38 is acceptable on a Seed (contract S-2, unrated) is
  left to the controller; it is not changed here.
- **The page notes** (`PAGE_NOTES`, `NOTES`): the io page carries `USB_NOTES` (Task 9), among them the cross-shunt
  hazard and pin 11 driving nothing; the seed page carries the pin 11 line. Task 11's repair pass writes them on the
  committed sheets, as the h7-pedal's codec page carries its population note.
- **The declaration names no `sch`/`netlist` pair yet**, as `boards/h7-pedal/perfboard.json` named none until its pages
  were drawn: `sch` and `netlist` come as a pair (`tools/perfboard/declaration.ts`), and a declared `sch` that does not
  exist fails `make check`. Task 11 adds the pair with the drawn root. The board test is
  `integration/circuits/h7-seed-prototype.test.ts`, the name `make check` runs for a pcb board (`make/board.mk`
  `NETLIST_TEST`), where the plan named `-board.test.ts`.
- **CR-SEED-PF-TRIP, amended.** PF_TRIP was tied to GND by binding codec_sup's PF_TRIP port to GND. With the block
  included in a board that draws one page per block, both the PF_TRIP and the GND port would bind to GND, and
  `drawingPagesFromNetwork` refuses two ports on one parent net (two hierarchical labels for one net). The net is now
  renamed GND inside the block before it is included (`withPfTripOnGround`, `blocks/codec-path.ts`); Q_PFR's gate is on
  GND pin for pin as before, and Task 6's tests pass unchanged. Cost: none in the circuit; the codec_sup page shows the
  gate on GND rather than a PF_TRIP label.
- **Open: symbols.** Task 4 left symbols to *"the block's work when it draws the part"* (`parts.ts`), and no task set
  them: 190 of the 299 parts carry no KiCad symbol, the TLC2272 and MCP6002 duals no `symbolPins`, and the 3.5 mm MIDI
  jacks' T, R, S pins no pin numbers in `PIN_NUMBERS`. `drawingPages()` refuses at the first such part. The test marks
  that behaviour as not delivered (`test.failing`) and shows every block lowering to its page with test-only stand-in
  symbols. The symbols are to be chosen on disk and checked pin for pin against each data sheet before Task 11 draws.
  **Settled by plan Task 10b, CR-SEED-SYMBOLS below**: the `test.failing` is now a passing test, and the stand-in test
  is deleted.

## Symbols (plan Task 10b)

Every part carries a KiCad symbol (`circuits/h7-seed-prototype/parts.ts`), and `drawingPages()` lowers all thirteen
pages. The test is `integration/circuits/h7-seed-prototype-symbols.test.ts`; the non-generic parts' data sheet tables are
`circuits/h7-seed-prototype/symbol-pin-tables.ts`.

### CR-SEED-SYMBOLS

Controller ruling (the owner may override).

- **The order of choice is the h7-pedal's** (spec C4, `circuits/h7-platform/pedal-parts.ts`): the part's own stock
  symbol where one is installed; otherwise a stock symbol with the same pin numbers, named here; generic `Device` and
  `Connector_Generic` symbols for passives and headers. No project symbol is added. Every name was read from
  `/Applications/KiCad/KiCad.app/Contents/SharedSupport/symbols`, and `integration/kicad/symbol-names.test.ts` sweeps them.
  Parts kept from the full design keep its symbols, and the codec path's parts are the h7-pedal's, unchanged.
- **Own stock symbols:** MCP6002-I/P `Amplifier_Operational:MCP6002-xP`; R-78E3.3-0.5 `Converter_DCDC:R-78E3.3-0.5`;
  G6K-2P-Y-DC3 `Relay:G6K-2` (the h7-pedal's relay symbol; K106-E1-11 p. 6 gives the through-hole G6K-2P-Y the same
  terminals 1-8 as the G6K-2F-Y, CR-SEED-RELAY); 1N4148-TAP `Diode:1N4148`; 1N5819RLG `Diode:1N5819`; BAT43-TAP
  `Diode:BAT43`; H11L1M `Isolator:H11L1`, whose own Datasheet field is onsemi H11L3M/D, the document CR-SEED-MIDI-IN
  chose the part from. Its pins agree with H11L3M/D Rev. 4 p. 1 (1 anode, 2 cathode, 3 unnamed, typed `no_connect` on
  the symbol and NC in the model, 4 VO, 5 GND, 6 VCC).
- **Stand-ins, each the same pinout:**
  - **TLC2272ACP -> `Amplifier_Operational:TLC272`.** No TLC2272 symbol is installed. SLOS190H p. 3-4 (P package):
    1OUT 1, 1IN- 2, 1IN+ 3, VDD-/GND 4, 2IN+ 5, 2IN- 6, 2OUT 7, VDD+ 8; the TLC272 symbol has section 1 on 1-3, section
    2 on 5-7 and the supply (V-, V+) on 4 and 8 as unit 3. `symbolPins` (`DUAL_OPAMP_PINS`): A out 1, in- 2, in+ 3; B in+
    5, in- 6, out 7; package v- 4, v+ 8. The MCP6002 (DS20001733L p. 11 Table 3-1, PDIP) has the same table.
  - **SN74HC125N -> `74xx:74LS125`.** No 74HC125 symbol is installed (`74xx` has 74LS125, 74AHCT125, 74LVC125).
    SCLS104F p. 3 Pin Functions: gate k is OE, A, Y at 1-2-3, 4-5-6, 10-9-8, 13-12-11; GND 7, VCC 14. The 74LS125
    symbol has the same four gates as units 1-4, each with its OE drawn as the inverted input (pin 1 at the gate's foot,
    read on disk), A as the input and Y as the 3-state output, and GND 7, VCC 14 as unit 5.
  - **LM2940CT-12/NOPB -> `Regulator_Linear:L7812`.** No LM2940 symbol is installed. SNVS769J p. 3 (NDE): 1 IN, 2 GND,
    3 OUT; L7812 names its pins IN, GND, OUT on 1, 2, 3. The TO-220's tab (pin 4, GND) has no lead and no pad on
    `TO-220-3_Vertical`, so neither the symbol nor the model carries it.
  - **TN0702N3-G -> `Transistor_FET:Q_NMOS_SGD`; LP0701N3-G -> `Transistor_FET:Q_PMOS_SGD`.** No symbol of either
    part is installed. The generic SGD symbols name pin 1 S, 2 G, 3 D, the leads' order in DSFP-TN0702 C080813 p. 1
    and p. 5 (CR-SEED-RELAY-DRIVER-PINS, `NFET_PADS`) and DS20005447A p. 6 Table 3-1.
  - **1N5242B -> `Device:D_Zener`.** `Diode` has no 1N52xx symbol; the h7-pedal's Zener (BZT52C12) uses the same
    generic. 1 K, 2 A, as `PEDAL_PIN_NUMBERS.diode` numbers cathode and anode.
- **Connectors:** PJ-057AH `Connector:Barrel_Jack_Switch` (CR-SEED-DC-JACK already read 1 centre, 2 sleeve, 3 switch
  off p. 2's SCHEMATIC and off the symbol; pad 3 is now drawn, on no net); SJ1-3523N `Connector_Audio:AudioJack3`,
  whose pins are numbered T, R, S, as the footprint's pads are, so the board's `PIN_NUMBERS.connector` maps T, R, S to
  themselves (`MIDI_JACK_PIN_NUMBERS`). The data sheet numbers the terminals 1 sleeve, 2 tip, 3 ring (SJ1-352XN p. 2);
  neither the symbol nor the footprint uses those numbers. Selector headers `Connector_Generic:Conn_01x03`; spare
  header `Conn_01x07`; USB data links `Conn_02x02_Odd_Even`, which numbers 1-2 and 3-4 across a row as
  PinHeader_2x02 does (`USB_LINKS`).
- **Passives and switches:** every resistor, the 0 ohm links included, `Device:R`; every ceramic, film and the 2 kV
  disc `Device:C`; the aluminium parts **ECA-1VM100, UPJ1V101MPD and UPJ1V220MDD `Device:C_Polarized`**, whose pin 1
  is +, and on every use the model's `a` is the positive node (each bulk on its rail to GND, C_VMID and C_VBO on their
  bias node to GND, C_DC "+ toward the op-amp"). **UES1H100MPM, bipolar, `Device:C`**: a polarised symbol would draw a
  + the part does not have. The trimmers (PT6KV) `Device:R_Potentiometer_Trim`, numbered by the h7-pedal's
  `POTENTIOMETER_PIN_NUMBERS` (CR-PEDAL-KINDS: ccw 1, wiper 2, cw 3); pin 2 is the symbol's side pin. B3F-1000
  `Switch:SW_Push`, pins 1 and 2 as the model has them.
- **The SN74HC125N's model shape is not changed.** `drawingPagesFromNetwork` writes each pin as `REF.<number>` and never
  names a unit; copperhead places one instance per symbol unit that has a referenced pin of its own
  (`draughting/copperhead/src/kicad/draft/engine.ts`, "instance expansion"). U_MIDIDRV's model numbers all fourteen
  pins, so all five units are referenced: gate 1 wired, gates 2-4 tied off as the model ties them (OE to V_MIDI, A to
  GND, Y no-connect), and the supply unit. The test asserts every unit of every multi-unit symbol on every page has a
  referenced pin. If copperhead treats a single-unit model on a multi-unit symbol differently, Task 11's draw shows it,
  and the change then is the model's shape in `blocks/io.ts`.
- **Connectivity is unchanged.** `tests/fixtures/h7-seed-prototype-connectivity.json` is the board's nets as sets of
  `<component id>.<pin key>`, and its no-connect pins, captured at 60840b49 before any symbol was set; the test compares
  the board against it, with a negative control (one op-amp input moved) that fails the comparison.
- **Cost if wrong:** a stand-in whose pin numbers matched but whose drawing implies a different part (the L7812 reads as
  a 78xx) misleads only a reader of the page; the value field carries the MPN. A pin number wrong against the data
  sheet would put a net on the wrong lead of the built board; that is what the data sheet tables are there to catch.

## Layout data: the box, layout B's anchors, the Seed and the outlines (plan 2, Task 3)

`circuits/h7-seed-prototype/layout/` (`box.ts`, `anchors.ts`, `seed.ts`, `outline.ts`, with `pose.ts` and
`footprint-geometry.ts`), checked by `tests/circuits/h7-seed-prototype-layout-data.test.ts`.

### CR-SEED-SEED-HANDEDNESS

**Amended 2026-12-02 (plan 2's amendment, "OWNER DECISION: the owner places the Seed by hand" below). The
handedness rule stands; the pose is now the owner's.** What still binds is the rule: the Seed plugs face-down into
the underside, pins 1-20 run along J1 (pad n is contract pin n) and pins 21-40 along J2 (pad n is pin n + 20), and
pin 40 sits opposite pin 1 a quarter turn CLOCKWISE, seen from above, from J1's direction pin 1 to pin 20. So J2 is
J1 turned half a turn, its pad 1 15.24 across from J1's pad 20 (`socketPoses` in `layout/seed.ts`). What no longer
binds is WHERE: the result below - pin 1 at box (32.05, 13.22), USB-C end to the left wall - was this rule applied to
layout B's socket rows, and the owner places the sockets himself. `ownerSocketPose()` refuses until plan 2 Task 6b
reads his placement back; the tests run the rule on layout B's pose as a labelled fixture and on four other poses.
**Since Task 6b** `ownerSocketPose()` (now in `layout/owner-placement.ts`) returns the owner's J1, read back from the
board they placed, and their pair passes this rule ("The owner's Seed placement read back" below): USB-C end to the
RIGHT wall, J1 the front row.

Controller ruling (the owner may override). **The Seed's USB-C end faces the LEFT wall** (the J_OUT_L,
J_OUT_R and J_EXP side), and contract pin 1 is the left end of the rear socket row, box (32.05, 13.22).

The derivation, step by step, from the Seed's own pin numbering:

1. **The Seed as Electrosmith numbers it.** `seed-measurements.md` lines 89-91: with the chip side up and
   the USB end on the left, "1" is printed at the bottom-left corner pin and "40" at the top-left. The
   numbering (`circuits/h7-platform/module-interface.json` lines 17-20; `architecture.md` line 128): pins
   1-20 run down one row and 21-40 back up the other, 1 opposite 40, 20 opposite 21, pin 1 at the
   USB-connector end. So in that view pins 1-20 run left to right along the lower row and 21-40 right to
   left along the upper row.
2. **Turn it face-down.** The Seed plugs into sockets on the main board's underside with its chips toward
   the back plate. Turning it over is a rotation of the physical board; seen from above through the main
   board, its pin pattern is therefore the MIRROR IMAGE of the chip-side view. Turned over its long axis
   with the USB end kept on the left: pin 1 at the top-left, pins 1-20 left to right along the upper row,
   pin 40 at the bottom-left.
3. **Put its pins on layout B's socket rows.** The box frame is seen from above with the rear wall at the
   top (`mechanical-and-controls.md` line 21). J1, which holds contract pins 1-20 (socket A pad n is pin
   n, `circuits/h7-seed-prototype/blocks/seed.ts`), is the rear row, box y 13.22; J2, pins 21-40 (pad n is
   pin n + 20), is the front row, y 28.46 (`mechanical-and-controls.md` line 253). Step 2's placement puts
   pins 1-20 on the upper (rear) row: it matches. The only other way to lay the turned Seed along the rows
   is that placement turned 180 degrees, which puts pins 1-20 on the front row, J2's: it does not.
4. **Result.** The USB end is at the left: pin 1 at box (32.05, 13.22), pin 20 at (80.31, 13.22), pin 21
   at (80.31, 28.46), pin 39 (VIN) at (34.59, 28.46), pin 40 at (32.05, 28.46). The socket anchors are
   placed so: J1 on the underside at rotation 270 with pad 1 at (32.05, 13.22) and its pads running +x; J2
   at rotation 90 with pad 1 at (80.31, 28.46) and its pads running -x.

The test holds it: `contract pin 1 and pin 39 land where the Seed's own pins 1 and 39 do, plugged
face-down` compares every socket pad (read from the footprint on disk and placed by KiCad's convention,
which was cross-checked against pcbnew) with the Seed's own pin under its face-down placement; with the
sockets mirrored (the negative control) pins 1 and 39 no longer agree. A second test holds that the
Seed's placement is a proper rotation with its chips down, not a reflection.

**Disagreement with the envelope study (open item AUDIO-BOARD-MECH-LAYOUT).** The envelope's numbers
(FIG-USB-PLUG-COLUMN, `mechanical-and-controls.md` lines 210 and 259, as the geometry survey
`docs/superpowers/plans/2026-12-02-h7-seed-prototype-layout-inputs/geometry-survey.md` §3 solves them) map
the module frame onto the box frame by a pure rotation, box x = 80.32 - my, box y = 13.22 + mx, which puts
contract pin 1 at the RIGHT end of the rear row, (80.32, 13.22), and the USB end toward J_IN_L. The module
frame is "seen from the module's component face" (`mechanical-and-controls.md` line 21) and that face
points at the back plate, so a map into the from-above box frame must be a reflection, which a pure
rotation is not. This ruling's placement is the mirror image of the envelope's across the socket centre
x 56.18. It decides the Seed sockets only; where our own module's outline (layout B's 28.85..83.82,
placed by the envelope's rotation) lands under the same contract numbering is the module's question and
is not changed here.

- **Cost if wrong:** a mirrored footprint puts VIN on a signal pin (`architecture.md` line 128). The
  derivation rests on the photo's printed "1" and "40" and on J1 holding pins 1-20 on the rear row;
  bring-up confirms pin 1 before power (MODULE-SOCKET-MATE).
- **If the owner overrides** (USB end to the right): J1 and J2 swap ends (J1 rotation 90 at x 80.31, J2
  rotation 270 at x 32.05), and the placement turns 180 degrees about the vertical. (Since the amendment this
  is simply a pose he chooses; `seedPlacement(j1)` follows it.)

**The model frame is settled, and it does not move a pin.** `layout/seed.ts` keeps the Seed's geometry in
the Rev7 STEP model's frame, with pin 1 in the row at model x 16.649. The first version of this ruling
left that open, because `seed-measurements.md` line 70 named the x 2.62..5.82 button BOOT, and photo 6
prints BOOT beside the pin-1 row, which would have put pin 1 at x 1.409. The Task 3 review settled it from
the STEP's own part names, read with STEPCAFControl:
- the square-pad pin-1 strip `1X20_NO_SILK_SQR` sits at model x 15.379..17.919, so its row is x 16.649,
  and the plain `1X20_NO_SILK` at x 0.139..2.679;
- the PWR LED `DIODE_0603:DPWR` is at x 2.996..3.796, the low-x side, and photo 6 prints PWR beside pin 40.

So the frame is not mirrored. What was reversed was line 70's button naming: BOOT is the x 12.27..15.47
button and RESET the x 2.62..5.82 one. `seed-measurements.md` line 70 is corrected and says so (plan 2
Task 3 fix round 1).

### CR-SEED-WALL-CLEARANCE

Controller ruling (the owner may override). **The main board's edge keeps 1.5 from the left, right and
front walls: 0.5 plus the 1 mm tolerance** (`mechanical-and-controls.md` line 285). The rear edge keeps
1.0 (CR-SEED-REAR-EDGE). The corner allowances, 9.58 square (`mechanical-and-controls.md` line 142,
`layout-B.svg` lines 119-122), are cut out as they stand, with no clearance added: each is already the
provisional room for a boss whose diameter is not dimensioned (boss centre 4.58 from both walls, plus
5.0). The main outline is x 1.5..111.16, y 1.0..85.66, less the four corner squares. The hung boards are
MC §5's 24 x 15 rectangles at layout B's positions (line 277).

- **If the owner overrides:** the outline polygon in `layout/outline.ts` changes; no anchor moves.

### CR-SEED-REAR-EDGE

> **Superseded by the pot swap** (docs/known-gaps.md G329-G331): see CR-SEED-BOARD-DEPTH (the 10.7 and 12.3 figures only) below.

Controller ruling (the owner may override). **At the rear edge only, the wall clearance is the 1 mm
tolerance alone, not 0.5 + 1. The board's rear edge is at y 1.0.**

- **Why.** Layout B puts the bypass relays K1 and K2 in y 1.5..8.5 (`mechanical-and-controls.md` line
  275). They are the owner's anchors and do not move. The board's copper-to-edge must meet the merged fab
  standard's project value, 0.5 (`docs/standards/pcbway-fab-rules.md` line 37; `RULE_MINIMUMS
  .min_copper_edge_clearance` in `tools/pcb/fab-standard.ts`).
- **The figures.** With the anchors as placed, relay pads 5-8 centre at y 2.47 and their 1.7 copper
  reaches y 1.62. At 1.5 from the wall that is 0.12 from the edge, under 0.5. At 1.0 it is 0.62, which
  meets 0.5 with 0.12 to spare.
- **Why measuring from the panel-level plan is conservative.** The box's inside plan is quoted at the top
  panel, 112.66 x 87.16, and "the walls draft outward: 113.83 x 89.50 at the rim"
  (`mechanical-and-controls.md` line 141). The walls are 2.25 thick at every depth, because both faces
  carry the same draft (`seed-measurements.md` lines 41-44). So at the board, 10.7 to 12.3 below the
  panel, the inside wall is no nearer the board than at the panel. A clearance measured from the
  panel-level plan is therefore at least that clearance at the board's own depth. The sources state the
  draft only as the two end figures, so the exact gain at the board's depth is not stated; the direction
  is.
- **Cost:** the board's rear edge sits 0.5 nearer the rear wall than its other edges: 1.0, against the
  1 mm position tolerance with no extra allowance.
- **Held by:** the test `the relays' copper clears the rear outline edge by the fab standard's project
  value` in `tests/circuits/h7-seed-prototype-layout-data.test.ts`.
- **If the owner overrides:** the rear edge returns to 1.5, and K1 and K2 then miss the fab standard's
  copper-to-edge value unless layout B's relay position changes.

### CR-SEED-LAYOUT-ANCHORS

> **Superseded by the pot swap** (docs/known-gaps.md G329-G331): see CR-SEED-CONTROL-POSES (the buttons' rotation and the G324 amendment) below.

Controller ruling (the owner may override). **Layout B fixes each part's position; where it leaves the
rotation free, the anchors take:** the buttons at rotation 0 (the 6.5 pad span along x, as layout B's
8.3 x 6.5 lead fields draw it); the LEDs at rotation 0 (leads along x); the relays on the underside at
rotation 90 (rotation 270 fits the allotment equally; nothing in the sources chooses). The pots, jacks, DC
jack and sockets have no free choice: each rotation is the one that points its mating feature where
layout B puts it. Each anchor's pose is the footprint origin's, in KiCad's convention (`layout/pose.ts`),
and its derivation is written beside it in `layout/anchors.ts`.

**Amended by the owner, docs/known-gaps.md G324 (plan 2 Task 6e):** RV5, RV6, RV9 and RV10 are turned a quarter turn
counter-clockwise about their shafts, away from MC §4.1's pin-row directions (rotations 90, 90, 270, 270 for MC's 0,
0, 180, 180). Their shafts are still layout B's. See the resolved pot/pot finding under Task 6d below.

## Mechanical facts from data sheets (plan 2, Task 4)

`circuits/h7-seed-prototype/layout/` (`heights.ts`, `clearances.ts`, `rear-wall.ts`, `footswitch.ts`, `sources.ts`),
checked by `tests/circuits/h7-seed-prototype-mech.test.ts`. Every figure cites a document in `FETCHED_DOCUMENTS`
(`sources.ts`) by its number, revision, page and URL. Three footprints have no height because a part on them had no
fetchable data sheet; they are `OPEN_HEIGHTS` and the test lists each as a todo, never as a pass.

### CR-SEED-NMJ6-REAR-EXTENT

> **Superseded by the pot swap** (docs/known-gaps.md G329-G331): see "Superseding rulings for the entries the RV16AF-41 and the 10.7 depth carried" (its pot-pin findings) below.

Controller ruling (the owner may override). **The NMJ6HCD2 is 23.53 deep from its front face, not layout B's
20.86. In plan, J7's (J_OUT_R) and J5's (J_IN_R) rear tabs reach the rear-row pot pins by 0.03; in three dimensions
the tab stands 3.925 off the board face and clears the trimmed pot tails by 2.525. No jack moves, and nothing goes
to the owner.**

- **The drawing.** Neutrik ST-NMJ6HCD2 (revision "-", modified 23.02.2021, released;
  https://www.neutrik.com/media/8582/download/st-nmj6hcd2.PDF?v=3): 20.61 from the front face to the back of the
  body, 23.53 to the rear tab; 15.67 high, axis 8.14; terminals 4 long. The side view does not dimension the tab's
  height off the board.
- **The model.** Neutrik's STEP model, "3-D NMJ6HCD2" (https://www.neutrik.com/media/15276/download/3-D%20NMJ6HCD2.stp?v=1,
  FILE_NAME D-NMJ6HCD2 2012-08-02, sha256 db63ec1a...6e54e), agrees with the drawing on 18.20, 15.67, 23.53 and the
  4 terminals. Measured with OpenCascade (`docs/h7-seed-prototype/tools/step_region.py`; the measurement is
  `docs/h7-seed-prototype/tools/nmj6hcd2-rear-tab.txt`): the rear tab, 20.61..23.53 behind the front face, is 8.70
  wide on the axis and spans **3.925 to 12.355 off the board face**; the body in front of it stands 0.22 off the face;
  no terminal is behind 17.25. These are the maker's model's figures, not a scaling.
- **In plan.** With the front faces on the wall's inner face (Task 3's anchors), J7's tab spans x 20.61..23.53,
  y 35.85..44.55; RV5's pin 1 (POS1, the rear row's pins at y 38) is at x 23.50, 0.03 inside it. J5's spans
  x 89.13..92.05; RV7's pin 3 at x 89.16 is 0.03 inside it. J4, J6 and J16 meet no pin row.
- **In three dimensions.** A pot lead's tail ends at most 1.4 below the underside (CR-SEED-LEAD-TRIM), z -3.0; its
  fillet is above the tip. The tab's nearest face is 3.925 below the underside, z -5.525. **Clearance 2.525**, 1.525
  more than the 1 mm tolerance. The body in front of the tab ends 20.61 from the wall, 1.79 short of pin 1's pad
  edge (x 22.40).
- **Settled at the first build** (ENCLOSURE-FIRST-BUILD) by looking under J7 and J5 with the pots fitted; the
  figures above say it fits.
- **Held by:** `in plan J5's rear tab reaches POS3's pin 3 by 0.03; since G324 turned RV5, J7's reaches no pot pin`
  and `in 3D the rear tabs clear the trimmed pot tails by more than the tolerance, so no jack moves`. A later
  lead-trim relaxation past about 2.9 would break the second.
- **Since G324 (docs/known-gaps.md; plan 2 Task 6e) only J5's tab meets a pot pin.** The owner turned RV5 a quarter
  turn, so its pins are at x 44.5, y 17..27, clear of J7's tab; RV7 kept layout B's pose, so J5's tab still reaches
  its pin 3 by 0.03 as above. The 3D test now measures J5's body against RV7's pin 3 (1.79 clear, the mirror image of
  the J7/RV5 figure above). The text above describes layout B's poses and is kept as the record.
- **Withdrawn:** the first version of this ruling (b343db9a) sent this to the owner as a conflict on the plan overlap
  alone, assuming the tab sat against the underside. The Task 4 review found the drawing's side view showed it
  standing off the board, and the model confirms it.

### CR-SEED-LEAD-TRIM

> **Superseded by the pot swap** (docs/known-gaps.md G329-G331): see CR-SEED-POT-PTV09 (the 0.6 bound under a pot body) below.

Controller ruling (the owner may override), extending EC-LEAD-TRIM (`mechanical-and-controls.md` lines 100-104)
and FIG-SOCKET-TAILS (lines 249-253) to every through-hole part of this board.

- **Every THT lead is trimmed after soldering to at most 1.4 past the board's far face**, the figure EC-LEAD-TRIM
  uses for leads over the module. On this board all parts are through-hole, so the rule is general rather than
  limited to the module's area.
- **The Seed sockets' tails, and any underside part's lead that emerges on the top face inside a pot body's Ø17
  plan, to at most 0.6 above the top face**: the RV16AF-41 body's rear face is 1.6 above the top face, and 1.0 is
  the tolerance. Each trimmed joint is reflowed or inspected, as EC-LEAD-TRIM says.
- `PART_HEIGHTS[...].below` is the trimmed figure (`LEAD_TRIM` in `heights.ts`); a lead shorter than the bound
  keeps its own data-sheet figure (the TSW tails, 0.94; the USB4085, 0.50).
- **Cost:** one more trim step at assembly for every part, where EC-LEAD-TRIM named only pot, button and LED
  leads. **If wrong** (a lead left long), it can reach the Seed or a jack body below; the volumes in
  `clearances.ts` are checked against these figures.

### CR-SEED-REAR-WALL

Controller ruling (the owner may override), implementing plan 2 ruling 5. **On the top face, left to right: J19
(USB4085, panel USB-C) centred at x 40.94; J17 (MIDI OUT) at x 59.34; J18 (MIDI IN) at x 73.34.**

**Since plan 2's amendment these x figures are fixed numbers in `rear-wall.ts`, not computed from the Seed.** They
were taken from the Seed's pins at layout B's socket rows, as below; the three parts stay enclosure anchors wherever
the owner puts the Seed. The socket-tail clearance below (1.04 to the J1 tails at y 12.94) was measured against layout
B's sockets and no longer binds anything: where the sockets go is his.

- **Order from the module's pins, recomputed.** LCF:69 puts the USB-C where its path to the module is short. Under
  CR-SEED-SEED-HANDEDNESS, `seedPinPosition` puts pins 36/37 (USB D-/D+) at x 42.21 / 39.67, not at the geometry
  survey's x ~70 (which used the envelope's rotation). MIDI TX/RX are pins 14/15 at x 65.07 / 67.61; the jacks
  straddle their midpoint 66.34, 2.0 apart (1 tolerance plus 1 for a hand), OUT (TX) on the left.
- **Depth.** The wall is 2.25 thick. The USB4085's mouth is at the wall's outer face (y -2.25), because the plug
  must seat and the USB Type-C specification (Release 2.0, Figure 3-80, p. 136) draws the receptacle at the
  product's exterior surface with the overmold 0.05 min. clear of it. The SJ1-3523N's Ø6.00 nose (3.30 long,
  Same Sky SJ1-352XN 09/12/2024 p. 2) is 0.15 proud of the outer face so the 11.0 body ends at y 11.90, 1.04 clear
  of the J1 socket tails at y 12.94.
- **Plan check:** all three between the relays with at least 1 to spare (x 36.47..79.34 against K2's 22.75 and
  K1's 89.91), 1.6 clear of the rear-row pot bodies (Ø17 from y 13.5), 7.9 and 2.0 apart.
- **Two conflicts with the rear edge at y 1.0 (CR-SEED-REAR-EDGE), for the outline's owner:**
  - the USB4085's rear shell pads (`SH` at local y 4.36, 1.7 long) come to 0.15 of the edge, under the fab
    standard's 0.5 copper-to-edge. The footprint's own "PCB Edge" mark is 2.51 behind the mouth, i.e. y 0.26 here:
    the part expects the board to run further toward the wall than the 1 mm tolerance allows;
  - the SJ1-3523N's front NPTH location holes (footprint local y 2.5) land at y 1.70, so their Ø1.2 edges are 0.10
    from the board edge. The nose itself overhangs the edge and does not touch the board at nominal: it dips 0.50
    below the top face (axis 2.50, Ø6.00) but ends at y 0.90, 0.10 in front of the edge. A 1 mm inboard shift
    within the tolerance would put that 0.50 dip onto the board edge. KiCad's footprint notches the board under the
    nose (its Edge.Cuts reference, x +/-2.2).
  A drawing would need to show the rear strip seen from above and in section: the wall, the three mouths, the
  board edge at y 1.0, and these pads and noses with their distances. **Resolved by CR-SEED-REAR-EDGE-TABS**
  (fix round 2): the rear edge steps toward the wall behind each part. The y 1.0 figures above remain as the
  test's control (`without the tabs the USB4085 shell pads would be 0.15 from the y 1.0 edge`).
- **Cost:** three wall openings (none exist in layout B, spec lines 357-363), sized from these figures by the
  enclosure work. **If the owner overrides** the order, only `rear-wall.ts`'s x figures change.
- **R10 checked and NOT applied (Task 4 fix round 1).** The controller proposed "mouths 0.5 behind the rear wall's
  inner face" (y +0.5), so that the USB4085 shell pads and the SJ1-3523N NPTH holes clear the y 1.0 edge by 0.5,
  conditional on both plugs still mating fully through the 2.25 wall and the 0.5 gap. Neither plug's mating part
  reaches that far, so it was not applied and the outline stays as it is:
  - **USB-C.** The plug's exposed shell is 6.51 min. (USB Type-C R2.0, Figure 3-11, p. 57); with the plug fully
    seated its mating-side plane is 6.20 +/-0.20 from the receptacle's Datum A (continuity fixture, section
    3.8.1.7, p. 129). That leaves 6.51 - 6.40 = **0.11** of shell, worst case (0.31 nominal), to cross any recess.
    Moving the mouth from the outer face to 0.5 behind the inner face is a **2.75** recess: the overmold itself
    would have to enter the wall hole 2.64 or more, and the specification bounds the overmold's section only by
    inference (Figure 3-79's 12.85 x 7 spacing).
  - **3.5 mm.** The mating plug is 14 from shoulder to tip (Same Sky SJ1-352XN p. 2); the jack is 3.30 + 11.0 =
    14.30 from its nose to its far end, so the plug seats with its shoulder on the nose and has **no shaft to
    spare**. The nose would sit 2.75 behind the outer face (2.90 from where it is now), so the plug's moulded body,
    which no fetched document dimensions, would have to pass 2.75 into the wall.
  - **Placement.** At y +0.5 the SJ1's 11.0 body would end at y 14.80, over the J1 socket tails (y 12.94) and into
    the rear-row pot bodies' plan (Ø17 from y 13.5).
  - The other reading, all three parts 0.5 further toward the front of where they are now, clears both edge
    figures (USB shell pad copper 0.65 from the edge, SJ1 NPTH edge 0.60), but needs 0.5 of recess (0.35 for the
    SJ1) that the plugs do not have (0.11 and 0) and leaves the SJ1 bodies 0.54 from the J1 tails, under the 1 mm
    tolerance.
  - So R10 left the rear-edge conflict open. CR-SEED-REAR-EDGE-TABS (R11) then resolved it in the outline.

### CR-SEED-REAR-EDGE-TABS

> **Superseded by the pot swap** (docs/known-gaps.md G329-G331): see CR-SEED-BOARD-DEPTH (the 10.7 and 12.3 figures only) below.

Controller ruling R11 (the owner may override), replacing R10 (recorded above under CR-SEED-REAR-WALL as checked
and not applied). **The parts stay where CR-SEED-REAR-WALL puts them, with their mouths at the wall. The main
board's rear edge steps toward the wall behind each one, so its pads and holes clear the edge by the fab
standard's copper-to-edge project value, 0.5 (`docs/standards/pcbway-fab-rules.md` line 37). Elsewhere the rear
edge stays at y 1.0 (CR-SEED-REAR-EDGE).**

| Tab | x | Edge y = gap to the rear wall's inner face at the top-panel plan | Set by |
| --- | --- | --- | --- |
| J19 USB4085 | 35.665 .. 46.215 | **0.65** | the rear shell pads "SH" (local y 4.36, 1.7 long) reach y 1.15; 1.15 - 0.5 |
| J17 SJ1-3523N (MIDI OUT) | 53.24 .. 65.44, notch 57.14 .. 61.54 at y 1.0 | **0.60** | the front Ø1.2 NPTH holes (local y 2.5) reach y 1.10; 1.10 - 0.5 |
| J18 SJ1-3523N (MIDI IN) | 67.24 .. 79.44, notch 71.14 .. 75.54 at y 1.0 | **0.60** | as J17 |

- **Computed from the footprints, not rounded.** Each tab's y is the extent of the part's pads and holes nearest the
  wall, less 0.5. Each tab's width is the part's pad and hole extent across x plus 0.5 each side: the USB4085's
  pads span local x -1.8..7.75, and the SJ1-3523N's pads and holes span -5.6..5.6. `REAR_EDGE_TABS` in
  `circuits/h7-seed-prototype/layout/rear-wall.ts` computes them from the anchors and these extents.
  `layout/outline.ts` builds the rear edge from them. The test re-reads every pad and NPTH hole from the footprint
  files and checks two things: that each part clears the stepped outline by at least 0.5, and that it is within
  0.01 of 0.5, so no edge is stepped further toward the wall than it needs to be.
- **The nose notches were added by this ruling's implementer, beyond R11's text.** The SJ1-3523N's Ø6.00 nose
  (axis 2.50, Same Sky SJ1-352XN p. 2) dips below the top face within 1.66 of its axis and ends at y 0.90. A
  tab at y 0.60 under it would put the board in the nose's way. Each SJ1 tab therefore keeps a 4.4-wide notch
  back to y 1.0 under the nose: the footprint's own notch width (its Edge.Cuts reference, x +/-2.2). The notch
  corners are 2.2 from the nearest NPTH hole. The nose clears the notch floor by 0.10, as it cleared the untabbed
  edge before.
- **Corners are square.** The fab standard sets no minimum inside radius for a routed edge (pcbway-fab-rules.md has
  no such row). The router's bit leaves its own radius in each inside corner; the shell pads and holes keep their
  0.5 to the straight edges in any case.
- **The floor of this ruling:** no tab within 0.25 of the wall's inner face. The nearest is 0.60.
- **Cost.** At these tabs the board edge is 0.60 / 0.65 from the rear wall's inner face, **less than the 1 mm
  tolerance** (MC:285) that CR-SEED-REAR-EDGE kept everywhere else. A board placed 0.6 too far rearward would
  touch the wall there. The board is located by the pot bushings in their panel holes (MC:412), not by its edge.
- **The wall draft.** The plan is quoted at the top panel. The sources say the walls slope outward going down:
  `docs/h7-platform/mechanical-and-controls.md:141`, *"112.66 × 87.16 (the walls draft outward: 113.83 × 89.50 at
  the rim)"*; and `docs/h7-seed-prototype/seed-measurements.md:42-43`, *"Both inner and outer faces carry the same
  draft, so the thickness does not change with depth."* So the real gap at the board's depth (10.7 to 12.3 below
  the panel) is no smaller than the figures above. **How much larger is not quantified**: the sources give the
  draft only as its two end figures.
- **Held by:** in `tests/circuits/h7-seed-prototype-mech.test.ts`:
  - `each rear-wall part's pads and holes clear the stepped outline by at least 0.5 (CR-SEED-REAR-EDGE-TABS)`;
  - `the SJ1-3523N noses stay off the board: each tab keeps a notch to y 1.0 under the nose`;
  - `every point of the main outline keeps the computed minimum from the walls' inner faces`;
  - the control, `without the tabs the USB4085 shell pads would be 0.15 from the y 1.0 edge`.

  In `tests/circuits/h7-seed-prototype-layout-data.test.ts`: the outline test now allows a tab's y within its span,
  and still requires y 1.0 everywhere else.
- **If the owner overrides** (no tabs), the rear-edge conflict returns as CR-SEED-REAR-WALL describes it:
  0.15 copper-to-edge at the USB4085 and 0.10 hole-to-edge at the SJ1-3523Ns.

### CR-SEED-PLUG-VOLUMES

Controller ruling (the owner may override), implementing plan 2 ruling 6 and `seed-measurements.md` G.

**Since plan 2's amendment the volumes are functions of the socket pose** (`seedVolumes(j1)` in `clearances.ts`),
with two more for the Seed itself: "Seed body" (its board and chip side, to the model's tallest point, with the USB-C
receptacle's overhang) and "Seed underside" (its bottom-side parts and header insulators, between its board and our
sockets' tops), which take over the job the module-outline volume did of keeping our parts out from under the Seed.
The positions below are at layout B's socket rows; the tests keep them as a labelled fixture, and the conflict with
J6 is the finding the owner answered by placing the Seed himself.

- **USB-C plug.** *Superseded for the Seed by G320 ("i can use a right-angle usb cable"): the Seed's USB-C volume is
  CR-SEED-USB-RIGHT-ANGLE's, and this straight volume survives only as `straightUsbPlugVolume` for the layout-B
  studies.* Section 12.85 (across the receptacle) x 7 (its height): Figure 3-79 (p. 136) of the USB Type-C
  Cable and Connector Specification, Release 2.0, gives 12.85 and 7 as the recommended minimum spacing between
  receptacle centres, so a plug's overmold fits inside them; the specification sets no maximum overmold section
  otherwise. Length 35: Figure 3-11 (p. 57) gives the overmold's (35) as a reference length; **the specification
  sets no maximum overmold length, and the cable's strain relief beyond the overmold is not dimensioned**, so 35 is
  the overmold alone. Placed on the Seed's USB-C socket under SEED_SEATED: mouth at box x 29.32, centre y 20.87,
  z -12.367 (the socket is on the chip side, which faces the back plate); the volume is x -5.68..29.32,
  y 14.44..27.29, z -15.87..-8.87.
- **The plug does not fit, and that is the owner's.** From the mouth to the nearest left-wall jack body (J6's rear
  tab, x 23.53) is 5.79; to the left wall's inner face 29.32. A 35 overmold runs 23.5 into J6's body (y and z
  overlap fully: J6 spans y 11.3..29.5, z -1.6..-17.27) and 5.68 through the wall. The conflict does not turn on
  the 35: it is the specification's only overmold length, a reference figure, and any straight overmold longer
  than 5.79 reaches J6; the 35 decides only whether it also passes the wall. No straight plug can be fitted
  with the Seed in the box; a right-angle plug's body is not bounded by the specification. A drawing would need to
  show, from below and in section along y 20.87, the Seed in its sockets with its USB-C mouth, J6 with its rear
  tab, the left wall, and the 12.85 x 7 x 35 overmold. **Held by:** `EXPECTED CONFLICT (owner): the USB-C plug
  volume runs into the left-wall jack J6 and through the left wall`.
- **Debug cable.** A Samtec FFSD-05 IDC socket (FFSD-XX-X-XX.XX-01-X-X-XXX-MKT, revision AW, sheet 1): (5 x 1.27)
  + 4.19 = 10.54 along the rows, 3.05 across, 5.08 +0.15 high, the -N key 1.02 taken on both sides (5.09 across).
  Seated on the header's body top: box x 37.03..47.57, y 18.29..23.38, z -18.48..-13.25, 1.82 above the back
  plate's centre face (0.82 after the tolerance). The ribbon's route beyond the connector is not bounded.

### CR-SEED-FOOTSWITCH-STACKUP

> **Superseded by the pot swap** (docs/known-gaps.md G329-G331): see CR-SEED-BOARD-DEPTH (its results at 8.4 are an open owner question) below.

Controller ruling (the owner may override). **The board is laid out for build B (panel between two nuts): the
B3F-1000 on a 6.0 standoff plus one 0.5 shim, switch top 14.50 below the panel, rest gap 1.50 (Alpha) and 1.41
(PBS-24-MP), inside both reworked windows. Build A works for the Alpha only.**

- **The B3F-1000** (Omron Cat. No. A070-E1-08): operating force 0.98 +/-0.29 N (0.69..1.27), pretravel 0.25
  +0.2/-0.1 (largest 0.45), height 4.3 +/-0.2, plunger Ø3.5, terminals 3.5, -25 to +70 °C (p. 2-4). **Not in the
  data sheet: total travel, and any static-load or end-stop rating** (it refers to Omron's common precautions,
  which did not fetch).
- **Method unchanged** from FIG-REST-GAP-WINDOWS (MC:343-348), with FIG-SPRING-RATE's 0.865..1.634 N/mm. The test
  first reproduces MC's own windows from the Schurter figures (0.80..1.22 and 0.80..1.09), then applies it:
  - rule 1 (preload at rest at most 30 % of 0.69 N = 0.207 N): floor 1 - 0.207 / 1.634 = **0.873**;
  - rule 2 (weakest spring at the largest gap still pushes 1.27 N past 0.45 of travel): ceiling Alpha 5.1 - 1 -
    0.45 - 1.27 / 0.865 = **2.182**, PBS-24-MP 4.97 - ... = **2.052**.
  The lighter switch widens both windows; the floor moves up from 0.80 to 0.873.
- **Build B:** 12.30 + 6.0 + 0.5 - 4.3 = 14.50; gaps 1.50 and 1.41; margins 0.63 / 0.54 above the floor and 0.68 /
  0.64 below the ceilings. The shim (ISO 7092 M3, 0.45..0.55) moves the gap by at most 0.05.
- **Build A, B3F-1000, shortest listed standoff (5.0):** 12.30 + 5.0 - 4.3 = 13.00; Alpha 2.00 (inside, 0.18
  under its ceiling); **PBS-24-MP 2.10, 0.05 above its 2.052 ceiling**. Build A with the PBS-24-MP needs a 4.95 or
  shorter stack, which the Keystone page (5.0 shortest) does not list. The part stays the B3F-1000 (plan 1); this is
  for the owner only if build A with the PBS-24-MP is wanted. **Held by:** `EXPECTED CONFLICT (owner): build A with
  the B3F-1000 on the shortest catalogue standoff misses the PBS-24-MP window`.
- **Load.** The most the stiffest spring puts on the switch when the cap seats, at the smallest gap and the
  smallest pretravel (0.15): build B 7.27 N (Alpha) / 7.21 N (PBS-24-MP), against MC's 8.42 N for the LSH's build
  A. **The B3F publishes no rating to set it against** (the LSH's was 50 N / 3 s); this stays open.
- **Plunger.** The PBS-24-MP's spring tip reaches 1.75 from the axis (MC:395); the B3F's Ø3.5 plunger has a 1.75
  radius, so the tip lands at the plunger's edge with no margin (the LSH's was 1.80). Confirmed at the first build
  (CONTROLS-FIRST-BUILD), with the closing check MC:361 already asks for.
- **Temperature:** -25 to +70 °C covers the 57 °C envelope (R-20).

### CR-SEED-HUNG-STANDOFF

> **Superseded by the pot swap** (docs/known-gaps.md G329-G331): see CR-SEED-BOARD-DEPTH (the screw head under the collar and the depth line) below.

Controller ruling (the owner may override). **Each hung board hangs on two through-hole M3 female/female hex
standoffs, Keystone 24391 (5.0 hex, 6.0 long; Keystone catalog p. 87), screwed from both sides with ISO 7045 M3
pan heads, one ISO 7092 M3 washer per screw on the hung board's side (build B). Centres 8.5 either side of each
axis on y 78: FSW1 (17.0, 78) and (34.0, 78); FSW2 (78.66, 78) and (95.66, 78).**

- **Replaces** MC §5.4's Würth WA-SMSI SMT spacers, which the all-through-hole build excludes; the model carries
  no spacer part, and the standoffs and screws are hardware, not board parts.
- **Holes:** Ø3.2 in both boards, with a keep-out of max(head Ø5.6, hex circumradius 2.887) + 0.5 copper clearance
  on all layers (`BOARD_KEEPOUTS`).
- **The screw head against the collar.** On the main board's top face each head (ISO 7045:2011 Table 1, M3: dk 5.6,
  k 2.40 max.) is partly under the 14.05 collar (FSW1's at x 14.2..19.8 against the collar from x 18.475). The
  collar allowance for build B is 10.7 - 7.09 - 1 = 2.61 (MC:379, MC:396); **2.40 <= 2.61, margin 0.21**. Build A's
  allowance is 4.70.
- **On the hung board** each hex is 2.6 from the B3F's 6 x 6 body and inside the 24 x 15 outline (FSW1's hexes at
  x 14.11..19.89 and 31.11..36.89 against 13.5..37.5).
- **Depth:** build B hung board top face 18.80 below the panel, underside 20.40, B3F leads trimmed to 21.80, 6.20
  above the lip's 28.0.
- **Cost:** two screw heads per footswitch on the top face under the collar, 0.21 below its allowance; the
  standoffs need hand assembly. **If the owner overrides** (another standoff or length), `footswitch.ts`'s
  `BUILDS` and `STANDOFF` change and the rest-gap test re-runs.

### CR-SEED-POWER-NETCLASS

Controller ruling (the owner may override); plan 2 ruling R12, Task 5 fix round 1. **A net is in the `Power` net
class (0.5 mm against `Default`'s 0.3 mm, docs/standards/pcbway-fab-rules.md) when it carries a supply or load
current of tens of mA or more: ground, the DC input, regulator inputs and outputs, link rails, and the relay coil
path.** `POWER_NETS` in `circuits/h7-seed-prototype/layout/net-classes.ts` is this list in code; each board's
`.kicad_pro` names exactly the listed nets it carries, and integration/circuits/h7-seed-prototype-board.test.ts holds
both and measures the assignment through `pcbnew`. **Since Task 6d** the one board carries the SCHEMATIC's net names,
so the `.kicad_pro` patterns are these nets' schematic names (`/GND`, `Net-(D1-A)` for `power_VIN_JACK`, and so on),
found by the model check's net correspondence; the list below stays in the model's names. **And the schematic's own
netlist now carries the class:** with these patterns in the project, `kicad-cli sch export netlist` writes
`(class "Power,Default")` on the 16 nets in place of `(class "Default")`, so the committed fixture
`tests/fixtures/h7-seed-prototype.net` changed with them (commit e981bbc1: the 16 class lines, 5 multi-unit tstamps
lines reordered, the date; components, nodes and net names unchanged). That commit's message says "nets are
unchanged", which is wrong about the class lines; this entry is the correction. The fixture reverts with the
`.kicad_pro` if the owner rejects the board settings.

In Power:
- `GND`: every return current on the board.
- `power_VIN_JACK`: the DC jack's +V, the whole input current, before the two Schottkys (CR-SEED-POWER-ENTRY).
- `VIN_MOD`: the Seed's VIN branch, the module's supply current.
- `VIN_9V`: every other supply's input branch (the R-78E3.3, the LM2940-12, the codec LDO).
- `power_3V3_PROTO`: the R-78E3.3's output, feeding the link rails.
- `V_COIL`: the link rail feeding both relay coils (CR-SEED-3V3-RAILS).
- `V_LED`: the link rail feeding the LEDs.
- `V_MIDI`: the link rail feeding the MIDI output's current loop.
- `VA_PROTO`: the LM2940-12's output, every op-amp's supply (CR-SEED-VA-PROTO).
- `3V3_D`: the Seed's 3.3 V regulator output, supplying the SAI isolator's module side.
- `5V_A`: the codec-path LDO's (U15) output (not fitted in seed-default; its copper is routed regardless).
- `5V_A_CODEC`: 5V_A through R74 (`supply_r_5va`), the codec's VCC and the codec 3.3 V regulator's (U9) input.
- `3V3_CODEC`: U9's output, the codec's VDD and its oscillator, reset and isolator supplies.
- `bypass_RELAY_DRV`: both relay coils' low side to Q1's drain, the full coil current.
- `bypass_SUP_IN`, `bypass_SUP_OUT`: the coils' flyback returns, the coil current's magnitude at turn-off.

Left out, and why:
- `VREF_A`: supplies one MCP6002 (U17) and the pot ends, mA level or less.
- `io_VBUS`: reaches only a sense divider; the model puts VBUS on no rail.
- `3V3_PU`: feeds only pull-ups.
- `VMID_PROTO`: a buffered bias reference, not a supply.

**Cost if wrong:** a net in `Default` that carries more routes at 0.3 mm; a net in `Power` that need not costs
routing room. **If the owner overrides**, the list in `net-classes.ts` and the board `.kicad_pro` patterns change
together and the boards test re-measures.

## The owner places the Seed by hand (plan 2 amendment, Task 6)

### OWNER DECISION, 2026-12-02: the Seed is placed by hand

The owner, 2026-12-02, verbatim:

> *"our module's socket can be moved, right. We haven't done a pcb layout for it yet, so the socket placement is
> based on nothing but what seemed easiest to you when you first started the design."*

and then:

> *"Here's what we should do: if and when there is a suitable schematic for the pedal, start a pcb layout placing
> ONLY the fixed components that have a physical interface with the enclosure. Then I will place the daisy seed by
> hand."*

What it changes (`docs/superpowers/plans/2026-12-02-h7-seed-prototype-layout.md`, "Amendment: the owner places the
Seed by hand"):
- **J1 and J2 are not anchors.** `ANCHORS` holds the enclosure-interface parts only: the jacks, pots and buttons,
  LEDs, relays, the rear-wall USB4085 (J19) and SJ1-3523Ns (J17, J18), and the footswitch axes.
- **Everything that depended on the Seed's position takes a socket pose.** `SocketPose` is J1's footprint pose; J2 is
  derived from it (`socketPoses`, CR-SEED-SEED-HANDEDNESS as amended); `seedPinPosition`, `seedToBox`,
  `seedPlacement` and `seedVolumes` take it. `ownerSocketPose()` refuses, naming plan 2 Task 6b, until his
  placement is read back; nothing in production code stands layout B's pose in for his. **Since Task 6b** it no
  longer refuses: it returns the owner's J1, read back from their board (`layout/owner-placement.ts`; "The owner's
  Seed placement read back" below).
- **The main board is handed to him** with the outline, the anchors and the keep-outs written, and every other part
  parked off the board: `HAND-PLACEMENT.md` says what to do (since Task 6d beside the one board,
  `drafted/h7-seed-prototype/h7-seed-prototype/`).

### Ruling 4 withdrawn

Controller ruling (the owner may override). **Plan 2 ruling 4 is withdrawn, and with it CR-SEED-MODULE-OUTLINE and
the "module outline" volume.** Ruling 4 reserved our own module's 55 x 55 outline under the main board, at layout
B's socket position, so that a module plugged into the Seed's sockets would fit.

- **Why:** the owner places the Seed's sockets by hand, so there is no position to reserve the outline at; the
  socket position was itself "based on nothing but what seemed easiest" (his words above). The owner, 2026-12-02,
  verbatim, after viewing the 3D model:

  > *"The daisy seed can be flashed via the debug port. But, looking at the 3d model, there is \*plenty\* of room to
  > place the daisy. And, the module volume you've blocked out is enormous. I have a hard time believing we'll
  > actually need all that volume, especially considering how compact the daisy seed is. I'm also very confused
  > about why the daisy seed can't be placed closer to the center of the board and our module use the same header
  > footprint."*

  The reservation was the controller's (ruling 4), never his.
- **What replaces it under the Seed:** the Seed's own volumes, "Seed body" and "Seed underside", placed from his
  pose (CR-SEED-PLUG-VOLUMES as amended). They keep our parts out from under the Seed, which the module outline also
  did, without reserving room for a module that is not designed.
- **Cost if wrong:** a later module that plugs into the same sockets may not fit where he puts them. **If the owner
  overrides**, the reservation comes back as a volume placed from `ownerSocketPose()`, not from layout B.
- CR-SEED-MODULE-OUTLINE, including its -0.30 shift from MC:276, is deleted: nothing uses it. The rotation study,
  which drew the outline, keeps its own copy in `docs/h7-seed-prototype/layout-b-study-pose.ts` so its committed
  picture stays reproducible; that copy binds nothing.

### CR-SEED-FOOTPRINT-EDGE-CUTS

Controller ruling (the owner may override). **Footprint Edge.Cuts graphics are stripped from the placed footprint
instances on each board, never from the library.** Affected, on the main board only: **J17 and J18**
(`Connector_Audio:Jack_3.5mm_CUI_SJ1-3523N_Horizontal`, 7 graphics each: the nose notch the footprint draws for a
jack at the board edge). No other footprint on the three boards carries any.

- **Why:** KiCad merges a footprint's Edge.Cuts into the board outline, and those lines crossed the rear edge, so
  `kicad-cli pcb drc` reported `invalid_outline` ("Board has malformed outline (not a closed shape)", 3 items on the
  populated board). `MAIN_OUTLINE` already carries the SJ1-3523N nose notches (CR-SEED-REAR-EDGE-TABS), so the
  footprint's own lines say nothing the outline does not.
- **Held by:** `integration/circuits/h7-seed-prototype-geometry.test.ts`: each board has exactly one Edge.Cuts polygon,
  equal to its declared outline, no footprint carries Edge.Cuts, and DRC on the main board reports no
  `invalid_outline` and no "malformed".
- **Cost if wrong:** none to the copper; the notch is in the outline. `make pcb-geometry` strips them again on every
  run, so a board re-populated from the library is put right the same way.
- **Amended in Task 6d (one board linked to the schematic).** The strip and its test stand. With KiCad's link kept,
  **Update PCB from Schematic with footprint replacement, or Update Footprints from Library, brings the 7 lines back**
  on each of J17 and J18 (they are the library's). Both checks catch that: the geometry test's "no footprint carries
  Edge.Cuts" fails, and KiCad's DRC reports `invalid_outline` (measured in Task 6d on a copy with J17's library
  Edge.Cuts put back: 2 `invalid_outline` errors). `make pcb-geometry` removes them again. The strip also leaves 2
  `lib_footprint_mismatch` warnings (J17, J18: the instance differs from its library), which the DRC policy counts and
  does not fail (review M5 of Task 6).

### CR-SEED-BOARD-HOLES

**Amended in Task 6d: the Ø3.2 standoff holes are now drilled NPTH footprints; see CR-SEED-STANDOFF-HOLES below.
The Ø7.0 axis holes stay routed Edge.Cuts circles.** The original ruling, kept for its history:

Controller ruling (the owner may override). **The Ø7.0 footswitch-axis holes and the Ø3.2 standoff holes are cut
as circles on Edge.Cuts, not placed as mounting-hole footprints.** A footprint is a board part; one the model does not
hold is an extra part to the model-level board check (ruling 2), and these are features of the board like its
outline. Fabrication routes them as internal cut-outs. Each has its keep-out rule area around it
(`BOARD_KEEPOUTS`). **Cost if wrong:** a fab house that wants drilled NPTH holes for the Ø3.2 would need them as
footprints; the outline and the keep-outs stay.

### CR-SEED-HUNG-SWITCH

Controller ruling (the owner may override). **Each hung board's B3F-1000 is anchored with its body centred on the
footswitch axis, on the hung board's top face, turned 90 degrees so its pads run across the board** (MC:397, "On
the hung board the switch is turned 90°, its pads across the board"): SW7 at (23.25, 80.25), SW8 at (84.91, 80.25),
rotation 90 (`HUNG_BOARD_ANCHORS` in `layout/footswitch.ts`). Its pads' copper is 2.4 or more inside the 24 x 15
outline and clear of the standoff keep-outs.

**The hung boards' 1 x 2 headers (J13, J15) are NOT anchored, and their place is an open item for the
controller to rule on.** Nothing rules where the header sits on the prototype's hung board (MC:397's "7.75 along
and 6.0 across" is the full design's, beside a spacer the prototype replaced with standoffs 8.5 either side of the
axis). What the data does and does not show about where it can go:
- **Top face: it does not fit.** Its post top is 8.38 above the board it sits on (`PART_HEIGHTS`, heights.ts:70-72,
  TSW lead style -07), against 6.5 between the hung board and the main board in build B (6.0 standoff plus the 0.5
  shim, footswitch.ts:86).
- **Underside: not established either way.** The back plate's lip band is 4 wide (box.ts:45, MC:139, an
  assumption), so with the inside plan 87.16 deep it covers only the front 2.34 of a hung board spanning y
  70.5..85.5 (outline.ts:76-78). Everywhere else the underside faces the back plate's inner face: the hung board's
  underside is 20.40 below the panel (CR-SEED-HUNG-STANDOFF) and the back plate 31.0 (MC:138), so 10.6, or 9.6
  after the 1 mm tolerance. Less the header's 8.38 that leaves 1.22 for the two-wire lead's mating housing, whose
  height is not in the data.
Each header is parked off its board, unlocked, until the controller rules on it. **Ruled since: CR-SEED-FSW-WIRE-PADS
below** - J13 and J15 are no longer headers.

### CR-SEED-FSW-WIRE-PADS

Controller ruling (the owner may override); controller rulings R14 and R15 of plan 2 (amendment 2, Task 6c).
**On each hung board the two-wire lead is soldered straight into two pads: J13 and J15 are
`Connector_Wire:SolderWire-0.25sqmm_1x02_P4.2mm_D0.65mm_OD1.7mm`, with no part fitted and no MPN.** The main
board's ends, J12 and J14, keep their TSW-102-07-G-S headers (`FOOTSWITCH_HEADER`), so the lead still unplugs there.

- **Part (R15):** `FOOTSWITCH_WIRE_PADS` in `circuits/h7-seed-prototype/parts.ts`: `HEADER_2`'s symbol
  (`Connector_Generic:Conn_01x02`), that footprint, and `part.value` "solder wire 0.25 mm²", which is what the
  schematic's Value field reads. It has no MPN because nothing is bought for it; the two MPN tests
  (`tests/circuits/h7-seed-prototype-panel-io.test.ts`, `tests/circuits/h7-seed-prototype-parts.test.ts`) excuse
  exactly these two parts by name, and assert that each of them has that footprint and no MPN.
- **Footprint, verified on disk** (`/Applications/KiCad/KiCad.app/Contents/SharedSupport/footprints/Connector_Wire.pretty/`):
  pads 1 and 2 at 4.2 pitch, 1.85 pads, 0.85 drill, attribute `exclude_from_bom`. Its description says it is sized for
  Stäubli FLEXI-E 0,25.
- **Size: 0.25 mm², chosen because nothing in the model or the bring-up notes names a wire gauge.** The lead carries
  the footswitch node (10 kOhm pull-up to 3.3 V, a few hundred microamps) and GND, so the size is set by handling, not
  current. Stäubli FLEXI-E 0,25 (catalog 11014119-en, rev. I 12.2024, p. 9): conductor 0.65, outer diameter 1.7, rated
  6 A. Either of the 0.25 mm² footprints KiCad ships would do; the 4.2 pitch one is the smaller.
- **Height** (`PART_HEIGHTS`, `layout/heights.ts`): an underside part. The lead enters from the hung board's
  underside and is soldered on its top face, the face that looks at the main board across build B's 6.5 gap. Above
  (downward from the underside, the convention for an underside part): the insulated lead turning through its
  smallest fixed bend radius, 3d = 5.1 (catalog p. 26, VDE 0298-3), plus its 1.7 diameter, 6.8, against the 9.6
  CR-SEED-HUNG-SWITCH measures there. Below: the conductor's end on the top face, trimmed to CR-SEED-LEAD-TRIM's 1.4. **Fed from the top face instead it would need the same 6.8 above, more than the 6.5 gap**, so the
  side the lead enters from is part of this ruling.
- **Cost:** the hung board's end of the lead cannot be unplugged; taking a hung board out means unsoldering two wires
  (or unplugging the other end at J12/J14 and lifting the hung board out with its lead). The panel page changes in two
  Value fields as well as its Footprint fields, and goes back to the owner with the rest.

### The coordinate map

**Amended in Task 6d:** the MAIN board keeps this identity map. The hung boards no longer sit where they hang: they are
laid out in front of the main board on the panel, each by the rigid transform of CR-SEED-PANEL, and their layout data
stays in the box frame. The rest of this entry is the Task 6 map.

The board files use the box frame unchanged: KiCad x = box x, KiCad y = box y (x from the left wall, y from the
rear wall, seen from above; `layout/box.ts`). KiCad's own board frame is x right and y down the screen, which is the
box frame, so every anchor, outline vertex and hole is written as its layout-data numbers, and a pose read back from
a board (Task 6b, the owner's J1) is a box-frame pose with no transform. The hung boards use the same frame, so each
hung board's outline sits where it hangs. The A4 drawing sheet's frame is not moved to clear the board: the board
starts at x 1.5, inside the sheet's 10 mm margin, which is cosmetic in the editor and changes nothing fabricated.

## One board, linked to the schematic, cut as a snap-off panel (plan 2 amendment 2, Task 6d)

The owner reversed ruling 2 (*"by breaking the link between the schematic and the pcb, we lose all of kicad's
capabilities. That's stupid."*) and asked for one board that snaps apart (*"I know kicad can handle perforated boards
that snap off--I'm pretty sure it's cheaper to do it that way."*); both quoted in the plan's amendment 2. The board is
`drafted/h7-seed-prototype/h7-seed-prototype/h7-seed-prototype.kicad_pcb`, beside the schematic, populated from the
schematic's netlist with the footprints the pages carry (`make pcb-update`), checked by KiCad's schematic parity and,
independently, against the model (`make pcb-model-check`). The three model-populated boards under
`circuits/h7-seed-prototype/pcb/` are deleted.

### CR-SEED-PANEL

Controller ruling (the owner may override). **The main board and the two hung boards are one panel. The main board
sits in the panel exactly where it sits in the box. Each hung board sits 1.6 in front of the main board's front edge,
at its own box x, joined to it by two mouse-bite tabs.** `circuits/h7-seed-prototype/layout/panel.ts`.

- **Why there.** In the box both hung boards lie under the main board, and each one's x span (13.5..37.5,
  75.16..99.16) is inside the main board's front edge (9.58..103.08 at y 85.66). Each tab is the 1.6 gap and no longer.
  The panel is no wider than the main board, and its bounding box is 109.66 x 101.66 (x 1.5..111.16, y 0.6..102.26).
- **The transform, per hung board, box to panel:** no rotation, no flip, x unchanged, **y + 16.76** (the rear edge, box
  y 70.5, to the main front edge 85.66 plus the 1.6 gap). `toPanel`, `toBox` and `poseToPanel` apply it. Every
  hung-board figure stays in the box frame in the layout data (`footswitch.ts`, `outline.ts`, `clearances.ts`), so a
  height or volume check reads the box frame and maps a panel position back with `toBox`. Tested on a known point:
  FSW1's axis, box (25.5, 77), is panel (25.5, 93.76), and maps back.
- **The tabs, to PCBWay's published panel rules** (https://www.pcbway.com/pcb_prototype/Panel_Requirements_for_Assembly.html):
  "1.6mm space is needed between boards"; breaking holes "regular diameter is 0.55mm-0.6mm"; "Holes space has to be
  >=0.35mm, usually we will add 5-6 holes to each tab"; "Tab width has to be at least 2mm". Two tabs per hung board,
  6.0 wide, their centres 4.0 in from the hung board's left and right edges: MB1 x 14.5..20.5, MB2 30.5..36.5, MB3
  76.16..82.16, MB4 92.16..98.16. Each carries `h7_seed_prototype:MouseBite_Tab_2x5_NPTH_D0.6mm_P1.15mm_Gap1.6mm`:
  five Ø0.6 NPTH holes at 1.15 pitch on each of the tab's two break lines, so both boards break clean and the tab
  falls away. The pitch leaves 0.55 between holes, which meets the repository fab standard's 0.5 hole-to-hole as well
  as PCBWay's 0.35 (a 1.0 pitch, 0.4 between holes, drew 32 `hole_to_hole` warnings and was changed).
  "5-6 holes to each tab" is read as per break line; with a row on each line a tab has ten.
- **The outline** is one closed ring: the main outline with each hung board joined through its two tabs. The gap
  between a hung board's two tabs is enclosed on four sides, so it is an internal Edge.Cuts slot (`PANEL_SLOTS`), like
  the axis holes. This is the method the plan's KiCad-link report tested (one merged outline plus NPTH rows, no KiKit:
  DRC and gerbers clean); separate outlines joined by overlapping tab shapes are `invalid_outline` there.
- **No V-score:** any score between the hung boards would run on through the main board, and the main outline is not
  a rectangle.
- **Cost if wrong:** the panel order costs what PCBWay charges for one design with tabs; no price is published. A tab
  in a place the owner does not want moves with `TAB_INSET` and one `make pcb-geometry`.

### CR-SEED-PANEL-CROSS-NETS

Controller ruling (the owner may override). **Three nets cross between the boards through the soldered two-wire lead,
and on a routed panel DRC expects exactly their gaps between boards, named with their reason:** `/GND`;
`Net-(J12-Pin_1)` (the model's `panel_FSW1_SW`: the schematic leaves it unlabelled, so KiCad names it after J12's pin 1);
and `Net-(J14-Pin_1)` (`panel_FSW2_SW`). `CROSS_BOARD_NETS` in `layout/board-geometry.ts`; the board test derives the
list off the board (the nets a hung-board part shares with a main-board part) and holds it equal.

- **How they appear to DRC (measured):** as unconnected items. A tab is bare FR4 and carries no copper, so KiCad sees
  no path between the boards. On the unrouted board, `/GND`'s ratsnest runs from SW7's and SW8's pad 2 to main-board
  GND pads; the two switched lines run from SW7/SW8 to J13/J15, which are still parked.
- **The allowance** (`tools/pcb/drc-cross-board.ts`, read by `drc-policy.ts` from the board's geometry): an unconnected
  item is expected only when its net is one of the three, its two ends lie inside two DIFFERENT boards' outlines, and
  that net has crossed no more than twice (one fewer than the panel's three boards). Anything else - another net, a
  named net's gap within one board, an end on no board (a parked part), an item with no positions, a third crossing -
  still fails a routed board (`tests/pcb/drc-cross-board.test.ts`). It is not a blanket waiver, and an unrouted board
  still counts every item.
- **Cost if wrong:** none to copper; if the lead were ever copper across a tab, the allowance would simply go unused.

### CR-SEED-STANDOFF-HOLES

Controller ruling (the owner may override); supersedes CR-SEED-BOARD-HOLES for the Ø3.2 holes. **The standoff holes
are drilled NPTH footprints, `h7_seed_prototype:MountingHole_3.2mm_M3_Washer7.0mm`, board-only and locked: MH1-MH4 on
the main board at (17, 78), (34, 78), (78.66, 78), (95.66, 78); MH5-MH6 on FSW1 and MH7-MH8 on FSW2, the same holes
moved by the panel transform.** `docs/standards/pcbway-fab-rules.md:36` holds a mounting hole to the NPTH drilled
tolerance, ±0.05; a milled Edge.Cuts circle gets only the routing tolerance (review of Task 6, M3).

- **The footprint** is pt2399-core's washer-courtyard hole, byte for byte (the panel test holds the two files equal;
  `tests/pcb/mounting-hardware.test.ts` derives pt2399-core's from KiCad's stock `MountingHole_3.2mm_M3`). The name
  was verified on disk: KiCad's own library has no `..._Washer7.0mm`; this repository's derived one is in
  `circuits/pt2399-core/pt2399-core.pretty/`, and is now copied into the h7 project library.
- **How KiCad parity treats a footprint with no symbol:** as `extra_footprint`, unless the footprint carries the
  "Not in schematic" attribute (`board_only`), which parity skips for extra and duplicate references
  (`drc_test_provider_schematic_parity.cpp`, 10.0.5). That is KiCad's own mechanism, and MH1-MH8 and MB1-MB4 carry it.
  The model check exempts them by footprint NAME, with a reason, and only with `board_only` set
  (`boardOnlyFootprints` in `layout/model-boards.ts`).
- **The keep-out round each hole changes, and why.** A rule area that forbids pads or footprints rejects the hole it
  surrounds: measured, 16 `items_not_allowed` (the NPTH pad and the footprint of each of MH1-MH8). pt2399-core met
  the same (`tools/pcb/mounting-hardware-forms.ts`). So each standoff keep-out is now two rule areas: copper (tracks,
  vias, pour forbidden; pads and footprints allowed) on both copper layers, and footprints forbidden on the underside
  only. On the top side the hole's washer courtyard (r 3.5) keeps parts out instead, through `courtyards_overlap`;
  it encloses the keep-out (r 3.387 circumscribed: max(head 2.8, hex 2.887) + 0.5), so it reaches at least as far.
  Negative controls (geometry test): a resistor on the underside under MH1 is `items_not_allowed`; one on the top
  side at MH2 is `courtyards_overlap` with MH2.
- **Cost, as the Task 6d review found it, and what fix round 1 put back:**
  - tracks, vias and copper pour are still kept out of each standoff area on both layers by the rule area;
  - the rule area no longer forbids OTHER parts' pads (it must allow the hole's own). Fix round 1 restores that with
    a scoped custom rule in the board's `.kicad_dru` (`layout/drc-rules.ts`): `disallow pad` for every pad that
    intersects the standoff's copper keep-out and is not a pad of that hole's footprint (`memberOfFootprint`).
    Control (integration/circuits/h7-seed-prototype-drc-rules.test.ts): R1's pad placed inside MH1's area fails with
    `items_not_allowed` naming the rule, and no MH pad is flagged;
  - on the top side, other parts' BODIES are kept out by the washer courtyard alone, through `courtyards_overlap`.
    That is why the pot/button and wall-jack allowances (R18, R19) are pair-scoped: a global negative
    `courtyard_clearance` would silently remove this protection, and the rules test refuses any rule whose condition
    does not name its parts;
  - a part that would have been allowed between r 3.387 and r 3.5 on the top side is now refused.

### CR-SEED-POT-BUTTON-ALTERNATIVES (ruling R18)

Controller ruling (the owner may override); plan 2 ruling R18, Task 6d fix round 1. **Each position's pot and its
button may overlap at the courtyard: one negative `courtyard_clearance` custom rule per pair, scoped by both
references, in the board's `.kicad_dru`.** The pairs are the population manifest's (`circuits/h7-seed-prototype/
manifest.ts` `alternatives`: the `pot` option against the switch of the `button` option): RV5/SW1, RV6/SW2, RV7/SW3,
RV8/SW4, RV9/SW5, RV10/SW6. Rule text from `circuits/h7-seed-prototype/layout/drc-rules.ts`.

- **Why:** MC §4.2: each position carries the pot footprint and the button footprint on one axis, "a pot and a button
  cannot both be fitted". MC §4.2 names the attribute "Exempt from courtyard requirement" for this; the KiCad 10 PCB
  manual says what that attribute does - "If exempt from courtyard requirement is checked, the footprint will not
  trigger a DRC violation if it does not contain a courtyard" - and, under Courtyards overlap, "A negative courtyard
  clearance allows courtyards to intersect" (docs.kicad.org/10.0/en/pcbnew/pcbnew.html, as quoted by the Task 6d
  review). Measured on 10.0.5: the attribute clears none of the six; the pair-scoped rule clears each.
- **Never global** (CR-SEED-STANDOFF-HOLES: the standoffs' top-side protection is a courtyard). Control: SW2 moved
  onto RV5's courtyard (not its pair) still fails `courtyards_overlap`.
- **Measured:** the depth in a negative `courtyard_clearance` does not bound the overlap on 10.0.5 (-0.01 mm cleared a
  0.42 overlap as -0.5 did), so the rule's -100 mm is not a tolerance; the pair scope is the whole rule.
- **Cost if wrong:** a pot and a button of the same position fitted together would not be flagged by DRC; the
  population manifest is what keeps them apart.

### CR-SEED-WALL-JACK-COURTYARDS (ruling R19)

Controller ruling (the owner may override); plan 2 ruling R19, Task 6d fix round 1. **J4/J5, J6/J7 and J7/J16 may
overlap at the courtyard: one negative `courtyard_clearance` rule per pair (min -0.5 mm), scoped by both references.**

- **Why (the Task 6d review's measurement):** the NMJ6HCD2 is 18.20 wide in plan (Neutrik drawing and STEP,
  CR-SEED-NMJ6-REAR-EXTENT; the footprint's Fab outline agrees, 11.30..29.50 for J4). The axes are 19.8 apart (20.4,
  40.2, 60.0), so the bodies are **1.6 clear body to body**, above layout B's 1 mm part clearance. The stock
  footprint's B.CrtYd is about 1.0 outside the body on each side, so the courtyards overlap by about **0.42, over
  27.52**. Every pad of each jack lies inside its own body; the nearest foreign pad (J5's TN, copper edge y 30.59) is
  1.09 from J4's body edge in plan, so no foreign pad sits under a body. The 8.70-wide rear tab is on the axis and adds
  nothing across.
- **Cost if wrong:** a jack swapped for a wider one would not be flagged at these three pairs.

### Findings recorded for the controller (Task 6d), not ruled

> **Superseded by the pot swap** (docs/known-gaps.md G329-G331): see CR-SEED-CONTROL-POSES (the pot/pot and J2/pot findings went with the RV16AF-41) below.

- **The pot/pot courtyard overlaps are a TERMINAL COLLISION in layout B, open with the owner. They stay failing DRC,
  and no anchor moves.** RV5/RV8, RV7/RV10 and RV9/RV6 (each 147.34 mm² on F.CrtYd, 17.99 x 8.19). The Task 6d
  review's measurement: the front and rear pots of a column use the same three x columns (RV5's pins at x 23.5, 28.5,
  33.5 on y 38; RV8's at x 33.5, 28.5, 23.5 on y 33). Each RV16AF-41 terminal runs radially from the body out to 16
  from the shaft axis, at the lid end of the stack, then turns down to the board. On each column the two pots' radial
  terminal runs are collinear over y 33..38, **5.0 mm**, in the same plane, and each pot's descending pin passes
  through the other's terminal run. The bodies clear (Ø17 bodies 10.0 apart). The courtyard is drawn to the part here,
  so its overlap reports a real interference. A column with a button at either position does not collide. **Caveat:**
  the terminal shape is read from the Alpha catalogue's 2D side and front views (p. 3, RV16AF-41), not a 3D model.
  The controller takes it to the owner with a drawing.
  - **RESOLVED BY THE OWNER'S DECISION, docs/known-gaps.md G324 (plan 2 Task 6e).** RV5, RV6, RV9 and RV10 are each
    turned 90 degrees counter-clockwise seen from above (KiCad +90) about their own shaft; RV7 and RV8 keep layout B's
    poses. Shafts unchanged (MC:269/270). After the turn: RV5 at (44.5, 27) rotation 90, RV6 at (72.33, 27) 90, RV9
    at (40.33, 44) 270, RV10 at (68.16, 44) 270; pad 2 at (44.5, 22), (72.33, 22), (40.33, 49), (68.16, 49), so the
    legs of RV5 and RV6 lie 16 right of their shafts and those of RV9 and RV10 16 left. No two pots share a pin
    column any more. **KiCad DRC (10.0.5) on the committed board: `courtyards_overlap` 3 -> 0** (RV5/RV8, RV6/RV9,
    RV7/RV10 gone, no other overlap appeared); `pth_inside_courtyard` naming RV5-RV10, 36 -> 22. The 22 left are
    owner-ruled not defects: J2 pads inside RV8's (pads 1-3), RV9's (4-14) and RV10's (15-20) courtyards (G319, which
    rules any J1/J2 pad in a front-row pot's courtyard); RV7 pad 3 in J5's and RV8 pad 3 in J7's (G322). The count of
    J2 pads under a pot courtyard rose from 14 to 20 because the turned RV9 and RV10 courtyards now lie along J2's
    row; G319 covers them. Measured beside it, not ruled: the nearest copper, RV9 pad 3 to J2 pad 4 and RV10 pad 3
    to J2 pad 15, is 0.92 and 0.89 apart edge to edge, and DRC reports no clearance error between them. No
    `.kicad_dru` rule had been written for the pot/pot overlaps, so none was removed. The departure from MC §4.1's
    pin-row directions (16 forward for the rear row, 16 rearward for the front row) is the owner's directive;
    `layout/anchors.ts` states it, and `tests/circuits/h7-seed-prototype-layout-data.test.ts` checks the shafts
    against MC and each rotation and pin-row direction against G324. The two drawings made for this question,
    `docs/h7-seed-prototype/pot-terminals/` and `docs/h7-seed-prototype/pot-legs-at-seed/`, are kept as the record of
    it: they read the pots from the board at `9b6bc524` (layout B's pot poses), not from the current board, and
    regenerate byte for byte.
- **The twelve courtyard overlaps as first measured, and MC §4.2's mechanism.** (Since fix round 1: the six
  pot/button pairs are R18's and the three wall-jack pairs R19's; the three pot/pot overlaps above remain.) MC §4.2 says the pot/button overlap is "declared on the button footprint with the footprint attribute
  'Exempt from courtyard requirement'". Measured on KiCad 10.0.5: that attribute (`allow_missing_courtyard`, set on
  SW1-SW6 on a copy) leaves all six pot/button overlaps reported; it exempts a footprint from HAVING a courtyard, not
  from overlap. It is therefore NOT applied. A KiCad custom rule, `(constraint courtyard_clearance (min -100mm))` with a
  condition naming one pair, did clear that pair on a copy; it is a criterion, so it is the controller's to rule on.
  The twelve, overlap measured from pcbnew's courtyard polygons:
  - by design (MC §4.2, a pot and a button on one axis, never both fitted): SW1/RV5, SW2/RV6, SW3/RV7, SW4/RV8,
    SW5/RV9, SW6/RV10, each 71.08 mm² on F.CrtYd, 9.49 x 7.49;
  - pot against pot, the front row's courtyard over the back row's: RV5/RV8, RV7/RV10, RV9/RV6, each 147.34 mm² on
    F.CrtYd, 17.99 x 8.19;
  - jack against jack, side by side on the underside: J4/J5, J6/J7, J7/J16, each 11.56 mm² on B.CrtYd, 27.52 x 0.42
    (courtyard only: R19).
- **The exclude-from-BOM parity mismatch (J13, J15, J17, J18) is fixed on the board side.** Cause: the library
  footprints carry `exclude_from_bom` (and `exclude_from_pos_files`) of their own -
  `Connector_Wire:SolderWire-0.25sqmm_1x02_P4.2mm_D0.65mm_OD1.7mm` and
  `Connector_Audio:Jack_3.5mm_CUI_SJ1-3523N_Horizontal` - while their symbols are in the BOM, and the headless update
  did not set a footprint's attributes from its symbol. KiCad's own updater does (`board_netlist_updater.cpp`, 10.0.5),
  and now so does `tools/pcb/update-from-schematic.py`. No page changed. Parity reports 0 `footprint_symbol_mismatch`.
- **KiCad 10.0.5's false `net_conflict` occurs on this board: 407 items, recorded, not suppressed.** Every pad on an
  auto-named net (`Net-(...)`, 376 pads, and `unconnected-(...)`, 31) draws "No corresponding pin found in schematic",
  and no pad on a labelled net does; 407 is the count of netted pads on auto-named nets, repeated pad numbers counted
  (a census in batches under the 199-per-type cap). The board's nets are the exported netlist's by construction, and
  the model check confirms its connectivity. The parity netlist kicad-cli builds in-process has no pin entry for those
  pads; this is consistent with upstream issue 26065 (fixed for 10.0.9: "the pcb parity service kept a private copy of
  the schematic loader that skipped instance repair, so unconnected net names diverged"), not proven to be the same
  mechanism. Effects: the parity verdict fails until KiCad moves past 10.0.9; the 199 cap means a genuine net_conflict
  later in the board could go unreported, which the model check covers. The board test pins the shape (every parity
  finding is this description on an auto-named net) so any other finding fails it.

## The owner's Seed placement read back (plan 2, Task 6b)

> **Superseded by the pot swap** (docs/known-gaps.md G329-G331): see CR-SEED-CONTROL-POSES (the Seed moved 3.834 by G331) below.

The owner returned the board with J1 and J2 placed (docs/known-gaps.md G319), committed as they saved it in
`9b6bc524`. Read back: **J1 at (80.137, 71.983054), 90, underside; J2 at (31.877, 56.743054), 270 (the file writes
-90), underside**, both unlocked and grouped together; no other footprint moved. pcbnew puts J1's pad 1 at
(80.137, 71.983054) and pad 20 at (31.877, 71.983054), J2's pad 1 at (31.877, 56.743054) and pad 20 at
(80.137, 56.743054). The pair passes `checkSocketPair` (`layout/owner-placement.ts`): rows parallel and 15.24 apart
to 1e-6, pin 1 across from pin 40, pin 20 across from pin 21, and J2's row a quarter turn clockwise from J1's pad
direction (CR-SEED-SEED-HANDEDNESS). That puts the Seed's USB-C end at pin 1's end, x 80.137, facing the right
wall, the direction the owner said they assumed (G319: "assuming the usb port is oriented on the right side"). J1 is
the front row, J2 the rear. **The pair is valid. Whether a USB-C plug fits at this pose is NOT settled - see the
finding below, open with the owner.**

### Finding, open with the owner: the USB-C plug volume at the owner's pose crosses the right wall and J3

*Amended after G320 and G321: the straight volume below is superseded by a right-angle one (CR-SEED-USB-RIGHT-ANGLE),
which clears the right wall but still met J3 at every turn the board allows; amended again after G323: the owner's
own plug clears J3 in every turn - see the last three bullets.*

An observation, not a ruling, and nothing here was changed to make it go away: not the pose, not the volume, and not
any check. The figures were measured by the Task 6b implementer and are not yet confirmed by Task 9's check.

- **How it was computed.** `OWNER_SEED_VOLUMES` in `circuits/h7-seed-prototype/layout/owner-placement.ts` is
  `seedVolumes(ownerSocketPose())` from `layout/clearances.ts`. Until G320 its "USB-C plug" volume (CR-SEED-PLUG-VOLUMES:
  12.85 x 7 section, 35 overmold length, out of the Seed's USB-C mouth) was placed by `seedToBox` at the owner's J1; that
  straight volume is now `straightUsbPlugVolume` and is in neither list (see the last two bullets).
- **The plug volume.** It runs out of the mouth at box (82.867, 64.334, z -12.367) toward +x, and covers
  x 82.867..117.867, y 57.909..70.759, z -15.867..-8.867.
- **The right wall.** Its inner face is at x 112.66 (`BOX.insideX`), so the volume runs **5.21 past it**: a seated
  plug's 35 overmold does not fit inside the box.
- **J3, the DC jack.** J3's anchor is (98.91, 57.0), rotation 180, underside (`layout/anchors.ts`). Its F.Fab body
  (-13.75..0.55 x -4.5..4.5, read from `footprints.pretty/BarrelJack_CUI_PJ-057AH_Horizontal.kicad_mod`) placed
  there covers x 98.36..112.66, y 52.5..61.5. It is 11.2 tall below the underside (`PART_HEIGHTS`), so it spans
  z -12.8..-1.6. The plug volume overlaps it over **x 98.36..112.66, y 57.909..61.5, z -12.8..-8.867**.
- **Open with the owner.** The placement was made "assuming the usb port is oriented on the right side" (G319). These
  figures say a plug in that port meets J3 and the right wall. What to do - move the sockets, open the wall, not use
  the port in the box, or something else - is the owner's question, not ruled here.
- **What G320 and G321 changed (2026-12-03).** The owner answered: *"i can use a right-angle usb cable"* (G320) and
  *"the box will not be closed when i plug in the daisy usb"* (G321). So the straight 12.85 x 7 x 35 volume above no
  longer stands for the Seed's USB-C, and the back plate is no limit on the plug or its cable. The straight volume is
  out of `seedVolumes` and `OWNER_SEED_VOLUMES`; the right-angle plug that replaces it is CR-SEED-USB-RIGHT-ANGLE
  below. **The finding is not closed by that**: at the owner's pose every right-angle turn the board allows still
  meets J3, and each turn meets something more (the table below). The right-wall overrun is gone: every turn leaves
  9.79 or more of room to the wall.
- **What G323 changed (2026-12-03).** The fitted plug is the owner's own (*"i have a right angle plug that only needs
  16mm clearance"*, from *"the plug's tip"*; measured 15.40 on their caliper photo), so its head ends 9.40 out of the
  mouth instead of 20 (CR-SEED-USB-RIGHT-ANGLE, as amended). **J3 is now clear in every turn, by 6.09**, and the right
  wall by 20.39. What still overlaps: -z only the FSW2 hung board's rear edge, by 0.11, from the stand-in head width;
  -y J4, J5 and the FSW2 edge; +y the FSW2 hung board and 16.97 past the front wall. The finding stays open with the
  owner for the choice of turn and for the stand-in figures (head width, thickness, where the cable leaves the head).
- **Task 9's volume and height check** runs over `OWNER_SEED_VOLUMES` (no plug now) and reports each of
  `OWNER_USB_PLUG_OPTIONS` until the owner chooses a turn.

### CR-SEED-USB-RIGHT-ANGLE

Controller ruling (the owner may override). Implements G320 (*"i can use a right-angle usb cable"*) and G321 (*"the
box will not be closed when i plug in the daisy usb"*).

- **The Seed's USB-C volume is a right-angle plug's**, one volume set per way the cable turns, built from
  `ownerSocketPose()` by `circuits/h7-seed-prototype/layout/usb-plug.ts` and held by
  `tests/circuits/h7-seed-prototype-usb-right-angle.test.ts`. It starts at the receptacle's mouth, as the straight
  volume did (SEED.usbC, model y -1.301; at the owner's pose box (82.867, 64.334, z -12.367), insertion axis +x).
- **The four turns.** A right-angle plug turns its cable square to its insertion axis: at the owner's pose -z (toward
  the back plate, out of the open back), +z (toward the main board), -y (toward the rear wall) and +y (toward the
  player). A turn along the receptacle's height (model z, here +/-z) is an UP/DOWN-EXIT plug; a turn along its width
  (model x, here +/-y) is a LEFT/RIGHT-EXIT plug. One plug of either family gives both of its turns, since it is
  reversible. A turn along the insertion axis refuses (`rightAnglePlugEnvelope`). **+z is not possible**: its strain
  relief reaches z 6.033, 7.633 above the main board's underside, under the board, so the plug cannot be seated;
  `rightAnglePlugVolumes` refuses it with those figures (`boardBlocks`). The three possible turns are
  `OWNER_USB_PLUG_OPTIONS` in `layout/owner-placement.ts`. **Which turn is fitted is the owner's**, and none is in
  `OWNER_SEED_VOLUMES` until they choose.
- **Up/down-exit plug (-z), from a drawing of a cable a person can buy.** Newnex **U4S2C92C92-010** (USB 3.1 USB-C male
  angle to USB-C male angle, 1 m), https://newnex.com/images/U4S2C92C92-010.pdf, sheet 1 of 1, dated 05/14/2018, scale
  1:1 in its title block (sha256 2c5cbb6b9f29cc83fa522c1cf1e3bdea3810643b2a00f9585f11aca112accb99):
  - head 20 along the insertion axis (the dimensioned "20" of the side view), 12.55 across the plug's wide side
    ("12.55", same view), 13.90 along the cable ("13.90", the end view);
  - NOT dimensioned, scaled from the drawing at its stated 1:1, rendered at 300 dpi: the plug's axis 4.06 from the
    hood's back face, the ribbed strain relief 8.55 long beyond the hood and 7.2 square (the same in both views), its
    axis 15.96 from the hood's plug face. The scale was checked on the dimensioned features first (13.90 measures
    13.97, 20 measures 19.98, 12.55 measures 12.45), so each scaled figure is taken to the next 0.1 up: **4.1, 8.6,
    7.3**, and the centre 16.0;
  - L-com **U3A00077** (USB 3.0 Type C up/down exit to straight A, rev A 03/06/18),
    https://www.l-com.com/Images/Downloadables/2D/U3A00077-1M_2D.pdf (sha256
    49c3d449d2388f07752316e309ef8ca9a2765d80f850f116c4897f88f875757c), agrees on the head's depth: (26.5) from the plug's
    tip to the hood's far face less .258 [6.55] MIN. of exposed plug is 19.95.
  - So: head 20 x 12.55, from 4.1 behind the plug's axis to 9.8 in front of it along the cable; strain relief 7.3
    square, 8.6 long beyond that, centred 16.0 out of the mouth. **The cable is bounded to the strain relief's end,
    18.4 from the plug's axis**; beyond it the cable (Newnex's measures 5.2 across, scaled) is not bounded.
- **Left/right-exit plug (-y, +y): a composite**, because no single drawing found gives every figure. Each bound is
  stated:
  - head **19.95** deep along the insertion axis: L-com **U3A00078** (USB 3.0 Type C RA / Type A RA, left/right exit,
    rev A 03/06/18), https://www.l-com.com/Images/Downloadables/2D/U3A00078-1M_2D.pdf (sha256
    a093a1f5a13132c1eda97d5b33bbedb6f6746c612cd2fee9008ad01ccd1ccce1): (26.5) less .258 [6.55] MIN.;
  - **39.8** from the hood's back face to the strain relief's end, along the cable: ShowMeCables **SU32CC-MLMRA** (USB 3.2
    USB-C male top screw to one-side right angle, rev A 02/08/2024),
    https://www.showmecables.com/media/specs/SU32CC-MLMRA-1M_2D.pdf (sha256
    ee16764656c8ae391f5181c13930c6af245e9c784790e6f2ad0f836096cf8e49), P2 "1.57 [39.8]"; its hood is .250 [6.35] thick.
    The drawing is scaled NONE, so where the plug's axis sits inside the 39.8 is not read: **the envelope runs the full
    39.8 from the axis on the cable's side** (an over-bound by however far the axis sits from the hood's back);
  - **6.425** behind the axis and **7** thick: half of the 12.85 and all of the 7 of USB Type-C R2.0 Figure 3-79
    (p. 136), the bounds the straight plug's section took (inferred, not dimensioned by any drawing found). The 7 holds
    SU32CC-MLMRA's 6.35 hood; the strain relief's thickness and its extent along the insertion axis are not dimensioned
    and are taken within the 7 and the 19.95;
  - so: one envelope 19.95 along the insertion axis, 7 thick, from 6.425 behind the axis to 39.8 along the cable.
- **The back plate is not a limit (G321).** The -z cable leaves through the open back; its strain relief ends at
  z -30.77, 10.47 past the back plate's inner face (z -20.3). Reported for information, never as a clash. The walls,
  the main board and the parts in the box body still bind.
- **What it meets at the owner's pose** (`bun docs/h7-seed-prototype/usb-plug-at-seed/measure.ts` re-derived every
  figure at the 10.7 board; since CR-SEED-BOARD-DEPTH it refuses, the hung boards' z being an open owner question, so
  the figures here are the 10.7 board's record; drawing `docs/h7-seed-prototype/usb-plug-at-seed/usb-plug-at-seed.png`). Volumes and bodies as axis-aligned
  boxes: the parts' F.Fab plan bounds read from the committed board (cross-checked by pcbnew) and their `PART_HEIGHTS`
  depths; the FSW2 hung board as its outline from the main board's underside down to its own underside less the 1.4
  lead trim.

  | turn | right wall (x 112.66) | other wall | main board underside | overlaps | nearest clear |
  | --- | --- | --- | --- | --- | --- |
  | -z | 9.79 room | front 16.55 room | 6.67 below it | J3: x 98.36..102.87, y 58.06..61.50, z -12.80..-8.27; FSW2 hung board: y 70.50..70.61 (0.11), z -11.10..-8.27 | Seed board edge 1.30, J1/J2 2.88, debug connector 7.71, J5 8.76 |
  | -y | 9.84 room | rear 24.53 room | 7.27 below it | J3: x 98.36..102.82, y 52.50..61.50, z -12.80..-8.87; J4: y 24.53..29.50; J5: y 31.10..49.30 (both x 89.13..102.82, z -15.87..-8.87); FSW2 hung board: y 70.50..70.76 (0.26) | Seed board edge 1.30, J1/J2 3.41, K1 16.40 |
  | +y | 9.84 room | **front 16.97 past the inner face** (y 104.13) | 7.27 below it | J3: x 98.36..102.82, y 57.91..61.50, z -12.80..-8.87; FSW2 hung board: x 82.87..99.16, y 70.50..85.50, z -11.10..-8.87 | Seed board edge 1.30, J1/J2 3.41, J5 8.61 |
  | +z | (blocked) | | strain relief 7.63 into the board | J3 as -z, to z -2.57 | |

  The Seed's own body: every turn's plug face is at the mouth and 1.30 clear of the Seed's board edge; the receptacle
  itself is mated, not a clash. The FSW2 overlaps under -z and -y are 0.11 and 0.26 into the hung board's rear edge
  (y 70.5), which is the head's or the envelope's back side, not its cable.
- **If the owner overrides**: a different plug (another drawing) changes `RIGHT_ANGLE_PLUG` in `layout/usb-plug.ts` and
  every figure above re-derives from `measure.ts`.

**Amended 2026-12-03 (G323): the fitted plug is the owner's own, and it replaces the 20 / 19.95 head depth.** The table
above is the first round's, with the drawings' 20 and 19.95 heads; it stays as the record of that round, and the
figures that now hold are below.

- **The owner's words (G323, verbatim):** *"i have a right angle plug that only needs 16mm clearance"*, and, asked
  whether the 16 runs from the socket's face or from the plug's tip, *"the latter"*.
- **Owner-supplied fact, measured:** their caliper photo, `docs/h7-seed-prototype/usb-plug-at-seed/owner-plug-caliper.jpg`
  (committed in `e2fa3802`), reads **15.40 from the plug's tip to the back of its hood**, along the insertion axis. It
  supersedes G323's 16 for the figure; G323's words stand as recorded.
- **Where the head ends.** Fully seated, the plug enters the receptacle by the receptacle's effective shell length:
  USB Type-C Cable and Connector Specification Release 2.0, Figure 3-1 SECTION A-A, p. 42, "(6.20)" from Datum A,
  "REFERENCE LENGTH - SEE NOTE 7"; Note 7, p. 40: *"The USB Type-C receptacle is designed to have shell length of 6.20
  ± 0.20 mm to provide proper mechanical and electrical mating of the plug to the receptacle (e.g., full seating of the
  plug ...)"*. The plug's own shell, 6.65 ± 0.10 from its overmold to its tip (Figure 3-3 SECTION C-C, p. 47), is longer,
  so the receptacle sets the depth; Figure 3-80 (p. 136) draws the overmold 0.05 min. clear of the receptacle's face
  when fully seated. Taking the least insertion, 6.20 - 0.20 = **6.00**, the head reaches furthest: it ends
  **15.40 - 6.00 = 9.40** out of the mouth (9.20 at the nominal 6.20). The L-com "6.55 MIN. exposed plug" is not used.
  The Seed's own receptacle is not dimensioned for this (SM:66 gives its body, not its shell length); the
  specification's figure is taken for it, as Note 7 asks a system to provide.
- **Everything else is a STAND-IN, labelled so in the code and on the drawing**: the owner gave no head width,
  thickness, cable turn or strain relief, and the photo shows neither which way the cable turns relative to the plug's
  wide side nor the head's width. Up/down exit (-z): Newnex's 12.55 width, 13.90 along the cable, 4.1 axis-to-back,
  and its strain relief (8.6 long, 7.3 square) kept 4.0 in from the head's end, as Newnex places it. Left/right exit
  (-y, +y): the composite's 39.8 to the strain relief's end, 7 thick, 6.425 behind the axis, within the owner's 9.40.
  All three turns -z, -y, +y stay options; +z is still blocked by the board (its strain relief to z 6.033).
- **What it met at the 10.7 board** (`bun docs/h7-seed-prototype/usb-plug-at-seed/measure.ts`, which now refuses:
  CR-SEED-BOARD-DEPTH; head x 82.87..92.27 in every turn):

  | turn | right wall (x 112.66) | J3 | other wall | overlaps | which figure the overlap rests on |
  | --- | --- | --- | --- | --- | --- |
  | -z | 20.39 room | 6.09 clear | front 16.55 room | FSW2 hung board: y 70.50..70.61 (0.11), z -11.10..-8.27 | the head's 12.55 width, a Newnex STAND-IN: the head's side reaches y 70.61 and the hung board's rear edge is y 70.50, so a head 12.33 wide or less clears it |
  | -y | 20.39 room | 6.09 clear | rear 24.53 room | J4 x 89.13..92.27, y 24.53..29.50; J5 x 89.13..92.27, y 31.10..49.30 (z -15.87..-8.87); FSW2 hung board y 70.50..70.76 (0.26) | J4/J5: the cable's run toward the rear wall (the 39.8 STAND-IN reaches J4; J5's near face is 15.0 from the axis) taken over the whole 9.40 head depth (STAND-IN: where along x the cable leaves the head is not known), so a cable leaving the head less than 6.26 out of the mouth clears both; FSW2: the 6.425 behind-the-axis STAND-IN |
  | +y | 20.39 room | 6.09 clear | **front 16.97 past the inner face** | FSW2 hung board: x 82.87..92.27, y 70.50..85.50, z -11.10..-8.87 | the direction itself in plan: the hung board's rear edge is 6.17 from the axis, so any cable turned +y passes under it. In z it rests on the 7 thickness STAND-IN and on the hung-board volume's floor, which is the 1.4 lead trim taken over the whole outline (z -11.10): the axis is at z -12.37, so anything thicker than 2.53 there reaches that floor (the drawings' cables are 4.2 to 5.2 across). The front-wall overrun rests on the 39.8 STAND-IN |

  Still clear in every turn: the Seed's board edge 1.30; J1/J2 2.88 (-z) and 3.41 (-y, +y); the debug connector
  7.71; K1, K2, J6, J7, J16 and FSW1 farther. **No turn is clear of everything on these figures**; -z is the one whose
  only overlap rests wholly on a stand-in (the head's width, by 0.11).

### CR-SEED-OWNER-PLACED

Controller ruling (the owner may override). **A part the owner placed by hand is recorded as owner-placed, not as an
anchor.** `OWNER_SOCKETS` in `layout/owner-placement.ts` carries the poses with `placedBy: "owner"` and the commit;
the board geometry lists them as `ownerPlaced` (`tools/pcb/board-geometry.ts`). The geometry step never moves, locks
or parks them; it checks each is still at its recorded pose, exactly, and refuses the board with nothing written
if one has moved (`requireOwnerPlaced`, `ownerPlacedMismatches` in `tools/pcb/place-anchors.ts`). The placer places
only what is neither anchored nor owner-placed.

- **Why not anchors:** an anchor is placed and LOCKED by the tooling. The owner left J1 and J2 unlocked, and this task
  may not edit their board, so making them anchors would leave the committed board failing the anchor check until
  someone re-wrote it. Whether to lock them is the owner's choice about their own placement.
- **What it leaves open:** an unlocked footprint can be dragged in the KiCad GUI. The read-back check catches any
  move (tests and every geometry run), but does not prevent one.
- **Cost if wrong:** if the owner wants them locked, the change is one geometry run with J1/J2 moved from
  `ownerPlaced` to `anchors`; their poses do not change.

**Two test changes follow from the board now being the owner's KiCad save rather than the geometry step's output**,
recorded so they are not read as weakening:
- KiCad writes a single-layer rule area as `(layer "B.Cu")` where the tooling wrote `(layers "B.Cu")`; the geometry
  test's rule-area reader now reads both. No rule area changed in meaning (each was compared field by field).
- "Writing the geometry again changes nothing" was a byte comparison with the committed board. The committed board's
  parked block still has the gap J1 and J2 left, and its rule areas are in KiCad's spelling, so the step's own output
  differs from it. The test now holds the property itself - written once, written again, the same bytes - and
  separately that writing on the owner's board moves no anchored and no owner-placed part. A pcbnew load and save of
  the owner's file, by itself, reproduces it byte for byte (checked).

**A full exchange of J1's and J2's poses is not refused:** for two identical sockets it is the same pair turned half
a turn about its centre, and the Seed turned with it plugs in the same way. The refused "swap" is the rows exchanged
with each socket keeping its direction, which is the mirror image.

## The placement criteria (plan 2, Task 7)

The intent, rules, policy and fab floor are DRAFTS until the independent review and the owner's approval are recorded
in `drafted/h7-seed-prototype/h7-seed-prototype/APPROVAL.md`. The three rulings below decide only where they live and
what they resolve against; their content is the owner's to approve.

### CR-SEED-INTENT-FILES-BESIDE-THE-BOARD (ruling R21)

Controller ruling (the owner may override). **The four files - `floorplan-intent.json`, `placement-rules.json`,
`placement-policy.json`, `route-fab-floor.txt` - sit beside the board, in `drafted/h7-seed-prototype/h7-seed-prototype/`,
with `APPROVAL.md` and the render at `renders/intent.png`.** pt2399-core keeps its four beside its board
(`circuits/pt2399-core/`), and this board's `pcb-board.json` already named `route-fab-floor.txt` there. The plan's
`circuits/h7-seed-prototype/pcb/main/` no longer exists: Task 6d deleted it when the three boards became one panel.

- **Cost if wrong:** a path move.

### CR-SEED-INTENT-PANEL-BOARD (ruling R22)

Controller ruling (the owner may override). **The intent is for the MAIN board of the panel, and the resolver takes
the main board's outline from the panel model by name** (`envelope.panel_board: "main"`; `crossBoard.boards` in
`circuits/h7-seed-prototype/layout/board-geometry.ts`), never as the largest or the first polygon of the ring, and
refuses unless the model yields exactly one board of that name whose every vertex is on the board's Edge.Cuts
(`tools/pcb/panel-intent.ts`, `tests/pcb/panel-intent.test.ts`). The hung boards get placement rules and the fab floor
only; their parts are anchored (SW7, SW8) - except J13 and J15, which are not (finding in `placement-rules.json`
`hung_boards`).

- **What it changed in the tooling:** the resolver's hardware keep-outs and locks for a panel board come from the same
  geometry (the keep-outs that forbid footprints, each as the circle containing its polygon; every anchor and board-only
  footprint on the board), since pt2399-core's four-corner mounting-hole rule cannot describe this board's standoff
  holes; the rules file says so (`anchors.mounting_holes.source: "board-geometry"`), and a corner rule there refuses.
- **Cost if wrong:** the hung boards are graded by nothing until Task 9.

### CR-SEED-INTENT-SEED-KEEP-CLEAR (ruling R23)

Controller ruling (the owner may override), as amended by the owner's decision G325 (docs/known-gaps.md: *"you
should stop worrying about the usb plug."*). **"The Seed and module outline kept clear on the underside" reads as the
Seed's own volumes at the owner's pose (`OWNER_SEED_VOLUMES`) ONLY, kept clear of underside parts.** There is no module
volume: ruling 4 was withdrawn when the owner took the Seed's placement (G317). **There is no USB-C plug space in any
cable turn**: no zone, rule, policy entry or severity concerns the plug (G325); its fit is the owner's at the bench.
The ruling as first written also reserved the plug's head space for all three turns; G325 removed that before the
files were reviewed. The intent holds the keep-clear as the `seed` block's exclusive zone on the underside, not as a
keep-out, because the engine's keep-out treats a through-hole part as on both faces and would forbid top-face parts
whose trimmed leads end 4.6 above the Seed's highest volume.

- **Cost if wrong:** a module of a different size would not fit; the owner's module socket placement was explicitly
  left to them (G317).

### CR-SEED-PART-SPACING-COURTYARD (ruling R25)

Controller ruling (the owner may override), implementing the owner's decision G326 (docs/known-gaps.md: *"reduce the
spacing requirement to industry standards"*). **On this board the part-to-part spacing is the footprint courtyard:
the assembly room is already inside each footprint's courtyard, and the rule is courtyard to courtyard >= 0 mm -
courtyards may touch, never overlap.** It replaces G315's 2 mm on this board only. **G315 still governs every other
board**: G326 was asked about this board alone.

- **Source, read for this ruling (2026-12-03), not from memory.** The KiCad Library Convention, rule F5.3 "Courtyard
  layer requirements", from its source file
  https://gitlab.com/kicad/libraries/klc/-/raw/master/content/footprint/F5/F5.3.adoc (sha256
  b3fd69fdc526de034d02aec31264e49a93e98359e5d35b9dce2c21caebafd08a; the rendered page https://klc.kicad.org/footprint/f5/f5.3/
  refused the fetch, HTTP 403): *"The component courtyard is defined as the smallest rectangular area that provides a
  minimum electrical and mechanical clearance around the combined component body and land pattern boundaries."*
  (citing IPC-7351C), and *"Unless otherwise specified, clearance is `0.25mm`. This shrinks to `0.15mm` for parts
  smaller than 1.5mm in any dimension."*, connectors, canned capacitors and crystals `0.5mm`, BGA `1.0mm`. The board's
  footprints are KiCad's library ones or this project's, drawn to that convention. KiCad's own DRC check
  `courtyards_overlap` (required active at error, tools/pcb/drc-report.ts) is the mechanism; a negative
  `courtyard_clearance` is what lets courtyards intersect (KiCad 10 PCB manual, quoted under R18 above), so the default
  is no overlap.
- **WHAT WAS NOT VERIFIED, AND IS PUT TO THE OWNER RATHER THAN CHOSEN.** IPC-7351B's own text was not obtained (it is
  sold, not published). Its courtyard-excess figures were found only second-hand, on the PCB Libraries forum
  (https://www.pcblibraries.com/Forum/topic3372.html): Tom H, 2024-04-07, *"IPC-7351B refers to a 0.25 Courtyard Excess
  for Nominal Density Level."*; and a user's table titled "IPC-7352 Courtyard Distances", 2025-02-20, giving
  THROUGH-HOLE excess of 0.75 / 0.50 / 0.25 from the pad edge and 1.25 / 1.00 / 0.50 from the body (levels A / B / C),
  which the forum's own administrator disputed the same day. **If that table is right, a through-hole part's courtyard
  at IPC's nominal level is up to 0.5 larger than KiCad's library draws it**, so courtyards touching under KLC would be
  closer than IPC's nominal for this board's through-hole parts. No source read says a non-zero courtyard-to-courtyard
  gap is the norm for hand assembly; the same forum says practice is to use the courtyard as the placement boundary
  *"or use the CAD tool rules for footprint to footprint spacing rules"*, which is a designer's choice, not a standard.
- **How it is applied:** placement-rules.json `separation.part_to_part` (min 0.0); placement-policy.json requires
  the placer's `--clearance 0.25`, because its one clearance is both the courtyard gap and the different-net pad
  clearance and cannot go below the board's copper clearance - so courtyards sit at least 0.25 apart, 0.25 stricter
  than this ruling.
- **Cost if wrong:** if the owner meant a non-zero gap (say IPC's nominal through-hole excess, or hand-assembly room),
  every candidate placed at 0.25 is too tight by that much and is re-run.

### CR-SEED-HUNG-LEAD-PADS (ruling R26)

Controller ruling (the owner may override). **Each hung board's lead pads go on its UNDERSIDE (R14,
CR-SEED-FSW-WIRE-PADS), in a row along x centred on the footswitch axis, at y 83.5: J13 at x 25.5 -/+ 2.1 on FSW1, J15
at x 87.16 -/+ 2.1 on FSW2** (box frame). `HUNG_LEAD_ANCHORS` in `circuits/h7-seed-prototype/layout/footswitch.ts`
carries the poses: underside, rotation 0, origin (axis - 2.1, 83.5), from the footprint's pads at (0, 0) and (4.2, 0)
and the underside mapping (u, v) to (u, -v). In the panel they are at y 100.26 (dy 16.76).

- **Basis, checked against the code and the footprint on disk.** Hung board y 70.5..85.5 (outline.ts). B3F pads at
  y 73.75 and 80.25 (footswitch.ts). Standoffs at axis -/+ 8.5, y 78 (STANDOFF_POSITIONS); ISO 7092 M3 washer d2 6.0
  (ISO 7092:2000 p. 7, Table 1, now `SHIM_WASHER.outsideDiameter`), so washer, hex (2.887 circumradius) and head (2.8)
  reach no nearer than axis -/+ 5.5. Pads 1.85 x 1.85: copper to axis -/+ 3.025 and to y 84.425.
- **Corrected figure.** The ruling first gave the pads as OD 1.7, leaving 1.15 to the 85.5 edge; "OD1.7" in the
  footprint's name is the wire's diameter. The pads are 1.85, so **1.075** is left, which clears the fab standard's
  0.5 copper-to-edge floor. The controller confirmed the position with the corrected figure.
- **Held by** tests/circuits/h7-seed-prototype-hung-leads.test.ts (pads, washers, hexes, heads, switch pads, edge).
  Placed with tools/pcb/place-anchors.ts `placeAnchors` (J13 and J15 only); a pose diff of all 311 footprints shows only
  those two changed, and the board is byte-identical outside their two blocks.
- **Cost if wrong:** two pads move on each hung board.

### CR-SEED-JUMPERS-UNDERSIDE (ruling R28)

Controller ruling (the owner may override). **The jumper headers J20 (USB links) and J21 (the spare header) go on the
UNDERSIDE.** The underside faces the removable back plate (docs/h7-platform/mechanical-and-controls.md line 19: the
back plate is the removable cover on the back), so with the back plate off it is reachable; the top face faces the top
panel and is reached only with the board out. The intent's `underside_jumpers` block (side B, no zone) holds them.

- **Correction:** the Task 7 round-1 report had this reversed (it said the underside could not be reached in the box).
- **Cost if wrong:** two headers move face.

### CR-SEED-UNDER-POT-ROOM (ruling R27)

> **Superseded by the pot swap** (docs/known-gaps.md G329-G331): see CR-SEED-POT-PTV09 (withdrawn) below.

Controller ruling (the owner may override), citing G319 (*"parts *will* fit under them"*). **The room under the pots
on the TOP face is open, but only to parts whose seated height is at most 0.6 mm** - the pot's can clears the board
top by 1.6 (docs/h7-seed-prototype/pot-terminals/catalogue.ts: canDepth 9.1 against legToBoard 10.7), less the box's 1 mm
tolerance (amended by R45, below; the figure this ruling first gave is withdrawn) -
**and only outside each pot's leg holes and each position's button land** (the button's courtyard, since a position
fits a pot or a button, R18).

- **NOT EXPRESSIBLE IN THE ENGINE, and not faked.** The pinned grader and placer have no height-limited region: zones
  carry a rect, a side and an exclusive flag, keep-outs a rect or circle and sides (.tools/krt/py_placer/placement/
  floorplan.py, `_BLOCK_KEYS`, keep-out parsing; "height" occurs nowhere in floorplan.py, and no placer or tool module
  matches max_height, height_limit or z_max). An unrestricted zone there would admit every part, which the ruling
  forbids, so the intent carries none; the pots' courtyards keep every placed part out, as before. Task 9's height
  check is where the room could be used and checked.
- **Who could use it:** no through-hole part this board places is 0.6 or lower (PART_HEIGHTS: the lowest is the DO-35
  diode at 1.91). The 83 codec-path SMD parts have no recorded height (layout/heights.ts covers through-hole only), so
  none can be counted as eligible until their heights are read from data sheets.
- **Size, measured** (`bun docs/h7-seed-prototype/intent-area/measure.ts`, pot courtyards opened, holes and button
  courtyards kept, R25 spacing): about 2,324 mm2 on the top face by polygons (2,315 by the grid).
- **Cost if wrong:** none in placement while the engine cannot use it; if a height check opens it later, a part under
  a pot that is taller than its datasheet says touches the can.

### CR-SEED-REFERENCE-PIN-BYPASS (ruling R29)

Controller ruling (the owner may override). **Three reference-pin bypass caps are bound to their IC under the decap
distance rule (10.0 mm, floorplan-intent.json `decaps.max_distance_mm`), although none sits between GND and a supply
rail: C40 and C41 to U8, and C60 to U15. C6 and C35 stay exempt.**

- **Basis, read from the board's own netlist** (the pads of the committed `.kicad_pcb`, by pcbnew, and again by
  tests/circuits/h7-seed-prototype-intent.test.ts on every run), not from the schematic's labels:
  - C40 and C41: pad 1 on `Net-(U8-V_{COM})`, pad 2 on GND. The net's pins are C40.1, C41.1 and **U8.21** only
    (U8 is the PCM3060 codec; pin 21 is its VCOM reference).
  - C60: pad 1 on `Net-(U15-NR{slash}SS)`, pad 2 on GND. The net's pins are C60.1 and **U15.6** only (U15 is the
    TPS7A4901 regulator; pin 6 is its noise-reduction pin).
  - C6: pad 1 on `Net-(C6-Pad1)`, whose other pins are R6.2, R7.1 and R8.1 (the VMID divider). No IC pin.
  - C35: pad 1 on `Net-(C35-Pad1)`, whose other pins are R34.2, R42.2, R45.2 and R46.1 (the output VBIAS node). No
    IC pin.
- **Why:** a bypass on an IC's own reference pin does its work at that pin, so it is held to the same distance as a
  supply decoupling cap; a cap on a node that reaches only resistors has no IC pin to be held to, and the engine would
  have nothing of its own to tether it to. The Task 7 re-reviewer put the same split forward as a criterion that was
  not its to set; this ruling sets it.
- **How it is applied:** C40, C41 and C60 are removed from floorplan-intent.json `decaps.exempt` (55 exempt becomes
  52; 33 bound becomes 36), and the engine then tethers each to the IC on its net unaided. `context.decap_rule` and
  placement-rules.json `proximity.decoupling` state it.
- **Cost if wrong:** three caps are placed nearer their IC than they needed to be, or, if C6 or C35 should have been
  bound to something, two caps are free to sit anywhere in their block's zone.

## The layout runner (plan 2, Task 8)

`tools/pcb/run-layout.ts` (`make -C drafted/h7-seed-prototype/h7-seed-prototype pcb-run SEEDS="..."`) is the one path
that seeds, pours, routes and refills a candidate. Four controller rulings bind it.

### CR-SEED-RUN-OWNER-PLACED-LOCKED (ruling R30)

Controller ruling (the owner may override). **Before any seed runs, every owner-placed part (J1 and J2,
CR-SEED-OWNER-PLACED) is treated exactly as an anchor: checked at its recorded pose, then locked there.**

- **Why:** the committed board carries no `locked` flag on J1 or J2 (CR-SEED-OWNER-PLACED left the lock to the owner),
  and the pinned seeder moves every unlocked part, so a run would move the parts the owner placed by hand.
- **How:** the lock is set by a tool, never by hand-editing a file: `prepareSeedInput` (`tools/pcb/run-stage.ts`)
  stages the committed board into the run's directory and calls `placeAnchors` (KiCad's pcbnew) with the recorded
  poses (`OWNER_SOCKETS`, `circuits/h7-seed-prototype/layout/owner-placement.ts`). The COMMITTED board is not changed;
  each run locks its own staged copy. A pose diff of every footprint then refuses the input unless the only change
  is J1's and J2's lock flag, and `requireSeedLocks` refuses a seed input on which any anchor or owner-placed part is
  off its pose or unlocked.
- **Evidence (2026-12-03, the committed board):** 311 footprints before and after; lock changed on J1 and J2 only
  (false to true); J1 at (80.137, 71.983054) 90 bottom and J2 at (31.877, 56.743054) 270 bottom, unchanged; every
  other footprint's position, rotation and side unchanged except the 95 underside-block parts R33 flips, each at its
  own position. Held by integration/pcb/run-layout.test.ts ("the seed input locks J1 and J2 ...", and "a run refuses to start
  from a board on which an owner-placed part is unlocked", which fails on the committed board as it stands).
- **Cost if wrong:** one extra lock flag on two parts, on a staged copy.

### CR-SEED-RUN-CHECKS-LISTED (ruling R31)

Controller ruling (the owner may override). **A run's `run.json` carries a `checks` list. The checks that exist run
on the final routed board and record their real result; each check plan 2 Task 9 adds is listed by name with status
`not-implemented` and the text "added by plan 2 Task 9". The run's verdict is `incomplete` while any check is
`not-implemented`, and is never `pass`.**

- **The checks that run today** (`tools/pcb/run-checks.ts`): the grader on the final board (`grade`), KiCad DRC under
  the routed policy with the panel's cross-board allowance (`drc-routed`) and the same report under the unrouted
  policy (`drc-unrouted`), schematic parity (`schematic-parity`), the board against the model (`model`), and the
  phase-1 probe's others: the engine's own DRC (`engine-drc`, `py_router/check_drc.py`), dead copper read off the
  refill report (`isolated-copper`), the pour measurement (`pour`, `tools/pcb/pour.ts`, failing only when the board
  refuses measurement - its figures are recorded and judge nothing, G314 - and refused by name on a board whose
  `pcb-board.json` declares no `pourSubject`, which the h7 board does not yet), the route and pour logs free of FAB
  FLOOR RELAXED, the engine's own project files equal to the fabrication standard (placement-policy.json's
  post-conditions), the engine's connectivity check, and the routed survey (no copper below the fab floor, no part
  moved by routing). `PORTED_PROBE_CHECKS` names them and integration/pcb/run-layout.test.ts fails if one is dropped.
- **Not ported, deliberately:** the probe's courtyard-rule check, which held pt2399-core's `.kicad_dru` to the 2 mm
  rule. The owner withdrew that rule on pt2399-core's board (G316), and on this board G326/R25 replaced it with KiCad's
  `courtyards_overlap`, which `drc-routed` already carries.
- **The refill's `--output {report}`** (build/krt/invocations.json's template) is not listed in placement-policy.json
  `operations.zone-refill`. The runner holds that argv to the policy's lists like every other step, runs it, and
  records the unlisted flag as a named `OUT OF POLICY` deviation on the refill step of every run.json. Only the owner's
  approval path can list it (task 8 review I2).
- **Listed as not implemented:** `anchors-unmoved`, `kept-parts`, `heights`, `volumes`, `policy`, `model-parity-drc`.
  Task 9 replaces each entry with its check through the one registry (`TASK_9_CHECKS`).
- **Verdict:** `fail` when any check failed or the run stopped; otherwise `incomplete` while any check is
  `not-implemented` or `refused`; `pass` only when every check passed.
- **Cost if wrong:** a field renamed in Task 9.

### CR-SEED-RUN-CANDIDATES-IGNORED (ruling R32)

Controller ruling (the owner may override). **`<board-dir>/runs/` is gitignored** (`.gitignore`: `drafted/*/*/runs`,
`circuits/*/runs`). Candidates are regenerated; plan 2 Task 10 commits the one it chooses.

- **Cost if wrong:** one `.gitignore` line.

### CR-SEED-RUN-UNDERSIDE-BLOCKS (ruling R33)

Controller ruling (the owner may override). **The pinned seeder does not put a part on the side its block declares,
so the runner flips every unlocked part of a side-declaring block to that side before seeding, from the intent's own
`side` field.**

- **What was found in the engine** (`.tools/krt`, commit 749cfa83): `py_placer/placement/writer.py` rewrites only a
  footprint's `(at ...)`; `py_placer/placement/floorplan.py` reads a block's `side` only to grade it (`rule_zone_side`)
  and the seeder takes each part's side from its footprint's layer. A part parked on the top face therefore stays on
  the top face, and grades as a `zone_side` error. placement-policy.json's `place` post-condition already says the
  runner must do this step.
- **How:** `prepareSeedInput` reads every block's `side` and `refs` from floorplan-intent.json (the refs matched as
  globs, as the engine reads them) and calls `setSides` (`tools/pcb/place-anchors.ts`, KiCad's flip about the part's
  own position, through `tools/pcb/footprint-poses.py`). A LOCKED part on the wrong side refuses: it is an anchor, and
  the intent and the anchor disagreeing is the owner's to settle. No list of parts is written anywhere.
- **Evidence:** on the committed board, 95 parts are flipped (underside_tall, codec_path and underside_jumpers; J1 and
  J2 are already on the underside), each at its own position; integration/pcb/run-layout.test.ts ("place_seed leaves the
  underside block's parts on B.Cu") declares one pt2399-core block side B and finds both its parts on B.Cu after
  `place_seed.py`.
- **Cost if wrong:** a re-seed.

## The checks a routed board must pass (plan 2, Task 9)

The six checks R31 listed as not implemented now run on every candidate's final board, through the same registry
(`tools/pcb/run-checks-layout.ts`): `anchors-unmoved` (`tools/pcb/anchors-check.ts`), `kept-parts`
(`kept-parts-check.ts`), `heights` (`height-check.ts`), `volumes` (`volume-check.ts`), `policy` (`policy-check.ts`,
which applies placement-policy.json's `acceptance_predicate`) and `model-parity-drc` (`drc.ts` with
`parity: "model"`). The `not-implemented` status is gone with them. Each check also has its own CLI. Four controller
rulings bind them.

### CR-SEED-CHECK-USB-PLUG-OUT (ruling R35)

Controller ruling (the owner may override). **G325 removes the USB plug from the checks. The volume check does not
check the Seed's USB plug volumes (`layout/usb-plug.ts`, `OWNER_USB_PLUG_OPTIONS`).** The brief's two USB-C controls
are kept as controls of the mechanism, on a synthetic elevated volume in a test fixture, not on the plug: copper and a
low part under it, clear in z, pass; a tall part reaching up into it is refused.

- **How:** the layout data (`circuits/h7-seed-prototype/layout/layout-data.ts`) carries no plug volume, as Task 8 left
  it; integration/pcb/volume-check.test.ts holds that none of `OWNER_USB_PLUG_OPTIONS`' volumes is among the board's, and runs
  the two controls on pt2399-core's routed fixture.
- **Cost if wrong:** a plug clash found at the bench, which the owner has accepted (the box is open for USB, G321).

### CR-SEED-CHECK-NO-MODULE-OUTLINE (ruling R36)

Controller ruling (the owner may override). **There is no module outline (plan ruling 4 withdrew it; R23). Wherever the
brief says "module outline", read the Seed's own volumes at the owner's pose (`OWNER_SEED_VOLUMES`,
`layout/owner-placement.ts`).** The controls become: J1 and J2 inside the Seed's footprint pass, and an unrelated
underside body inside the Seed's volume is refused.

- **Evidence:** integration/pcb/volume-check.test.ts: on the committed board, no finding names J1 or J2; on a scratch copy
  with C5 (the 8 mm electrolytic, 13.0) moved to the underside at (56, 64), the check refuses C5 in "Seed underside"
  and "Seed body".
- **Cost if wrong:** a different module would need a new volume.

### CR-SEED-CHECK-ANCHORS (ruling R37)

Controller ruling (the owner may override). **The owner-placed sockets are anchors for the anchor check.
`anchorsUnmoved` covers every anchor in `layout/anchors.ts` (through the board geometry, which carries them with the
hung boards' switches) AND J1/J2 at the owner's pose, comparing position, rotation and side exactly.** The negative
control moves one part by 0.01 mm; a second control moves J2.

- **What is not compared:** the lock flag. A run locks the anchors and J1/J2 before seeding (R30, `requireSeedLocks`);
  this check asks whether the pose survived.
- **Evidence:** tests/pcb/anchors-check.test.ts: the committed board holds every declared pose; RV7 moved 0.01 in x,
  J2 moved 0.01 in y, and SW1 turned and flipped are each reported by name.
- **Cost if wrong:** none.

### CR-SEED-CHECK-OPEN-HEIGHT (ruling R38)

> **Superseded by the pot swap** (docs/known-gaps.md G329-G331): see "Superseding rulings for the entries the RV16AF-41 and the 10.7 depth carried" (G319 no longer applied) below.

Controller ruling (the owner may override). **An open height is a refusal, not a pass. `heightsFit` names each part
whose height is open as a finding (status `open`, the part named, "height not on record"), never skips it. The
owner-ruled exemptions G319 and G322 are applied by name, with the decision and the owner's words cited in the
finding, never by widening a room.**

- **How:** `tools/pcb/height-rules.ts` `heightFor` refuses an open or absent footprint. Both owner decisions are data
  in the layout data (`leadOverBodyExemptions`): G319 binds the socket footprint's leads over the RV16AF-41's courtyard;
  G322 binds "a pot leg and an underside jack ... where the lead's trimmed end is above the jack body in z", and is
  applied only where that condition holds (Task 9b, review M4, below). A lead pair no decision names is a finding that
  fails.
- **Evidence:** integration/pcb/height-check.test.ts: on the committed board R1 (the axial resistor, open) is `open`; J1/J2
  under the front-row pots cite G319; RV7 over J5 cites G322.
- **Cost if wrong:** a candidate fails until a height is recorded.

### Findings recorded for the controller (Task 9), not ruled

Each is how the implementation reads the brief where the brief, the rulings and the data did not settle it. None is a
ruling; each is visible in the code and its finding text.

- **The button passes the panel by design** (EC-BUTTON: the TC-6610-17-100G through a Ø4.0 panel hole), so the layout
  data names its footprint under `throughPanel` and the check reports it `through-panel`, not against the panel.
- **Every SMD footprint has no height on record** (`layout/heights.ts` covers through-hole parts only), so the codec
  path's 83 parts are `open` and `heights` refuses on every h7 candidate until their heights are read.
- The Task 9 review put four of these findings to the controller; the rulings that settled them (R39 rooms, R40
  parity, R42 hung boards) and the correction of how G322 was applied (review M4) are the next section. The text they
  replace is deleted.

## The Task 9 review's rulings (plan 2, Task 9b)

Four controller rulings on the Task 9 review, and two of its minor findings fixed with them.

### CR-SEED-HEIGHTS-NET-OF-TOLERANCE (ruling R39)

> **Superseded by the pot swap** (docs/known-gaps.md G329-G331): see CR-SEED-BOARD-DEPTH (the panel 8.4 above the top face; no room under a pot body) below.

Controller ruling (the owner may override). **Rooms are net of the 1 mm tolerance.** `layout/box.ts` carries it from
MC:13 and MC:285 ("the 1 mm mechanical tolerance on every position"), and `heights.ts` already subtracts it for the room
under the pot body (underPotBody 0.6 = 1.6 - 1.0). Every room the height check judges is therefore net of it,
consistently: a part fits only if its height is within the room less the tolerance, and each finding prints both
figures. A part designed to pass through a panel hole is judged as through-panel only where a cited source says so.

- **How:** `tools/pcb/height-check.ts` and `height-pairs.ts`: the panel (10.7, 9.7 net), the lip and back plate, the
  room under a pot body (1.6, 0.6 net), the Seed's bottom-side parts and the back plate, a hung board's ceiling. The
  pot body's room is 0.6 (R45 amends R27 to it).
- **Cited exceptions:** the buttons (EC-BUTTON) under R39 itself; the pots and the five jacks under R43 (below).
- **The LEDs:** no source in the repository puts the WP7113ID through or onto the panel. heights.ts says "The LED's
  mounting height in the panel (spacer, G-L1) is open"; open-items.md AUDIO-BOARD-MECH-LAYOUT and
  layout-carry-forward.md §1 carry "the LED spacers" as an open G-L1 item; the plan 2 geometry survey records "LED hole
  size NOT in the repo". So D8 and D9 (9.85) fail at 9.7, and the finding is reported.
- **Also failing under it:** J13 and J15, the solder-wire lead's bend under each hung board (6.8 below its underside,
  to z -16.5, against the lip at z -17.3: 0.8 nominal, -0.2 net).
- **Evidence:** integration/pcb/height-check.test.ts ("every room is net of the 1 mm tolerance, both figures printed (R39)").
- **Cost if wrong:** a part refused that fits by 1 mm or less.

### CR-SEED-PARITY-PER-FINDING (ruling R40)

Controller ruling (the owner may override). **KiCad schematic parity stays (amendment 2 keeps the link) and is judged
per finding.** A `net_conflict` finding from KiCad 10.0.5's schematic parity is excused only when, for that exact pad,
`boardAgainstModel` shows the pad's net equals the model's net; the excuse is written into the finding (the pad, both
nets, "excused by model parity, CR-SEED-PARITY-PER-FINDING"). Every other parity finding, and any net_conflict whose
pad disagrees with the model, fails. Never a blanket ignore by type or count.

- **How:** `tools/pcb/parity-excuse.ts`; the registry's `schematic-parity`, `drc-routed` and `drc-unrouted` count only
  the findings left standing, and each run writes the excuses to `parity-excused.txt`. A net named in the report with
  "/" is read against the board's "{slash}" token (KiCad writes one and prints the other).
- **Where the false class was first measured on this branch:** commit b71235a4 (plan 2 Task 6d, 2026-12-03), whose
  integration/circuits/h7-seed-prototype-board.test.ts pins "No corresponding pin found in schematic" on auto-named nets, and
  commit 6e4b0439, which recorded it in this file ("KiCad 10.0.5's false `net_conflict` occurs on this board: 407
  items, recorded, not suppressed").
- **Evidence:** integration/pcb/parity-excuse.test.ts: one false net_conflict excused and one real one (the same pad under a
  model that disagrees, a net the pad is not on, another type) failing; on the committed h7 board every finding KiCad
  reports is excused pad by pad. KiCad caps each type at 199, so the findings past the cap are never seen; the model
  check, uncapped, covers them.
- **Cost if wrong:** a genuine KiCad parity error hidden behind an agreeing model, which the model check would still
  show.

### CR-SEED-CHECK-NOTHING-DECLARED (ruling R41)

Controller ruling (the owner may override). **A check with nothing declared to judge stays `refused`.** pt2399-core is
not this plan's deliverable; a skipped check never looks like a passing one. No change.

- **Cost if wrong:** none for this plan.

### CR-SEED-HUNG-BOARD-FRAME (ruling R42)

> **Superseded by the pot swap** (docs/known-gaps.md G329-G331): see CR-SEED-BOARD-DEPTH (the hung boards' z is open) below.

Controller ruling (the owner may override). **The hung footswitch boards get their z frame**, from the stack-up the
spec and mechanical docs give, so their parts are judged for heights and volumes like the main board's instead of
`unchecked`. Every figure is cited to its source; a figure not on record is a refusal naming it (R38), never a default.

- **The figures** (`layout/height-check-data.ts` `hungBoards`, each from an export of its owning module):
  - plan: each board's outline in the panel (`HUNG_PANEL_OUTLINE`, `layout/panel.ts`) and the panel's translation
    from the box (`HUNG_BOARD_TRANSFORM`: no turn, dy from CR-SEED-PANEL), so a part's plan moves back into the box;
  - top face: the main board's underside (z -1.6, `BOX.z.underside`, MC:50) less the build B standoff 6.0 and one
    0.5 shim (`BUILDS.B`, `SHIM_WASHER`, `layout/footswitch.ts`; CR-SEED-FOOTSWITCH-STACKUP, CR-SEED-HUNG-STANDOFF):
    z -8.1, which is CR-SEED-HUNG-STANDOFF's "top face 18.80 below the panel";
  - thickness: 1.6, CR-SEED-HUNG-STANDOFF's "underside 20.40" (`BOX.boardThickness`, MC:50).
- **What is judged:** a hung board's top-face part against the main board's underside (net of the tolerance); its
  underside part against the face below it; a main-board underside part over a hung board against that board and its
  parts; the volumes in the box's plan at the hung board's z.
- **Measured on the committed board:** SW7 and SW8 (B3F-1000, 4.5) reach z -3.6, 2.0 under the main board's
  underside (1.0 net): fit. J13 and J15 fail (R39 above).
- **Evidence:** integration/pcb/height-check.test.ts and integration/pcb/volume-check.test.ts (R42 tests).
- **Cost if wrong:** a hung-board clash found at the bench.

### CR-SEED-HEIGHT-CITED-EXCEPTIONS (ruling R43)

> **Superseded by the pot swap** (docs/known-gaps.md G329-G331): see "Superseding rulings for the entries the RV16AF-41 and the 10.7 depth carried" below.

Controller ruling (the owner may override). **Two exceptions to R39's net rooms, each on its cited source:**

- **The pots are through-panel.** EC-BOARD-HEIGHT (docs/h7-platform/mechanical-and-controls.md): the board's top face is
  "set by short-shaft Alpha RV16AF-41 pots (D = 10.7), whose mounting face seats on the top panel".
- **The five 1/4 in jacks rest on the reference fit over the lip band**, judged nominally there. FIG-JACKS-OVER-LIP (on
  R-62): "Layout B names the five jacks as the only parts allowed to rest on the reference fit; any other part within
  the tolerance of the lip over the band is a violation".

How it is applied:
- `referenceFit` in layout/height-check-data.ts names the five jacks by reference (J4, J5, J6, J7, J16, from
  `LAYOUT_B_ANCHORS`), not by footprint.
- tools/pcb/height-check.ts applies it only where the floor under the part is the lip. Any other NMJ6, or one of these
  five anywhere else, is judged net of the tolerance.

Task 9b first recorded both exceptions under R39 as the implementer's reading. This ruling replaces that.

- **Evidence:** integration/pcb/height-check.test.ts:
  - J4 moved to (56, 30), over the back plate, fits net.
  - J4 left out of `refs` fails over the lip.
- **Cost if wrong:** a pot or a jack passed that does not fit, found at the first build (ENCLOSURE-FIRST-BUILD).

### CR-SEED-PARITY-CAP (ruling R44)

Controller ruling (the owner may override). **A parity finding type that comes back at exactly KiCad's per-type cap
(199) is truncated.** `schematic-parity` passes only if both hold:
- its detail states the truncation ("KiCad reported 199, its per-type cap; the rest are judged by model-parity-drc");
- `model-parity-drc` ran and passed on the same board, which the model check does over every pad.

Otherwise `schematic-parity` is `refused`. A failing parity stays failing.

- **How:** `KICAD_PER_TYPE_CAP`, `cappedTypes` and `applyParityCap` in tools/pcb/run-checks.ts, applied after every
  check has run.
- **Evidence:** tests/pcb/parity-cap.test.ts covers both branches, a missing `model-parity-drc`, and an uncapped report.
  On the committed h7 board, KiCad returns exactly 199 `net_conflict` items (Task 9b review).
- **Cost if wrong:** none beyond a refusal until model-parity-drc passes.

### R45: CR-SEED-UNDER-POT-ROOM (R27) amended

> **Superseded by the pot swap** (docs/known-gaps.md G329-G331): see CR-SEED-POT-PTV09 (withdrawn) below.

Controller ruling (the owner may override). **The room under the pot body is 0.6, net of the 1 mm tolerance. This
supersedes R27's first figure**, which came from a 0.5 margin. The R27 entry above now carries 0.6, and the code
(layout/height-check-data.ts, tools/pcb/height-pairs.ts) has no other figure.

- **Not amended here:** the owner-approved placement-rules.json (its pot-courtyard clause, "what ruling R27 opens: parts seated at
  most 1.1 mm high") and floorplan-intent.json (`context.fit`) still quote the old figure. They are approved criteria files, which
  this task may not edit. Their next amendment goes through the owner's approval path.
- **Cost if wrong:** a part under a pot refused that fits by 0.5 or less.

### CR-SEED-G322-NET (ruling R46)

Controller ruling (the owner may override). **G322's z condition is held net of the tolerance**, as the same geometry
is when no decision names it: the trimmed lead's end must clear the jack body by the 1 mm tolerance.

- **How:** tools/pcb/height-pairs.ts `leadOverBody`.
- **Evidence:** integration/pcb/height-check.test.ts. With the rear tab given as starting 2.0 off the face, the 1.4 tail
  clears by 0.6 nominal and fails ("NOT met"). On the committed board RV7 over J5 clears by 1.525 net and stays
  exempt.
- **Cost if wrong:** a lead refused that clears the body by less than 1 mm.

### Open finding for the owner: the hung boards inside the Seed's underside layer (Task 9b review I1)

Not ruled. The owner decides which changes; the controller is asking separately. Measured from the layout data in the
tree:

- **"Seed underside"** (the layer of the Seed's header insulators and bottom-side parts, at the owner's pose) spans
  x 30.416..81.566, y 55.334..73.334, z -10.12..-7.58.
- **The FSW1 hung board** spans x 13.5..37.5, y 70.5..85.5, z -9.7..-8.1. It overlaps that layer by 7.08 x 2.83 in plan,
  over its full 1.6 thickness.
- **The FSW2 hung board** spans x 75.16..99.16, the same y and the same z. It overlaps by 6.41 x 2.83 in plan.
- **The Seed's headers fall inside the boards:** J1's pads 18-20 (x 31.877..36.957, y 71.983) lie inside FSW1's
  outline, and pads 1-2 (x 77.597..80.137) inside FSW2's.

The volume check now judges each hung board's own body against every volume. On the committed geometry it fails by
name ("FSW1 hung board" and "FSW2 hung board" in "Seed underside", with these figures). The height check already
judged a main-board underside part over a hung board. Nothing in this task moves the Seed or reshapes a hung board.

- **Evidence:** integration/pcb/volume-check.test.ts ("each hung board's own body is judged against every volume ...").
  The control: the same boards given a test z clear of every volume produce no finding.

### Review M1 and M4, fixed

> **Superseded by the pot swap** (docs/known-gaps.md G329-G331): see "Superseding rulings for the entries the RV16AF-41 and the 10.7 depth carried" (M4's G322 findings) below.

- **M1:** the kept-parts and height checks excuse a pair only when the two parts are in DIFFERENT options of one
  alternative. Two parts of one option are fitted together and are held apart like any two parts (the button's
  pull-up over its own button is refused). Tests in integration/pcb/kept-parts-check.test.ts and height-check.test.ts.
- **M4: G322 is applied with its condition.** Its binding text is "a pot leg and an underside jack is not a defect where
  the lead's trimmed end is above the jack body in z". The NMJ6 is held as its two blocks (main body on the board face;
  rear tab from 3.925 off it, NMJ6_REAR_TAB), and a lead over a block is judged in z. **G322 binds RV7 over J5:** RV7's
  pad 3 lies over J5's rear tab, which starts at z -5.525, and the trimmed lead ends at z -3.0, so the condition holds
  and the finding cites G322. **RV8 over J7 is courtyard-only:** no block of J7 is under the leg, so no decision is
  needed and its finding says "courtyard only". The Task 9 text that G322 covered every RV16AF-41 leg over an NMJ6 is
  withdrawn.

## The small control pots (plan 2, pot swap: the owner's G329, G330, G331)

The owner replaced the six 16 mm control pots with small board-mount pots (docs/known-gaps.md **G329**: *"why are you
still using the 16mm pots? they are obviously too big for this project."*), asked for each row's pin row to face the
other row (**G330**), and adopted panel 1 of `docs/h7-seed-prototype/small-pots/small-pots.png` (**G331**: *"yes, adopt
it"*). G329 binds this prototype, not the full pedal: `docs/h7-platform/` is not changed, and where its figures no
longer apply here, this prototype's code cites the rulings below. The entries below replace, for this prototype, every
ruling that rested on the RV16AF-41 or on the board 10.7 below the panel; each superseded entry carries a pointer here.

### CR-SEED-POT-PTV09

Controller ruling (the owner may override); the part is the owner's (G329, G331). **Supersedes CR-SEED-POT.**

- **Part:** Bourns **PTV09A-6 B10K** (`CONTROL_POT`, `circuits/h7-seed-prototype/parts.ts`; symbol
  `Device:R_Potentiometer`): the horizontal/rear-mount PTV09 with the M9 x 0.75 threaded bushing, 10 kOhm linear.
  "PTV09A-6 B10K" names series, mount and track as the full design named the RV16AF-41; the full order code (shaft
  length, detent) is not chosen, and a schematic or a hand-built board does not need it (G245).
- **Datasheet:** Bourns *PTV09 Series*, REV. 01/25, the owner's copy (sha256 411cdb6a...28558),
  https://www.mouser.com/datasheet/3/40/1/ptv09.pdf (`bourns-ptv09` in `layout/sources.ts`, copy `owner-copy`).
- **Footprint:** `h7_seed_prototype:Potentiometer_Bourns_PTV09A-6_Single_Vertical`
  (`circuits/h7-seed-prototype/footprints.pretty/`, written by `docs/h7-seed-prototype/small-pots/footprint.ts` from
  `ptv09.ts`), moved there from the small-pots round. From DS p. 1, RECOMMENDED PCB LAYOUT (HORIZONTAL/REAR MOUNT):
  three Ø1.0 +0.2/-0 pin holes at 2.5 pitch, the pin row 7.0 from the lug line, the shaft axis on that line; two plated
  lug slots 2.2 x 1.8 +0.2/-0, 10.6 over their outer edges (centres 4.4 either side of the axis). Pad copper: the 0.254
  component-hole ring of `docs/standards/pcbway-fab-rules.md` (pins Ø1.51, slots 2.71 x 2.31 ovals). F.Fab: the body
  10.0 x 12.0 (DS p. 3: 5.5 and 6.5 about the axis), the Ø9 bushing and the Ø2 boss. Pad for pad the positions are
  KiCad's `Potentiometer_Bourns_PTV09A-1_Single_Vertical` (0 offset at every pad). The RV16AF-41's footprint is deleted.
- **The lug slots are the pads "MP"** and are on no net: `MECHANICAL_PADS` in `lib/kicad/footprint-pads.ts` names them
  for this footprint (the owner's G282 on a mechanical lug).
- **Controller ruling (the owner may override) - pin 1 to 3 order follows KiCad's PTV09A-1.** DS p. 1 does not say from
  which face its layout is drawn, so which end is pin 1 is not on record. The footprint numbers the pins as KiCad's
  library does, and the panel block wires pin 1 ccw to GND, pin 3 cw to VREF_A (`blocks/panel.ts`). **Cost if wrong:**
  the knob turns the wrong way; fixed by swapping the two end wires at the bench.
- **Controller ruling (the owner may override) - no hole for the axis boss. OPEN, flagged for the owner.** DS p. 3's
  PTV09A-6 side view draws a Ø2.0 +/-0.15 boss on the axis, 3.5 +/-0.3 behind the rear plane; DS p. 1's layout (and
  p. 2's for the -1) has no hole for it, so the footprint has none, and draws the boss on F.Fab only. If the boss is
  real and there is no hole, it holds the body 3.5 off the board and the 3.0 +/-0.3 pin tails would not reach through:
  the drawing is consistent only with a hole it does not show. What would settle it: Bourns, or a fitted part.
- **Heights** (`PART_HEIGHTS`, `layout/heights.ts`): 8.4 above the board (DS p. 3, the body's front face; the bushing
  passes the panel); pins 3.0 +/-0.3 behind the rear plane, trimmed to 1.4 (CR-SEED-LEAD-TRIM). The mounting tabs'
  length is not printed; they are soldered in the plated slots and trimmed with every lead.
- **The body sits on the board** (`potBodies`, `layout/height-check-data.ts`; `tools/pcb/height-rules.ts`,
  `height-pairs.ts`): its plan is the footprint's 10 x 12 F.Fab rectangle starting at the top face, so **any part or
  lead tail inside it is a collision**, at any height or trim. The height tooling now states a body as a rectangular
  plan and how far off the face it starts (0 for this pot) instead of a suspended circle.
- **Superseded with the RV16AF-41, and removed (supersede means delete):** the 0.6 trim under a pot body
  (`LEAD_TRIM.underPotBody`) and the room under the pots (CR-SEED-UNDER-POT-ROOM, R27, and its amendment R45); the G319
  exemption (*"the pots are suspended above the board, so parts *will* fit under them"*), whose premise this pot does
  not meet; the RV16AF-41's height entry and its Ø17 can.
- **G322 is kept, on the PTV09A-6's legs.** Its binding text, *"a pot leg and an underside jack is not a defect where
  the lead's trimmed end is above the jack body in z"*, is about a pot leg, not the RV16AF-41 in particular, and the
  height check still holds its z condition (R46). At G331's poses the lug slots of RV5, RV7, RV8 and RV10 lie over the
  rear tabs of J6, J4, J7 and J5 in plan (`tests/circuits/h7-seed-prototype-mech.test.ts`); the trimmed tails end
  2.525 above the tabs (1.525 net of the tolerance).
- **Pin 21's load is unchanged** (CR-SEED-PIN21-LOAD): the B10K at -20 % is R-16's allowance, and the PTV09's standard
  tolerance is +/-20 % (DS p. 1, read from a copy of REV. 01/25 fetched from the URL above, sha256 c073f8c5..., not
  checked against the owner's copy).
- **Cost if wrong:** the footprint is a drawing of a datasheet nobody has fitted; the boss and the pin order are the two
  places it can be wrong, each said above.

### CR-SEED-BOARD-DEPTH

Controller ruling (the owner may override), on the owner's G329-G331. **The h7 Seed prototype's main board top face sits
8.4 below the top panel's inner face** (`BOX.topFaceBelowPanel`, `layout/box.ts`): the PTV09A-6's rear plane sits on
the board and its body's front face, where the bushing starts, seats on the panel's inner face; DS p. 3 prints 8.4
between the two, with no tolerance. **This is the prototype's own figure: MC's EC-BOARD-HEIGHT (10.7, MC:50) does not
bind it since G329**, and `docs/h7-platform/mechanical-and-controls.md` is not changed. MC's box faces (rim, lip, back
plate, MC:136-138) still bind.

- **Thread stack** (DS p. 3): panel 2.25 + washer 0.4 + nut 2.0 = 4.65 on the 5.0 thread, 0.35 to spare (0.15 at the
  2.2 maximum nut). Powder coat on the two faces comes out of that and is not on record.
- **What follows, each computed from `BOX` by MC's method:** underside 10.0 below the panel; room to the back plate's
  centre face 21.0, to the lip's top 18.0, to the rim 20.0 (MC:152-154's method); the 1/4 in jacks clear the lip by 1.33
  net, so the reference fit (FIG-JACKS-OVER-LIP) is no longer needed for them; the collar allowance on the top face is
  8.4 - 7.09 - 1 = **0.31** in build B and 8.4 - 5.00 - 1 = **2.40** in build A (MC:396's method); the Seed's tallest
  part clears the back plate by 5.546 (4.546 net).
- **The wall holes move up 2.3, and MC's hole heights do not apply to this prototype.** Every wall part (the five 1/4 in
  jacks and the DC jack J3 under the board, the rear-wall USB-C and MIDI jacks) is fixed to the board, so its hole
  stands at the same height above or below the board as before and 2.3 nearer the panel than MC's figures, which are
  measured from the panel for a board at 10.7. The 1/4 in jack hole's lower tangent is 8.4 + 1.6 + 14.04 = **24.04**
  below the top panel's inner face (MC:186 FIG-JACK-HOLE-CROSSCHECK's method; MC's 26.34 is the 10.7 board's; the
  owner's reference pedal measured 26.77, F-5), and the jack's bottom 8.4 + 1.6 + 15.67 = 25.67 (MC:177's 27.97 is the
  10.7 board's). **Do not drill this prototype's box from MC:177/186 or any other panel-referenced wall-hole figure in
  `docs/h7-platform/mechanical-and-controls.md`**: take each hole's height from the board (the part's axis above or
  below the board face) plus 8.4 (top face) or 10.0 (underside). MC is the platform's and is not edited.
- **THREE CONSEQUENCES ARE OPEN OWNER QUESTIONS, NOT SETTLED HERE AND NOT DEFAULTED**
  (`circuits/h7-seed-prototype/layout/open-at-board-depth.ts`; the small-pot impact survey, section 2):
  1. **The hung footswitch boards' stack and rest gap.** CR-SEED-HUNG-STANDOFF's 6.0 standoff and one shim were chosen
     for 10.7; at 8.4 build B's rest gap is -0.80 (Alpha) / -0.89 (PBS), outside the window, and the standoff screw heads
     (2.40) no longer fit under build B's collar (0.31). `switchTopBelowPanel` and `restGap` refuse with the question; the
     layout data states the hung boards' z open, so the height and volume checks report every hung-board part `open`.
     The survey measured one restoration (Keystone 24392, 8.0 mm, with one or two shims) and found the screw heads under
     the collar fail at any standoff length: a different collar stack-up, or screws that do not sit under the collar.
  2. **The push-button stem.** The TC-6610-17-100G stands 6.35 proud of the panel at 8.4 (4.05 at 10.7, FIG-BUTTON-FIT);
     LCSC lists a TC-6610-13-260G (2.35 proud, 2.6 N against 1 N). Which is acceptable is the owner's call; the height
     check reports the buttons `open` with the question rather than `through-panel`.
  3. **LEDs D8 and D9** (WP7113ID, 9.85 seated) stand above the 7.4 left under the panel net of the tolerance. The height
     check reports them `exceeds`; their mounting (spacer, panel hole, G-L1) is the owner's.
- **Other top-face parts above 7.4** that are not placed yet: the 1x02 and 1x07 headers (8.38), the 1x03 and 2x02 with
  shunts (8.64), the R-78E (10.9) and the radial and disc capacitors. They go to the underside by the intent's own rule,
  whose figure is the approved criteria's (below).
- **Supersedes, for this prototype:** the 10.7 and 12.3 figures in CR-SEED-REAR-EDGE and CR-SEED-REAR-EDGE-TABS (their
  argument, that the wall is no nearer the board below the panel than at it, holds at 8.4 to 10.0 too); the depth line
  of CR-SEED-HUNG-STANDOFF and its collar margin; the 10.7 in R39's and R43's applications (the panel at 8.4, 7.4 net;
  the pots seat on the panel by this ruling, not EC-BOARD-HEIGHT).

### CR-SEED-CONTROL-POSES

Controller ruling (the owner may override) on how G330/G331 are written as poses; the positions are the owner's.
**Supersedes the G324 amendment of CR-SEED-LAYOUT-ANCHORS, its buttons-at-rotation-0 choice, and the Task 6d pot/pot
finding's resolution.** In `layout/anchors.ts`:

- **The pots' pin rows face each other** (G330): the rear row's (RV5-RV7) 7.0 forward of the shaft, the front row's
  (RV8-RV10) 7.0 rearward. G331 and its drawing call these "KiCad 0" and "KiCad 180" in the drawing's own frame
  (`small-pots/ptv09.ts`: angle 0 puts the pin row toward +y); the footprint's pins lie 7.0 in -x of the shaft, so the
  footprint rotations are **90** (rear row) and **270** (front row). Pin 1 sits 2.5 in +x of the shaft in the rear row
  and 2.5 in -x in the front row, as the drawing numbered them.
- **The front row of control positions moves 3.441 toward the rear wall** (G331), from MC:270's y 49 to **45.559**:
  RV8-RV10, SW4-SW6, their panel holes and knobs. The knob gap becomes 4.559 (limit 4) and the knob to footswitch nut
  14.20 (limit 10). This changes MC:270's panel holes for this prototype; G331 is the owner's ruling on it.
- **Every button SW1-SW6 turns a quarter turn about its own stem axis** (G331), KiCad +90 as the drawing turned it: the
  6.5 pad span runs along y, and the pot's lug slots clear the button's pads by 1.577.
- **The Seed (J1, J2 and the module) moves 3.834 toward the rear wall** (G331): `SEED_SOCKETS` in
  `layout/owner-placement.ts` is the owner's hand placement (`OWNER_SOCKETS`, the read-back of 9b6bc524) moved by
  G331, J1 at y 68.149054 and J2 at y 52.909054; the Seed's edge is 1.000 from both hung boards.
- **G324's quarter turns are superseded** with the RV16AF-41 they were made for.
- **Held by:** `tests/circuits/h7-seed-prototype-control-poses.test.ts` (pin rows, lug slots, pin 1, the buttons) and
  `tests/circuits/h7-seed-prototype-layout-data.test.ts` (every axis against MC's table with G331's front row);
  **panel 1's clearance tests re-run against the layout data** in
  `tests/circuits/h7-seed-prototype-control-clearances.test.ts` (`layout/control-clearances.ts`): every test the round
  ran (176, plus one pad pair that holding round pads exactly brings inside the round's 3 mm listing filter) passes, the
  least being the front pot bodies at the 1 mm limit from J2's pads (RV8 / pad 1, RV9 / pads 9-12, RV10 / pad 20): each
  margin is **5.4e-5** (1.000054), exactly the .000054 in J2's y 52.909054, carried from the owner's 9b6bc524 placement.
  **J2's y must stay at 52.909 or more**: re-placed by hand in KiCad or snapped to a 0.01 grid (52.90), all six fail
  (the test's negative controls show both).
- **Cost if wrong:** the front pot bodies sit exactly at the 1 mm part-to-part limit from J2's socket pads; any move of
  the Seed rearward, or of the front row forward, fails that test (the test's negative control moves the Seed 0.01).

### Superseding rulings for the entries the RV16AF-41 and the 10.7 depth carried

Each is a controller ruling (the owner may override); each superseded entry above carries a pointer to this section.

- **CR-SEED-PANEL** (the control positions' parts): the pot fit is the PTV09A-6 B10K on its project footprint
  (CR-SEED-POT-PTV09), not the RV16AF-41.
- **CR-SEED-PIN21-LOAD:** the six pot tops are PTV09A-6 B10K; the 8.0 kOhm (-20 %) allowance and the 2.635 mA stand
  (CR-SEED-POT-PTV09).
- **CR-SEED-LAYOUT-ANCHORS:** the buttons are at rotation 90, not 0, and the pots' rotations are CR-SEED-CONTROL-POSES';
  the relays' and LEDs' choices stand.
- **CR-SEED-NMJ6-REAR-EXTENT:** its pot-pin findings (J5's tab reaching RV7's pin 3, G324's RV5) are of the RV16AF-41;
  at G331's poses the lug slots of RV5, RV7, RV8 and RV10 reach over the rear tabs of J6, J4, J7 and J5 in plan, and the
  z argument (the trimmed tail 2.525 above the tab) still holds (CR-SEED-POT-PTV09).
- **CR-SEED-LEAD-TRIM:** its 0.6 bound under a pot body is withdrawn; no lead may emerge under a PTV09A-6 body at any
  trim. The 1.4 general bound and the sockets' 0.6 stand.
- **CR-SEED-HUNG-STANDOFF:** the parts and positions stand; the screw head under the collar (2.40 against 0.31) and the
  depth line are the open hung-board question of CR-SEED-BOARD-DEPTH.
- **CR-SEED-FOOTSWITCH-STACKUP:** the rest-gap method stands; its results at 8.4 are the same open question.
- **CR-SEED-POT-BUTTON-ALTERNATIVES (R18):** stands unchanged. Each position's pot and button still share an axis and
  their courtyards still overlap; the six pairs are the same.
- **The Task 6d findings** (the pot/pot terminal collisions resolved by G324; J2 pads under the front pots' courtyards
  covered by G319): withdrawn with the RV16AF-41. Under G331 no pot pad meets another pot's, and J2's pads are 1.000
  from the front pot bodies (CR-SEED-CONTROL-POSES).
- **The owner's Seed placement read back (plan 2, Task 6b):** the read-back stands as the record of what the committed
  board holds; the Seed's pose is now that placement moved by G331 (CR-SEED-CONTROL-POSES).
- **CR-SEED-UNDER-POT-ROOM (R27) and R45:** withdrawn (CR-SEED-POT-PTV09).
- **CR-SEED-CHECK-OPEN-HEIGHT (R38):** G319 is no longer applied; G322 is, on the PTV09A-6's legs. An open figure the
  layout data states (the hung boards' z, the buttons' fit) is reported `open` like an open height.
- **CR-SEED-HEIGHTS-NET-OF-TOLERANCE (R39):** the panel is 8.4 above the top face, 7.4 net; there is no room under a pot
  body.
- **CR-SEED-HUNG-BOARD-FRAME (R42):** the frame logic stands; the hung boards' z is open (CR-SEED-BOARD-DEPTH), so their
  parts are `open`.
- **CR-SEED-HEIGHT-CITED-EXCEPTIONS (R43):** the pots seat on the panel by CR-SEED-BOARD-DEPTH; the buttons' pass is
  open (the stem question); the five jacks' reference fit stands but at 8.4 they clear the lip net without it.
- **Review M1 and M4:** M1 stands; M4's G322 findings were of the RV16AF-41's legs over J5 and J7, and are re-stated in
  CR-SEED-NMJ6-REAR-EXTENT's supersession above.

### What the pot swap leaves disagreeing (not regenerated here)

- **The board** `drafted/h7-seed-prototype/h7-seed-prototype/h7-seed-prototype.kicad_pcb` still carries the RV16AF-41's
  footprint at G324's poses, the buttons at rotation 0, and J1/J2 at the 9b6bc524 placement. The checks that compare it
  with the model fail, by name, until it is regenerated: the schematic page's six pot Footprint fields first
  (`panel.kicad_sch`, a drawing change for the owner's verdict), then the board from the schematic (`make pcb-update` on
  an empty board), `make pcb-geometry` (anchors and owner-placed parts), and `make pcb-model-partition`.
- **The approved criteria** (`floorplan-intent.json`, `placement-rules.json`) quote 10.7, 9.7, 18.7, 15.7, the collar's
  2.61, G319 and G324; a proposed amendment is with the controller for the owner. Not edited here: an agent never
  authors the criteria its own artifact is judged by.

## The parts too tall for the top face, placed by industry standard practice (the owner's G332)

The owner, docs/known-gaps.md **G332**: *"I want to do as much of industry standard practice as possible. Place the
parts accordingly, choosing the top or the bottom side of the pcb as necessary considering physical constraints"*. It
replaces both options drawn in `docs/h7-seed-prototype/criteria-amendment-2/` (neither was chosen). The data is
`circuits/h7-seed-prototype/layout/tall-parts.ts`, held by `integration/circuits/h7-seed-prototype-tall-parts.test.ts`; the
packing is `docs/h7-seed-prototype/g332-placement/pack.ts`; the criteria text is revision 4 of
`docs/h7-seed-prototype/criteria-amendment-2/proposal.md`. Nothing here edits the board or the approved criteria.

**Rewritten after the independent review** (`.superpowers/sdd/2026-12-02-h7-seed-prototype-layout/g332-review.md`):
its C-1 (the area figures hid that underside_tall does not pack), I-1 (both makers do give the electrolytics' maxima),
I-2 (shorter parts were not weighed), I-3 (J12/J14's practice was unsourced and unmarked), I-4 (the region rule could
not fail) and I-5 (the fit test could not fail on a known misfit). The area measure (`g332-placement/measure.ts`) is
deleted: a packing supersedes it.

### The practices, and where each comes from

Each was read on 2026-12-04. Where only a standard's clause TITLE could be read (IPC sells the text; the tables of
contents are free), the entry says so, and the practice rests on what else is cited, or is written **not sourced**.

- **P1, a part near the circuit it serves.** IPC-2221C (2023) §8.1.2 *Component Placement* exists (title only:
  https://www.ipc.org/TOC/IPC-2221C-TOC.pdf, sha256 9bccf0a6...4d9dc6, TOC p. vii); its text was not read. Applied
  through the approved criteria's own `separation.input_to_output` (inputs by J4 J5, outputs by J6 J7) and P2.
- **P2, a supply's bulk capacitor near the IC it serves.** TI THS4281 data sheet, SLOS432B, §9.1
  (https://ti.com/document-viewer/THS4281/datasheet/power_supply_recommendations): *"A bulk decoupling capacitor is
  recommended (6.8 μF to 22 μF) within 1 inch"* and *"a ceramic (0.1 μF) within 0.1 inch of the power input pins"*.
  **This is another op-amp's sheet**, used as the rule it states; the fitted TLC2272ACP's own sheet asks only that the
  0.1 µF sit *"as close to the device as possible"* (relayed from the review, not read here). The approved
  `decaps.max_distance_mm` 10.0 already binds C1 C4 C8 C20 C22 C32 C34, tighter than 25.4.
- **P3, a user-set jumper near its circuit and reachable.** IPC-2221C §8.1.4 *Accessibility* exists (title only); its
  text was not read, so **reach as an industry rule is not sourced**. Applied on the repository's own record of reach:
  CR-SEED-JUMPERS-UNDERSIDE (R28), the underside faces the removable back plate (MC:19) and is reached with it off.
- **P4, a radial electrolytic laid on its side.** That it is a recognised mounting: IPC-A-610J §7.1.7 *Radial Leads –
  Horizontal*, §7.1.2.1 *Bend Radius* (Table 7-1), §7.1.2.2 *Space between Seal/Weld and Bend*, §7.2.2.1 *Adhesive
  Bonding – Nonelevated Components* (titles only: https://www.ipc.org/TOC/IPC-A-610J_TOC.pdf, sha256 7f4381e0...2e4).
  The maker: Nichicon *Application Guidelines for Aluminum Electrolytic Capacitors*
  (https://www.nichicon.com/getmedia/8caebfb7-5464-4cb6-b2d9-dad04ab4cc75/e-guide_all.pdf, sha256 7bcf8f75...0ab9): PDF
  p. 6, horizontal mounting is a made-to-order lead form; p. 9 (12) w, a lead is bent *"prior to soldering without
  applying too much stress"*; p. 10 (17), *"Do not tilt lay down or twist the capacitor body after the capacitor are
  soldered"*; p. 11 (21), a fixing material must contain no halide and must not be applied *"all around the end
  seal"*. The bend: J-STD-001E 6.11 as NASA's comparison quotes it (*What's new in J-STD-001ES*, NASA Workmanship
  Standards Program, 26 March 2013, https://nepp.nasa.gov/files/24348/What%E2%80%99s%20new%20in%20J-STD-001ES%20032113.pdf,
  sha256 c941551e...0ae7b, PDF p. 14): *"Leads shall extend at least one lead diameter or thickness but not less than
  0.8 mm [0.031 in] from the body or weld before the start of the bend radius"*. **The minimum bend radius is not
  sourced** (IPC-A-610J Table 7-1's text not read).
- **P5, a right-angle header against a vertical one.** Samtec TSW, catalog F-226 p. 1 (`samtec-tsw`), offers
  right-angle (-RA) versions of the same header. Which is the practice for a hand-set jumper: **not sourced**; decided
  on P3's reach.
- **P6, tall through-hole parts on the underside of a board whose underside faces a removable plate.** **Not sourced**
  as an industry practice (IPC-2221C §8.1.1.2 *Mixed Assemblies* exists, title only). Applied as G332's own words
  direct, on physical constraint.
- **P7, a lead header near the hung board its lead goes to, standing vertical.** **Not sourced.** Applied on physical
  constraint only. What the footswitch lead header actually needs is **not on record**: the mating housing (no part is
  chosen for the two-wire lead's main-board end, so its height above the 8.38 posts is unknown), and the wire's route
  from the main board's underside to J13/J15 on the hung boards' underside (CR-SEED-FSW-WIRE-PADS gives J13/J15's
  footprint, not the lead's length or path).
- **P8, a lower part of the same value and rating.** Searched for a current, orderable through-hole radial of 10 µF
  35 V and 22 µF 35 V whose maker's maximum height is at most 7.4: Rubycon's MH5 (5 mm height; 35 V 10 µF 5 x 5, 22 µF
  6.3 x 5, *"L+1.5MAX"*) is marked **"OBSOLETE PRODUCTS"** on its own sheet
  (https://www.rubycon.co.jp/wp-content/uploads/catalog-aluminum/MH5.pdf, sha256 367f8083...); Rubycon's MH7 (7 mm
  height) prints *"L+1MAX"*, 8.0 at most, over 7.4 (.../MH7.pdf, sha256 89ea773b...); Nichicon's current radial
  catalogues (CAT.8100M UPJ, UVK; CAT.8100N UPW) tabulate φ8 and up only. **No current maker's sheet for such a part
  was found**; distributor listings (5 x 5 parts under resellers' own brands, surface-mount cans) are not a maker's
  sheet and are not taken.

### The electrolytics' dimensions, from both makers (review I-1)

- **ECA-1VM100**, Panasonic M-A series, ABA0000C1218, 01-Sep-25 (`panasonic-m-a` in `layout/sources.ts`): p. 1
  Dimensions *"øD±0.5"*, *"L ≤ 16：L±1.0"*, øD 5.0: ød 0.5, F 2.0 (F±0.5); p. 3, 35 V, 10 µF, 5.0 x 11.0, ECA1VM100.
- **UPJ1V220MDD**, Nichicon CAT.8100J (`nichicon-upj-8100j`; Nichicon's document as a distributor hosts it): p. 1
  *"φD+0.5 MAX."*, *"L + α MAX."* with α 1.0 for φD < 8, P 2.0, φd 0.5; p. 6, 35 V, 22 µF, 5 x 11, UPJ1V220MDD.
  **The current CAT.8100M no longer lists it**, so whether it is still made is not established (the review's sourcing
  flag; for parts/electrolytic-22uf-35v-radial-5x11mm.json, not this placement).
- So each is at most **5.5** across and **12.0** long. `PART_HEIGHTS` now carries the upright pose, 12.0 (the
  footprint is no longer OPEN); laid on its side a body stands at most 5.5.

### CR-SEED-G332-PLACEMENT

Controller ruling (the owner may override), citing G332. **All seventeen go on the UNDERSIDE, standing vertical, on
their present footprints, each in the region under its own circuit** (`TALL_PARTS`, `UNDERSIDE_REGIONS`):

| part | face, orientation, part | region | serves |
| --- | --- | --- | --- |
| J8, J9 | underside, vertical 1x03 with shunt, TSW-103-07-G-S | under audio_in (x 74.97..111.16, y 0.60..55.89) | the input stages' selectors |
| J10, J11 | underside, vertical 1x03 with shunt, TSW-103-07-G-S | under audio_out (x 1.50..36.59, y 0.60..55.89) | the output stages' selectors |
| J12 | underside, vertical 1x02 | front left (x 1.50..56.33, y 55.89..85.66) | FSW1's lead (J13), R101 C78 R102 |
| J14 | underside, vertical 1x02 | front right (x 56.33..111.16, y 55.89..85.66) | FSW2's lead (J15), R103 C79 R104 |
| C1, C4 | underside, upright, ECA-1VM100 | underside_tall | U1's and U2's input (VIN_9V); U1's 3.3 V output |
| C6, C8 | underside, upright, ECA-1VM100 | under power | the VMID divider; U3's supply |
| C20, C22 | underside, upright, ECA-1VM100 | under audio_in | U4's, U5's supply |
| C26, C30 | underside, upright, UPJ1V220MDD | under audio_out | the output DC blocks |
| C32, C34, C35 | underside, upright, ECA-1VM100 | under audio_out | U6's, U7's supply; the output bias |

- **The electrolytics, weighed on the three practices the owner was told about (review I-1, I-2):**
  - **(c) a lower part:** none current from a maker's sheet (P8). Not available.
  - **(b) laid on the top face:** it fits the height, 5.5 against 7.4 net. It needs leads formed before soldering
    (P4), a fixing that keeps off the end seal, and a bend radius that is not sourced. Its courtyard is at least the
    body 12.0 + the 0.8 straight run + half the 0.5 lead + the 1.6 pad's half, 13.85 long, plus KiCad's 0.5 canned-cap
    courtyard margin each end (KLC F5.3, R25), **14.85 x 6.5 = 96.5 mm2 before any bend radius**, against the upright
    footprint's 7.5 x 7.5 = 56.25 (KiCad's CP_Radial_D5.0mm_P2.00mm courtyard, Ø7.5). It would go on the top face,
    which the packing below shows cannot hold even the approved zones' own parts.
  - **(a) upright on the underside:** 12.0 against the lip band's 17.0 net and the centre's 20.0; no new footprint;
    the smaller courtyard. Through-hole parts on the secondary side are not sourced as a practice (P6).
  - **Ruled (a)**, on physical constraint: (c) is not available, and (b) puts about 1.7 times the area on the face
    with the least room. No lay-down footprint is written, since none is chosen. Laying down stays the lever if the
    owner frees top-face room (the blocker below).
- **The headers J8-J11 stand vertical on the underside**, not right-angle on the top: the top face is reached only
  with the board out (P3, R28); the underside with the back plate off. 8.64 fits the lip band's 17.0 net by 8.36.
- **J12 and J14 stand vertical on the underside on P7, which is not sourced.** Reach does not decide them (they are
  lead headers, not jumpers; review I-3). They go to the underside because 8.38 unmated is over the top's 7.4 and a
  right-angle header's mated housing is not on record either; vertical leaves 8.62 of the lip band for a housing whose
  height is not on record. **What would settle it:** the lead's mating part and its route to J13/J15.
- **No other part is caught:** the test derives the set from the model and the recorded heights. The 5 mm discs and
  the DIN0207 resistors stay OPEN; the one reading of each is short (5.6; Ø2.5), and the test does NOT cover them
  (review M-4).
- **All seventeen moves rest on the 8.4 board depth** (CR-SEED-BOARD-DEPTH), which rests on the open axis-boss
  question (CR-SEED-POT-PTV09): if the boss holds the pot body 3.5 off the board, the top room returns to about 10.9
  net and most of the seventeen fit the top face (review M-6).

### Finding, for the owner: the main board is not shown to place (BLOCKED)

`pack.ts` packs every part at the placer's clearance against the real keep-outs (each lead tail kept off a pot body,
a wall jack's body and the hung boards; each underside body off the Seed zone). A greedy first fit, so a part it
cannot place is "not shown to place", not "proven impossible". Its controls: codec_path's 83 parts place in their zone
(positive); underside_tall's ten at revision 2's bounds do not, C5 left over, as the review found by hand (negative).

- **The whole board, with the seventeen where G332 puts them and the approved zones (revision 2's I-4/I-5 bounds): 146
  of 268 placed, 122 not**: audio_in 28, audio_out 23, power 6, underside_tall 1 (C5), the seventeen 12, panel 22, io
  26, bypass 4. `integration/circuits/h7-seed-prototype-tall-parts.test.ts` "THE BOARD PLACES" fails naming each.
- **The approved top-face zones do not hold their own parts:** each packed alone, less the parts G332 moves, audio_in
  places 9 of 32, audio_out 5 of 26, power 10 of 14. Their outer thirds lie over the underside wall jacks, whose bodies sit on the underside, so no
  through-hole part's lead may come through there; the pots, buttons and their pads take most of the rest.
- **Without any zone, 121 of 268 are still not placed**; 200 DIN0207 resistors packed alone on an otherwise empty board
  stop at 65 (the board carries 98). The gap is too large to be the greedy packer's alone.
- **This is not G332's to settle.** Where the board's through-hole parts can go is now an owner question: what the
  board may give up or change (for example the 83 unfitted codec footprints kept by G328, the resistors' footprint, the
  hung boards' z, which this packing treats as blocking both faces because it is open). No option is chosen here.
- **Cost if wrong:** the placement is proposed and the regions are data, but no run can succeed until the board's room
  is settled; the checks say so by name.

## Choices left open


Each is a choice this task could not close from evidence it read. None is stood in for; each is in
`OPEN_PART_CHOICES` in `circuits/h7-seed-prototype/parts.ts`.

### CR-SEED-OPEN-ESD

Open: **the jack ESD diodes.** The full design fits a Nexperia PESD12VL1BA,115 (SOD-323,
bidirectional, Cd 19 pF typical) on every audio tip and on the expression tip and ring, an owner
decision for the full pedal (OWN-03, `analog.md` §6.6). It has no through-hole form, and this task
found no through-hole bidirectional TVS whose data sheet states a capacitance near it; a larger
TVS would load the high-impedance input. Fitting a through-hole TVS, clamping to the rails with
diodes, or leaving ESD protection off the bench prototype are three different circuits, and the
choice belongs to the blocks that carry the jacks (Tasks 8 and 9) or to the owner.

**Task 8 (2026-12-02) did not choose one.** `bypassBlock()` holds the four audio jacks without ESD
parts and its test asserts that nothing but the jacks and relays touches a jack net, so the
choice stays open and visible rather than defaulted; the full design's OWN-03 remains an open
owner decision for this board. The expression jack is Task 9's.

**Task 9 (2026-12-02) did not choose one either.** The expression jack, the two MIDI jacks and the
panel USB-C are held without ESD parts (CR-SEED-IO, CR-SEED-USB), and its test asserts no PESD or
USBLC6 part is in `ioBlock()`. The open item applies to all of them.

### CR-SEED-CODEC-NOTE

**The codec page carries the h7 pedal's CR-PEDAL-POPULATION note unchanged.**
- **Label:** Controller ruling (the owner may override).
- **Ruling:** the codec page keeps the population note the h7 pedal's codec page carries (class 1 of CR-PEDAL-POPULATION, `docs/h7-platform/decisions.md` line 2080, listing the five not-fitted codec parts and CODEC-10's sheet note). The codec blocks are the pedal's, included unchanged (`circuits/h7-seed-prototype/blocks/codec-path.ts`), so the five parts are not modelled on this board either, and EXP_I2C_SCL and EXP_I2C_SDA are contract pins 12 and 13 here too: the note is true of this board's model. Its mention of v1's `R_RST_PD` is the pedal's history, carried with the note.
- **Binding:** `PAGE_NOTES.codec` in `circuits/h7-seed-prototype/board.ts` is built from the pedal's `NOT_FITTED_PARTS` and `CODEC10_SHEET_NOTE`, and `tests/circuits/h7-seed-prototype-page-notes.test.ts` holds the committed codec sheet to it.
- **If the owner overrides:** dropping the note is a one-page redraft of the codec page (its sha256 and replay record change), plus removing the `codec` entry from `PAGE_NOTES`.

### CR-SEED-BENCH-9V

**With a Seed fitted, the first bench runs are on a 9 V adapter; 12 V only after the Seed's VIN current is measured.**
- **Label:** Controller ruling (the owner may override).
- **Ruling:** this board follows the full design's R-50 (`docs/h7-platform/decisions.md` line 1211; EC-SEED-BENCH in `docs/h7-platform/power.md`): a Seed's switch-on cannot be bounded from published data, so the Seed is first powered from 9 V, and the adapter moves to 12 V (recommended for full output, CR-SEED-VA-PROTO) only after bring-up has measured the Seed's VIN current through switch-on (`docs/h7-seed-prototype/bring-up.md` sections 1 and 7.1). R-50's stated cause is the full design's module switch Q_MSW, which this board does not have; the ruling carries the measurement order rather than that cause, because the measurement it asks for is cheap and the Seed's switch-on is unbounded here too.
- **Cost if wrong:** one extra adapter swap at bring-up; the first output-level checks on 9 V read about 1 dB short of full swing.
- **If the owner overrides:** bring-up.md sections 1 and 7.1 start on 12 V directly.
