# SoundSketch in its 125B: a 3D fit model

## Intent

The owner has bare SoundSketch boards on order and is buying parts to hand
build them into Tayda 125B enclosures drilled to upstream's Tayda template
(`docs/soundsketch/drill/tayda-125B-soundsketch.txt`). Upstream names no panel
hardware, and a flat comparison already found two parts on our list that do not
fit the template (LED bezel 7.7 mm against a 6.0 mm hole; DC jack 12 mm against
8.1 mm). A flat check cannot say whether the board, inside the box, brings
the pots and toggles to the face, whether the DC jack clears the board, or
whether the lid closes over the Daisy Seed.

So: **a 3D model of the enclosure, drilled to the template, with the board and
every part placed, that measures how each part meets its hole, and exports one
STEP the owner imports into Onshape to check independently.**

**The purpose is the drill order (owner, 2026-12-20):** *"I want to ensure the
drill spec is correct or correct it *before* ordering the drilled enclosures.
That's why we're bothering with the fit test and 3d models."* The deliverable
the model exists for is a drill template the owner can order from, every hole
of which is either confirmed by a check or changed with the check that demands
the change. A check that cannot run before the enclosures are drilled (a
missing dimension, an unconfirmed convention) is named as such, with what
would settle it, because ordering past it is the owner's call.

## Goals

- One STEP assembly: drilled 125B, board, every board-mounted and panel part,
  knobs, Daisy Seed. Opens in Onshape with parts as separate, named bodies.
- A fit report: each check, the measured value, the limit and where the limit
  came from. Unmodelled parts and omitted model features are listed.
- A proposed drill template, in Tayda's format, beside the original: one table
  per hole saying kept or changed, the check behind it, and the open items that
  stand between it and an order.
- Re-runnable from this repository with one command, so swapping a part
  (bezel, DC jack) and re-checking is cheap.
- Part sets are selectable: the current parts list and the candidate
  replacements (Tayda A-261/A-661 3 mm LED and bezel, A-6729 DC jack) can both
  be modelled and reported.
- A general CAD facility, not a SoundSketch one-off: the mandate in
  `CLAUDE.md` is many circuits, and SoundSketch is its first user.

## Non-goals

- Not a fix to upstream's board or template. Findings are reported; changing
  the template or the part choice is the owner's decision.
- Not a presentation model. Threads, text and knurling are not modelled.
- Not electrical. Copper, DRC and nets are out of scope.
- Not a merge with `tools/pcb/`'s flat height and volume checks for the h7
  boards. Whether those later move onto this facility is left open.

## Anti-goals (it has failed even if it runs)

- **A pass from a missing dimension.** A model that leaves out the feature
  that collides (a DC jack's lugs, a pot's anti-rotation tab, a jack's rear
  boss) gives a clean report about a part that does not fit. Every built model
  lists, in its generator, which features are exact (with datasheet page),
  which approximate, and which omitted; the report repeats the omissions beside
  that part.
- **A limit the model's author chose.** Per `CLAUDE.md`, the agent producing
  an artifact may not author its acceptance criteria. Fit rules live in a
  per-board `enclosure.json` and are the owner's; a check with no owner-set or
  datasheet limit is reported as a measurement with "no limit", never a pass.
- **Silent skips.** A part with no model, or a check that cannot run, appears
  in the report as unmodelled or not run.
- **Hand-placed parts.** Board-mounted parts take x/y from the board file.
  Panel parts take position from the template. No coordinate is typed in that
  the board or template already gives.
- **A dependency on anything a reader of this public repository cannot
  reach.** See the next section.

## Self-contained (owner's decision, 2026-12-20)

This repository is public. **Nothing in it may depend on, cite or point to a
private repository**: no paths, branch names, commit ids or "ported from"
notes. The owner has existing CAD code of his own that does much of this job;
it is brought in **as this repository's own code**, written to this
repository's conventions, with no reference back. Anything a reader needs to
check a model is cited to a public source: a manufacturer's datasheet or
drawing, KiCad's libraries, or this repository.

**Third-party models are downloaded, not committed.** A manufacturer's STEP
file (Neutrik, Electrosmith, Hammond, ...) is fetched from the manufacturer's
public URL into a gitignored cache by a make target; the committed record per
model is its URL, its sha256, the date fetched and the terms shown on the
page. A checksum mismatch or an unreachable URL is a loud failure, never a
silent substitute. Models built here from datasheets are committed, with their
generators.

## The facility

1. **A pinned CAD environment**: CadQuery on OpenCascade, an exact lock file,
   built into `.tools/cad` (gitignored) by a make target and stamped with the
   lock's sha256. A second run with an unchanged lock does nothing; a changed
   lock rebuilds; the tools refuse an environment built from another lock.
2. **Model-vs-footprint check**: for a footprint with a 3D model, every
   through-hole pad has a model pin; the model's seat is at the expected
   height; recorded datums (a pot's mounting face) exist as broad faces. It
   applies KiCad's model transform, and a test compares its placement with
   `kicad-cli pcb export step`.
3. **Datasheet-generated models with checked dimensions**: each generated
   model's key dimensions are read back from its STEP and compared with a
   cited datasheet number. This covers parts with no footprint (SoundSketch's
   panel parts), which check 2 cannot reach.
4. **Simple one-piece companions**: a single closed solid per part, whose
   bounding box matches its detailed model's and is never smaller. Onshape
   handles these well; the detailed models stay for the checks.
5. **Enclosure placement and fit rules**: a per-board `enclosure.json` names
   the enclosure model, its placement into the board's 3D frame, and the
   owner's fit rules: maximum hole offset, wall gap where it applies, and
   allowed overlaps each with a reason.
6. **Fit measurement**: export the board with `kicad-cli pcb export step`,
   place the enclosure and panel parts, find every through-hole in face, ends
   and sides, the part in each and its axis offset, and every overlap; judge
   against the rules (see "What it checks").
7. **Renders**: board alone, in a see-through enclosure, in the solid
   enclosure, and cut away, from several views, on a labelled contact sheet.
   Rendered from render-only copies of the board; the board file is never
   changed.
8. **Assembly export**: one STEP with named bodies for Onshape.

## SoundSketch-specific parts

1. **The enclosure is generated.** A generator builds the 125B from Tayda's
   published dimensions (wall and lid thickness, inside corner radii, draft
   where published, each cited) and cuts the template's 18 holes. *Amended
   (ruling R17, 2026-12-20): the dimensions are the Tayda A-5165 datasheet's,
   in `cad/enclosures/tayda-125B.json`; Hammond's 1590N1 model is a comparison
   only and does not replace the generated body. No dimension is read off a
   Tayda drawing (owner: "None of the drawings from Tayda are meant to imply
   actual dimensions").*
2. **The template is read as data.** Side A is the face, and its holes match
   the board turned over, a 180-degree rotation
   (`docs/soundsketch/scripts/drill-check.py`). *Amended (ruling R16): the side
   letters and axis directions are Tayda's unfolded net, from its drilling
   guide, and each side's origin is the centre of its full outer face with the
   lid off (`docs/soundsketch/drill/tayda-drill-convention.md`); this replaces
   the "not yet confirmed" this item said.*
3. **Panel parts are placed from the template.** The DC jack, footswitches and
   LED bezels are wired or loose, not on the board, so each is placed on its
   template hole and seated on the wall per its datasheet.
4. **Models for the fork's footprints are applied to a render-only copy of
   the board** (the fork's board file is never edited): pots, toggles, Neutrik
   jacks, LEDs, Daisy sockets and the Daisy Seed. The fork's toggle footprint
   points at a `Toggle_SW_Blue_R0.step` that does not exist here.
5. **The board's frame is inverted relative to a board with controls on top.**
   SoundSketch's pots and LEDs are on the board's back (B.Cu) and face the
   enclosure's face. The facility handles both, tested on each.
6. **Mounting side by hole, not by footprint layer.** The toggles' footprints
   are on F.Cu, but the toggles pass through the face beside the pots (build
   notes step 4). A THT part takes its side from the wall its hole is in; the
   report lists every part where that differs from the footprint's layer.
7. **Each model is of the part actually ordered**, or the difference is
   checked and recorded. Known cases:
   - the Tayda pot is Alpha RV16AF-41-15R1-B10K; a model built for another
     RV16AF-41 variant is reused only after its shaft and body are checked
     against Alpha's datasheet for this one;
   - the Daisy Seed is a Seed3; Electrosmith's published model may be of an
     earlier Seed, so outline and pin length are checked against the Seed3, or
     it gets its own model;
   - **the pots are modelled without their anti-rotation tab.** Owner decision,
     2026-12-20 (`docs/known-gaps.md` G351), answering the fit report's pot-tab
     question: *"I'll remove the pot alignment tabs. dont worry about them"*.
     The generated Alpha model records this as `asBuilt` (G351), and a part set
     may use it only by citing the decision (`"G351"` in the entry's `build`,
     with his words in the set's `decisions`); `tools/cad/part-set.ts` refuses
     it otherwise. The tab owner-decision rows, and the tab-kept alternative,
     are gone from the report; the pot lines are no longer held undecided on a
     tab. G351 settles none of the pot lines' other open items.
   - **the pots are placed by their pins, and their holes move.** Owner
     decision, 2026-12-20 (`docs/known-gaps.md` G353), settling what the
     report called finding F1 (Alpha's pins 16 mm from the shaft, the fork's
     footprint pads 14.7 mm from the shaft circle it draws): *"I would rather
     adjust the drill spec to fit the pot data sheet rather than fudge the
     parts to force them to fit"*. The pot placement (`tools/cad/place.ts`)
     puts the pins straight into their pads, unbent, and records the
     footprint's own axis beside it (`onPads`, G353); a part set must cite G353
     in each pot's `build`. The shaft then lands 1.3 mm beyond the footprint's
     circle, its bushing meets the template hole's wall, and that collision
     row carries the hole moved with the shaft (`proposeAt`,
     `tools/cad/fit-reach.ts`). The proposal changes x and y only; a pot line
     is **moved** only where the re-run at the moved holes no longer has the
     collision and the whole re-run fails nothing that passed. The F1 question,
     its pins-bent option and the not-checked alternative positions are gone.
   - **a row the drill template cannot change holds no line.** The owner, the
     same day: *"why would moving the mounting holes for the pots have any
     effect on the pots' geometry on the board?"* A row bears on a line only if
     a change to that line can change what it measures. In the board's plane
     every board body is placed by its pads, so no face hole moves one against
     another; the face-part fit moves the whole board, against the enclosure
     only. Along the face axis the side holes the jacks are fitted to set the
     board's height. *Amended (G355, 2026-12-21): every part is seated on the
     board; nothing is lifted to meet the face.* So (`boardRows`,
     `tools/cad/fit-reach.ts`): a row between two seated bodies is a board
     finding (`boardFinding`, `tools/cad/fit.ts`), reported in its own section,
     still counted, never holding a line or blocking a change. A pot's or
     toggle's rows at each height it may be mounted at are mode rows
     (`tools/cad/fit-modes.ts`), judged under that control's one mounting row,
     which holds its face line, and the side-hole lines where a failing row
     moves with the board's height. A pot's pins against its own pads are a
     board finding.

## How the board sits

**What `build-notes.txt` says**, step 2: *"Solder potentiometers. Install
board into enclosure with potentiometers and switches in place, and tighten
jack nuts. This will ensure everything is set properly before soldering."*
That installs everything together. **This section said until 2026-12-20 that
the jacks are tightened first and set the board's position, with each jack's
front face bearing on its side wall; that was a misreading of step 2, and it
is withdrawn.**

**The build order is the owner's** (2026-12-20, `docs/known-gaps.md` G352):
*"where did you get the idea that the jacks are secured first? I'm almost
certainly going to affix the top controls first."* So:

- the top controls (pots and toggles, and the LEDs in their bezels) are fixed
  to the face first, and the face parts locate the board across the face. This
  is what the face-part fit measures (controller ruling R19): the board's
  offset that best fits the face parts to their holes;
- the jacks are fitted after, and must have radial room in their 12.5 mm side
  holes where the board puts them: the check-2 jack rows;
- each ferrule screws onto its jack's 3 mm nose wherever the board puts the
  jack (about 2.6-2.7 mm of the nose engaged, by the model).

Measured, the four jack bodies' fronts sit 3.90-3.97 mm short of their walls on
both sides at once: the cavity is wider at the jack axis than the board's
jack-to-jack span. *Amended (G355, 2026-12-21): this is checked, not only
reported. A rear-mount ferrule clamps the wall between its head and the jack's
front, so the front must be at most 0 off the wall (Neutrik product page "Rear
mounting"; ST-NMJ6HCD2), with the stack against it, and as measured every jack
FAILS it. The earlier reading that the gap "is not a premise that fails" was a
recorder's gloss on G352, not the owner's words.*

**The board's height off the face** is set by the jacks in their side holes
(G355): the jack axes on the side holes' axes. The jacks' radial float in their
12.5 mm holes moves it, and is not known (the ferrule shank or nose diameter is
not recorded), so every row whose value moves with the board's height names it
missing.

**How each pot and toggle is held** (G355). Every part is seated on the board,
and each pot and toggle is checked two ways, each on its own, at the heights
its pins allow: *two nuts* (a nut below the face, a washer and nut on top: room
for the lower nut in the gap, thread above the face for the top washer and nut)
and *body on the face* (lifted up its pins until its mounting face bears on the
face's inner surface, one washer and nut on top). Both check the pins still
through the board by their minimum protrusion (not run where that is not
recorded) and every collision at that height. Two nuts is checked seated, at
the lowest lift it allows where seated is excluded, and, for a pot whose seated
body meets a body under it (J5's and J9's pins under POT1 and POT3), at the
least lift that clears it with the stack. A control fits when one way passes
at one height, FAILS when every way fails, and is otherwise not run. The owner
does not require the lower nut (G355: *"The lower nut is not a requirement"*),
and no way is preferred.

The Neutrik NMJ6HCD2 is rear-mounting: its body sits inside, and a chrome
ferrule passes through the wall from outside and screws into the jack's
threaded nose (Neutrik product page: "chrome ferrule ... mounting nut
included", "Rear mounting", panel thickness < 4.7 mm). The builder takes the
nose, ferrule and axis-height dimensions from Neutrik's drawing ST-NMJ6HCD2.
Two consequences:

- the template's side holes are 12.5 mm, larger than the jack's nose, so
  nothing centres the jack in its hole; the model places the jack on the hole
  axis and reports the radial play;
- the pots, toggles and LEDs are checked for **lead reach**: for the pots and
  toggles, each way of holding them above; for the LEDs, their bezels.

## What it checks

1. **Overlap**: every part's solid against the enclosure and against every
   other part. Allowed overlaps are only those listed in `enclosure.json`
   (owner-set, each with a note).
2. **Hole alignment**: each part's axis against its hole's centre, against the
   owner's maximum offset.
3. **Hole size**: bushing or body diameter against hole diameter, from the
   part's datasheet. *Amended (final review, 2026-12-20): both bounds. The
   lower is the part passing the hole; the upper is what clamps over it
   (washer, nut, ferrule head) still covering the hole with the part pushed to
   one side, and, where the maker states its panel hole as a requirement (a
   hole the part needs, such as A-660's 7.7 mm), the hole against that
   requirement. A recommended layout is not a requirement: Alpha's "PCB
   MOUNTING HOLE DETAIL" (Ø7.5 +0.2/-0, paired with the tab hole) is reported
   as a no-limit finding that points at the bushing and cover rows (ruling
   R22). With no published upper bound the row is not run, naming what is
   missing; an oversized hole is never a pass by default.*
4. **Bushing reach**: thread length beyond the wall's outer face, against nut
   thickness plus washer where supplied (datasheet).
5. **Jack seating**: the ferrule's thread engagement through the wall
   (Neutrik drawing; wall thickness from the enclosure source). *Amended: the
   jack's front against the inner wall is reported as a finding on where the
   jack sits, not checked against a limit: under the owner's build order ("How
   the board sits", G352) the jacks go in where the board puts them.*
6. **Lead reach**: pots, toggles and LEDs, per "How the board sits".
7. **DC jack clearance**: body and lugs to the board and its tallest parts.
8. **Lid clearance**: the tallest part on the board's lid side (the Daisy Seed
   on its sockets) to the lid's inner face.

*Amended (G354, 2026-12-21): the knobs are not modelled or checked ("don't
worry about the knobs"); this said until then that they were in the model and
that a knob touching another knob or a toggle lever was caught by check 1. No
knob clearance is checked.* **Control spacing itself is not checked.**
The owner, 2026-12-20: *"control spacing is an aesthetic/ergonomic decision
that is unique to each device."* It is the design's choice, not a fit.

### Where the limits come from

The owner, 2026-12-20: *"use industry standard tolerances."* So limits with no
datasheet value are **worst-case tolerance stack-ups of published tolerances**,
not chosen numbers. For each fit, the parts and processes between the two
surfaces contribute their published tolerance:

- the enclosure drilling: Tayda's published hole position and diameter
  tolerance for its drilling service;
- the enclosure casting: Tayda's (or Hammond's, for the 1590N1) published
  dimensional tolerance;
- the board: PCBWay's published tolerances for hole position, hole size and
  outline;
- each part: its datasheet tolerances;
- **ISO 2768-m** (general tolerances, medium class) for any dimension whose
  source states none.

A clearance passes when it stays above zero with every tolerance against it.
A hole offset passes when the hole's radial play covers the offset plus the
stacked position tolerances. Each limit in the report lists its contributors
and their sources. **A contributor with no published tolerance is a loud gap
in the report, not a zero.**

The builder finds and cites each published tolerance; a value that cannot be
found is reported missing, not assumed.

**Allowed overlaps** are a part's own mounting features only (pins in its own
board holes, a bushing through its own wall hole, its nut or ferrule on the
wall), each listed in `enclosure.json` with its reason. Anything else that
overlaps is a collision.

## Outputs

- `build/soundsketch-enclosure/<part-set>/soundsketch-125B.step`: the
  assembly, regenerated, not committed. *Amended: it is in the assembled,
  jack-centred pose. *Amended again (G355): under `template-original/` and
  `template-proposed/`, `soundsketch-125B-build-state.step` is the assembly as
  it can be built on that template (board at the face-part fit, every part
  seated, each pot and toggle at the height of a way of holding it that fits,
  body on the face first, or seated where none is shown to fit), with its
  one-solid STEP for Onshape and its renders. The report states each file's
  drilling and each control's height, and lists the bodies the one-solid STEP
  boxes.*
- `build/soundsketch-enclosure/<part-set>/fit-report.md` and the contact sheets.
- A committed copy of the report for the part set the owner orders from,
  beside the parts lists in `docs/soundsketch/`.

## Approaches

1. **A CadQuery facility built on the owner's existing CAD code, brought in as
   this repository's own (chosen; the owner said "your recommendation" to the
   approach, and to bringing the code in rather than rewriting it).**
   Re-runnable, measures fits, exports STEP. Costs a pinned Python CAD
   environment.
2. **KiCad only**: attach models to footprints and add the enclosure as a
   dummy footprint. Edits the fork's board, gives panel parts nothing to hang
   on, and cannot measure interference.
3. **FreeCAD with KiCad StepUp by hand**: visual, but not re-runnable.

Rewriting the facility from scratch was considered and rejected: slower, and it
rebuilds what the owner already has. Building in Onshape was excluded: Onshape
is the owner's independent check, so it cannot also be where the model is made.

## Part sets

The owner, 2026-12-20: *"we will likely want to model multiple options, so
just pick one for now."* So part sets are a first-class input, and several
are expected: Digi-Key against Mouser (their Daisy sockets and relays differ,
and socket height decides check 8), and the template-fitting LED, bezel and DC
jack against the current list. **The first set modelled is the Digi-Key
order** (`docs/soundsketch/bom/electronic-parts.csv` Digi-Key columns, with
`hand-built-parts.csv`); the agent picked it as the set already verified
through the Digi-Key API. Adding a set must not need code changes.

## Left to the builder

- The order of the work (environment and model checks first is the obvious
  start, since everything after depends on them).
- Module layout and tests, within the repository's rules (TDD; geometry checks
  get fixtures where a known overlap or offset must be reported; bun test;
  imports per `CLAUDE.md`; the file-length limit).
- How a part set is selected (a file per set is the obvious form).
