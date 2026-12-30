# h7-seed-stack-power bill of materials

h7 Seed stack power board on the stack's rails at their highest: power_VIN_JACK and VIN_MOD 12.6 V, VA_PROTO 12.6 V, V_COIL/V_LED/V_MIDI/3V3_PU 3.399 V, VREF_A 3.513 V, io_VBUS 5.5 V; no controls. Resistor and trimmer power ratings are bounded by the rail and per-part bounds (circuits/h7-seed-stack/bom/), not simulated.

## On the board

| Designators | Needs | Requirement | Qty | Buy | Description | Manufacturer / MPN | Links | Unit price | Line price |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| C2, C3, C7 | .1uF, K104K15X7RF53L2, non-polarised, <= 5 mm dia, 2.5 mm leads, min 16 V | supply; height bound (<= 13.6 mm) waived for the prototype | 3 | 4 | 0.1 uF, 50 V, X7R, 10 %, radial multilayer ceramic, 2.5 mm lead spacing, TDK FG18X7R1H104KNT00 | TDK FG18X7R1H104KNT00 | [Mouser (standard)](https://www.mouser.com/en/ProductDetail/TDK/FG18X7R1H104KNT00?qs=vNwBHymccZ8DAL0xQXLV6w%3D%3D) (checked 2026-12-27) | 0.25 USD | 1.00 USD |
| C1, C4, C6, C8 | 10uF, ECA-1VM100, radial, <= 5 mm dia, 2 mm leads, min 16 V | supply; height bound (<= 13.6 mm) waived for the prototype | 4 | 5 | 10uF, 35V, radial aluminum electrolytic, 5x11mm body, 2mm lead spacing, KEMET ESH106M035AC3AA | KEMET ESH106M035AC3AA | [Mouser (standard)](https://www.mouser.com/en/ProductDetail/KEMET/ESH106M035AC3AA?qs=gt1LBUVyoHlf4SUu6CBx2A%3D%3D) (checked 2026-12-27) | 0.16 USD | 0.80 USD |
| C5 | 100uF, UPJ1V101MPD, radial, <= 8 mm dia, 3.5 mm leads, min 16 V | supply esr>=0.1,<=1; height bound (<= 13.6 mm) waived for the prototype | 1 | 2 | 100uF, 50V, 20%, polarised radial aluminum electrolytic (KEMET ESL, 10000 h, 105 C), 8x11.5mm body, 3.5mm lead spacing, ESR 0.12 ohm at 100 kHz stated | KEMET ESL107M050AGMAA | [Mouser (standard)](https://www.mouser.com/en/ProductDetail/KEMET/ESL107M050AGMAA?qs=HXFqYaX1Q2z4rTWD6PNUtA%3D%3D) (checked 2026-12-27) | 0.39 USD | 0.78 USD |
| TP10, TP11, TP12, TP13 | 5001, test loop | envelope:5001; height bound does not apply to this part | 4 | 5 | Keystone 5001 black miniature through-hole PC test point (test loop), 2.5 mm base, 1.0 mm mounting hole | Keystone Electronics 5001 | [Mouser (standard)](https://www.mouser.com/en/ProductDetail/Keystone-Electronics/5001?qs=q0tsjPZWdm%2FW0vdr%2FwowKg%3D%3D) (checked 2026-12-27) | 0.26 USD | 1.30 USD |
| D1, D2 | 1N5819RLG, DO-41 axial, 10.16 mm leads, min 12.600000000000001 V | envelope:1N5819; height bound not applied (axial, lies flat) | 2 | 3 | 1N5819RLG 1 A 40 V Schottky rectifier, axial DO-41 (case 59), tape and reel packaging | onsemi 1N5819RLG | [Mouser (standard)](https://www.mouser.com/en/ProductDetail/onsemi/1N5819RLG?qs=y2kkmE52mdN7fhfvNgYV6A%3D%3D) (checked 2026-12-27) | 0.56 USD | 1.68 USD |
| U2 | LM2940CT-12/NOPB, TO-220-3 | envelope:LM2940-12+alt; height bound not applied (laid down) | 1 | 2 | LM2940T-12.0/NOPB 12 V 1 A low-dropout linear regulator, TO-220-3, -40 to 125 C (LM2940-N grade) | Texas Instruments LM2940T-12.0/NOPB | [Digi-Key (standard)](https://www.digikey.com/en/products/detail/texas-instruments/LM2940T-12-0-NOPB/212654) (checked 2026-12-27) | 2.77 USD | 5.54 USD |
| U1 | R-78E3.3-0.5, part for footprint Converter_DCDC_RECOM_R-78E-0.5_THT | envelope:R-78E3.3-0.5; height bound does not apply to this part | 1 | 2 | RECOM R-78E3.3-0.5 non-isolated 3.3 V 0.5 A switching regulator module, 3-pin SIP (TO-220 compatible) | RECOM Power R-78E3.3-0.5 | [Mouser (standard)](https://www.mouser.com/en/ProductDetail/RECOM-Power/R-78E3.3-0.5?qs=W2iVYWQZWNCE79Y%252BXUlz8Q%3D%3D) (checked 2026-12-27) | 3.58 USD | 7.16 USD |
| U3 | TLC2272ACP, DIP-8, 7.62 mm rows, 2.54 mm pitch | envelope:TLC2272A; height bound (<= 13.6 mm) waived for the prototype | 1 | 2 | TLC2272ACP dual rail-to-rail CMOS op-amp, 8-pin PDIP (300 mil), TI | Texas Instruments TLC2272ACP | [Mouser (standard)](https://www.mouser.com/en/ProductDetail/Texas-Instruments/TLC2272ACP?qs=bkMXpVdiF43d92dSlkTGOA%3D%3D) (checked 2026-12-27) | 6.00 USD | 12.00 USD |
| R1, R2, R3, R4 | 0R, ZOR-25-R-52-0R, 0207 axial, 10.16 mm leads, min 0.25 W | supply; height bound not applied (axial, lies flat) | 4 | 100 | 0 ohm jumper, 1/4 W axial, 0207 body (Yageo ZOR-25) | Yageo ZOR-25-R-52-0R | [Mouser (standard)](https://www.mouser.com/en/ProductDetail/YAGEO/ZOR-25-R-52-0R?qs=19cKSROHwrBldFCFfigtUg%3D%3D) (checked 2026-12-27) | 0.045 USD | 4.50 USD |
| R5 | 2.2K, MFR-25FBF52-2K2, 0207 axial, 10.16 mm leads, min 0.25 W | supply tol<=1%; height bound not applied (axial, lies flat) | 1 | 100 | 2.2k ohm, 1%, 1/4 W metal-film axial resistor, 0207 body | Yageo MFR-25FBF52-2K2 | [Mouser (standard)](https://www.mouser.com/en/ProductDetail/YAGEO/MFR-25FBF52-2K2?qs=oAGoVhmvjhwVT9mopfAMPA%3D%3D) (checked 2026-12-27) | 0.027 USD | 2.70 USD |
| R8 | 10K, MFR-25FBF52-10K, 0207 axial, 10.16 mm leads, min 0.25 W | supply; height bound not applied (axial, lies flat) | 1 | 100 | 10k ohm, 1%, 1/4 W metal-film axial resistor, 0207 body | Yageo MFR-25FBF52-10K | [Mouser (standard)](https://www.mouser.com/en/ProductDetail/YAGEO/MFR-25FBF52-10K?qs=oAGoVhmvjhxY0mVN9GL5Pg%3D%3D) (checked 2026-12-27) | 0.027 USD | 2.70 USD |
| R6, R7 | 100K, MFR-25FBF52-100K, 0207 axial, 10.16 mm leads, min 0.25 W | precision-reference; height bound not applied (axial, lies flat) | 2 | 100 | 100k ohm, 1%, 1/4 W metal-film axial resistor, 0207 body, Yageo MFR-25FRF52-100K | Yageo MFR-25FRF52-100K | [Mouser (standard)](https://www.mouser.com/en/ProductDetail/YAGEO/MFR-25FRF52-100K?qs=5furm%2FeQHzRFPw%252B0Jam4HA%3D%3D) (checked 2026-12-27) | 0.029 USD | 2.90 USD |

## Extras

| Designators | Needs | Requirement | Qty | Buy | Description | Manufacturer / MPN | Links | Unit price | Line price |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| DIP-8 socket (7.62 mm rows) under U3 (TLC2272ACP, DIP-8_W7.62mm); the owner approved DIP sockets under every DIP part on the h7 Seed stack (plan "Parts lists for every board", stack calls the owner approved) | - | - | 1 | 2 | 8-position DIP IC socket, 2.54 mm pitch, 7.62 mm (0.3 in) row spacing, tin contacts, through hole, for a Package_DIP:DIP-8_W7.62mm part | TE Connectivity 1-2199298-2 | [Mouser (standard)](https://www.mouser.com/en/ProductDetail/TE-Connectivity/1-2199298-2?qs=fK8dlpkaUMtEKa4wabwOXQ%3D%3D) (checked 2026-12-27) | 0.27 USD | 0.54 USD |

## Not bought here

| Designators | Needs | Why |
| --- | --- | --- |
| J38 | ESQ-114-14-G-D, 2x14 (28-pin) 2.54 mm socket strip | I have my own seed modules I will use for this prototype build. I can also order the buss headers, standoffs, and screws myself. |
| J39 | ESQ-132-14-G-D, 2x32 (64-pin) 2.54 mm socket strip | I have my own seed modules I will use for this prototype build. I can also order the buss headers, standoffs, and screws myself. |

## Nothing to buy

| Designators | What | Footprint |
| --- | --- | --- |
| TP1, TP2, TP3, TP4, TP5, TP6, TP7, TP8, TP9 | bare test pad | TestPoint_THTPad_D2.0mm_Drill1.0mm |

## Totals

| Supplier | Currency | Total |
| --- | --- | --- |
| Digi-Key | USD | 5.54 |
| Mouser | USD | 38.06 |

## Bulk buys

Bought in bulk:

- h7-seed-stack-power: R1, R2, R3, R4 (resistor-0r-jumper-zor-25-0207) at Mouser: 100 at 0.045 USD
- h7-seed-stack-power: R6, R7 (resistor-100k-metal-film-frf52-0207) at Mouser: 100 at 0.029 USD
- h7-seed-stack-power: R8 (resistor-10k-metal-film-0207) at Mouser: 100 at 0.027 USD
- h7-seed-stack-power: R5 (resistor-2k2-metal-film-0207) at Mouser: 100 at 0.027 USD

Not bought in bulk:

- h7-seed-stack-power: C2, C3, C7 (ceramic-100nf-50v-x7r-radial-2.5mm-tdk-fg18) at Mouser: not 100 - dropped to keep the Mouser USD order within 50% over its total at covered quantities; buying 4
- h7-seed-stack-power: C1, C4, C6, C8 (electrolytic-10uf-35v-radial-5x11mm-2mm-esh) at Mouser: not 100 - dropped to keep the Mouser USD order within 50% over its total at covered quantities; buying 5
- h7-seed-stack-power: TP10, TP11, TP12, TP13 (test-loop-keystone-5001) at Mouser: not 100 - its unit price 0.179 USD is over the 0.15 USD bulk cap; buying 5

## Order site

Primary site: Mouser, the site most of this order's recorded picks are at.

Lines of this order bought at the other site:

| Line | Part | Site | Why |
| --- | --- | --- | --- |
| U2 | ic-lm2940t-12-0-nopb-to220 | Digi-Key | no qualifying part at Mouser |

This order is priced from the recorded picks. The other column is the offline search run with every line free to go to either site:

| Currency | This order | If every line could go to either site | Saving |
| --- | --- | --- | --- |
| USD | 43.60 USD | 39.39 USD | 4.21 USD |

## Search note

No single line change and no consolidation lowers this order's cost. This is not a claim that it is the cheapest possible order among the catalog's candidates.

## Live check

no live check yet

Mouser states no regularly-stocked flag: a Mouser part counts as regularly stocked when Mouser shows stock of it at the check, so this is inferred from current stock; Digi-Key's is its own normally-stocking flag.

## Flags

| Flag | Line | Part | Site | Why |
| --- | --- | --- | --- | --- |
| prototype only | C5 | electrolytic-100uf-50v-radial-8x11.5mm-3.5mm-esl-esr | Mouser | the ESR minimum (>= 0.1 ohm) is taken on the stated maximum alone: docs/known-gaps.md G401: the owner accepts C5's stated maximum ESR as showing the LM2940's minimum. Resolve before any production PCB or BOM (docs/known-gaps.md G402) |

## Operating conditions

Ambient range: 0 to 40 C.

low-voltage, low-power, indoor

## Upload files

Withheld until make select has run its live stock check: no live check is recorded, so stock and status were never confirmed for these buy quantities. A partial or unchecked order is not written as an upload file; make bom writes the files once nothing is missing and make select has recorded its live check.
