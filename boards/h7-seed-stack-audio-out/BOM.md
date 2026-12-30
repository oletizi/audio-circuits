# h7-seed-stack-audio-out bill of materials

h7 Seed stack audio-out board on the stack's rails at their highest: power_VIN_JACK and VIN_MOD 12.6 V, VA_PROTO 12.6 V, V_COIL/V_LED/V_MIDI/3V3_PU 3.399 V, VREF_A 3.513 V, io_VBUS 5.5 V; no controls. Resistor and trimmer power ratings are bounded by the rail and per-part bounds (circuits/h7-seed-stack/bom/), not simulated.

## On the board

| Designators | Needs | Requirement | Qty | Buy | Description | Manufacturer / MPN | Links | Unit price | Line price |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| C25, C29 | 220pF, K221J15C0GH5TL2, non-polarised, <= 5 mm dia, 2.5 mm leads, min 16 V | audio-precision dielectric=C0G; height bound (<= 13.6 mm) waived for the prototype | 2 | 3 | 220 pF, 50 V, C0G, 5 %, radial multilayer ceramic, 2.5 mm lead spacing, TDK FG18C0G1H221JNT00 | TDK FG18C0G1H221JNT00 | [Mouser (standard)](https://www.mouser.com/en/ProductDetail/TDK/FG18C0G1H221JNT00?qs=vNwBHymccZ%2FUkjJ8%2F9EXjg%3D%3D) (checked 2026-12-27) | 0.23 USD | 0.69 USD |
| C31, C33 | .1uF, K104K15X7RF53L2, non-polarised, <= 5 mm dia, 2.5 mm leads, min 16 V | supply; height bound (<= 13.6 mm) waived for the prototype | 2 | 3 | 0.1 uF, 50 V, X7R, 10 %, radial multilayer ceramic, 2.5 mm lead spacing, TDK FG18X7R1H104KNT00 | TDK FG18X7R1H104KNT00 | [Mouser (standard)](https://www.mouser.com/en/ProductDetail/TDK/FG18X7R1H104KNT00?qs=vNwBHymccZ8DAL0xQXLV6w%3D%3D) (checked 2026-12-27) | 0.25 USD | 0.75 USD |
| C23, C24, C27, C28 | 10uF, UES1H100MPM, non-polarised radial, <= 8 mm dia, 3.5 mm leads, min 16 V | audio-coupling dielectric=C0G\|film\|bipolar-electrolytic; height bound (<= 13.6 mm) waived for the prototype | 4 | 5 | 10uF, 50V, 20%, bi-polarised (non-polarised) radial aluminum electrolytic for audio (Nichicon UES), 8x11.5mm body, 3.5mm lead spacing | Nichicon UES1H100MPM | [Mouser (standard)](https://www.mouser.com/en/ProductDetail/Nichicon/UES1H100MPM?qs=kArNe9LFxXklZCpwKNvlZg%3D%3D) (checked 2026-12-27) | 0.67 USD | 3.35 USD |
| C32, C34, C35 | 10uF, ECA-1VM100, radial, <= 5 mm dia, 2 mm leads, min 16 V | supply; height bound (<= 13.6 mm) waived for the prototype | 3 | 4 | 10uF, 35V, radial aluminum electrolytic, 5x11mm body, 2mm lead spacing, KEMET ESH106M035AC3AA | KEMET ESH106M035AC3AA | [Mouser (standard)](https://www.mouser.com/en/ProductDetail/KEMET/ESH106M035AC3AA?qs=gt1LBUVyoHlf4SUu6CBx2A%3D%3D) (checked 2026-12-27) | 0.16 USD | 0.64 USD |
| C26, C30 | 22uF, UPJ1V220MDD, radial, <= 5 mm dia, 2 mm leads, min 16 V | audio-coupling tol<=20%; height bound (<= 13.6 mm) waived for the prototype | 2 | 3 | 22 uF 25 V +-20% radial aluminium electrolytic, 5 x 11 mm can, 2 mm lead spacing, KEMET ESK226M025AC3AA | KEMET ESK226M025AC3AA | [Mouser (standard)](https://www.mouser.com/en/ProductDetail/KEMET/ESK226M025AC3AA?qs=9RUIYXQlAdCqGqki32EYlg%3D%3D) (checked 2026-12-30) | 0.17 USD | 0.51 USD |
| J10, J11 | TSW-103-07-G-S, 3-pin 2.54 mm header | footprint; height bound (<= 13.6 mm) waived for the prototype | 2 | 3 | 3-position, single-row, 2.54 mm male pin header, through hole, Amphenol ICC (Commercial Products) G800W305018EU | Amphenol ICC (Commercial Products) G800W305018EU | [Mouser (standard)](https://www.mouser.com/en/ProductDetail/Amphenol-Commercial-Products/G800W305018EU?qs=ouNmo%2FJCrDBGiooBHcFpjg%3D%3D) (checked 2026-12-30) | 0.10 USD | 0.30 USD |
| U6, U7 | TLC2272ACP, DIP-8, 7.62 mm rows, 2.54 mm pitch | envelope:TLC2272A; height bound (<= 13.6 mm) waived for the prototype | 2 | 3 | TLC2272ACP dual rail-to-rail CMOS op-amp, 8-pin PDIP (300 mil), TI | Texas Instruments TLC2272ACP | [Mouser (standard)](https://www.mouser.com/en/ProductDetail/Texas-Instruments/TLC2272ACP?qs=bkMXpVdiF43d92dSlkTGOA%3D%3D) (checked 2026-12-27) | 6.00 USD | 18.00 USD |
| RV3, RV4 | 20K, linear, PT6KV-203A2020, RM-065 trimmer | envelope:PT6KV-203A2020; height bound (<= 13.6 mm) waived for the prototype | 2 | 3 | 20K ohm, linear-taper, single-turn trimmer potentiometer, vertical (top) adjust, RM-065-compatible pin layout | Amphenol Piher PT6KV-203A2020 | [Mouser (standard)](https://www.mouser.com/en/ProductDetail/Amphenol-Piher/PT6KV-203A2020?qs=PZ1ub9NEDaVTgHNFhjkctA%3D%3D) (checked 2026-12-27) | 0.54 USD | 1.62 USD |
| R35, R43 | 100R, MFR-25FBF52-100R, 0207 axial, 10.16 mm leads, min 0.501 W | audio-coupling; height bound not applied (axial, lies flat) | 2 | 3 | 100 ohm, 1%, 0.6 W metal-film axial resistor, 0207 body, Yageo MF0207FRE52-100R | Yageo MF0207FRE52-100R | [Mouser (standard)](https://www.mouser.com/en/ProductDetail/YAGEO/MF0207FRE52-100R?qs=We1mx2pNWM%252B858cm5i4YFg%3D%3D) (checked 2026-12-27) | 0.10 USD | 0.30 USD |
| R30, R38 | 20K, MFR-25FBF52-20K, 0207 axial, 10.16 mm leads, min 0.25 W | audio-precision; height bound not applied (axial, lies flat) | 2 | 100 | 20k ohm, 1%, 1/4 W metal-film axial resistor, 0207 body | Yageo MFR-25FBF52-20K | [Mouser (standard)](https://www.mouser.com/en/ProductDetail/YAGEO/MFR-25FBF52-20K?qs=oAGoVhmvjhz7wOoO1lnEYg%3D%3D) (checked 2026-12-27) | 0.027 USD | 2.70 USD |
| R46 | 24K, MFR-25FBF52-24K, 0207 axial, 10.16 mm leads, min 0.25 W | precision-reference; height bound not applied (axial, lies flat) | 1 | 100 | 24k ohm, 1%, 1/4 W metal-film axial resistor, 0207 body | Yageo MFR-25FBF52-24K | [Mouser (standard)](https://www.mouser.com/en/ProductDetail/YAGEO/MFR-25FBF52-24K?qs=oAGoVhmvjhynLX5Q9UakAg%3D%3D) (checked 2026-12-27) | 0.027 USD | 2.70 USD |
| R45 | 33K, MFR-25FBF52-33K, 0207 axial, 10.16 mm leads, min 0.25 W | precision-reference; height bound not applied (axial, lies flat) | 1 | 100 | 33k ohm, 1%, 1/4 W metal-film axial resistor, 0207 body | Yageo MFR-25FBF52-33K | [Mouser (standard)](https://www.mouser.com/en/ProductDetail/YAGEO/MFR-25FBF52-33K?qs=oAGoVhmvjhypx9q3px6Eqw%3D%3D) (checked 2026-12-27) | 0.027 USD | 2.70 USD |
| R31, R39 | 36K, MFR-25FBF52-36K, 0207 axial, 10.16 mm leads, min 0.25 W | audio-precision; height bound not applied (axial, lies flat) | 2 | 100 | 36k ohm, 1%, 1/4 W metal-film axial resistor, 0207 body | Yageo MFR-25FBF52-36K | [Mouser (standard)](https://www.mouser.com/en/ProductDetail/YAGEO/MFR-25FBF52-36K?qs=oAGoVhmvjhzDsFP%252B3YTTxA%3D%3D) (checked 2026-12-27) | 0.027 USD | 2.70 USD |
| R34, R36, R42, R44 | 100K, MFR-25FBF52-100K, 0207 axial, 10.16 mm leads, min 0.25 W | audio-coupling; height bound not applied (axial, lies flat) | 4 | 100 | 100k ohm, 5%, 1/4 W carbon-film axial resistor, Stackpole CF14JT100K (2.3 x 6.0 mm body) | Stackpole Electronics CF14JT100K | [Mouser (standard)](https://www.mouser.com/en/ProductDetail/SEI-Stackpole/CF14JT100K?qs=FESYatJ8odIhs6f%2Fs1%2FpZg%3D%3D) (checked 2026-12-27) | 0.018 USD | 1.80 USD |
| R29, R32, R33, R37, R40, R41 | 1M, MFR-25FBF52-1M, 0207 axial, 10.16 mm leads, min 0.25 W | audio-coupling; height bound not applied (axial, lies flat) | 6 | 100 | 1M ohm, 5%, 1/4 W carbon-film axial resistor, 0207 body, Yageo CFR-25JR-52-1M | Yageo CFR-25JR-52-1M | [Mouser (standard)](https://www.mouser.com/en/ProductDetail/YAGEO/CFR-25JR-52-1M?qs=19cKSROHwrDv1LccBOiIeg%3D%3D) (checked 2026-12-27) | 0.024 USD | 2.40 USD |

## Extras

| Designators | Needs | Requirement | Qty | Buy | Description | Manufacturer / MPN | Links | Unit price | Line price |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| DIP-8 socket (7.62 mm rows) under U6 and U7 (TLC2272ACP, DIP-8_W7.62mm); the owner approved DIP sockets under every DIP part on the h7 Seed stack (plan "Parts lists for every board", stack calls the owner approved) | - | - | 2 | 3 | 8-position DIP IC socket, 2.54 mm pitch, 7.62 mm (0.3 in) row spacing, tin contacts, through hole, for a Package_DIP:DIP-8_W7.62mm part | TE Connectivity 1-2199298-2 | [Mouser (standard)](https://www.mouser.com/en/ProductDetail/TE-Connectivity/1-2199298-2?qs=fK8dlpkaUMtEKa4wabwOXQ%3D%3D) (checked 2026-12-27) | 0.27 USD | 0.81 USD |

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
| Mouser | USD | 41.97 |

## Bulk buys

Bought in bulk:

- h7-seed-stack-audio-out: R34, R36, R42, R44 (resistor-100k-carbon-film-cf14-0207) at Mouser: 100 at 0.018 USD
- h7-seed-stack-audio-out: R29, R32, R33, R37, R40, R41 (resistor-1m-carbon-film-cfr-25jr-0207) at Mouser: 100 at 0.024 USD
- h7-seed-stack-audio-out: R30, R38 (resistor-20k-metal-film-0207) at Mouser: 100 at 0.027 USD
- h7-seed-stack-audio-out: R46 (resistor-24k-metal-film-0207) at Mouser: 100 at 0.027 USD
- h7-seed-stack-audio-out: R45 (resistor-33k-metal-film-0207) at Mouser: 100 at 0.027 USD
- h7-seed-stack-audio-out: R31, R39 (resistor-36k-metal-film-0207) at Mouser: 100 at 0.027 USD

Not bought in bulk:

- h7-seed-stack-audio-out: C31, C33 (ceramic-100nf-50v-x7r-radial-2.5mm-tdk-fg18) at Mouser: not 100 - dropped to keep the Mouser USD order within 50% over its total at covered quantities; buying 3
- h7-seed-stack-audio-out: C25, C29 (ceramic-220pf-50v-c0g-radial-2.5mm-tdk-fg18) at Mouser: not 100 - dropped to keep the Mouser USD order within 50% over its total at covered quantities; buying 3
- h7-seed-stack-audio-out: C32, C34, C35 (electrolytic-10uf-35v-radial-5x11mm-2mm-esh) at Mouser: not 100 - dropped to keep the Mouser USD order within 50% over its total at covered quantities; buying 4
- h7-seed-stack-audio-out: J10, J11 (pin-header-3position-2.54mm-amphenol-g800w) at Mouser: not 100 - dropped to keep the Mouser USD order within 50% over its total at covered quantities; buying 3
- h7-seed-stack-audio-out: R35, R43 (resistor-100r-metal-film-600mw-0207-mf0-fre52) at Mouser: not 100 - dropped to keep the Mouser USD order within 50% over its total at covered quantities; buying 3

## Order site

This board's parts were chosen for the order in boards/h7-seed-stack-set, at that set's quantities, not for this board alone. That set's BOM.md says which site the order goes to, which lines are bought at the other site, and what a split order would save.

## Search note

The search ran on the order in boards/h7-seed-stack-set; that set's BOM.md states what it guarantees.

## Live check

The live check is recorded for the order in boards/h7-seed-stack-set; that set's BOM.md states it.

## Flags

No nrnd pick and no pin.

## Operating conditions

Ambient range: 0 to 40 C.

low-voltage, low-power, indoor

## Upload files

Withheld until the order is placed from boards/h7-seed-stack-set: this board's parts were chosen for the order in boards/h7-seed-stack-set, whose upload files are that order. Order this board's parts from the set's upload files; a file for this board alone would be a second order that no live check covered.
