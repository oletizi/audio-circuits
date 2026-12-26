# h7 Seed stack parts lists, orderable from Digi-Key and Mouser

**Status:** a short design, for the owner's approval. Nothing is built until he approves it.

**Extends:** `docs/superpowers/specs/2026-09-30-bom-design.md` (the parts-list design). Every decision in that file's
table still binds; this file adds only what the stack boards need.

## Intent

The six module boards are at PCBWay: six designs, five of each. The owner will fit **one stack** by hand and wants a
parts list per board that he can upload to Digi-Key and Mouser to buy the parts.

## The owner's words (2026-12-25)

> *"Yes, I would like a bom I can submit to digikey and mouser. I know there are credentials available on this machine
> for digikey api. We also might have mouser api credentials as well"*

> *"Assume one stack--order 100 units of the small cheap parts; they are priced better that way and I can always use the
> extra stock in other designs and prototypes"*

> *"I have my own seed modules I will use for this prototype build. I can also order the buss headers, standoffs, and
> screws myself."*

## Goals

- One committed parts list per board, for the six boards with an approved layout: power, seed, io, audio-in, audio-out,
  bypass.
- Every line names one exact part with a Digi-Key and/or Mouser order code, chosen with evidence by the committed
  researcher agent and kept in the shared `parts/` catalog, so other designs reuse it.
- An upload file per supplier, for the whole stack, in the format each supplier's BOM upload takes.
- Quantities for one stack, with the existing prototype stocking rule.

## Non-goals

- The Seed module, the bus headers (the 2x32 and 2x14 stacking headers on every board), standoffs and screws: the owner
  has or orders these himself (his words above). They are not on the lists.
- The controls board (set aside, G356) and the bus extender (plan 4 Task 8, not designed).
- Assembly by PCBWay: these are hand-fitted, bare boards.

## Anti-goals

- A list typed from the board files by hand, or a second parts-list path beside `make bom` (CLAUDE.md, "supersede
  means delete"). What a board needs is derived from the circuit model, as the parts-list design requires.
- A part chosen without evidence, or a rating that is not checked against the circuit (capacitor voltage against the
  rails, resistor power against its operating point).

## Approaches

| | Approach | Trade-off |
| --- | --- | --- |
| 1 | **Extend `make bom` to the stack boards** (chosen) | The most work. Lines come from the model, ratings are checked, research lands in the shared catalog, and every later PCB board inherits it |
| 2 | Read the parts off the approved `.kicad_pcb` files and have an agent pick part numbers | Faster; no rating checks; a second parts-list path |
| 3 | One hand research pass writing spreadsheets, no tool | Fastest; nothing re-runs when a board changes, nothing is checked |

The owner chose approach 1 (2026-12-25): *"Extend the tool as you recommend"*.

## The design

1. **What a board needs** is derived from the stack model's per-board network (`circuits/h7-seed-stack/boards.ts`
   `boardNetwork`) with each part's footprint, the same way the perfboard boards derive theirs. Kinds the needs table
   refuses today and the stack uses (diode, op-amp, switch/relay, regulator and other ICs) gain rules, each with a test
   over the range it claims, as the parts-list design requires of any widening.
2. **Each board's choices** go in a `bom.json` beside its approved board, as today. Parts the owner sources himself (his
   words above) are left out by a named, recorded exclusion in that file, never silently dropped: a part that falls off
   the list without a reason is the failure this tool exists to prevent.
3. **Quantities:** `purchasing.mode` `prototype`, for one stack. The existing bulk rule applies as the owner asked:
   a cheap part is bought at the price break at or above 100 (`stockQuantity` 100) when its unit price is at or under
   **0.15 USD** (`maxStockUnitPrice`), and bulk buys may add at most **50%** to each supplier's order
   (`maxStockOverage`), with the usual shrinkage margin of **0.1** (at least one spare per line). Those three caps are
   the values the owner set for the staged board; reused here as the controller's call. A part used on several boards
   is counted across the stack, so 100 of a resistor means 100 in total, not 100 per board.
4. **Research:** the `part-researcher` agent fills each unchosen line, searching Digi-Key and Mouser through
   `tools/suppliers/` with the credentials already on this machine (`~/.config/digikey/`, `~/.config/mouser/`; read only
   by that code, never printed). Each choice is a catalog entry with datasheet evidence for every spec.
5. **The upload files:** one per supplier for the whole stack, generated (never hand-edited) and committed, in the column
   layout each site's BOM upload documents (manufacturer part number or supplier part number, quantity, and a customer
   reference naming the boards and designators). The builder confirms each format against the supplier's own
   documentation and records the source.
6. **`BOM.md`** per board, and a stack-wide summary, generated as today: what to buy, from where, at what price, with
   the date each price was read (a price is stale after 45 days).

## Calls made by the controller, for the owner to check

- The 0.15 USD / 50% / 0.1 caps, reused from the staged board.
- **DIP sockets** under the board's DIP ICs (the op-amps and the DIP-6/DIP-14 parts on io and power), so a chip can be
  swapped on the bench, as the owner ruled for the PT2399 board on 2026-11-13. Listed as extras; struck if he says so.
- **The Seed board's two 1x20 sockets** (the Seed module plugs into them) stay on the list: they are not the Seed or
  the bus headers. Struck if he already has them.
- The plain pin headers (1x03, 1x07, 2x02) that reach off-board parts are on the list. Test points that are bare pads
  need no part; the four loop test points on the power board are on the list.

## Left to the builder

The shape of the needs rules for the new kinds, the upload-file column layout (from each supplier's documentation), and
the file layout, following the parts-list design and this repository's rules.
