# h7-seed-stack-io bill of materials

h7 Seed stack io board on the stack's rails at their highest: power_VIN_JACK and VIN_MOD 12.6 V, VA_PROTO 12.6 V, V_COIL/V_LED/V_MIDI/3V3_PU 3.399 V, VREF_A 3.513 V, io_VBUS 5.5 V; no controls. Resistor and trimmer power ratings are bounded by the rail and per-part bounds (circuits/h7-seed-stack/bom/), not simulated.

## On the board

| Designators | Needs | Requirement | Qty | Buy | Description | Manufacturer / MPN | Links | Unit price | Line price |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| C81 | 1000pF, K102J15C0GF53L2, non-polarised, <= 5 mm dia, 2.5 mm leads, min 16 V | control; height bound (<= 13.6 mm) waived for the prototype | 1 | 2 | 1000 pF (1 nF), 50 V, X7R, 10 %, radial multilayer ceramic, 2.5 mm lead spacing, Vishay BCcomponents K102K10X7RF53L2 | Vishay BCcomponents K102K10X7RF53L2 | [Mouser (standard)](https://www.mouser.com/en/ProductDetail/Vishay-BC-Components/K102K10X7RF53L2?qs=8fb2TFeI5qEA0xjhWoG2gw%3D%3D) (checked 2026-12-27) | 0.22 USD | 0.44 USD |
| C87 | 4700pF, S472M47Z5UP63K7R, non-polarised, <= 12 mm dia, 7.5 mm leads, min 16 V | supply volts>=2000; height bound not applied (laid down) | 1 | 2 | 4700pF (4.7nF), 2kV DC, Z5U, 20%, ceramic single-layer disc capacitor, 12.0mm max diameter, 7.5mm lead spacing, kinked leads, bulk | Vishay BCcomponents S472M47Z5UP63K7R | [Digi-Key (standard)](https://www.digikey.com/en/products/detail/vishay-beyschlag-draloric-bc-components/S472M47Z5UP63K7R/2831420) (checked 2026-12-27) | 0.54 USD | 1.08 USD |
| C80, C83, C84, C88 | .1uF, K104K15X7RF53L2, non-polarised, <= 5 mm dia, 2.5 mm leads, min 16 V | control; height bound (<= 13.6 mm) waived for the prototype | 4 | 8 | 0.1 uF, 50 V, X7R, 10 %, radial multilayer ceramic, 2.5 mm lead spacing, TDK FG18X7R1H104KNT00 | TDK FG18X7R1H104KNT00 | [Mouser (standard)](https://www.mouser.com/en/ProductDetail/TDK/FG18X7R1H104KNT00?qs=vNwBHymccZ8DAL0xQXLV6w%3D%3D) (checked 2026-12-27) | 0.25 USD | 2.00 USD |
| C82, C85, C86 | .1uF, K104K15X7RF53L2, non-polarised, <= 5 mm dia, 2.5 mm leads, min 16 V | supply; height bound (<= 13.6 mm) waived for the prototype | 3 | bought with C80, C83, C84, C88 (this line needs 3 of 7) | 0.1 uF, 50 V, X7R, 10 %, radial multilayer ceramic, 2.5 mm lead spacing, TDK FG18X7R1H104KNT00 | TDK FG18X7R1H104KNT00 | bought with C80, C83, C84, C88 (this line needs 3 of 7) | bought with C80, C83, C84, C88 (this line needs 3 of 7) | bought with C80, C83, C84, C88 (this line needs 3 of 7) |
| J20 | TSW-102-07-G-D, 2x2 (4-pin) 2.54 mm header | footprint; height bound (<= 13.6 mm) waived for the prototype | 1 | 2 | 4-position, double-row, 2.54 mm male pin header, through hole, Amphenol ICC (FCI) 77313-118-04LF | Amphenol ICC (FCI) 77313-118-04LF | [Mouser (standard)](https://www.mouser.com/en/ProductDetail/Amphenol-FCI/77313-118-04LF?qs=xJiur%252Bgubk1nQHPUJ4eErg%3D%3D) (checked 2026-12-27) | 0.26 USD | 0.52 USD |
| J21 | TSW-107-07-G-S, 7-pin 2.54 mm header | footprint; height bound (<= 13.6 mm) waived for the prototype | 1 | 2 | 7-position, single-row, 2.54 mm male pin header, through hole, Amphenol ICC (FCI) 77311-118-07LF | Amphenol ICC (FCI) 77311-118-07LF | [Mouser (standard)](https://www.mouser.com/en/ProductDetail/Amphenol-FCI/77311-118-07LF?qs=5xI8GKdkXll7Gz9QHJfLUg%3D%3D) (checked 2026-12-27) | 0.53 USD | 1.06 USD |
| D12 | 1N4148-TAP, DO-35 axial, 7.62 mm leads, min 12.600000000000001 V | envelope:1N4148; height bound not applied (axial, lies flat) | 1 | 2 | 1N4148 small-signal switching diode, DO-35, onsemi bulk | onsemi 1N4148 | [Mouser (standard)](https://www.mouser.com/en/ProductDetail/onsemi/1N4148?qs=i4Fj9T%2FoRm8RMUhj5DeFQg%3D%3D) (checked 2026-12-27) | 0.10 USD | 0.20 USD |
| D10, D11 | BAT43-TAP, DO-35 axial, 7.62 mm leads, min 12.600000000000001 V | envelope:BAT43; height bound not applied (axial, lies flat) | 2 | 3 | BAT43 small-signal Schottky diode, 30 V, DO-35, Vishay ammo-pack order code BAT43-TAP | Vishay Semiconductors BAT43-TAP | [Mouser (standard)](https://www.mouser.com/en/ProductDetail/Vishay-Semiconductors/BAT43-TAP?qs=yIvl1B2wDi7KtOi%2F1D87Xg%3D%3D) (checked 2026-12-27) | 0.50 USD | 1.50 USD |
| U19 | H11L1M, DIP-6, 7.62 mm rows, 2.54 mm pitch | envelope:H11L1; height bound (<= 13.6 mm) waived for the prototype | 1 | 2 | H11L1VM Schmitt-trigger logic-output optocoupler (VDE option), 6-pin DIP (300 mil), onsemi | onsemi H11L1VM | [Mouser (standard)](https://www.mouser.com/en/ProductDetail/onsemi/H11L1VM?qs=d5ZuEcIWXBrc13xyr3hkXA%3D%3D) (checked 2026-12-27) | 1.14 USD | 2.28 USD |
| Q5 | LP0701N3-G, TO-92 | envelope:LP0701; height bound (<= 13.6 mm) waived for the prototype | 1 | 2 | LP0701N3-G P-channel enhancement-mode MOSFET, 16.5 V, TO-92, Microchip (Supertex) | Microchip Technology LP0701N3-G | [Mouser (standard)](https://www.mouser.com/en/ProductDetail/Microchip-Technology/LP0701N3-G?qs=6p9pSPW679aHybLpgzVvvQ%3D%3D) (checked 2026-12-27) | 1.96 USD | 3.92 USD |
| U18 | SN74HC125N, DIP-14, 7.62 mm rows, 2.54 mm pitch | envelope:74HC125; height bound (<= 13.6 mm) waived for the prototype | 1 | 2 | CD74HC125E quad non-inverting 3-state bus buffer, 14-pin PDIP (300 mil), TI | Texas Instruments CD74HC125E | [Mouser (standard)](https://www.mouser.com/en/ProductDetail/Texas-Instruments/CD74HC125E?qs=LfG3tU9ud8AvYC%252Ba8rjY3w%3D%3D) (checked 2026-12-27) | 1.24 USD | 2.48 USD |
| U17 | MCP6002-I/P, DIP-8, 7.62 mm rows, 2.54 mm pitch | envelope:MCP6002; height bound (<= 13.6 mm) waived for the prototype | 1 | 2 | MCP6002-I/P dual 1.8 V rail-to-rail 1 MHz op-amp, 8-pin PDIP (300 mil), Microchip | Microchip Technology MCP6002-I/P | [Mouser (standard)](https://www.mouser.com/en/ProductDetail/Microchip-Technology/MCP6002-I-P?qs=Ux5rHyN1IXStLRM979v6Rg%3D%3D) (checked 2026-12-27) | 0.45 USD | 0.90 USD |
| R127 | 10R, MFR-25FBF52-10R, 0207 axial, 10.16 mm leads, min 0.601 W | control; height bound not applied (axial, lies flat) | 1 | 2 | 10 ohm, 5%, 1 W flameproof metal-film axial resistor, 0207-size body, Yageo FMP100JT-52-10R | Yageo FMP100JT-52-10R | [Mouser (standard)](https://www.mouser.com/en/ProductDetail/YAGEO/FMP100JT-52-10R?qs=gt1LBUVyoHm3QeKE6mYS9w%3D%3D) (checked 2026-12-27) | 0.14 USD | 0.28 USD |
| R123, R124, R125, R126 | 130R, MFR-25FBF52-130R, 0207 axial, 10.16 mm leads, min 0.25 W | control tol<=1%; height bound not applied (axial, lies flat) | 4 | 5 | 130 ohm, 1%, 1/4 W metal-film axial resistor, 0207 body | Yageo MFR-25FBF52-130R | [Mouser (standard)](https://www.mouser.com/en/ProductDetail/YAGEO/MFR-25FBF52-130R?qs=oAGoVhmvjhwyW0nL3d6Z9Q%3D%3D) (checked 2026-12-27) | 0.10 USD | 0.50 USD |
| R128 | 220R, MFR-25FBF52-220R, 0207 axial, 10.16 mm leads, min 0.25 W | control tol<=1%; height bound not applied (axial, lies flat) | 1 | 2 | 220 ohm, 1%, 1/4 W metal-film axial resistor, 0207 body | Yageo MFR-25FBF52-220R | [Mouser (standard)](https://www.mouser.com/en/ProductDetail/YAGEO/MFR-25FBF52-220R?qs=oAGoVhmvjhynYLBJsFgcyA%3D%3D) (checked 2026-12-27) | 0.10 USD | 0.20 USD |
| R129 | 270R, MFR-25FBF52-270R, 0207 axial, 10.16 mm leads, min 0.25 W | control tol<=1%; height bound not applied (axial, lies flat) | 1 | 2 | 270 ohm, 1%, 1/4 W metal-film axial resistor, 0207 body | Yageo MFR-25FBF52-270R | [Mouser (standard)](https://www.mouser.com/en/ProductDetail/YAGEO/MFR-25FBF52-270R?qs=oAGoVhmvjhzMD07QhQL%2Fbg%3D%3D) (checked 2026-12-27) | 0.10 USD | 0.20 USD |
| R115, R116, R120, R122 | 1K, MFR-25FBF52-1K, 0207 axial, 10.16 mm leads, min 0.25 W | control tol<=1%; height bound not applied (axial, lies flat) | 4 | 100 | 1k ohm, 1%, 1/4 W metal-film axial resistor, 0207 body | Yageo MFR-25FBF52-1K | [Mouser (standard)](https://www.mouser.com/en/ProductDetail/YAGEO/MFR-25FBF52-1K?qs=oAGoVhmvjhwCAC47ReWjsQ%3D%3D) (checked 2026-12-27) | 0.027 USD | 2.70 USD |
| R118 | 2.49K, MFR-25FBF52-2K49, 0207 axial, 10.16 mm leads, min 0.25 W | precision-reference; height bound not applied (axial, lies flat) | 1 | 2 | 2.49k ohm, 1%, 1/4 W metal-film axial resistor, 0207 body | Yageo MFR-25FBF52-2K49 | [Mouser (standard)](https://www.mouser.com/en/ProductDetail/YAGEO/MFR-25FBF52-2K49?qs=oAGoVhmvjhwfmQMP0IrT5Q%3D%3D) (checked 2026-12-27) | 0.10 USD | 0.20 USD |
| R111 | 3.3K, MFR-25FBF52-3K3, 0207 axial, 10.16 mm leads, min 0.25 W | control tol<=1%; height bound not applied (axial, lies flat) | 1 | 2 | 3.3k ohm, 1%, 1/4 W metal-film axial resistor, 0207 body, Yageo MFR-25FRF52-3K3 | Yageo MFR-25FRF52-3K3 | [Mouser (standard)](https://www.mouser.com/en/ProductDetail/YAGEO/MFR-25FRF52-3K3?qs=oAGoVhmvjhx3%2F903PDYgSw%3D%3D) (checked 2026-12-27) | 0.10 USD | 0.20 USD |
| R130, R131 | 5.1K, MFR-25FBF52-5K1, 0207 axial, 10.16 mm leads, min 0.25 W | control; height bound not applied (axial, lies flat) | 2 | 100 | 5.1k ohm, 5%, 1/4 W carbon-film axial resistor, 0207 body, Yageo CFR-25JB-52-5K1 | Yageo CFR-25JB-52-5K1 | [Mouser (standard)](https://www.mouser.com/en/ProductDetail/YAGEO/CFR-25JB-52-5K1?qs=oypCK0zG325u7aO1BrawZA%3D%3D) (checked 2026-12-27) | 0.024 USD | 2.40 USD |
| R133 | 12K, MFR-25FBF52-12K, 0207 axial, 10.16 mm leads, min 0.25 W | precision-reference; height bound not applied (axial, lies flat) | 1 | 2 | 12k ohm, 1%, 1/4 W metal-film axial resistor, 0207 body | Yageo MFR-25FBF52-12K | [Mouser (standard)](https://www.mouser.com/en/ProductDetail/YAGEO/MFR-25FBF52-12K?qs=oAGoVhmvjhz8IjSJL9KyzQ%3D%3D) (checked 2026-12-27) | 0.10 USD | 0.20 USD |
| R121 | 18K, MFR-25FBF52-18K, 0207 axial, 10.16 mm leads, min 0.25 W | control tol<=1%; height bound not applied (axial, lies flat) | 1 | 2 | 18k ohm, 1%, 1/4 W metal-film axial resistor, 0207 body | Yageo MFR-25FBF52-18K | [Mouser (standard)](https://www.mouser.com/en/ProductDetail/YAGEO/MFR-25FBF52-18K?qs=oAGoVhmvjhwQreU%252Bt6VUVQ%3D%3D) (checked 2026-12-27) | 0.10 USD | 0.20 USD |
| R119, R134 | 20K, MFR-25FBF52-20K, 0207 axial, 10.16 mm leads, min 0.25 W | precision-reference; height bound not applied (axial, lies flat) | 2 | 3 | 20k ohm, 1%, 1/4 W metal-film axial resistor, 0207 body | Yageo MFR-25FBF52-20K | [Mouser (standard)](https://www.mouser.com/en/ProductDetail/YAGEO/MFR-25FBF52-20K?qs=oAGoVhmvjhz7wOoO1lnEYg%3D%3D) (checked 2026-12-27) | 0.10 USD | 0.30 USD |
| R112 | 22K, MFR-25FBF52-22K, 0207 axial, 10.16 mm leads, min 0.25 W | control; height bound not applied (axial, lies flat) | 1 | 100 | 22k ohm, 5%, 1/4 W carbon-film axial resistor, 0207 body, Yageo CFR-25JR-52-22K | Yageo CFR-25JR-52-22K | [Mouser (standard)](https://www.mouser.com/en/ProductDetail/YAGEO/CFR-25JR-52-22K?qs=19cKSROHwrApzdKsE4xJgA%3D%3D) (checked 2026-12-27) | 0.024 USD | 2.40 USD |
| R117 | 100K, MFR-25FBF52-100K, 0207 axial, 10.16 mm leads, min 0.25 W | control tol<=1%; height bound not applied (axial, lies flat) | 1 | 2 | 100k ohm, 1%, 1/4 W metal-film axial resistor, 0207 body, Yageo MFR-25FRF52-100K | Yageo MFR-25FRF52-100K | [Mouser (standard)](https://www.mouser.com/en/ProductDetail/YAGEO/MFR-25FRF52-100K?qs=5furm%2FeQHzRFPw%252B0Jam4HA%3D%3D) (checked 2026-12-27) | 0.11 USD | 0.22 USD |
| R132 | 1M, MFR-25FBF52-1M, 0207 axial, 10.16 mm leads, min 0.25 W | control; height bound not applied (axial, lies flat) | 1 | 100 | 1M ohm, 5%, 1/4 W carbon-film axial resistor, 0207 body, Yageo CFR-25JR-52-1M | Yageo CFR-25JR-52-1M | [Mouser (standard)](https://www.mouser.com/en/ProductDetail/YAGEO/CFR-25JR-52-1M?qs=19cKSROHwrDv1LccBOiIeg%3D%3D) (checked 2026-12-27) | 0.024 USD | 2.40 USD |
| R114 | 2.2M, MFR-25FBF52-2M2, 0207 axial, 10.16 mm leads, min 0.25 W | control; height bound not applied (axial, lies flat) | 1 | 2 | 2.2M ohm, 5%, 1/4 W carbon-film axial resistor, 0207 body, Yageo CFR-25JB-52-2M2 | Yageo CFR-25JB-52-2M2 | [Mouser (standard)](https://www.mouser.com/en/ProductDetail/YAGEO/CFR-25JB-52-2M2?qs=oypCK0zG324lPVSb88wHmg%3D%3D) (checked 2026-12-27) | 0.10 USD | 0.20 USD |
| R113 | 10M, VR25000001005JA100, 0207 axial, 10.16 mm leads, min 0.25 W | control; height bound not applied (axial, lies flat) | 1 | 2 | 10M ohm, 5%, 1/4 W carbon-film axial resistor, 0207 body, Yageo CFR-25JB-52-10M | Yageo CFR-25JB-52-10M | [Mouser (standard)](https://www.mouser.com/en/ProductDetail/YAGEO/CFR-25JB-52-10M?qs=oypCK0zG325pMwBY3q%2FVxg%3D%3D) (checked 2026-12-27) | 0.10 USD | 0.20 USD |

## Extras

| Designators | Needs | Requirement | Qty | Buy | Description | Manufacturer / MPN | Links | Unit price | Line price |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| DIP-14 socket (7.62 mm rows) under U18 (SN74HC125N, DIP-14_W7.62mm); the owner approved DIP sockets under every DIP part on the h7 Seed stack (plan "Parts lists for every board", stack calls the owner approved) | - | - | 1 | 2 | 14-position DIP IC socket, 2.54 mm pitch, 7.62 mm (0.3 in) row spacing, tin contacts, through hole, for a Package_DIP:DIP-14_W7.62mm part | TE Connectivity 1-2199298-3 | [Mouser (standard)](https://www.mouser.com/en/ProductDetail/TE-Connectivity/1-2199298-3?qs=fK8dlpkaUMtBOtVI99wRlQ%3D%3D) (checked 2026-12-27) | 0.28 USD | 0.56 USD |
| DIP-6 socket (7.62 mm rows) under U19 (H11L1M, DIP-6_W7.62mm); the owner approved DIP sockets under every DIP part on the h7 Seed stack (plan "Parts lists for every board", stack calls the owner approved) | - | - | 1 | 2 | 6-position DIP IC socket, 2.54 mm pitch, 7.62 mm (0.3 in) row spacing, tin contacts, through hole, for a Package_DIP:DIP-6_W7.62mm part | TE Connectivity 1-2199298-1 | [Mouser (standard)](https://www.mouser.com/en/ProductDetail/TE-Connectivity/1-2199298-1?qs=fK8dlpkaUMsQ%252BTzExsKLsw%3D%3D) (checked 2026-12-27) | 0.26 USD | 0.52 USD |
| DIP-8 socket (7.62 mm rows) under U17 (MCP6002-I/P, DIP-8_W7.62mm); the owner approved DIP sockets under every DIP part on the h7 Seed stack (plan "Parts lists for every board", stack calls the owner approved) | - | - | 1 | 2 | 8-position DIP IC socket, 2.54 mm pitch, 7.62 mm (0.3 in) row spacing, tin contacts, through hole, for a Package_DIP:DIP-8_W7.62mm part | TE Connectivity 1-2199298-2 | [Mouser (standard)](https://www.mouser.com/en/ProductDetail/TE-Connectivity/1-2199298-2?qs=fK8dlpkaUMtEKa4wabwOXQ%3D%3D) (checked 2026-12-27) | 0.27 USD | 0.54 USD |

## Not bought here

| Designators | Needs | Why |
| --- | --- | --- |
| J38 | ESQ-114-14-G-D, 2x14 (28-pin) 2.54 mm socket strip | I have my own seed modules I will use for this prototype build. I can also order the buss headers, standoffs, and screws myself. |
| J39 | ESQ-132-14-G-D, 2x32 (64-pin) 2.54 mm socket strip | I have my own seed modules I will use for this prototype build. I can also order the buss headers, standoffs, and screws myself. |

## Totals

| Supplier | Currency | Total |
| --- | --- | --- |
| Digi-Key | USD | 1.08 |
| Mouser | USD | 29.72 |

## Bulk buys

Bought in bulk:

- h7-seed-stack-io: R115, R116, R120, R122 (resistor-1k-metal-film-0207) at Mouser: 100 at 0.027 USD
- h7-seed-stack-io: R132 (resistor-1m-carbon-film-cfr-25jr-0207) at Mouser: 100 at 0.024 USD
- h7-seed-stack-io: R112 (resistor-22k-carbon-film-cfr-25jr-0207) at Mouser: 100 at 0.024 USD
- h7-seed-stack-io: R130, R131 (resistor-5k1-carbon-film-cfr-25jb-0207) at Mouser: 100 at 0.024 USD

Not bought in bulk:

- h7-seed-stack-io: C81 (ceramic-1000pf-50v-x7r-radial-2.5mm-k102-size10) at Mouser: not 100 - dropped to keep the Mouser USD order within 50% over its total at covered quantities; buying 2
- h7-seed-stack-io: C80, C83, C84, C88; h7-seed-stack-io: C82, C85, C86 (ceramic-100nf-50v-x7r-radial-2.5mm-tdk-fg18) at Mouser: not 100 - dropped to keep the Mouser USD order within 50% over its total at covered quantities; buying 8
- h7-seed-stack-io: D12 (diode-1n4148-onsemi-bulk-do35) at Mouser: not 100 - dropped to keep the Mouser USD order within 50% over its total at covered quantities; buying 2
- h7-seed-stack-io: D10, D11 (diode-bat43-tap-schottky-do35) at Mouser: not 100 - its unit price 0.194 USD is over the 0.15 USD bulk cap; buying 3
- h7-seed-stack-io: J21 (pin-header-1x07-2.54mm-amphenol-77311) at Mouser: not 100 - its unit price 0.388 USD is over the 0.15 USD bulk cap; buying 2
- h7-seed-stack-io: J20 (pin-header-2x02-2.54mm-amphenol-77313) at Mouser: not 100 - its unit price 0.192 USD is over the 0.15 USD bulk cap; buying 2
- h7-seed-stack-io: R117 (resistor-100k-metal-film-frf52-0207) at Mouser: not 100 - dropped to keep the Mouser USD order within 50% over its total at covered quantities; buying 2
- h7-seed-stack-io: R113 (resistor-10m-carbon-film-cfr-25jb-0207) at Mouser: not 100 - dropped to keep the Mouser USD order within 50% over its total at covered quantities; buying 2
- h7-seed-stack-io: R127 (resistor-10r-metal-film-1w-0207-fmp100-jt52) at Mouser: not 100 - dropped to keep the Mouser USD order within 50% over its total at covered quantities; buying 2
- h7-seed-stack-io: R133 (resistor-12k-metal-film-0207) at Mouser: not 100 - dropped to keep the Mouser USD order within 50% over its total at covered quantities; buying 2
- h7-seed-stack-io: R123, R124, R125, R126 (resistor-130r-metal-film-0207) at Mouser: not 100 - dropped to keep the Mouser USD order within 50% over its total at covered quantities; buying 5
- h7-seed-stack-io: R121 (resistor-18k-metal-film-0207) at Mouser: not 100 - dropped to keep the Mouser USD order within 50% over its total at covered quantities; buying 2
- h7-seed-stack-io: R119, R134 (resistor-20k-metal-film-0207) at Mouser: not 100 - dropped to keep the Mouser USD order within 50% over its total at covered quantities; buying 3
- h7-seed-stack-io: R128 (resistor-220r-metal-film-0207) at Mouser: not 100 - dropped to keep the Mouser USD order within 50% over its total at covered quantities; buying 2
- h7-seed-stack-io: R129 (resistor-270r-metal-film-0207) at Mouser: not 100 - dropped to keep the Mouser USD order within 50% over its total at covered quantities; buying 2
- h7-seed-stack-io: R118 (resistor-2k49-metal-film-0207) at Mouser: not 100 - dropped to keep the Mouser USD order within 50% over its total at covered quantities; buying 2
- h7-seed-stack-io: R114 (resistor-2m2-carbon-film-cfr-25jb-0207) at Mouser: not 100 - dropped to keep the Mouser USD order within 50% over its total at covered quantities; buying 2
- h7-seed-stack-io: R111 (resistor-3k3-metal-film-frf52-0207) at Mouser: not 100 - dropped to keep the Mouser USD order within 50% over its total at covered quantities; buying 2

## Order site

Primary site: Mouser, the site most of this order's recorded picks are at.

Lines of this order bought at the other site:

| Line | Part | Site | Why |
| --- | --- | --- | --- |
| C87 | ceramic-4700pf-2kv-z5u-disc-12mm-7.5mm-s472 | Digi-Key | no qualifying part at Mouser |

This order is priced from the recorded picks. The other column is the offline search run with every line free to go to either site:

| Currency | This order | If every line could go to either site | Saving |
| --- | --- | --- | --- |
| USD | 30.80 USD | 27.21 USD | 3.59 USD |

## Search note

No single line change and no consolidation lowers this order's cost. This is not a claim that it is the cheapest possible order among the catalog's candidates.

## Live check

no live check yet

Mouser states no regularly-stocked flag: a Mouser part counts as regularly stocked when Mouser shows stock of it at the check, so this is inferred from current stock; Digi-Key's is its own normally-stocking flag.

## Flags

No nrnd pick and no pin.

## Operating conditions

Ambient range: 0 to 40 C.

low-voltage, low-power, indoor

## Upload files

Withheld until make select has run its live stock check: no live check is recorded, so stock and status were never confirmed for these buy quantities. A partial or unchecked order is not written as an upload file; make bom writes the files once nothing is missing and make select has recorded its live check.
