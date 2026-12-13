# Task 9 — draft the two bench-experiment schematic pages

Both pages are drafted, repaired, checked and committed, with status **unreviewed**. Neither has
been shown to the reviewer. The writer of this report produced both drawings and is therefore not a
qualified reviewer of either; nothing here is a judgement of a page, only what was measured and
what was decided.

## Renders

- `/Users/orion/work/audio-circuits-work/pt2399-core/drafted/cmos-chaos-lfo/cmos-chaos-lfo/cmos-chaos-lfo.png`
- `/Users/orion/work/audio-circuits-work/pt2399-core/drafted/cmos-chaos-lfo/cmos-chaos-lfo/cmos-chaos-lfo.pdf`
- `/Users/orion/work/audio-circuits-work/pt2399-core/drafted/vco-current-drive/vco-current-drive/vco-current-drive.png`
- `/Users/orion/work/audio-circuits-work/pt2399-core/drafted/vco-current-drive/vco-current-drive/vco-current-drive.pdf`

## Commits

| commit | what |
| --- | --- |
| `ce6ba592` | `counts.py`: count copperhead's power symbols, which it had never seen |
| `e2a4edd3` | drafted page for the CMOS chaos LFO, unreviewed, with its repair record |
| `70f59b04` | `pins.py`: a `--prefer-lib` escape hatch — **a wrong fix, superseded below** |
| `16d58f3b` | `pins.py`: read each instance's own mirror; the last commit blamed the wrong thing |
| `3e5c04cd` | drafted page for the VCO current drive, unreviewed, with its repair record |

All pushed. `bun run typecheck` clean; `tests/circuits/bench-drawing-inputs.test.ts` 5 pass / 0 fail.

## THE BRIEF IS WRONG ABOUT STEP 3, FOR BOTH CIRCUITS

`drawingIntent()`'s output — committed and tested by Task 8 — **cannot be drafted by the pinned
copperhead.** The LFO's `cv_out` reaches exactly one pin (`SW2.2`) and the VCO's `cv_in` reaches
exactly one pin (`RV5.3`); `draughting/copperhead/src/kicad/draft/ir.ts:334` refuses a net with
fewer than two endpoints, the finding is fatal at `ir.ts:481`, and the CLI has no override.

Each port reaches one pin because the approved spec requires it: the experiments *"declare ports and
carry no connector component ... a header a breadboard does not have would be a false component"*
(`docs/superpowers/specs/2026-12-09-off-board-experiments-design.md`). There is nothing to put at
the other end of that net that would not be a part the circuit does not have.

**Controls run before concluding this**, so it is not a local mistake: Task 8's test passes on both
intents; the same driver applied to `transistor-preamp-staged`'s `drawingIntent()` drafts,
re-papers, renders and measures cleanly; and the bare copperhead CLI in the brief's own form
reproduces the refusal with exit 1 and no sheet.

**What was done instead**, rather than routing around it: the one-pin net is withheld from the
intent copperhead is given, and the repair puts a **local** label of that net's name on that pin.
This is the mechanism `TOOLING.md` design change C3 already states for this exact refusal (it says
"hierarchical label" because it is written for the multi-page path; these pages are not in a
hierarchy, so the label is local). It is implemented per page in the repair record only — no
production code and no committed drawing file was changed for it. `repair/draft.ts` names the
withheld net in one place and refuses if that net is gone, renamed, or has grown a second pin, and
refuses if any *other* net is short. **This paragraph went on to say that `repair/netcompare.ts`
"proves the net came back: the label is the only thing putting it on the page's netlist export, so a
missing or misplaced one fails on net membership." THAT WAS FALSE — see "Fix round 1" at the end of
this report for the measurements, the correction, and the guard that now covers it.**

## Verification set, per page

Every figure comes from a tool that re-runs — `sh repair/verify.sh <dir>` on either page — and none
is a transcription. Both pages' `RECORD.md` carry the same tables with each warning explained.

| measure | cmos-chaos-lfo | vco-current-drive |
| --- | --- | --- |
| sha256 | `f04f6f23…b2b808` | `d6a7171a…6ac60b96` |
| parenthesis depth | end 0, lowest 0 | end 0, lowest 0 |
| component identity vs model | 0 differences | 0 differences |
| net membership vs model | 0 differences | 0 differences |
| pin identity vs model | 0 differences | 0 differences |
| values vs model | 0 differences | 0 differences |
| exported nets / pins / components | 20 / 61 / 21 | 14 / 49 / 19 |
| ERC errors | 0 | 0 |
| ERC warnings | 8 | 21 |
| true crossings | 0 | 0 |
| T-meetings | 0 | 0 |
| wire-to-wire tees (and without a dot) | 0 (0) | 0 (0) |
| orphan junction dots | 0 of 26 | 0 of 17 |
| pins on a wire interior | 0 | 0 |
| collinear overlapping wire pairs | 0 | 0 |
| duplicate on-page labels | none; 1 label, 1 net | none; 2 labels, 2 nets |
| wire groups / groups with >1 stroke | 20 / 0 | 24 / 0 |
| symbols (parts, power, flags) | 34 (27, 5, 2) | 35 (21, 12, 2) |
| placed pins (on parts) | 68 (61) | 63 (49) |
| wires / total length | 76 / 969.01 mm | 76 / 662.94 mm |
| wire corners | 13 | 18 |
| paper fit | US Letter, fits | US Letter, fits |
| replay reaches the sha256 | yes, byte for byte | yes, byte for byte |

**The exact ERC invocation** is `kicad-cli sch erc --format json --severity-all`, and every warning
is accounted for rather than totalled:

- LFO: 7 × `lib_symbol_issues` (`copperhead_power` is not a registered library on this machine —
  one per power symbol, a toolchain-configuration fact), 1 × `isolated_pin_label` (`CV_OUT`, the
  direct consequence of the withheld port).
- VCO: 14 × `lib_symbol_issues` (same, one per power symbol), 6 × `lib_symbol_mismatch`, 1 ×
  `isolated_pin_label` (`CV_IN`, same cause).

The six `lib_symbol_mismatch` are on `TLC272`, `1N4148` and `2N3904`. The installed KiCad library
defines all three as `(extends …)` **aliases** while copperhead's vendored cache expands them
inline, so the bodies differ textually. `repair/symbol_pins.py` resolves the alias and compares pin
number, position and orientation — identical for all three — and it runs inside `verify.sh` on
every pass, so the claim is a check rather than a sentence.

**Footprints are reported and do not gate.** A copperhead intent carries a part's ref, lib id, value
and group and nothing else, so no drafted page in this repository has ever carried a footprint: 8 of
21 components on the LFO and 13 of 19 on the VCO are drawn without one the model declares, and a
further 13 and 6 declare none in the model at all and are therefore compared against nothing, which
is not a pass. Both counts print on every run; both `RECORD.md` list the parts.

## Arrangement: what was taken, and the honest size of the choice

Three arrangements were drafted and measured for each circuit (`sh repair/variants/make.sh <out>`
redraws them). Group assignment is copperhead's only real lever over a draft, so a difference
between two rows is a difference the grouping made.

**CMOS chaos LFO**

| variant | groups | wires | total length | crossings | labels | fits Letter |
| --- | --- | --- | --- | --- | --- | --- |
| v1 one group | 1 | 86 | 485.14 mm | 1 | 24 on 14 nets | no (x to 284.48) |
| v2 per-oscillator | 6 | 78 | 369.57 mm | 0 | 28 on 14 nets | no (x to 275.59) |
| v3 ring + output | 2 | 79 | 375.92 mm | 0 | 27 on 14 nets | yes |

**VCO current drive**

| variant | groups | wires | total length | crossings | labels | fits Letter |
| --- | --- | --- | --- | --- | --- | --- |
| v1 one group | 1 | 74 | 425.45 mm | 0 | 15 on 11 nets | yes |
| v2 per-stage | 5 | 71 | 369.57 mm | 0 | 18 on 11 nets | yes |
| v3 control + sink | 2 | 72 | 373.38 mm | 0 | 18 on 11 nets | yes |

**The choice between them decided less than those tables suggest, and saying otherwise would be
false.** The repair deletes every wire, label and junction copperhead drew and re-places every
symbol, so **no draft's placement survives into either committed page**. What a base variant
contributes is the symbol set and lib ids, the per-net wire stroke colours the repair reuses, the
group rectangle, and the title block. Those figures describe three drafts, not three versions of
the page.

**v1 was taken for both**, and the reason is not a quality comparison. It is the intent each
circuit's `*.drawing.ts` itself declares — Task 8's committed, tested drawing inputs — so starting
anywhere else would leave the committed drawing inputs and the committed page disagreeing about the
circuit's grouping. Its single group also yields the one group rectangle each page keeps; the other
variants' five and two rectangles would have had to be deleted, and akcli 0.22.0 has no operation
for a group rectangle.

**The committed arrangements are authored**, in each page's `repair/layout.py`, whose module
docstring states the shape so a reader can check it against the render. What each trades, in
numbers that could have come out otherwise:

- **LFO** — three oscillator cells of identical form in a line, in ring order C, B, A. That makes
  the A-to-C ring closure the one link with no short route: 190.50 mm over three segments, 19.7% of
  the page's 969.01 mm of wire, its 160.02 mm horizontal being the longest single segment by a
  factor of 3.5 over the next (45.72 mm). Bought for it: the other two ring links are straight runs
  from one inverter's output pin into the next cell's coupling resistor, the three cells are
  identical so a reader learns the cell once, and the page has 0 crossings and 0 T-meetings. An
  arrangement that shortened the closure — stacked or triangular cells — **was not drafted, so there
  is no figure for what it would have cost**; it would make at least one coupling link non-straight
  and the three cells non-identical.
- **VCO** — the control path reads west to east in the order the circuit works, with the two ports
  at the two ends above the row. The five-member summing node is drawn as a vertical bus (35.56 mm,
  the page's longest segment) rather than a corner, against the alternative of a label on each
  member or a pin on a wire's interior. The feedback runs back west *underneath* the forward path
  (SENSE, longest segment 25.40 mm) rather than beside it, which keeps the forward row unbroken at
  the cost of the page being two bands deep. **There are no power rails**: the ground pins span
  200 mm and the supply pins 190 mm of page, so a rail would mean 40–75 mm runs to reach it, and
  each of the nine ground and three supply symbols takes a 5 mm stub instead. An arrangement with
  rails **was not drafted**, so there is no measured figure for it.

## What looking at the render changed, that no measurement saw

Three revisions came from crops, and none of them moves a number in the verification set except the
first:

1. **LFO, south-west block**: a second ground rail made the bypass capacitor's return 39 mm where a
   symbol under it is 7.6 mm. Three ground symbols replaced the rail. Measured 80 → 76 wires,
   1066.80 → 969.01 mm, 28 → 26 junctions, 2 → 4 ground symbols; crossings, T-meetings and orphan
   dots stayed at 0.
2. **VCO, west column**: a ground symbol's `GND` text and a supply symbol's `VCC` text were 2.54 mm
   apart and read as one block. The column was respaced and the group rectangle's bottom moved from
   147.32 to 158.75 mm. No connectivity change.
3. **Both pages, ground `PWR_FLAG`**: `copperhead_power:PWR_FLAG` draws its diamond ABOVE its pin,
   so a flag reached by a wire coming down had the diamond sitting on its own stub and read as a
   dangling tail. Both are now at rotation 180.

Every one of these was invisible at whole-page zoom and obvious in a crop, which is why each page
commits a `repair/crop.sh`.

## Three repository defects found, with what each cost

1. **`draughting/pages/counts.py` could not see copperhead's power symbols** (`ce6ba592`).
   copperhead synthesises them into `copperhead_power:`, not KiCad's `power:`, and counts.py matched
   only the latter — so **every copperhead-drafted page in the repository** reported `0 power,
   0 flags` and counted those symbols among its parts: six Pultec pages, the staged preamp page and
   the h7 carrier draft. The staged preamp read `38 (38 parts, 0 power, 0 flags)` and now reads
   `38 (34, 2, 2)`. A page drawn with KiCad's own `power:` library is unchanged, checked against the
   h7-module power page. The remaining hole — a third drafter with a third prefix — is named in the
   comment rather than papered over.

2. **`draughting/pages/pins.py` applied one mirror to every unit of a multi-unit part, and I
   misdiagnosed it** (`70f59b04`, then `16d58f3b`). copperhead drafts the VCO's `U2` with unit 2
   mirrored in x and units 1 and 3 unmirrored; `akcli component --json` reports one `mirror` for the
   whole component. pins.py took that single value, applied it to every unit, and refused the sheet
   naming pins 5 and 6 as "at each other's positions". **I committed that as an akcli defect and
   added a `--prefer-lib` flag to take the library's position instead** — which on this sheet would
   have written positions two grid steps off and wired the error amplifier's `+` and `-` backwards.
   akcli was right. The flag is deleted, pins.py reads each instance's own `(mirror …)` node, and
   its header records the whole arc, because the lesson is not the off-by-a-mirror: it is that a
   guard firing was read as evidence about the tool it guards rather than about the guard. Checked
   clean afterwards on four sheets.

3. **My own `verify.sh` piped the label survey through `tail -4`**, and the survey *is* the
   duplicate-label check. It cut `CV_IN` off a two-label page and reported one label. Fixed on both
   pages; the survey now prints whole.

## What could not be done, or was not verified

- **`verifyPageAgainstModel` could not be used, and an earlier comment in `repair/draft.ts`
  promising an `intent_check.ts` built on it was wrong and is corrected.** That function compares a
  page against a *committed netlist export*, and neither circuit has one — neither is a board and
  nothing generates one for them. Handed the model's own nets it would compare
  `intentFromNetwork`'s output against itself: a check that cannot fail. **What stands in its place
  is now FOUR things, not the three named here, and `netcompare.ts` is not one of them — it does not
  see net names at all. See "Fix round 1" below; `draft.ts`'s module comment carries each guard's
  reach.**
- **`toImportedNetlist` cannot lower either model** — it refuses a component with no
  `part.footprint`, which is every panel part here. `netcompare.ts` uses `compareSheetToModel`
  instead, the same production comparison the drafted-page tests use, which carries footprint-less
  parts in their own list rather than passing them.
- **No `sym-lib-table` is committed beside either page.** The one copperhead writes points every
  library at `${KIPRJMOD}/sym-lib-cache/*.kicad_sym`, which is not committed — the staged preamp
  page committed the table without the cache, so its table resolves to nothing. A table pointing at
  absent files makes KiCad report broken libraries, worse than the `lib_symbol_issues` warning. Each
  sheet embeds its own `lib_symbols` and renders and exports correctly either way. Recorded in both
  `REPLAY.md`.
- **No board directory, `perfboard.json` or Makefile was created for either circuit**, per the
  caller's ruling. `make draw` was not used; the mechanical steps came from the repository's own
  `tools/draught/draw-sheet.ts` (`draftRenderMeasure`: copperhead, `repaperToUSLetter`, `kicad-cli`,
  the measurement suite with `selftest.py` first), `draughting/pages/pins.py`,
  `draughting/pages/net_strokes.py`, `draughting/pages/counts.py`, `depth.py` and `erc_counts.py`.
  `draughting/pages/page.py` and `text_edits.py` were **not** reusable — `place_ops` there refuses a
  draft carrying power symbols and `Wiring` requires one label per hierarchical port — so each page
  carries a `repair/opgen.py` sibling, and the two copies are kept byte-identical.
- **The arrangement alternatives named above as "not drafted" are genuinely unmeasured.** Saying
  what they would have cost would be invention.
- **Nothing was sent to the owner.** Stopped at the brief's step 7, as instructed.

## Fix round 1 — 1 Critical, 4 Important, 7 Minor

Round 1 of 5. Every finding below was checked against the repository before being acted on, as the
instructions required; where a finding was understated or its mechanism different from the report's,
that is said so. **Neither `.kicad_sch` was edited, and both replays still reach the hashes the
owner's verdict is bound to** — `f04f6f23290be4fe0aff7bdd85f718f55ca610f5bdaf66780955587f14b2b808`
and `d6a7171a21e01b2bec57eed82b095d64b2068067f96657ad4980b6c06ac60b96`.

### C1 — the claim that `netcompare.ts` proves the withheld net came back. CONFIRMED, and wider than reported.

The claim is false. I confirmed the mechanism in the code and then measured it on both committed
pages rather than on a reconstruction:

| the committed page, altered | `netcompare.ts` | ERC |
| --- | --- | --- |
| unaltered | binding differences 0, exit 0 | 0 errors |
| port label **deleted** | binding differences 0, exit 0 | **1 error `pin_not_connected`** |
| port label **renamed** `WRONG_NAME` | binding differences 0, exit 0 | **0 errors** |

Identical on both pages (`CV_OUT`/`SW2.2` and `CV_IN`/`RV5.3`). `partitionOf`
(`lib/kicad/sheet-agreement.ts:223-225`) reduces each net to a sorted MEMBER string and the
comparison at `:484` is `model.join("\n") !== schematic.join("\n")` over those strings, so net names
never enter it; with the label gone the pin becomes a singleton `unconnected-(SW2-B-Pad2)` /
`unconnected-(RV5-Pad3)` whose one-member set equals the model's own one-member set for the port.

**The third row is the part the review did not have, and it is why the fix is not only wording.**
The reviewer measured the deleted case and found ERC catches it. A label that is **present and
misnamed** was caught by nothing at all: netcompare clean, ERC clean, indistinguishable from the
correct page. The cause is that the net and its pin are declared **twice** — `draft.ts`'s
`WITHHELD_PORT_NETS` and `layout.py`'s `EXTRA_PINS`/`LABEL_NETS` — and only the first was bound to
the model, with nothing comparing the two. `draft.ts:64`'s "named here and nowhere else" (M3) is not
a separate cosmetic defect; it is this hole, written down as if it were not there.

**What was done, in the order it matters:**

1. **A guard that can fail** — `opgen.Wiring._check_withheld`. A label net absent from the draft
   intent is a withheld one, and it must be a net **of the model** reaching exactly the one pin
   `layout.EXTRA_PINS` labels, read from the full intent (`drawingIntent()`'s own output, which
   `draft.ts` writes in the same run; `repair.py` now passes its path). Proven to fire, not asserted
   to:
   - withheld net renamed in `layout.py` → `exit 1`, *"label_nets names WRONG_NAME, and the circuit
     has no such net … A label naming a net the model does not have is a net that exists only on the
     page, and no netlist comparison reports it."*
   - its label moved to a pin the model puts on another net → `exit 1`, *"SW2.1 is on OSC_A_OUT in
     the intent and also given as CV_OUT"* (the pre-existing conflict check; the layering holds).
2. **ERC made a step that runs**, per the instruction's point 2. `erc_counts.py` prints and always
   exits 0, so `verify.sh` printed a non-zero error count and carried on. It now gates on the count.
   Proven to fire: run against the label-deleted copy it reports `errors 1, warnings 8` and exits 1.
3. **The claim corrected in all six places**, with each guard's actual reach written out rather than
   a second sweeping sentence: both `repair/draft.ts` module comments, both `repair/REPLAY.md`, both
   `RECORD.md`. Each states what netcompare does cover (which pins share a net), what it does not
   (what a net is called), that ERC fails a missing label and not a misnamed one, and that the
   op-list guards reach the committed sheet only through `replay.sh`'s byte comparison. The original
   false sentence is quoted and refuted in place rather than deleted, since the pattern is the
   finding.
4. **`task-9-report.md`'s own two statements of it** marked false and repointed here.

**On the pattern rather than the sentence.** The false claim sat three lines below my own comment
saying a check that cannot fail is worse than no check. What produced it: I reasoned about what the
withheld net *means* (it must reappear on the export, and the label is what puts it there) instead
of reading what `compareSheetToModel` compares. Both halves of that sentence are true — the label
does put the name on the export — and the conclusion drawn from them is false, because the thing
reading the export never looks at the name. **A guard named by what it is for, rather than by what
it compares, is the shape to distrust.** The correction states each guard's reach and names the one
case none of them covers: a label whose name is wrong in the model as well, which is not wrong.

### I1 — `counts.py`'s comment names the wrong blast radius. CONFIRMED, and the carrier case is the instructive half.

Measured over `git ls-files '*.kicad_sch'`: **five** committed Pultec pages under `drafted/`, not six
(the sixth `copperhead_power:` Pultec sheet is `docs/research/2026-10-30-mid-letter-redraw/`, a
research snapshot, not a committed page). `drafted/h7-platform/h7-carrier/carrier.kicad_sch` matches
the text `copperhead_power:` **only inside its own `lib_symbols` cache and carries zero instances** —
so its counts are unchanged, exactly as the coordinator said.

That distinction is the one this counter is about, so the comment now states the **criterion** rather
than a list: a page's output changes iff it holds at least one symbol **instance** whose lib_id names
a library in `POWER_LIBS`, re-derivable by running `counts.py` over `git ls-files '*.kicad_sch'`. A
list of pages in a comment rots the way a count does; the criterion does not.

### I2 — neither page is in any test or `make check` arm. CONFIRMED. Recorded, not closed.

`tests/circuits/drafted-kicad-round-trip.test.ts:59` and `drafted-render-binding.test.ts:29` are
board-keyed, these circuits are deliberately not boards, and nothing invokes either `verify.sh` or
`replay.sh`. Each `RECORD.md` now carries a section **"This page is in no test and in no `make check`
arm"** naming both registries with line numbers, saying the agreement is proven only by a script a
person runs by hand, and giving the two commands to run until it closes.

**Proposed, not implemented** (the not-a-board ruling stands): the round-trip test enumerates boards
to obtain a `{sheet, model}` pair. It could take an explicit list of such pairs to which the
board-derived ones are appended — the bench pages supply their own pair, with no board entry, no
`perfboard.json`, and no change to what a board-enumerating sweep sees. **Cost as far as I can see
it:** the test's fixture plumbing changes shape, so every board page's row moves through a new code
path and the change must be shown not to weaken what it already proves; and
`verifyPageAgainstModel` is unusable for these two pages (it wants a committed netlist export, which
only a board has), so the pair's comparison would have to be `compareSheetToModel` — two comparison
paths to keep in step.

### I3 — `symbol_pins.py` exits 0 on a difference; the skip looks like a pass. CONFIRMED, and there was a third defect.

All three parts verified and fixed:

1. `symbol_pins.py` printed `PIN GEOMETRY DIFFERS` and exited 0 → now exits 1 naming the symbols.
2. **`verify.sh:63` read it through `python3 symbol_pins.py | grep …`**, and a pipeline reports
   grep's status, not the script's. So even after fix 1 the exit would have been discarded. Not in
   the finding; found while fixing it. Now run to a file, status checked, then the file read.
3. The skip is the fresh-checkout **default** (the cache is under gitignored `build/*`), and the
   script still printed "every step ran" and exited 0. It now prints
   `verify.sh: INCOMPLETE - every step ran EXCEPT: vendored vs installed symbol pins` and
   **exits 2** — distinct from 1 so an unrun check is distinguishable from a failed one, non-zero so
   neither reads as a pass. Proven by moving the cache aside: `exit=2`.
4. `RECORD.md`'s *"it runs in `verify.sh` on every pass"* corrected, with the cache's gitignored
   status, both false-green defects, and the command that makes the step run.

### I4 — not mine. Untouched. `docs/schematic/verdicts.md` not opened or edited.

### Minor

- **M1 — CONFIRMED, and fixed with a check rather than a reworded comment.** `opgen.py:13-14` cited
  `TOOLING.md:1256` as grounds for *not* promoting the file, which inverts it: two sightings are the
  threshold being met. Corrected, and since the real defect was that nothing detected divergence,
  **`tests/circuits/bench-repair-opgen-copies.test.ts`** now refuses unless every committed
  `drafted/*/*/repair/opgen.py` is byte-identical. It globs, so a third copy is covered on the day
  it is committed. Proven to fail: appending one comment line to one copy fails the test.
- **M2 — CONFIRMED.** `opgen.py:7-8` said "exactly one label" where the VCO has two, and `:216`
  called every `label_nets` entry a withheld net. `VCO_DRIVE` is **not** withheld — it reaches three
  pins, copperhead drafts it, and its label names the net where it leaves the page for the PT2399's
  pin 6. Both corrected; the message now reads "exactly one per net in label_nets", and
  `_check_withheld` tells withheld from drafted by whether the draft intent carries the net, rather
  than by a list anyone maintains.
- **M3 — CONFIRMED.** Folded into C1 above, because it is the same hole: `layout.py:142` and `:148`
  name the net and pin again, and that second declaration was what nothing checked.
- **M4 — CONFIRMED.** `counts.py:29` called its test "a suffix match on the library name"; `:34-35`
  is exact membership of the lib_id's library part in `POWER_LIBS`. Corrected, with the remaining
  hole restated as what it is — a hole in the whitelist, not in the test.
- **M6 — CONFIRMED at all five sites, and three more found.** `EVALUATING-DRAWINGS.md` §2's list is
  *better · best · worse · good · bad · clean · readable · legible · clear · tidy · wins · ugly*, and
  the ban is on the vocabulary rather than the intent, so a **denial spends it too**. Fixed: both
  `crop.sh` (×2 in one sentence), both `render.sh`, both `variants/make.sh`, both `REPLAY.md`, plus
  three the review did not list — `cmos-chaos-lfo/RECORD.md:136` ("not a claim that it would be
  worse"), both `REPLAY.md`'s "a worse state than the `lib_symbol_issues` warning", and one in my
  own new `verify.sh` text. A sweep over everything this task produced leaves nine hits, each judged
  and left:
  - two `RECORD.md` status lines quoting **the reviewer's own verdict**, attributed — §2 permits a
    quoted verdict and requires attribution;
  - four × *"a check that cannot fail is worse than no check"* — about a check, not a drawing, and
    it is the sentence the Critical turns on;
  - two × `layout.py` *"clear of its base wire"* — spatial, "away from";
  - one × `oscillation.ts` *"must clear the lowest V_T-"* — a voltage margin.
- **M5, M7** — the coordinator's. Left.

### One more of the same class, found by this round's own falsification runs

`repair/replay.sh:10` stated *"It does NOT write into the committed directory."* **It does.**
`repair.py` writes `01-place.json`, `02-wire.json`, `02-wire.nets.json` and `pins.json` beside
itself — which is the committed `repair/` directory — because those files are the committed record
of the repair (`TOOLING.md` step 5.5). On an unmodified page they are rewritten identically and
`git status` stays clean, which is why a false claim sat in that header unnoticed.

**The trap it hides, measured:** every op-list carries a `target_file` field holding the sheet's file
NAME. Running `repair.py` against a scratch sheet under any other name silently rewrites a committed
artifact with that name in it. I did exactly that while falsifying the new guard — on a copy called
`case.kicad_sch` — and `01-place.json` came back with `"target_file": "case.kicad_sch"` in it. It was
restored from `HEAD` and the clean replay re-derives it identically, so nothing is left changed; the
header on both pages now says what the script does and names the trap.

This is the fourth comment-says-more-than-the-code defect in this directory in one round, and it was
found by running a check to see whether it could fail rather than by reading. That is the only method
that has caught any of them.

### Nothing declined

Every finding was reproduced before being acted on. The only instruction not carried out as written
is the one that says to: *"If ERC is what makes the missing label fail, say so and make it a step
that runs"* — done, **and** the measurement showed ERC does not cover the misnamed case, so a guard
was added rather than the comment being narrowed to ERC alone. The instruction's point 3 (do not
replace one unfalsifiable sentence with another; write the narrower thing) is why: the narrow thing
was that nothing covered a rename, and the honest options were to record the hole or close it. It
was cheap to close.

### Test status, and why the 17 full-suite failures are not this round's

`bun run check` reports **5210 pass, 17 fail**. **None is this round's**, established two ways
rather than assumed:

- **Every test that reads a file this round changed passes.** The set was found by grep, not
  guessed: `tests/circuits/bench-drawing-inputs`, `cmos-chaos-lfo`, `cmos-chaos-lfo-oscillation`,
  `vco-current-drive`, `vco-current-drive-budget`, `vco-current-drive-hold`, `rig-pt2399-core`,
  `tests/draught/pages-tables`, and the new `bench-repair-opgen-copies`. **91 pass, 0 fail.**
- **The same 17 are already recorded in this plan**, at `progress.md:1168`: *"17 failures seen,
  every one in `h7-seed-*` or `h7-module-*`, none in a file this plan touches."* Same count, and
  those files are ones nothing here goes near.

A second full-suite run was started to name them individually and was **stopped deliberately**, for
the reason that same progress entry gives: it contends for `kicad-cli`, which the drawing loop
needs, and it had run 45 minutes against other sessions' suites without flushing its output. The
targeted run above is the stronger evidence for the question actually at hand.

### Commands run, with their results

```
sh drafted/cmos-chaos-lfo/cmos-chaos-lfo/repair/replay.sh
  → f04f6f23290be4fe0aff7bdd85f718f55ca610f5bdaf66780955587f14b2b808 — byte for byte, unmoved
sh drafted/vco-current-drive/vco-current-drive/repair/replay.sh
  → d6a7171a21e01b2bec57eed82b095d64b2068067f96657ad4980b6c06ac60b96 — byte for byte, unmoved
```

| measure | cmos-chaos-lfo | vco-current-drive |
| --- | --- | --- |
| binding differences vs model | 0 | 0 |
| ERC | 0 errors, 8 warnings | 0 errors, 21 warnings |
| true crossings / T-meetings | 0 / 0 | 0 / 0 |
| orphan junctions / tees without a dot | 0 / 0 | 0 / 0 |
| labels | 1 on 1 net | 2 on 2 nets |
| US Letter fit | yes | yes |
| symbols (parts, power, flags) | 34 (27, 5, 2) | 35 (21, 12, 2) |
| vendored vs installed pin geometry | n/a | all three IDENTICAL |
| `verify.sh` exit | 0, "every step ran" | 0, "every step ran" |

Falsification runs, so that no gate added here is asserted rather than demonstrated:

```
verify.sh on a copy with the port label deleted   → errors 1; "FAILED - ERC reports at least one ERROR"; exit 1
verify.sh with the symbol cache moved aside       → "INCOMPLETE - every step ran EXCEPT: …"; exit 2
repair.py with the withheld net renamed in layout.py → "label_nets names WRONG_NAME, and the circuit has no such net"; exit 1
repair.py with its label on another net's pin     → "SW2.1 is on OSC_A_OUT in the intent and also given as CV_OUT"; exit 1
bun test tests/circuits/bench-repair-opgen-copies.test.ts, one copy perturbed → "the committed copies … have diverged"; 1 fail
```

## Fix round 2 — NEW-1, and the staleness limit closed rather than written down

Round 2 of 5. The scoped re-review verdicted every round-1 finding addressed and found one new
Important defect in the round-1 diff. **Neither `.kicad_sch` was edited and both replays still reach
the hashes the owner's verdict is bound to.**

### NEW-1 — the anti-vacuity guard could not fail in the case its own comment names. CONFIRMED.

`tests/circuits/bench-repair-opgen-copies.test.ts:44-48` asserted `toBeGreaterThan(0)` under a
comment saying it exists to catch a drop to ONE copy. With one copy `1 > 0` passes, and a `Set` of
one digest has size 1, so **both tests go green in exactly the situation the test was written to
catch.** Confirmed by running it, not by reading: with one copy present the identity test reported
**1 pass** while the file it guards was unguarded.

**It is the shape I named in round 1 — a guard named for what it is FOR rather than for what it
COMPARES — committed inside the file I added to close that class.** Named for "more than one place",
comparing against zero. Recorded in the test's own comment rather than quietly corrected, because
the recurrence is the useful part.

Fixed to `toBeGreaterThan(1)`, with an explicit refusal above it so the failure names the condition
and says what to do instead of leaving a bare matcher diff. **Falsified in both directions:**

```
$ mv drafted/vco-current-drive/vco-current-drive/repair/opgen.py <aside>
$ bun test tests/circuits/bench-repair-opgen-copies.test.ts
error: this test exists because the op-list writer is committed in more than one place, and the
glob now finds 1: drafted/cmos-chaos-lfo/cmos-chaos-lfo/repair/opgen.py. With fewer than two
copies the identity assertion below cannot fail, so it would pass vacuously and go quiet. If the
file was promoted into draughting/pages/, or a one-page repair was removed, delete this test file
in that change rather than leaving a check that compares nothing. If the glob is simply not
finding the copies, fix opgenCopies() - a search that finds nothing is not a repository with
nothing in it.
(fail) the one-page repair op-list writer > is committed in more than one place, which is what
       makes the identity check necessary
 1 pass, 1 fail
```

The `1 pass` in that run is the point: the identity check still passed vacuously, and the
anti-vacuity test is now what catches it. With **zero** copies the glob branch names itself too
(`the glob now finds 0: (none)`) and both tests fail, `0 pass, 2 fail` — so a broken `opgenCopies()`
cannot read as a repository with nothing in it either. Both files restored; `git status` carries only
this round's three intended edits.

### In-scope note (a) — the stale full intent. CLOSED, not written down.

The guard added in round 1 reads the gitignored `build/draw/<board>.intent.json`. An absent file
already refused loudly; a **stale** one was undetected, and `replay.sh` compares only the *draft*
intent. **A cheap exact comparison turned out to exist**, so I closed it rather than recording the
limit:

`draft.ts`'s `draftIntentOf` returns the full intent with the withheld nets **filtered out and
nothing else changed**, so the two files must agree exactly on every other net, by name and by pin
list. `replay.sh` already pins the draft side to the model; `Wiring._check_full_intent_fresh` now
pins the full side to the draft side. **Falsified, twice:**

```
$ <rename a KEPT net, RATE_B -> RATE_B_OLD, in build/draw/cmos-chaos-lfo.intent.json>
$ python3 repair.py <a fresh draft>                                           exit=1
wire: …/build/draw/cmos-chaos-lfo.intent.json is STALE. Its nets, less the withheld ['CV_OUT'],
do not match the draft intent this repair was given. Only in the full intent: ['RATE_B_OLD'].
Only in the draft intent: ['RATE_B']. Same name, different pins: []. …

$ <rename the WITHHELD net, CV_OUT -> CV_OUT_OLD>
$ python3 repair.py <a fresh draft>                                           exit=1
wire: … is STALE … Only in the full intent: ['CV_OUT_OLD']. Only in the draft intent: []. …
```

The second case is caught by the staleness check **before** the "circuit has no such net" check,
which is the better diagnosis of the two: the net did not vanish, the file is old.

**Its limit is stated where the guard lives, because an absent file refusing loudly made it tempting
to call the guard complete: it compares NETS ONLY.** A full intent whose nets are unchanged but
whose components, values or pin numbers moved is not detected here, and nothing else in the repair
detects it — the case arises only when `repair.py` is run by hand against a leftover `build/draw/`
file, since a replay rewrites it.

### Not re-opened, as instructed

The guard's generation-time reach — a label renamed by hand on the committed sheet is caught only by
`replay.sh`'s byte comparison — is scoped at LFO `draft.ts:66-71` and belongs with I2, which stays
recorded-not-closed. M5 and M7 left as the coordinator's.

### Commands run

```
$ bun run typecheck
$ tsc --noEmit                                                     (no output: clean)

$ bun test tests/circuits/bench-repair-opgen-copies.test.ts
 2 pass, 0 fail, 2 expect() calls                                  Ran 2 tests across 1 file

$ sh drafted/cmos-chaos-lfo/cmos-chaos-lfo/repair/replay.sh
replay.sh: the replay reproduces the committed sheet byte for byte
f04f6f23290be4fe0aff7bdd85f718f55ca610f5bdaf66780955587f14b2b808

$ sh drafted/vco-current-drive/vco-current-drive/repair/replay.sh
replay.sh: the replay reproduces the committed sheet byte for byte
d6a7171a21e01b2bec57eed82b095d64b2068067f96657ad4980b6c06ac60b96
```

Both `opgen.py` copies are byte-identical after the change, which its own test now checks
non-vacuously.
