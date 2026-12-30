Drawing verdicts
================

**This file is the record `EVALUATING-DRAWINGS.md` §5 requires and §7 depends
on.** Approval is state the reviewer writes; it is never derived from a check, a
clean lint, or an absence of findings. Every verdict below is **his words
verbatim**, bound to the sha256 of the exact sheet he was shown.

**THE STATUS VOCABULARY IS DELIBERATELY ABSENT.** The practice design states that
*"an agent may not author the vocabulary its own output is judged in"*, and the
owner has not named a state set. So this file records **what he said** and
nothing more - no agent-chosen word stands in for it. `cargo-vet`'s user-defined
state set with an *implies* lattice is the one surveyed precedent worth reading
before he fixes ours; the survey is in
`docs/research/2026-10-28-git-native-record-tooling.md`.

**This is an interim substrate, not the designed one.** §3 of
`docs/superpowers/specs/2026-10-28-schematic-draughtsmanship-practice-design.md`
specifies a committed `drafted/<circuit>/<board>/` directory, an SVG render that
diffs, and a GNU recutils register with an enforced state enum and a staleness
check comparing recorded to computed digests. **None of that is built.** This
file exists so that verdicts already given are not lost while it is - losing one
is the failure the rule was written to prevent.

**WHAT COUNTS AS APPROVAL HERE: a ruling, scoped, and NOT a rule.** The owner,
2026-10-29, asked whether *"serviceable"* and *"MUUUUCH better"* counted as
approval for the purpose of printing those pages in a build guide:

> *"If I have seen them and said they are acceptable, then that counts as
> approval (in THIS case - **do not generalize this into a dumb rule**)"*

**So the pages he had looked at and called acceptable by that date are approved**, and
`pultec-low-boost` and `pultec-low-cut` are approved on those words.

**THAT SENTENCE READ "all four of the pages below that carry a positive verdict" UNTIL
2026-12-11, AND IT HAD GONE STALE IN THE WAY THIS PROJECT KEEPS FINDING.** It was true when four
entries existed. More have been added since, several of them positive, so as written it both
undercounted the positive verdicts and silently widened a ruling he had scoped to the drawings in
front of him. **The scope is the entries dated on or before 2026-10-29 - read them, do not count
them from here**, and the paragraph below is the authority on the scope, not this one. A figure in
prose is a transcription with a date on it; a figure that is also a ruling's scope is worse, because
going stale widens the ruling.

**THE PARENTHESIS IS PART OF THE RULING AND BINDS AS HARD AS THE REST OF IT.**
Nothing here says that a reviewer's approval of a drawing can be inferred from
warm words in general, and **no clause stating that has been written into
`EVALUATING-DRAWINGS.md` §5, deliberately.** §5 still reads: approval is state
the reviewer writes, never derived. He resolved four specific drawings he had
looked at; he did not hand anyone a test to apply to the next one. **An agent
that finds itself reasoning about whether some new phrase amounts to approval
has the answer already - it does not, and the question goes to him.**

This is the fourth time a single verdict of his has invited promotion into a
decision procedure. The other three were struck.

**AND THE SET HE HAS NAMED GREW BY ONE PHRASE ON 2026-12-12, which is the only
way it can grow.** Asked whether *"looks good"* carried the same thing, he said
*"looks good means approved"* (`docs/known-gaps.md` **G399**), and the two
off-board experiment pages recorded below are approved on those words. **That is
one more phrase in the set, not a procedure for the next phrase**: the
parenthesis above binds, §5 is unamended, and an agent weighing some new wording
of his still has its answer - it does not amount to approval, and the question
goes to him.

**The hash is of the sheet, which is the binding.** The render is evidence and
not a binding, and the one measured render digest that would be a second binding
- `sha256(svg minus the generation-title line)` - is not recorded here because
its cross-machine and cross-version stability is **unmeasured**.

---

## pultec-low-boost, hybrid pass 1

- **Sheet** `docs/research/2026-10-29-hybrid-pass-1/hybrid-pass-1.kicad_sch`
- **sha256** `42cdca004bc86e2fafd92239c5a0c46c675e89a777df429527355e0e5c7d6dd7`
- **Produced by** copperhead draft, then akcli-kicad repairs
- **Shown** 2026-10-29
- **Verdict, verbatim:**

  > *"the repairs to the drawing make it MUUUUCH better."*

**Carried, not closed** - four items this page still holds, none of which he
named as a defect:

- `#PWR02`, J1's ground, the weakest defence of the four and flagged for
  overrule rather than defended
- the `RV1`/`47K` text graze
- eight single-instance local labels
- the Hi boost group rectangle larger than its contents

**The defect he named on an earlier version of this page, in his words**, because
§8 says the reviewer names the defect and the agent derives the correction - and
these are the corrections' origin:

> *"this ground symbol is folded back on its wire. Ideally, the ground terminal
> of the pot symbol would point down or horizontally so the ground wire doesn't
> hairpin"*

> *"we dont need five discrete ground symbols here. one will suffice if all the
> wires connect."*

> *"i don't see why SI8 isn't at the same level as SI2. SI8 seems oddly far away
> with an unnecessarily long and crooked wire"*

---

## pultec-low-cut, full run

- **Sheet** `docs/research/2026-10-29-low-cut-full-run/low-cut-hybrid.kicad_sch`
- **sha256** `54900d50aad1a1ccca11ee6e827b1325e6e9aae76d37311eb42c75960804494b`
- **Produced by** copperhead draft, then akcli-kicad repairs - the same loop as
  the page above, applied a second time
- **Shown** 2026-10-29
- **Verdict, verbatim:**

  > *"this looks good. Not perfect, but quite serviceable. I would count this
  > effort as a successful application of the process. Obviously, we will improve
  > the process over time, but this is a great start"*

**And on one specific choice in it, unprompted:**

> *"the long rail is the right choice. It's much more clear than a pair of labels
> would have been. On-page labels in place of wires should be used very
> sparingly. I've almost never seen it used"*

**The defect he named on this page**, which the collapse pass below addresses:

> *"There is a duplicate label that should be collapsed"*

---

## pultec-low-cut, after the collapse pass

- **Sheet** `docs/research/2026-10-29-low-cut-collapse-pass/low-cut-collapsed.kicad_sch`
- **sha256** `65914fd9f4cc99d54fdf767fc23a8063b2a3ef12fb59ed392763c18310f9de8d`
- **Produced by** the page above, with both duplicate on-page label pairs
  collapsed to wires; SI5 and SI6 redrawn as a series column to clear the
  corridor
- **Shown** 2026-10-29, as the full page plus before/after crops of the Hi cut
  group
- **Verdict, verbatim:**

  > *"the low-cut page is fine. It's serviceable."*

**Stated to him as not done, and not objected to:**

- the ~40 mm void in the middle of the Hi cut box is not closed; closing it is an
  arrangement change nobody has reviewed
- the `hi_boost_out` label above SI5 sits 1.27 mm below the group box's top edge,
  the smallest gap on the page, nothing overlapping
- `#FLG01` and the four ground symbols are unchanged, including the `#PWR01` put
  up for overruling on the low-boost page

---

## pultec-hi-boost, hybrid full run

- **Sheet** `docs/research/2026-10-29-hi-boost-full-run/hi-boost-hybrid.kicad_sch`
- **sha256** `3c2f302b12a8c4c1eb8d1523bc876740d4b509cc8ee47934208471389d3a682c`
- **Produced by** copperhead draft `v2-blocks-own-last`, then 174 akcli ops and 69
  literal text edits. **The Hi boost group's arrangement is agent-authored**, not
  copperhead's: nine capacitors in contact order at 15.24 mm pitch, four
  tapped-coil sections each above the x-span of the capacitors on its tap, four
  tap buses, one 113.03 mm `coil_top` rail. copperhead's Q chain was left exactly
  where it was.
- **Shown** 2026-10-29, as the full page plus before/after crops of eight regions
- **Verdict, verbatim:**

  > *"The hi boost drawing is pretty good. Certainly usable."*

**AND HE NAMED A DEFECT IN THE SAME BREATH, with a crop of it:**

> *"There's a goofy hairpin:"*

The crop is the **Lo boost stand-in group**, `SI7` and its ground. Measured from
the sheet after he pointed at it: `#PWR07` sits at (207.01, 46.99) rotation 0,
**above** `SI7`, and `copperhead_power:GND` draws its graphic 2.54 mm in the sheet's
+y direction - so **the triangle's apex lands exactly on SI7's top pin at
(207.01, 49.53) and covers the whole 2.54 mm wire that reaches it.** The wire
goes up and the symbol comes back down over it. That is the fold.

**It is the third instance of one class**, which is the part worth carrying: the
low-boost page had it on a pot's ground, `#PWR02` on the same page is still up for
overruling, and here it is again. The owner's statement of the cause, from the
first instance: *"Hairpins in general are an indicator of something amiss with
symbol organization, orientation, and/or placement."* **The structural cause here
is that the `lo_boost_in` rail runs along the BOTTOM of the group and both parts
hang upward off it, so every ground in the group is forced to the top.**

---

## pultec-hi-boost, after the Lo boost redraw

- **Sheet** `docs/research/2026-10-29-hi-boost-hairpin-fix/hi-boost-hairpin-fixed.kicad_sch`
- **sha256** `240c61df793611adebf0c4a76a103c31c8b8d8cc2b4b243dba043c5e58f0135a`
- **Produced by** the accepted hi-boost page with the Lo boost stand-in group
  redrawn to the `S1` convention: input entering from the left, `SI6` horizontal
  to `out` on the right pointing right, `SI7` shunting down to a ground below it.
  **No copperhead** - the first run of this loop with no drafting step at all.
- **Shown** 2026-10-29, as before/after crops of the group, a close crop of `SI7`
  and its ground, and the whole page
- **Verdict, verbatim:**

  > *"approved."*

**THIS IS THE FIRST DRAWING IN THIS RECORD HE HAS USED THAT WORD FOR**, and it is
recorded as his word rather than normalised into a status - the vocabulary is
still his to name and this file still has no status field.

**What the correction got right, which is the carried lesson.** He named the
hairpin, then named its cause - *"the input below the output, which is goofy ...
output pointing up which is exactly backwards of convention"*. The repair derived
from P1 alone, which this writer had already specified in coordinates, was to
move the grounded part below the rail so its ground stopped folding. **That was a
true repair that would have left the group reading backwards.** Redrawn to the
convention instead, the hairpin disappeared because two parts moved, not because
a wire was re-routed.

**Electrically a no-op, verified three ways** - net partition as `REF.PIN` sets,
net names, and the name-to-pin-set mapping all identical; ERC 0 errors both
sides, 5 pre-existing `lib_symbol_issues` warnings both sides.

**Confined to the group, verified three ways** - the five other group rectangles'
content margins byte-identical, the render differing in one band inside the Lo
boost rectangle, the netlist identical.

**Stated to him as not done, and not objected to:**

- **`Lo boost` was the only inverted group on the page.** The other five all have
  their input at or above their output, were checked, and were deliberately left
  alone - `S1` is followed, never enforced, and he scoped the repair to one group.
- the other three ground symbols' carried Reference offsets, and the four
  different `GND`-text offsets on the page
- the scoped/unscoped net-name mix
- `#PWR01`, J1's ground, still unchanged and still the symbol put up for
  overruling on the low-boost page

---

## pultec-hi-cut, hybrid full run

- **Sheet** `docs/research/2026-10-29-hi-cut-full-run/hi-cut-hybrid.kicad_sch`
- **sha256** `7ccf557c5474222f6850b78f8c3c53ac45b89389f782f4b8c317d483900a76f1`
- **Produced by** copperhead draft `v4-blocks-mid-late`, then akcli repairs and a
  field-restating pass. **The Hi cut group is agent-authored**: `lo_boost_in`'s
  fourteen pins drawn once as a 193.04 mm rail along the top, ten capacitors
  vertical beneath it in contact order at 15.24 mm, six straight selector runs,
  ten risers.
- **Shown** 2026-10-29, as the full page plus before/after crops of the Hi cut
  group and a crop of the capacitor bank
- **Verdict, verbatim:**

  > *"looks good. approved"*

**THE PITCH WAS MEASURED FOR THIS PART SET, NOT COPIED**, which is P3 working
rather than being quoted. 15.24 mm lands on the same number as the hi-boost page,
and the run established that as a coincidence of both boards carrying
six-character values: at 12.70 mm a value would sit 1.05 mm from the **next**
capacitor's plate, at 13.97 mm 2.32 mm. The hi-boost run had already found that
copying low-cut's 12.70 mm was measurably wrong for a different part set.

**AND CHARACTER COUNT IS NOT A PROXY FOR TEXT WIDTH**, measured off the render at
600 dpi: `2200pF` draws 6.858 mm and `.047uF` 6.223 mm at the same six
characters, because the leading `.` is narrow. Anything that reasons about label
clearance from string length is reasoning about the wrong quantity.

**Four repair classes recurred for the fourth consecutive board** - the five
stacked grounds on J2, `#FLG01` synthesised on `#PWR01`'s exact coordinates,
`move_component` carrying field angles (all twenty capacitor fields came out at
`angle 90` on symbols at rotation 0), and duplicate on-page labels. **The label
collapse reached a stand-in group nobody had mentioned**, and one label's
collapse moved a resistor, a ground symbol, a `GND` text and a rectangle.

**Stated to him as not done, and not objected to:**

- the Hi cut arrangement is agent-authored and unreviewed as an arrangement
- three unoccupied regions inside the Hi cut rectangle not closed
- `#PWR01` unchanged - **the same symbol all four accepted pages have now put up
  for overruling, still unruled**
- `#FLG01` moved rather than deleted; it earns nothing on the drawing
- the `out` label still against J1's pin-4 number, as on the other accepted pages
- `2200pF` left 0.63 mm from its own plate, because closing it would narrow the
  3.18 mm gap to the next capacitor by the same amount
- one net renamed by label scope; the five pre-existing ERC warnings not
  suppressed

---

## pultec-mid, hybrid full run

- **Sheet** `docs/research/2026-10-29-mid-full-run/mid-hybrid.kicad_sch`
- **sha256** `1f8de32150f322f8f040b2cef1d857df7b16e884bff409a0debd5ec3a7344ff8`
- **Produced by** copperhead draft `v1-blocks-own-last`, then akcli repairs and a
  restyle pass. **The Mid group is agent-authored** - 28 of the board's 39 parts:
  seventeen capacitors in contact order at 15.24 mm staircased to their own
  contacts, five tap buses at one y, five winding sections above them, one
  200.66 mm `coil_return` rail, eleven selector runs each a single straight
  horizontal with no corner.
- **Shown** 2026-10-29, as the page plus the Mid group before and after, the
  capacitor bank, the coil row, and the `no_connect` marker
- **Verdict, verbatim:**

  > *"looks good. approved"*

**THIS IS THE FIFTH AND LAST PULTEC SECTION BOARD**, and the one that produced no
drawing at all until the same day it was approved. Two fixes stood between those
states: `SW_MID` pin 12 declared not-connected through `ComponentOverride.ncPins`,
and the `missing-junction` defect in `splitAtBranches` where R33's split handled
a T and not an X.

**The no-connect marker measures the same on two tool paths**, which is what
makes it a property of the symbol rather than of either drawer: 1.355 mm of ink
and a 0.21 mm closest approach to the `12` glyph on both the `lib/schgen/` page
and this one, with no row where the two colours share a pixel column. The only
red it touches is pin 12's own pin line, where KiCad draws the marker by design.

**A new repair class appeared, the ninth overall and the fifth on akcli's side**:
a global label's tag is a shape KiCad draws the wire *through*, so three of them
sat over a pin number, a pin stub and their own wire. **Only the render found
it** - no count on the page saw anything.

**AND FOUR COMMITTED CHECKS WERE WRONG, which is the finding worth carrying past
this board.** A sheet holds library pins in two textual forms - copperhead writes
power-symbol pins on one line - and `junction_audit.py` and `verify.py` dropped
one of the forms, resolving **0 of 5 power pins** and reporting a **false orphan
junction** at the shared ground symbol. Both are fixed with a token-count
refusal, **and the earlier runs' orphan figures carried the same blind spot.**
`akcli check --layout` was wrong here in **both** directions - claiming an
overlap where the render measures 1.896 mm of clear space, and twice calling a
label-over-wire collision on the label's own net - where the written process knew
only that it reports too few findings.

**Stated to him as not done, and not objected to:**

- the 90.5 x 28.5 mm unoccupied region in the Mid box's upper-left is not closed;
  closing it means moving the return block west or re-laying the group
- `#PWR01` unchanged - **the symbol all five accepted pages have now put up for
  overruling, still unruled**
- `#FLG01` moved rather than deleted; it earns nothing
- the `out` label still against J1's pin-4 number
- the Lo cut stand-in's output sits below its input; `S1` is followed, never
  enforced
- contacts named `sel1`..`sel11` rather than by frequency; `3300pF` left 0.900 mm
  from its own plate; values centred rather than left-justified; seven nets gained
  a leading `/` from label scope; the five pre-existing ERC warnings not suppressed

---

## pultec-hi-cut on US Letter, centred

- **Sheet** the centred Letter page, sha256
  `e9843e6dbd3f765822e34bf51cd0d3d2659f0a6969c4c9a866e7691727bdf332`
- **Produced by** the approved A4 page with `(paper "USLetter")` and **one rigid
  translation of 21.59 mm west**. No part moved relative to any other; netlist
  components, net names and net membership all identical to the A4 page, with a
  control proving the comparator reports a difference when one pin is added.
  Frame measured from an empty rendered Letter sheet: page 279.4 x 215.9 mm,
  outer border 10.0, **inner border 12.0**, so content centred between x 12.0 and
  267.4 sits 17.21 mm clear each side.
- **Shown** 2026-10-30, as the Letter page untouched, the A4 page beside it, and
  then the centred page
- **Verdicts, verbatim, in the order he gave them:**

  On the uncentred Letter page:

  > *"It's goofy but serviceable. You need to center the content in the horizontal
  > (long) axis."*

  On the centred page:

  > *"yes. approved. So are the build guides you've shown me"*

**THE SECOND SENTENCE APPROVES THE BUILD GUIDE DOCUMENTS**, which is a separate
artifact from any page: the single-document packet with the schematic merged in
as page 2, as shown for `pultec-hi-cut`, `pultec-mid`, `pultec-hi-boost`,
`pultec-low-boost` and `pultec-low-cut`.

**WHAT THIS ENTRY DOES NOT CLAIM.** The Letter sheets for `pultec-mid`,
`pultec-hi-boost`, `pultec-low-boost` and `pultec-low-cut` were shown to him and
he has not separately ruled on them as pages. He approved the guides he was
shown and the centred hi-cut page. **Those four are not recorded here as
approved**, and the centring he directed has not been applied to them yet - so
their bytes are about to change again in any case. §5 binds: approval is state
the reviewer writes, never derived, and never widened by an agent reading a
sentence generously.

**The directive in the first verdict is general and is recorded as such:**
content is centred on the horizontal axis. He gave it looking at one page and
applied it to the rest in the same breath by answering *"yes"* to centring the
other four.

---

## A COMPARATIVE VERDICT: the hybrid pages against `lib/schgen/`'s

- **Shown** 2026-10-30, after the layout-withholding gate was deleted: all eleven
  `lib/schgen/` pages from `bun run tools/schgen/board-sheets.ts --pdf`, ten of
  which carry the fallback field placements that gate had been withholding
  build-guide pages for. He had already seen the five build guides.
- **Verdict, verbatim:**

  > *"the drawings in the build guides are MUCH better than the lib/schgen pages
  > you just showed me"*

**This is a comparison, which §4 reserves to the reviewer**: *"Comparing two
drawings is the reviewer's act. An agent may place drawings side by side and must
not order them."* He ordered them. No agent may restate this as a ranking of its
own, or extend it to a page he has not seen.

**What it compares.** The build guides print the five hand-drawn Pultec sheets in
`drafted/pultec/`, produced by the copperhead-then-akcli loop that `TOOLING.md`
describes. The eleven pages beside them are `lib/schgen/`'s own output, from the
model, by its templates and layout backend.

**What follows from it is NOT settled here**, and an agent must not settle it:
`lib/schgen/` is also the census, the netlist round-trip and the gates, and all
eleven boards now declare an `"sch"`, so its pages reach no build guide today.
**Whether it should go on producing drawings at all is his question to answer**,
and it is open.

---
## The four remaining Pultec pages on US Letter, centred

- **Sheets** the four centred Letter pages, each sha256 verified against the
  digest its own `RECORD.md` binds **before** the image was rendered from it:

  | Board | sha256 |
  | --- | --- |
  | `pultec-hi-boost` | `a1fa415966ad026c2448c25e65a7e267e51554853cb563399f62befc47bf668e` |
  | `pultec-low-boost` | `b9e42e6a90a7fee4a440760bc67df1968fd756325987327db84b434a565dbc59` |
  | `pultec-low-cut` | `5e1a4139918cf7ddb9a9f4588b2f3e04091539cd9d5830650bc95c359c8896db` |
  | `pultec-mid` | `d4b0b8cc6e3be35298cf1a240dcf8705bce655822224493670089df272138e2b` |

- **Produced by** the re-paper from `A4` to `USLetter` and the horizontal
  centring he directed on 2026-10-30, for `hi-boost`, `low-boost` and
  `low-cut`; `mid` was **re-drawn** from `A3` rather than re-papered.
- **Shown** 2026-10-31, as four PNGs rendered by `kicad-cli` 10.0.5 from the
  committed sheets at 2400 px wide, sent to his phone in the order
  `hi-boost`, `low-boost`, `low-cut`, `mid`, carrying one question and nothing
  else: *"Do you approve each of these four?"*
- **Verdict, verbatim:**

  > *"yes, approved"*

**THIS CLOSES THE GAP THE PRECEDING ENTRY LEFT OPEN BY NAME.** That entry said
of these same four boards: *"Those four are not recorded here as approved, and
the centring he directed has not been applied to them yet - so their bytes are
about to change again in any case."* The centring was applied, the bytes
changed, and these are the digests of the changed bytes.

**WHAT THIS ENTRY COVERS, AND IT IS EXACTLY FOUR SHEETS.** The four digests
above, as rendered and shown. §5 binds: approval is state the reviewer writes,
never derived and never widened by an agent reading a sentence generously. It
is not a verdict on a build guide, on a board layout, on `pt2399-core` or on
any `transistor-preamp` page, and it does not transfer to any later byte of
these four - a re-paper, a re-centre or a single moved label puts a page back
in front of him.

**WHY THE PREVIOUS VERDICTS ON THESE FOUR BOARDS DID NOT TRANSFER, recorded
because an agent got it wrong in the session that produced this entry.** Each
of these boards was approved earlier, at `A4` or `A3`. A verdict is bound to a
sha256, so the re-paper and the re-draw left four verdicts bound to bytes that
no longer existed, and the pages were awaiting re-approval from the moment
their bytes changed - which the four `RECORD.md` files said plainly and a
controller's dispatch brief contradicted, claiming five approved pages. **The
records were right and the summary was wrong.** The cheap check that settles it
at any time: of the digests in this file, count how many equal a sheet's
present bytes.

---

## transistor-preamp-staged, copperhead draft repaired with akcli

- **Sheet** `drafted/transistor-preamp/transistor-preamp-staged/transistor-preamp-staged.generated-do-not-edit.kicad_sch`,
  sha256 `e6165baac555523691a400441245d4c14babb0301881dcfcb350702ba63e7775`
- **Produced by** `make draw` from the intent `drawingIntent()` generates from
  the model, as one copperhead group, then one akcli op-list and literal text
  edits. Every part was moved in the repair pass: the coordinates and
  orientations are agent-placed, not copperhead's. The page's `RECORD.md` has
  the detail.
- **Shown** 2026-11-01, as two renders side by side: copperhead's draft as
  `make draw` wrote it, re-papered, and the repaired page, rendered by
  `kicad-cli` 10.0.5 from the sheet above
- **Verdict, verbatim:**

  > *"The repaired drawing looks great"*

**WHAT THIS ENTRY DOES NOT CLAIM.** He did not use the word "approved", and §5
does not let an agent supply it. Nor did he rule on whether this page replaces
`circuits/transistor-preamp/staged-board.kicad_sch`, the sheet the board's
`perfboard.json` names and the build guide prints. Both are his to state.

**THEN, THE SAME DAY, ON PROMOTION, verbatim:**

> *"This drawing is better than my hand-drawn one—it fits on the page, where
> mine doesn't. Let's promote this new drawing to the canonical schematic"*

Done in `288bd0a`: `circuits/transistor-preamp/staged-board.kicad_sch` is now
this page plus hidden Footprint fields set from the model and minus the title
block's "generated - do not edit" line, sha256
`402e0f383660892a8f794063c3629fa10e7001b20c305e405f4542dee0635493`. A 150 dpi
render of it differs from the page he reviewed in two title-block lines: the
file name (`staged-board.kicad_sch` versus
`transistor-preamp-staged.generated-do-not-edit.kicad_sch`) and the absence of
the "generated - do not edit" comment, which the reviewed page shows and the
promoted page does not. Those bytes are not the ones his verdict above binds
to, and this entry does not claim they are.

**ERC on the promoted sheet, from `circuits/transistor-preamp/` (its own
directory, empty `sym-lib-table`):** 0 errors, 7 warnings - the same 4
`lib_symbol_issues` (library `copperhead_power` not configured) and 3
`lib_symbol_mismatch` (the embedded 2N3904) the drafted copy's `RECORD.md`
records for its own directory. The old hand sheet did not have these; the
owner chose to keep copperhead's power symbols (see the Decisions table in
`docs/superpowers/specs/2026-11-01-staged-preamp-copperhead-drawing-design.md`).

**THE PROMOTION ALSO DROPPED A TEXT BLOCK, AND NO EARLIER ENTRY HERE SAID SO.**
The sheet `288bd0a` replaced carried one text block - **STARTING SETTINGS**
(each leg's total and trim value for RV1-RV4, the 2B variant, "pull C1"), the
Q2 emitter-follower measurement instructions, and **PANEL CONTROLS** (what
DRIVE, CHARACTER and TRANSFORMER DRIVE do) - which is
`circuits/transistor-preamp/staged-board.ts`'s `schematicNotes()`. The promoted
page carries no such block; its only `(text ...)` is the group caption.
`perfboard.json` names this sheet and `make guide` prints it as the build
packet's schematic page, so the build packet no longer prints the starting
trim positions or the panel-control explanations anywhere. `schematicNotes()`
is not restored here and the sheet is not changed to add it back - that would
change bytes the owner has not seen. **Open question for the owner:** should
the notes go back on the page (for example as an akcli text placement in the
free area this page's `RECORD.md` measures), or should the build guide print
`schematicNotes()`'s strings on its own schematic page instead? Tracked as a
row in the Decisions table of
`docs/superpowers/specs/2026-11-01-staged-preamp-copperhead-drawing-design.md`.
**Answered the same day:** *"into the build guide"* - the guide prints them as
**Build notes** from the circuit's `guideNotes()` export (`f566b0d`).

**THEN, 2026-11-02, THE PROMOTED SHEET CHANGED.**
Per `docs/superpowers/specs/2026-11-02-staged-preamp-fixed-stage-one-design.md`,
the staged board's stage 1 is fixed at the values tuned on the buffered board,
and `circuits/transistor-preamp/staged-board.kicad_sch` was repaired in place to
match: RV1-RV4 deleted, R1 820K, R2 270K, R3 2.7K, C1 straight to GND, nothing
outside stage 1 moved. sha256
`402e0f383660892a8f794063c3629fa10e7001b20c305e405f4542dee0635493` ->
`31a5e0c47ebf3a2ee1d94e6d3c0d62d534137e86690863abfbe9411fba04422e`. The repair and
its replay are in `drafted/transistor-preamp/transistor-preamp-staged/repair/`,
and that page's `RECORD.md` has the before/after measurements. ERC on the new
sheet from `circuits/transistor-preamp/`: 0 errors, 7 warnings, the same kinds
as above.

- **Shown** 2026-11-02, as three renders together: this sheet (sha256
  `31a5e0c4...` above, rendered by `kicad-cli` 10.0.5 from those bytes), and the
  re-placed stripboard `boards/transistor-preamp-staged/transistor-preamp-staged.perfboard.vrt`
  (sha256 `4e579f9872a0d844972f843562051f7afffadc7f21ed853d2c8bfe5ad6d2ebb9`) by
  designator and by value
- **Verdict, verbatim:**

  > *"looks good"*

**WHAT THIS ENTRY DOES NOT CLAIM.** He did not use the word "approved", and §5
does not let an agent supply it. The same message carried the fork fix spec;
the verdict is recorded against the three renders, which are what was asked
about, and not as a ruling on that spec's open questions.

---

## h7-carrier, copperhead draft repaired with akcli, with C4

- **Sheet** `drafted/h7-platform/h7-carrier/h7-carrier.generated-do-not-edit.kicad_sch` (deleted at the h7 carrier loopback plan's Task 5 by its ruling 11, replaced by the hierarchical project; sha256 `c9355a88d72d589edccc457b3648e0141baf9f5cceb231adb94c3af69061d8f8`, last held by commit `7b4d26caebec5b15577b2122ce17be6edd694513`),
  sha256 `c9355a88d72d589edccc457b3648e0141baf9f5cceb231adb94c3af69061d8f8`
  (commit `6d498a0`)
- **Produced by** `make -C boards/h7-carrier draw` from the intent
  `drawingIntent()` generates from `circuits/h7-platform/carrier-board.ts`, as one
  copperhead group, then two akcli op-lists and literal text edits; every part
  position and wire is agent-authored. The page's `RECORD.md` and
  `repair/REPLAY.md` have the detail.
- **Shown** 2026-11-12, as the 150 dpi PNG and the committed SVG of this sheet,
  with the question *"What is your verdict on this carrier page?"* An earlier
  page (sha256 `dc9e93ea4ca6f42249df5faf7004965f83396db9f0c8e366474ca3e3ec5252af`)
  was shown first and withdrawn unjudged when issue 30 found the sense-node
  capacitor missing from the model.
- **Verdict, verbatim:**

  > *"ok, approved"*

**WHAT THIS ENTRY DOES NOT CLAIM.** The words came after an exchange about the
issue 30 follow-up review, in which the settling-time bound was corrected
(`022e172`, analysis only; the sheet's bytes are unchanged). The page verdict was
the one request open to the owner, and it is recorded against this sheet on that
reading; the owner may correct it. It is not a clearance of the circuit:
VBUS-HOTPLUG stays open and the carrier's USB sense path is not cleared for
physical bring-up ([decisions.md](../h7-platform/decisions.md) CR-CARRIER-VBUS-SENSE-CAP).
It covers none of the controller rulings the page rests on, each of which the
owner may still override.

---

## h7-module power page, copperhead draft repaired with akcli

- **Sheet** `drafted/h7-platform/h7-module/power.kicad_sch`,
  sha256 `906f454928df01a8c32826a277f041e2a3151fef8ac69a967f14f7abf8b7875f`
  (commit `7272b8d`)
- **Produced by** `make -C boards/h7-module draw`, from the intent built off the
  `power` block of `circuits/h7-platform/module-board.ts` (`module/power.ts`). The
  draft was repaired with akcli op-lists and literal text edits; every part
  position and wire is agent-authored. The page's `RECORD.md` and
  `repair/power/` have the detail.
- **Shown** 2026-11-12, as the 150 dpi PNG and the committed SVG of this sheet,
  with the question *"What is your verdict on this module power page?"*
- **Verdict, verbatim:**

  > *"approved"*

**WHAT THIS ENTRY DOES NOT CLAIM.** The word came after an exchange about the
issue 32 review. That review found one gap, in the verifier rather than the page:
it did not fail on ERC errors. The gap was fixed in `f3bb79b`, and the sheet's
bytes did not change. The page verdict was the one request open to the owner, and
it is recorded against this sheet on that reading; the owner may correct it.

It is not a clearance of the circuit. Three items stay open:
- MODULE-POWER-PARTS-TO-MODEL, the 26.3 V ratings;
- MODULE-BUCK-LOOP-STARTUP;
- MODULE-3V3-BUDGET.

It covers none of the controller rulings the page rests on, each of which the
owner may still override: CR-MODULE-PAGE-RAILS, CR-MODULE-INDUCTANCE-NOTATION,
CR-MODULE-SUBOHM-RKM, and [the PWR_FLAG admission](../h7-platform/decisions.md#cr-module-pwr-flags). It covers only this one page
of the module, not the root or the other eleven blocks.

---

## h7-module interface, clock, reset_boot, swd, usb_dfu and id_strap pages, copperhead drafts repaired with akcli

- **Sheets:**
  - `drafted/h7-platform/h7-module/interface.kicad_sch` sha256 `0cfb3dac4f7a8c8f63c965390c36897a0f21793d865e379070d6d610cd028296` (commit `b0d3c00`)
  - `drafted/h7-platform/h7-module/clock.kicad_sch` sha256 `83f751b213f71266095f3826df5283bc5ae53208d95f4757f5d53824a83b55b1` (commit `e7404b4`)
  - `drafted/h7-platform/h7-module/reset_boot.kicad_sch` sha256 `ca60cfca271a78d79085015c5d5ffa6b7a7812701842b81b00adaec6f4954397` (commit `2b7dde8`)
  - `drafted/h7-platform/h7-module/swd.kicad_sch` sha256 `486923651c80caf44123005ed47fcb5a756c128674a052a4f99727a96b8cfef8` (commit `056ea0d`)
  - `drafted/h7-platform/h7-module/usb_dfu.kicad_sch` sha256 `80947ededbb593f37bd87d6e838d232557dfc07c6f6d147ac6257cca5f5a299f` (commit `58267d6`)
  - `drafted/h7-platform/h7-module/id_strap.kicad_sch` sha256 `7649af4311431f60b159a7d6717c26d136ed3311182f3d5330f11a44eba6cf09` (commit `115b170`)
- **Produced by** `make -C boards/h7-module draw`, one intent per block of
  `circuits/h7-platform/module-board.ts`. Each draft was repaired with akcli
  op-lists and literal text edits, and every part position and wire is
  agent-authored. The module's `RECORD.md`, one section per page, and
  `repair/<block>/` have the detail.
- **Shown** 2026-11-12, as one 150 dpi PNG per sheet, the six together, with the
  question *"What is your verdict on each of these six module pages: interface,
  clock, reset and boot, debug header, USB update socket, and ID strap?"* The
  qspi page, drawn in the same group, was held back and not shown, because its
  per-block ERC check failed for want of a cross-page driver.
- **Verdict, verbatim:**

  > *"approved. proceed"*

**WHAT THIS ENTRY DOES NOT CLAIM.** One word answered a question about six pages,
and it is recorded against each of the six sheets on that reading; the owner may
correct it for any one of them. It is not a clearance of any circuit, and it
covers none of the controller rulings these pages rest on, each of which the
owner may still override: CR-MODULE-PAGE-RAILS, CR-MODULE-PWR-FLAGS,
CR-MODULE-HSE-LOAD, CR-MODULE-SUPERVISOR-SYMBOL, CR-MODULE-SWD-HEADER,
CR-MODULE-USB-ESD, CR-MODULE-USB-C-PINS, CR-MODULE-ID-STRAP-VALUES and
CR-MODULE-ID-STRAP-PIN. The last of these carries an unchecked condition, the
PC2_C analog switch, which stays open. The entry covers neither the qspi page nor
the module's root.

---

## h7-module qspi, vdda, sdram and decoupling pages, copperhead drafts repaired with akcli

- **Sheets:**
  - `drafted/h7-platform/h7-module/qspi.kicad_sch` sha256 `a9578cf6b8bc881ce1cd57d98c862a80241e772c9e7e687195b897e33ca23ea1` (commit `1a2078f`)
  - `drafted/h7-platform/h7-module/vdda.kicad_sch` sha256 `7f066a9ab786252b592d14ffaa8886e934876bcc678666b73c1922f06eee2444` (commit `2245ac7`)
  - `drafted/h7-platform/h7-module/sdram.kicad_sch` sha256 `0812ab0287bdb8e126f8bd3b2d4a09e54251ee6dc0e62e784d871b9947a48bcf` (commit `0f06844`)
  - `drafted/h7-platform/h7-module/decoupling.kicad_sch` sha256 `8d20ff5196f59330bb77424024d856124808d3d49c5affe89db56f7516c416cb` (commit `03caf6f`)
- **Produced by** `make -C boards/h7-module draw`, one intent per block of
  `circuits/h7-platform/module-board.ts`. Each draft was repaired with akcli
  op-lists and literal text edits; every part position and wire is
  agent-authored. The module's `RECORD.md`, with one section per page, and
  `repair/<block>/` have the detail.
- **Shown** 2026-11-12, as 150 dpi PNGs, with two questions:
  - qspi alone, once its per-block check passed: *"What is your verdict on this
    module QSPI flash page?"*;
  - then the other three together: *"What is your verdict on each of these
    three module pages: VDDA filter, SDRAM, and MCU decoupling?"*.
- **Verdict, verbatim:**

  > *"approved"*

**WHAT THIS ENTRY DOES NOT CLAIM.** The word came after a message about the mcu
page's VCAP rule-check error. That message described a controller ruling and
closed by listing these four pages' verdicts as the open requests to the owner.
The word is recorded against these four sheets on that reading, and the owner
may correct it for any one of them.

**It is not recorded as an owner decision on that ruling.** The ruling is
CR-MODULE-VCAP-ERC, and v1 left its exclusion awaiting an owner sign-off. It
stays a controller ruling the owner may override. This entry also does not cover
the mcu page, which has not been shown, or the module's root.

It is not a clearance of any circuit. VDDA-DAMPING-LEG, VDDA-WIDEBAND,
MODULE-BUCK-LOOP-STARTUP and the bring-up rows stay open.

It covers none of the controller rulings these pages rest on, each of which the
owner may still override:
- CR-MODULE-PAGE-RAILS
- CR-MODULE-PWR-FLAGS
- CR-MODULE-CROSS-PAGE-DRIVERS
- CR-MODULE-PORT-LABEL-CHECK
- CR-MODULE-VDDA-BANK
- the bead value rule
- CR-MODULE-SUBOHM-RKM

---

## h7-module mcu page, the changed reset_boot page, and the module's root sheet

- **Sheets:**
  - `drafted/h7-platform/h7-module/mcu.kicad_sch` sha256
    `c3d780a2ec08d385c4fe777c288f851f3c8803754cf995c6cb6f1da49539f981` (commit `674a91f`)
  - `drafted/h7-platform/h7-module/reset_boot.kicad_sch` sha256
    `00407478a4357332aa46164387305ba433dec173796b8d343d3bad86e09bdd24` (commit `3889312`).
    This supersedes the approved `ca60cfca…` above. Only U5's symbol changed:
    it is now the C4 project symbol `h7-platform:TLV803EA30DBZR`, whose pin 2 is
    open collector, under the amended CR-MODULE-SUPERVISOR-SYMBOL.
  - `drafted/h7-platform/h7-module/h7-module.kicad_sch`, the root, sha256
    `3590b959500bd1a3d359915094601450f5437ce071a644dad084aa20e98a99ed` (commit `75c4b6f`),
    with `h7-module.kicad_pro` sha256
    `62905f75e8abc6cf0890616b8021b8a31140395b01575e817e372bbd6f09a5a0`
- **Produced by:** the mcu page and reset_boot as the other block pages were.
  The root was built by `tools/draught/assemble-root.ts` with its packing
  arrangement (CR-MODULE-ROOT-FITS-LETTER). The module's `RECORD.md` has the
  detail.
- **Shown** 2026-11-12, as 150 dpi PNGs, with two questions:
  - for mcu alone: *"What is your verdict on this module MCU page?"*
  - for the other two together: *"What is your verdict on each of these two
    pages: the changed reset and boot page, and the module's top-level sheet?"*
- **Verdict, verbatim:**

  > *"approved"*

**WHAT THIS ENTRY DOES NOT CLAIM.** One word came after a message listing these
three verdicts as the ones open to the owner. It is recorded against each of the
three sheets on that reading, and the owner may correct it for any one of them.

It does not record an owner decision on any controller ruling. These remain the
controller's, and the owner may override them:
- CR-MODULE-VCAP-ERC (v1's exclusion awaited an owner sign-off);
- the amended CR-MODULE-SUPERVISOR-SYMBOL;
- CR-MODULE-CROSS-PAGE-DRIVERS;
- CR-MODULE-PWR-FLAGS;
- CR-MODULE-ROOT-PROJECT-FILE;
- CR-MODULE-ROOT-FITS-LETTER.

It is not a clearance of the module circuit. These rows stay open:
- MODULE-POWER-PARTS-TO-MODEL;
- MODULE-BUCK-LOOP-STARTUP;
- MODULE-3V3-BUDGET;
- VDDA-DAMPING-LEG;
- VDDA-WIDEBAND;
- the bring-up rows.

---

## h7-pedal interface, entry, pf, modsw, prail, ldo_vmid, usb, midi_i2c and fsw_led pages, copperhead drafts repaired with akcli

- **Sheets:**
  - `drafted/h7-platform/h7-pedal/interface.kicad_sch` sha256 `963777f3bf9df9c3b5d966ce48c71bf76071f902c716f88a65b07c621b88822a` (commit `25a2f97`)
  - `drafted/h7-platform/h7-pedal/entry.kicad_sch` sha256 `5352fd5b917c96520681efa8421b8b63d9a0f92345156c776044f48708af0736` (commit `22a0d1d`)
  - `drafted/h7-platform/h7-pedal/pf.kicad_sch` sha256 `7096a9befaf2e62b42218a2153a34fa317fc9cad0a1ad5e1ae9c0d198a4b2385` (commit `d742a3a`)
  - `drafted/h7-platform/h7-pedal/modsw.kicad_sch` sha256 `89ed82bcbc60b4e2f075257768f68a4a66370348dc5db4e7c4b9632ca3099dc2` (commit `0eff293`)
  - `drafted/h7-platform/h7-pedal/prail.kicad_sch` sha256 `f440c0c355718e6e280f955abe1ef8df8f2075cf89d5866f3ef854f90ae15780` (commit `19414c9`)
  - `drafted/h7-platform/h7-pedal/ldo_vmid.kicad_sch` sha256 `584cdc4ce97d96875c2c2b76a9504e99997eb1a21623668b7feb7202e6f96ecd` (commit `19414c9`)
  - `drafted/h7-platform/h7-pedal/usb.kicad_sch` sha256 `efe062770501a63ad44dfe33558fcb54f7bd6676b5bab682b25278317aecb653` (commit `37aaf63`)
  - `drafted/h7-platform/h7-pedal/midi_i2c.kicad_sch` sha256 `fb12cf76ea6924f8cc1a983c9eaed4f85a004e15e399836941852d0e818afc4f` (commit `0185444`)
  - `drafted/h7-platform/h7-pedal/fsw_led.kicad_sch` sha256 `de6b3e173b854daef218356aa2ade4c1b66cdd5277eed411b969780865fb2021` (commit `33b210c`)
- **Produced by** one copperhead intent per block of `circuits/h7-platform/pedal-board.ts`,
  each draft repaired with akcli op-lists and literal text edits; every part position and
  wire is agent-authored. The pedal's `RECORD.md`, one section per page, and
  `repair/<block>/` have the detail.
- **Shown** as 150 dpi PNGs in four messages, each carrying only a question:
  - *"What is your verdict on each of these two pedal pages: the module socket (interface) and the DC power entry (entry)?"*
  - *"What is your verdict on each of these two pedal pages: the power-fail circuit (pf) and the module power switch (modsw)?"*
  - *"What is your verdict on each of these two pedal pages: the rail supply (prail) and the mid-rail reference (ldo_vmid)?"*
  - *"What is your verdict on each of these three pedal pages: the USB port (usb), MIDI and I²C (midi_i2c), and the footswitches and LEDs (fsw_led)?"*
- **Verdict, verbatim** (2026-11-13):

  > *"schematics approved"*

**WHAT THIS ENTRY DOES NOT CLAIM.** One message answered four questions about nine pages,
and it is recorded against each of the nine sheets on that reading; the owner may correct
it for any one of them. It covers no page not yet shown: controls_a, controls_b, expr_ref,
the codec group, the analog group and the pedal's root. It is not a clearance of the pedal
circuit, and it records no owner decision on any controller ruling these pages rest on (the
CR-PEDAL-* entries each page's `RECORD.md` section cites, among them CR-PEDAL-POPULATION,
CR-PEDAL-MIDI and CR-PEDAL-CROSS-PAGE-POWER-DRIVERS); each stays the controller's, and the
owner may override it. The open rows those pages name, MIDI-OUT-CONNECTOR,
I2C-EXPANSION-CONNECTOR and MIDI-IN-RECEIVER-STOCK among them, stay open.

---

## h7-pedal controls_a, controls_b and expr_ref pages, copperhead drafts repaired with akcli

- **Sheets:**
  - `drafted/h7-platform/h7-pedal/controls_a.kicad_sch` sha256 `0e01516c5059915c4bc1b9b22d711689c7f5311af0c78d22bbc7cda3fbdd5888` (commit `9cd04ce`)
  - `drafted/h7-platform/h7-pedal/controls_b.kicad_sch` sha256 `cd3f1a0869064b31cd5d9302e188614e4fb6f58e74481c8c2ae342644f0da9db` (commit `56f23df`)
  - `drafted/h7-platform/h7-pedal/expr_ref.kicad_sch` sha256 `f85af0345995f4a4b162ecbe287849ebbcbbdaa6eea9b06f229dab14b011539c` (commit `f71f61e`)
- **Produced by** as the nine pedal pages above; the pedal's `RECORD.md` and `repair/<block>/` have the detail.
- **Shown** 2026-11-13 as 150 dpi PNGs, twice, the second time at the owner's request
  ("Present the three pages again"), each time with only the question *"What is your verdict on
  each of these three pedal pages: control positions 1–3 (controls_a), control positions 4–6
  (controls_b), and the expression-pedal reference (expr_ref)?"* The sheets were unchanged between
  the two showings.
- **Verdict, verbatim** (2026-11-13):

  > *"approved"*

**WHAT THIS ENTRY DOES NOT CLAIM.** One word answered a question about three pages, and it is
recorded against each of the three sheets on that reading; the owner may correct it for any one
of them. expr_ref verifies with one declared ERC allowance, U12's ST against the PWR_FLAG on GND,
under CR-PEDAL-LM66100-ST-ERC; the verdict records no owner decision on that ruling, on
CR-PEDAL-POPULATION (both fits of each control position drawn), or on any other controller ruling
these pages rest on. Each stays the controller's, and the owner may override it. It covers no page
not yet shown and the pedal's root, and it is not a clearance of the circuit; EXPR-JACK-CONTACT-MAP
stays open.

---

## h7-pedal jacks_byp, in_fe, adc_drv and out pages, copperhead drafts repaired with akcli

- **Sheets:**
  - `drafted/h7-platform/h7-pedal/jacks_byp.kicad_sch` sha256 `2ad7be98ed45efb192ccd5dc4a56f892bc009c6b3c98beb4d3d3a0de7565c489` (commit `c0a6f39`)
  - `drafted/h7-platform/h7-pedal/in_fe.kicad_sch` sha256 `37049f7c8c5bb7894936c2ae6df4e62d10ef8aceaa6d7e939ad224e11bb196d2` (commit `5e0496d`)
  - `drafted/h7-platform/h7-pedal/adc_drv.kicad_sch` sha256 `7b35259f9717da2d34344fb030f0ba8d46db3c6001b41a04aa9c092a49da5079` (commit `f9e0df6`)
  - `drafted/h7-platform/h7-pedal/out.kicad_sch` sha256 `3bd4e4a006bdb52f2bd8bf21b81eafdbc85dc964bfc5285d60c14d06efa4da0a` (commit `e8c8f63`)
- **Produced by** as the other pedal pages; the pedal's `RECORD.md` and `repair/<block>/` have the detail.
- **Shown** 2026-11-13 as 150 dpi PNGs with only the question *"What is your verdict on each of these four
  pedal pages: the jacks and bypass relays (jacks_byp), the audio input (in_fe), the codec-input drivers
  (adc_drv), and the output stage (out)?"*
- **Verdict, verbatim** (2026-11-13):

  > *"four pages approved"*

**WHAT THIS ENTRY DOES NOT CLAIM.** The verdict is recorded against each of the four sheets; the owner
may correct it for any one of them. It records no owner decision on the controller rulings these pages
rest on (CR-PEDAL-ANALOG-READINGS, among them the R_O and output-ESD readings; CR-PEDAL-NETS-AMENDED;
the relays as `ic` packages), each of which stays the controller's and the owner may override. It
covers neither the codec_sup, sai_iso and codec pages, whose verdicts are still open, nor the pedal's
root. It is not a clearance of the circuit: PEDAL-ANALOG-PARTS-TO-MODEL, BYPASS-PARTS-TO-MODEL, the
relay footprint check and the failsafe half of CONTRACT-MODEL-CHECK stay open.

---

## h7-pedal root sheet, assembled by assemble-root.ts

- **Sheet:** `drafted/h7-platform/h7-pedal/h7-pedal.kicad_sch` sha256 `d45839b414cced93c076514fc225cbcb82385e20bf55b7454ad9ebbdf5531d37` (commit `4a45bb8`), with
  `h7-pedal.kicad_pro` sha256 `f2c88fa30a87d948403e3cfd36d4d4e0a52e85a7fe804fb022280d10e28c194b`.
- **Produced by** `tools/draught/assemble-root.ts` over the 19 committed pedal pages, with its
  `.kicad_pro`; the pedal's `RECORD.md` root section has the detail. `verify-root.sh` passes: the root
  export against `h7Pedal()` with 0 disagreements, every component once, the cross-page drivers found,
  and root ERC 0 errors with two excluded violations.
- **Shown** 2026-11-13 as a 150 dpi PNG with only the question *"What is your verdict on the pedal's
  top-level sheet?"* The fix round after it changed neither the sheet's nor the project file's bytes.
- **Verdict, verbatim** (2026-11-13):

  > *"top-level sheet approved"*

**WHAT THIS ENTRY DOES NOT CLAIM.** It records no owner decision on the controller rulings the root
rests on (CR-PEDAL-ROOT-FLAG-EDGE-SLOT, CR-PEDAL-ROOT-MIDI-PIN4-ERC, CR-PEDAL-LM66100-ST-ERC and its
root key, CR-PEDAL-CROSS-PAGE-POWER-DRIVERS), each of which stays the controller's and the owner may
override. It covers neither the codec_sup, sai_iso and codec pages, whose verdicts are still open,
nor a frozen contract (CONTRACT-FREEZE stays open), and it is not a clearance of the pedal circuit.

---

## h7-pedal codec_sup page, copperhead draft repaired with akcli

- **Sheet:** `drafted/h7-platform/h7-pedal/codec_sup.kicad_sch` sha256 `9f98870190e4b1207c005494b73ec8fb75f2f48857df9723e612a96902ce3147` (commit `32e789f`)
- **Produced by** as the other pedal pages; the pedal's `RECORD.md` and `repair/codec_sup/` have the detail.
- **Shown** 2026-11-13 as a 150 dpi PNG, first with sai_iso and codec under the question *"What is your
  verdict on each of these three pedal pages: the codec supply (codec_sup), the audio data-line isolation
  (sai_iso), and the codec (codec)?"*, then alone at the owner's request ("show me the drawing") with
  *"What is your verdict on the codec supply page (codec_sup)?"*
- **Before the verdict** the owner asked to be walked through the page and then: *"I don't have the
  electrical engineering expertise to decide. Is the design backed by best practices and prior art and
  has it been reviewed?"* The controller answered that each part follows its manufacturer's example circuit
  (SBVS386E Figure 8-1, SLVSES2J section 9.2, SLAS533B's sequencing and clock requirements), that D20, D21
  and D22 are the owner's own approvals, that the S1 analyses and every review in this repository were by
  agents and checked transcription, not soundness, that no qualified human engineer has reviewed it, that
  bench-only rows (PCM3060-POR-XO-START, IF-PD-1-MEASURE, LDO-PSRR-SPUR) stay open, and that a verdict here
  is a verdict on the drawing and not a clearance of the circuit.
- **Verdict, verbatim** (2026-11-13):

  > *"approved"*

**WHAT THIS ENTRY DOES NOT CLAIM.** The owner said they lack the expertise to judge the circuit; the verdict
is recorded as a verdict on the drawing only. It is not a clearance of the codec domain's design, which no
qualified engineer has reviewed, and it records no owner decision on the controller rulings this page rests
on (CR-PEDAL-DIGITAL-READINGS, CR-PEDAL-POPULATION). It does not cover sai_iso or codec, whose verdicts are
still open.

---

## h7-pedal sai_iso and codec pages, copperhead drafts repaired with akcli

- **Sheets:**
  - `drafted/h7-platform/h7-pedal/sai_iso.kicad_sch` sha256 `ffc831855bd99856e6c84610169623a34f99ca50e15a834fccb0b23251cff9c8` (commit `d018191`)
  - `drafted/h7-platform/h7-pedal/codec.kicad_sch` sha256 `1c17ed164ce98f749cb2db3a88f815e59d10ed82d92b5ca5a924952f4c414588` (commit `68c26d2`)
- **Produced by** as the other pedal pages; the pedal's `RECORD.md` and `repair/<block>/` have the detail.
- **Shown** 2026-11-13 as 150 dpi PNGs, first with codec_sup, then again at the owner's request ("show them to
  me") with only the question *"What is your verdict on each of these two pedal pages: the audio data-line
  isolation (sai_iso) and the codec (codec)?"* The sheets were unchanged between the showings.
- **Verdict, verbatim** (2026-11-13):

  > *"approved"*

**WHAT THIS ENTRY DOES NOT CLAIM.** One word answered a question about two pages, and it is recorded against
each sheet on that reading; the owner may correct it for either. Earlier the same day, on codec_sup, the owner
said they lack the electrical engineering expertise to judge the circuit and was told no qualified engineer has
reviewed the codec domain; this verdict is recorded on the same footing, a verdict on the drawing and not a
clearance of the circuit. It records no owner decision on the controller rulings these pages rest on
(CR-PEDAL-POPULATION and its CODEC-10 note, CR-PEDAL-PCM3060-VALUES, CR-PEDAL-CODEC-VIN-AWAITING-ERC and its
amendment), each of which stays the controller's and the owner may override; and it closes none of the open
rows the codec domain carries.

---

## h7-carrier root sheet and carrier (cut one) page, hierarchical project

- **Sheets:**
  - `drafted/h7-platform/h7-carrier/h7-carrier.kicad_sch` sha256 `2363b45b044eaaebac19ad9e5d079dfa95dc4d6d078b5d5b005fe02a253980fd` (commit `7b4d26ca`), with
    `h7-carrier.kicad_pro` sha256 `f8455b60df6f63e4dbe2ee678979d13da30b9198c36dc3239546eb4e2b626aae`.
  - `drafted/h7-platform/h7-carrier/carrier.kicad_sch` sha256 `ad8e151c0b34fa818802fea7285e2f92dfbe72a21f66033dbcfb4c296b4af695` (commit `73eae345`)
- **Produced by** the h7 carrier loopback plan's Task 5: the carrier page repaired from the flat page
  (its earlier verdict stays bound to the flat sha256 `c9355a88...` above), re-repaired under that plan's
  controller ruling 12 so only shared nets are ports; the root by `tools/draught/assemble-root.ts` over
  the six carrier pages. The carrier's `RECORD.md` and `repair/` have the detail. `verify-root.sh` passes:
  the root export against `h7Carrier()` with 0 disagreements, every component once, the cross-page
  drivers found, and root ERC 0 errors with no allowance.
- **Shown** 2026-11-30 as SVG renders, the root then the carrier page, with only the question *"The
  first is the top-level sheet, the second is the redrawn carrier page. What is your verdict on each?"*,
  and again at the owner's request ("Please show the two pages you want verdicts on") with *"First the
  top-level sheet, then the redrawn carrier page. What is your verdict on each?"* The sheets were
  unchanged between the showings; the fix round between them changed no drafted page.
- **Verdict, verbatim** (2026-11-30):

  > *"good. both approved"*

**WHAT THIS ENTRY DOES NOT CLAIM.** It records no owner decision on the controller rulings these pages
rest on (the loopback plan's rulings 11 and 12, CR-CARRIER-BLOCKS, CR-CARRIER-DESIGNATORS,
CR-CARRIER-PF-TRIP, CR-CARRIER-DUMMY-LOADS), each of which stays the controller's and the owner may
override. It does not cover the carrier's codec_5v, codec_sup, codec, sai_iso and loopback pages, whose
verdicts on this board are still open, and it is a verdict on the drawings, not a clearance of the
carrier circuit.

---

## h7-seed-prototype, all thirteen block pages and the root sheet, copperhead drafts repaired with akcli

- **Sheets** (all under `drafted/h7-seed-prototype/h7-seed-prototype/`):
  - `power.kicad_sch` sha256 `04de203124523b6b6910351f38f53ade64f923c5311ca741e01fb8579e9c9f46` (commit `4eff92f9`)
  - `seed.kicad_sch` sha256 `1a7d6a6da2e2307c948fe063b3b8d939bc66be804ea7584a5a9730d3b630d0cf` (commit `56f5437f`)
  - `bypass.kicad_sch` sha256 `0d626f4227f15685d6b22aaf0d6749ac0f7916040e9e1a98f37f1835fd9dd31a` (commit `017afb7f`)
  - `audio_in.kicad_sch` sha256 `2ff51093b32db564efcaa798ec3769137b27ae083ee9cdd4c4ece3f16dcc4c6b` (commit `5f41c320`)
  - `audio_out.kicad_sch` sha256 `4328846b574ffe57a858ee7263379965b2d86d55176836fbdd97e78637b8e076` (commit `82c731d8`)
  - `codec.kicad_sch` sha256 `be6067528a82c2373156af3b7cddb326a047829b64e820dac344a2b39e9bda01` (commit `56f5437f`)
  - `codec_sup.kicad_sch` sha256 `bc7da50b90156c9f434ac35d93929122acec088850912d9a6174e7c161a581d2` (commit `56f5437f`)
  - `sai_iso.kicad_sch` sha256 `30e23d2d0f3865c12fae552718f9ecf28fa50eea93345034ac15e59cede7f9e9` (commit `56f5437f`)
  - `adc_drv.kicad_sch` sha256 `0efb4c7b05348f9152a96dd9f82ce928b2cdf3823b6ec2bd500ef8325b76d50a` (commit `56f5437f`)
  - `supply.kicad_sch` sha256 `a8cd2ea1abbd39e4d4a41357dea8407305b45c0516579f571040b57db871ae2b` (commit `218cf56c`)
  - `diff.kicad_sch` sha256 `a4ef8fcc928d2092cfd5c6b743e069f80b8b002c4edbfdee661d3ef940914c33` (commit `218cf56c`)
  - `panel.kicad_sch` sha256 `1c4781b6e411a8b2227d39549ec47789027c3244cc3815662edad4ac37173813` (commit `be6f1ff3`)
  - `io.kicad_sch` sha256 `b174d6744d83f7356938e23b3ec3bbd570a320df556d00aa3de81e507f492a33` (commit `be6f1ff3`)
  - `h7-seed-prototype.kicad_sch` (root) sha256 `8a1bda55582eb57d9f79ca1443bff4ea77a8ab1305d4820a9559a347a83b5fbc` (commit `d532f3be`), with
    `h7-seed-prototype.kicad_pro` sha256 `3057caf93454dc691779f0b034287d5f72e5748f758c60120cf58a502803f3f9`.
- **Produced by** the h7 Seed prototype schematic plan's Task 11: one copperhead intent per block of
  `circuits/h7-seed-prototype/board.ts`, each draft repaired with akcli op-lists and literal text edits; every
  part position and wire is agent-authored; the root by `tools/draught/assemble-root.ts`. The board's
  `RECORD.md` and `repair/` have the detail, and `repair/replay.sh` reaches every sha256 above.
  `verify.sh` passes on all thirteen pages and `verify-root.sh` on the root (0 disagreements with the
  model; ERC 0 errors on every sheet).
- **Shown** 2026-12-02 as the 300 dpi PNG renders under `renders/`, one page per message, each carrying
  only the question *"Page N of 13, <page>: what is your verdict on this page?"*, in the order power, seed,
  bypass, audio_in, audio_out, codec, codec_sup, sai_iso, adc_drv, supply, diff, panel, io; then the root
  with *"The root sheet, which links the 13 pages: what is your verdict on this page?"* No sheet changed
  while they were being shown (the one fix round in that time changed no sheet byte).
- **Verdicts, verbatim** (2026-12-02):
  - power: *"approved"*
  - seed: *"approved"*
  - bypass: *"ok, good. approved"*, after the owner asked *"explain again why we need a relay instead of a
    simple switch"* and was answered from OWN-01 and `docs/h7-platform/bypass-relay.md`
  - audio_in: *"approved"*
  - audio_out: *"approved"*
  - codec: *"approved"*
  - codec_sup: *"approved"*
  - sai_iso: *"approved"*
  - adc_drv: *"approved"*
  - supply: *"approved"*
  - diff: *"approved"*
  - panel: *"approved"*
  - io: *"approved"*
  - root: *"approved"*

**WHAT THIS ENTRY DOES NOT CLAIM.** It is a verdict on the drawings, not a clearance of the prototype
circuit. It records no owner decision on the controller rulings these pages rest on (the CR-SEED-* entries
in `docs/h7-seed-prototype/decisions.md`, among them CR-SEED-CODEC-NOTE, under which the codec page carries
the h7 pedal's CR-PEDAL-POPULATION note, and the h7 module and pedal page conventions the board's
`RECORD.md` cites); each stays the controller's, and the owner may override it. The owner's
*"ok, good."* on the bypass page answers the relay explanation; it is not read as a decision on any ruling.
It closes no open item and no bring-up check.

### Re-approval, 2026-12-03: the thirteen block pages after the Footprint change (plan 2, Task 6c)

The 2026-12-02 verdicts above are kept as history; for the thirteen block pages they bound sha256s that are
no longer the committed bytes. This re-approval binds the bytes now committed.

- **What changed** (plan 2 amendment 2, the owner 2026-12-02: *"footprints written into the schematic"*): the
  Footprint field of every placed symbol on the thirteen block pages, plus J13's and J15's Value on panel
  ("TSW-102-07-G-S" to "solder wire 0.25 mm²", CR-SEED-FSW-WIRE-PADS). Nothing else on any page. The root sheet
  did not change and keeps its 2026-12-02 verdict.
- **Sheets** (all under `drafted/h7-seed-prototype/h7-seed-prototype/`):
  - `power.kicad_sch` sha256 `9f47808b2bafbe0d02d3aec8aa342bcfa5dd3ead016faeedad2515f345ad7028`
  - `seed.kicad_sch` sha256 `0f5265426d49bf3f94c800349675c0f13ead734ed025ee7219d9d2282457de32`
  - `bypass.kicad_sch` sha256 `3b7367eb45fddb37aeb02d9fe890ed24e138ee0813e530dcdd7623c560ad93b8`
  - `audio_in.kicad_sch` sha256 `9b20408336c1114a306b4b5d6bb219fe5e00107b48a84743a2042346555572d4`
  - `audio_out.kicad_sch` sha256 `13b097df3f82d515460a4766eaf63aed74f65e010e8ff16b9a0276fbaa2801f7`
  - `codec.kicad_sch` sha256 `f990d81ce87679274b855b8b02ec0ff0563b9ef07cbcc20757482138c0f4e10f`
  - `codec_sup.kicad_sch` sha256 `5a42c793b890983006f994491161ed6364c8c8946399ebde52901c9281547f30`
  - `sai_iso.kicad_sch` sha256 `7b6c990f9e7b5afa82be0f4d3558f5fe080984c63d8298f858f09bac3c22b784`
  - `adc_drv.kicad_sch` sha256 `87a148a3115f6a4d0ac52f4e0f6d62908e44709b8f773eb269cd402984fe123c`
  - `supply.kicad_sch` sha256 `42114072905b6e0cd914a03f944be5f55197632e2d3b47241de72593bd394a3f`
  - `diff.kicad_sch` sha256 `d33462c88f7d66077de2aadf5d97ee6323922e59d820817523f8f32f9477382b`
  - `panel.kicad_sch` sha256 `c5486a76ee2036cf42232d218a41b1a9871d4b6c03caf9c1d5cb1dc7c2698948`
  - `io.kicad_sch` sha256 `f15fd1b496e923ffbab52d9eff6afac32434c89c6b3eda319636ed4482a941d4`
- **Shown** as the renders under `renders/`: the panel page's render with the question *"What is your verdict
  on the panel page?"*, and the other twelve pages' renders with the question *"What is your verdict on these
  twelve pages?"*
- **Verdict, verbatim** (2026-12-03): *"pages approved"*, read as covering all thirteen pages shown.
- **Not covered:** the project file `h7-seed-prototype.kicad_pro`, whose sha256 the root's 2026-12-02 entry
  cites. If plan 2 Task 6d adds board settings to it, that change is awaiting the owner and is recorded in the
  board's `RECORD.md`; this re-approval says nothing about it. The same limits as the entry above apply: a
  verdict on the drawings, not a clearance of the circuit or of any controller ruling.

---

## h7-seed-bench, all thirteen block pages and the root sheet, copperhead drafts repaired with akcli

- **Sheets** (all under `drafted/h7-seed-bench/h7-seed-bench/`, committed by `46e7eee3`):
  - `h7-seed-bench.kicad_sch` (root) sha256 `51e9023df2180a5f7c157a6c311dc5dab5dce6dd7a9304521cbb81213dd6bc36`, with
    `h7-seed-bench.kicad_pro` sha256 `b114d7ad32fc7e41be5eeda3fd7c8ae07e81335dbc094f587dbe4aa7a9de300a`
  - `power.kicad_sch` sha256 `5e14eb3498f4e8df948c5178887f400978590dedba80df3d523c59b5e6d2b0a3`
  - `seed.kicad_sch` sha256 `95b74408f80253b3587353f22c666153b6a14ede062c5cfa8e2cbe82c8e75580`
  - `bypass.kicad_sch` sha256 `ff2ea0db53beabcacbcd0b9eb8003c6d7743ba2ecd8af6d0c6f54b489e5bc0cb`
  - `audio_in.kicad_sch` sha256 `50bbf04eb309d4a84f3015bd2716dc8c329174e5031be6d60a6b4998d0144228`
  - `audio_out.kicad_sch` sha256 `fd1c0753084fba2e2851907e25fe36ec917328d7a007b64aa17bf3dbc1c315a2`
  - `codec.kicad_sch` sha256 `23b521877f5996ab0722037a2d1a967e6ba3d73f14bb9a8a1f0df4a0cb60b12e`
  - `codec_sup.kicad_sch` sha256 `c125a9faf3fd4d2c66614bfd700af027110bb2c55f24009aaec4cd48d02538e4`
  - `sai_iso.kicad_sch` sha256 `73b6f59f3185ef09624776f8617969fa2a7c4ab4de5f98b9aae44a1e6e4ed44f`
  - `adc_drv.kicad_sch` sha256 `5b17a0a4d8f749217b09a1f637cde9963f920e83bb964233d329291037fce2ec`
  - `supply.kicad_sch` sha256 `941d0129bdcbd209c396ae2f9ece67a7360f4419b8ac2006a697b97ee0fe2e11`
  - `diff.kicad_sch` sha256 `4c45f29586114e9d585efcb95aa07ae1b811c8aee1b313ebc6988c6a56474a76`
  - `panel.kicad_sch` sha256 `f52ee74bf6f905b6044253c580642c175e1af0924c276bac9e40773e802e828b`
  - `io.kicad_sch` sha256 `fca26b4e9478a64946b4dcfdf41edabb931c1deaddba9ac8646f6e0c5830f8d0`
- **Produced by** the h7 Seed bench board plan's Task 5: one copperhead intent per block of
  `circuits/h7-seed-bench/board.ts`, each draft repaired with akcli op-lists and literal text edits, Footprint fields
  written from the model; the root by `tools/draught/assemble-root.ts`. The board's `RECORD.md` and `repair/` have the
  detail, and `repair/replay.sh` reaches every sha256 above (re-run by the task reviewer into a fresh directory).
- **Shown** 2026-12-07 as the 600 dpi PNG renders under `renders/`, one page per message, each carrying only the
  question *"What is your verdict on the <page> page of the bench board?"*, in the order root, power, seed, bypass,
  audio_in, audio_out, codec, codec_sup, sai_iso, adc_drv, supply, diff, panel, io. No sheet changed between showing
  and verdict (checked by sha256 on 2026-12-08).
- **Verdict, verbatim** (2026-12-08): *"schematics approved"*, read as covering all fourteen sheets shown.

**WHAT THIS ENTRY DOES NOT CLAIM.** A verdict on the drawings, not a clearance of the bench circuit. It records no owner
decision on the controller rulings the pages rest on (the CR-BENCH-* entries in `docs/h7-seed-bench/decisions.md`,
among them the test-pad set that leaves the expression CV without a pad); each stays the controller's, and the owner
may override it. It closes no bring-up check.

### After G343 (2026-12-11): four redrawn sheets, six sheets gone

The owner's decision G343 (`docs/known-gaps.md`) took the board codec's path off the bench board. The six codec-path
sheets above (codec, codec_sup, sai_iso, adc_drv, supply, diff) left the project; power, bypass, panel and io are
byte-identical and keep the 2026-12-08 verdict. Four sheets were redrawn (`drafted/h7-seed-bench/h7-seed-bench/RECORD.md`,
"G343"), and the 2026-12-08 verdict did not carry over to them:

- `h7-seed-bench.kicad_sch` (root) sha256 `96bed0c8a80afd7679784ca6d26b0c3b33ca0d68ebf1d50d4b42b6a160d14934`
- `seed.kicad_sch` sha256 `b11ef0787ae1cb1f8a74439c2112a809a7c4c103436bb25467f756218bcc36d0`
- `audio_in.kicad_sch` sha256 `719ad34828050959fd102ff5dcb9254230d5c9a5d905541e45de17d0ceb101fb`
- `audio_out.kicad_sch` sha256 `389e7a42c6127bc4277bf13dfd6b74e9692643f6c10d9248e340509fadf0683a`

- **Shown** 2026-12-11 as the PNG renders under `renders/` (`h7-seed-bench.png`, `seed.png`, `audio_in.png`,
  `audio_out.png`), one page per message, in that order, each carrying only the question *"This is the bench board's
  redrawn <page> page[...]. Do you approve it?"* (the root's question added *"now without the six board-codec pages"*).
  The sha256s above were checked against the files on disk before the second page was shown.
- **Verdict, verbatim**, on each of the four: *"yes"*.

The same limits as the entry above apply: a verdict on these drawings, not a clearance of the circuit or of the
controller rulings R37a-R37l (`docs/h7-seed-bench/decisions.md` CR-BENCH-G343) they rest on.

---

## h7-seed-stack, the stack's boards, one project per board, copperhead drafts repaired with akcli

Each stack board is its own project under `drafted/h7-seed-stack/<board>/` (h7 Seed stack plan 2,
`docs/superpowers/plans/2026-12-12-h7-seed-stack-2-schematics.md`); each board's `RECORD.md` and `repair/` have the
detail, and its `repair/replay.sh` reaches every sha256 there. Pages are shown one per message as the 600 dpi PNG render
of the committed sheet, each message carrying only the question *"What is your verdict on this page of the h7 Seed
stack's <board> board?"*. Verdicts below, one per sheet, in the order given.

### h7-seed-stack-seed, `seed.kicad_sch`

- **Sheet:** `drafted/h7-seed-stack/h7-seed-stack-seed/seed.kicad_sch` sha256
  `c6933d2a1a9e3eb542cf21a48266769829332c565470334fbc8b51bbfbfd178c` (committed by `5257074d`; unchanged at the
  verdict, checked by sha256).
- **Shown** 2026-12-13 as `build/h7-seed-stack/h7-seed-stack-seed/seed.png` (sha256
  `d2fe0d26d858bd5c368823d0071270820e2355d88417a9732ca27d5209202f17`), with the question for the seed board.
- **Verdict, verbatim** (2026-12-13): *"approved"*.

### h7-seed-stack-seed, `bus.kicad_sch`

- **Sheet:** `drafted/h7-seed-stack/h7-seed-stack-seed/bus.kicad_sch` sha256
  `87f0ea1c51b4eb7b5f7f5d62403d5ca5c586023e678150a268586ed17eac7dd9` (committed by `5257074d`; unchanged at the
  verdict, checked by sha256).
- **Shown** 2026-12-13 as `build/h7-seed-stack/h7-seed-stack-seed/bus.png` (sha256
  `c7df9ce785f06c73a8dbf639c4e3dcccbf1e87170bb4c2b5542fc9686a0bf68a`), with the question for the seed board.
- **Asked** before the verdict: *"why are 6 pairs of j39 carrying the same node?"*, answered from the approved pinout
  rule that every supply rail is on more than one pin (spec, G348; pinout G349).
- **Verdict, verbatim** (2026-12-13): *"got it. Approved"*.

### h7-seed-stack-seed, `h7-seed-stack-seed.kicad_sch`

- **Sheet:** `drafted/h7-seed-stack/h7-seed-stack-seed/h7-seed-stack-seed.kicad_sch` sha256
  `0acd12394d2285f5dfc05f55db1eeecbe5ccbd720dfca1e3bf01e046ea6443e5` (committed by `5257074d`; unchanged at the
  verdict, checked by sha256).
- **Shown** 2026-12-13 as `build/h7-seed-stack/h7-seed-stack-seed/h7-seed-stack-seed.png` (sha256
  `f368eb6748f6d023d7916086b29a1a351b0cbf2742517f48ca81141c22bd8cd2`), with the question for the seed board.
- **Verdict, verbatim** (2026-12-13): *"approved"*.

### h7-seed-stack-audio-in, `audio_in.kicad_sch`

- **Sheet:** `drafted/h7-seed-stack/h7-seed-stack-audio-in/audio_in.kicad_sch` sha256
  `c7a740718fd4716827301ec36e7c32ae5ed42fbe44334e84151734c77477c532` (committed by `37958705`; unchanged at the
  verdict, checked by sha256).
- **Shown** 2026-12-13 as `build/h7-seed-stack/h7-seed-stack-audio-in/audio_in.png` (sha256
  `3624445fa28b25ea42b87318151f51ab542258025f6d6943744a9913e6e188e6`), with the question for the audio-in board.
- **Verdict, verbatim** (2026-12-13): *"approved"*.

### h7-seed-stack-audio-in, `bus.kicad_sch`

- **Sheet:** `drafted/h7-seed-stack/h7-seed-stack-audio-in/bus.kicad_sch` sha256
  `775dcbe75333fcc34bffd8d5026c09d1e7a04410d67e474843556dd27856cd0b` (committed by `37958705`; unchanged at the
  verdict, checked by sha256).
- **Shown** 2026-12-13 as `build/h7-seed-stack/h7-seed-stack-audio-in/bus.png` (sha256
  `d1a1d66d259e3b6e2e250465a426e5651ffde49680e86731a4b4de13a6a577fc`), with the question for the audio-in board.
- **Verdict, verbatim** (2026-12-13): *"approved"*.

### h7-seed-stack-audio-in, `h7-seed-stack-audio-in.kicad_sch`

- **Sheet:** `drafted/h7-seed-stack/h7-seed-stack-audio-in/h7-seed-stack-audio-in.kicad_sch` sha256
  `fac9d2c4e4a1fc69247677eadd9d1c7de28c22aee9684eb6738b67c954146318` (committed by `37958705`; unchanged at the
  verdict, checked by sha256).
- **Shown** 2026-12-13 as `build/h7-seed-stack/h7-seed-stack-audio-in/h7-seed-stack-audio-in.png` (sha256
  `81ee6759cc84c7ca45c93c069a0b43b594604fc7cdda5e43fbb598e502a2bb20`), with the question for the audio-in board.
- **Verdict, verbatim** (2026-12-13): *"approved"*.

### h7-seed-stack-audio-out, `audio_out.kicad_sch`

- **Sheet:** `drafted/h7-seed-stack/h7-seed-stack-audio-out/audio_out.kicad_sch` sha256
  `12670766634c62fffb58b8136e96d89b9a65feeb289967d00f3c80a1382e10d0` (committed by `85062923`; unchanged at the
  verdict, checked by sha256).
- **Shown** 2026-12-13 as `build/h7-seed-stack/h7-seed-stack-audio-out/audio_out.png` (sha256
  `b60d77737ba2569007744dc387a33c033d8c367f3048cdd452844ef7422757b3`), with the question for the audio-out board.
- **Verdict, verbatim** (2026-12-13): *"approved"*.

### h7-seed-stack-audio-out, `bus.kicad_sch`

- **Sheet:** `drafted/h7-seed-stack/h7-seed-stack-audio-out/bus.kicad_sch` sha256
  `b5e6ba35b1e3e1def0976bda973351a34f9f9a43fcb40f8fad8ba2e1c7e8c963` (committed by `85062923`; unchanged at the
  verdict, checked by sha256).
- **Shown** 2026-12-13 as `build/h7-seed-stack/h7-seed-stack-audio-out/bus.png` (sha256
  `1ac57dabea00a4f800d696efe82afa50f2389ba43733329aa370841b3e7acc3f`), with the question for the audio-out board.
- **Verdict, verbatim** (2026-12-13): *"approved"*.

### h7-seed-stack-audio-out, `h7-seed-stack-audio-out.kicad_sch`

- **Sheet:** `drafted/h7-seed-stack/h7-seed-stack-audio-out/h7-seed-stack-audio-out.kicad_sch` sha256
  `2bcec7b62e8a5da9563d58a8639eec496e5390f6b2dfa6e1fcef3da298839d6f` (committed by `85062923`; unchanged at the
  verdict, checked by sha256).
- **Shown** 2026-12-13 as `build/h7-seed-stack/h7-seed-stack-audio-out/h7-seed-stack-audio-out.png` (sha256
  `3aa65027458ca5b515fdcdc6d7e631b66ead6606f3da452f900e412909a46b3c`), with the question for the audio-out board.
- **Verdict, verbatim** (2026-12-13): *"approved"*.

### h7-seed-stack-power, `power.kicad_sch`

- **Sheet:** `drafted/h7-seed-stack/h7-seed-stack-power/power.kicad_sch` sha256
  `d6d63982d891bee102090f9eb8cfa39bbf3f3743a9acf0e789a71647afd8bf5c` (committed by `c197c653`; unchanged at the
  verdict, checked by sha256).
- **Shown** 2026-12-13 as `build/h7-seed-stack/h7-seed-stack-power/power.png` (sha256
  `031335a951aaf2ee9e0c94ee2bcac1a023e1b8b53208e4c5da41e57edec30feb`), with the question for the power board.
- **Verdict, verbatim** (2026-12-13): *"approved"*.
- **Changed after that verdict** (owner G357, commit `36343487`): one hidden Footprint field. New sheet sha256
  `9743ba38317d9bb6754193c4148ca881fa36eae8e3e7389b148002684c109861`. **Shown** 2026-12-16 as a 300 dpi render of the KiCad 10.0.9 export (sha256
  `c65be77f0b48f1c6bffd93c5207aaad731dc5826ec3a744e0b9b22a13ade4bf6`), with the question *"do you approve these two pages?"*, asked of the power and io pages together.
- **Verdict, verbatim** (2026-12-16): *"approved"*. It binds the new sha256 above.

### h7-seed-stack-power, `bus.kicad_sch`

- **Sheet:** `drafted/h7-seed-stack/h7-seed-stack-power/bus.kicad_sch` sha256
  `a417755c043ff0d01e2b52545ea7c155674ecf7bed1707e51c8ff4888364e1ff` (committed by `c197c653`; unchanged at the
  verdict, checked by sha256).
- **Shown** 2026-12-13 as `build/h7-seed-stack/h7-seed-stack-power/bus.png` (sha256
  `5a29fd85c204bd68f45bd81d82045e90a1975ec8d4267351d9887fcba40e99bd`), with the question for the power board.
- **Verdict, verbatim** (2026-12-13): *"approved"*.

### h7-seed-stack-power, `h7-seed-stack-power.kicad_sch`

- **Sheet:** `drafted/h7-seed-stack/h7-seed-stack-power/h7-seed-stack-power.kicad_sch` sha256
  `da59ded9929540095fbc3680eedf48a707f20d6a488876754cc150da5626afdb` (committed by `c197c653`; unchanged at the
  verdict, checked by sha256).
- **Shown** 2026-12-13 as `build/h7-seed-stack/h7-seed-stack-power/h7-seed-stack-power.png` (sha256
  `2037a46d6ff5b3a3c074f50c92c44fa7e15a979c97a22e8fd17932a44a429b34`), with the question for the power board.
- **Verdict, verbatim** (2026-12-13): *"approved"*.

### h7-seed-stack-bypass, `bypass.kicad_sch`

- **Sheet:** `drafted/h7-seed-stack/h7-seed-stack-bypass/bypass.kicad_sch` sha256
  `f12267b59ffda633874cb9b4c9f230a806e20485e76dd06924abca6a7ec13569` (committed by `127a6a5d`; unchanged at the
  verdict, checked by sha256).
- **Shown** 2026-12-13 as `build/h7-seed-stack/h7-seed-stack-bypass/bypass.png` (sha256
  `7dede5e6d4db12f35d7da7d625660a01cd3a9d514ec918cbecd565c6ff09e1b9`), with the question for the bypass board.
- **Verdict, verbatim** (2026-12-13): *"approved"*.

### h7-seed-stack-bypass, `bus.kicad_sch`

- **Sheet:** `drafted/h7-seed-stack/h7-seed-stack-bypass/bus.kicad_sch` sha256
  `9efcc26b1532b7cb2d0991bba3aaa92eca6d81835235f7f3d5ac69bd4ff1849a` (committed by `a81449a6`; unchanged at the
  verdict, checked by sha256).
- **Shown** 2026-12-13 as `build/h7-seed-stack/h7-seed-stack-bypass/bus.png` (sha256
  `a050ba61c19d6953095d631d57c57d48abb8fad9cf3efd19eb5f9200b7f23ef2`), with the question for the bypass board.
- **Verdict, verbatim** (2026-12-13): *"Approved"*.

### h7-seed-stack-bypass, `h7-seed-stack-bypass.kicad_sch`

- **Sheet:** `drafted/h7-seed-stack/h7-seed-stack-bypass/h7-seed-stack-bypass.kicad_sch` sha256
  `8c7aec959f098fbd90fd5e1c816e4eab077983ca2541e35c457198b65c59d418` (committed by `a81449a6`; unchanged at the
  verdict, checked by sha256).
- **Shown** 2026-12-13 as `build/h7-seed-stack/h7-seed-stack-bypass/h7-seed-stack-bypass.png` (sha256
  `92ac9b0951ba471bfc39635a5f300a3f63a9d4bd89b1ab8f93ea282a47356f91`), with the question for the bypass board.
- **Verdict, verbatim** (2026-12-13): *"approved"*.

### h7-seed-stack-io, `io.kicad_sch`

- **Sheet:** `drafted/h7-seed-stack/h7-seed-stack-io/io.kicad_sch` sha256
  `86527688e5cac01b7d96a846928cc68ef299ffbceebfc35cda1072e4b8a76220` (committed by `234c26d9`; unchanged at the
  verdict, checked by sha256).
- **Shown** 2026-12-13 as `build/h7-seed-stack/h7-seed-stack-io/io.png` (sha256
  `a2af5670b6e8b38da301683e1cd76127d33667ca1b8f423ea8ebf3824681990a`), with the question for the io board.
- **Verdict, verbatim** (2026-12-13): *"approved"*.
- **Changed after that verdict** (owner G357, commit `36343487`): one hidden Footprint field. New sheet sha256
  `fda0e3ef8ea42abebe2e05b4d5b6f347a284ad103d69d984b6c93b471030b443`. **Shown** 2026-12-16 as a 300 dpi render of the KiCad 10.0.9 export (sha256
  `eec42aa1b7899eeda8675bb0ad1cf679959a7681f10d583fb992cf0594474dbd`), with the question *"do you approve these two pages?"*, asked of the power and io pages together.
- **Verdict, verbatim** (2026-12-16): *"approved"*. It binds the new sha256 above.

### h7-seed-stack-io, `bus.kicad_sch`

- **Sheet:** `drafted/h7-seed-stack/h7-seed-stack-io/bus.kicad_sch` sha256
  `b0750ddb435d8ce205b689b3338faf5ec99f894d0562b9892af31d7f44f282c2` (committed by `550d6528`; unchanged at the
  verdict, checked by sha256).
- **Shown** 2026-12-13 as `build/h7-seed-stack/h7-seed-stack-io/bus.png` (sha256
  `6071552bd761ce7f0ce5be91f2f7d2836a75c6374d35e8bd8f4a0caacac0d28a`), with the question for the io board.
- **Verdict, verbatim** (2026-12-13): *"approved"*.

### h7-seed-stack-io, `h7-seed-stack-io.kicad_sch`

- **Sheet:** `drafted/h7-seed-stack/h7-seed-stack-io/h7-seed-stack-io.kicad_sch` sha256
  `0e70f07176f25b6b232d85af0cc14ec02bc37913b92a287fc4ac1be511865bdc` (committed by `234c26d9`; unchanged at the
  verdict, checked by sha256).
- **Shown** 2026-12-13 as `build/h7-seed-stack/h7-seed-stack-io/h7-seed-stack-io.png` (sha256
  `3d5a9a3c5740ba00fd17beec556c425c642bed9f86ef0836e120465fb6db424b`), with the question for the io board.
- **Verdict, verbatim** (2026-12-13): *"approved"*.

### h7-seed-stack-controls, `panel.kicad_sch`

- **Sheet:** `drafted/h7-seed-stack/h7-seed-stack-controls/panel.kicad_sch` sha256
  `a8d43d0f44803edeeb837a1fe67728fa17f54b1f163a2457ba9f7bd6e60888f8` (committed by `216c2471`; unchanged at the
  verdict, checked by sha256).
- **Shown** 2026-12-13 as `build/h7-seed-stack/h7-seed-stack-controls/panel.png` (sha256
  `37d16bebd386bd22ae41fe3863bbf173bb6264469bc79aeab44b4ba4665a0a89`), with the question for the controls board.
- **Verdict, verbatim** (2026-12-13): *"approved"*.

### h7-seed-stack-controls, `connectors.kicad_sch`

- **Sheet:** `drafted/h7-seed-stack/h7-seed-stack-controls/connectors.kicad_sch` sha256
  `04b89b1d4745b8b4413c8da88dcd45ef17d882f1696fec5b53b2e3167a63cdfa` (committed by `216c2471`; unchanged at the
  verdict, checked by sha256).
- **Shown** 2026-12-13 as `build/h7-seed-stack/h7-seed-stack-controls/connectors.png` (sha256
  `739e7087c5b36fd1e8d686bccea7b2faf2834b4b776fd1990b4d162c20bcf902`), with the question for the controls board.
- **Verdict, verbatim** (2026-12-13): *"approved"*.

### h7-seed-stack-controls, `bus.kicad_sch`

- **Sheet:** `drafted/h7-seed-stack/h7-seed-stack-controls/bus.kicad_sch` sha256
  `c4269ce4e098cf9a357bd45ec712961ad9f640a3d0497890533feaccc73c86a6` (committed by `216c2471`; unchanged at the
  verdict, checked by sha256).
- **Shown** 2026-12-13 as `build/h7-seed-stack/h7-seed-stack-controls/bus.png` (sha256
  `06ef1136e808071b2ce2147a693480ba76e695086aadda45ef07ab137de2bd54`), with the question for the controls board.
- **Verdict, verbatim** (2026-12-13): *"approved"*.

### h7-seed-stack-controls, `h7-seed-stack-controls.kicad_sch`

- **Sheet:** `drafted/h7-seed-stack/h7-seed-stack-controls/h7-seed-stack-controls.kicad_sch` sha256
  `0d12ff325652ad46e92c8d957589a60a6ba8ad74879af5476fd81609b0d9657b` (committed by `12bf8d15`; unchanged at the
  verdict, checked by sha256).
- **Shown** 2026-12-13 as `build/h7-seed-stack/h7-seed-stack-controls/h7-seed-stack-controls.png` (sha256
  `16ef28c07dcfc4a2b0e717252006189653c2ea0df1eadb791434f9993d7736df`), with the question for the controls board.
- **Verdict, verbatim** (2026-12-13): *"approved"*.

**WHAT THESE ENTRIES DO NOT CLAIM.** A verdict on a drawing, not a clearance of the stack's circuit or of the controller
rulings the pages rest on (`docs/h7-seed-stack/decisions.md`); each stays the controller's, and the owner may override it.

---

## The relay rename: four bypass pages redrawn with the relay held in the project's libraries (G351)

KiCad 10.0.9's libraries renamed the G6K-2 relay, so its symbol and footprint were copied verbatim from 10.0.5 into
`circuits/h7-platform/` (symbol `h7-platform:G6K-2`, footprint `h7_platform:Relay_DPDT_Omron_G6K-2P-Y`), under the
owner's freeze exception recorded in G351 (`docs/known-gaps.md`). Each page below equals its previously approved sheet
with the relay's names put back; each board's `RECORD.md` and replay carry the detail. The four were shown together on
2026-12-14 as 600 dpi PNG renders, in one message carrying only the question *"What is your verdict on each of these
four pages: bench bypass (cd529458...), box-version bypass (2f16dd8a...), pedal jacks_byp (1d60ee8d...), stack bypass
(3f3511fe...)?"*

**Verdict, verbatim** (2026-12-15), on all four: *"all sheets approved"*.

| Page | Sheet | sha256 (unchanged at the verdict, checked by sha256) | Render shown, sha256 |
| --- | --- | --- | --- |
| h7-seed-bench bypass | `drafted/h7-seed-bench/h7-seed-bench/bypass.kicad_sch` | `cd5294586397ca1d497b3980629c38b6bd1987c7ae3f4af98eab4acad6994a64` | `b1cd433964cc3ca470ccc7e1f3e6e691b1403ee05334a28824892e8153c53426` |
| h7-seed-prototype (box version) bypass | `drafted/h7-seed-prototype/h7-seed-prototype/bypass.kicad_sch` | `2f16dd8adebdccd738c802b88da0fde29396ff1115aa6d7f344ffafd80a09b8a` | `a49570228fbee79255b61da9166c204410831ffd3e42583d44fc2c96edf084a5` |
| h7-pedal jacks_byp | `drafted/h7-platform/h7-pedal/jacks_byp.kicad_sch` | `1d60ee8d2cf3424c41a0d3383643f1216c22b8261e339db95bed351146666229` | `4ca041515cf75fdccf2f720c5c5d90abeb11416b8fb061ba5e37ff3b17a11198` |
| h7-seed-stack-bypass bypass | `drafted/h7-seed-stack/h7-seed-stack-bypass/bypass.kicad_sch` | `3f3511fee138986f5fcb0e5b7e4cb258e9f933085e1e44b446c2e5999e92c6e5` | `6ce99f5671e281ced7b24d2d93e1b7b373478e043d4f6b8c4add0927ae7dce25` |

**WHAT THIS ENTRY DOES NOT CLAIM.** A verdict on four drawings. "Sheets" does not reach the h7 Seed bench's layout
approval (`LAYOUT-APPROVAL.md`), which is bound to the model-partition and heights files the rename changed and still
awaits the owner.

---

## The h7 Seed stack front panel drawing (plan 3 Task 7)

A drilling template, not a schematic: the panel's board file, exported to a US Letter PDF at 1:1 and a reference DXF,
drawn from the arrangement made against the owner-approved criteria (`drafted/h7-seed-stack/panel/APPROVAL.md`). Shown
2026-12-16 as a 300 dpi PNG of the committed PDF, in one message carrying only the question *"What is your verdict on
this front panel drawing for the h7 Seed stack, at 26 HP?"*

**Verdict, verbatim** (2026-12-16): *"approved"*.

| File | sha256 (unchanged at the verdict, checked by sha256; committed by `000d0d43`) |
| --- | --- |
| `drafted/h7-seed-stack/panel/h7-seed-stack-panel.kicad_pcb` | `495b1ef5250610e0b790b13277d698dd7a6ad4e8ab517fa2737340b39e809b61` |
| `drafted/h7-seed-stack/panel/h7-seed-stack-panel-template.pdf` | `e0893e7f8cecac0d7f848d3307da8c862b9a7bda0dda568c048f5eb90f3a43f1` |
| `drafted/h7-seed-stack/panel/h7-seed-stack-panel.dxf` | `5bfcf513384009ef6a9a30f90691b028f70c26900680365c562e5b4f09212f06` |
| `drafted/h7-seed-stack/panel/renders/panel.png` (the render shown) | `978421bad7198f69b6b53e40ca1aecf308e135a5018f1ecc91bad6bc10643d9c` |

**WHAT THIS ENTRY DOES NOT CLAIM.** A verdict on the drawing he was shown. It is not the paper check (printing the PDF
and measuring its bars with a rule), which the template asks of him and which is his; it does not answer the criteria's
open questions Q1-Q6 (`drafted/h7-seed-stack/panel/CRITERIA-NOTES.md`); and it does not clear the controls board's
layout, which plan 4 must still make seat every part at these poses and route the USB-C lead to J19.

---

## The h7 Seed stack bus page, redrawn for the split header (G360), six boards

The bus page of each stack board was redrawn on 2026-12-17 for the split header the owner approved in G360 (J38, 2x14
audio; J39, 2x32 digital; `docs/known-gaps.md`). The six sheets draw the same content and differ only in their titles;
each board's `RECORD.md` ("The split header") and `repair/` carry the detail. Shown 2026-12-17 as the power board's PNG
(rendered through the PDF route), in one message carrying only the question *"What is your verdict on this bus page,
which is drawn the same on all six boards (power, bypass, audio-in, audio-out, io, seed) and differs only in its
title?"* The owner's first reply after it, *"approved"*, was taken as the verdict on the placement zones sent after it
(G364), and the question was put again alone.

**Verdict, verbatim** (2026-12-17): *"approved"*.

| Board | Sheet | sha256 (unchanged at the verdict, checked by sha256; committed by `8df5c2ff`) |
| --- | --- | --- |
| power | `drafted/h7-seed-stack/h7-seed-stack-power/bus.kicad_sch` | `00d48ec827809fae639527fa7a5bd49c0b1173ebb487ff1cf57d56a15ee40d4a` |
| bypass | `drafted/h7-seed-stack/h7-seed-stack-bypass/bus.kicad_sch` | `52875db9d003251f4844f99fed498cac8b8efa873a435026af4dc6617c4e46ed` |
| audio-in | `drafted/h7-seed-stack/h7-seed-stack-audio-in/bus.kicad_sch` | `1b60500d9e6c53a08288a416a16e4bccf9534ad8f1d08df79eec5f5ff9e406f9` |
| audio-out | `drafted/h7-seed-stack/h7-seed-stack-audio-out/bus.kicad_sch` | `d1494578615be3e8501e178bb7d64f17a5c927c2d49a2352a5f75ba6914d5a55` |
| io | `drafted/h7-seed-stack/h7-seed-stack-io/bus.kicad_sch` | `1167ede4274fda6e0d4bb3564d076ce48c827b9b5948c42886c7ff3478ab27ae` |
| seed | `drafted/h7-seed-stack/h7-seed-stack-seed/bus.kicad_sch` | `5d26974a8e58f5ae05caa76e629e9049bb3660a0e810085c4318aa5464891e4b` |

The render shown: `build/h7-seed-stack/h7-seed-stack-power/bus-from-pdf/bus.png`, sha256
`7d9ca0193803a43329443ee1e31cc94199ca1d5776fedf707dd8fff4ea71a5fb` (the same at the verdict as when it was sent). The
shared draft the six were repaired from is sha256 `c75a41015e134e354dc2411798fed16043b74e20a5e911d6917655e0ed428577`.

**WHAT THIS ENTRY DOES NOT CLAIM.** A verdict on the six sheets above. It does not reach the controls board's bus page,
which was not redrawn and is set aside (G356), nor any other page of the six boards, nor their layouts.

---

## Microsoft SchGen's attempts at the five approved Pultec boards

- **Date:** 2026-11-10.
- **What he was shown:** one image per board, the approved page then SchGen's
  attempts 1-3. No attempt produced a sheet, so each attempt was a card reading
  *"Attempt N: no schematic generated"*. **There is no SchGen sheet to bind to**;
  the verdict is bound to the images, in
  `docs/superpowers/plans/2026-11-09-schgen-drawing-trial-execution/presentation/`:
  - `pultec-hi-boost.png` `d2c6164c11addc5fd68644b865a39a711db333f6f9a0e2caae39bc4c6b423d93`
  - `pultec-hi-cut.png` `c7d691c7fe7ec1711c18d0a92213a2aa26b4edbb514773236f0431eb03eaa65f`
  - `pultec-low-boost.png` `1e24b11ac63f6ab57fb853fb16a7aeb94b5a788cd2bb7ddb6a2d5ff8a8725f62`
  - `pultec-low-cut.png` `a0bc701c3a2fa1e86e57745444b0127fa22bf464b3313df56eb970c873e0c28f`
  - `pultec-mid.png` `b5bbb963e75cdf364b1e3e33b8499a1ea785473e5b88f56f41dcc61b792c543e`
- **Verdict, verbatim:**

  > *"every image says “no schematic generated”"*

**WHAT THIS ENTRY DOES NOT CLAIM.** It is a reading of the images, not a verdict
on any drawing, since none exists. His decision on SchGen that followed is
`docs/known-gaps.md` **G310**, and the findings are
`docs/research/2026-11-09-schgen-drawing-trial.md`.

---

## cmos-chaos-lfo and vco-current-drive, the first two off-board bench experiments, copperhead drafts repaired with akcli

- **Sheets:**
  - `drafted/cmos-chaos-lfo/cmos-chaos-lfo/cmos-chaos-lfo.kicad_sch` sha256
    `f04f6f23290be4fe0aff7bdd85f718f55ca610f5bdaf66780955587f14b2b808`, with its
    `cmos-chaos-lfo.kicad_pro` sha256
    `7011de249772b66b3fa6c55daa8cb44b4310b741aec6fc81ac3e7d2620b6dfa9` (committed by `e2a4edd3`)
  - `drafted/vco-current-drive/vco-current-drive/vco-current-drive.kicad_sch` sha256
    `d6a7171a21e01b2bec57eed82b095d64b2068067f96657ad4980b6c06ac60b96`, with its
    `vco-current-drive.kicad_pro` sha256
    `b072128bfcdf39caf5d8a7d478b0c074ef2c0fa1bcfb317ac26b642910cdafdd` (committed by `3e5c04cd`)
- **Produced by** the off-board experiments plan's Task 9: one copperhead intent per circuit, from each circuit's own
  `*.drawing.ts` (`circuits/cmos-chaos-lfo/cmos-chaos-lfo.drawing.ts` and
  `circuits/vco-current-drive/vco-current-drive.drawing.ts`), drafted through `tools/draught/draw-sheet.ts`'s
  `draftRenderMeasure` - copperhead, then `repaperToUSLetter`, then `kicad-cli`, then the measurement suite with
  `selftest.py` first - and each draft repaired with akcli op-lists and literal text edits. **Neither circuit is a
  board**: there is no `perfboard.json` for either and `make draw` was not used, because declaring these experiments
  boards would add two entries to the repository's board set that every board-enumerating sweep then sees. Each page's
  `RECORD.md` and `repair/` carry the detail, and each `repair/replay.sh` reaches the sha256 above byte for byte.
- **Shown** 2026-12-11, both renders in one message carrying only the question *"Do you give a verdict on either
  page?"*, with no summary and no measurements ahead of them:
  - `cmos-chaos-lfo.png` sha256 `940e4bffba20052b625d9b27e86d85f645bd321e1bc0741df7b4c27a50afa49a`
  - `vco-current-drive.png` sha256 `214d790c7dbea6e79fcdca5babea48622f6af705de4ba159f94e454ff2f7db09`

  No sheet changed between showing and verdict - checked by sha256, working tree clean at `3e5c04cd`.
- **Verdict, verbatim** (2026-12-11): *"looks good"*, read as covering both pages, which were shown together in one
  message. The same reading was recorded for *"schematics approved"* over the fourteen h7-seed-bench sheets.
- **THE CROPS WENT OUT AFTER THE VERDICT, NOT WITH THE RENDERS, AND THAT IS A DEFECT IN THE HANDOVER.**
  `TOOLING.md` step 6 requires *"the page, the crops of every region you changed, and the question"*; he was sent the
  two whole-page PNGs and nothing else. **Both records state that all three repairs this loop made were invisible at
  whole-page zoom and were found only in a crop** (LFO `RECORD.md:151`, VCO `RECORD.md:155`) - which is
  `EVALUATING-DRAWINGS.md` P4's lamp-post problem, and it means the verdict above was given on a view that could not
  resolve what had been changed. The eight region crops produced by each page's own `repair/crop.sh` were sent on
  2026-12-11 after the verdict, carrying only the question of whether it still stands. Found by the task reviewer,
  not by the writer of this entry.

- **Approval, verbatim** (2026-12-12): *"looks good means approved"*. **So both pages above are approved, and may be
  printed and built from.** Recorded in full as `docs/known-gaps.md` **G399**. The question this entry put to him was
  whether *"looks good"* carries what the 2026-10-29 ruling gave *"serviceable"* and *"MUUUUCH better"*; it was put to
  him rather than inferred here, because this file is explicit that an agent reasoning about whether a new phrase
  amounts to approval already has its answer. **It adds one phrase to the set he has named and is not a test to run on
  the next one** - the 2026-10-29 parenthesis still binds. He answered after the eight crops had gone out and did not
  withdraw the verdict; that it stands rests on his words, not on a check and not on the absence of a reply.

**WHAT THIS ENTRY DOES NOT CLAIM, STARTING WITH THE WORD IT DOES NOT USE.** His words are recorded and no
agent-chosen state word stands in for them, per this file's vocabulary section. The approval above is quoted, not
normalised into a status.

**And it is a verdict on two drawings, not a clearance of either circuit.** Both experiments are unbuilt and
unmeasured. It settles neither open owner question (how far R9 may go, and whether the first bench measurement may run
on his fabricated board), and it closes no bench check.

---

## What this record is for, beyond not losing a verdict

§7 extends the reviewer role by **demonstrated agreement with the recorded
verdicts**, judged by him. Without these verdicts there is no evidence from
which the role could ever be extended, and published results on an adjacent
structurally-precise domain report *"near-zero agreement with human raters"* for
model-as-judge - so the naive form is already known not to work.

**However many verdicts are above, it is not a basis for anything yet, and the
count is deliberately not written here** - it would be a transcription with a
date on it, and this repository has already had one figure read seven different
values in nine days. Count the `##` headings. Whatever the number, it is small,
every verdict is from one reviewer, and §7 needs **demonstrated agreement**
rather than a tally.
