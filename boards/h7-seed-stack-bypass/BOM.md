# h7-seed-stack-bypass bill of materials

h7 Seed stack bypass board on the stack's rails at their highest: power_VIN_JACK and VIN_MOD 12.6 V, VA_PROTO 12.6 V, V_COIL/V_LED/V_MIDI/3V3_PU 3.399 V, VREF_A 3.513 V, io_VBUS 5.5 V; no controls. Resistor and trimmer power ratings are bounded by the rail and per-part bounds (circuits/h7-seed-stack/bom/), not simulated.

## On the board

| Designators | Needs | Qty | Buy | Description | Manufacturer / MPN | Links | Unit price | Line price |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| D3, D5 | 1N4148-TAP, DO-35 axial, 7.62 mm leads, min 12.600000000000001 V | 2 | 3<br>3 | 1N4148 small-signal switching diode, DO-35, Vishay ammo-pack order code 1N4148-TAP | Vishay Semiconductors 1N4148-TAP | [Mouser (standard)](https://www.mouser.com/en/ProductDetail/Vishay-Semiconductors/1N4148-TAP?qs=j6bfm3UnQnzzWicd%2FOfTEw%3D%3D) (checked 2026-12-27)<br>[Digi-Key (standard)](https://www.digikey.com/en/products/detail/vishay-general-semiconductor-diodes-division/1N4148-TAP/3104053) (checked 2026-12-27) | 0.26 USD<br>0.26 USD | 0.78 USD<br>0.78 USD |
| D4, D6 | 1N5242B, DO-35 axial, 7.62 mm leads | 2 | 3<br>3 | 1N5242B 12 V 500 mW zener diode, DO-35, onsemi | onsemi 1N5242B | [Mouser (standard)](https://www.mouser.com/en/ProductDetail/onsemi/1N5242B?qs=FITO%2F%2FQgYDnMzxDX1OHO2g%3D%3D) (checked 2026-12-27)<br>[Digi-Key (standard)](https://www.digikey.com/en/products/detail/onsemi/1N5242B/977596) (checked 2026-12-27) | 0.17 USD<br>0.17 USD | 0.51 USD<br>0.51 USD |
| K1, K2 | G6K-2P-Y-DC3, part for footprint Relay_DPDT_Omron_G6K-2P-Y | 2 | 3<br>3 | G6K-2P-Y DC3 signal relay, DPDT, 3 V coil, highly insulated, PCB through-hole (Aratas, formerly Omron Components) | Aratas (formerly Omron Components) G6K-2P-Y-DC3 | [Mouser (standard)](https://www.mouser.com/en/ProductDetail/Aratas/G6K-2P-Y-DC3?qs=HDDQUw%2F3PhqZu60x5eqLaQ%3D%3D) (checked 2026-12-27)<br>[Digi-Key (standard)](https://www.digikey.com/en/products/detail/aratas-formerly-omron-components/G6K-2P-Y-DC3/369228) (checked 2026-12-27) | 4.39 USD<br>4.76 USD | 13.17 USD<br>14.28 USD |
| Q1 | TN0702N3-G, TO-92 | 1 | 2<br>2 | TN0702N3-G N-channel enhancement-mode MOSFET, 20 V, TO-92, Microchip (Supertex) | Microchip Technology TN0702N3-G | [Mouser (standard)](https://www.mouser.com/en/ProductDetail/Microchip-Technology/TN0702N3-G?qs=b1HjDA41YmFb%2FZmSTijIVQ%3D%3D) (checked 2026-12-27)<br>[Digi-Key (standard)](https://www.digikey.com/en/products/detail/microchip-technology/TN0702N3-G/4902376) (checked 2026-12-27) | 1.52 USD<br>1.52 USD | 3.04 USD<br>3.04 USD |
| R9 | 3.9K, MFR-25FBF52-3K9, 0207 axial, 10.16 mm leads, min 0.25 W | 1 | 100<br>100 | 3.9k ohm, 1%, 1/4 W metal-film axial resistor, 0207 body | Yageo MFR-25FBF52-3K9 | [Mouser (standard)](https://www.mouser.com/en/ProductDetail/YAGEO/MFR-25FBF52-3K9?qs=oAGoVhmvjhyHLRdiNlcb4w%3D%3D) (checked 2026-12-27)<br>[Digi-Key (standard)](https://www.digikey.com/en/products/detail/yageo/MFR-25FBF52-3K9/9138150) (checked 2026-12-27) | 0.027 USD<br>0.0268 USD | 2.70 USD<br>2.68 USD |
| R10 | 15K, MFR-25FBF52-15K, 0207 axial, 10.16 mm leads, min 0.25 W | 1 | 100<br>100 | 15k ohm, 1%, 1/4 W metal-film axial resistor, 0207 body | Yageo MFR-25FBF52-15K | [Mouser (standard)](https://www.mouser.com/en/ProductDetail/YAGEO/MFR-25FBF52-15K?qs=oAGoVhmvjhzZTLCD9uq%2F7w%3D%3D) (checked 2026-12-27)<br>[Digi-Key (standard)](https://www.digikey.com/en/products/detail/yageo/MFR-25FBF52-15K/13252) (checked 2026-12-27) | 0.027 USD<br>0.0268 USD | 2.70 USD<br>2.68 USD |

## Not bought here

| Designators | Needs | Why |
| --- | --- | --- |
| J38 | ESQ-114-14-G-D, 2x14 (28-pin) 2.54 mm socket strip | I have my own seed modules I will use for this prototype build. I can also order the buss headers, standoffs, and screws myself. |
| J39 | ESQ-132-14-G-D, 2x32 (64-pin) 2.54 mm socket strip | I have my own seed modules I will use for this prototype build. I can also order the buss headers, standoffs, and screws myself. |

## Totals

| Supplier | Currency | Total |
| --- | --- | --- |
| Digi-Key | USD | 23.97 |
| Mouser | USD | 22.90 |

## Bulk buys

Bought in bulk:

- R9 (resistor-3k9-metal-film-0207) at Digi-Key: 100 at 0.0268 USD
- R10 (resistor-15k-metal-film-0207) at Digi-Key: 100 at 0.0268 USD
- R9 (resistor-3k9-metal-film-0207) at Mouser: 100 at 0.027 USD
- R10 (resistor-15k-metal-film-0207) at Mouser: 100 at 0.027 USD

Not bought in bulk:

- D3, D5 (diode-1n4148-tap-do35) at Digi-Key: not 100 - dropped to keep the Digi-Key USD order within 50% over its total at covered quantities; buying 3
- D4, D6 (zener-1n5242b-12v-do35) at Digi-Key: not 100 - dropped to keep the Digi-Key USD order within 50% over its total at covered quantities; buying 3
- D3, D5 (diode-1n4148-tap-do35) at Mouser: not 100 - dropped to keep the Mouser USD order within 50% over its total at covered quantities; buying 3
- D4, D6 (zener-1n5242b-12v-do35) at Mouser: not 100 - dropped to keep the Mouser USD order within 50% over its total at covered quantities; buying 3

## Upload files

Each file is the whole order at that supplier, at the buy quantities above. Neither site reads a fixed header: check the column mapping on the upload screen before you submit. A customer reference longer than 48 characters is cut and ends "... see BOM.md": the full designator list for every line is in this file.

| Supplier | File | Items | Order total | Not carried there |
| --- | --- | --- | --- | --- |
| Digi-Key | digikey-upload.csv | 6 | 23.97 USD | - |
| Mouser | mouser-upload.csv | 6 | 22.90 USD | - |
