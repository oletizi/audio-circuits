# The bench build packet: one printable document for the two off-board experiment circuits

**Status:** approved by the owner 2026-12-12, at revision 3 — *"ok, proceed"*.
Now at revision 4, which answers his owner question and is not a re-approval:
the change it makes is to print one more quotation of his, and he has not been
asked to approve it.
The plan is `docs/superpowers/plans/2026-12-12-bench-build-packet.md`.
**The one question this document put to the owner is answered**, 2026-12-12,
verbatim: *"looks good means approved"*. So the two pages the packet prints are
approved and he may build from them. It is recorded as `docs/known-gaps.md`
**G350** and in `docs/schematic/verdicts.md`, and the **OWNER** marking below is
kept with the answer beside it rather than deleted, because the question is why
the packet quotes his words instead of asserting a status. **No open owner
question remains in this document.**
**Nothing here is a verdict on a drawing.** The two pages this packet carries
are bound to the owner's recorded verdict in `docs/schematic/verdicts.md`; this
document does not restate, re-scope or re-derive it, and
`EVALUATING-DRAWINGS.md` §5 is why.

**Revision 2 answers a builder check.** Eight questions came back and every one
was re-measured here before being accepted. Two of them deleted work rather
than adding it, one corrected a mechanism this document had asserted without
measuring, and one is the owner question above. The measurements are inline
where they changed something.

**Revision 3 answers an external review of revision 2** (PR #35, 2026-12-12,
against `6ceab9ca`). Four findings; all four were re-measured here before being
accepted, and all four were sound. **Two of them were checks this document had
specified that could not fail** — the cover's hash comparison was circular, and
the parts-table test ran in one direction only — which is the family this
repository catalogues in `docs/schematic/false-greens.md` and the family the
previous plan found nine times. **One is a wrong physical endpoint that would
have reached the printed page**: this document named the PT2399's U1 pin 6 as
where the drive's output attaches, and the board's own external header is J1
pin 3. The measurements are inline where they changed something. **None of the
four needed an owner answer** — all are mechanism — so the one owner question
below was the only one.

**Revision 4 records the owner's answer to that question** (2026-12-12, *"looks
good means approved"*) and makes the one change it implies: **the cover prints
both of his recorded lines instead of one.** It changes nothing else — no task,
no interface, no check is relaxed — and it pins a hazard the second line
creates, because the entry in `verdicts.md` now holds two quoted phrases of
which one contains the other as a prefix. See "The cover".

## Intent, and why now

The owner asked, 2026-12-11:

> *"i don't need a breadboard layout. I need a packet with the schematics, bom,
> and build steps and test procedures I can print on us letter paper on my laser
> printer and bring to my bench to aid assembly"*

Everything that packet is made of exists and none of it is in one printable
place. The two circuits have pages under `drafted/` carrying his verdict, a
model carrying real pin numbers, and a hand-authored bench procedure each under
`docs/<circuit>/BENCH.md`. What is missing is the assembly: a document he can
print, carry, and tick off.

**The need is paper at a bench, which is the whole design constraint.** A thing
read at a bench is read beside a half-built breadboard with both hands busy. It
gets printed once and used for hours, so it cannot require a screen to resolve
an ambiguity, and anything on it that drifts out of agreement with the model is
worse than absent, because he will believe it.

## Goals

1. **One PDF, US Letter, from one command.** The owner, 2026-10-30, on the board
   guide: *"merge them. I want a single printable document"*. That ruling was
   about a board's packet and it is the same requirement here, so this packet is
   one document for both circuits, not one per circuit and not a directory of
   files to print in order.
2. **Build steps in stuffing order, with a tick box per step**, naming parts by
   designator and nodes by designator and physical pin number.
3. **The hookup between the two circuits and to the core board**, which is the
   one thing neither circuit's own page shows.
4. **The two bench procedures, with their blank recording tables**, so readings
   are written on the same paper as the steps that produced them — including
   their parts tables and their physical cautions, which they already carry.
5. **Both schematic pages in the same document**, exported from the committed
   sheets by the pinned `kicad-cli`, at the size it exports them, with nothing
   scaled.
6. **Every node in the packet derived from the model**, so the packet and the
   page he approved cannot disagree.

## Non-goals

- **No breadboard layout.** His words: *"i don't need a breadboard layout."* No
  row or hole assignments, no physical placement, no part outlines, **and no
  wiring topology** — see "How a node is printed", where this does real work.
- **No sourcing BOM.** No MPNs, no suppliers, no order codes, and no path
  through `bom.json` or the `parts/` catalog. His own 2026-10-21 ruling: *"a
  fully specified BOM isn't needed for schematics, stripboard layout, and, in
  many cases, tht pcbs"*, because a fully specified BOM is a property of whoever
  **sources and places** the parts. He sources these from his own drawer.
  `docs/known-gaps.md` **G245** records the gate this would otherwise re-erect.
- **No second parts list.** Revision 1 had the packet generate one from the
  model. **It was going to print two parts lists a few pages apart** — see
  "The parts list is already written", which is where that work went.
- **No `boards/` entry for either circuit.** The off-board experiments spec
  makes this a non-goal — *"No stripboard or perfboard layout, and no `boards/`
  entry. That is what graduation adds"* — and it stays one.
- **No change to `tools/guide/`.** That directory produces the operator's real
  board packets. This work reads from it and does not edit it.
- **No re-draft, and no change to any committed sheet, `.kicad_pro`, or sheet
  sha256.** Revision 1 wrote "no re-render", which was imprecise in a way that
  mattered: the packet **does** re-export each sheet to PDF at build time. See
  "Why the pages are re-exported". What is forbidden is altering the drawing, or
  moving bytes the owner's verdict is bound to.

## Anti-goals

These would make the work a failure even if it produced a printable PDF.

- **A second copy of anything the `BENCH.md` files already carry.** They are the
  authored source. A packet that transcribes or re-derives their content gives
  the bench two documents that can disagree, and the one on paper is the one he
  will act on.
- **Hand-typed wiring.** A node list typed into prose is a transcription with a
  date on it. `CLAUDE.md` is explicit that a measurement belongs in a tool that
  re-runs it, and this branch spent a plan on the consequences of prose that
  outlived its subject.
- **An invented wiring topology.** Printing a 12-pin ground as pin-to-pin pairs
  requires choosing daisy chain, star or rail. That choice is placement, it is
  his at the bench, and a packet that makes it silently has overstepped the
  first non-goal while looking helpful.
- **A build step whose coverage is not checked.** A step list that silently
  omits a part builds the wrong circuit with every test green. The eighth of the
  nine unfalsifiable assertions found on the previous plan was a ports test that
  permitted audio in and out to be swapped, with everything green. Coverage here
  is asserted, with controls that fail.
- **An agent verdict on the packet.** Whether the packet aids assembly is his
  finding at a bench. Nothing in the generated document, this design, or the
  commit message may call it readable, clear, or ready.

## Constraints

- **`EVALUATING-DRAWINGS.md` binds**, §5 in particular: the packet quotes the
  owner's recorded words verbatim with their dates and claims nothing beyond
  them. No status is derived. **Since revision 4 there are two such lines** — the
  verdict and his *"looks good means approved"* — and that both are his is
  exactly why printing both breaks nothing here.
- **US Letter.** He has no A4 printer, and the guide's print path already
  targets it.
- **The build pages print portrait and both schematic pages are US Letter
  landscape**, measured with the repo's own `defaultPdfPageSizes`. **This needs
  no notice, and revision 1 was wrong to specify one.** `samePaper` in
  `tools/guide/paper.ts` is deliberately orientation-blind and says why: *"a
  landscape US Letter page and a portrait US Letter page come off the same tray,
  and a document that mixes them prints at full size."* So `schematicPaperNotice`
  correctly emits nothing here, and a new orientation-keyed notice would be the
  false alarm `schematic-notice.ts` argues against — *"a notice printed on a
  document that prints fine would be the false alarm that devalues it everywhere
  it is true."* Two sheets come out rotated; nothing is clipped or scaled.
- **The toolchain is present on this machine, verified 2026-12-12:** the repo's
  own resolver returns Chrome at `/Applications/Google Chrome.app/Contents/MacOS/Google Chrome`
  and qpdf 12.3.2 at `/opt/homebrew/bin/qpdf`; `kicad-cli` is pinned at 10.0.5
  in `draughting/tools.lock.json`. All three are resolved the way `kicad-cli`
  already is and all three refuse by name when missing.
- **`qpdf` exits 3 on success with warnings**, and `tools/guide/merge-pdf.ts`
  refuses that, on the reasoning that a warning means a malformed input. That
  refusal is inherited, not relaxed.
- **Chrome exits 0 when it prints nothing.** `docs/research/2026-10-30-single-document-packet.md`
  records the measurement. Page counts are read back from the printed PDF and
  checked, never assumed from a zero exit.
- **`modelParts` cannot be used.** It throws on any component without a
  footprint, and the pots, the switches and the LFO's timing capacitors
  deliberately have none — panel parts on flying leads, and *"which can fits is
  chosen at the bench, from what is in the drawer."* The packet reaches pin
  numbers through the drawing seam instead.
- **No `#` inside a bash heredoc**, no `sed` for writes, no git hooks, no AI
  attribution in commit messages.

## Approaches

Three were considered; the owner picked the first on 2026-12-11.

**(a) A circuit-keyed packet reusing the guide's printing spine. CHOSEN.** A new
`tools/bench-packet/` borrows `guide-page.ts`'s style, tick boxes and table
helpers, `print-pdf.ts`, `merge-pdf.ts`'s read-and-verify helpers, and
`schematic-export.ts`, but keys off a circuit rather than a board. Nodes derive
from the model. Procedures render from the existing `BENCH.md`. Trades the most
work for the only version that cannot drift from the model and satisfies the
one-document ruling.

**(b) Make the two circuits boards** — a `perfboard.json` and a one-line
Makefile each, after which `make guide` and `make bom` work untouched. Cheapest
by a wide margin. **Rejected:** the spec makes "no `boards/` entry" an explicit
non-goal, the board guide is built around a stripboard layout and a mirrored
copper-side image that do not exist for a breadboard, and it would add two
entries to every board-enumerating sweep in the repository.

**(c) A hand-written `BUILD.md` per circuit through a generic markdown-to-PDF.**
Fastest to paper. **Rejected:** hand-typed wiring is the staleness defect this
branch kept finding, and it loses the schematic at exported size.

## The design

### Where things live

```
circuits/cmos-chaos-lfo/cmos-chaos-lfo.packet.ts        BUILD_STAGES for the LFO
circuits/vco-current-drive/vco-current-drive.packet.ts  BUILD_STAGES for the drive
tools/bench-packet/stages.ts       stage -> rendered steps, from the intent
tools/bench-packet/hookup.ts       the inter-circuit and core-board section
tools/bench-packet/markdown.ts     the BENCH.md subset renderer
tools/bench-packet/concat-pdf.ts   N-part concatenation with read-back checks
tools/bench-packet/packet.ts       assembles and writes build/packet/
tools/bench-packet/packet-cli.ts   the entry point make calls
build/packet/                      git-ignored output (build/* already is)
```

`<name>.packet.ts` sits beside `<name>.drawing.ts` on purpose: both are
per-circuit declarations of something the model does not hold, and the existing
file is the naming precedent.

### How a node is printed, and why not as a connection

Revision 1 said a stage renders "a tick box per connection — each connection
naming both ends as designator and pin", assigned to "the stage where the later
of its two ends is fitted". **Measured, that rule does not survive contact with
either circuit:**

| | LFO | drive |
| --- | --- | --- |
| nets | 17 | 14 |
| of those, exactly two pins | 8 | 5 |
| largest net | `GND`, 12 pins | `GND`, 11 pins |
| pin endpoints on nets | 58 | 49 |

A 12-pin ground has no "both ends". Printing it as pairs means choosing daisy
chain, star or rail — placement, and his. And `OSC_A_T` contains `RV1.2 RV1.3`,
a rheostat's own wiper-to-end strap, which is not a connection between two parts
at all.

**So the unit is the NET, not the connection.** Each net prints as one row: its
name, every pin on it as designator and pin number, and one tick box. The row
says *these pins are one node*; how they are joined is not stated, because that
is the non-goal. That is 17 + 14 = 31 rows rather than 107 pin boxes, and it is
the only form that carries the whole circuit without inventing a topology.

**The stage rule generalises correctly:** a net is printed in the stage where
the last of its pins' parts is fitted, so no step asks for a node whose parts
are not all in yet.

**A `noConnect` pin gets its own "leave open" box.** The LFO's intent carries
`noConnect: ["U1.10", "U1.12", "U1.8"]` — three unused inverter outputs that
`BENCH.md` says to leave open and that the model marks NC because tying a CMOS
output shorts a driver. They are on no net, so a coverage rule written over nets
alone would leave all three in no stage with nothing noticing. Coverage is
therefore over **nets' pins ∪ `noConnect`**.

### Build stages

Stuffing order is a judgement, so it is declared, not inferred:

```ts
export interface BuildStage {
  readonly title: string            // "Fit U1 and its supply"
  readonly refs: readonly string[]  // designators this stage adds
  readonly note?: string            // a physical caution, printed with the stage
}
export const BUILD_STAGES: readonly BuildStage[] = [ ... ]
```

A stage renders as a heading, its note, a tick box per part fitted, then the net
rows that complete in it.

**Coverage is asserted and the assertion has controls.** A test requires the
stages' refs to be exactly the circuit's `DESIGNATORS` values with no repeats
and nothing missing, and the rendered rows to cover exactly the intent's net
pins plus its `noConnect` pins. Controls: dropping one ref from a stage must
fail; adding a ref the model does not have must fail; dropping a `noConnect` pin
must fail. Without those runs the coverage test is the shape this project has
learned to distrust.

### The hookup section, and a correction

**Revision 1 said `CV_OUT` "is the wire from the LFO to the drive" and that the
packet must carry the full intent to get it. The first half is false, and it was
asserted without being measured.** Measured: LFO `CV_OUT` has exactly one pin,
`SW2.2`; drive `CV_IN` has exactly one pin, `RV5.3`. **Neither intent links
them** — they are differently-named one-pin nets in two separate models, and
carrying them tells a builder nothing about where the wire goes. Recorded as a
correction rather than edited away, because asserting a mechanism instead of
measuring it is the defect the previous plan found nine times.

The binding does exist, in `circuits/vco-current-drive/rig-pt2399-core.ts`,
which composes all three blocks and declares exactly it. Measured from
`rigPt2399Core()` — 64 components, 45 nets — the four nets that cross a block
boundary carry these pins:

| rig net | pins | measured pin set |
| --- | --- | --- |
| `CV` | 2 | `lfo_shape_select:2`, `drive_depth_pot:cw` |
| `VCO` | 4 | `drive_fixed_delay_resistor:a`, `drive_collector_blocking_diode:anode`, **`core_power_signal_header:3`**, **`core_delay_ic:6`** |
| `+5V` | 10 | 8 in the two experiment blocks, plus **`core_power_signal_header:1`** and `core_delay_ic:1` |
| `GND` | 34 | 32 in the two experiment blocks, plus **`core_power_signal_header:2`** and `core_delay_ic:3`, `core_delay_ic:4` |

**AND THAT TABLE IS WHY A HOOKUP ROW MAY NOT BE A NET WALK, WHICH IS REVISION
2'S REMAINING ERROR OF THE SAME KIND.** Revision 2 wrote the VCO row as *"drive
`vco_drive` ↔ core `vco`, the core's U1 pin 6"*. `core_delay_ic:6` **is** on that
net, so the claim is electrically true and would survive any netlist check — and
it is the wrong place to attach a wire. It is a pin on the PT2399's DIP body in a
socket on his fabricated board. The place the board provides is
`core_power_signal_header` pin 3, which is **J1 pin 3**, and the core model says
so about itself: *"The external header"*, and *"Ports: every net that leaves the
board. Five, which is J1's pin count."* Both pins are on one net and nothing in a
net walk distinguishes them, so **selecting by net and taking a pin would have
printed a solder joint on an IC leg as the instruction.** Found by the external
review, not here.

So the rule is **select the part, then read its pins** — never walk the net and
pick:

- `hookup.ts` resolves the external endpoints by **designator**, taking
  `core_power_signal_header` out of `rigPt2399Core()` by id and reading its pin
  numbers off the model. A missing or renamed header is a refusal naming it, not
  a fallback to another pin on the same net.
- The three rows that reach the core board are therefore **J1 pin 1 (+5 V), J1
  pin 2 (GND) and J1 pin 3 (VCO)**, each printed as the designator and pin
  number, with the PT2399 pin it is the same net as named in the row's note
  rather than in its instruction. Both `BENCH.md` files already send him to J1
  for the rail.
- `CV` has exactly two pins and no core-board end, so it prints as measured.

**The assertion over this section is an exact set comparison, circuit-qualified,
and it has a swap control.** A test asserts that each of the four rig nets'
printed endpoint groups equals the measured set above exactly — not that the
pins are present, and not a count. Pin presence and pin counts both survive two
connections being exchanged, which is precisely the defect the previous plan's
eighth finding was: a ports test that allowed the audio input and output to be
swapped with every test green. **So one control swaps two endpoints between two
of these rows while preserving every count, and it must fail.** A second control
drops the header from the rig and requires the refusal by name.

**The coverage assertion admits the hookup section's pins as covered there
rather than by a stage**, and a test asserts each appears there — otherwise a
one-pin net is exactly what falls through both. **Within a stage, coverage is
also an exact per-net pin-set comparison rather than a presence test, and
`noConnect` rows are compared as their own set**, for the same reason: a set
equality can fail on a swap and a presence check cannot.

### The parts list is already written

The builder check found that both `BENCH.md` files already carry a hand-typed
Designator / Part / Notes table, **and that both already carry the R13
designator-collision warning in full**, the LFO the film-capacitor requirement
with its blank dielectric table, and the drive the C11 non-polarized warning
with its own blank table. Revision 1 would have printed a model-derived parts
list on the cover and a second hand-typed one a few pages later, with each
caution twice — against its own anti-goal.

**So the packet generates no parts list.** The rendered `BENCH.md` parts section
is the parts list, and the cover carries none of those cautions.

That leaves the hand-typed tables able to drift from the model, which is a real
exposure and gets the project's own remedy: **a test, not a second rendering.**
`tests/circuits/bench-parts-tables.test.ts` parses the Designator / Part tables
out of both committed `BENCH.md` files. I checked by hand that they agree today,
so this pins agreement rather than fixing a defect.

**Revision 2 specified that test in one direction only, and the external review
is right that it could not fail on the thing most likely to go wrong.** It said
*"every designator exists in the circuit's `DESIGNATORS` and every stated value
equals the model's"* — table to model. **Delete a whole row and every remaining
designator and value is still valid, so the test passes while the printed parts
list is short a part.** A missing row is also the more likely drift of the two,
because the way these tables go stale is a part being added to the model.

So the comparison runs **both ways and over expanded sets**:

- Every designator in the table resolves in `DESIGNATORS` and its value equals
  the model's.
- **Every designator in `DESIGNATORS` appears in the table**, after grouped rows
  are expanded. Control: deleting one grouped row must fail, and the failure
  must name the designators that went with it.
- **No designator appears twice** across the expanded set. A duplicate is how a
  part gets two stated values with both halves passing a one-way check.

**Expansion is where this gets sharp, because both grouped forms are in use.**
Measured in the two committed files: `R1, R2, R3` against a single `10K`, and
`C1, C2, C3` against `10u, 100n, 10n` — one value shared by three parts, and
three values paired positionally with three parts, in the same table. Also
present: `R4, R12, R13` / `4M7`, `C4, C5` / `10u`, `C6, C7` / `10u, 100n`,
`SW1, SW2` / `SP3T, SPDT`, and `RV1, RV2, RV3` / `500K linear, wired as
rheostats` — which is three designators against a value phrase that contains a
comma and is **not** positional.

The parser decides by count — one value item means shared, N items for N
designators means positional — and **refuses, naming the line, on any other
count.** The residual hazard is stated rather than hidden: a shared phrase that
happens to carry exactly N−1 commas would be read as positional and would pair
the wrong value with the wrong part. **So the test's fixtures include every
grouped row above verbatim and assert the pairing each produces**, which means a
mis-pairing of the tables as they stand today fails rather than passing quietly.

### Why the pages are re-exported

The committed `drafted/*/*/*.pdf` files are **not bound to their sheets by
anything.** `tests/circuits/drafted-render-binding.test.ts` enumerates only
`h7-module` and `h7-pedal`; no test names either bench PDF; and each `RECORD.md`
says in its own words that the page is in no test and in no `make check` arm,
and that the failure is silent. A packet that printed those bytes while its cover
quoted the sheet's sha256 and the owner's verdict would assert a binding nothing
establishes.

So `make bench-packet` exports each PDF from the committed `.kicad_sch` with the
pinned `kicad-cli`, which is what `make guide` does on every run. The binding
becomes real, and the cover can name the exporting version truthfully — revision
1 specified the cover carry "the `kicad-cli` version that exported the PDF",
which **is recorded nowhere** for the committed files, not in either `RECORD.md`
nor in the PDFs' own metadata.

A pre-existing gap this does not close: the two pages are still in no automated
arm. Adding them to `drafted-render-binding.test.ts`'s `PROJECTS` would close it
and is **not in this design's scope** — it is a separate change the owner should
get on its own terms, and it is already on his open-items list.

### The two figures the procedure sends him off the page for

Most figures in the drive's `BENCH.md` are inline — 2.4920 V, 1123.8 ms, 21.2K,
1188 Ω. Two are not: it tells him to compare 21.2K against "the datasheet note
5's floor (`noteFiveFloorOhms()`) and the recommended minimum
(`recommendedMinOhms()`)" with no number beside either, so the paper would ask
him to compare against figures that are not on it — against the constraint that
the packet cannot require a screen.

Resolved in the authored source rather than in the renderer: **`BENCH.md` is
amended to print the two numbers inline with their attribution, the way it
already does for its other figures.** Resolved and recorded here: they are
**1000 Ω** and **9200 Ω**. `markdown.ts` stays a pure renderer; the alternative
would couple a production tool to a module under `tests/` and start the packet
editing prose.

### The procedures

`markdown.ts` renders a closed subset, measured from what the two files actually
use: `h1`, `h2`, paragraphs, tables, ordered lists with lazy continuation lines,
bullets, bold, and inline code. Neither file contains a fenced code block, link,
image, raw HTML, blockquote or italic.

**It refuses, by name and with the line number, on any construct it does not
handle** — it never drops one. A renderer that silently skips an unsupported
line is how a bench procedure loses a step, and a skipped check must never look
like a passing one. A test renders both committed files and asserts no refusal;
further tests assert the refusal fires on each unsupported construct.

Blank table cells get print height from the stylesheet, since their purpose is
to be written in with a pen.

### Why the packet is concatenated rather than inserted

`tools/guide/merge-pdf.ts` inserts one schematic at the module constant
`SCHEMATIC_PAGE = 2`. Two schematics at two places would mean changing that
shared code, which produces the operator's real board packets, and would mean
knowing which printed page each section ends on — a fact only Chrome's
pagination decides.

So the packet is printed as **three HTML parts** and concatenated with the two
exported schematic PDFs between them:

```
front.html   cover: what this is, what it is bound to, contents, the hookup section
lfo.html     LFO parts table and cautions, then build stages, then the rest of
             the LFO bench procedure
             -> cmos-chaos-lfo.pdf   (exported at build time)
drive.html   drive parts table and cautions, then build stages, then the rest of
             the drive bench procedure
             -> vco-current-drive.pdf (exported at build time)
```

Every insertion point is a document boundary, so no page arithmetic is needed
and nothing in `tools/guide/` changes.

### Two ordering rules, and why the order is a safety property here

**Revision 2 put each circuit's build stages ahead of its whole `BENCH.md`, and
that printed every physical caution after the assembly it governs.** The LFO's
film-capacitor requirement for C1–C5, the R13 designator-collision warning, and
the drive's C11-must-not-be-polarized caution all live in the procedures. A
builder working the packet in page order would have fitted those parts several
pages before reading the constraint on them. So each circuit's part renders its
`BENCH.md` **parts table and physical cautions first**, then the fit steps, then
the rest of the procedure.

That means `markdown.ts` renders a `BENCH.md` in two slices at named headings
rather than whole. **It refuses, naming the heading, if a declared heading is
absent** — a retitled section must stop the build rather than silently relocate
a caution to the back of the packet. A test asserts each caution's text appears
ahead of the first fit step in both rendered parts, which is a check that fails
if either slice point moves.

**And the VCO jumper carries a sequencing instruction, because the hookup
section is printed before either build section.** The drive's procedure opens
with *"V6 unloaded. Power on with the circuit disconnected from pin 6"* and then
steps resistors from pin 6 to ground, stating *"No source is connected: the pin
is only loaded, never driven."* A builder who made every hookup connection on
the cover and then followed the drive procedure in page order would have Q1, D2
and R10 sitting in parallel with each measurement load — **so every row of that
table would be wrong, and nothing in the packet would say so.** The J1 pin 3 row
therefore prints as the last connection to make, marked as deferred until the
drive procedure calls for it, with its own tick box there rather than on the
cover. Revision 2 would have printed it as one hookup row among five.

### What the concatenation checks

`concat-pdf.ts` reuses `defaultPdfPageCount` and `defaultPdfPageSizes`
unchanged — both read-only — and refuses unless the output's page count is the
sum of its inputs' and every output page's size equals its source page's, naming
which input page was resized.

**That pair of checks cannot tell the two schematics apart, which revision 2
missed.** Measured: both exported pages are one page of 792 × 612 pt (279.4 ×
215.9 mm, US Letter landscape), byte sizes 82,930 and 80,855. **Identical page
count and identical dimensions, so swapping them, or inserting one twice, passes
both checks.** The circuit on the page is the only thing that differs, and
neither check looks at it.

So the concatenation additionally asserts **page identity in order**: the
extracted content stream of each inserted schematic page hashes equal to that of
the freshly exported source file it came from, in the declared sequence. Control:
exchanging the two inputs must fail, and so must inserting one of them twice.
The merged document is never the only reading of itself.

### The cover

Page one carries what the packet is and what it is bound to: the identities the
verdict is recorded against, the `kicad-cli` version that exported the pages in
this run, and the owner's recorded verdict quoted verbatim with its date. It
carries **no status for either page beyond that quotation** — `verdicts.md` is
the authority, and an agent may not derive one. It carries no parts cautions,
because the procedures carry them.

**REVISION 4: THE COVER CARRIES TWO OF HIS LINES, NOT ONE, BECAUSE THERE ARE NOW
TWO.** He answered this document's owner question on 2026-12-12 with *"looks
good means approved"*, and `verdicts.md` records that line in the same entry as
the verdict. **Both are quotations of his and neither is derived**, so the rule
above is unchanged: the cover prints *"looks good"* (2026-12-11) and *"looks good
means approved"* (2026-12-12), each with its date, and still asserts no status
word of its own. Printing the first alone would be true and would leave the page
you build from silent about the one thing that authorises building from it.

**AND THE SECOND LINE MADE THE PARSE AMBIGUOUS, which is a hazard this design
created for itself and must therefore pin.** The entry in `verdicts.md` now
contains two quoted phrases, one of which *contains the other as a prefix*. A
parser that searched the entry for a quoted phrase near a date could return
either, silently, and both readings look right. So each of the two quotations is
parsed from **its own named line** — the verdict from the `Verdict, verbatim`
line, the approval from the line that records his answer — and the parse refuses
if either line is absent or appears more than once, rather than falling back to a
search. A later edit to that entry must then break the build loudly instead of
changing what the cover prints.

**Revision 2's binding check was circular and could not fail.** It said *"the
cover's hashes must equal the committed sheets"*, and the cover's hashes are
computed from those same sheets in the same run. **It would have read green on
an edited sheet, pairing new bytes with the old quotation — which is the one
thing the cover exists to prevent.**

The non-circular binding is against the record. `docs/schematic/verdicts.md`
binds that verdict to **four** identities, not two, and revision 2 named two:

| file | sha256 recorded in `verdicts.md` |
| --- | --- |
| `drafted/cmos-chaos-lfo/cmos-chaos-lfo/cmos-chaos-lfo.kicad_sch` | `f04f6f23…14b2b808` |
| `drafted/cmos-chaos-lfo/cmos-chaos-lfo/cmos-chaos-lfo.kicad_pro` | `7011de24…620b6dfa9` |
| `drafted/vco-current-drive/vco-current-drive/vco-current-drive.kicad_sch` | `d6a7171a…6c06ac60b96` |
| `drafted/vco-current-drive/vco-current-drive/vco-current-drive.kicad_pro` | `b072128b…2910cdafdd` |

So: **the cover quotes the verdict only if all four files on disk still hash to
the four values parsed out of `verdicts.md`.** Any mismatch is a refusal naming
the file and both hashes, and the packet is not written. A changed `.kicad_pro`
fails it too, although the PDF would still export cleanly — the project file
carries the ERC exclusions the page was reviewed under, which is why the record
binds it. Controls: a doctored byte in any one of the four must fail, and a
doctored expectation in the parsed record must fail.

**And the cover states that the packet has two sources, because it does and
nothing yet compares them.** The build stages and net rows are derived from the
model through `intentFromNetwork`; the printed schematic is the committed sheet's
own export. A shared intent constructor does not make them agree — it cannot
see a later edit to either side. The comparison that would settle it is
`drafted-render-binding.test.ts`, which this design has already put out of scope
and which is on the owner's open-items list. **Until that exists the two are
labelled as separate sources on the cover rather than presented as one derived
document.** Claiming agreement without the comparison is the stale-cause failure
`CLAUDE.md` names: worse than claiming nothing.

### The command

`make bench-packet` at the repository root, writing `build/packet/`. Root-level
because these are not boards: `make/board.mk`'s verbs resolve a board from
`$(CURDIR)` and require a `perfboard.json`, the same reason `make draw` could not
be used as-is. There is no `CIRCUIT=` variable — the owner: *"I hate using
environment variables"* (`docs/known-gaps.md` G308) — so the target builds both
circuits, which is also the only form the one-document goal permits.

### What is checked

| check | how it could fail |
| --- | --- |
| stage coverage | a ref, net pin or `noConnect` pin in the model and in no stage |
| coverage is set equality, per net | two pins exchanged between two nets, with every count preserved, must fail |
| `noConnect` compared as its own set | a `noConnect` pin printed as a net pin, or dropped, must fail |
| coverage controls | dropping a ref, dropping a `noConnect` pin, or adding an unknown ref must each fail |
| hookup endpoint groups | each of the four rig nets' printed endpoints must equal its measured pin set exactly |
| hookup names J1, not the net | the external rows must resolve from `core_power_signal_header` by designator; a renamed header refuses by name |
| hookup swap control | exchanging two endpoints across two hookup rows must fail |
| parts tables agree, both ways | a `BENCH.md` value differing from the model, **and** a `DESIGNATORS` entry absent from the table |
| no duplicate designator | one part stated twice, with two values, must fail |
| grouped-row pairing | every grouped row in the two files, asserted verbatim against the pairing it yields |
| parts controls | a doctored value, and a deleted grouped row, must each fail |
| markdown refusal | an unsupported construct must throw, naming the line |
| slice headings present | a renamed parts or caution heading must refuse, naming it |
| cautions precede assembly | any physical caution rendering after the first fit step is a failure |
| both procedures render | either `BENCH.md` raising a refusal is a failure |
| verdict binding, four files | both sheets and both `.kicad_pro` must hash to the values parsed from `verdicts.md`, or no packet |
| binding controls | a doctored byte in any of the four, and a doctored parsed expectation, must each fail |
| two quotations, two anchored lines | the verdict and the approval each parse from their own named line; an absent or duplicated line is refused, named |
| the cover derives nothing | no status word of the packet's own, and `approv` nowhere outside his quoted line |
| page count | output pages must equal the sum of the parts' |
| page sizes | any page resized by the concatenation is refused, named |
| page identity, in order | each inserted schematic page must hash equal to its source export; swapping the two, or inserting one twice, must fail |
| determinism | two runs produce byte-identical HTML |

**One step in that list is not a test and is not automatable, and it is the one
this project says most often.** *"Look at the output, not only the tests. Render
it, print it, read it."* So the packet is **printed on the laser printer and read
on paper before it is offered as finished**, specifically for net rows and blank
recording tables clipped at a page edge or a column boundary — which is how the
one artifact meant to summarise a research pass turned out to be unreadable with
six reviewers and a controller having read it as source. No check in the table
above can see a clipped column.

## OWNER QUESTION — ANSWERED 2026-12-12: *"looks good"* is approval

This packet exists to be printed and built from, and that is a use of the two
pages that only he can authorise. The question was whether *"looks good"*
carries what *"serviceable"* carried on 2026-10-29 — approval sufficient to
print and build from — and whether the verdict still stands given that the eight
region crops went out **after** it.

**His answer, verbatim:** *"looks good means approved"*. He said it after the
crops had gone out and did not withdraw the verdict. Recorded as
`docs/known-gaps.md` **G350** and in the entry in `docs/schematic/verdicts.md`.
**So both pages are approved and he may build from the printed packet.**

**What does not change in this design.** The packet still quotes his words and
claims nothing beyond them — nothing in it depended on the answer, and his
answer is not a licence to assert a status in his place. **And it is one more
phrase in the set he has named, not a test an agent may run on the next one**:
`EVALUATING-DRAWINGS.md` §5 is unamended, the 2026-10-29 *"do not generalize
this into a dumb rule"* parenthesis binds, and `verdicts.md` is still explicit
that an agent weighing whether some new wording amounts to approval has its
answer already.

## What is left to the builder

- The stage division: how many stages, where each boundary falls, and the
  wording of each note. The declaration's shape is fixed above; the content is a
  judgement, and the coverage test is what keeps a judgement from losing a part.
- The print stylesheet's specifics — cell heights for hand-written entries,
  where page breaks fall within a section — within US Letter and the existing
  `guide-page.ts` style it extends.
- How the net rows are laid out on the page, given some carry twelve pins.
- The exact wording on the cover, except the verdict quotation, which is verbatim
  from `verdicts.md` and may not be paraphrased.
- The output filename under `build/packet/`.

## What this design does not settle

- **Whether the packet aids assembly.** That is a bench finding and it is his.
  The first build is the measurement.
- **Whether the two pages should join `drafted-render-binding.test.ts`.** Out of
  scope here, and already on his open-items list. **The external review gave
  that open item a consequence it did not have before:** it is the only thing
  that would make the packet's two sources — the model the net rows come from,
  and the committed sheet the printed page comes from — demonstrably the same
  circuit. Until it exists the cover says they are two sources. Worth weighing
  when he decides that item, rather than being decided here.
- **Whether `BENCH.md` should eventually be generated from the same declaration
  that drives the packet.** Today it is hand-authored prose with attributed
  figures, and rendering it is what keeps one copy. If the two ever disagree in
  structure, that is the moment to revisit.
- **`docs/vco-current-drive/BENCH.md:64` and the hookup table on the printed
  page name different attach points.** Line 64 reads: *"`vco_drive` goes to the
  PT2399's pin 6 and `cv_in` takes the control voltage."* The packet's hookup row
  and the step 3 at line 103 both say `J1 pin 3, on the core board's external
  header`, and `tools/bench-packet/hookup.ts:6` records why: naming the IC pin
  would instruct a solder joint on a DIP leg. In page order the builder reads
  line 64 roughly three pages before the instruction that corrects it. The two
  agree electrically (J1 pin 3 is on the VCO net) and differ as instructions. The
  available fix is a one-line amendment to line 64 in the style of the sanctioned
  Task 7 edit. It changes his prose, so it is his to decide.
- **`docs/vco-current-drive/BENCH.md:89-90` and step 3.** The lead-in reads:
  *"Nothing is forced into pin 6 at any step. Only the resistors-to-ground load
  below ever touches it from outside, and the circuit's own Q1 pulls current out
  of it through D2."* Step 3 now attaches `vco_drive` to pin 6. There are two
  readings. Clause two already names the drive's own Q1, so the sentence holds if
  "from outside" means outside the drive. If "from outside" means outside the
  core board, step 3 contradicts "only". The sentence was written when no step
  attached the drive, and step 1 still says *"with the circuit disconnected from
  pin 6"*. Resolving it means rewording his sentence or restructuring his
  section, and neither is derivable from the file. It is his to decide.
