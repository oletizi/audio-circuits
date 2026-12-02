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
work of the block that draws the part.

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
  filtering and the divider.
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
  - a **Ø7.5 +0.2/−0** hole on the shaft axis and a **Ø3 +0.2/−0** hole **7.8** from the axis on
    the same line, away from the pins, both `np_thru_hole`;
  - the body **Ø17** (front view), the Fab outline, centred on the axis;
  - pad numbers **1, 2, 3 left to right**, as the CIRCUIT diagram beside the detail draws them.
    **The detail itself numbers no hole**, so that order is read from the diagram, not from a label
    on a hole; the block that wires the pot (ccw 1, wiper 2, cw 3,
    `POTENTIOMETER_PIN_NUMBERS`) and Plan 2 should check it against a fitted part.
  - Not on the drawing, so chosen and said: a 0.5 mm copper ring (2.2 mm pads), pad 1 square,
    origin on pad 1, courtyard 0.5 mm outside the body circle, the holes and the pads.
- **For the layout, recorded and not ruled here.** The Ø7.5 hole sits on the shaft axis, where the
  full design's both-fits scheme centres the TC-6610 button land (spec Decisions, "Both footprints
  (pot and button) at every control position"; `mechanical-and-controls.md` §4.2). A Ø7.5 hole
  reaches 3.75 (3.85 at +0.2) from the axis; `Button_Switch_THT:SW_PUSH_6mm`'s pads centred there
  sit 3.95 from it with 2 mm copper, so **the hole cuts the button's pads**. The side view also puts
  the board behind the body (leads run back 10.7 + 5 from the mounting face; the full design reads
  the same, `mechanical-and-controls.md:50`, :251), where the Ø7.5 and Ø3 holes match the bushing
  and the anti-rotation tab, which seat on the panel. The footprint carries both holes because the
  drawing's PCB detail draws them; whether a board under the body needs them, or the button
  footprint is the one to keep at the centre, is Plan 2's or the owner's to rule.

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
