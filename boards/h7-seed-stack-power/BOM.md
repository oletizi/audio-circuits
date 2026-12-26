# h7-seed-stack-power bill of materials

h7 Seed stack power board on the stack's rails at their highest: power_VIN_JACK and VIN_MOD 12.6 V, VA_PROTO 12.6 V, V_COIL/V_LED/V_MIDI/3V3_PU 3.399 V, VREF_A 3.513 V, io_VBUS 5.5 V; no controls. Resistor and trimmer power ratings are bounded by the rail and per-part bounds (circuits/h7-seed-stack/bom/), not simulated.

## On the board

| Designators | Needs | Qty | Buy | Description | Manufacturer / MPN | Links | Unit price | Line price |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| C2, C3, C7 | .1uF, K104K15X7RF53L2, non-polarised, <= 5 mm dia, 2.5 mm leads, min 16 V | 3 | not chosen | not chosen | not chosen | not chosen | not chosen | not chosen |
| C1, C4, C6, C8 | 10uF, ECA-1VM100, radial, <= 5 mm dia, 2 mm leads, min 16 V | 4 | not chosen | not chosen | not chosen | not chosen | not chosen | not chosen |
| C5 | 100uF, UPJ1V101MPD, radial, <= 8 mm dia, 3.5 mm leads, min 16 V | 1 | not chosen | not chosen | not chosen | not chosen | not chosen | not chosen |
| TP10, TP11, TP12, TP13 | 5001, test loop | 4 | not chosen | not chosen | not chosen | not chosen | not chosen | not chosen |
| D1, D2 | 1N5819RLG, DO-41 axial, 10.16 mm leads, min 12.600000000000001 V | 2 | not chosen | not chosen | not chosen | not chosen | not chosen | not chosen |
| U2 | LM2940CT-12/NOPB, TO-220-3 | 1 | not chosen | not chosen | not chosen | not chosen | not chosen | not chosen |
| U1 | R-78E3.3-0.5, part for footprint Converter_DCDC_RECOM_R-78E-0.5_THT | 1 | not chosen | not chosen | not chosen | not chosen | not chosen | not chosen |
| U3 | TLC2272ACP, DIP-8, 7.62 mm rows, 2.54 mm pitch | 1 | not chosen | not chosen | not chosen | not chosen | not chosen | not chosen |
| R1, R2, R3, R4 | 0R, ZOR-25-R-52-0R, 0207 axial, 10.16 mm leads, min 0.25 W | 4 | not chosen | not chosen | not chosen | not chosen | not chosen | not chosen |
| R5 | 2.2K, MFR-25FBF52-2K2, 0207 axial, 10.16 mm leads, min 0.25 W | 1 | not chosen | not chosen | not chosen | not chosen | not chosen | not chosen |
| R8 | 10K, MFR-25FBF52-10K, 0207 axial, 10.16 mm leads, min 0.25 W | 1 | not chosen | not chosen | not chosen | not chosen | not chosen | not chosen |
| R6, R7 | 100K, MFR-25FBF52-100K, 0207 axial, 10.16 mm leads, min 0.25 W | 2 | not chosen | not chosen | not chosen | not chosen | not chosen | not chosen |

## Extras

| Designators | Needs | Qty | Buy | Description | Manufacturer / MPN | Links | Unit price | Line price |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| DIP-8 socket (7.62 mm rows) under U3 (TLC2272ACP, DIP-8_W7.62mm); the owner approved DIP sockets under every DIP part on the h7 Seed stack (plan "Parts lists for every board", stack calls the owner approved) | - | 1 | unknown part "socket-dip8-open-frame-tin-7.62mm" | unknown part "socket-dip8-open-frame-tin-7.62mm" | unknown part "socket-dip8-open-frame-tin-7.62mm" | unknown part "socket-dip8-open-frame-tin-7.62mm" | unknown part "socket-dip8-open-frame-tin-7.62mm" | unknown part "socket-dip8-open-frame-tin-7.62mm" |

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

## Upload files

Withheld until the list is complete: 12 line(s) with no part chosen; 1 catalog id(s) not in parts/. A partial order is not written as an upload file; make bom writes the Digi-Key and Mouser files once nothing is missing.
