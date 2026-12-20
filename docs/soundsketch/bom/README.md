# SoundSketch parts lists for a hand-built pedal (bare PCBWay boards)

Quantities are for one pedal. Prices and stock were read from the live product
pages on 2026-12-18 and are true for that day only.

| File | What it is |
| --- | --- |
| `digikey-upload.csv` | Upload to DigiKey's BOM manager. All 23 lines of the PCBWay BOM, with spares on cheap passives. |
| `electronic-parts.csv` | The same lines with manufacturer, MPN, price, stock, URL and the reason for each substitute. |
| `hand-built-parts.csv` | Pots, toggles, footswitches, LEDs, bezels, DC jack, wire, 125B enclosure, drilling, Daisy Seed. Mostly Tayda. |

## Order files for several pedals

`bun tools/soundsketch/bom.ts <pedals>` writes `order-<pedals>/`:

| File | Upload to | Matches on |
| --- | --- | --- |
| `digikey.csv` | Digi-Key BOM Manager | Digi-Key part number. `order-5/` checked through the Digi-Key API on 2026-12-20: all 23 lines in stock at the ordered quantity, about $198 at that day's price breaks. Tightest: NMJ6HCD2, 393 in stock for 20 needed. |
| `mouser.csv` | Mouser BOM Tool | Manufacturer part number. **Mouser stock was never checked**; the tool flags anything it can't supply |
| `tayda.csv` | Tayda cart / quick order | Tayda SKU |

Quantity per line is per-pedal x pedals, but never less than the one-pedal
suggested order (the spares on diodes and Q1). Resistors and capacitors are
rounded up to a multiple of 10. Buy the electronics from Digi-Key **or**
Mouser, not both. Tayda supplies the mechanical parts. Not in any upload: the
Daisy Seed3 (from Daisy), Tayda's custom drilling (ordered through the Box
Tool), and the LoveMySwitches soft-touch footswitch alternative.
`order-5/` is committed.

## Where each list came from

Two research agents loaded each distributor page; the facts below were then
checked by reading the board file (`Soundsketch.kicad_pcb` at fork commit
`55d02e6`):

- LED1/LED2 pad 1 is GND; pad 2 goes through R24/R25 (1K) to a Daisy pin.
- `Pwr_9v1` feeds D1's anode; D1's cathode is the regulator's +9V input. A
  standard centre-negative jack wires its centre pin to `Pwr_Gnd1` and its
  sleeve to `Pwr_9v1`.
- U5/U6 are drawn with KiCad's CPC1017N symbol but carry value and MPN
  CPC1018N. CPC1018N is the part ordered.

## Substitutes (electronic)

Chinese-market brands in the PCBWay BOM (UNI-ROYAL, Jingdao, TWGMC,
Changjiang, BOOMELE) and parts out of stock at DigiKey were replaced with parts
of the same package and ratings. `electronic-parts.csv` gives the reason per
line. Checks made by the agent, relayed rather than re-done here:

- Q1: schematic symbol is `Device:Q_NPN_BEC` (1=B, 2=E, 3=C); the MCC
  MMSS8050-H-TP datasheet has the same order.
- D3/D4 S1MFL is SOD-123F; D1 and D2 substitutes are SOD-123.
- U4 onsemi H11L1SR2M: the lead spread was not read from its datasheet. Hold
  it against the pads before soldering.

## Open

- **Mouser was not checked**: it blocked every automated fetch.
- **CPC1018N is obsolete.** DigiKey still had tube stock. Its suggested
  replacement (Toshiba TLP170AM) was not checked against the footprint.
- **The Tayda drill template's hole sizes were not seen** (the link needs a
  Tayda login). Check them against: bezel 7.7 mm, DC jack 12 mm, toggles
  6.35 mm, pots 7 mm.
- **Daisy Seed3 65MB was on preorder.** The original Seed is no longer sold.
  The firmware needs the 65MB part (SDRAM buffers). The GuitarML author reports
  Seed3 working in SoundSketch (PedalPCB forum thread 29897); nobody here has
  bench-tested it.
- **Builder's choice:** footswitch feel (Tayda A-7904 clicky, or LoveMySwitches
  soft-touch), and knob size (19 mm knobs leave about 2.4 mm between them).
- LEDs are red because the 1K resistors from 3.3V give only about 1.3 mA; blue or
  white would be dim.
