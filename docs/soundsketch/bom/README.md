# SoundSketch parts lists for a hand-built pedal (bare PCBWay boards)

Quantities are for one pedal. Prices and stock were read from the live product
pages on 2026-12-18 and are true for that day only.

| File | What it is |
| --- | --- |
| `electronic-parts.csv` | The same lines with manufacturer, MPN, price, stock, URL and the reason for each substitute. |
| `hand-built-parts.csv` | Pots, toggles, footswitches, LEDs, bezels, DC jack, wire, 125B enclosure, drilling, Daisy Seed. Mostly Tayda. |

## Order files for several pedals

`bun tools/soundsketch/bom.ts <pedals>` writes `order-<pedals>/`:

| File | Upload to | Matches on |
| --- | --- | --- |
| `digikey.csv` | Digi-Key BOM Manager | Digi-Key part number. `order-5/` checked through the Digi-Key API on 2026-12-20: all 23 lines in stock at the ordered quantity, about $155 at that day's price breaks (after the relay swap below). Tightest: NMJ6HCD2, 393 in stock for 20 needed. |
| `mouser.csv` | Mouser BOM Tool | Manufacturer part number. `order-5/` checked through the Mouser API on 2026-12-20: all 23 lines in stock, about $164. Four lines use a Mouser-only part from the `mouser_*` columns of `electronic-parts.csv`, because the Digi-Key part is out of stock or not listed at Mouser: 2M and 220R (Panasonic ERJ-6ENF), Q1 (MMSS8050-L-TP) and the sockets (Samtec SSW-120-01-T-S, $2.13 each; Tayda A-1310 at $0.14 is cheaper). |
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

## Cheaper relays (adopted 2026-12-20 for the self-build)

The self-build lists use **TE IM03GR** for K1/K2 and **Toshiba TLP171A** for
U5/U6. With them the 5-pedal Digi-Key order re-checked through the API at
about $155, all 23 lines in stock (it was $198). A PCBWay assembly order still
uses the board's own part numbers (G6K-2G-Y, CPC1018N) unless the fork's
footprint fields are changed too. Two research agents read the datasheets;
stock and prices are from the Digi-Key API the same day.

**K1/K2, Omron G6K-2G-Y DC5 ($4.54 at 10).** The board's land is 3.2/2.2/2.2 mm
along the row, rows 5.7 mm apart; coil pins 1(+)/8, COM 3/6, NC 2/7, NO 4/5.
- **TE IM03GR** (Digi-Key PB1061CT-ND, $3.19, 29,551 in stock): drop-in. Same
  land and pins, 10 x 6 x 5.65 mm, 5 V 178 ohm coil.
- **KEMET UB2-5NU** ($2.32, 55,083): same pins, feet land on the pads, but 8.8 mm
  tall against 5.4 mm. Enclosure clearance not checked.
- **Not usable:** G6K-2G and G6K-2F (2.54 mm pitch); EE2, TQ2SA, TX2SA (other
  footprints); IM43GR (TE 5-1462037-9), AGQ210 and AGN210 (latching). UD2 and
  AGQ200 are marginal: their feet overhang the pads. The Panasonic GN/GQ parts
  have 4.5 V coils, which their datasheets say to run within 5% of rating.
- The 5 V alternatives draw about 28 mA per coil against 21 mA. Q1 drives both
  coils, about 56 mA, well inside MMSS8050's rating.

**U5/U6, CPC1018N ($4.58, obsolete).** The LED is driven from a 3.3 V Daisy
GPIO through 1 k (R22/R23), so only about 1.9 mA is available. That rules out
every part guaranteed to switch on only at 3 mA or more: AQY212S, AQY282S,
G3VM-61VY2/VY3, AB37S, and VO1400AEF (5 mA).
- **Toshiba TLP171A** (264-TLP171A(TP,F)CT-ND, $1.61, 1,987 in stock): drop-in.
  0.2 mA max turn-on current, Ron 2 ohm max, 130 pF off-state against 40 pF.
- Toshiba TLP170AM (1 mA max, $1.31) also fits but showed 0 stock.

## Tayda for the electronics (2026-12-22; not adopted)

`tayda-vs-digikey.md` checks each line of `order-5/digikey.csv` against
Tayda's site, read by a research agent in a browser (Tayda refuses automated
fetches). Ten lines have an equivalent at Tayda (the resistors, MCP6004,
MCP6002, 100nF), eleven have none in the board's package, and two are
unconfirmed (the sockets, U1). For the ten, Tayda came to $22.40 against
Digi-Key's $13.97, because its SMD passives sell in packs of 50. Tayda's
shipping and minimum order were not read.

## Other savings looked at (2026-12-20, Digi-Key API; not adopted)

After the relay swap the order is about $155. The lines over $5 are the
NMJ6HCD2 jacks ($45), IM03GR ($32), OPA1652AID ($19), TLP171A ($16), the
Sullins sockets ($10) and H11L1SR2M ($6).
- **Daisy Seed sockets:** Tayda A-1310 (20-pin female, $0.14) instead of Sullins
  PPTC201LFBN-RC ($0.97). Saves about $8 for 10.
- **U3 OPA1652AID ($3.83 each at 5; $2.54 at 10):** it is two unity-gain output
  buffers on a single +5 V rail (pin 8 +5V, pin 4 GND), so NE5532 and TL072
  (which need 10 V or more) are out. TI TLV9062IDR ($0.90, 193 in stock) is a
  rail-to-rail-I/O, unity-gain-stable, 1.8-5.5 V dual with standard pinout; it
  saves about $15, at higher noise (about 10 nV/rtHz against 4.5). The input
  buffer U2 is already an MCP6004. OPA1678IDR ($0.75) showed 0 stock.
- **Not worth changing:** the jacks are tied to the Neutrik footprint, and the
  cheaper NMJ6 variants are out of stock or sold in 200s. H11L1SR2M is cheaper
  per part at 10, but 10 cost more than the 5 needed.
