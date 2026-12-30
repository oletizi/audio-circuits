# h7-seed-stack-audio-in bill of materials

h7 Seed stack audio-in board on the stack's rails at their highest: power_VIN_JACK and VIN_MOD 12.6 V, VA_PROTO 12.6 V, V_COIL/V_LED/V_MIDI/3V3_PU 3.399 V, VREF_A 3.513 V, io_VBUS 5.5 V; no controls. Resistor and trimmer power ratings are bounded by the rail and per-part bounds (circuits/h7-seed-stack/bom/), not simulated.

## On the board

| Designators | Needs | Requirement | Qty | Buy | Description | Manufacturer / MPN | Links | Unit price | Line price |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| C9, C14 | 100pF, C315C101G1G5TA, non-polarised, <= 5 mm dia, 2.5 mm leads, min 16 V | audio-precision dielectric=C0G; height bound (<= 13.6 mm) waived for the prototype | 2 | 3 | 100pF, 100V, C0G, 2%, KEMET Goldmax C315 radial-leaded multilayer ceramic, 2.54mm lead spacing, straight leads, bulk | KEMET C315C101G1G5TA | [Mouser (standard)](https://www.mouser.com/en/ProductDetail/KEMET/C315C101G1G5TA?qs=nfiUXiPFtER%2FJw6pp8g5Fw%3D%3D) (checked 2026-12-27) | 1.21 USD | 3.63 USD |
| C11, C16 | 110pF, C320C111F3G5TA, non-polarised, <= 5 mm dia, 2.5 mm leads, min 16 V | audio-precision tol<=2% dielectric=C0G; height bound (<= 13.6 mm) waived for the prototype | 2 | 3 | 110pF, 25V, C0G, 1%, KEMET Goldmax C320 radial-leaded multilayer ceramic, 2.54mm lead spacing, straight leads, bulk | KEMET C320C111F3G5TA | [Mouser (standard)](https://www.mouser.com/en/ProductDetail/KEMET/C320C111F3G5TA?qs=h3%2Fj8evtlm1jwFVI%252BLd15Q%3D%3D) (checked 2026-12-27) | 1.38 USD | 4.14 USD |
| C12, C17 | 160pF, C326C161FAG5TA, non-polarised, <= 5 mm dia, 2.5 mm leads, min 16 V | audio-precision tol<=2% dielectric=C0G; height bound (<= 13.6 mm) waived for the prototype | 2 | 3 | 160pF, 250V, C0G, 1%, KEMET Goldmax C326 radial-leaded multilayer ceramic, 2.54mm lead spacing, outside-kink leads, bulk | KEMET C326C161FAG5TA | [Mouser (standard)](https://www.mouser.com/en/ProductDetail/KEMET/C326C161FAG5TA?qs=h3%2Fj8evtlm109oB88SPN%2Fw%3D%3D) (checked 2026-12-27) | 1.38 USD | 4.14 USD |
| C10, C15 | .047uF, FG16C0G1H473JNT00, non-polarised, <= 5 mm dia, 2.5 mm leads, min 16 V | audio-coupling tol<=5% dielectric=C0G volts>=25; height bound (<= 13.6 mm) waived for the prototype | 2 | 3 | 47nF (0.047uF), 25V, C0G, 5%, KEMET Goldmax C315 radial-leaded multilayer ceramic, 2.54mm lead spacing, straight leads, bulk | KEMET C315C473J3G5TA | [Mouser (standard)](https://www.mouser.com/en/ProductDetail/KEMET/C315C473J3G5TA?qs=h3%2Fj8evtlm0MJRYAGfpQpg%3D%3D) (checked 2026-12-27) | 0.74 USD | 2.22 USD |
| C19, C21 | .1uF, K104K15X7RF53L2, non-polarised, <= 5 mm dia, 2.5 mm leads, min 16 V | supply; height bound (<= 13.6 mm) waived for the prototype | 2 | 3 | 0.1 uF, 50 V, X7R, 10 %, radial multilayer ceramic, 2.5 mm lead spacing, TDK FG18X7R1H104KNT00 | TDK FG18X7R1H104KNT00 | [Mouser (standard)](https://www.mouser.com/en/ProductDetail/TDK/FG18X7R1H104KNT00?qs=vNwBHymccZ8DAL0xQXLV6w%3D%3D) (checked 2026-12-27) | 0.25 USD | 0.75 USD |
| C13, C18 | 10uF, UES1H100MPM, non-polarised radial, <= 8 mm dia, 3.5 mm leads, min 16 V | audio-coupling dielectric=C0G\|film\|bipolar-electrolytic; height bound (<= 13.6 mm) waived for the prototype | 2 | 3 | 10uF, 50V, 20%, bi-polarised (non-polarised) radial aluminum electrolytic for audio (Nichicon UES), 8x11.5mm body, 3.5mm lead spacing | Nichicon UES1H100MPM | [Mouser (standard)](https://www.mouser.com/en/ProductDetail/Nichicon/UES1H100MPM?qs=kArNe9LFxXklZCpwKNvlZg%3D%3D) (checked 2026-12-27) | 0.67 USD | 2.01 USD |
| C20, C22 | 10uF, ECA-1VM100, radial, <= 5 mm dia, 2 mm leads, min 16 V | supply; height bound (<= 13.6 mm) waived for the prototype | 2 | 3 | 10uF, 35V, radial aluminum electrolytic, 5x11mm body, 2mm lead spacing, KEMET ESH106M035AC3AA | KEMET ESH106M035AC3AA | [Mouser (standard)](https://www.mouser.com/en/ProductDetail/KEMET/ESH106M035AC3AA?qs=gt1LBUVyoHlf4SUu6CBx2A%3D%3D) (checked 2026-12-27) | 0.16 USD | 0.48 USD |
| J8, J9 | TSW-103-07-G-S, 3-pin 2.54 mm header | footprint; height bound (<= 13.6 mm) waived for the prototype | 2 | 3 | 3-position single-row male pin header, straight (vertical), 2.54mm (0.1in) pitch, through-hole | Samtec TSW-103-07-G-S | [Mouser (standard)](https://www.mouser.com/en/ProductDetail/Samtec/TSW-103-07-G-S?qs=iT52DjcXudtntd1jApTIAw%3D%3D) (checked 2026-12-27) | 0.17 USD | 0.51 USD |
| U4, U5 | TLC2272ACP, DIP-8, 7.62 mm rows, 2.54 mm pitch | envelope:TLC2272A; height bound (<= 13.6 mm) waived for the prototype | 2 | 3 | TLC2272ACP dual rail-to-rail CMOS op-amp, 8-pin PDIP (300 mil), TI | Texas Instruments TLC2272ACP | [Mouser (standard)](https://www.mouser.com/en/ProductDetail/Texas-Instruments/TLC2272ACP?qs=bkMXpVdiF43d92dSlkTGOA%3D%3D) (checked 2026-12-27) | 6.00 USD | 18.00 USD |
| RV1, RV2 | 10K, linear, PT6KV-103A2020, RM-065 trimmer | envelope:PT6KV-103A2020; height bound (<= 13.6 mm) waived for the prototype | 2 | 3 | 10K ohm, linear-taper, single-turn trimmer potentiometer, vertical (top) adjust, RM-065-compatible pin layout | Amphenol Piher PT6KV-103A2020 | [Mouser (standard)](https://www.mouser.com/en/ProductDetail/Amphenol-Piher/PT6KV-103A2020?qs=PZ1ub9NEDaXd%252BA8lcIOLXg%3D%3D) (checked 2026-12-27) | 0.62 USD | 1.86 USD |
| R11, R20 | 1K, MFR-25FBF52-1K, 0207 axial, 10.16 mm leads, min 0.25 W | audio-coupling; height bound not applied (axial, lies flat) | 2 | 100 | 1k ohm, 1%, 1/4 W metal-film axial resistor, 0207 body | Yageo MFR-25FBF52-1K | [Mouser (standard)](https://www.mouser.com/en/ProductDetail/YAGEO/MFR-25FBF52-1K?qs=oAGoVhmvjhwCAC47ReWjsQ%3D%3D) (checked 2026-12-27) | 0.027 USD | 2.70 USD |
| R18, R27 | 2.2K, MFR-25FBF52-2K2, 0207 axial, 10.16 mm leads, min 0.25 W | audio-coupling; height bound not applied (axial, lies flat) | 2 | 100 | 2.2k ohm, 1%, 1/4 W metal-film axial resistor, 0207 body | Yageo MFR-25FBF52-2K2 | [Mouser (standard)](https://www.mouser.com/en/ProductDetail/YAGEO/MFR-25FBF52-2K2?qs=oAGoVhmvjhwVT9mopfAMPA%3D%3D) (checked 2026-12-27) | 0.027 USD | 2.70 USD |
| R17, R26 | 15K, MFR-25FBF52-15K, 0207 axial, 10.16 mm leads, min 0.25 W | audio-precision; height bound not applied (axial, lies flat) | 2 | 100 | 15k ohm, 1%, 1/4 W metal-film axial resistor, 0207 body | Yageo MFR-25FBF52-15K | [Mouser (standard)](https://www.mouser.com/en/ProductDetail/YAGEO/MFR-25FBF52-15K?qs=oAGoVhmvjhzZTLCD9uq%2F7w%3D%3D) (checked 2026-12-27) | 0.027 USD | 2.70 USD |
| R16, R25 | 22K, MFR-25FBF52-22K, 0207 axial, 10.16 mm leads, min 0.25 W | audio-precision; height bound not applied (axial, lies flat) | 2 | 100 | 22k ohm, 1%, 1/4 W metal-film axial resistor, 0207 body | Yageo MFR-25FBF52-22K | [Mouser (standard)](https://www.mouser.com/en/ProductDetail/YAGEO/MFR-25FBF52-22K?qs=oAGoVhmvjhy%252Bos4RrTHPcw%3D%3D) (checked 2026-12-27) | 0.027 USD | 2.70 USD |
| R15, R19, R24, R28 | 1M, MFR-25FBF52-1M, 0207 axial, 10.16 mm leads, min 0.25 W | audio-coupling; height bound not applied (axial, lies flat) | 4 | 100 | 1M ohm, 5%, 1/4 W carbon-film axial resistor, 0207 body, Yageo CFR-25JR-52-1M | Yageo CFR-25JR-52-1M | [Mouser (standard)](https://www.mouser.com/en/ProductDetail/YAGEO/CFR-25JR-52-1M?qs=19cKSROHwrDv1LccBOiIeg%3D%3D) (checked 2026-12-27) | 0.024 USD | 2.40 USD |
| R14, R23 | 1M, MFR-25FBF52-1M, 0207 axial, 10.16 mm leads, min 0.25 W | audio-precision; height bound not applied (axial, lies flat) | 2 | 100 | 1M ohm, 1%, 1/4 W metal-film axial resistor, 0207 body | Yageo MFR-25FBF52-1M | [Mouser (standard)](https://www.mouser.com/en/ProductDetail/YAGEO/MFR-25FBF52-1M?qs=oAGoVhmvjhzi4WCBZ0nmmA%3D%3D) (checked 2026-12-27) | 0.027 USD | 2.70 USD |
| R13, R22 | 1.5M, MFR-25FBF52-1M5, 0207 axial, 10.16 mm leads, min 0.25 W | audio-precision; height bound not applied (axial, lies flat) | 2 | 100 | 1.5M ohm, 1%, 1/4 W metal-film axial resistor, 0207 body, KOA Speer MF1/4DCT52R1504F | KOA Speer MF1/4DCT52R1504F | [Mouser (standard)](https://www.mouser.com/en/ProductDetail/KOA-Speer/MF1-4DCT52R1504F?qs=tlkygKn%252BIgcjiKf2PI1rxA%3D%3D) (checked 2026-12-27) | 0.039 USD | 3.90 USD |
| R12, R21 | 22M, VR25000002205JA100, 0207 axial, 10.16 mm leads, min 0.25 W | audio-coupling; height bound not applied (axial, lies flat) | 2 | 3 | 22M ohm, 5%, 1/4 W metal-film axial resistor, 0207 body (Vishay VR25) | Vishay / BC Components VR25000002205JA100 | [Mouser (standard)](https://www.mouser.com/en/ProductDetail/Vishay-BC-Components/VR25000002205JA100?qs=KvydTssTBTq5DtnGTL9JSQ%3D%3D) (checked 2026-12-27) | 0.40 USD | 1.20 USD |

## Extras

| Designators | Needs | Requirement | Qty | Buy | Description | Manufacturer / MPN | Links | Unit price | Line price |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| DIP-8 socket (7.62 mm rows) under U4 and U5 (TLC2272ACP, DIP-8_W7.62mm); the owner approved DIP sockets under every DIP part on the h7 Seed stack (plan "Parts lists for every board", stack calls the owner approved) | - | - | 2 | 3 | 8-position DIP IC socket, 2.54 mm pitch, 7.62 mm (0.3 in) row spacing, tin contacts, through hole, for a Package_DIP:DIP-8_W7.62mm part | TE Connectivity 1-2199298-2 | [Mouser (standard)](https://www.mouser.com/en/ProductDetail/TE-Connectivity/1-2199298-2?qs=fK8dlpkaUMtEKa4wabwOXQ%3D%3D) (checked 2026-12-27) | 0.27 USD | 0.81 USD |

## Not bought here

| Designators | Needs | Why |
| --- | --- | --- |
| J38 | ESQ-114-14-G-D, 2x14 (28-pin) 2.54 mm socket strip | I have my own seed modules I will use for this prototype build. I can also order the buss headers, standoffs, and screws myself. |
| J39 | ESQ-132-14-G-D, 2x32 (64-pin) 2.54 mm socket strip | I have my own seed modules I will use for this prototype build. I can also order the buss headers, standoffs, and screws myself. |

## Body allowances

| Designators | Needs | Footprint D (mm) | Allowed D (mm) | Why |
| --- | --- | --- | --- | --- |
| C11, C16 | 110pF, C320C111F3G5TA, non-polarised, <= 5 mm dia, 2.5 mm leads, min 16 V | 5 | 5.08 | KEMET C1049 C320 body 5.08 mm long (lead axis) x 3.18 mm thick, as a rectangle centred between the pads along the footprint's axis, on drafted/h7-seed-stack/h7-seed-stack-audio-in/runs/8/final/h7-seed-stack-audio-in.kicad_pcb: smallest gap to any other footprint's courtyard 0.219 mm (C16 to TP17); C11's least is 1.666 mm (to C16); C11 and C16 bodies 1.796 mm apart. Measured by docs/superpowers/plans/2026-12-25-bom-every-board-execution/allowances/measure-body-clearance.py. |
| C12, C17 | 160pF, C326C161FAG5TA, non-polarised, <= 5 mm dia, 2.5 mm leads, min 16 V | 5 | 5.08 | KEMET C1049 C326 body 5.08 mm long (lead axis) x 3.18 mm thick, as a rectangle centred between the pads along the footprint's axis, on drafted/h7-seed-stack/h7-seed-stack-audio-in/runs/8/final/h7-seed-stack-audio-in.kicad_pcb: smallest gap to any other footprint's courtyard 1.315 mm (C17 to R12); C12's least is 1.715 mm (to C17); C12 and C17 bodies 1.620 mm apart. Measured by docs/superpowers/plans/2026-12-25-bom-every-board-execution/allowances/measure-body-clearance.py. |

## Nothing to buy

| Designators | What | Footprint |
| --- | --- | --- |
| TP16, TP17, TP18, TP19 | bare test pad | TestPoint_THTPad_D2.0mm_Drill1.0mm |

## Totals

| Supplier | Currency | Total |
| --- | --- | --- |
| Mouser | USD | 59.55 |

## Bulk buys

Bought in bulk:

- h7-seed-stack-audio-in: R17, R26 (resistor-15k-metal-film-0207) at Mouser: 100 at 0.027 USD
- h7-seed-stack-audio-in: R11, R20 (resistor-1k-metal-film-0207) at Mouser: 100 at 0.027 USD
- h7-seed-stack-audio-in: R15, R19, R24, R28 (resistor-1m-carbon-film-cfr-25jr-0207) at Mouser: 100 at 0.024 USD
- h7-seed-stack-audio-in: R14, R23 (resistor-1m-metal-film-0207) at Mouser: 100 at 0.027 USD
- h7-seed-stack-audio-in: R13, R22 (resistor-1m5-metal-film-koa-mf-0207) at Mouser: 100 at 0.039 USD
- h7-seed-stack-audio-in: R16, R25 (resistor-22k-metal-film-0207) at Mouser: 100 at 0.027 USD
- h7-seed-stack-audio-in: R18, R27 (resistor-2k2-metal-film-0207) at Mouser: 100 at 0.027 USD

Not bought in bulk:

- h7-seed-stack-audio-in: C19, C21 (ceramic-100nf-50v-x7r-radial-2.5mm-tdk-fg18) at Mouser: not 100 - dropped to keep the Mouser USD order within 50% over its total at covered quantities; buying 3
- h7-seed-stack-audio-in: C9, C14 (ceramic-100pf-100v-c0g-radial-2.54mm-c315) at Mouser: not 100 - its unit price 0.552 USD is over the 0.15 USD bulk cap; buying 3
- h7-seed-stack-audio-in: C11, C16 (ceramic-110pf-25v-c0g-radial-2.54mm-c320) at Mouser: not 100 - its unit price 0.786 USD is over the 0.15 USD bulk cap; buying 3
- h7-seed-stack-audio-in: C12, C17 (ceramic-160pf-250v-c0g-radial-2.54mm-c326) at Mouser: not 100 - its unit price 0.683 USD is over the 0.15 USD bulk cap; buying 3
- h7-seed-stack-audio-in: C10, C15 (ceramic-47nf-25v-c0g-radial-2.54mm-c315) at Mouser: not 100 - its unit price 0.342 USD is over the 0.15 USD bulk cap; buying 3
- h7-seed-stack-audio-in: C20, C22 (electrolytic-10uf-35v-radial-5x11mm-2mm-esh) at Mouser: not 100 - dropped to keep the Mouser USD order within 50% over its total at covered quantities; buying 3
- h7-seed-stack-audio-in: J8, J9 (pin-header-3position-2.54mm) at Mouser: not 1000 - its unit price 0.165 USD is over the 0.15 USD bulk cap; buying 3
- h7-seed-stack-audio-in: R12, R21 (resistor-22m-metal-film-vr25-0207) at Mouser: not 100 - its unit price 0.166 USD is over the 0.15 USD bulk cap; buying 3

## Order site

Primary site: Mouser, the site most of this order's recorded picks are at.

Every line of this order is bought at the primary site.

This order is priced from the recorded picks. The other column is the offline search run with every line free to go to either site:

| Currency | This order | If every line could go to either site | Saving |
| --- | --- | --- | --- |
| USD | 59.55 USD | 43.58 USD | 15.97 USD |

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
