# h7-seed-stack-bypass bill of materials

h7 Seed stack bypass board on the stack's rails at their highest: power_VIN_JACK and VIN_MOD 12.6 V, VA_PROTO 12.6 V, V_COIL/V_LED/V_MIDI/3V3_PU 3.399 V, VREF_A 3.513 V, io_VBUS 5.5 V; no controls. Resistor and trimmer power ratings are bounded by the rail and per-part bounds (circuits/h7-seed-stack/bom/), not simulated.

## On the board

| Designators | Needs | Requirement | Qty | Buy | Description | Manufacturer / MPN | Links | Unit price | Line price |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| D3, D5 | 1N4148-TAP, DO-35 axial, 7.62 mm leads, min 12.600000000000001 V | envelope:1N4148; height bound not applied (axial, lies flat) | 2 | 100 | 1N4148 small-signal switching diode, DO-35, onsemi bulk | onsemi 1N4148 | [Mouser (standard)](https://www.mouser.com/en/ProductDetail/onsemi/1N4148?qs=i4Fj9T%2FoRm8RMUhj5DeFQg%3D%3D) (checked 2026-12-27) | 0.037 USD | 3.70 USD |
| D4, D6 | 1N5242B, DO-35 axial, 7.62 mm leads | envelope:1N5242B; height bound not applied (axial, lies flat) | 2 | 3 | 1N5242B 12 V 500 mW zener diode, DO-35, onsemi | onsemi 1N5242B | [Mouser (standard)](https://www.mouser.com/en/ProductDetail/onsemi/1N5242B?qs=FITO%2F%2FQgYDnMzxDX1OHO2g%3D%3D) (checked 2026-12-27) | 0.17 USD | 0.51 USD |
| K1, K2 | G6K-2P-Y-DC3, part for footprint Relay_DPDT_Omron_G6K-2P-Y | envelope:G6K-2P-Y-DC3; height bound does not apply to this part | 2 | 3 | G6K-2P-Y DC3 signal relay, DPDT, 3 V coil, highly insulated, PCB through-hole (Aratas, formerly Omron Components) | Aratas (formerly Omron Components) G6K-2P-Y-DC3 | [Mouser (standard)](https://www.mouser.com/en/ProductDetail/Aratas/G6K-2P-Y-DC3?qs=HDDQUw%2F3PhqZu60x5eqLaQ%3D%3D) (checked 2026-12-27) | 4.39 USD | 13.17 USD |
| Q1 | TN0702N3-G, TO-92 | envelope:TN0702; height bound (<= 13.6 mm) waived for the prototype | 1 | 2 | TN0702N3-G N-channel enhancement-mode MOSFET, 20 V, TO-92, Microchip (Supertex) | Microchip Technology TN0702N3-G | [Mouser (standard)](https://www.mouser.com/en/ProductDetail/Microchip-Technology/TN0702N3-G?qs=b1HjDA41YmFb%2FZmSTijIVQ%3D%3D) (checked 2026-12-27) | 1.52 USD | 3.04 USD |
| R9 | 3.9K, MFR-25FBF52-3K9, 0207 axial, 10.16 mm leads, min 0.25 W | control tol<=1%; height bound not applied (axial, lies flat) | 1 | 100 | 3.9k ohm, 1%, 1/4 W metal-film axial resistor, 0207 body | Yageo MFR-25FBF52-3K9 | [Mouser (standard)](https://www.mouser.com/en/ProductDetail/YAGEO/MFR-25FBF52-3K9?qs=oAGoVhmvjhyHLRdiNlcb4w%3D%3D) (checked 2026-12-27) | 0.027 USD | 2.70 USD |
| R10 | 15K, MFR-25FBF52-15K, 0207 axial, 10.16 mm leads, min 0.25 W | control tol<=1%; height bound not applied (axial, lies flat) | 1 | 100 | 15k ohm, 1%, 1/4 W metal-film axial resistor, 0207 body | Yageo MFR-25FBF52-15K | [Mouser (standard)](https://www.mouser.com/en/ProductDetail/YAGEO/MFR-25FBF52-15K?qs=oAGoVhmvjhzZTLCD9uq%2F7w%3D%3D) (checked 2026-12-27) | 0.027 USD | 2.70 USD |

## Not bought here

| Designators | Needs | Why |
| --- | --- | --- |
| J38 | ESQ-114-14-G-D, 2x14 (28-pin) 2.54 mm socket strip | I have my own seed modules I will use for this prototype build. I can also order the buss headers, standoffs, and screws myself. |
| J39 | ESQ-132-14-G-D, 2x32 (64-pin) 2.54 mm socket strip | I have my own seed modules I will use for this prototype build. I can also order the buss headers, standoffs, and screws myself. |

## Totals

| Supplier | Currency | Total |
| --- | --- | --- |
| Mouser | USD | 25.82 |

## Bulk buys

Bought in bulk:

- h7-seed-stack-bypass: D3, D5 (diode-1n4148-onsemi-bulk-do35) at Mouser: 100 at 0.037 USD
- h7-seed-stack-bypass: R10 (resistor-15k-metal-film-0207) at Mouser: 100 at 0.027 USD
- h7-seed-stack-bypass: R9 (resistor-3k9-metal-film-0207) at Mouser: 100 at 0.027 USD

Not bought in bulk:

- h7-seed-stack-bypass: D4, D6 (zener-1n5242b-12v-do35) at Mouser: not 100 - dropped to keep the Mouser USD order within 50% over its total at covered quantities; buying 3

## Order site

Primary site: Mouser, the site most of this order's recorded picks are at.

Every line of this order is bought at the primary site.

This order is priced from the recorded picks. The other column is the offline search run with every line free to go to either site:

| Currency | This order | If every line could go to either site | Saving |
| --- | --- | --- | --- |
| USD | 25.82 USD | 17.42 USD | 8.40 USD |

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
