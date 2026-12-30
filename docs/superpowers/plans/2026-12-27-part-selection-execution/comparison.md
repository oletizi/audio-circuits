Comparison: the h7 Seed stack set order before and after part selection

This is a measurement, not a finding; docs/known-gaps.md is what binds. The figures below are re-derived by the
command, and the command is the authority if they differ.

Command (from the repository root, with the working tree at the commit that made the set's selection):

    bun tools/bom/compare-orders.ts 8aa13eb6 boards/h7-seed-stack-set \
      --highlight h7-seed-stack-io:C81 --highlight h7-seed-stack-audio-in:R13 \
      --highlight h7-seed-stack-audio-in:R22 --highlight h7-seed-stack-io:C87

The old order is `boards/h7-seed-stack-set/BOM.md` at 8aa13eb6 (the order built before this plan: each part was what
the circuit file named). The new order is the same file in the working tree after `make select` (commit ce9a7ea4,
live check 2026-12-27). The script matches lines by the designators they cover, not by part id, so a changed part
still lines up with the line it replaced. It reads each file by its own table header and refuses one it does not
recognise. Its tests are tests/bom/compare-orders.test.ts.

Totals

The old BOM.md priced the whole order at each site separately. The script prints each supplier's total exactly as
that file states it:

| Order | Digi-Key (USD) | Mouser (USD) |
| --- | --- | --- |
| old, 8aa13eb6 | 189.25 | 212.56 |
| new, ce9a7ea4 | 6.62 | 182.05 |

Those rows are not the same kind of figure, so do not subtract them directly:

- Old, each supplier's file was the whole order at that site, minus what the site did not carry. The Mouser file
  carried 61 items and left out the one regulator Mouser had no stock of (U2, LM2940CT-12, 4.84 USD at Digi-Key). The
  Digi-Key file carried 58 items and left out lines it did not carry.
- New, the order is one primary site (Mouser) plus two lines Mouser has no qualifying part for, bought at Digi-Key.

The comparable pair is the order a person would actually have placed. Old: the Mouser file 212.56 + U2 at Digi-Key
4.84 = 217.40 USD (arithmetic from the two printed figures above and the U2 line in the script output). New: 182.05 +
6.62 = 188.67 USD, which is the figure BOM.md's Order site section states for this order. The difference is 28.73
USD, and the offline search with every line free to go to either site finds 144.60 USD, which BOM.md states and
which is a search result, not a claim of the cheapest possible order.

The two orders were priced on different days. Every price in the old BOM.md was checked 2026-12-25 or 2026-12-26
(108 and 11 source links), and every price in the new one 2026-12-27 (64 links); count the `checked` dates in each
file to re-derive this. So a saving on a line includes any price movement between those dates, not only the change of
part.

Line by line

The script prints one line per matched group (62 groups): 23 where the part changed, 39 where the part is the same,
and none added or removed (every designator is in both orders). Same-part lines still moved when the buy quantity
or site moved, and the script prints the saving at the new line's site, which is 0.00 USD for a line that did not
move. The full output is the command's; the lines that carry the saving are:

| Designators | Old part | New part | Saving at the new site (USD) |
| --- | --- | --- | --- |
| seed J1, J2 | Mill-Max 801-43-020 socket strip | Samtec SSW-120-01-T-S | 15.18 |
| audio-in R13, R22 | resistor-1m5-metal-film-0207 (100 bought) | resistor-1m5-metal-film-koa-mf-0207 (3 bought) | 4.90 |
| bypass D4, D6 | zener-1n5242b-12v-do35 (100 bought at Mouser) | same part, 3 bought | 5.89 |
| power R1 to R4 | 0 ohm jumper (100 bought) | same part, 5 bought | 3.95 |
| io R114 | 2.2 M metal film (100 bought) | 2.2 M carbon film (100 bought) | 2.20 |
| io C81 | 1 nF C0G, 1.08 USD | 1 nF X7R, 0.44 USD | 0.64 |
| bypass D3, D5, io D12 | diode-1n4148-tap-do35 | diode-1n4148-onsemi-bulk-do35 | 0.64 |
| io U19 | H11L1M | H11L1VM | 0.60 |
| io U18 | SN74HC125N | CD74HC125E | 0.56 |
| audio-out C25, C29 | 220 pF 100 V C0G | 220 pF 50 V C0G (TDK FG18) | 0.51 |

Lines where the new line costs more at the same site: audio-out R35, R43 (-2.22 USD: the new 100 ohm part is only
sold in a 100 buy at Mouser), io R113 (-1.74), 22 k group (audio-in R16, R25 and io R112: -2.40, where the new order buys a carbon-film 22 k beside the metal-film one),
and power U2 (-0.70, a different regulator order code at Digi-Key, because the old one has no stock; see below).
The set's search note states that no single line change and no consolidation lowers this order's cost, and that this
is not a claim that it is the cheapest possible order among the catalog's candidates.

The parts the spec expected to catch

The spec (docs/superpowers/specs/2026-12-27-part-selection-design.md, line 240) expected the new selection to catch
four things. What each became, from the script's "Watched designators" block:

| Expected | Old | New |
| --- | --- | --- |
| C81, the 1 nF C0G on the expression input (control role) | ceramic-1000pf-50v-c0g-radial-2.5mm-k102, Vishay K102J15C0GF53L2, 1.08 USD (2 bought) | ceramic-1000pf-50v-x7r-radial-2.5mm-k102-size10, Vishay K102K10X7RF53L2, Mouser, 0.44 USD (2 bought). Changed, 0.64 USD less. |
| R13 and R22, 1.5 MOhm (no Mouser stock on 2026-12-27) | resistor-1m5-metal-film-0207, Yageo MFR-25FBF52-1M5, 100 bought, 5.20 USD at Mouser | resistor-1m5-metal-film-koa-mf-0207, KOA, Mouser, 3 bought, 0.30 USD. Changed, 4.90 USD less. |
| C87, 4.7 nF (no Mouser stock on 2026-12-27) | ceramic-4700pf-2kv-z5u-disc-12mm-7.5mm-s472, Vishay S472M47Z5UP63K7R, 1.08 USD at either site | The same part, now bought at Digi-Key (1.08 USD), because Mouser has no qualifying part. The selection did not change the part; it moved the line to the other site and the order carries it as one of two lines away from the primary site. |
| The part the owner found not regularly stocked | not identified | not identified |

On the last row: the repository names no such part. The spec (:12 and :31-32) and docs/known-gaps.md G384 record the
owner's sentence, "there is at least one part in the mouser BOM that is not regularly stocked", without saying which
part, and no entry in the old BOM.md carries a stocking status to compare. This record does not guess. What can be
said is only what the live check did: it struck one Digi-Key source for stock (the LM2940CT-12/NOPB, Digi-Key stock 0
below the buy quantity of 2) and the plan recomputed with the LM2940T-12.0/NOPB, which is why U2 reads as a changed
part above.
