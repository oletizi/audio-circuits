# The bench build packet: one printable document for the two off-board experiment circuits

**Status:** design, awaiting owner approval. Nothing is built from this yet.
**One question is open to the owner** and is marked **OWNER** below: whether
*"looks good"* is sanction to print these pages and build from them.
**Nothing here is a verdict on a drawing.** The two pages this packet carries
are bound to the owner's recorded verdict in `docs/schematic/verdicts.md`; this
document does not restate, re-scope or re-derive it, and
`EVALUATING-DRAWINGS.md` §5 is why.

**Revision 2 answers a builder check.** Eight questions came back and every one
was re-measured here before being accepted. Two of them deleted work rather
than adding it, one corrected a mechanism this document had asserted without
measuring, and one is the owner question above. The measurements are inline
where they changed something.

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
  owner's recorded verdict verbatim with its date and claims nothing beyond it.
  No status is derived.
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
which composes all three blocks and declares exactly it:

- LFO `cv_out` ↔ drive `cv_in`, on one net `CV`
- drive `vco_drive` ↔ core `vco`, the core's U1 pin 6
- one `+5V` and one `GND` reaching all three blocks

So `hookup.ts` derives a hookup section from `rigPt2399Core()`, and that section
is where the three one-pin nets and the shared rails are resolved to physical
pins. Where the rail comes from is J1 on the core board, whose pin numbers are in
`circuits/pt2399-core/pt2399-core.ts`, and both `BENCH.md` files already say to
take it from there.

**The coverage assertion admits these three pins as covered by the hookup
section rather than by a stage**, and a test asserts each of the three appears
there — otherwise a one-pin net is exactly what falls through both.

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
out of both committed `BENCH.md` files and asserts every designator exists in
the circuit's `DESIGNATORS` and every stated value equals the model's, with a
control that a doctored value fails. I checked by hand that they agree today, so
this pins agreement rather than fixing a defect.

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
lfo.html     LFO build stages, then the LFO bench procedure
             -> cmos-chaos-lfo.pdf   (exported at build time)
drive.html   drive build stages, then the drive bench procedure
             -> vco-current-drive.pdf (exported at build time)
```

Every insertion point is a document boundary, so no page arithmetic is needed
and nothing in `tools/guide/` changes. `concat-pdf.ts` reuses
`defaultPdfPageCount` and `defaultPdfPageSizes` unchanged — both read-only — and
refuses unless the output's page count is the sum of its inputs' and every output
page's size equals its source page's, naming which input page was resized. The
merged document is never the only reading of itself.

### The cover

Page one carries what the packet is and what it is bound to: each circuit's
sheet sha256, the `kicad-cli` version that exported the pages in this run, and
the owner's recorded verdict quoted verbatim with its date. It carries **no
status for either page beyond that quotation** — `verdicts.md` is the authority,
and an agent may not derive one. It carries no parts cautions, because the
procedures carry them.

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
| coverage controls | dropping a ref, dropping a `noConnect` pin, or adding an unknown ref must each fail |
| hookup coverage | any of the three one-pin nets missing from the hookup section |
| parts tables agree | a `BENCH.md` value differing from the model, with a doctored-value control |
| markdown refusal | an unsupported construct must throw, naming the line |
| both procedures render | either `BENCH.md` raising a refusal is a failure |
| sheet hashes | the cover's hashes must equal the committed sheets |
| page count | output pages must equal the sum of the parts' |
| page sizes | any page resized by the concatenation is refused, named |
| determinism | two runs produce byte-identical HTML |

## OWNER QUESTION — is *"looks good"* sanction to print and build from?

This packet exists to be printed and built from, and that is a use of the two
pages that only he can authorise. `docs/schematic/verdicts.md` records the
question as asked and unanswered: whether *"looks good"* carries what
*"serviceable"* carried on 2026-10-29 — approval sufficient to print and build
from — **is his to say**, and the entry also records that the eight region crops
went out **after** the verdict, carrying the question of whether it still stands,
with no answer recorded.

The packet can be built either way: it quotes his words and claims nothing
beyond them, so nothing in it depends on the answer. What depends on it is
whether he should build from the printed pages before answering.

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
  scope here, and already on his open-items list.
- **Whether `BENCH.md` should eventually be generated from the same declaration
  that drives the packet.** Today it is hand-authored prose with attributed
  figures, and rendering it is what keeps one copy. If the two ever disagree in
  structure, that is the moment to revisit.
