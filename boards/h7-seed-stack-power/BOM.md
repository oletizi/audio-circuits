# h7-seed-stack-power bill of materials

h7 Seed stack power board on the stack's rails at their highest: power_VIN_JACK and VIN_MOD 12.6 V, VA_PROTO 12.6 V, V_COIL/V_LED/V_MIDI/3V3_PU 3.399 V, VREF_A 3.513 V, io_VBUS 5.5 V; no controls. Resistor and trimmer power ratings are bounded by the rail and per-part bounds (circuits/h7-seed-stack/bom/), not simulated.

## On the board

| Designators | Needs | Qty | Buy | Description | Manufacturer / MPN | Links | Unit price | Line price |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| C2, C3, C7 | .1uF, K104K15X7RF53L2, non-polarised, <= 5 mm dia, 2.5 mm leads, min 16 V | 3 | 4<br>4 | 0.1uF (100nF), 50V, X7R, 10%, radial-leaded multilayer ceramic, 2.5mm lead spacing, size-15 body (Wb 4.0mm x T 2.6mm max), straight 0.5mm leads 30mm long | Vishay BCcomponents K104K15X7RF53L2 | [Mouser (standard)](https://www.mouser.com/en/ProductDetail/Vishay-BC-Components/K104K15X7RF53L2?qs=mWFvmKOfYW8KbAXlf9eSQA%3D%3D) (checked 2026-12-26)<br>[Digi-Key (standard)](https://www.digikey.com/en/products/detail/vishay-beyschlag-draloric-bc-components/K104K15X7RF53L2/2820506) (checked 2026-12-26) | 0.24 USD<br>0.27 USD | 0.96 USD<br>1.08 USD |
| C1, C4, C6, C8 | 10uF, ECA-1VM100, radial, <= 5 mm dia, 2 mm leads, min 16 V | 4 | 5<br>5 | 10uF, 35V, radial aluminum electrolytic, 5x11mm body, 2mm lead spacing | Panasonic Industry ECA-1VM100 | [Mouser (standard)](https://www.mouser.com/en/ProductDetail/Panasonic-Industry/ECA-1VM100?qs=F80sRR%252BEZdBj42PTfvMN%2FQ%3D%3D) (checked 2026-12-26)<br>[Digi-Key (standard)](https://www.digikey.com/en/products/detail/panasonic-industry/ECA-1VM100/245020) (checked 2026-12-26) | 0.30 USD<br>0.24 USD | 1.50 USD<br>1.20 USD |
| C5 | 100uF, UPJ1V101MPD, radial, <= 8 mm dia, 3.5 mm leads, min 16 V | 1 | 2<br>2 | 100uF, 35V, 20%, polarised radial aluminum electrolytic (Nichicon UPJ), 8x11.5mm body, 3.5mm lead spacing | Nichicon UPJ1V101MPD | [Mouser (standard)](https://www.mouser.com/en/ProductDetail/Nichicon/UPJ1V101MPD?qs=OAzHGkhREL3IvLSgI5j%2FrA%3D%3D) (checked 2026-12-25)<br>[Digi-Key (standard)](https://www.digikey.com/en/products/detail/nichicon/UPJ1V101MPD/2428096) (checked 2026-12-25) | 0.43 USD<br>0.50 USD | 0.86 USD<br>1.00 USD |
| TP10, TP11, TP12, TP13 | 5001, test loop | 4 | 5<br>5 | Keystone 5001 black miniature through-hole PC test point (test loop), 2.5 mm base, 1.0 mm mounting hole | Keystone Electronics 5001 | [Mouser (standard)](https://www.mouser.com/en/ProductDetail/Keystone-Electronics/5001?qs=q0tsjPZWdm%2FW0vdr%2FwowKg%3D%3D) (checked 2026-12-25)<br>[Digi-Key (standard)](https://www.digikey.com/en/products/detail/keystone-electronics/5001/255327) (checked 2026-12-25) | 0.26 USD<br>0.27 USD | 1.30 USD<br>1.35 USD |
| D1, D2 | 1N5819RLG, DO-41 axial, 10.16 mm leads, min 12.600000000000001 V | 2 | 3<br>3 | 1N5819RLG 1 A 40 V Schottky rectifier, axial DO-41 (case 59), tape and reel packaging | onsemi 1N5819RLG | [Mouser (standard)](https://www.mouser.com/en/ProductDetail/onsemi/1N5819RLG?qs=y2kkmE52mdN7fhfvNgYV6A%3D%3D) (checked 2026-12-25)<br>[Digi-Key (standard)](https://www.digikey.com/en/products/detail/onsemi/1N5819RLG/918061) (checked 2026-12-25) | 0.56 USD<br>0.56 USD | 1.68 USD<br>1.68 USD |
| U2 | LM2940CT-12/NOPB, TO-220-3 | 1 | 2 | LM2940CT-12 12 V 1 A low-dropout linear regulator, TO-220-3 (the older order code without /NOPB) | Texas Instruments LM2940CT-12 | [Digi-Key (standard)](https://www.digikey.com/en/products/detail/texas-instruments/LM2940CT-12/3695162) (checked 2026-12-26) | 2.42 USD | 4.84 USD |
| U1 | R-78E3.3-0.5, part for footprint Converter_DCDC_RECOM_R-78E-0.5_THT | 1 | 2<br>2 | RECOM R-78E3.3-0.5 non-isolated 3.3 V 0.5 A switching regulator module, 3-pin SIP (TO-220 compatible) | RECOM Power R-78E3.3-0.5 | [Mouser (standard)](https://www.mouser.com/en/ProductDetail/RECOM-Power/R-78E3.3-0.5?qs=W2iVYWQZWNCE79Y%252BXUlz8Q%3D%3D) (checked 2026-12-25)<br>[Digi-Key (standard)](https://www.digikey.com/en/products/detail/recom-power/R-78E3-3-0-5/3593412) (checked 2026-12-25) | 3.58 USD<br>3.76 USD | 7.16 USD<br>7.52 USD |
| U3 | TLC2272ACP, DIP-8, 7.62 mm rows, 2.54 mm pitch | 1 | 2<br>2 | TLC2272ACP dual rail-to-rail CMOS op-amp, 8-pin PDIP (300 mil), TI | Texas Instruments TLC2272ACP | [Mouser (standard)](https://www.mouser.com/en/ProductDetail/Texas-Instruments/TLC2272ACP?qs=bkMXpVdiF43d92dSlkTGOA%3D%3D) (checked 2026-12-25)<br>[Digi-Key (standard)](https://www.digikey.com/en/products/detail/texas-instruments/TLC2272ACP/378507) (checked 2026-12-25) | 6.00 USD<br>6.07 USD | 12.00 USD<br>12.14 USD |
| R1, R2, R3, R4 | 0R, ZOR-25-R-52-0R, 0207 axial, 10.16 mm leads, min 0.25 W | 4 | 100<br>100 | 0 ohm jumper, 1/4 W axial, 0207 body (Yageo ZOR-25) | Yageo ZOR-25-R-52-0R | [Mouser (standard)](https://www.mouser.com/en/ProductDetail/YAGEO/ZOR-25-R-52-0R?qs=19cKSROHwrBldFCFfigtUg%3D%3D) (checked 2026-12-25)<br>[Digi-Key (standard)](https://www.digikey.com/en/products/detail/yageo/ZOR-25-R-52-0R/18795) (checked 2026-12-25) | 0.045 USD<br>0.045 USD | 4.50 USD<br>4.50 USD |
| R5 | 2.2K, MFR-25FBF52-2K2, 0207 axial, 10.16 mm leads, min 0.25 W | 1 | 100<br>100 | 2.2k ohm, 1%, 1/4 W metal-film axial resistor, 0207 body | Yageo MFR-25FBF52-2K2 | [Mouser (standard)](https://www.mouser.com/en/ProductDetail/YAGEO/MFR-25FBF52-2K2?qs=oAGoVhmvjhwVT9mopfAMPA%3D%3D) (checked 2026-12-25)<br>[Digi-Key (standard)](https://www.digikey.com/en/products/detail/yageo/MFR-25FBF52-2K2/9138108) (checked 2026-12-25) | 0.027 USD<br>0.0268 USD | 2.70 USD<br>2.68 USD |
| R8 | 10K, MFR-25FBF52-10K, 0207 axial, 10.16 mm leads, min 0.25 W | 1 | 100<br>100 | 10k ohm, 1%, 1/4 W metal-film axial resistor, 0207 body | Yageo MFR-25FBF52-10K | [Mouser (standard)](https://www.mouser.com/en/ProductDetail/YAGEO/MFR-25FBF52-10K?qs=oAGoVhmvjhxY0mVN9GL5Pg%3D%3D) (checked 2026-12-25)<br>[Digi-Key (standard)](https://www.digikey.com/en/products/detail/yageo/MFR-25FBF52-10K/13219) (checked 2026-12-25) | 0.027 USD<br>0.0268 USD | 2.70 USD<br>2.68 USD |
| R6, R7 | 100K, MFR-25FBF52-100K, 0207 axial, 10.16 mm leads, min 0.25 W | 2 | 100<br>100 | 100k ohm, 1%, 1/4 W metal-film axial resistor, 0207 body | Yageo MFR-25FBF52-100K | [Mouser (standard)](https://www.mouser.com/en/ProductDetail/YAGEO/MFR-25FBF52-100K?qs=oAGoVhmvjhxAqZbyE%2Fs9bg%3D%3D) (checked 2026-12-25)<br>[Digi-Key (standard)](https://www.digikey.com/en/products/detail/yageo/MFR-25FBF52-100K/13473) (checked 2026-12-25) | 0.033 USD<br>0.0268 USD | 3.30 USD<br>2.68 USD |

## Extras

| Designators | Needs | Qty | Buy | Description | Manufacturer / MPN | Links | Unit price | Line price |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| DIP-8 socket (7.62 mm rows) under U3 (TLC2272ACP, DIP-8_W7.62mm); the owner approved DIP sockets under every DIP part on the h7 Seed stack (plan "Parts lists for every board", stack calls the owner approved) | - | 1 | 2<br>2 | 8-position DIP IC socket, 2.54 mm pitch, 7.62 mm (0.3 in) row spacing, tin contacts, through hole, for a Package_DIP:DIP-8_W7.62mm part | TE Connectivity 1-2199298-2 | [Mouser (standard)](https://www.mouser.com/en/ProductDetail/TE-Connectivity/1-2199298-2?qs=fK8dlpkaUMtEKa4wabwOXQ%3D%3D) (checked 2026-12-25)<br>[Digi-Key (standard)](https://www.digikey.com/en/products/detail/te-connectivity-amp-connectors/1-2199298-2/5022039) (checked 2026-12-25) | 0.27 USD<br>0.27 USD | 0.54 USD<br>0.54 USD |

## Not bought here

| Designators | Needs | Why |
| --- | --- | --- |
| J38 | ESQ-114-14-G-D, 2x14 (28-pin) 2.54 mm socket strip | I have my own seed modules I will use for this prototype build. I can also order the buss headers, standoffs, and screws myself. |
| J39 | ESQ-132-14-G-D, 2x32 (64-pin) 2.54 mm socket strip | I have my own seed modules I will use for this prototype build. I can also order the buss headers, standoffs, and screws myself. |

## Substitutions

Each part below is bought under a different part number from the one the circuit model names, standing in for it; every other requirement of its line is checked as usual.

| Designators | Model part | Bought as | Why |
| --- | --- | --- | --- |
| U2 | LM2940CT-12/NOPB | LM2940CT-12 | G382 (docs/known-gaps.md), the owner, 2026-12-26: "switch to the 5% resistor. Your recommendations for the other two" - accepting the recommendation to buy LM2940CT-12 for U2. The model's LM2940CT-12/NOPB had no stock at Mouser or Digi-Key; LM2940CT-12 is the same TI device (LM2940C, SNVS769J), package and pins, in an older order code that may have a tin-lead finish and that one third party calls not recommended for new designs (unconfirmed with TI). Digi-Key only. The frozen model keeps naming LM2940CT-12/NOPB. |

## Nothing to buy

| Designators | What | Footprint |
| --- | --- | --- |
| TP1, TP2, TP3, TP4, TP5, TP6, TP7, TP8, TP9 | bare test pad | TestPoint_THTPad_D2.0mm_Drill1.0mm |

## Totals

| Supplier | Currency | Total |
| --- | --- | --- |
| Digi-Key | USD | 43.89 |
| Mouser | USD | 39.20 |

## Bulk buys

Bought in bulk:

- R1, R2, R3, R4 (resistor-0r-jumper-zor-25-0207) at Digi-Key: 100 at 0.045 USD
- R5 (resistor-2k2-metal-film-0207) at Digi-Key: 100 at 0.0268 USD
- R8 (resistor-10k-metal-film-0207) at Digi-Key: 100 at 0.0268 USD
- R6, R7 (resistor-100k-metal-film-0207) at Digi-Key: 100 at 0.0268 USD
- R1, R2, R3, R4 (resistor-0r-jumper-zor-25-0207) at Mouser: 100 at 0.045 USD
- R5 (resistor-2k2-metal-film-0207) at Mouser: 100 at 0.027 USD
- R8 (resistor-10k-metal-film-0207) at Mouser: 100 at 0.027 USD
- R6, R7 (resistor-100k-metal-film-0207) at Mouser: 100 at 0.033 USD

Not bought in bulk:

- C2, C3, C7 (ceramic-100nf-50v-x7r-radial-2.5mm) at Digi-Key: not 100 - dropped to keep the Digi-Key USD order within 50% over its total at covered quantities; buying 4
- TP10, TP11, TP12, TP13 (test-loop-keystone-5001) at Digi-Key: not 2500 - its unit price 0.16 USD is over the 0.15 USD bulk cap; buying 5
- C2, C3, C7 (ceramic-100nf-50v-x7r-radial-2.5mm) at Mouser: not 100 - dropped to keep the Mouser USD order within 50% over its total at covered quantities; buying 4
- TP10, TP11, TP12, TP13 (test-loop-keystone-5001) at Mouser: not 100 - its unit price 0.179 USD is over the 0.15 USD bulk cap; buying 5

## Upload files

Each file is the whole order at that supplier, at the buy quantities above. Neither site reads a fixed header: check the column mapping on the upload screen before you submit. A customer reference longer than 48 characters is cut and ends "... see BOM.md": the full designator list for every line is in this file.

| Supplier | File | Items | Order total | Not carried there |
| --- | --- | --- | --- | --- |
| Digi-Key | digikey-upload.csv | 13 | 43.89 USD | - |
| Mouser | mouser-upload.csv | 12 | 39.20 USD | h7-seed-stack-power: U2 (ic-lm2940ct-12-to220) |
