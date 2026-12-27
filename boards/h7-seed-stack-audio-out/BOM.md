# h7-seed-stack-audio-out bill of materials

h7 Seed stack audio-out board on the stack's rails at their highest: power_VIN_JACK and VIN_MOD 12.6 V, VA_PROTO 12.6 V, V_COIL/V_LED/V_MIDI/3V3_PU 3.399 V, VREF_A 3.513 V, io_VBUS 5.5 V; no controls. Resistor and trimmer power ratings are bounded by the rail and per-part bounds (circuits/h7-seed-stack/bom/), not simulated.

## On the board

| Designators | Needs | Qty | Buy | Description | Manufacturer / MPN | Links | Unit price | Line price |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| C25, C29 | 220pF, K221J15C0GH5TL2, non-polarised, <= 5 mm dia, 2.5 mm leads, min 16 V | 2 | 3<br>3 | 220pF, 100V, C0G, 5%, radial-leaded multilayer ceramic, 2.5mm lead spacing, size-15 body (Wb 4.0mm), straight leads, tape and reel packaging (cut tape) | Vishay BCcomponents K221J15C0GH5TL2 | [Mouser (standard)](https://www.mouser.com/en/ProductDetail/Vishay-BC-Components/K221J15C0GH5TL2?qs=B4Lc6Tv24tb2V1I0Cmi5rA%3D%3D) (checked 2026-12-25)<br>[Digi-Key (standard)](https://www.digikey.com/en/products/detail/vishay-beyschlag-draloric-bc-components/K221J15C0GH5TL2/286512) (checked 2026-12-25) | 0.40 USD<br>0.42 USD | 1.20 USD<br>1.26 USD |
| C31, C33 | .1uF, K104K15X7RF53L2, non-polarised, <= 5 mm dia, 2.5 mm leads, min 16 V | 2 | 3<br>3 | 0.1uF (100nF), 50V, X7R, 10%, radial-leaded multilayer ceramic, 2.5mm lead spacing, size-15 body (Wb 4.0mm x T 2.6mm max), straight 0.5mm leads 30mm long | Vishay BCcomponents K104K15X7RF53L2 | [Mouser (standard)](https://www.mouser.com/en/ProductDetail/Vishay-BC-Components/K104K15X7RF53L2?qs=mWFvmKOfYW8KbAXlf9eSQA%3D%3D) (checked 2026-12-26)<br>[Digi-Key (standard)](https://www.digikey.com/en/products/detail/vishay-beyschlag-draloric-bc-components/K104K15X7RF53L2/2820506) (checked 2026-12-26) | 0.24 USD<br>0.27 USD | 0.72 USD<br>0.81 USD |
| C32, C34, C35 | 10uF, ECA-1VM100, radial, <= 5 mm dia, 2 mm leads, min 16 V | 3 | 4<br>4 | 10uF, 35V, radial aluminum electrolytic, 5x11mm body, 2mm lead spacing | Panasonic Industry ECA-1VM100 | [Mouser (standard)](https://www.mouser.com/en/ProductDetail/Panasonic-Industry/ECA-1VM100?qs=F80sRR%252BEZdBj42PTfvMN%2FQ%3D%3D) (checked 2026-12-26)<br>[Digi-Key (standard)](https://www.digikey.com/en/products/detail/panasonic-industry/ECA-1VM100/245020) (checked 2026-12-26) | 0.30 USD<br>0.24 USD | 1.20 USD<br>0.96 USD |
| C23, C24, C27, C28 | 10uF, UES1H100MPM, non-polarised radial, <= 8 mm dia, 3.5 mm leads, min 16 V | 4 | 5<br>5 | 10uF, 50V, 20%, bi-polarised (non-polarised) radial aluminum electrolytic for audio (Nichicon UES), 8x11.5mm body, 3.5mm lead spacing | Nichicon UES1H100MPM | [Mouser (standard)](https://www.mouser.com/en/ProductDetail/Nichicon/UES1H100MPM?qs=kArNe9LFxXklZCpwKNvlZg%3D%3D) (checked 2026-12-25)<br>[Digi-Key (standard)](https://www.digikey.com/en/products/detail/nichicon/UES1H100MPM/2597899) (checked 2026-12-25) | 0.67 USD<br>0.71 USD | 3.35 USD<br>3.55 USD |
| C26, C30 | 22uF, UPJ1V220MDD, radial, <= 5 mm dia, 2 mm leads, min 16 V | 2 | 3 | 22uF, 35V, radial aluminum electrolytic, 5x11mm body, 2mm lead spacing | Nichicon UPJ1V220MDD | [Mouser (standard)](https://www.mouser.com/en/ProductDetail/Nichicon/UPJ1V220MDD?qs=6FLRVw7s7MWVrVBkLknSZg%3D%3D) (checked 2026-12-26) | 0.31 USD | 0.93 USD |
| J10, J11 | TSW-103-07-G-S, 3-pin 2.54 mm header | 2 | 3<br>3 | 3-position single-row male pin header, straight (vertical), 2.54mm (0.1in) pitch, through-hole | Samtec TSW-103-07-G-S | [Mouser (standard)](https://www.mouser.com/en/ProductDetail/Samtec/TSW-103-07-G-S?qs=iT52DjcXudtntd1jApTIAw%3D%3D) (checked 2026-12-25)<br>[Digi-Key (standard)](https://www.digikey.com/en/products/detail/samtec-inc/TSW-103-07-G-S/1101324) (checked 2026-12-25) | 0.17 USD<br>0.27 USD | 0.51 USD<br>0.81 USD |
| U6, U7 | TLC2272ACP, DIP-8, 7.62 mm rows, 2.54 mm pitch | 2 | 3<br>3 | TLC2272ACP dual rail-to-rail CMOS op-amp, 8-pin PDIP (300 mil), TI | Texas Instruments TLC2272ACP | [Mouser (standard)](https://www.mouser.com/en/ProductDetail/Texas-Instruments/TLC2272ACP?qs=bkMXpVdiF43d92dSlkTGOA%3D%3D) (checked 2026-12-25)<br>[Digi-Key (standard)](https://www.digikey.com/en/products/detail/texas-instruments/TLC2272ACP/378507) (checked 2026-12-25) | 6.00 USD<br>6.07 USD | 18.00 USD<br>18.21 USD |
| RV3, RV4 | 20K, linear, PT6KV-203A2020, RM-065 trimmer | 2 | 3<br>3 | 20K ohm, linear-taper, single-turn trimmer potentiometer, vertical (top) adjust, RM-065-compatible pin layout | Amphenol Piher PT6KV-203A2020 | [Mouser (standard)](https://www.mouser.com/en/ProductDetail/Amphenol-Piher/PT6KV-203A2020?qs=PZ1ub9NEDaVTgHNFhjkctA%3D%3D) (checked 2026-12-25)<br>[Digi-Key (standard)](https://www.digikey.com/en/products/detail/amphenol-piher-sensing-systems/PT6KV-203A2020/13244283) (checked 2026-12-25) | 0.54 USD<br>0.54 USD | 1.62 USD<br>1.62 USD |
| R35, R43 | 100R, MFR-25FBF52-100R, 0207 axial, 10.16 mm leads, min 0.501 W | 2 | 3<br>3 | 100 ohm, 1%, 0.6 W metal-film axial resistor, 0207 body (Vishay MBB0207) | Vishay Beyschlag MBB02070C1000FRP00 | [Mouser (standard)](https://www.mouser.com/en/ProductDetail/Vishay-Beyschlag/MBB02070C1000FRP00?qs=II00gdp7%2FgAlQQlzRCNI7g%3D%3D) (checked 2026-12-26)<br>[Digi-Key (standard)](https://www.digikey.com/en/products/detail/vishay-beyschlag-draloric-bc-components/MBB02070C1000FRP00/337980) (checked 2026-12-26) | 0.26 USD<br>0.26 USD | 0.78 USD<br>0.78 USD |
| R30, R38 | 20K, MFR-25FBF52-20K, 0207 axial, 10.16 mm leads, min 0.25 W | 2 | 100<br>100 | 20k ohm, 1%, 1/4 W metal-film axial resistor, 0207 body | Yageo MFR-25FBF52-20K | [Mouser (standard)](https://www.mouser.com/en/ProductDetail/YAGEO/MFR-25FBF52-20K?qs=oAGoVhmvjhz7wOoO1lnEYg%3D%3D) (checked 2026-12-25)<br>[Digi-Key (standard)](https://www.digikey.com/en/products/detail/yageo/MFR-25FBF52-20K/13276) (checked 2026-12-25) | 0.027 USD<br>0.0268 USD | 2.70 USD<br>2.68 USD |
| R46 | 24K, MFR-25FBF52-24K, 0207 axial, 10.16 mm leads, min 0.25 W | 1 | 100<br>100 | 24k ohm, 1%, 1/4 W metal-film axial resistor, 0207 body | Yageo MFR-25FBF52-24K | [Mouser (standard)](https://www.mouser.com/en/ProductDetail/YAGEO/MFR-25FBF52-24K?qs=oAGoVhmvjhynLX5Q9UakAg%3D%3D) (checked 2026-12-25)<br>[Digi-Key (standard)](https://www.digikey.com/en/products/detail/yageo/MFR-25FBF52-24K/9138102) (checked 2026-12-25) | 0.027 USD<br>0.0268 USD | 2.70 USD<br>2.68 USD |
| R45 | 33K, MFR-25FBF52-33K, 0207 axial, 10.16 mm leads, min 0.25 W | 1 | 100<br>100 | 33k ohm, 1%, 1/4 W metal-film axial resistor, 0207 body | Yageo MFR-25FBF52-33K | [Mouser (standard)](https://www.mouser.com/en/ProductDetail/YAGEO/MFR-25FBF52-33K?qs=oAGoVhmvjhypx9q3px6Eqw%3D%3D) (checked 2026-12-25)<br>[Digi-Key (standard)](https://www.digikey.com/en/products/detail/yageo/MFR-25FBF52-33K/9138137) (checked 2026-12-25) | 0.027 USD<br>0.0268 USD | 2.70 USD<br>2.68 USD |
| R31, R39 | 36K, MFR-25FBF52-36K, 0207 axial, 10.16 mm leads, min 0.25 W | 2 | 100<br>100 | 36k ohm, 1%, 1/4 W metal-film axial resistor, 0207 body | Yageo MFR-25FBF52-36K | [Mouser (standard)](https://www.mouser.com/en/ProductDetail/YAGEO/MFR-25FBF52-36K?qs=oAGoVhmvjhzDsFP%252B3YTTxA%3D%3D) (checked 2026-12-25)<br>[Digi-Key (standard)](https://www.digikey.com/en/products/detail/yageo/MFR-25FBF52-36K/9138141) (checked 2026-12-25) | 0.027 USD<br>0.0268 USD | 2.70 USD<br>2.68 USD |
| R34, R36, R42, R44 | 100K, MFR-25FBF52-100K, 0207 axial, 10.16 mm leads, min 0.25 W | 4 | 100<br>100 | 100k ohm, 1%, 1/4 W metal-film axial resistor, 0207 body | Yageo MFR-25FBF52-100K | [Mouser (standard)](https://www.mouser.com/en/ProductDetail/YAGEO/MFR-25FBF52-100K?qs=oAGoVhmvjhxAqZbyE%2Fs9bg%3D%3D) (checked 2026-12-25)<br>[Digi-Key (standard)](https://www.digikey.com/en/products/detail/yageo/MFR-25FBF52-100K/13473) (checked 2026-12-25) | 0.033 USD<br>0.0268 USD | 3.30 USD<br>2.68 USD |
| R29, R32, R33, R37, R40, R41 | 1M, MFR-25FBF52-1M, 0207 axial, 10.16 mm leads, min 0.25 W | 6 | 100<br>100 | 1M ohm, 1%, 1/4 W metal-film axial resistor, 0207 body | Yageo MFR-25FBF52-1M | [Mouser (standard)](https://www.mouser.com/en/ProductDetail/YAGEO/MFR-25FBF52-1M?qs=oAGoVhmvjhzi4WCBZ0nmmA%3D%3D) (checked 2026-12-25)<br>[Digi-Key (standard)](https://www.digikey.com/en/products/detail/yageo/MFR-25FBF52-1M/13714) (checked 2026-12-25) | 0.027 USD<br>0.0268 USD | 2.70 USD<br>2.68 USD |

## Extras

| Designators | Needs | Qty | Buy | Description | Manufacturer / MPN | Links | Unit price | Line price |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| DIP-8 socket (7.62 mm rows) under U6 and U7 (TLC2272ACP, DIP-8_W7.62mm); the owner approved DIP sockets under every DIP part on the h7 Seed stack (plan "Parts lists for every board", stack calls the owner approved) | - | 2 | 3<br>3 | 8-position DIP IC socket, 2.54 mm pitch, 7.62 mm (0.3 in) row spacing, tin contacts, through hole, for a Package_DIP:DIP-8_W7.62mm part | TE Connectivity 1-2199298-2 | [Mouser (standard)](https://www.mouser.com/en/ProductDetail/TE-Connectivity/1-2199298-2?qs=fK8dlpkaUMtEKa4wabwOXQ%3D%3D) (checked 2026-12-25)<br>[Digi-Key (standard)](https://www.digikey.com/en/products/detail/te-connectivity-amp-connectors/1-2199298-2/5022039) (checked 2026-12-25) | 0.27 USD<br>0.27 USD | 0.81 USD<br>0.81 USD |

## Not bought here

| Designators | Needs | Why |
| --- | --- | --- |
| J38 | ESQ-114-14-G-D, 2x14 (28-pin) 2.54 mm socket strip | I have my own seed modules I will use for this prototype build. I can also order the buss headers, standoffs, and screws myself. |
| J39 | ESQ-132-14-G-D, 2x32 (64-pin) 2.54 mm socket strip | I have my own seed modules I will use for this prototype build. I can also order the buss headers, standoffs, and screws myself. |

## Nothing to buy

| Designators | What | Footprint |
| --- | --- | --- |
| TP20, TP21, TP22, TP23 | bare test pad | TestPoint_THTPad_D2.0mm_Drill1.0mm |

## Totals

| Supplier | Currency | Total |
| --- | --- | --- |
| Digi-Key | USD | 44.89 |
| Mouser | USD | 45.92 |

## Bulk buys

Bought in bulk:

- R30, R38 (resistor-20k-metal-film-0207) at Digi-Key: 100 at 0.0268 USD
- R46 (resistor-24k-metal-film-0207) at Digi-Key: 100 at 0.0268 USD
- R45 (resistor-33k-metal-film-0207) at Digi-Key: 100 at 0.0268 USD
- R31, R39 (resistor-36k-metal-film-0207) at Digi-Key: 100 at 0.0268 USD
- R34, R36, R42, R44 (resistor-100k-metal-film-0207) at Digi-Key: 100 at 0.0268 USD
- R29, R32, R33, R37, R40, R41 (resistor-1m-metal-film-0207) at Digi-Key: 100 at 0.0268 USD
- R30, R38 (resistor-20k-metal-film-0207) at Mouser: 100 at 0.027 USD
- R46 (resistor-24k-metal-film-0207) at Mouser: 100 at 0.027 USD
- R45 (resistor-33k-metal-film-0207) at Mouser: 100 at 0.027 USD
- R31, R39 (resistor-36k-metal-film-0207) at Mouser: 100 at 0.027 USD
- R34, R36, R42, R44 (resistor-100k-metal-film-0207) at Mouser: 100 at 0.033 USD
- R29, R32, R33, R37, R40, R41 (resistor-1m-metal-film-0207) at Mouser: 100 at 0.027 USD

Not bought in bulk:

- C25, C29 (ceramic-220pf-100v-c0g-radial-2.5mm-k221) at Digi-Key: not 100 - its unit price 0.1662 USD is over the 0.15 USD bulk cap; buying 3
- C31, C33 (ceramic-100nf-50v-x7r-radial-2.5mm) at Digi-Key: not 100 - dropped to keep the Digi-Key USD order within 50% over its total at covered quantities; buying 3
- J10, J11 (pin-header-3position-2.54mm) at Digi-Key: not 100 - its unit price 0.1949 USD is over the 0.15 USD bulk cap; buying 3
- R35, R43 (resistor-100r-metal-film-600mw-0207-mbb) at Digi-Key: not 100 - dropped to keep the Digi-Key USD order within 50% over its total at covered quantities; buying 3
- C25, C29 (ceramic-220pf-100v-c0g-radial-2.5mm-k221) at Mouser: not 100 - its unit price 0.163 USD is over the 0.15 USD bulk cap; buying 3
- C31, C33 (ceramic-100nf-50v-x7r-radial-2.5mm) at Mouser: not 100 - dropped to keep the Mouser USD order within 50% over its total at covered quantities; buying 3
- J10, J11 (pin-header-3position-2.54mm) at Mouser: not 1000 - its unit price 0.165 USD is over the 0.15 USD bulk cap; buying 3
- R35, R43 (resistor-100r-metal-film-600mw-0207-mbb) at Mouser: not 100 - dropped to keep the Mouser USD order within 50% over its total at covered quantities; buying 3

## Upload files

Each file is the whole order at that supplier, at the buy quantities above. Neither site reads a fixed header: check the column mapping on the upload screen before you submit. A customer reference longer than 48 characters is cut and ends "... see BOM.md": the full designator list for every line is in this file.

| Supplier | File | Items | Order total | Not carried there |
| --- | --- | --- | --- | --- |
| Digi-Key | digikey-upload.csv | 15 | 44.89 USD | h7-seed-stack-audio-out: C26, C30 (electrolytic-22uf-35v-radial-5x11mm) |
| Mouser | mouser-upload.csv | 16 | 45.92 USD | - |
