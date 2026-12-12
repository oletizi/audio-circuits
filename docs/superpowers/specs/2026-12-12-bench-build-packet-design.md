# The bench build packet: one printable document for the two off-board experiment circuits

**Status:** design, awaiting owner approval. Nothing is built from this yet.
**Nothing here is a verdict on a drawing.** The two pages this packet carries
are already bound to the owner's verdict in `docs/schematic/verdicts.md`; this
document does not restate, re-scope or re-derive that verdict, and
`EVALUATING-DRAWINGS.md` §5 is why.

## Intent, and why now

The owner asked, 2026-12-11:

> *"i don't need a breadboard layout. I need a packet with the schematics, bom,
> and build steps and test procedures I can print on us letter paper on my laser
> printer and bring to my bench to aid assembly"*

Everything that packet is made of exists and none of it is in one printable
place. The two circuits have approved pages under `drafted/`, a model carrying
real pin numbers, and a hand-authored bench procedure each under
`docs/<circuit>/BENCH.md`. What is missing is the assembly: a document he can
print, carry, and tick off.

**The need is paper at a bench, which is the whole design constraint.** A thing
read on a bench is read beside a half-built breadboard with both hands busy. It
gets printed once and used for hours, so it cannot require a screen to resolve
an ambiguity, and anything on it that drifts out of agreement with the model is
worse than absent, because he will believe it.

## Goals

1. **One PDF, US Letter, from one command.** The owner, 2026-10-30, on the board
   guide: *"merge them. I want a single printable document"*. That ruling was
   about a board's packet and it is the same requirement here, so this packet is
   one document for both circuits, not one per circuit and not a directory of
   files to print in order.
2. **A parts list he can pull a drawer against**, carrying the physical facts
   that are not inferable from a value: which capacitors must be film, that C11
   must not be polarized, and that the two circuits both have an R13 with
   different values.
3. **Build steps in stuffing order, with a tick box per step**, naming parts by
   designator and connections by designator and physical pin number.
4. **The two bench procedures, with their blank recording tables**, so readings
   are written on the same paper as the steps that produced them.
5. **Both schematic pages in the same document**, at the size `kicad-cli`
   exported them, with the document saying so on page one when that size is not
   the paper the rest prints on.
6. **Every connection in the packet derived from the model**, so the packet and
   the page he approved cannot disagree.

## Non-goals

- **No breadboard layout.** His words: *"i don't need a breadboard layout."* No
  row or hole assignments, no physical placement, no part outlines. Which hole a
  part goes in is his at the bench.
- **No sourcing BOM.** No MPNs, no suppliers, no order codes, and no path
  through `bom.json` or the `parts/` catalog. His own 2026-10-21 ruling: *"a
  fully specified BOM isn't needed for schematics, stripboard layout, and, in
  many cases, tht pcbs"*, because a fully specified BOM is a property of whoever
  **sources and places** the parts. He sources these from his own drawer.
  `docs/known-gaps.md` **G245** records the gate this would otherwise re-erect.
- **No `boards/` entry for either circuit.** The off-board experiments spec
  makes this a non-goal — *"No stripboard or perfboard layout, and no `boards/`
  entry. That is what graduation adds"* — and it stays one.
- **No change to `tools/guide/`.** That directory produces the operator's real
  board packets. This work reads from it and does not edit it; see "Why the
  packet is concatenated" below for the one place that costs something.
- **No change to either committed page, its `.kicad_pro`, or either sheet's
  sha256.** The packet consumes them. A change there would move bytes the
  owner's verdict is bound to.
- **No re-render and no re-draft.** The pages are what he looked at.
- **No second copy of the bench procedures.** See anti-goals.

## Anti-goals

These would make the work a failure even if it produced a printable PDF.

- **A second copy of the procedures.** The two `BENCH.md` files are the
  authored source and must stay the only copy. A packet that transcribes them
  gives the bench two documents that can disagree, and the one on paper is the
  one he will act on. The packet **renders** them.
- **Hand-typed wiring.** A connection list typed into prose is a transcription
  with a date on it. `CLAUDE.md` is explicit that a measurement belongs in a
  tool that re-runs it, and this branch spent a plan on the consequences of
  prose that outlived its subject.
- **A build step whose coverage is not checked.** A step list that silently
  omits a part is a packet that builds the wrong circuit while every test
  passes. The eighth of the nine unfalsifiable assertions found on the previous
  plan was a ports test that permitted audio in and out to be swapped, with
  everything green. Coverage here is asserted, with a control that fails.
- **An agent verdict on the packet.** Whether the packet aids assembly is his
  finding at a bench. Nothing in the generated document, this design, or the
  commit message may call it readable, clear, or ready.

## Constraints

- **`EVALUATING-DRAWINGS.md` binds**, and §5 in particular: the packet quotes
  the owner's recorded verdict and the sheet sha256 it is bound to, and claims
  nothing beyond it. No status is derived.
- **US Letter.** He has no A4 printer. The guide's own print path already
  targets US Letter, and both schematic PDFs measure 279.4 × 215.9 mm — **US
  Letter landscape** — read with the repo's own `defaultPdfPageSizes`, which is
  the reader the merge checks against.
- **The build pages print portrait and the two schematic pages are landscape**,
  so the packet is deliberately mixed-orientation. This is stated on page one
  through the existing `schematicPaperNotice`, rather than being silently true.
  A laser printer prints each page at its own orientation; two sheets come out
  rotated and that is the intended result, because a landscape page is the one
  `kicad-cli` exported and nothing here scales a page.
- **The toolchain is present on this machine, verified 2026-12-12:** the repo's
  own resolver returns Chrome at `/Applications/Google Chrome.app/Contents/MacOS/Google Chrome`
  and qpdf 12.3.2 at `/opt/homebrew/bin/qpdf`. Both are resolved the way
  `kicad-cli` is and both refuse by name when missing.
- **`qpdf` exits 3 on success with warnings**, and `tools/guide/merge-pdf.ts`
  refuses that too, on the reasoning that a warning means a malformed input.
  That refusal is inherited, not relaxed.
- **Chrome exits 0 when it prints nothing.** `docs/research/2026-10-30-single-document-packet.md`
  records the measurement. Page counts are therefore read back from the printed
  PDF and checked, never assumed from a zero exit.
- **`modelParts` cannot be used.** It throws on any component without a
  footprint, and the pots, the switches and the LFO's timing capacitors
  deliberately have none — panel parts on flying leads, and *"which can fits is
  chosen at the bench, from what is in the drawer."* The packet reaches pin
  numbers through the drawing seam instead.
- **No `#` inside a bash heredoc**, no `sed` for writes, no git hooks, no AI
  attribution in commit messages. Project and global rules, unchanged.

## Approaches

Three were considered and the owner picked the first on 2026-12-11.

**(a) A circuit-keyed packet reusing the guide's printing spine. CHOSEN.** A new
`tools/bench-packet/` borrows `guide-page.ts`'s style, tick boxes and table
helpers, `print-pdf.ts`, `merge-pdf.ts`'s read-and-verify helpers, and
`schematic-notice.ts`, but keys off a circuit rather than a board. Parts list
and wiring derive from the model. Procedures render from the existing
`BENCH.md`. Trades the most work for the only version that cannot drift from
the model and satisfies the one-document ruling.

**(b) Make the two circuits boards** — a `perfboard.json` and a one-line
Makefile each, after which `make guide` and `make bom` work untouched. Cheapest
by a wide margin. **Rejected:** the spec makes "no `boards/` entry" an explicit
non-goal, the board guide is built around a stripboard layout and a mirrored
copper-side image that do not exist for a breadboard, and it would add two
entries to every board-enumerating sweep in the repository.

**(c) A hand-written `BUILD.md` per circuit through a generic markdown-to-PDF.**
Fastest to paper. **Rejected:** hand-typed wiring is the staleness defect this
branch kept finding, and it loses both the merged schematic at exported size and
the paper notice.

## The design

### Where things live

```
circuits/cmos-chaos-lfo/cmos-chaos-lfo.packet.ts     BUILD_STAGES for the LFO
circuits/vco-current-drive/vco-current-drive.packet.ts   BUILD_STAGES for the drive
tools/bench-packet/stages.ts        stage -> rendered steps, from the model
tools/bench-packet/parts-list.ts    the pull-a-drawer table, from the model
tools/bench-packet/markdown.ts      the BENCH.md subset renderer
tools/bench-packet/concat-pdf.ts    N-part concatenation with read-back checks
tools/bench-packet/packet.ts        assembles and writes build/packet/
tools/bench-packet/packet-cli.ts    the entry point make calls
build/packet/                       git-ignored output (build/* already is)
```

`<name>.packet.ts` sits beside `<name>.drawing.ts` on purpose: both are
per-circuit declarations of something the model does not hold, and the existing
file is the naming precedent.

### How a connection reaches the page

Through `intentFromNetwork(network, DESIGNATORS, PIN_NUMBERS, inputs)` — the
same function `<name>.drawing.ts` calls, and therefore the same function the two
approved pages were drafted from. Its intent carries every net with its members
as `REF.PIN`, with pin numbers that came from `PIN_NUMBERS` and `symbolPins`,
which were transcribed from TI SCHS097F's and TI SLOS190H's pin tables. **A
connection in the packet is the same object the page was drawn from**, so
"packet agrees with print" is true by construction rather than by comparison.

**The LFO uses the FULL intent, not the draft intent.** `draftIntentOf` in
`drafted/cmos-chaos-lfo/.../repair/draft.ts` filters out `CV_OUT`, because
copperhead refuses a net with one endpoint and the repair adds that label by
hand. `CV_OUT` is the wire from the LFO to the drive — the one connection
between the two circuits — so the packet must carry it. The builder takes the
full intent and must not reuse the draft filter.

### Build stages

Stuffing order is a judgement, so it is **declared**, not inferred:

```ts
export interface BuildStage {
  readonly title: string        // "Fit U1 and its supply"
  readonly refs: readonly string[]  // designators this stage adds
  readonly note?: string        // a physical caution, printed with the stage
}
export const BUILD_STAGES: readonly BuildStage[] = [ ... ]
```

A stage renders as a heading, its note, a tick box per part fitted, and a tick
box per connection — each connection naming both ends as designator and pin, and
printed in the stage where the later of its two ends is fitted, so no step asks
for a wire to a part that is not in yet.

**Coverage is asserted, and the assertion has a control.** A test requires that
the stages' refs are exactly the circuit's `DESIGNATORS` values, with no repeats
and nothing missing, and that the connections rendered across all stages are
exactly the intent's members. Negative controls: dropping one ref from a stage
must fail, and adding a ref the model does not have must fail. Without those two
runs the coverage test is the shape this project has learned to distrust.

### The procedures

`tools/bench-packet/markdown.ts` renders a closed subset, measured from what the
two files actually use (scanned 2026-12-12): `h1`, `h2`, paragraphs, tables,
ordered lists, bullets, bold, and inline code. Neither file contains a fenced
code block, link, image, raw HTML, blockquote or italic.

**It refuses, by name and with the line number, on any construct it does not
handle** — it never drops one. A renderer that silently skips an unsupported
line is how a bench procedure loses a step, and a skipped check must never look
like a passing one. A test renders both committed files and asserts no refusal;
further tests assert the refusal fires on each unsupported construct.

Blank table cells get print height from the stylesheet, since their purpose is
to be written in with a pen.

### Why the packet is concatenated rather than inserted

`tools/guide/merge-pdf.ts` inserts one schematic at the module constant
`SCHEMATIC_PAGE = 2`. Two schematics at two different places would mean changing
that shared code, which produces the operator's real board packets, and it would
mean knowing which printed page each section ends on — a fact only Chrome's
pagination decides.

So the packet is printed as **three HTML parts** and concatenated with the two
schematic PDFs between them:

```
front.html   cover, what this is bound to, the paper notice, the parts list
lfo.html     LFO build stages, then the LFO bench procedure
             -> cmos-chaos-lfo.pdf
drive.html   drive build stages, then the drive bench procedure
             -> vco-current-drive.pdf
```

Every insertion point is a document boundary, so no page arithmetic is needed
and nothing in `tools/guide/` changes. `concat-pdf.ts` reuses
`defaultPdfPageCount` and `defaultPdfPageSizes` unchanged — both read-only — and
refuses unless the output's page count is the sum of its inputs' and every
output page's size equals its source page's size, naming which input page was
resized. The merged document is never the only reading of itself.

### The cover

Page one carries what the packet is, and what it is bound to: each circuit's
sheet sha256, the `kicad-cli` version that exported the PDF, the owner's
recorded verdict quoted verbatim with its date, and the paper notice. It carries
**no status for either page beyond that quotation** — `verdicts.md` is the
authority, and an agent may not derive one.

It also carries the two warnings that are physical and not in the model: the
R13 designator collision across the two circuits, and that C1–C5 must be film
and C11 must not be polarized.

### The command

`make bench-packet` at the repository root, writing `build/packet/`. Root-level
because these are not boards: `make/board.mk`'s verbs resolve a board from
`$(CURDIR)` and require a `perfboard.json`, which is the same reason `make draw`
could not be used as-is. There is no `CIRCUIT=` variable — the owner: *"I hate
using environment variables"* (`docs/known-gaps.md` G308) — so the target builds
both circuits, which is also the only form the one-document goal permits.

### What is checked

| check | how it could fail |
| --- | --- |
| stage coverage | a ref or a connection in the model and in no stage |
| coverage control | dropping a ref, or adding an unknown one, must fail |
| markdown refusal | an unsupported construct must throw, naming the line |
| both procedures render | either `BENCH.md` raising a refusal is a failure |
| the committed sheet hashes | the cover's hashes must equal the sheets on disk |
| page count | output pages must equal the sum of the parts' |
| page sizes | any page resized by the concatenation is refused, named |
| determinism | two runs produce byte-identical HTML |

## What is left to the builder

- The stage division itself: how many stages, where each boundary falls, and the
  wording of each note. The declaration's shape is fixed above; the content is a
  judgement, and the coverage test is what keeps a judgement from losing a part.
- The print stylesheet's specifics — cell heights for hand-written entries,
  where page breaks fall within a section — within US Letter and the existing
  `guide-page.ts` style it extends.
- Whether `front.html` carries the parts list for both circuits in one table or
  one table each. Either satisfies the goal; one table each is likely easier to
  work a drawer against.
- The exact wording on the cover, except the verdict quotation, which is
  verbatim from `verdicts.md` and may not be paraphrased.

## What this design does not settle

- **Whether the packet aids assembly.** That is a bench finding, and it is the
  owner's. The first build is the measurement.
- **Whether `BENCH.md` should eventually be generated from the same declaration
  that drives the packet.** Today it is hand-authored prose with attributed
  figures, and rendering it is what keeps one copy. If the two ever disagree in
  structure, that is the moment to revisit, not now.
