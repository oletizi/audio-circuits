# transistor-preamp-staged bill of materials

Supply 24 V; stage 1 fixed (R1 820k feedback, R2 270k base to ground, R3 2.7k collector, emitter fully bypassed); panel controls (RV5, RV6, RV7) at START.

## On the board

| Designators | Needs | Requirement | Qty | Buy | Description | Manufacturer / MPN | Links | Unit price | Line price |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| Q1, Q2, Q3 | 2N3904, TO-92, E-B-C | envelope:2N3904 | 3 | 4 | 2N3904 general-purpose NPN transistor, TO-92, emitter-base-collector pinout | Diotec Semiconductor 2N3904 | [Mouser (standard)](https://www.mouser.com/en/ProductDetail/Diotec-Semiconductor/2N3904?qs=OlC7AqGiEDlYMySw5i2rlg%3D%3D) (checked 2026-12-27) | 0.18 USD | 0.72 USD |
| C2, C3, C5, C8, C9 | 10uF, radial, <= 5 mm dia, 2 mm leads, min 35 V | audio-coupling | 5 | 100 | 10uF, 35V, radial aluminum electrolytic, 5x11mm body, 2mm lead spacing, KEMET ESH106M035AC3AA | KEMET ESH106M035AC3AA | [Mouser (standard)](https://www.mouser.com/en/ProductDetail/KEMET/ESH106M035AC3AA?qs=gt1LBUVyoHlf4SUu6CBx2A%3D%3D) (checked 2026-12-27) | 0.063 USD | 6.30 USD |
| C6 | 22uF, radial, <= 5 mm dia, 2 mm leads, min 35 V | audio-coupling | 1 | 2 | 22uF, 35V, radial aluminum electrolytic, 5x11mm body, 2mm lead spacing, KEMET ESH226M035AC3AA | KEMET ESH226M035AC3AA | [Mouser (standard)](https://www.mouser.com/en/ProductDetail/KEMET/ESH226M035AC3AA?qs=WOIyg0mTyodrwR2dFji05Q%3D%3D) (checked 2026-12-27) | 0.20 USD | 0.40 USD |
| C4 | 100uF, radial, <= 6.3 mm dia, 2.5 mm leads, min 35 V | supply | 1 | 2 | 100 uF 35 V +-20% radial aluminium electrolytic, 6.3 x 11 mm can, 2.5 mm lead spacing, KEMET ESL107M035AE3AA | KEMET ESL107M035AE3AA | [Mouser (standard)](https://www.mouser.com/en/ProductDetail/KEMET/ESL107M035AE3AA?qs=HXFqYaX1Q2wt%252B2QjS23hUA%3D%3D) (checked 2026-12-27) | 0.27 USD | 0.54 USD |
| C1 | 220uF, radial, <= 8 mm dia, 3.5 mm leads, min 35 V | audio-coupling | 1 | 2 | 220 uF 35 V +-20% radial aluminium electrolytic, 8 x 11 mm can, 3.5 mm lead spacing, KEMET ESK227M035AG3AA | KEMET ESK227M035AG3AA | [Mouser (standard)](https://www.mouser.com/en/ProductDetail/KEMET/ESK227M035AG3AA?qs=gt1LBUVyoHmmViydmXaK%2Fg%3D%3D) (checked 2026-12-27) | 0.39 USD | 0.78 USD |
| C7 | 470uF, radial, <= 10 mm dia, 5 mm leads, min 35 V | audio-coupling | 1 | 2 | 470 uF 35 V +-20% radial aluminium electrolytic, 10 x 15 mm can, 5 mm lead spacing, KEMET ESK477M035AH2AA | KEMET ESK477M035AH2AA | [Mouser (standard)](https://www.mouser.com/en/ProductDetail/KEMET/ESK477M035AH2AA?qs=cAmtI%252BUad4ZxiggX3XsKRQ%3D%3D) (checked 2026-12-27) | 0.60 USD | 1.20 USD |
| J1, J2, J3 | 2-pin 2.54 mm header | footprint | 3 | 4 | 2-position single-row male pin header, straight (vertical), 2.54mm (0.1in) pitch, through-hole | Samtec TSW-102-07-G-S | [Mouser (standard)](https://www.mouser.com/en/ProductDetail/Samtec/TSW-102-07-G-S?qs=iT52DjcXudsNPhlNCDp8vw%3D%3D) (checked 2026-12-27) | 0.14 USD | 0.56 USD |
| RV5, RV6, RV7 | 3-pin 2.54 mm header | footprint | 3 | 4 | 3-position single-row male pin header, straight (vertical), 2.54mm (0.1in) pitch, through-hole | Samtec TSW-103-07-G-S | [Mouser (standard)](https://www.mouser.com/en/ProductDetail/Samtec/TSW-103-07-G-S?qs=iT52DjcXudtntd1jApTIAw%3D%3D) (checked 2026-12-27) | 0.17 USD | 0.68 USD |
| R12 | 22R, 0207 axial, 10.16 mm leads, min 0.25 W | audio-precision | 1 | 100 | 22 ohm, 1%, 1/4 W metal-film axial resistor, 0207 body, Yageo MFR-25FRF52-22R | Yageo MFR-25FRF52-22R | [Mouser (standard)](https://www.mouser.com/en/ProductDetail/YAGEO/MFR-25FRF52-22R?qs=oAGoVhmvjhwUlsp%2F3bYXqg%3D%3D) (checked 2026-12-27) | 0.027 USD | 2.70 USD |
| R11 | 1.2K, 0207 axial, 10.16 mm leads, min 0.25 W | audio-precision | 1 | 100 | 1.2k ohm, 1%, 1/4 W metal-film axial resistor, 0207 body, Yageo MFR-25FTE52-1K2 | Yageo MFR-25FTE52-1K2 | [Mouser (standard)](https://www.mouser.com/en/ProductDetail/YAGEO/MFR-25FTE52-1K2?qs=oAGoVhmvjhwqc405HqsL8g%3D%3D) (checked 2026-12-27) | 0.027 USD | 2.70 USD |
| R4, R7 | 1.5K, 0207 axial, 10.16 mm leads, min 0.25 W | audio-coupling | 2 | 100 | 1.5 kOhms, 5%, 1/4 W carbon-film axial resistor, Stackpole CF14JT1K50 (2.3 x 6.0 mm body) | Stackpole Electronics CF14JT1K50 | [Mouser (standard)](https://www.mouser.com/en/ProductDetail/SEI-Stackpole/CF14JT1K50?qs=FESYatJ8odIkZBUUPH4J2g%3D%3D) (checked 2026-12-27) | 0.018 USD | 1.80 USD |
| R3 | 2.7K, 0207 axial, 10.16 mm leads, min 0.25 W | audio-coupling | 1 | 100 | 2.7k ohm, 1%, 1/4 W metal-film axial resistor, 0207 body | Yageo MFR-25FBF52-2K7 | [Mouser (standard)](https://www.mouser.com/en/ProductDetail/YAGEO/MFR-25FBF52-2K7?qs=oAGoVhmvjhyqP6%2F%252BlnIvMg%3D%3D) (checked 2026-12-27) | 0.027 USD | 2.70 USD |
| R10 | 5.6K, 0207 axial, 10.16 mm leads, min 0.25 W | audio-precision | 1 | 100 | 5.6k ohm, 1%, 1/4 W metal-film axial resistor, 0207 body | Yageo MFR-25FBF52-5K6 | [Mouser (standard)](https://www.mouser.com/en/ProductDetail/YAGEO/MFR-25FBF52-5K6?qs=oAGoVhmvjhxL79DuPEfHMw%3D%3D) (checked 2026-12-27) | 0.027 USD | 2.70 USD |
| R9 | 15K, 0207 axial, 10.16 mm leads, min 0.25 W | audio-coupling | 1 | 100 | 15k ohm, 1%, 1/4 W metal-film axial resistor, 0207 body | Yageo MFR-25FBF52-15K | [Mouser (standard)](https://www.mouser.com/en/ProductDetail/YAGEO/MFR-25FBF52-15K?qs=oAGoVhmvjhzZTLCD9uq%2F7w%3D%3D) (checked 2026-12-27) | 0.027 USD | 2.70 USD |
| R5, R6, R8 | 100K, 0207 axial, 10.16 mm leads, min 0.25 W | audio-coupling | 3 | 100 | 100k ohm, 5%, 1/4 W carbon-film axial resistor, Stackpole CF14JT100K (2.3 x 6.0 mm body) | Stackpole Electronics CF14JT100K | [Mouser (standard)](https://www.mouser.com/en/ProductDetail/SEI-Stackpole/CF14JT100K?qs=FESYatJ8odIhs6f%2Fs1%2FpZg%3D%3D) (checked 2026-12-27) | 0.018 USD | 1.80 USD |
| R2 | 270K, 0207 axial, 10.16 mm leads, min 0.25 W | audio-coupling | 1 | 100 | 270 kOhms, 5%, 1/4 W carbon-film axial resistor, Stackpole CF14JT270K (2.3 x 6.0 mm body) | Stackpole Electronics CF14JT270K | [Mouser (standard)](https://www.mouser.com/en/ProductDetail/SEI-Stackpole/CF14JT270K?qs=FESYatJ8odKwYNT2OFE75A%3D%3D) (checked 2026-12-27) | 0.018 USD | 1.80 USD |
| R1 | 820K, 0207 axial, 10.16 mm leads, min 0.25 W | audio-coupling | 1 | 100 | 820 kOhms, 5%, 1/4 W carbon-film axial resistor, Stackpole CF14JT820K (2.3 x 6.0 mm body) | Stackpole Electronics CF14JT820K | [Mouser (standard)](https://www.mouser.com/en/ProductDetail/SEI-Stackpole/CF14JT820K?qs=FESYatJ8odL%252BRciDNOoxcA%3D%3D) (checked 2026-12-27) | 0.018 USD | 1.80 USD |

## Off the board

| Designators | Needs | Requirement | Qty | Buy | Description | Manufacturer / MPN | Links | Unit price | Line price |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| RV6 | 1K, linear, panel pot | envelope:1K linear panel potentiometer, 6.35 mm solid round shaft+alt | 1 | 2 | 1k ohm, linear-taper, 16mm-body panel-mount potentiometer, solid (smooth, non-knurled) round metal shaft, 6.35mm dia x 15mm long, solder-lug terminals - not the PCB-pin panel-pot default: no PCB-pin variant is stocked in both 1k and 25k (see catalog why) | Taiwan Alpha Electronic Co., Ltd. RV16AF-10-15R1-B1K-3CLA | [Mouser (standard)](https://www.mouser.com/en/ProductDetail/Alpha-Taiwan/RV16AF-10-15R1-B1K-3CLA?qs=MLItCLRbWsyvhgRl7RoeRQ%3D%3D) (checked 2026-12-27) | 1.94 USD | 3.88 USD |
| RV5, RV7 | 25K, linear, panel pot | envelope:25K linear panel potentiometer, 6.35 mm solid round shaft+alt | 2 | 3 | 25k ohm, linear-taper, 16mm-body panel-mount potentiometer, solid (smooth, non-knurled) round metal shaft, 6.35mm dia x 15mm long, solder-lug terminals - not the PCB-pin panel-pot default: no PCB-pin variant is stocked in both 1k and 25k (see catalog why) | Taiwan Alpha Electronic Co., Ltd. RV16AF-10-15R1-B25K-3CLA | [Mouser (standard)](https://www.mouser.com/en/ProductDetail/Alpha-Taiwan/RV16AF-10-15R1-B25K-3CLA?qs=u16ybLDytRZUC6Jgizzw%2Fg%3D%3D) (checked 2026-12-27) | 1.94 USD | 5.82 USD |

## Extras

| Designators | Needs | Requirement | Qty | Buy | Description | Manufacturer / MPN | Links | Unit price | Line price |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| point-to-point wiring on the stripboard and off-board wiring to the panel pots and headers | - | - | 1 | 1 | 22 AWG solid-core hookup wire, six 25ft spools (150ft total) in six colors (red, blue, yellow, green, black, white), one dispenser box | SparkFun PRT-11367 | [Mouser (standard)](https://www.mouser.com/en/ProductDetail/SparkFun/PRT-11367?qs=WyAARYrbSna84CyyeN3%252B8w%3D%3D) (checked 2026-12-27) | 25.95 USD | 25.95 USD |
| knobs for the DRIVE, CHARACTER and TRANSFORMER DRIVE panel pots | - | - | 3 | 4 | 19mm diameter black plastic knob with a set screw, bored for a 6.35mm (0.25in) round solid potentiometer shaft - fits the RV16AF-10-15R1 panel pots' solid round metal shaft | Eagle Plastic Devices 450-AA193 | [Mouser (standard)](https://www.mouser.com/en/ProductDetail/Eagle-Plastic-Devices/450-AA193?qs=LMMkZCEv%2Ff1%2FVCsEs14gHQ%3D%3D) (checked 2026-12-27) | 3.01 USD | 12.04 USD |
| sockets so the transistors can be swapped | - | - | 3 | 4 | 3-position single-row machined-pin (screw-machine) IC/SIP socket strip, 2.54mm (0.1in) pitch, for socketing a TO-92 transistor | Samtec SS-103-T-2-N | [Mouser (standard)](https://www.mouser.com/en/ProductDetail/Samtec/SS-103-T-2-N?qs=rU5fayqh%252BE2l5SxhEUcmCQ%3D%3D) (checked 2026-12-27) | 0.87 USD | 3.48 USD |

## Totals

| Supplier | Currency | Total |
| --- | --- | --- |
| Mouser | USD | 83.05 |

## Bulk buys

Bought in bulk:

- transistor-preamp-staged: C2, C3, C5, C8, C9 (electrolytic-10uf-35v-radial-5x11mm-2mm-esh) at Mouser: 100 at 0.063 USD
- transistor-preamp-staged: R5, R6, R8 (resistor-100k-carbon-film-cf14-0207) at Mouser: 100 at 0.018 USD
- transistor-preamp-staged: R9 (resistor-15k-metal-film-0207) at Mouser: 100 at 0.027 USD
- transistor-preamp-staged: R11 (resistor-1k2-metal-film-fte52-0207) at Mouser: 100 at 0.027 USD
- transistor-preamp-staged: R4, R7 (resistor-1k5-carbon-film-cf14-0207) at Mouser: 100 at 0.018 USD
- transistor-preamp-staged: R12 (resistor-22r-metal-film-frf52-0207) at Mouser: 100 at 0.027 USD
- transistor-preamp-staged: R2 (resistor-270k-carbon-film-cf14-0207) at Mouser: 100 at 0.018 USD
- transistor-preamp-staged: R3 (resistor-2k7-metal-film-0207) at Mouser: 100 at 0.027 USD
- transistor-preamp-staged: R10 (resistor-5k6-metal-film-0207) at Mouser: 100 at 0.027 USD
- transistor-preamp-staged: R1 (resistor-820k-carbon-film-cf14-0207) at Mouser: 100 at 0.018 USD

Not bought in bulk:

- transistor-preamp-staged: C6 (electrolytic-22uf-35v-radial-5x11mm-2mm-esh) at Mouser: not 100 - dropped to keep the Mouser USD order within 50% over its total at covered quantities; buying 2
- transistor-preamp-staged: J1, J2, J3 (pin-header-2position-2.54mm) at Mouser: not 500 - dropped to keep the Mouser USD order within 50% over its total at covered quantities; buying 4
- transistor-preamp-staged: RV5, RV6, RV7 (pin-header-3position-2.54mm) at Mouser: not 1000 - its unit price 0.165 USD is over the 0.15 USD bulk cap; buying 4

## Order site

Primary site: Mouser, the site most of this order's recorded picks are at.

Every line of this order is bought at the primary site.

Saving if every line could go to either site not computed: the 2026-12-27 live check did not record which sources it struck, so they cannot be left out and the comparison could offer one again; run make select to record them.

## Search note

No single line change and no consolidation lowers this order's cost. This is not a claim that it is the cheapest possible order among the catalog's candidates.

## Live check

last live check: 2026-12-27 (Mouser); which sources it struck is not recorded (run make select to record them)

Mouser states no regularly-stocked flag: a Mouser part counts as regularly stocked when Mouser shows stock of it at the check, so this is inferred from current stock; Digi-Key's is its own normally-stocking flag.

## Flags

No nrnd pick and no pin.

## Operating conditions

Ambient range: 0 to 40 C.

low-voltage, low-power, indoor

## Upload files

Each file is the whole order at that supplier, at the buy quantities above. Neither site reads a fixed header: check the column mapping on the upload screen before you submit. A customer reference longer than 48 characters is cut and ends "... see BOM.md": the full designator list for every line is in this file.

| Supplier | File | Items | Order total | Not in this file |
| --- | --- | --- | --- | --- |
| Digi-Key | none: no item is picked at Digi-Key | - | - | - |
| Mouser | mouser-upload.csv | 22 | 83.05 USD | - |
