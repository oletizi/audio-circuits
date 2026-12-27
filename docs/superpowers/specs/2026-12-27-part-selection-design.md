# Part selection: suitable alternatives, real order cost, regular stock

Status: draft for the owner's review (2026-12-27). Builds on the parts-list tool
(`docs/superpowers/specs/2026-09-30-bom-design.md`, `docs/superpowers/specs/2026-12-25-bom-every-board-design.md`).

## Intent

Today a line's part is whatever the circuit file names, researched by a helper and checked by `tools/bom/fit.ts`. Nothing
looks for a cheaper part that would do the same job, the buy-quantity rule is applied only after the part is chosen,
and a supplier's stocking status is thrown away. The first order built this way (the h7 Seed stack) carried parts the
owner had to question by eye: a 1 nF C0G at 0.54 USD where an X7R costs 0.22 (0.081 at 100), and at least one part
Mouser does not regularly stock.

The tool should choose each part from every part that is suitable for its position, on what the order really costs at
the quantity bought, from parts the supplier regularly stocks, and keep the order at one site. It must work for every
circuit in the repository; the h7 Seed stack is the proving ground.

## The owner's words (2026-12-27)

- *"There are alternatives half the price ... the bulk discount is steep ... it sure seems like there's room for an
  order of magnitude lower price for some of these parts."*
- *"I think you may need to build (or find) a part selection module that takes into account suitable alternatives and
  bulk pricing."*
- *"We also need to be judicious in our choice of parts--do we really need 5% accuracy and high-end ceramics?
  Especially for parts that aren't in the audio path, I think we need to make wise choices about tolerances and
  behaviors. This is a low-voltage, low-power device that will not operate in extreme conditions."*
- On being in the loop, offered "tool chooses, you see the result" or "tool proposes, you approve": the agent
  recommended the first; the owner answered with the judiciousness point above and then *"that sounds right"* to the
  playback built on the first.
- *"Prefer keeping the order at one site"*.
- *"You also need to check whether a part is regularly stocked... there is at least one part in the mouser BOM that is
  not regularly stocked, so I'd have to manually find an alternative."*
- Approach B (below) with the stocking additions: *"that sounds right"*.
- On the draft limiting roles to resistors and capacitors: *"Why did you restrict the roles to resistors and
  capacitors? You should also cost-optimize active components like transistors and ICs. Those can amount to
  significant cost"*.

## Goals

1. **Requirements from what a position does, for every part bought.** A resistor or capacitor position carries a
   role (§2), which sets the loosest dielectric and tolerance it tolerates. Every other position - transistors,
   diodes, op-amps, regulators, logic, optocouplers, relays, MOSFETs, trimmers, sockets and connectors - carries an
   envelope (§2b): the electrical and mechanical properties the position actually depends on, so any part meeting it
   in the same footprint qualifies, whatever part number the circuit names. The owner, 2026-12-27: *"You should also
   cost-optimize active components like transistors and ICs. Those can amount to significant cost"*. On the h7 stack
   they are about 110 USD of the 217 USD order (op-amps 36.90, sockets 24.54, ICs 17.92, relay 13.17, MOSFETs 6.96,
   diodes and zener 10.62). A board states its operating conditions once.
2. **Suitable alternatives.** Any catalog part that meets a line's requirement is a candidate, whatever part number the
   circuit file names.
3. **Real order cost.** The tool picks among candidates on the cost of the order, with the existing bulk rule
   (`tools/bom/bulk.ts`) and the one-site rule.
4. **One site.** The order goes to one site; a line goes to the other only when the first sells no qualifying part.
   The parts list shows what splitting would have saved.
5. **Regular stock.** A part qualifies only if the site stocks it as a normal line and it is an active product.
   Upload files are written only after a live stock check against the buy quantity.
6. **General.** Roles, operating conditions and the selection rule are data and code that every circuit uses; nothing
   in `tools/` names a board, project or part.

## Non-goals

- A different footprint. A candidate must fit the board's footprint as laid out; a cheaper part that needs a new
  footprint is a layout change, outside this tool.
- Fully automatic discovery of candidates from supplier search results (approach A below).
- Optimising shipping cost; the one-site rule stands in for it.

## Anti-goals (failure even if it technically works)

- Accepting a part on supplier data the tool could not read: an unstated dielectric, tolerance, lead spacing or body
  size is a misfit, never a pass.
- A role chosen by whoever picks the parts. Roles are criteria; the project's invariant is that the producer of an
  artifact never authors its criteria (CLAUDE.md). A role is proposed with a reason and checked by a separate reviewer.
- A cheap part in an audio-path position that changes the sound (an X7R or Y5V in a filter or coupling position).
- An upload file that sends the owner hunting: a line short of stock, non-stocked, factory-order, last-time-buy or
  obsolete is never written silently.
- Moving the owner's judgement back onto him. He has said he cannot judge C0G against X7R; a role that is genuinely
  unclear comes to him as a plain-words question about what the circuit does, never as a part choice.

## Approaches

- **A. The tool does it all**: reads roles, queries both sites' search services, parses each result's listed specs,
  picks. Rejected: supplier spec data is patchy (Mouser often gives no machine-readable lead spacing or body size; a
  dielectric may be only in the description), so the tool would either refuse good parts or accept wrong ones
  silently, which the anti-goals forbid.
- **B. A helper finds candidates, the tool chooses. CHOSEN.** The tool derives each line's requirement from its role.
  The part researcher searches as it does now but for every qualifying part, cheapest first, and writes each into
  `parts/` with evidence. The tool picks among every fitting catalog entry by arithmetic. Searching and datasheet
  reading is the ambiguous work and gets an agent loop; choosing among known-good parts is understood and gets an
  algorithm (CONSTITUTION). The catalog becomes a reusable library across circuits.
- **C. A house parts library**: one standard set of commodity parts bought in bulk and used by default. Not chosen as
  the design, but B grows into it: a cheap part bought at 100 for one board is in the catalog for the next.

## The design

### 1. Operating conditions (per board)

A board's `bomConditions` (the existing per-board declaration, `tools/bom/conditions.ts`) gains its operating
conditions: an ambient temperature range and a statement that it is a low-voltage, low-power, indoor device where that
is so. Ratings already come from the rails. The conditions decide whether a temperature coefficient matters at all and
are quoted in BOM.md. Agent's call, pending the builder check: 0 to 40 degrees C ambient for the h7 stack.

### 2. Roles (per position)

A closed vocabulary of roles, each with its requirement, defined once in `tools/bom/`. Proposed set (the builder may
refine it; every role states what it protects):

| Role | Typical positions | Capacitor | Resistor |
| --- | --- | --- | --- |
| audio-precision | filter, EQ, gain-setting, oscillator timing in the audio path | C0G/NP0 or film; tolerance <= 5 % | <= 1 % |
| audio-coupling | coupling and DC blocking in the audio path | film, C0G, electrolytic or bipolar electrolytic; never class-2 ceramic (X7R, X5R, Y5V, Z5U) | <= 5 % |
| supply | decoupling, bulk, smoothing | any dielectric; tolerance <= 20 % (electrolytic as the footprint dictates) | n/a or <= 5 % |
| control | expression input, pull-ups, LED current, sensing, slow signals, debounce | any dielectric; <= 20 % | <= 5 % |
| precision-reference | voltage references, dividers whose ratio sets a threshold the circuit depends on | as audio-precision | <= 1 % |

Roles are declared beside the circuit, keyed by component id, each with a one-line reason: in the circuit's
`bomConditions` module for a frozen model (the h7 stack's `circuits/h7-seed-stack/bom/`), or by the circuit module for
an unfrozen one. A passive line with no role refuses, naming the component, the file to add it to and the vocabulary.
A role is proposed by a helper reading the circuit and checked by a reviewer that did not propose it; a position the
two cannot settle from the circuit goes to the owner in plain words.

**A role is a floor, not the whole requirement.** A position may also carry constraints of its own, each citing where
in the circuit or its design notes it comes from: a tighter tolerance, a narrower dielectric list, a voltage rating,
an ESR range, or a minimum effective capacitance at the rail's bias. The position's requirement is the intersection of
its role and its constraints. Two worked cases from the h7 stack, which the plan's tests must express:
`c_div_top_*` (110 pF) and `c_t_*` (160 pF) in `circuits/h7-seed-bench/blocks/audio-in.ts` are audio-precision but
cite analog.md section 6.4 for C0G at +/-2 % or tighter, so a 5 % C0G part fails them although it passes the role; and
`c_va_out` in `blocks/power.ts` cites the LM2940 datasheet (COUT >= 22 uF, ESR 100 mOhm to 1 ohm), which the supply
role alone does not carry. Where the model's comment already states a requirement, the role's reviewer checks that
the position's constraints carry it; a role looser than a requirement the circuit cites, with no constraint to
tighten it, is a review failure.

Lines group by their full requirement (role and constraints) as well as value and footprint, so two 100 nF positions
with different requirements are two lines. Two lines may still buy the same catalog part when it meets both, and the
order then buys it once (§5). The circuit's named part number stops being part of a passive line's key: for a passive
it is a suggestion, not a requirement. (The model's part numbers stay in the model; nothing frozen is edited.)

### 2b. Envelopes (every other position)

An envelope states, per position, what the circuit depends on, in two tiers:

- **Same device, another source.** The same device from another maker, grade or packaging (2N3904 from onsemi or
  Central; 1N4148 from any maker; SN74HC125N or CD74HC125E; H11L1M or H11L1 from another maker), confirmed by its
  datasheet to share the pinout and to meet or beat the named part on every parameter the envelope lists. A position
  whose envelope is "the named device" admits these and nothing else.
- **A different device.** Any part whose datasheet meets the envelope's parameters with the same pinout in the same
  footprint: for an op-amp, for example, supply range covering the rails, input and output swing the stage needs,
  gain-bandwidth, noise and input bias where the stage depends on them; for a regulator, output voltage and
  tolerance, dropout, current, and output-capacitor stability with the capacitor fitted; for a relay, coil voltage and
  current, contact form and rating; for a socket or connector, pitch, pin count, rows, and mating to the part it
  holds. A different device in an audio-path position also needs its effect on the stage checked by simulation where
  the repository has a model for both parts (`lib/sim/models/`), and the envelope says when it does not.

Envelopes are declared, reasoned and reviewed exactly as roles are (§2, and the review record of Settled 4), beside
the circuit, keyed by component id. Each listed parameter cites where in the circuit or its design notes the need
comes from. A position the proposer and reviewer cannot settle from the circuit goes to the owner in plain words. The
envelope supersedes the `substitutions` record (G382): an approved stand-in is a part that meets an envelope, so the
record and its code are deleted in the same plan, with the LM2940CT-12 case carried by the power board's regulator
envelope.

### 2c. Couplings (requirements of a pair)

Some requirements belong to two positions together, not to either alone: a regulator is stable only with an output
capacitor inside the capacitance and ESR window its datasheet states. A coupling names its positions, the check, and
its source (for the h7 power board: `u_va` with `c_va_out`, the selected regulator's stated output-capacitor window
against the selected capacitor's capacitance and ESR). Qualifying each member on its own proves nothing about the
pair. A coupling is checked against the final selected combination, whenever any member changes - including a swap of
the capacitor alone - and after every change the live stock check makes (§6). A value the check needs and the
evidence does not state (an unstated ESR, a regulator with no stated window) fails the coupling. Couplings are
declared and reviewed like roles and envelopes.

### 3. Specs and evidence

`Specs` (`tools/bom/catalog.ts`) gains `dielectric` (C0G, X7R, X5R, Y5V, Z5U, film, electrolytic, bipolar-electrolytic)
and, for capacitors where a coupling or constraint needs it, ESR, each with evidence. `tolerancePercent` exists and
becomes compared. `fit.ts` checks them against the position's full requirement (§2); an unstated one is a misfit.

### 4. Supplier status

`SupplierOffer` (`tools/suppliers/types.ts`) keeps each site's own stocking and lifecycle status, which the parsers
drop today (Digi-Key product status and its normally-stocking flag; Mouser lifecycle and availability text, e.g.
"Non-Stocked", factory lead time). The exact fields are confirmed against live responses by the builder, with
fixtures. A catalog source records the status seen and its date.

A source qualifies when its status is active and normally stocked. "Not recommended for new designs" qualifies only
when no active part fits the line, and BOM.md flags it. Non-stocked, factory-order, last-time-buy and obsolete never
qualify. A status the tool cannot read does not qualify.

### 5. Choosing

For each line, candidates are the catalog entries that fit (specs, full requirement, status). An **assignment** gives
every line of the order (the whole board set, for a set) one candidate. **An assignment's cost is what the existing
purchasing procedure would actually spend on it**: the same part chosen by several lines or several boards is summed
first (`tools/bom/set.ts`), then `planBuys` (`tools/bom/bulk.ts`) sets every buy quantity with its price breaks,
minimum order quantities, unit-price cap and order-wide overage cap, and the cost is the sum of the resulting buys.
There is one cost procedure, and the site choice, the split-order comparison and the stock fallback all use it.

The draft ranked each line at its own need and applied the bulk rule afterwards. That optimises a different thing: in
the PR review's counterexample (one line needing 10; A at 0.10 then 0.09 at 100, B at 0.11 then 0.005 at 100;
overage cap 20 %), need-first picks A for 1.00 USD while the purchasing rule would buy 100 of B for 0.50 USD. The
overage cap is order-wide and parts are shared across lines and boards, so the choice of one line changes the cost of
others.

**The search is a disclosed local search, not a guaranteed optimum** (agent's call: the exact problem couples every
line through the overage cap, and a search that is exact only for small orders would be two procedures). It starts from
each line's cheapest candidate at its need, then repeatedly applies the single move that lowers the assignment's cost
most, until none does. Moves are: change one line's pick; and move every line that a candidate qualifies for onto that
candidate (consolidation, which is what reaches a shared price break). Ties go to the part already marked `stock: true`
in the catalog, then by id. What it guarantees, and what BOM.md says: no single line change and no consolidation lowers
the order's cost. It does not claim the cheapest possible order among the catalog's candidates.

**The one-site rule.** For each site, a plan is built: every line takes candidates at that site where it has any, a
line with none there goes to the other site, and the search above runs on the whole plan (each site's order is costed
by the same procedure, the caps applying per supplier order as `bulk.ts` does today). The plans are compared by the
number of lines sent to the other site, then by total cost; so a site that covers every line is preferred over one
that does not, and between two sites that both do, the cheaper wins (agent's call, from the owner's *"Prefer keeping
the order at one site"*). BOM.md gains a section: the site chosen, each line sent to the other site and why, and what
the same search would save with every line free to go to either site.

Hand choices in `bom.json` stay possible as a pin (a chosen id with a required why) and are shown as such; a pinned
part must still fit.

### 6. Live stock at generation

Before writing upload files, the tool fetches live stock and status for every source it will write. A source short of
stock for its buy quantity, or no longer qualifying, is struck from the candidates and the whole plan of §5 is
recomputed - site choice, search, buy quantities and couplings (§2c) - then checked live again, until every source
written has the stock and status it needs. A line left with no candidate means no upload file is written, and the tool
names the line and why. (This settles the open item in the 2026-12-25 spec, "Left open after execution" (a).) A run with no
network says so loudly and writes no upload files; a skipped check never looks like a pass.

### 7. Candidates

`.claude/agents/part-researcher.md` changes from "research the model's part" to "for each line's requirement, find
every qualifying part at both sites, cheapest first, until the cheapest few are in the catalog", writing entries with
evidence for dielectric, tolerance, size, spacing and status. Reuse of an existing entry is still first.

## First use: the h7 Seed stack

Roles for every passive position on the six boards, with reasons and a review; candidates researched; the set
regenerated; the new set BOM.md compared with the current one (commit 8aa13eb6), line by line, with the saving and
every line whose part changed. Expected to catch: the 1 nF C0G on the expression input (C81, control role), the parts
Mouser showed with no stock on 2026-12-27 (1.5 MOhm R13/R22, 4.7 nF C87), and whichever part the owner found not
regularly stocked.

## Controls the plan's tests must include (from the PR 43 design review)

- The counterexample in §5: B is chosen, and the order costs 0.50 USD, not 1.00.
- A shared part: two lines with different requirements, each with a cheaper part of its own at its need, and one
  part meeting both whose combined quantity reaches a price break that makes the order cheaper; consolidation chooses
  it. The same across two boards of a set.
- Neither site covers every line: both primary-site plans are built and compared as §5 states.
- A stock shortfall at the live check recomputes the whole plan, and the BOM.md totals match the buys written.
- A 5 % C0G part is refused at `c_div_top_*` and `c_t_*` although the audio-precision role passes it.
- A capacitor of the right value outside the selected regulator's stated ESR window is refused at `c_va_out` although
  the supply role passes it, and changing only the capacitor reruns the coupling.

## Settled after the builder check (agent's calls unless marked)

1. **The pick is recorded, not recomputed silently.** A networked selection step (a `bom select` verb, `make select`)
   chooses and writes each pick into `bom.json` with "selected by rule" and the date; plain `make bom` stays offline,
   never writes `bom.json`, and reports when a cheaper qualifying part now exists in the catalog without changing
   anything. A price refresh or a new catalog entry therefore never changes a committed BOM.md or upload file by
   itself. A hand choice is a pin with a why, as in §5.
2. **Every board with a `bom.json` gets roles in this plan**: the six h7 boards, pt2399-core and
   transistor-preamp-staged. The boards in hand are the proving ground (CLAUDE.md), and keeping an old line format
   beside the new one would leave two patterns (supersede means delete). All eight are re-selected; their current
   choices are not carried over as pins, except where a reviewer finds a reason a current part must stay.
3. **The live check is the networked step, not `make check`.** `make select` (and an `order` step that refreshes
   status and stock for an order about to be placed) needs the network and credentials and writes the upload files
   with the date of the live check in BOM.md. `make check` stays offline: it re-derives BOM.md and the upload files
   from the recorded picks and compares by content, and it prints the date of the last live check.
4. **A role's review is checked by the tool.** A circuit's roles carry a review record bound to the sha256 of the
   roles they cover (as layout approvals are bound in `drafted/`): who reviewed, against which commit, and the
   reviewer's verdict file. `make bom` refuses roles whose bytes no longer match a review.
5. **Every bought position is covered**: resistors and capacitors by roles, everything else by envelopes (§2b). The
   first draft limited this to resistors and capacitors; the owner overruled it (Goal 1).
6. **Parts already held are out of scope (owner, 2026-12-27):** *"I don't want to worry about my parts on hand yet. We
   can add that to later versions. I want to focus on cost efficiency first."* No on-hand inventory record; every order
   is priced as if nothing is held, and the tie-break in §5 uses only the catalog's `stock: true` flag (docs/known-gaps.md
   G383).

## Left to the builder

- The exact role names and requirements, within the table's intent; adding a role is a deliberate edit with a test.
- The supplier status fields and their mapping, from live responses captured as fixtures.
- How `dielectric` evidence is quoted for a datasheet that states it only in the ordering code.
- Whether existing catalog entries are back-filled with `dielectric` and status in one pass or as boards need them.

## Left open (owner directives after approval)

- **Before layout, not after (G386).** The owner, 2026-12-27: *"Future designs should optimize parts for cost prior
  to pcb layout"*. This design takes the footprint as fixed because its first boards are already in fabrication
  (G385: *"you can't change the pcb layout. It's already in fabrication"*). For a board not yet laid out, selection
  should run first and be allowed to choose the footprint as well, which means letting candidates of different
  footprints compete for one position and handing the chosen footprint to layout. That is follow-on work, not part of
  this plan.
