# Parts lists for every board, orderable from Digi-Key and Mouser

**Status:** a short design, for the owner's approval. Nothing is built until he approves it.

**Extends:** `docs/superpowers/specs/2026-09-30-bom-design.md` (the parts-list design). Every decision in that file's
table still binds; this file widens where the tool applies and adds supplier upload files.

## Intent

Nearly every circuit in this repository will need a parts list someone can buy from. The parts-list tool (`make bom`)
was built for the hand-built perfboard boards under `boards/` only, and it refuses several part kinds that most new
circuits use. This design makes `make bom` work for **any board in the repository**, perfboard or PCB, and makes its
output something a person can upload to Digi-Key and Mouser. The h7 Seed stack's six module boards, now at PCBWay, are
the first PCB boards it is proven on (CLAUDE.md: the current boards are the proving ground, not the consumers).

## The owner's words (2026-12-25)

> *"Yes, I would like a bom I can submit to digikey and mouser. I know there are credentials available on this machine
> for digikey api. We also might have mouser api credentials as well"*

> *"Assume one stack--order 100 units of the small cheap parts; they are priced better that way and I can always use the
> extra stock in other designs and prototypes"*

> *"I have my own seed modules I will use for this prototype build. I can also order the buss headers, standoffs, and
> screws myself."*

> *"Extend the tool as you recommend"*

> *"I worry that you are special-casing these particular boards. BOM creation is something pretty much every new circuit
> in this repo will need. We need to make this broadly applicable"*

## Goals

- **`make bom` runs from any board directory**: a perfboard board (`perfboard.json`) or a PCB board (`pcb-board.json`,
  which already names its circuit model in `model`/`modelBoard`). One verb, one code path after the board's circuit is
  loaded; nothing in it names a circuit or a board.
- **Every part kind the model has** gets a needs rule, or a refusal that names the kind and says what rule is missing.
  Today the table refuses diode, op-amp, switch, inductor and photoresistor; each gains a rule with a test over the range
  it claims.
- **A set of boards is one order.** A circuit split across several boards (the Pultec's five, the h7 platform's three,
  the stack's six) is bought together: lines that are the same part are summed across the set before the bulk rule runs,
  so 100 of a resistor is 100 in total, not 100 per board. A set is declared once, in a small file beside the boards,
  naming its boards and how many of the set to build.
- **Supplier upload files**: for a board or a set, one file per supplier in the column layout that supplier's BOM upload
  documents, generated and committed beside `BOM.md`.
- **Parts sourced elsewhere** are left off by a named exclusion in `bom.json` (which line, and the owner's reason), shown
  in `BOM.md` as excluded, never silently dropped.

## Non-goals

- Assembly files for a fabricator (position files, assembly BOMs). The parts-list design's rule stands: a fully
  specified BOM binds for assembly, and that is a later design.
- Automatic part choice inside `make bom`. Choosing is done by the `part-researcher` agent or a person, as now.

## Anti-goals

- **Anything keyed to one circuit or board in the tool.** A stack-specific path, a list read off one board's files, or a
  special case for one footprint library is the failure this design exists to prevent.
- A second parts-list path beside `make bom` (CLAUDE.md, "supersede means delete").
- A part with no evidence, or a rating not checked against the circuit.

## Approaches

| | Approach | Trade-off |
| --- | --- | --- |
| 1 | **Extend `make bom`** (chosen) | The most work; ratings checked, research in the shared catalog, every board inherits it |
| 2 | Read parts off the board files; an agent picks part numbers | Faster; no checks; a second path |
| 3 | One hand research pass to spreadsheets | Fastest; nothing re-runs or is checked |

The owner chose approach 1 (*"Extend the tool as you recommend"*), and then asked that it apply to every circuit, not
these boards (his words above). This file is the second version; the first was written around the stack.

## The design

1. **Loading the board's circuit** is the one place the board's kind matters. A perfboard board loads as today; a PCB
   board loads the network its `pcb-board.json` names, with its designators. Both produce the same indexed circuit, and
   everything after is shared.
2. **Needs rules for the missing kinds**, each with its rating rule stated and tested:
   - diode, op-amp, other ICs, transistors: the device type compared with the entry's `specs.type`, as the active-device
     rule in the parts-list design already does;
   - switch and relay: contacts, coil voltage against the rail that drives it;
   - inductor: inductance and current.
   A footprint the table cannot read refuses by name (the existing "refuse rather than guess" rule).
3. **Sockets and other add-ons** stay `extras` in `bom.json`, chosen per board by a person, as today.
4. **Sets:** `bom-set.json` beside a circuit's boards: its boards, how many sets to build, and the purchasing caps. `make
   bom` in the set's directory sums the boards' lines and writes the set's `BOM.md` and upload files.
5. **Upload files:** one per supplier, for a board or a set, in the format the supplier's own BOM upload documentation
   gives (manufacturer or supplier part number, quantity, a customer reference naming boards and designators). The
   builder records the documentation each format came from. The research itself goes through `tools/suppliers/` with the
   credentials already on this machine (read only by that code, never printed).

## First use: the h7 Seed stack

- A set of the six module boards (power, seed, io, audio-in, audio-out, bypass), **one set**, `prototype` purchasing,
  with the caps the owner set for the staged board: bulk to **100** when the unit price is at most **0.15 USD**, bulk
  buys adding at most **50%** to each supplier's order, shrinkage **0.1**.
- Excluded, in his words: the Seed modules, the bus headers (the 2x32 and 2x14 stacking headers), standoffs and screws.
- **Calls for the owner to check:** DIP sockets under the DIP ICs (as he ruled for the PT2399 board on 2026-11-13); the
  Seed board's two 1x20 sockets stay on the list; the small off-board pin headers and the power board's four loop test
  points are on the list (bare-pad test points need no part).

## Found while planning (2026-12-25), measured, and how the plan takes each

- **Every PCB board already has a board declaration `make bom` can load.** `boards/<board>/perfboard.json` with
  `"kind": "pcb"` exists for all eight PCB boards (the bench, the prototype and the six stack boards) and names the
  circuit module, its export, `DESIGNATORS` and `PIN_NUMBERS`. So point 1 of the design is already true of the loader;
  the plan adds no `pcb-board.json` path, and `BOM.md`/`bom.json` live in `boards/<board>/` as for every other board.
- **The model already names an order code for nearly every stack part** (`part.mpn`: every resistor, capacitor,
  op-amp, IC, diode and header). Research is therefore mostly confirming those parts at Digi-Key and Mouser with
  evidence, not choosing them.
- **The rail-bound resistor rule refuses the stack.** It refuses any potentiometer (the audio boards' trimmers), and
  `V^2/R` over the 12 V rail is far above 1/4 W for the 10, 100, 130 and 0 ohm resistors. The plan widens the rule with
  per-part bounds (the most voltage across, or the most current through, a named part, each with its reason), so a
  1/4 W part that genuinely needs more is still caught. The stack's circuit modules are under the plan 2 freeze, so a
  board declaration gains an optional `bomConditions` module path, which any board may use to keep its operating
  conditions beside, rather than inside, its circuit.

## Left to the builder

The shape of each new needs rule, the set file's exact fields, the upload column layouts (from each supplier's
documentation) and the file layout, following the parts-list design and this repository's rules.

## Left open after execution

Recorded from the final review of the plan (2026-12-27). Each says what was found, the evidence, and what would settle
it. None is fixed by the plan.

- **Live stock is not checked against the buy quantity before the upload files are written.** Found: the tool writes
  `mouser-upload.csv` from catalog sources whatever the supplier holds. Evidence: on 2026-12-27 the controller found
  Mouser stock 0 for S472M47Z5UP63K7R (io C87) and MFR-25FBF52-1M5 (audio-in R13, R22) while `mouser-upload.csv`
  lists them; Digi-Key had 5868 and 1874. Confirmed by the controller, relayed here. What would settle it: a stock
  check at generation time that refuses or flags a line whose supplier stock is below its buy quantity.
- **G381's "at least 0.6 W" for R35/R43 is met by the chosen part but not enforced.** Found: the parts' `rated` claim
  of 0.6 W raises the claim the bound is checked against, not the line's minimum. Evidence: the bound needs 0.5 W
  (the audio-out BOM.md line reads "min 0.501 W" since the display rounds up), so a 0.5 W part would pass; the chosen
  Vishay MBB0207 is 0.6 W. What would settle it: a `PartBound.rated` claim of 0.6 W that the line enforces as its
  minimum on those lines, or a ruling that the bound is the requirement.
- **Six integration tests fail at HEAD and before the plan.** Found: "DRC parity with the schematic" in
  `integration/circuits/h7-seed-stack-boards-populated.test.ts`, six tests. Evidence: they fail at HEAD and also at
  the pre-plan commit 10d1fad8 (the controller ran it in a temporary worktree), so this plan did not cause them; on
  the seed board they are "No corresponding pin found in schematic" on J2/TP14 pin 18 and J39 pins 51-54. What would
  settle it: diagnosis.
