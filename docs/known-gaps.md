Known gaps
==========

> **THIS REGISTER IS FROZEN. DO NOT ADD TO IT.** The owner, 2026-10-27:
> *"I'm worried that the gaps ledger is silting up with obsolete and misleading
> information."* and *"cut hard, but don't add to it. It's a nucleation site for
> misinformation."*
>
> **What was cut and why.** It held **273 entries over 30,549 lines** - 112 lines
> per entry, the longest 594. **83 amendment banners across 46 entries**, because
> entries were patched in place instead of rewritten or removed: `G259` carried
> eight. Only **29 of 302 numbers had ever been deleted**, although this file's
> own rule was that a resolved entry is deleted rather than marked closed. What
> remains is **31 entries**: the owner's decisions, directives, rulings and
> declinations in his own words, plus the open questions he is owed an answer on.
>
> **Why those and nothing else.** A decision of his that is lost gets re-asked,
> and re-asking costs him attention and stalls the work behind it. Everything
> else in here was one of two things: a finding that the code, the tests or the
> tools state better and nearer to where it applies, or a **current-state claim**
> - a count, a census, a figure - which is the silt. `CLAUDE.md` already named
> that failure and its remedy: the board figure was `0`, `1`, `2`, `5`, `6` and
> `7` inside five days with three files disagreeing at once, and
> *"`bun tools/schgen/board-sheets.ts` is the only thing that answers this
> question; a figure in prose is a transcription with a date on it."*
>
> **A `G<n>` REFERENCE ELSEWHERE IN THE REPOSITORY MAY RESOLVE TO NOTHING, AND
> THAT IS EXPECTED.** At the cut there were **822 citations across 232 TypeScript
> files and 1,781 across 217 other markdown files**. They were deliberately NOT
> rewritten: a reference that resolves to nothing is inert, and a reference that
> resolves to a stale claim is the thing this cut is for. A reader who finds a
> dangling `G<n>` should read the code, run the tool, or look at the artifact.
>
> **Where a finding goes now.** Next to the thing it is about - a comment beside
> the code, an assertion in a test, a refusal message, a line in the spec for the
> work in hand. An owner decision goes in the spec it bears on. **The full file is
> in git** at `a4b66de` if something here is needed again:
> `git show a4b66de:docs/known-gaps.md`.

**`G<n>` IN THIS FILE MEANS AN ENTRY IN THIS FILE, AND NOTHING ELSE.** `CRITERIA`
numbers its own clauses with the same letter, so every CRITERIA reference is
written `CRITERIA G<n>` in full. A bare `G<n>` is this file's.


Open: an owner decision is what settles these
---------------------------------------------

### G71 - no published source states an acceptable number of wire crossings, bends or wire length, so a threshold in a readability rubric would be this project's invention wearing a citation

Measured by the standards research pass (`docs/schematic/readability-research.md`
§2.2, §4.2, §7.3, committed `51f8362`; moved under `docs/schematic/` and indexed
by `docs/schematic/README.md` on 2026-10-19): **every source it could read says
*minimise* and none says how few is few enough.**

- ANSI/ASME Y14.15-1966 **15-7.2**: connecting lines *"should be drawn with as
  few bends and crossovers as possible"*; **15-6.3.5**: *"a minimum of line
  crossings"*. A **withdrawn** standard - G68.
- IEC 61082-1:2014 **Figure 36** is *titled* "Example for avoiding bends and
  cross-overs" and its clause text was not obtained (G70). A title is not a
  requirement (G69).
- **The research literature is weaker here than the standards, not stronger.**
  Hsu & Lin (MLCAD 2022) and the corresponding patent US 12,475,291 report only
  **relative** reduction - the patent *"contains no minimum/maximum numeric
  specifications for acceptable metric values"*. Weave states it *"does not yet
  report the crossing, bend, or visual-similarity metrics"*. EEschematic scores
  aesthetics **subjectively, 5/10 to 9/10, by a human**, and names that as a
  limitation of its own work.

**The consequence that binds.** Inventing a crossing or bend threshold would put
this project **ahead of every published source while appearing to cite one** -
which is G67 clause 7's rubric failure one level down, and the exact shape the
governing invariant exists to prevent.

**The threshold-free form that is available, recorded as a CANDIDATE MECHANISM
and not as a decision.** The field measures these quantities relatively: compute
them for a netlist, record them, and require them not to get worse for that
netlist. `CLAUDE.md` already endorses the economics (*"Minimising a measurable
cost is not a taste judgement"*). **Nobody has decided this is the form**, and
an agent adopting it because it is the only form available would be choosing its
own grading.

**The trap beside the bait.** If absolute thresholds are wanted anyway they are
an owner decision, informed by measuring this repository's existing hand-drawn
Pultec schematics - and `CLAUDE.md` names the trap in that sentence: measuring
them and then treating them as the ceiling makes the as-built artifact the
criterion. **That measurement has not been performed.** The measurement would
inform the decision; it is not the decision.

**EXTENSION, 2026-10-19: the one project that shipped agent-generated schematics
never attempted a readability number either, and it is worth knowing that before
anyone goes looking for one.** This is a measurement that found nothing wrong,
recorded for that reason. The pedals schematic generator was searched three ways,
each of which could have turned up an attempt: all 278 session transcripts
(743 MB, streamed) for `readability score`, `legibility score`, `aesthetic
score`, `crossing count`, `count crossings`, `wire crossings`,
`minimise/minimize crossings`, `readability metric`, `score the layout`, `grade
the readability` - **two substantive hits, neither a scoring attempt**; a
non-test grep of the generator, where every occurrence of "crossing" is strictly
about electrical correctness (a label at the crossing of two wire interiors joins
both nets, so it is refused) and **never about counting crossings for looks**;
and all three revisions of its spec plus both third-party design reviews, none of
which proposes a metric. **Nobody tried to score readability and failed. It was
never attempted** - the reviewer who blocked the labels design proposed templates
plus a no-fallback rule plus an independent reading gate *instead of* a metric,
and that is what was built.

Read with the rest of this entry, that makes the threshold-free form above the
**only** form anybody has shipped, which strengthens it as a candidate and does
not turn it into a decision. The reading the history research offers - INFERRED
there, and recorded here as its reading rather than as a finding - is that
readability in that generator is a **criterion/mechanism split** of exactly the
kind `CLAUDE.md` insists on: the criterion is *"an independent reader can follow
this block from the drawing alone"*, which is a judgement and never a number, and
the mechanisms are templates and clearance refusals, which are machine-checkable
**because** they are not the criterion. A port that goes looking for the number
that means "legible" would be building something that project deliberately did
not build.

**EXTENSION, 2026-10-23, FROM A PRIMARY SOURCE THIS ENTRY HAD NOT READ: THE
MOST-CITED PENALTY MODEL IN COMPUTING DECLARES ITS OWN COST FUNCTION ARBITRARY,
WHICH MEANS "ADOPT THE LITERATURE'S COST" IS NOT A MOVE THAT EXISTS.** This
entry's standing worry is that a threshold invented here would be *"this
project's invention wearing a citation"*. Task 6 of the text-handling research
plan read Knuth and Plass, *Breaking Paragraphs into Lines* (1981), in full -
`docs/schematic/text-handling-research.md` §6.1 pins the file by SHA-256 and
verifies every quotation against the rendered page image rather than the scan's
OCR layer - and found the authors saying it of themselves, of **both** of their
formulae:

> *"The above formula for delta_j is quite arbitrary, like our formula for
> beta_j, but it works well in practice because it has the following desirable
> properties..."* (`[READ]` p.1129)

They also state the cost of tuning it: *"So many parameters are present, it is
impossible for anyone actually to experiment with a large fraction of the
possibilities"* (`[READ]` p.1162).

**What this changes about this entry is the shape of the available move, not its
verdict.** The literature supplies a SHAPE - a continuous cost rather than a
yes/no test, squared so one bad item cannot hide behind many mediocre ones, with
an **infinite** grade for the inadmissible beside a **finite** one for the merely
bad (*"values of r_j > 1 are only finitely bad, so they will be permitted if
there is no better alternative"*, `[READ]` p.1127). It does not supply numbers
anybody could import. **Importing the shape is importing a shape; importing the
coefficients would be this entry's failure mode with the citation's own
consent**, which is worse rather than better, because the borrowed authority is
explicitly disclaimed at the source.

- **Verified** CONFIRMED by the writer of §6 for the retrieval, the hash and the
  three quotations, each read on the page image. Nothing here was taken from a
  secondary account of the paper.
- **It authors no criterion and changes nothing.** The criterion/mechanism split
  below is unchanged, and §6.7 of the research document names what the
  literature's costs ARE and whether this repository could measure each - it
  chooses none, for this entry's reason.

- **Found** 2026-10-19, by the standards research pass committed at `51f8362`,
  read in full by this writer. **The extension** was added the same day from §4
  and §10 (candidate 2) of `docs/schematic/schgen-development-history.md`
  (`8a4d8f7`), which is a different document by a different author - its evidence
  and verification status are stated separately below.
- **Evidence** §2.2, §4.2 and §7.3 of that document, with the Y14.15 clause
  quotations, the patent's own statement about numeric specifications, Weave's
  own sentence declining the metrics, and EEschematic's 5-10 subjective scale.
  **For the extension:** the three searches named above - the transcript keyword
  scan, the non-test grep of `tools/schgen`, and the three spec revisions plus
  both design reviews. **Unlike the rest of this entry, those ARE checks that
  could have failed**, and one of them nearly did: the scan returned two
  substantive hits and both had to be read and dismissed.
- **Verified** **no - RELAYED, by two separate hands.** The standards document's
  text was read by this writer at `51f8362`; everything in it was gathered by web
  fetch through a summarising tool, with nothing cloned, executed or rendered, and
  the document says so about itself. **A fetched web page is not a check that
  could have failed.** The extension is relayed one step further: the history
  research marks its three searches CONFIRMED and names them, but **this writer
  re-ran none of them**, and they are over another repository's tree and
  transcripts.
- **Why it is open** a threshold is an acceptance criterion for an artifact this
  repository's agents produce, so no producing agent may author one; and the
  honest alternative - that there is no threshold - is itself a decision about
  what gate 14 can contain.
- **What would settle it** **CRITERION:** no criterion in a schematic readability
  rubric carries a numeric crossing, bend or wire-length threshold unless a named
  source states it with a clause, or the owner states it as his own decision and
  it is recorded as his. **MECHANISM, untried:** adopt the relative form above -
  measure per netlist and require no regression - which needs no threshold and is
  what the field does; or put the absolute question to him with the as-built-
  ceiling trap stated. Nobody has been asked.

### G82 - nobody with domain expertise ever looked at the drawings this program is about to inherit its templates from, and "acceptable" meant an agent reading PNG renders

**This is the provenance of the artifact, not a complaint about it.** The
schematic generator this program proposes to port produced drawings that were
accepted. The question a later reader cannot re-derive is **by whom**, and the
answer is: by another agent.

| what decided it | what that was |
| --- | --- |
| The gate | A subagent, denied the circuit description, the code, the IR and the design notes, given only the PDF and one section of a render report, instructed to convert every page to PNG at 300 dpi (900 dpi for spot checks) and crop region by region. *"A block that cannot be followed is a defect even if every machine check passes."* |
| The verdict | 103 blocks checked, 101 followable. **20 numbered defects, exactly 1 blocking.** Two passes, three fix rounds, by the same reviewer. |
| What shipped | **16 of the 19 first-pass cosmetic defects were knowingly not fixed**, each listed under *"Known cosmetic items, left as they are by the controller's ruling"* with its cost stated. Half-empty sheets, two different VSSA glyphs on one page, abutting power symbols, sideways supply arrows. |
| Who else looked | **No human.** Confirmed absent from the owner's 123 messages in the session; the spec itself recommends *"a paid human review … before first fab"* and the research found no evidence one happened. |

So **"acceptable" meant one blocking defect fixed and nineteen cosmetic ones
adjudicated by the producing side** - not "clean", and not "a person with
domain expertise read it". The one blocking defect is the reason the gate was
worth having at all: KiCad's do-not-populate cross ran along a Zener's sloping
sides and through its cathode bar, so *"even at 900 dpi the zener's orientation
(anode/cathode) cannot be read"* - on a page whose own note told the builder to
fit that part. A correct netlist, a passing ERC and eight green gates, and the
drawing still could not be built from.

**Why this is his to rule on and not an agent's.** `CLAUDE.md` forbids the
producing agent from authoring the acceptance criteria for its artifact, and an
agent reading renders is a legitimate criteria channel only while somebody other
than the producing side has said it is sufficient. **Nobody has said that here.**
A port that adopts the templates adopts this provenance with them, and the
question of whether a human legibility review is required before this repository
accepts a generated schematic - and if so, at what point, and whose - has never
been put to him.

- **Found** 2026-10-19, by this task, reading §5, §9 and §10 (candidate 3) of
  `docs/schematic/schgen-development-history.md`.
- **Evidence** that document's §5, sourced to the pedals repository's committed
  `h7-platform/boards/v1/VERIFICATION.md` (1295 lines, readability review from
  line 945) and to the reviewer's dispatch prompt recovered from
  `subagents/agent-a5ece5e34462a1b75.jsonl` line 1; the absence of human review
  is its §9, established against the owner's 123 messages in that session.
- **Verified** **no - RELAYED.** The history research read those primary sources
  and marks these claims CONFIRMED; **this writer read the research document, not
  the transcripts or `VERIFICATION.md`.** Both are in another repository
  (`/Users/orion/work/pedals-work/digital-pedal-platform`) and the transcripts
  are 743 MB.
- **Why it is open** it is a criteria decision, and the only person who may make
  it has not been asked. **Nobody asks him unprompted** - this entry exists so
  the question survives until it is naturally in front of him, which is when the
  program's acceptance gates are specified.
- **What would settle it** **CRITERION:** an owner ruling on whether an agent
  reading rendered pages is a sufficient legibility gate for a schematic this
  repository generates, or whether a human must read one, and at what point.
  Until he rules, no document here may describe the ported templates as
  human-validated - because they are not. **MECHANISM, untried:** put it to him
  alongside the related unestablished fact (§9: whether the pedals third-party
  design reviewer was a human or a model - *"Only the owner can settle it"*), so
  one question covers both channels rather than two separate asks.

### G154 - OWNER QUESTION: should `circuits/opamp-buffer` become a directory like the other four circuits? Task 9 added a SECOND top-level file under the existing exception

`CLAUDE.md` is explicit: *"Every circuit owns a directory under `circuits/`"*,
and *"**No KiCad file sits at the top level of `circuits/`.** It gets a
directory even when the circuit is one schematic and one module."*
`circuits/opamp-buffer.ts` is the standing exception and predates this task;
every other circuit - `pultec`, `pt2399-core`, `transistor-preamp`,
`optical-compressor` - has one.

**Task 9 added `circuits/opamp-buffer.schematic.ts` beside it, at the top level,
because its brief names that path** - and that is a second file under an
exception rather than an extension of the rule or a fix to it. Controller ruling
**R20** decided to follow the brief and record the tension rather than
restructure: moving `opamp-buffer.ts` into a directory changes the import depth
of every module that reads it, which `CLAUDE.md` warns *"shows up as a confusing
type error at an untouched line … not as 'module not found'"*, and it is not
Task 9's work.

- **Found** 2026-10-20, Task 9, Step 5, under controller ruling R20.
- **Evidence** `ls circuits/` lists `opamp-buffer.ts` and
  `opamp-buffer.schematic.ts` as the only two files at that level, beside four
  directories; `grep -rn "circuits/opamp-buffer.ts" --include='*.ts' .`
  outside `node_modules` returns **17 lines**, of which **three are actual
  `import … from` statements** whose relative depth a move would change -
  `tools/schgen/symbol-census.ts`, `tests/circuits/opamp-buffer.test.ts` and
  `tests/kicad/footprint-names.test.ts`. The other fourteen split as
  **twelve prose references in doc comments** and **two lines in
  `tests/cli/schematic-stub.test.ts`**, which passes the path as a STRING
  (`["circuits/opamp-buffer.ts", "opampBuffer", OUT]`) and would break
  differently - a string a typecheck cannot see. A check
  that could have failed: the file could have had no importers, in which case
  the move would have been cheap.
  **AMENDED 2026-10-21 BY TASK 19, WHICH DELETED `tests/cli/schematic-stub.test.ts`
  (**G248**) AND SO CHANGED THIS FIGURE.** `[RAN]` the same grep at this commit:
  **15 lines, of which 3 are imports, and 0 in `tests/cli/schematic-stub.test.ts`**
  - so the string-reference hazard this clause named is gone and **the only
  remaining cost of the move is the three import depths.** The owner question is
  unchanged and cheaper than it was.
- **Verified** CONFIRMED - this writer created the second file and read the
  CLAUDE.md sentences it sits against.
- **Why it is open** **it is the owner's to decide and nobody asks him again
  unprompted.** It is recorded, not raised.
- **What would settle it** **an owner decision**, one of three: give
  `opamp-buffer` a directory like the other four and fix the import depths;
  state that the exception is permanent and that files may be added under it; or
  state that the rule's intent is about KiCad files only, in which case two
  `.ts` files at the top level are not an exception at all and `CLAUDE.md`'s
  sentence about a directory *"even when the circuit is one schematic and one
  module"* needs the narrower wording.

### G252 - OWNER QUESTION, REOPENED BECAUSE ITS RECORD WAS DESTROYED: what the Cuts table's `Separates` column should say was a choice among three that the deleted G36 reserved for the owner; an agent's change picked one and the entry was deleted as "fixed" thirteen seconds later

**THIS IS `CLAUDE.md`'s NAMED INVARIANT FAILING THROUGH A DELETION RATHER THAN
THROUGH A CHECK.** The invariant is *"An agent may never author the acceptance
criteria for the artifact it is producing."* The failure here is one layer
worse than authoring a criterion: **an agent closed a question the record had
reserved for a person, and the deletion removed the evidence that a question
was ever open.** A wrong answer would at least have left something to
contradict. **This entry exists to put the question back, not to re-answer it.
Nothing below decides it, and the chosen option is left in the tree
untouched** - reverting it would be a third agent deciding.

**THE QUESTION, RECOVERED VERBATIM FROM `288a28c^`'s G36 RATHER THAN
PARAPHRASED**, because the options ARE the question and a paraphrase would be a
second agent deciding what he was asked. G36's *"Why it is open"*, in full:

> *"what a build sheet should say a cut is for is an acceptance criterion about
> the printed artifact, and the agent producing that artifact may not author it.
> There is also a real choice underneath: the column could name the nets (as
> now), name the PARTS the cut separates, or be dropped - and dropping a column
> is not something to do while looking at one board."*

Its *"What would settle it"*, in full:

> *"the owner reads a Cuts table and says which of the three the column should
> be. If it stays net names, the ladder nets need names a person can use, which
> is a change in `circuits/pultec/physical/board.ts` rather than in the guide."*

And its closing line, written when the entry was re-checked at the plan's Task
6 and the column was left alone:

> *"Left exactly as it is: the decision this entry asks for is the owner's and
> he has not made it."*

**WHAT HAPPENED, WITH THE TWO COMMITS AND THE INTERVAL BETWEEN THEM.**
`[RAN]` `git log -1 --format=%ct` on each: **`67108f4`** (*"The cuts table says
what it separates, not a ladder net's name"*, 2026-10-18 12:23:08) rewrote the
column to **option 2** - it names the parts and pad terminals on each side of a
cut - and **`288a28c`** (2026-10-18 12:23:21), **thirteen seconds later**,
deleted G36 with the reason *"G36 (the Cuts table names ladder nets) is fixed by
the previous commit, so it is deleted rather than marked closed - supersede
means delete."* `[RAN]` `grep -c '^### G36 '` returns **1** against
`288a28c^:docs/known-gaps.md` and **0** at HEAD.

**OPTION 2 IS WHAT THE ARTIFACT DOES TODAY, AND THAT IS NOT IN DISPUTE.**
`[RAN]` `bun test tests/guide/cut-separates.test.ts` at HEAD: **3 pass / 0 fail,
16 `expect()` calls** - it dumps the real `boards/pultec-low-boost` through the
pinned veroroute binary and asserts the column names members, never a ladder
name. **G54** quotes two of the resulting cells off the generated
`guide.html` (`C18.2, LO BOOST 20Hz | C19.2, LO BOOST 30Hz`), so the printed
form is on the record even though the guide itself is not committed.

**AND NOTHING AT HEAD RECORDED THAT THE CONTENT WAS EVER HIS TO CHOOSE.**
`[RAN]` `git grep -n "name the PARTS\|which of the three the column\|or be
dropped"` over the tracked tree outside `.superpowers/`: **no hits.** **CONTROL,
which could have answered differently and did**: the same grep shape for
`"names what a cut separates"` returns `tests/guide/cut-separates.test.ts` and
`tests/guide/guide.test.ts`, so the search reaches the files that talk about
this column - it is the QUESTION that is absent, not the subject. The only
surviving `Separates` entry is **G54**, which is about one cell being 108
characters wide and takes the column's content as settled.

**THE COMPLICATION, WHICH IS SHARPER THAN THE FINDING AND WHICH THIS WRITER
CANNOT RESOLVE - RECORDED UNDIAGNOSED RATHER THAN OMITTED.** The test written
in the very commit that chose the option says, in its module header
(`tests/guide/cut-separates.test.ts:5-8`):

> *"`docs/known-gaps.md`'s G36, deleted by this change, named the defect; **the
> owner's recommendation** (naming the parts a cut separates, never the net
> alongside them) is what this file asserts."*

**So the committed tree asserts an owner recommendation for option 2 while the
entry it names says he had not decided.** `[RAN]` `git log -S"the owner's
recommendation" -- tests/guide/cut-separates.test.ts` returns `67108f4` alone,
so that sentence and the choice arrived together; and `67108f4`'s own commit
message does not mention the owner at all. **There is exactly one candidate
channel and it is the same date**: **G19** and **G48** record that *"The owner
was put four recommendations about the printed build guide at once and accepted
all four"*, replying *"your recommendations. I don't care about the sparse pdfs.
leave that alone"* on **2026-10-18**. **Two of those four are recorded verbatim
and two are not** - G19 carries the ground-`0` one and G48 the sparse-pages one,
and `[RAN]` a search of every file on disk, gitignored reports included, for
`I.d leave it` and for `your recommendations` returns `docs/known-gaps.md` and
nothing else. **So whether the cuts table was recommendation 1 or 3 is not
decidable from this repository**, and the two recorded recommendations both end
*"If you don't care: I'd leave it"* - advice to change nothing - which is weak
evidence against a fourth that asked for a rewrite, and is not evidence enough
to conclude either way. **Both readings are bad in different ways**: if the
column WAS among the four, an owner acceptance that licenses a rewrite of a
printed artifact went unrecorded and the entry was deleted without citing it;
if it was NOT, the producing agent asserted an owner recommendation for its own
artifact's acceptance criterion. **Neither is settled here and the writer of
this entry may not settle either.**

- **Found** 2026-10-21, the whole-branch review's question 4 (a sweep of all 25
  true register deletions on this branch), which established that G36's
  deletion resolved an owner question by having an agent answer it. **The
  owner's-recommendation conflict above was NOT in that review** and was found
  by this writer while recovering G36's text, by reading the test the choosing
  commit added.
- **Evidence** G36's text as quoted, read from
  `git show 288a28c^:docs/known-gaps.md`; the two commit messages and their
  thirteen-second interval from `git log`; the HEAD-versus-`288a28c^` heading
  counts; the no-hit grep with its passing control; the `cut-separates` drive at
  3 pass; the on-disk search for the other two recommendations.
- **Verified** **CONFIRMED** - this writer recovered G36 from history, read both
  commits, drove every grep and count above, and ran the test. **RELAYED** for
  the whole-branch review's classification of the 25 deletions, which was not
  re-derived here.
- **Why it is open** **it is the owner's and he has not been asked again** -
  `CLAUDE.md`: *"a question he declined is not a closed question, but nobody
  asks him again unprompted"*, and this one was never even declined. The
  producing agent may not author it, the agent that answered it may not confirm
  its own answer, and the whole-branch fix round that wrote this entry was
  instructed not to ask him. **It is recorded, not raised.**
- **What would settle it** **an owner decision, and it now has two halves
  because of the conflict above.** (1) **CRITERION: he reads a Cuts table and
  says which of the three the column should be** - name the nets, name the
  parts, or drop it - which is G36's criterion unchanged. (2) **CRITERION: he
  says whether the cuts table's column was among the four recommendations he
  accepted on 2026-10-18**, which decides whether option 2 has ever had his
  licence. **Half (2) is the cheaper one and answers half (1) if the answer is
  yes.** **MECHANISM, and it is only bookkeeping**: if he confirms option 2,
  this entry is deleted and the test's header sentence becomes true with a
  citation; if he does not, the column changes and `G54`'s width defect may go
  with it. **No agent picks between the three.**

**ASKED AND DECLINED, 2026-10-21. BOTH HALVES, IN ONE UTTERANCE, VERBATIM:**

> *"I don't recall. I don't care"*

**What each half means, kept apart because they are different facts.**

**Half (2) is answered and the answer is NO LICENCE.** He does not recall
recommending it, so `tests/guide/cut-separates.test.ts`'s *"the owner's
recommendation"* is **unsourced and stays unsourced** - not disproven, but with
nothing behind it and the only person who could source it saying he does not
recall. The test's header annotation stands and must not be upgraded to a
citation.

**Half (1) is DECLINED, not answered.** He does not care which of the three the
column is. So the column **stays as net names by default, because he declined -
NOT because an agent chose correctly.** A declination is not a ratification.

**AND THE INVARIANT BREACH IS NOT CURED BY THIS.** The agent authored an
acceptance criterion for the artifact it was producing, and then the record of
the question being open was deleted thirteen seconds later. **That was wrong
when it happened and it stays wrong**; what his declination settles is the
OUTCOME, not the CONDUCT. Anyone reading this later should take the lesson from
the breach and not from the fact that it turned out he did not mind.

**This entry is NOT deleted**, because the mechanism above made deletion
conditional on him confirming option 2 and he has not. It moves to the declined
section's terms: **nobody asks him about the column again unprompted.** `G54`'s
width defect stays open on its own merits and no longer waits on this.

---

Declined: the owner has ruled, and nobody asks again unprompted
---------------------------------------------------------------

### G19 - the printed checklist calls ground `0`, which is the circuit's name and not a builder's

Now that a materialised board carries the circuit's net names, the names reach
a person. On `pultec-low-boost`'s checklist the ground net prints as **`0`**:
the junction row for `junction_grounds` reads *"O1 0, P1 0, Q1 0, R1 0, S1 0"*
and `junction_signals`' last terminal reads *"H1 0"*. `0` is the SPICE
convention for the ground node and it IS the name the circuit's own model
writes, so nothing invented it - but a build sheet that labels five wires `0`
is asking a builder to read a simulator's vocabulary.

`tools/guide/off-board.ts` already states the expectation it does not meet: its
module comment says a connector pin *"carries its net name as the circuit
writes it (`"GND"`, `"VCC"`)"*. On every Pultec section the circuit writes `0`.

- **Found** `2026-10-16-low-boost-to-adoption`, Task 4, reading the first
  checklist that could be built from this pipeline.
- **Evidence** the checklist's own junction rows, printed above; `NODE 13 NAME
  0` in `--dump-board` of the committed `boards/pultec-low-boost/
  pultec-low-boost.perfboard.vrt`; the module comment at
  `tools/guide/off-board.ts:1-19`.
- **Verified** yes - built the checklist and read it.
- **STILL ON THE PAGE (2026-10-17).** Verbatim from the regenerated packets:
  low-boost's junction rows read *"junction_grounds | 5-pin header | O1 0, P1
  0, Q1 0, R1 0, S1 0"* and *"junction_signals | 5-pin header | D1 IN, E1
  HI_BOOST_OUT, F1 LO_BOOST_IN, G1 OUT, H1 0"*, and the layout images print `0`
  beside six of the board's left-hand edge pins. `pultec-low-cut` prints the
  same.
- **Declined** - 2026-10-18. The owner was put four recommendations about the
  printed build guide at once and accepted all four without commenting on
  ground specifically, replying verbatim: *"your recommendations. I don’t care
  about the sparse pdfs. leave that alone"*. The recommendation he was
  accepting, verbatim: *"**2. The junction row prints ground as `0`.** It reads
  `junction_grounds | 5-pin header | O1 0, P1 0, Q1 0, R1 0, S1 0`. `0` is the
  SPICE convention and genuinely what the circuit model calls it; your hand
  layout prints the same. If you don't care: I'd leave it. It's correct, it's
  consistent with everything else, and "GND" would be the guide inventing a
  vocabulary the model doesn't use."* The decision is by acceptance of that
  recommendation, not by any sentence of his naming ground.

### G48 - two of the printed guide's seven pages are nearly empty, because every image takes a page whether or not it fills one

`boards/pultec-low-boost/guide/guide.pdf` is seven US Letter pages. Page 1
carries the header and the no-schematic notice and is then blank for roughly
its lower half. Page 7 carries one checklist row (`Cut 4`) and the one-line
"this board declares no power-up checks" statement, and is otherwise blank.
`pultec-low-cut` prints the same seven-page shape. So an operator prints seven
sheets to get about five sheets of content.

The cause is in `tools/guide/guide.ts`'s print CSS, not in the conversion: each
layout figure is `page-break-inside: avoid` inside a `.page` that is
`page-break-before: always`, and the checklist simply flows. That is a
deliberate rule - an image split across a fold is unusable on a bench - and the
blank space is its cost, not a bug in it.

- **Found** the change that made `guide.pdf` part of the build system
  (2026-10-17).
- **Evidence** both PDFs generated by `make -C boards/<board> guide` and read
  page by page; seven `/Type /Page` objects each, all `MediaBox [0 0 612 792]`.
- **Verified** yes - read directly from the generated PDFs, not from the HTML.
- **Declined** - 2026-10-18, in his own words - a direct instruction about this
  item, verbatim: *"I don’t care about the sparse pdfs. leave that alone"*.
  The recommendation he was accepting, verbatim: *"**4. Two of seven pages are
  nearly empty**, because every layout figure takes a full page so no image is
  ever split across a break. If you don't care: I'd leave it. Paper is cheap
  and an image split across a page break at the bench is genuinely annoying."*

### G47 - removing the junction ground row OPENS GROUND on every adopted board, and the owner's instruction invites someone to remove it

The owner, 2026-10-17, on the junction's ground row - five pins all on net `0`,
interleaved beside the signal row so a ribbon cable's return path is guided:

> *"on the perfboard, we aren't using ribbon cables, so we don't need to place
> that row of ground conductors"*

**That is right about the ribbon and it must not be acted on as a layout edit,
because the committed boards depend on those pins for continuity.** Measured by
removing the row and re-checking: `--check <committed vrt> --netlist <no-ground-
row netlist>` **exits 1 on every adopted board and reports `0 incomplete`** -
net `0`, ground, goes OPEN on each. The committed layouts make ground whole
THROUGH those five pins and the bridges tying them together; the signal row's
own `0` pin is not the path that carries it.

So the row is redundant on the SCHEMATIC and load-bearing in the LAYOUT. An
agent reading his instruction and deleting the component would break five
committed, owner-approved boards electrically, and `make check` on each would
not be what catches it first.

**Two further measurements from the same probe, recorded because they are the
evidence any future decision rests on:**

- **It does not fix the sections that could not be built.** `low-cut` still
  refuses `stripboard-seed-no-column-to-join` on net `0`, across strips 5 and 16
  rather than 5 and 6 - a WIDER span - and `hi-cut`'s refusal names a selector
  net and is unchanged. The row was never what blocked them. (Both were later
  built by other orderings; see G33's settlement.)
- **It would make two boards strictly cheaper.** Without the row, `hi-boost`
  comes out at **0 cuts / 0 wires / 0 bridges**, kappa 0, extent 340 against
  425; `mid` at 1 cut / 1 wire / 0 bridges against 1/2/4. That is a real gain
  and a real reason someone will want to do this.
- **And one unexplained refusal.** Under the no-ground arm, `low-boost`'s seed 3
  refused inside `--materialize` where it passes today, with a fork
  copper-conflict refusal. Not diagnosed; recorded so a future attempt is not
  surprised by it.

- **Found** `2026-10-17`, by a probe the controller ran specifically to test the
  owner's instruction before acting on it.
- **Evidence** the probe's own arms, run against all five sections, with the
  working tree verified clean afterwards.
- **Verified** yes - run, not relayed. **The controller then failed to record
  any of it**, reporting the results in conversation only, until asked directly
  whether the findings were in this file. That is the failure this file exists
  to prevent, committed by the file's own author.
- **DECLINED 2026-10-18, and only one half of this entry is declined.** The
  owner was asked the narrow question this entry was holding open - whether a
  zero-cut `hi-boost` is worth re-approving two boards he has already signed
  off - and ruled, verbatim: *"Leave the approved boards alone for bow"*
  (*"bow"* is evidently *"now"*; the word is quoted as typed because this
  file's standard is his words and not a tidied reading of them). So the
  re-derivation is not to be attempted, and **nobody raises it with him again
  unprompted.**
- **WHAT IS DECLINED IS THE RE-DERIVATION. THE MEASUREMENT IS NOT A PREFERENCE
  AND DOES NOT EXPIRE WITH IT.** Removing the ground row opens net `0` on every
  adopted board; that is an electrical fact about those layouts, it was
  established by running `--check`, and it binds whoever revisits this whether
  or not the owner's ruling is still current. An agent that reads the
  declination as "this entry is settled, the row is optional" has inverted it.
  **The row stays on all five boards, and the reason it stays is continuity,
  not his instruction.**
- **Why this entry is kept rather than deleted** what it records is still true
  of the boards, and the register's own rule is that a declination moves here
  with his words rather than leaving - *"a question he declined is not a closed
  question, but nobody asks him again unprompted"* (`CLAUDE.md`). The two
  further measurements above - that the row never blocked the two hard
  sections, and the undiagnosed `low-boost` seed-3 refusal under the no-ground
  arm - are the evidence any future attempt starts from, and they would have
  gone with a deletion.
- **What remains open elsewhere, and it is not this** the ground row's
  appearance on a BENCH SHEET is G44's: the sheet should not explain a ribbon
  cable's return path to somebody soldering wires. **That is a wording and
  vocabulary question, now fully separated from the layout question this entry
  closes** - the row's presence is settled, what a sheet says about it is not.

### G59 - the stand-in-groups image's four hatch fills are RATIFIED, and the two diagonals were measured as separating on a deliberate look rather than at a glance

**RULED 2026-10-18.** He read page 5 of
`boards/pultec-low-boost/guide/guide.pdf` and said, verbatim:

> *"the hatching looks good."*

**He was told the weakness before he ruled, and that disclosure is why this
entry stays rather than being deleted.** What was put to him: that the two
diagonals **do not separate at a glance at printed size** - `/` is the first
group's fill and `\` the second's, hi-boost and hi-cut on both low boards, and
both read as striped grey from arm's length, so which way the lines lean is
legible on a deliberate look and not before; that **the worst case is a part
standing on end**, whose white body covers the middle of its patch and leaves
only a margin of hatch carrying two or three lines; and that the lattice and
the stipple had to be coarsened to their present spacings after a first attempt
at which both merged. **He accepted the fills with all of that known.** So the
four geometries are settled, nobody asks him again unprompted, and the
measurement below is still true of the artifact he approved.

**What is hatched, which was never the open half.** A group's members come from
the board's own `ScaffoldDoc`; the mark is per part, never a region drawn around
a cluster, because a group's parts are not guaranteed contiguous and an
own-circuit part can sit between two of them. The legend names each group and
states what an UNHATCHED part is. None of that depends on the fills.

**MEASURED AT PRINTED SCALE, 2026-10-18**, by rendering
`boards/pultec-low-boost/guide/guide.pdf` and `boards/pultec-low-cut/guide/guide.pdf`
page 5 at 150 dpi and reading the page at 1:1, plus a photocopy simulation
(greyscale, thresholded to bilevel, resampled to ~100 dpi). **This is what he
ruled on:**

- **The lattice and the stipple were the hard pair, not the two diagonals.** At
  the first spacings tried (crosshatch at 7 units, stipple at 6) both read as
  one uniform fine grey at print size, and on BOTH low boards those two groups
  sit adjacent - `low-cut` beside `mid` on low-boost, `low-boost` beside `mid`
  on low-cut - so the two clusters merged into a single textured area. They
  were coarsened (crosshatch 9 units / 1.2 wide, stipple 8 units / 1.8 radius)
  and separate clearly at 1:1 after that.
- **The two diagonals separate on a deliberate look, not at a glance.** `/` and
  `\` both read as "striped" from arm's length; which way they lean is legible
  when looked at, and more legible after the lines were coarsened to 6 units at
  1.3 wide. **The thin case is the worst case**: a standing resistor's body
  covers the middle of its patch, so only a margin of hatch shows, and that
  margin carries two or three lines.
- **All four survive the photocopy simulation** as geometry - diagonals as
  diagonals, lattice as a lattice, dots as dots - which is the constraint that
  ruled out four grey tints in the first place.
- **The legend's swatches are distinguishable from each other** at print size,
  including the empty one.
- **A hatch patch reads as a mid-grey area, and the layout already uses grey**
  for every fourth strip. On a dense board the two greys compete; nothing was
  changed for it.
- **No patch reached over a part it does not belong to, on any of the five
  Pultec boards**, at the patch size shipped (`HATCH_PAD`, half a hole pitch
  plus a twentieth). That is enforced rather than observed: `drawClusters`
  refuses a patch overlapping another part's body or a landing pad's ring, so
  all five `make guide` runs passing is the measurement.
- **TWO PATCHES OF DIFFERENT GROUPS MAY STILL OVERLAP EACH OTHER - NOTHING
  GUARDS THAT**, and on both low boards the lattice and stipple groups' patches
  abut. The guard above does not cover it because an overlap of two hatches
  misidentifies no part, which is what the guard exists for. **Nobody has ruled
  on whether two abutting group patches are acceptable on the page**; he was
  shown the page that contains them and ruled the hatching good, which is the
  nearest thing to an answer and is not the question.

- **Found** 2026-10-18, implementing Task 6 of
  `docs/superpowers/plans/2026-10-18-the-packet-shows-the-clusters.md`, by
  reading the printed PDF page rather than the SVG.
- **Evidence** the regenerated pages above, read at 1:1 and in the bilevel
  simulation by the agent that made the change; and, for the mapping the fills
  carry, `tests/guide/clusters-view.test.ts`, which is a check that could fail -
  it matches every patch against the board's `ScaffoldDoc` and against the
  checklist's `Fit` column in both directions on two real boards.
- **Verified** the measurements, yes, by the agent that made the change, read
  directly and not relayed. **The ruling** was relayed to the writer of this
  revision by the controller, in the words quoted above.
- **DECLINED - OR RATHER RATIFIED - 2026-10-18, and only one half of this entry
  is settled by it.** The CHOICE of fills is his and is now made.
  **The measurement is not a preference and does not expire with it.** The two
  diagonals still separate only on a deliberate look, and a later reader who
  notices that, assumes nobody checked at printed size, and either re-opens the
  question with him or quietly "fixes" it has overturned a decision made with
  the evidence in hand. `tools/guide/hatch.ts` carries the same disclosure in
  its module comment, which is where somebody would be standing when they
  reached for the change.
- **Why this entry is kept rather than deleted** the register's own rule is that
  a settled question leaves and a ruling whose subject is still true of the
  artifact stays here with his words (G47 is the worked example). What is still
  true of the artifact is the weak diagonal pair, the two greys competing, and
  the unguarded cross-group overlap - none of which a deletion would have taken
  anywhere, since nothing else in a committed file records the photocopy result
  or the grey competition.
- **What would re-open it** only him. A change to `HATCH_STYLES` - its entries,
  their order, or their spacings and widths - is a change to the artifact he
  approved and needs a fresh ruling, not an agent's judgement. Everything else
  about the image is independent of what an entry draws, which is what makes
  that a one-file change if he ever asks for one.

### G62 - the packet grew from seven printed pages to eleven, and the controller costed only one of the four when it asked him

**MEASURED 2026-10-18, by counting the pages of the regenerated PDFs**:
`pultec-low-boost`, `pultec-low-cut`, `pultec-hi-boost` and `pultec-hi-cut`
print **11 pages** each and `pultec-mid` prints **12**, against the **seven**
G48 above measures for the two low boards before this plan.

**Where the four pages went, read page by page off
`boards/pultec-low-boost/guide/guide.pdf`:**

| page | what is on it |
| --- | --- |
| 1 | title, provenance, the no-schematic notice |
| 2-5 | the four layout images - designators, values, copper side, **stand-in groups (new)** |
| 6-8 | the **Stand-in groups** section (new): its prose and group blocks on 6-7, the 16-row *What to populate, by build* table on 8 |
| 9-11 | the build checklist and the power-up-checks notice |

So **one page is the fourth image and three are the stand-in groups section**,
and the checklist still occupies three pages - the `Fit` column widened its
tables without costing a page. `pultec-mid`'s twelfth page is its own and is
not this change: its checklist runs to four pages because the board has 72
table rows against low-boost's 46.

**CORRECTED 2026-10-19: THE MEASUREMENT ABOVE COVERS FIVE OF THE ELEVEN
BOARDS, AND THE OTHER SIX ALSO PAID.** The six boards that declare no
`SCAFFOLD` - `pt2399-core` and the five transistor-preamp boards - each gained
the **Stand-in groups** heading and its one sentence (*"This board holds no
stand-in groups: ... Fit everything the checklist lists."*), and
`tools/guide/guide.ts` wrapped that sentence in the same `class="page"` the
groups arm uses, so it opened a sheet of its own. This entry said nothing about
those boards, so the register understated the change's paper cost by up to six
pages while reading as the whole measurement.

**THE WRAPPER IS NOW CONDITIONAL AND THE SENTENCE IS INLINE** - the spec asked
for one sentence on the `NO_FOOTPRINT` precedent, which is a line rather than a
sheet, and a sheet is a decision about the artifact that no rule file, spec or
reviewer took. **Nor has anyone ruled on the inline rendering**, which is the
spec's own shape rather than an owner decision - the same unratified standing as
G58's mark shape, G60's wire-links placement and G61's `Fit` column, and
recorded here for the same reason. Measured by regenerating the packets with
`make guide` and counting `pdfinfo` pages, before and after that one change:

| board | with the wrapper | inline (now) |
| --- | --- | --- |
| `transistor-preamp-buffered` | 6 | **5** |
| `transistor-preamp-feedback` | 7 | **6** |
| `transistor-preamp-loop` | 8 | **8** |
| `transistor-preamp-staged` | 7 | **6** |
| `pt2399-core` | no packet (G49) | no packet (G49) |
| `transistor-preamp-lab` | no packet | no packet |

**Three of the four got the sheet back; `transistor-preamp-loop` did not, and
the reason is worth having.** On that board the sentence does not fit under the
copper-side image, so its last word - *"lists."* - spills onto a page of its
own, and page 4 of its packet now carries that word and nothing else. The
sentence is inline in the markup and still costs a sheet there, so for loop
this change is page-neutral rather than a saving. That is G48's shape (*"every
image takes a page whether or not it fills one"*), not a new cause.

**WHAT THESE FOUR PRINTED BEFORE THIS BRANCH IS NOT MEASURED HERE.** The
`Fit` column also widened their checklist tables, so the pre-branch figure is
not recoverable by reasoning from the two columns above, and nobody regenerated
a pre-branch tree. The numbers above are this branch with and without the one
wrapper.

**WHY TWO BOARDS HAVE NO FIGURE.** `pt2399-core` cannot be rendered at all -
`no drawing for VeroRoute part type "DIP16"`, which is G49 and predates this
plan. `boards/transistor-preamp-lab` refuses earlier still: its committed
layout has 19 strips joining two different nets across unpainted holes, so
`make guide` stops at the buildability check rather than printing. Both are
pre-existing and neither is this change; they are named so a later reader
counting pages across the repository does not read two missing rows as an
omission in this measurement.

**WHAT HE WAS ASKED, AND IT UNDERSTATED THE CHANGE BY THREE PAGES.** He was
asked about the image's page only, and answered *"eighth page is fine"* - asked
explicitly because his G48 declination was about page COUNT rather than a
blanket yes to more pages. The spec names the image's page as the cost
(*"the packet goes from seven pages to eight"*) and says nothing about the cost
of the **Stand-in groups** section, **although the same spec specifies that
section, its group blocks and its 16 build rows.** **That is a controller
error, not a surprise in the implementation**: the pages were specified and not
costed, and he answered the question he was put rather than the one the change
raised.

- **Found** 2026-10-18, Task 7 of
  `docs/superpowers/plans/2026-10-18-the-packet-shows-the-clusters.md`, by
  counting the pages rather than taking the number from a report.
- **Evidence** `/Type /Page` objects and `MediaBox` entries in each regenerated
  `guide.pdf` - 11, 11, 11, 11, 12 - agreeing with each page tree's own
  `/Count`; the per-page `pdftotext` extraction the table above is read from;
  G48 for the seven-page measurement that precedes this plan; the spec's
  "Cost, stated because it interacts with a ruling he has already made"
  paragraph for what was asked.
- **Verified** yes - counted and extracted by the writer, in a clean tree, on
  regenerated artifacts. The seven-page figure is G48's measurement rather than
  this writer's.
- **The 2026-10-19 correction** found by the final whole-branch review, which
  read the shared `class="page"` wrapper in `tools/guide/guide.ts` and said
  plainly that the page consequence was an inference from that CSS and not a
  measurement. **The figures in the table above are the measurement that was
  missing**, run by the writer of the correction: `make guide` in each of the
  six boards' directories, `pdfinfo` for the page count and per-page
  `pdftotext` for where the sentence lands, with the wrapper and without it.
  Two of the six refuse to print and are recorded as such rather than left
  blank.
- **DECLINED - 2026-10-18, in his own words.** Told that the packet is eleven
  pages rather than the eight he approved, and that the controller had failed to
  cost the extra pages when asking him, he replied verbatim: *"I dont care about
  the number of pages in the pdf right now"* - quoted as typed: *"dont"* is his,
  and he typed no full stop. **Nobody raises the page count with him again
  unprompted.**
- **THE QUALIFIER *"right now"* IS LOAD-BEARING.** This is a provisional setting
  aside, the same shape as *"Leave the approved boards alone for bow"* on G47 -
  he has put the question down, not answered it. An agent that reads this as
  "page count is settled, the packet may grow freely" has inverted it: what he
  declined to care about is **eleven pages today**, and a packet that grows
  again is a new fact rather than this one.
- **The measurement does not expire with the declination** (this section's
  preamble). The packet is eleven pages, four more than before this plan, three
  of them never put to him - and, per the 2026-10-19 correction above, the six
  boards that are not Pultec sections were never costed to him at all. **He is
  not asked again**: the correction is to this entry's measurement, not a reason
  to re-open a question he has put down.
- **What would settle it, if he returns to it** nothing is required of anyone
  now. The trimmable page is the 16-row *What to populate, by build* table on
  page 8, which the spec argues for carrying whole - *"He may change what is on
  the bench while building, and a packet carrying one build's row would be wrong
  rather than incomplete the moment he does"* - so trimming it is a decision
  with a reason already standing against it. Moving the whole **Stand-in groups** section back
  to the board's `wiring.md`, which already carries the same table, is the other
  option and **would re-create G45** - which is why it is named here as an
  option rather than offered as a remedy.

---

Open: a fix would settle these
------------------------------

### G260 - MEASURED: fifteen field pairs are now DRAWN OVER something, no check refuses a sheet for it by design, and the only artifact that says so is a report nothing reads automatically

> **AMENDED 2026-10-26 (G296): the drawn-over population is 20 field pairs across the parity corpus
> and 31 across the boards**, superseding fifteen. `pt-core` alone carries 15, all over a wire and
> five over the same wire. **Nothing refuses a sheet for it, which is this entry's whole subject**,
> and this is the largest bill that trade has presented.

> **AMENDED 2026-10-22 BY TASK 1 OF THE TEXT-HANDLING RESEARCH PLAN: THE FIFTEEN ARE REPRODUCED BY
> A SECOND CODE PATH, AND ALL OF THEM REST ON A RULER THAT IS WRONG BY UP TO 4.2 GRID STEPS PER
> STRING. THE FIGURE BELOW IS LEFT AS WRITTEN.**
>
> **THIS ENTRY'S ARITHMETIC IS DOWNSTREAM OF `lib/schgen/render/text-boxes.ts`'s
> `textWidth(text) = text.length * GRID`**, which gives every character the same width and a line
> the same height as a character. `docs/schematic/text-handling-research.md` §1 measures the error
> in that against KiCad's real geometry, by three routes that agree to 0.0 um, 0.3 um and 0.8 um.
> Over the 264 distinct strings the eleven boards emit:
>
> | | vs the glyph advance | vs the rendered ink | vs `EDA_TEXT::GetTextBox` |
> | --- | --- | --- | --- |
> | median estimate / measured | 1.091 | 1.182 | 1.051 |
> | widest OVER-estimate | 5019.5 um (3.95 grid steps) | 5350.9 um (4.21) | 4797.3 um (3.78) |
> | strings where the estimate is TOO SMALL | 11 of 264 | 0 of 264 | **70 of 264** |
> | line HEIGHT, against the model's 1270.0 um | not a height quantity | **1422.4 um** | **2043.1 um** |
>
> **WHAT THAT DOES TO THE FIFTEEN** `[RAN]`, the same search with the text boxes swapped and
> everything else - the obstacle set, the clear/covered predicate, the weighted area, the candidate
> list, the least-covered choice - imported from the production module:
>
> | | current model | advance | ink | `GetTextBox` |
> | --- | --- | --- | --- | --- |
> | `ob-buffer` | 2 | 2 | 2 | 3 |
> | `oc-power` | 1 | 1 | 1 | 2 |
> | `pt-core` | 8 | 6 | 11 | 13 |
> | `tp-stage` | 4 | 4 | 6 | 6 |
> | **total** | **15** | **13** | **20** | **24** |
> | of the fifteen, still a fallback | - | 13 | 14 | **15** |
> | new under this quantity | - | 0 | 6 | 9 |
>
> **SO THIS ENTRY'S POPULATION IS NOT AN ARTEFACT OF THE RULER.** Thirteen of the fifteen are
> fallbacks under every quantity measured, and under KiCad's own box every one of them is and nine
> more appear. **The direction is the opposite of what "conservative" predicts**: the quantity that
> shrinks the count is the one that changes WIDTH only, and both quantities that also change HEIGHT
> grow it, because `textBox` gives a line 1270 um where the ink is 1422.4 and KiCad's own box is
> 2043.1.
>
> **THE CONTROL, which could have failed and is the reason the rest is reported at all.** The
> re-run uses a parallel copy of `placeFields`, and under the CURRENT ruler it must reproduce
> `lib/schgen/render/field-placement.ts` exactly - block, unit, lib id, the rounded weighted cost
> and every `covers` string - over ten laid-out blocks. It does. It also reproduces this entry's
> own per-block distribution, `ob-buffer` 2 / `oc-power` 1 / `pt-core` 8 / `tp-stage` 4, from a
> second code path.
>
> **WHAT THIS AMENDMENT DOES NOT DO.** It does not elect a quantity - that is the owner's
> (**G265** clause 4) - and **it changes no code**: `textWidth` is untouched, by the research
> plan's own constraint. It also does not re-take this entry's other subject, which is that nothing
> automated reads the fallback report; that is unchanged and still open below.

> **AMENDED 2026-10-22 BY TASK 4 OF THE TEXT-HANDLING RESEARCH PLAN: WHAT OTHER TOOLS DO ON
> FAILURE - THE HALF OF THIS ENTRY'S QUESTION NOBODY HAD FILLED. IT DOES NOT TOUCH THE OWNER'S
> HALF.**
>
> This entry asks two things and only one of them is his. **His is how much overlap is acceptable,
> and nothing here answers it, bears on it, or may be read as implying it.** The other half is
> factual - what tools in this class do when a label has nowhere clear to go - and it was answered
> by `docs/schematic/text-handling-research.md` **§4**.
>
> **OF THE SIX TOOLS EXAMINED, ZERO REFUSE TO PRODUCE THE DRAWING BECAUSE TEXT WOULD NOT FIT.**
> Four open-source tools read at a pinned commit, two of those also run; two commercial tools as
> vendor documentation only. Adding §3's KiCad - the program `make check` invokes on this
> repository's output on every run - makes it **zero of seven**.
>
> | tool | on failure | how it was established |
> | --- | --- | --- |
> | lepton-eda `fd160f0` | draws it overlapping after one unverified translate | `[READ]`; its placement function's only exit returns a position and all nine `error` calls in the file are malformed-input refusals |
> | xschem `36e0eab` | draws it overlapping; nothing is tested | `[READ]`; no text-collision test exists, and the two early returns in `draw_string` are a zoom threshold and a viewport cull |
> | netlistsvg `d3518f1` | draws it overlapping, and the layout engine widens node spacing **across layout columns only** | `[RAN]` four arms, every one exit 0 with the SVG written |
> | schemdraw `0.23` | draws it overlapping and grows the figure's bounding box around it | `[RAN]` a colliding arm that raises nothing and emits both labels whole |
> | Altium Designer | documents overlap as a NORMAL STATE with z-order commands to manage it | `[DOCS]` 2026-10-22, quoted from the page's bytes; failure semantics are not specified at all |
> | OrCAD Capture 16.6 | nothing documented | `[DOCS]` 2026-10-22; `auto.?position` and `designator.*position` return 0 hits in 31,433 lines of the manual |
>
> **SO THIS REPOSITORY'S PRE-TASK-24 BEHAVIOUR - REFUSE THE DRAWING - IS UNUSUAL AMONG ITS CLOSEST
> NEIGHBOURS, AND THE TRADE TASK 24 MADE IS THE ONE ALL SIX OF THEM MAKE.** That is a fact about
> what is conventional and **not an argument that the trade is right here**; §4 explicitly declines
> to make that argument because it turns on what an acceptable sheet is, which is the question
> below.
>
> **ONE ROW OF THE COMPARISON IS EMPTY FOR THIS REPOSITORY AND IS NOT EMPTY FOR TWO OTHERS.**
> §4.8's *adjust the surrounding geometry* row: netlistsvg's layout engine moved one node 96 units
> when its label grew, with five others unmoved, and KiCad has one local repair
> (`fitFieldsBetweenWires`, §3.5). **This repository has no perturbation of any kind** - the placer
> chooses among fixed slots and the geometry around them never moves. **That is an observation, not
> a proposal**; whether it would reduce the fifteen is untried and unmeasured.
>
> **AND THE CLOSEST THING TO A SIXTH SHAPE COULD NOT BE RETRIEVED.** OrCAD's and Allegro's PCB
> silkscreen auto-placer is reported to place what it can and log the designators it could not
> place legally - *place and report*, which is a different trade from any of the six and the
> closest published thing to what this entry's residual asks for. **No quotable source was
> obtained**: `community.cadence.com` returns HTTP 403 to a plain fetch, `support.cadence.com`
> needs a login, and the training page search pointed at does not resolve. **A search-engine
> summary is not a page anyone opened, so this is an unverified lead and is NOT evidence.** What
> would settle it is the Allegro/OrCAD PCB Editor manual, which was not obtained.
>
> **THAT LEAD NOW HAS ITS OWN HEADING, G268** - with the three doors, the specific failure for
> each, and its criterion. This clause is a cross-reference and G268 is where a later agent should
> look, because **a lead that lives only inside another entry's amendment is invisible to anyone
> scanning register headings**, which is the failure a reviewer named: the next agent to want it
> finds nothing and re-hits the same 403, login wall and dead DNS.
>
> - **Verified** CONFIRMED by the writer of §4 for the four open-source tools and the two
>   documentation sets - the commits were cloned and hashed, the two runs were driven here, and
>   every vendor quotation was taken from the saved bytes of the page rather than from a search
>   extract. **RELAYED** for §3's KiCad figure and for §4's reuse of this entry's own fifteen.
> - **Evidence** §4.0's commit and SHA-256 table; §4.4 and §4.5's pasted run logs, each with a
>   control arm that answers differently from its treatment; §4.6 and §4.7's greps over the
>   retrieved pages and manual, every one of which could have matched and is reported with its hit
>   count.
> - **WHAT THIS AMENDMENT DOES NOT DO.** It does not answer how much overlap is acceptable, propose
>   a threshold, or rank the six behaviours. It changes no code. **It does not close this entry**:
>   the residual below - that nothing automated reads the fallback report - is untouched, and so is
>   the owner's question.

> **AMENDED 2026-10-23 BY TASK 6 OF THE SAME PLAN: TeX IS THE EIGHTH TOOL AND IT DOES NOT REFUSE
> EITHER - AND THE DIFFERENCE FROM THIS REPOSITORY IS NOT THE PLACEMENT, IT IS THE LOUDNESS, WHICH
> IS THIS ENTRY'S OWN RESIDUAL. It does not touch the owner's half.**
>
> Task 4's amendment above makes it zero of seven. Knuth and Plass 1981, read in full by Task 6
> (`docs/schematic/text-handling-research.md` §6.1, SHA-256 pinned, quotations verified against the
> rendered page images rather than the scan's OCR layer), describe what TeX does when **no feasible
> sequence of line breaks exists**: the active list is *"forcibly prevented from becoming empty by
> simply declaring a breakpoint to be feasible if it would otherwise leave the active list empty.
> This results in an overset line and an error message that encourages the user to take corrective
> action"* (`[READ]` **p.1150**), and at the level of the implementation *"[t]he net result is to
> produce an 'overfull box' that sticks out into the right margin... some kind of error indication
> is necessary"* (`[READ]` **p.1162**). **Zero of eight.** *(Round 1 correction: the first of those
> two quotations was cited to p.1162 when this amendment was first written. It is on p.1150, where
> the behaviour is introduced; the words were verbatim and the page was wrong, and in a claim whose
> evidence is its quotations a page that does not resolve is worth fixing loudly.)*
>
> **The shape is this entry's own, independently reached**: place it anyway, and make the
> degradation visible. `field-placement.ts` takes the least-covered candidate and returns a
> `FieldFallback`; `report.ts` prints them under *"Field placements the placer could not keep
> clear"*.
>
> **THE DIFFERENCE IS EXACTLY THE RESIDUAL BELOW, and that is why this is worth an amendment rather
> than a footnote.** TeX's overfull box is an error on the user's terminal **on the run that
> produced it**. This repository's fallback is a table in a generated report **that nothing
> automated reads**. The tool whose behaviour this most resembles pairs the placement with a
> diagnostic the user cannot miss, and that half was not carried across.
>
> **AND THE PLACER'S WALK ORDER MOVES SOME OF THEM**, including `tp-stage`'s `TP1#1` - the one
> fallback of **this entry's fifteen** that covers TEXT rather than a wire or a pin. **G272** is
> that measurement and the four reasons it is not yet an invitation to act.
>
> **THIS ENTRY'S FIGURES ARE ABOUT ITS OWN TWELVE DECLARED BLOCKS AND STAY THAT WAY; G272 NOW
> MEASURES THE SAME QUESTIONS OVER ALL 48.** The two populations must not be mixed, and one reading
> changes materially between them: *"exactly one covers another piece of text"* is true of the
> twelve and **false of the repository** - over the 48 declared ELK blocks with a grid-legal layout
> there are 53 fallbacks and **four** cover text, three of them on boards this entry's population
> does not contain. Nothing above is revised; the scope is stated so nobody reads a twelve-block
> figure as a repository-wide one.
>
> - **Verified** CONFIRMED by the writer of §6 for the TeX quotation, which was read on the page
>   image, and for the loudness comparison, which is a reading of this repository's own
>   `report.ts`. **The TeX claim is about the 1981 paper's description of TeX**, not about
>   `tex.web`, which was not retrieved (§6.10).
> - **WHAT THIS AMENDMENT DOES NOT DO.** It does not say how loud a fallback should be, propose a
>   gate, or answer how much overlap is acceptable. **It does not close this entry**: the residual
>   is untouched and so is the owner's question.

Task 24 replaced a refusal with a placement: `lib/schgen/render/field-placement.ts` takes the
least-covered candidate slot when none is clear. **That converts a loud failure into a quiet
degradation unless something counts it**, which is this entry's subject and was the whole risk of
the change.

**WHAT IS NOT REPORTED, STATED FIRST.** `render/text-scene.ts`'s `textProblems` skips a text
flagged `fallback` as both subject and object, so **no clearance check reports a fallback field's
overlaps**, and `checkLayout` passes blocks whose text is drawn over a wire. That is deliberate:
the placer already decided this text has nowhere clear to go, and re-reporting it would re-refuse
the drawing the fallback exists to produce. The one clause it is NOT exempt from is the frame
border - text leaving its own block can collide with a block the placer never saw - and
`tests/schgen/render/field-fallback.test.ts` drives both arms.

**WHAT IS REPORTED, AND WHERE.** The placer returns one `FieldFallback` per such unit, naming the
block, the unit, its lib id, the weighted overlap area and **every obstacle the placed boxes
cover**. `render/sheets.ts` carries them onto the `SheetDrawing`; `lib/schgen/report.ts` prints
them as a table in every generation's `RENDER-REPORT.md` under *"Field placements the placer could
not keep clear"*, with the sentence *"a sheet with a row here is not a clean sheet"*;
`tools/schgen/board-sheets.ts` prints a per-board count and a `WARNING` line;
`tools/schgen/masked-problems.ts` prints them per unit.

**THE POPULATION TODAY.** `[RAN]` `tools/schgen/masked-problems.ts` over the twelve declared
blocks: **fifteen fallbacks across four blocks** - `ob-buffer` 2, `oc-power` 1, `pt-core` 8,
`tp-stage` 4 - and **nine of the fifteen are on the two blocks that newly draw**. Every one of them
covers at least one wire, pin or label; `pt-core`'s `R3#1` covers three wires.

**WHAT THEY COVER, which is the part the weighting was supposed to decide and which was then
looked at.** **Fourteen of the fifteen cover only wires or a pin end; exactly one covers another
piece of text** - `tp-stage`'s `TP1#1` covers `label EMITTER`. That is the two-tier weighting doing
what its source says it is for: a mark weighs twice a graphic, so the search spends its overlap on
wires before it spends it on text. **AND IT WAS READ OFF A DRAWING, not only off the counts.**
`[RAN]` a scratch probe (NOT committed, NOT a tool) that renders `pt2399-core`'s sheet with gate 1
skipped and exports it to PDF, for the single purpose of looking at what a fallback does: on that
sheet's eight fallbacks every designator and value is still legible, each crossed by one green wire
rather than sitting under another string. **The probe skips a gate, so what it produces is NOT a
generated schematic and is evidence about legibility and nothing else.**

**THE RESIDUAL, AND IT IS THE REASON THIS IS AN ENTRY RATHER THAN A COMMENT: NOTHING AUTOMATED
READS THE REPORT.** `make check` does not look at `RENDER-REPORT.md`'s fallback section, no gate
refuses on a count, and no threshold exists for one. A generation that goes from 0 fallbacks to 50
is green. **The count is visible to a person who opens the file and to nobody else** -
`CLAUDE.md`'s *"a skipped check must never look like a passing one"* is satisfied only in the sense
that nothing claims these sheets are clean.

- **Found** 2026-10-21, Task 24, by the agent that made the change - this is the price of its own
  change, recorded in it.
- **Evidence** `[RAN]` the per-block counts above; `tests/schgen/render/field-fallback.test.ts`
  drives the exemption, the frame-border exception, the least-covered choice and the report
  section, and **all seven of its new assertions were driven RED once against the shipped code**
  (perturbations: refuse again; never record the fallback; take the first blocked candidate;
  report a fallback's overlaps; skip the frame clause for a fallback; `MARK_WEIGHT = 1`; delete the
  report section - 7 of 7 red, files restored and re-hashed).
- **Verified** CONFIRMED - this writer wrote the code, the tests and the perturbations and read
  every output.
- **Why it is open** because *"a sheet with overlapping text is not a clean sheet"* is a sentence
  in a report and not a check, and because **nobody has said how much overlap is acceptable.**
  That is not an agent's call: an agent may not author the acceptance criteria for the artifact it
  produces (**G240**).
- **What would settle it** **CRITERION: the owner looks at a sheet carrying fallback placements and
  says whether it is acceptable, and under what count or what kind of overlap it stops being
  acceptable.** Until then no threshold may be invented. **MECHANISM, UNTRIED and explicitly NOT a
  plan**: the two obvious shapes are a declared per-sheet budget that `generate` refuses above, and
  a committed baseline file compared by content so a regression shows in a diff - the second is the
  shape this repository already uses for readability baselines. **Both need the owner's number
  first.**

> **AMENDED 2026-10-23 BY TASK 7 OF THE TEXT-HANDLING RESEARCH PLAN: THE ARTIFACT THIS ENTRY'S
> CRITERION ASKS HIM TO LOOK AT DOES NOT EXIST, AND NOTHING HAS SAID SO. THE CRITERION IS NOT
> CHANGED.**
>
> The criterion is *"the owner looks at a sheet carrying fallback placements."* **There is no such
> sheet.** `[RAN, CONFIRMED]` `bun tools/schgen/board-sheets.ts` at this commit: **0 of 11 boards
> produce a schematic, 11 refused, 0 undeclared.** `[RELAYED]` the four parity circuits all refuse
> at `validateCircuit` before any block is laid out (**G238**; §1.9's own `SKIPPED` lines record
> `opamp-buffer` at 3 problems, `optical-compressor` at 14, `pt2399-core` at 18, and **G232**'s Task
> 20 amendment records `transistor-preamp` refusing at layout). **The only thing in this repository
> that generates a sheet is the `mini` design FIXTURE, and G259 records it generating with ZERO
> fallback placements** - so even that sheet is not the artifact.
>
> **SO THE 53 FALLBACK PLACEMENTS §6.5 COUNTS ARE COUNTED ON BLOCKS, NOT ON SHEETS**, and this
> entry's own fifteen were counted on blocks too. **A block that lays out is not a drawing anybody
> can look at.** That is not a defect in this entry and it is not an argument for relaxing anything;
> it is the gap between the criterion and its own evidence, stated so that the next agent does not
> report "we asked him and he has not answered" when nobody could have shown him anything.
>
> - **Evidence** `[RAN, CONFIRMED]` the board census, read in full; and
>   `bun tools/schgen/board-sheets.ts --pdf` is recorded in **G259**'s Task 25 amendment as
>   producing **no `.kicad_sch` and no `.pdf`**. `[RELAYED]` the parity circuits' gate-1 refusals and
>   the `mini` fixture's zero fallbacks.
> - **Verified** **CONFIRMED** for the census only; **RELAYED** for everything else above.
> - **Why it is open** unchanged, and now with one reason it could not have closed: **the question
>   is answerable only against an artifact that does not exist yet.**
> - **What would settle it** **UNCHANGED AND NOT WIDENED.** The criterion stands as written. What
>   this amendment adds is a precondition it never stated: **a sheet has to exist first**, which is
>   **G240**'s and **G259**'s criterion and not a new one. **No threshold, no budget and no mechanism
>   is proposed here**, and §7.5 of the research document states the same thing with no
>   recommendation attached.

> **THE OWNER ANSWERED THE OWNER'S HALF, 2026-10-23, AND DECLINED THE FORM THE
> CRITERION ASKED FOR. HIS WORDS, VERBATIM:**
>
> > *"I would rather give guidance to minimize overlap rather than give a hard
> > threshold."*
>
> **WHAT THIS SETTLES.** This entry asked *"how much overlap is acceptable, and
> under what count or what kind of overlap it stops being acceptable"*, and held
> that **until he answered, no threshold may be invented.** He has declined to
> set one — not deferred it, declined the shape of the question — and replaced
> it with a directive: **overlap is a quantity to be driven down, not a gate to
> be passed.** So the prohibition stands permanently rather than provisionally:
> **no agent may invent a threshold, now or later, because there is not going to
> be one.**
>
> **AND IT DISSOLVES THE PRECONDITION THE AMENDMENT ABOVE ADDED.** That clause
> recorded that the criterion was *"answerable only against an artifact that does
> not exist yet"* — a sheet he could look at. **A directive to minimise needs no
> sheet**, so the one blocker this entry had on its own question is gone, and it
> was gone the moment he said so rather than when the first sheet is drawn.
>
> **WHAT IT COSTS, AND THIS IS THE PART A LATER AGENT ACTS ON.** `checkLayout`
> currently **refuses a sheet** when text overlaps. *Minimise* and *refuse* are
> incompatible: **a quantity cannot be driven down inside an artifact the tool
> declines to produce**, and a refusal reports one bit where a cost reports an
> ordering. So his answer makes the refusal wrong, not merely strict. It is also
> the only reading consistent with **§4**'s measurement that **none of seven
> comparable tools refuses because text will not fit**, and with **§6**'s finding
> that what transfers from the typesetting literature is *badness as a continuous
> quantity, a penalty attached to a choice, and non-refusal on failure* — the
> framing he has now chosen, arrived at independently.
>
> **IT ALSO MAKES G71'S PROBLEM MOOT FOR THIS QUANTITY.** **G71** records that no
> published source states an acceptable number of crossings, bends or wire
> length, so a threshold here *"would be this project's invention wearing a
> citation"*. **A minimisation needs no published number.** It needs a measure
> and a direction, and he has given the direction.
>
> **WHAT IT DOES NOT SETTLE, and neither is re-asked here.** **(a)** The
> *measure* — whether overlap is counted as pairs, as area, or as something else
> — is undetermined, and choosing it is a design decision rather than a question
> for him. **(b)** Whether anything remains **hard-illegal** is the third reserved
> decision, §6.3/§6.11's infinite-versus-finite badness split, and his answer
> bears on it without closing it: he has set the *finite* grade's direction and
> said nothing about whether an infinite grade survives. That matters because
> §2 measured a label overlapping a **pin** — a relation that can misrepresent
> connectivity rather than merely look bad — so "minimise everything" and "some
> things are never drawn" are not the same policy. **(c)** **G265** clause 4, the
> text-geometry election, is untouched and still his — though it is **cheaper
> under his answer than under a threshold**, because an ordering between two
> arrangements survives a change of ruler far more often than a verdict against
> a fixed line does.
>
> - **Found** 2026-10-23, from the owner directly, in answer to the research
>   report's §5. Recorded here because `CLAUDE.md` requires an owner decision and
>   an owner declination to be carried **with his words verbatim**.
> - **Evidence** `[OWNER]` his sentence above, quoted in full and not
>   paraphrased. No measurement supports or could support it; it is a directive.
> - **Verified** **CONFIRMED** as his words. The consequences drawn above are
>   this writer's reasoning from them and are marked as such — **the directive is
>   his, the inference that the refusal must go is mine.**
> - **Why it is open** because the owner's half is answered and **this entry's
>   own residual is not**: the fifteen fallback placements are still reported in
>   a document rather than counted by a check, and nothing yet minimises
>   anything.
> - **What would settle it** **CRITERION, REPLACING THE THRESHOLD CLAUSE ABOVE
>   BY HIS INSTRUCTION: overlap is a measured cost that the generator drives
>   down and reports, and no sheet is refused for it.** The threshold criterion
>   is **deleted, not amended** — it asked for something he has declined to give.
>   **MECHANISM: none offered here.** The measure, the search and the reporting
>   are a design exercise he reviews, and this entry is not it.

> **THE MEASURE, DELEGATED AND CHOSEN, 2026-10-23.** Clause (a) above recorded
> the measure as undetermined. The owner delegated it: **"re: the measure—take
> the least dumb choice."** **The channel matters and is recorded for a later
> reviewer: an agent choosing its own measure would be the invariant
> `CLAUDE.md` names, and this one is the owner's to delegate and delegated in
> those words.**
>
> **THE CHOICE: the sum, over every text item, of that item's obscured area
> divided by its own area.** Dimensionless. Zero when nothing overlaps; one
> fully-buried item contributes **1.0**, so the unit is *one text item's worth of
> illegibility*.
>
> **Why, and what each alternative gets wrong.**
> - **Not a count of overlapping pairs: it has no gradient.** A 1 µm² nick and a
>   completely buried label score identically, so a minimiser has nothing to
>   descend and cannot tell *nearly clear* from *hopeless*. It is also close to
>   what the present refusal already does, so it would barely be a change.
> - **Not raw total area: it prefers burying one item to nicking three.**
>   Dividing by each item's own area makes it scale-free, which matches what
>   actually breaks — the same absolute overlap that is harmless on a long net
>   name destroys `C1`.
> - **Area rather than any new currency, because the currency already exists.**
>   `chooseLeastCovered(cands, area)` in `lib/schgen/render/field-placement.ts`
>   already minimises covered **area** locally (§6's measurement of the two
>   paths). A global objective in a different unit would be incommensurable with
>   the local one already shipped.
>
> **WHAT IT DELIBERATELY DOES NOT DO: it invents no weights.** **G71** records
> that no published source supplies them and §6 records Knuth and Plass calling
> **both their own formulae** *"quite arbitrary"*. So **every weight is 1**, and
> the per-obstacle-class breakdown is **reported beside the scalar rather than
> folded into it** — the eleven classes `render/` already distinguishes are
> exactly the data a weighting would need, so keeping the vector means a
> weighting can be chosen later **without re-measuring**. Equally the scalar is
> computed under whichever of §1's three text boxes is elected (**G265** clause
> 4, still his): absolute counts move under a change of ruler, but an **ordering
> between two arrangements** survives it far more often, which is what a
> minimiser consumes.
>
> **NOTHING IS BUILT.** This is a measure, not an implementation, and
> `CLAUDE.md` requires a written design reviewed before implementation. The
> search that drives the number down, where the number is reported, and whether
> an infinite grade survives beside it (§6.3/§6.11, still his) are not settled
> here.

> **THE INFINITE GRADE IS ANSWERED, 2026-10-23, AND IT IS THE THIRD AND LAST
> RESERVED DECISION. His words, verbatim:**
>
> > *"It depends. If it completely halts progress on creating schematics, then we
> > need to come up with a suitable workaround. Complete failure is worse than
> > sub-optimal schematic layout. One option is to add a note to the drawing to
> > explain the collision if there really is no way to solve the problem"*
>
> **THE FORMULATION HE CHOSE WAS NOT ONE OF THE THREE PUT TO HIM, AND IT IS
> SHARPER THAN ALL OF THEM.** He was offered *everything is a cost*, *some
> overlaps are vetoes*, or *show me a sheet and I will say*. His answer is none
> of these: **a veto is permitted only where it does not stop a schematic being
> produced, and where no placement avoids the defect the escape is to DRAW IT AND
> SAY SO ON THE DRAWING.** So the prohibition does not sit on the geometry. **It
> sits on the SILENCE.** Nothing is never-drawn; some things are never drawn
> *undisclosed*.
>
> **THE GOVERNING ORDER, IN HIS WORDS: "Complete failure is worse than
> sub-optimal schematic layout."** That is a general ranking rather than a rule
> about pins, and it settles the class of question this entry has been circling:
> **where legibility and production conflict, production wins and the cost is
> disclosed.**
>
> **AND IT UNBLOCKS THE ONE APPROACH THE SYNTHESIS SAID COULD MOVE THE BOARD
> COUNT.** §7.1's **row 14** - place what you can and report what you could not,
> for labels - was the only row of eighteen that could change how many boards
> draw, and §7.1 recorded its yield as **unmeasured on purpose** because *"its
> precondition is G260, the owner's."* **This is that precondition, met.** Its
> yield is still unmeasured and nothing here guesses at it.
>
> **HE ARRIVED INDEPENDENTLY AT THE BEHAVIOUR THE RESEARCH FOUND, FOR THE THIRD
> TIME.** **G268** records *place what you can and log what you could not* as a
> sixth behaviour shape that **none of the seven surveyed tools exhibits**, found
> only as an unretrievable commercial lead; §6.8 records TeX doing it - *"an
> overset line and an error message that encourages the user to take corrective
> action"*. **His version is stronger than TeX's in one respect worth recording:
> TeX puts the message in a LOG, and he puts the note ON THE DRAWING.** A log is
> separable from the artifact and gets lost; a sheet carries its own disclosure
> wherever it travels.
>
> **WHAT THIS DOES NOT LICENSE, and this is the controller's reading for him to
> correct rather than his words.** He said *"the collision"*, and
> **sub-optimal LAYOUT** is what he ranked above complete failure. **Two of this
> repository's refusal classes are not collisions and not layout quality**, and
> the escape is NOT extended to them here: a board whose **circuit fails
> validation** (six of eleven), and a drawing with **a branch point and no
> junction**, which **G262**'s obligation records as *"a connection KiCad does not
> make"*. The second is the sharp case - **a missing junction makes the drawing
> WRONG about the circuit rather than merely crowded**, and a note saying so
> would be a drawing that documents its own incorrectness. **Annotating a
> legibility defect and annotating a connectivity defect are different acts**, and
> only the first is covered.
>
> - **Found** 2026-10-23, from the owner, answering §6.3/§6.11 as put to him in
>   the research report's §5. Recorded verbatim per `CLAUDE.md`.
> - **Evidence** `[OWNER]` his words above, quoted in full. A directive; no
>   measurement supports or could support it.
> - **Verified** **CONFIRMED** as his words. **The row-14 and G268 consequences
>   are the controller's inference**, as is the scoping paragraph above.
> - **Why it is open** because all three reserved decisions are now answered and
>   **not one line of it is built**: nothing minimises, nothing annotates, and the
>   refusal he has overruled is still in `checkLayout`.
> - **What would settle it** **CRITERION: a sheet is produced for every board the
>   circuit model admits, carrying its own note wherever a collision could not be
>   placed away, and no board produces nothing because of a collision.**
>   **MECHANISM: none offered.** The note's form, its placement, whether the note
>   itself may collide - it is text, so it can - and whether an annotated defect
>   still counts toward the minimisation are a design exercise he reviews.

---

### G265 - MEASURED: KiCad's real text geometry, by three routes that agree exactly - and FOUR things a later measurement needs that are not in any figure, including an SVG export that silently omits a global label's outline

Task 1 of the text-handling research plan measured three text-geometry quantities against
`lib/schgen/render/text-boxes.ts`'s `textWidth(text) = text.length * GRID`. **The figures are in
`docs/schematic/text-handling-research.md` §1 and are NOT repeated here**; the amendments to
**G239** and **G260** carry what those entries' own arithmetic becomes. What is here is the
material a later measurement needs and cannot re-derive from a figure.

**(1) `kicad-cli sch export svg` 10.0.5 DOES NOT DRAW A GLOBAL LABEL'S OUTLINE. `export pdf` of the
same file draws both the outline and the text.** `[RAN]` A label's six-sided body is simply absent
from the SVG: over a whole probe sheet the only paths with five or more points are the sheet's two
border rectangles and its title block. **An SVG export therefore cannot answer "how much room does a global
label take"**, and a measurement that reads one will under-report a label's extent by the whole
outline - 3333.8 um along the label's side and 1270 um either side of it, which is more than two
grid steps in each direction. It was found by a probe refusal rather than by inspection: a row that
should have been 2.7 mm across measured 1.27, which is the text's cap height. **A reader must not
take the SVG's silence for a label that takes no room.**

**(2) KiCad SIZES A TEXT BOX WITH A PEN IT DOES NOT DRAW WITH.** `EDA_TEXT::GetTextBox` takes its
thickness from `GetEffectiveTextPenWidth()` called with **no** render settings, which for non-bold
1.27 mm text is `GetPenSizeForNormal(size) = size/8 = 158.75 um` (`common/gr_text.cpp`). The pen
eeschema actually plots schematic text with is **152.4 um** (6 mil), measured off the SVG export's
own `stroke-width`. The two differ by 6.35 um and both are correct in their own place. **Recorded
so the next person who finds the two numbers does not take one for a transcription error** and does
not "reconcile" them.

**AND IT IS NOT WHY `GetTextBox` IS TALL, which is the reading that would actually mislead.** `[RAN]`
the counterfactual: at the plotted 152.4 um pen the box would be **2020.8 um** instead of 2043.1, so
the pen disagreement is **22.3 um of the 773.1 um** by which the box exceeds this repository's
1270 um line - **2.9%**. The rest is `StringBoundaryLimits`'s `KiROUND(thickness * 1.5)` inflation on
every side (476.3 um, 61.6%) and `GetTextBox`'s own 17% fudge factor (296.9 um, 38.4%). **A reader
electing between the quantities (clause 4) must not discount Q3's height as bookkeeping around the
wrong pen**: at the right pen it is still 59% taller than the model's line.

**(3) THREE SMALL UNEXPLAINED QUANTITIES, UNDIAGNOSED AND NOT SMOOTHED.** The anchor-to-pen-origin offset of a
left-justified symbol field measures **111.1 um** where `common/font/font.cpp`'s
`offset.x += aAttrs.m_StrokeWidth / 1.52` predicts **100.3** at the plotted pen - a 10.8 um gap.
The PDF export's global-label outline is **0.8 um** longer along its side than
`eeschema/sch_label.cpp`'s `CreateGraphicShape` predicts. Both are under 1% of a grid step, neither
changes any conclusion, and **neither was diagnosed**. They are here because the next agent to
derive these constants from source will get the source's numbers and should know that the drawing
does not quite.

The third is larger and matters more: the `textLength` `kicad-cli` declares for a stroked string is
the glyph advance sum **plus a constant 203.2 um**, measured over 23 strings from one character to
seventeen with a worst departure of 0.4 um. That constant is `4/3` of the 152.4 um plotted pen,
which is the same `4/3` the SVG export applies to `font-size`, and **no source was read that says
why**. It does not need explaining for the check that uses it - a check on the advance table only
needs the residual to be constant, and it is - but an agent who reads `textLength` as an advance
will be 203.2 um over on every string.

> **THE ELECTION IS MADE, 2026-10-23. `EDA_TEXT::GetTextBox` GOVERNS. Clause (4)
> below is answered and its wording stands as written.** The owner, verbatim, in
> answer to the three quantities being put to him with their populations:
>
> > *"default to kicad as prior art"*
>
> **His reason is the one that commissioned the whole pass**, and it is recorded
> because it generalises past this clause: prefer the thing that already exists
> and is in use over a quantity this project would have to argue for. KiCad's
> box is also the only one of the three that **agrees with the tool that will
> render and edit the file**, so a person nudging text in eeschema is fighting
> the same rectangle the generator used.
>
> **WHAT IT COSTS, STATED PLAINLY BECAUSE HE CHOSE THE STRICTEST OF THE THREE.**
> The recorded population of fallback field placements goes from **15 to 24** -
> all fifteen survive and **nine more appear** - and the governing box is **2043.1
> µm** tall against the **1270 µm** the current model assumes, so the model
> **under-reserves height for 70 of the 264 strings** the eleven boards emit. In
> WIDTH it goes the other way: the current model **over-reserves** by a median
> 18% and a maximum 87%, so electing this box **narrows** text as well as
> heightening it, and some present collisions may clear while new ones appear.
> **Nothing here re-measures that** - the 24 is §1's figure under this box, not a
> re-grading of the boards under the pair of changes together.
>
> **AND HIS TWO DECISIONS COMPOSE WELL, WHICH IS WORTH SAYING BECAUSE EITHER
> ALONE WOULD HAVE BEEN AWKWARD.** Electing the strictest ruler under a refusal
> regime would have made **more** boards refuse. Under his **G260** directive to
> minimise rather than gate, a stricter ruler simply means the number starts
> higher and has further to fall. **A threshold would have made this election
> painful; a minimisation makes it cheap.**
>
> **TWO TRAPS THIS ELECTION INHERITS, both measured in this entry and now
> load-bearing rather than incidental.** Clause (2) records that `GetTextBox`
> sizes with a **158.75 µm pen it does not plot with**, and that at the plotted
> pen the box would be 2020.8 µm - so **the governing box is 22.3 µm taller than
> the ink it describes, by KiCad's own arithmetic**, and clause (2)'s warning not
> to discount that height as bookkeeping is now the warning about the elected
> quantity. Clause (1) records that `kicad-cli sch export svg` **omits a global
> label's outline**, under-reporting a label by 3333.75 µm. **Any future
> measurement of the elected box taken through SVG is therefore wrong**, and the
> PDF route or the font arithmetic is the one to use.
>
> **WHAT IT DOES NOT SETTLE.** The measure of overlap is **G260**'s, chosen and
> delegated there; this election fixes the rectangle both of its areas are
> computed from, so **G260**'s scalar is now fully specified. **One reserved
> decision remains and no agent may make it:** whether anything is hard-illegal
> rather than merely costly - the infinite-versus-finite badness split, §6.3 and
> §6.11 of the research document. **Nothing is built here**, and a mechanism that
> adopts this box by writing a new `textWidth` is an implementation requiring a
> written design he reviews.

**(4) THE ELECTION IS NOT MADE, AND IT IS CONSEQUENTIAL RATHER THAN ACADEMIC.** The plan's Step 0
forbids the producing agent from choosing which quantity governs a collision, because that is an
acceptance criterion for the artifact this generator produces (**G240**). It is open. **What the
measurement adds is that the choice MATTERS**: the same recorded population of fallback field
placements is 13 under the advance, 15 under the current model, 20 under the rendered ink and 24
under `EDA_TEXT::GetTextBox`. **The three measured quantities are within 0.63 grid steps of each
other in WIDTH and 44% apart in HEIGHT**, and it is the height that moves the counts.

**(5) THREE FILES OUTSIDE THE PROBE CHANGED, AND ALL THREE ARE DECLARATIONS RATHER THAN CODE.** The plan forbids
touching `lib/`, `tools/` or any check. Committing the probe under `tools/schgen/text-metrics/`
nevertheless turned `tests/schgen/port-fidelity.test.ts` red - *"every .ts file under `lib/schgen/`,
`tests/schgen/` and `tools/schgen/` is ported, diverged, or declared hand-written"* - so the probe's
modules, the paste checker and the two tests under `tests/schgen/text-metrics/` are appended to
`tools/schgen/port-manifest.json`'s `handWritten` list. **That is a declaration about provenance and
changes no behaviour**, and it is recorded rather than left for a reader to find in a diff, because
the plan's own constraint says no production file changes. The other two are
`tests/schgen/text-metrics/document-pastes.test.ts` and
`tests/schgen/text-metrics/pen-call-sites.test.ts`, which are research checks under `tests/` and run
on every `bun test`; neither touches `lib/` or any gate.

- **Found** 2026-10-22, Task 1 of `docs/superpowers/plans/2026-10-22-text-handling-research.md`.
- **Evidence** `[RAN]` `tools/schgen/text-metrics/probe.ts` at commit `757c4dd` with a clean tree,
  `kicad-cli` and `pcbnew` 10.0.5, `newstroke_font.cpp` pinned by SHA-256
  `dd686d654166869bad4866b107c81e538736c057721ddbf70036a50d8e844de9` - **the probe refuses any
  other blob**. `[READ]` `common/newstroke_font.cpp`, `common/font/stroke_font.cpp`,
  `common/font/font.cpp`, `common/eda_text.cpp`, `common/gr_text.cpp`, `eeschema/sch_text.cpp`,
  `eeschema/sch_label.cpp` and `eeschema/default_values.h` at tag `10.0.5`.
  **Every claim above has a check that could have failed**: the three routes are compared against
  one another and the probe prints the worst disagreement (font-vs-runtime EXACT on `GetTextBox`'s
  width over all 264 strings and 1.5 nanometres of floating-point residue on the stroked outline,
  0.3 um font-vs-renderer, 0.8 um formula-vs-PDF); **a FOURTH reading, KiCad's own declared
  `textLength`, is the only direct check the glyph advance has and it agrees** - a constant residual
  over 23 strings against which `length * GRID` departs 14819 times as far; clause (1) was produced
  BY a refusal, not by inspection; and the re-run of the field placer is held to
  `lib/schgen/render/field-placement.ts`'s own output - block, unit, lib id, rounded cost and every
  `covers` string - before any measured figure is printed.
  **AND THE DOCUMENT IS HELD TO THE RUN**: `tools/schgen/text-metrics/verify-pastes.ts` requires
  every fenced block of `docs/schematic/text-handling-research.md` tagged ` ```run ` to equal a
  CONTIGUOUS slice of a run's log, in order, and every block tagged otherwise to share no line with
  it. It was written because the first round of that section tidied SEVEN pasted blocks without
  meaning to - a truncated line, a control that lost its parenthetical, two tables re-padded so
  their columns lined up, a rewrapped claim, and one block left stale after the probe grew a column.
  None changed a figure; all were edits to evidence, and reading for them by eye did not find them.
  **THREE VERSIONS OF THAT CHECKER HAVE BEEN DEFEATED, AND THE SEQUENCE IS THE ENTRY** - recorded
  because each failure is a different general shape and a later reader will meet all three.
  **(i) Flat membership with a 50% gate.** A genuine line moved into the wrong block PASSED; and a
  block with fewer than half its lines in the log was SILENTLY EXCLUDED, so fabricating four of six
  lines and leaving two genuine anchors produced a green run. **A block edited enough stopped being
  checked** - this register's own cardinal failure, wearing a remedy's clothes.
  **(ii) Contiguity.** It closed both, and **CONTIGUITY IS VACUOUS AT LENGTH 1**: a one-line block
  collapses *"a contiguous slice of the log"* back to *"this line is in the log somewhere"*, which
  is hole (i). The document's one single-line block was swapped for an unrelated genuine log line
  and the checker exited 0. **A rule strictly stronger for n >= 2 was strictly EQUAL at n = 1.**
  **Generalising a rule does not generalise its boundary, and nobody checks the boundary of a rule
  they have just strengthened** - that is the transferable lesson, not the bug.
  **(iii) The relabel dodge**, which is the attack surface the fix for (i) OPENED rather than
  failed to close, and is a different thing worth a reader's time: once "is this block output?" is
  the whole question, declaring a block as *not* output is the way out. Closed by requiring a
  non-output block to share no line with the log.
  **The version in the tree** requires a `run` block to be a contiguous, UNIQUE slice of a NAMED
  section of the log, with at least two non-blank lines, not overlapping another block. Green on
  the document; RED on eight perturbed copies, the document and the log unchanged by hash.
  **AND THE SEQUENCE SAYS NOTHING ABOUT THE FIGURES, which is worth stating plainly because three
  rounds on one file invite the opposite conclusion.** The measurement has been re-driven at every
  round and is byte-identical every time, the only differing lines being the commit hash and the
  scratch path. **What kept failing is the machinery that proves the EVIDENCE was pasted as it
  came**, not the evidence.
  **IT NOW RUNS WHERE IT CAN FAIL** (controller ruling R12):
  `tests/schgen/text-metrics/document-pastes.test.ts` drives it on every `bun test` against a
  committed run log, and **couples the log to the document** - the document names the commit its
  figures were measured at, the log records the commit it was taken at, and a case requires them to
  agree. **What nothing here establishes is that the log is a CURRENT run**: re-driving the probe
  needs `kicad-cli`, the KiCad Python bindings and a 2.9 MB font blob fetched outside the
  repository, so a reader wanting that re-drives it.
  **CONTIGUITY COST THE DOCUMENT TWO EXCERPTS AND ONE SINGLE-LINE PASTE**, which are facts about
  the document rather than the checker: §1.3 pasted eight of twenty-three declared advances and §1.5
  six of twenty-seven measured rows, and an excerpt cannot be told from a tidy by any rule that does
  not read minds; §1.9 pasted one line, which no anchor can hold. All three now paste in full, which
  is why those sections are longer than a reader needs. **The log must also hold exactly one run**
  and a two-run log is refused by name (ruling R15) - dormant rather than absent, since the section
  rule already refused one, illegibly.
- **Verified** CONFIRMED - this writer wrote the probe, drove it, read KiCad's source and looked at
  the rendered PDF.
- **Why it is open** clauses (1), (2) and (3) are measurements and facts about tools, open because
  nothing acts on them yet. Clause (4) is an owner decision and **no agent may make it**. Clause (5)
  is a disclosure.
- **What would settle it** (1) **CRITERION: a global-label extent measured from an export that
  draws the outline.** The PDF does; **MECHANISM, UNTRIED beyond this probe** - whether upstream
  considers the SVG behaviour a defect was not investigated, and no KiCad issue was searched for.
  (2) and (3) nothing settles them; they are true. (4) **CRITERION: the owner says which box
  governs a collision** - ink, advance, or KiCad's own - having seen that the population is 13, 20
  or 24. Until he does, no agent may pick one, and **a mechanism that quietly adopts one by writing
  a new `textWidth` has made the election**. (5) nothing; it is recorded, not open.

> **CLAUSE (4) IS SETTLED, 2026-10-23: `EDA_TEXT::GetTextBox`, population 24.**
> The criterion above is met and is **deleted rather than amended** - it asked
> the owner to say which box governs, and he has (*"default to kicad as prior
> art"*, the amendment at the head of this entry). **The prohibition on an agent
> picking one is discharged for the choice and KEPT for the implementation:**
> writing a new `textWidth` is still the act that makes an election real, and it
> now has to match this one. Clauses (1), (2) and (3) are unaffected, and (2) and
> (1) are the two traps the elected box inherits.

---

### G92 - `stripboard/render-approvals.json` holds five approvals, not seventeen, and a `grep -c` was reported as an entry count

**A controller counted `grep -c "candidateSha256"` and reported the result as
"17 entries" in a dispatch brief.** Measured: the file's top level is
`{schema, approvals, notes}` and **it holds five approvals**, one per Pultec
section board, with **six** `ownerWords` utterances across them and twelve
declared fields each. The sibling `stripboard/exemptions.json` holds two. **No
count of 17 exists in any stripboard registry**; the string simply occurs 17
times.

**Every other property claimed of that channel holds** and was re-checked: it is
scoped to `board` plus `candidateSha256`, it carries the owner's words verbatim,
it is held outside any generation run, and its loader refuses a narrator-voice
quote. **The mechanism was right and the number was wrong**, so the channel is
adopted by that spec's §3.3 with the figure corrected rather than repeated.

- **Found** 2026-10-19, by the agent revising the schematic-authoring spec, which
  declined to repeat a figure it could not reproduce.
- **Evidence** the file's parsed shape and entry count, measured; the raw
  `grep -c` of 17 reproduced, which is what shows how the error was made.
- **Verified** CONFIRMED by the controller, who re-ran both and got
  `{schema,approvals,notes}` with five approvals against a raw grep of 17.
- **Why it is open** the wrong figure reached a dispatch brief and would have
  reached a spec. The general fault is not corrected by fixing this instance.
- **What would settle it** **CRITERION: a count of records in a structured file
  is obtained by parsing it, never by `grep -c` of a field name.** A field that
  appears in a schema block, in notes, or more than once per record inflates the
  count silently and in the direction that makes a claim look stronger.

### G40 - what a coil's pads should say on a build sheet was decided by an agent, and the entry recording it as unconfirmed was deleted with the gap it sat in

A board's inductor pads now print `HI BOOST 100MH a` and `HI BOOST 100MH b` -
the coil's function, its value, and which end. **Eighteen printed pads across
two committed boards take their wording from that choice**: four coils on
`pultec-hi-boost`, five on `pultec-mid`.

**It was decided by an implementing agent, not by the owner.** The controller's
ruling named the `RV_` and `SW_` prefixes; `L_` was added on the implementer's
judgement, because the committed hi-boost and mid layouts carry those pads and
the alternative was no guide page for two of the five boards. **That reasoning
is sound and the call was flagged rather than hidden** - which is the sanctioned
channel working.

**What went wrong is bookkeeping with teeth.** The deleted G37 carried *"an
owner line on what an inductor-tap pad should read"* among the things that would
settle it. G37 was correctly deleted - its gap had dissolved - and that question
went with it, surviving only in a gitignored task report. **The wording of
eighteen pads on a printed build sheet is a criterion about the artifact, and
the invariant says the producing agent may not author one.** The decision stands
until the owner rules; what was missing is any durable record that it is still
his to rule on. This entry is that record.

- **Found** by the Task 2 re-reviewer, as a consequence of a correct deletion.
- **Evidence** the sweep's own counts: hi-boost 21 off-board pads including 8
  inductor pads, mid 28 including 10.
- **Verified** yes - the controller read the counts and the labels.
- **Why it is open** it is the owner's to confirm, and nothing else is blocked
  on it.
- **SETTLED 2026-10-17: the owner was asked and declined.** Shown
  `HI BOOST 100MH a` and told `MID 0R45H b` was the weakest of them - RKM
  notation for 0.45H reading as a BOM value rather than a panel word - he said:

  > *"i don't have a strong opinion about either"*

  **So the agent's wording stands, and it stands differently than before.** The
  invariant forbids an agent AUTHORING a criterion for its own artifact; it does
  not forbid one standing when the owner has seen it and declined to rule. The
  difference is the asking, and that is now on the record rather than in a
  gitignored report.

  **WHAT HIS "EITHER" REFERS TO, ADDED 2026-10-21 BECAUSE HALF OF IT WAS LOST
  WITH A DELETED ENTRY AND THIS IS THE ONLY SURVIVING HOME OF HIS WORDS.** That
  one sentence answered **TWO questions put to him together**, and a reader of
  this entry alone would reasonably take *"either"* for the two pad labels
  quoted above. It is not. `f395101`'s commit message - *"Two questions put to
  the owner, declined, and recorded as declined"* - names both: *"He was asked
  what a coil's pad should read on a build sheet, with `MID 0R45H b` named as
  the weakest of them, **and whether a rotary's pads running out of physical
  order on the strip was worth a placement constraint**. His answer to both was
  that he has no strong opinion."* **The second half is this one, recovered
  verbatim from the deleted `G42` at `bb1b106^`:**

  > *"**SETTLED 2026-10-17: the owner was asked and declined** - "i don't have a
  > strong opinion about either" - having been offered a placement constraint
  > that would keep a rotary's pads monotonic along its strip. **No constraint
  > was added**, which is the cheaper answer: a monotonic-pads rule would bind
  > the placer on every board to prevent a confusion nobody has yet reported
  > making."*

  **So the declination covers a SECOND thing: no monotonic-pads placement
  constraint binds the placer, and that is his declination standing rather than
  an agent's choice.** G42 itself was **correctly** deleted at `bb1b106` - its
  measurement was taken on a frozen test fixture and the adopted
  `pultec-low-boost` ascends in both axes, so the entry *"described nothing
  anyone would build from"* - and that commit message says *"the owner's
  declining to constrain placement stands undisturbed because there was nothing
  to constrain."* **That reasoning was in a commit message and the declination's
  second half was in no committed file**, which `CLAUDE.md` does not allow:
  *"an owner decision, and an owner DECLINATION, with his words verbatim"* is
  register content, and *"a question he declined is not a closed question, but
  nobody asks him again unprompted"* only protects him if the record says he
  declined. **The deletion was right; what it carried was not checked.**

  **WHY THE WHOLE-BRANCH REVIEW REPORTED THE WORDS AS LOST ALTOGETHER, WHICH IS
  WORTH MORE THAN THE CORRECTION.** It reported *"`grep -rn "no strong opinion"`
  over every `.md`, `.json` and `.ts` in the tree outside `.superpowers/`
  returns nothing"* and concluded the verbatim words survive nowhere. `[RAN]`
  both greps at HEAD: **`"no strong opinion about either"` → 0 hits**, and
  **`"i don't have a strong opinion"` → 1 hit, this entry.** **The search was for
  a paraphrase of the quotation it was looking for**, and a paraphrase is
  exactly what a verbatim-words rule forbids producing - so the grep could not
  find what the rule exists to preserve. **G244**'s shape, one step over: that
  entry records a search for the conclusion's vocabulary rather than the
  objection's; this is a search for the searcher's own wording of a quotation.
  **What was genuinely missing was never his words - it was the second thing
  they answered.**

  **This entry is kept open rather than deleted**, because a declined question
  is not a closed one: he may rule the first time he builds from one of these
  pages and reads `MID 0R45H b` with an iron in his hand. **Nobody asks him
  again unprompted.** If he rules later, that ruling supersedes this note and
  the entry goes.

### G31 - an approval's quote names no board, so one sentence authorises two entries and nothing in the loader notices

On 2026-10-17 the owner was shown two renders - `pultec-hi-boost` and
`pultec-mid`, both `layout-designators.png` under
`build/scratch/task-7-render/` - and said, in full:

> *"the two boards you showed me look good."*

That one sentence is the authority for **two** entries in
`stripboard/render-approvals.json`, `owner-render-pultec-hi-boost-rcm-s4` and
`owner-render-pultec-mid-rcm-s0`, which quote it identically.

**THE GAP IS THAT THE SENTENCE IDENTIFIES NEITHER BOARD.** *"the two boards you
showed me"* is a reference to an act outside the repository. Which two boards it
means is fixed by what was put in front of him, and that is recorded in each
entry's `renderedFrom` and `note` by the agent that recorded the approval - it is
not in his words and no reader can recover it from them. For these two boards the
PICTURE-to-BYTES half of that chain is now a measurement rather than an inference
(see `G27` item 2 below), so what is left is narrow and specific: **which two
pictures he was looking at.**

**AND THE LOADER CANNOT SEE THE REUSE.** `tools/stripboard/approvals.ts`'s
uniqueness rule is on `candidateSha256` and on `id`, deliberately - the same bytes
approved twice is one decision written down twice - and there is no rule on
`ownerWords`. So:

- two entries quoting one sentence load cleanly, which is correct here and is the
  reason the rule is where it is;
- **a THIRD entry pasting the same sentence against a third board's hash would
  also load cleanly**, and the three quote guards
  (`approvals-no-words`, `approvals-words-narrated`,
  `approvals-words-not-spoken`) would all pass on it, because the sentence is
  genuinely his and genuinely in the second person.

**WHAT WAS CONSIDERED AND NOT DONE, because each is an agent authoring a rule
about the owner's own words.** Refusing a quote that is already in the file
(which would have refused this correct pair); requiring the quote to contain the
board name (he does not talk that way, and the low-boost quote does not contain
*"low-boost"* either); a `coversBoards` list field (an agent's enumeration of
what he meant, with the loader checking the agent's own answer).

- **Found** `2026-10-16-low-boost-to-adoption`, in the change that adopted
  `pultec-hi-boost` and `pultec-mid` on this sentence.
- **Evidence** the sentence itself, quoted above and carried verbatim in both
  entries; `tools/stripboard/approvals.ts`'s `readEntries`, whose two
  duplicate refusals are `approvals-duplicate-id` and
  `approvals-duplicate-candidate` and which has no clause about `ownerWords`;
  and `tests/stripboard/approvals.test.ts`'s *one utterance is the authority for
  two entries, quoted identically in both*, which asserts the reuse rather than
  hiding it.
- **Verified** yes - the pair was loaded, consulted and adopted on it.
- **Why it is open** the fix is a rule about what the owner's words have to
  contain, or about which boards an agent may say he meant, and the producing
  agent may author neither. Recording the reuse loudly in three places - the
  registry's `notes.ownerWords`, both entries' `doesNotExcuse`, and a test that
  names it - is what an agent may do about it.
- **What would settle it** him naming the two boards in a sentence, or a
  reviewing agent deciding whether an approval may cover more than one artifact
  and, if so, what field records which. Until then: **an approval recorded from a
  multi-board sentence must name the renders it came from, and a reader who needs
  to know which boards he meant reads `renderedFrom`, not `ownerWords`.**

**NARROWED ON 2026-10-17: IT NO LONGER COVERS EVERY ENTRY, AND THE REASON IS A
SHAPE RATHER THAN A SENTENCE.** The fourth and fifth entries -
`owner-render-pultec-low-cut-part-walk-s1` and
`owner-render-pultec-hi-cut-rcm-s20` - are authorised by a SELECTION,
*"low-cut: part-walk-s1 / hi-cut: rcm-s20"*, which NAMES both boards. The
selection reading (`tools/stripboard/approvals-words.ts`'s `isSelectionFor`) is
per entry, so those same two lines pasted against a third board's hash are
**refused by name**, which is exactly the thing this entry says the loader cannot
do for a sentence. `tests/stripboard/approvals-refusals.test.ts` drives it on all
three Pultec sections those lines could be filed under.

**What is NOT narrowed:** the hi-boost / mid pair above, whose authority is still
an in-voice sentence naming no board, and which would still admit a third entry
pasting it. The uniqueness rule is still on `candidateSha256` and not on the
quote. So this entry now describes the VOICE shape's residual specifically, and
`G35` describes the selection shape's, which is a different one.

### G13 - `--stretch` cannot change a part's span on a packed board

**Read the narrowing at the end of this entry before relying on it.** As first
written this entry claimed that bringing a base board's footprint spans to a
candidate's lead spans needs an ordering; that claim is true of `--stretch` and
false of `--materialize`, and the span step landed inside `--materialize`
(`.tools/veroroute-perfboard/Src/Headless_materialize_place.cpp`'s
`SolvePlacement`) without needing one. **The gap that entry recorded - nothing
reconciling a base board's spans with the candidate's, so `--materialize`
refused on low-boost's first capacitor - is CLOSED and its entry is deleted
rather than marked, per this file's own rule.**

`--stretch` takes the part off, changes it, and refuses when it cannot put it
back. Both boards a materialisation could start from are packed, so a span
gesture driven from OUTSIDE the fork cannot be run in place:

- on the owner's committed hand layout, **six of the seven placed parts refuse
  `--stretch` in both directions**;
- on a board built fresh by `--import`, every SHRINK succeeds and **every GROW
  refuses** - `--import` packs the parts shoulder to shoulder in rows 0-2.

Standing the step in by hand required `--move`ing all seventeen two-lead parts
onto rows of their own, in two column bands, before any span could be set.
`--move` has its own two refusals that bear on this: a destination that is not
free, and a destination outside the board's `GRID` (the `--import` board is
`GRID 35 35`, which will not take seventeen parts strung down one column).

- **Found** `2026-10-16-pultec-five-boards`, Task 3, while probing past the span
  disagreement that `--materialize` now settles itself.
- **Evidence** the fork's `--stretch` and `--move` refusals, both quoted in
  full in that task's report; the probe that got through by spreading first.
- **Verified** yes - run, not relayed.
- **Why it is open** it was recorded as the constraint on the span step rather
  than as a defect of its own, and naming it was the point. The span step no
  longer goes through these two verbs, so what is left is a limitation of
  `--stretch` and `--move` with no current caller.
- **What would settle it** either a `--stretch` that pans or spreads to make
  room, or an owner ruling that a packed board is simply not stretchable in
  place and the refusal is correct as it stands.
- **NARROWED, 2026-10-16, by reading the fork.** This entry is true of
  `--stretch` and **is not true of `--materialize`**, so it never constrained
  the span step the way the sentence above expected. `MaterializeLayout`'s PHASE 2
  calls `board.FloatAllComps()` at
  `.tools/veroroute-perfboard/Src/Headless_materialize_apply.cpp:369` -
  `Board::FloatAllComps` (`Board_components.cpp:781-784`) is `TakeOff` on every
  component in the manager - and `WipeCopper` on the line after it. By the time
  the turn search runs in PHASE 4, **every part is already off the board and the
  copper carries no nets**, and `PlaceTarget`
  (`Headless_materialize_place.cpp:154-190`) performs the single `Board::PutDown`
  of the run at the hole the document declares. There is no "put it back", which
  is the gesture this entry is about. A span set inside the turn search therefore
  needs no spread-first ordering, and the one that landed there has none.
  - **What survives of it:** `PlaceTarget`'s `PutDown` can still refuse a longer
    footprint that overlaps a hole an earlier target claimed. That is a NAMED
    refusal with nothing written and nothing left floating - not this entry's
    silent float - and the rectangle after a stretch is the one the document
    declares, which is the rectangle the model's own overlap checks were run
    over. It has not been seen: low-boost materialises with every part at its
    declared separation and nothing collides.
  - **The entry stays open** because `--stretch` and `--move` still behave
    exactly as recorded, and anything that reaches for them to change a span on
    a packed board will still hit this.

### G16 - no Pultec section has a schematic of its own, so no section's packet can be checked against one

**THE HALF THAT BLOCKED `make guide` IS FIXED, AND THIS ENTRY IS WHAT REMAINS.**
The title used to read *"`boards/pultec-low-boost` declares no schematic, so
`make guide` cannot run on it"*, and the refusal it named
(`tools/guide/packet.ts`, *"declares no \"sch\", so the packet has no schematic
to print"*) is deleted. A packet is now produced without a schematic, and
`guide.html` carries a bordered notice on page one - above the first layout
image - saying there is no schematic, naming the board, naming the
`perfboard.json` that declares none, naming the circuit model the pages WERE
checked against, and saying what would put a schematic page there. Both
`pultec-low-boost` and `pultec-low-cut` were packeted this way and the printed
pages read (2026-10-17).

**THE OWNER HAS NOW ANSWERED THE QUESTION THIS ENTRY CALLED HIS, 2026-10-18,
AND ITS OWN SUGGESTED MECHANISM DOES NOT MEET ITS CRITERION.** Read this before
the rest of the entry, which was written when the drawing question was open.

His words, relayed by the controller on 2026-10-18 and **not heard directly by
this writer**:

> *"The per-board schematics need to be derived from the canonical schematic -
> that's a crucial part of modularizing. It's not a blocker, it's a
> REQUIREMENT"*

So each section does get a schematic, the canonical
`circuits/pultec/pultec-three-band-eq.kicad_sch` **stays** the authority for all
five, and the per-board schematic is a further derivation along the chain
`CLAUDE.md` already states for an imported design. The work is sub-project T2 of
`docs/superpowers/specs/2026-10-08-agent-authored-boards-design.md`, which now
carries the chain and the requirement verbatim under **Authority hierarchy**.
This entry stays open because the schematics do not exist yet; what is settled is
whether they should.

**WHAT DOES NOT FOLLOW, AND IT IS THIS ENTRY'S OWN MECHANISM.** "What would
settle it" below says *"draw it, declare the `sch`/`netlist` pair, and the packet
prints it with no further change"*. That is a MECHANISM, written by somebody who
had not tried it, and per `CLAUDE.md` the criterion is the settlement. Three
things measured 2026-10-18 say the mechanism as written does not reach it:

- **The comparison gate it leans on is aimed at the wrong point in the chain.**
  `netlist-agrees` would compare the declared `netlist` against the declared
  `sch`; this entry's own body measures that a whole-EQ netlist declared on a
  section board rejects. The spec's gate 4 names exactly that direct whole-EQ-to-
  section comparison and has been marked a defect in the spec for it. The
  authority is not in question - only where the comparison is made, and each step
  of the derivation needs to be checkable rather than one end-to-end comparison
  that skips the steps.
- **A section board carries parts the whole EQ does not have**: 6 to 9 stand-in
  components and two `physicalOnly` 1x05 junction headers per board (measured:
  low-boost 19 components total, low-cut 20, hi-boost 27, hi-cut 21, mid 39).
  These are products of modularization and are themselves derived - not foreign
  matter - but they enter below the netlist export, so nothing above that step
  predicts them.
- **If the declared pair becomes a GENERATED schematic plus its own generated
  netlist fixture, `netlist-agrees` compares a generated artifact against a
  generated artifact** and the freshness guard stops guarding anything a human
  did. That is a real possibility the mechanism does not consider, and it is not
  resolved here.

**AND A SECOND QUESTION THE MECHANISM HIDES: which configuration does a section
schematic depict?** `physicalBoard(s) = boardNetwork(s, {s})`
(`circuits/pultec/physical/board.ts:332`) is the standalone build - one of 31 -
and the other 30 omit some stand-in groups, with which board supplies which group
moving as boards are added (`lib/board/scaffold/supplier.ts`: *"the assignment is
stable only while boards are added LATER in `LADDER_ORDER`"*). The maximal network
with a per-part fit condition, one sheet per build, and the section's own parts
only are three different drawings. **Unanswered, and deliberately not answered
here.**

**A THIRD REPRESENTATION BECOMES A FOURTH.** Each board already has three
generated descriptions of itself - `wiring.md`, the printed packet, and the
`.vrt` layout - and **G1** and **G45** record that two of them already disagree
about a panel control, measured and surviving. A generated schematic is a fourth
vocabulary for the same board, and neither this spec nor any gate in it checks
cross-artifact agreement.

What is left is the fact, not the refusal: **none of the five Pultec sections
has a schematic of its own.** The only schematics in this repository are
`circuits/pultec/pultec-three-band-eq.kicad_sch` and
`circuits/pultec/pultec-mid-band.kicad_sch`, which are the whole EQ. Declaring
one of those on a section would also declare its whole-EQ `netlist` against one
section's board, which `netlist-agrees` would then compare and reject - half a
section's parts are not in it. So for these boards nothing cross-checks the
physical model against a drawn schematic: `make check` says so on every run
(*"This run did NOT compare the circuit against any schematic"*) and now the
printed packet does too.

- **Found** `2026-10-16-pultec-five-boards`, Task 3; narrowed to this claim
  2026-10-17 when the packet path was made to produce without a schematic;
  **extended 2026-10-18** by a drift check of
  `docs/superpowers/specs/2026-10-08-agent-authored-boards-design.md` run before
  T2 was planned, plus the owner's answer above. The drift-check file itself is
  `.superpowers/sdd/schgen-drift-check.md`, which is gitignored, so this entry
  and the spec are the only durable records of it.
- **Evidence** the two declarations (`circuit`, `export`, `vrt` and nothing
  else); `ls circuits/pultec/*.kicad_sch`; the `NOTICE` printed by
  `make -C boards/pultec-low-boost guide`; the generated
  `boards/pultec-low-boost/guide/guide.html`, read as a printed PDF. **For the
  2026-10-18 extension:** the per-board component counts were produced by this
  writer, running `physicalBoard(section)` for all five sections and counting
  components and those carrying no `part.symbol` - a check that could have
  failed, and which disagreed with nothing (19/20/27/21/39 total, matching the
  drift check's own figures); the owner's quote as relayed; `gate 4` and the
  authority rows read in the spec at `1dd5814`.
- **Verified** yes - run, and the pages read. **For the 2026-10-18 extension:**
  the component counts are this writer's own measurement; the owner's words are
  a **relay** from the controller, not heard directly; the claim that
  `netlist-agrees` rejects a whole-EQ netlist on a section board is the original
  entry's measurement and is NOT re-run here.
- **Why it is open** a per-section schematic is a drawing somebody has to make,
  and **whether these sections should have one at all is the owner's call**: the
  partition in `circuits/pultec/physical/board.ts` is currently the only
  statement of what a section contains, and promoting it to a drawn schematic is
  a decision about where the authority for these boards lives, not a cleanup.
- **What would settle it** **SUPERSEDED IN PART BY THE OWNER'S ANSWER ABOVE, and
  kept because the mechanism it names is the one a later reader would otherwise
  follow.** It used to read: *"the owner says whether each section gets its own
  schematic (then: draw it, declare the `sch`/`netlist` pair, and the packet
  prints it with no further change), or rules that the circuit model plus the
  whole-EQ schematic is the authority these boards keep - in which case this
  entry is deleted and the printed notice is the permanent, correct statement."*
  He has taken the first branch and the second is dead - the printed notice is
  **not** the permanent correct statement.

  **CRITERION, unchanged in substance:** each of the five sections has a
  schematic of its own, derived from the canonical schematic, and the packet
  prints it instead of the no-schematic notice.

  **THE MECHANISM IN THE OLD TEXT IS WRONG and must not be followed as written**
  - declaring a `sch`/`netlist` pair on a section board is precisely what this
  entry measured as rejecting, and the three bullets at the top of this entry say
  why. What the derivation's steps are checked by is a T2-plan design question,
  not a mechanism this register may pick: an agent that chose it would be
  authoring the acceptance criteria for the artifact it is about to produce.
- **ONE THING THE PRINTED NOTICE DOES NOT SAY**, and it is deliberate: it does
  not name `pultec-three-band-eq.kicad_sch` as the upstream authority. The
  packet writer serves every board, and a Pultec path written into it would be a
  guess on every other board that declares no schematic. The notice names the
  circuit module instead, which is the head of that chain and is true of any
  board. If the owner wants the whole-EQ schematic named on the page, the
  channel for it is the circuit module declaring it - the shape
  `powerUpChecks()` already uses - not a constant in `tools/guide`.

### G90 - what defeats a general schematic router is NET DEGREE, not circuit family, not part count and not the decade - and every circuit here exceeds the threshold

**This is a measurement, not a defect, and it is the load-bearing fact under the
schematic-generation program's architecture.** It is recorded because the wrong
version of it was in a spec for a week, and because its replacement is the kind of
thing a later agent would otherwise re-measure from scratch.

**What was measured, on `devbisme/schematizer` 0.2.0.**

- **`--mode normal` failed on all four non-Pultec circuits: 0 successes in 12
  attempts**, across a passive EQ, an op-amp circuit, a discrete transistor board
  and a delay IC.
- **`circuits/opamp-buffer.ts` fails.** Nine parts, one op-amp, four capacitors -
  the simplest circuit here and the shape the tool is built for - **failing in 2.9
  to 3.8 seconds.** This is the result that kills "passive EQ" and "old circuit"
  as the explanation.
- **The degree sweep, on an ACTIVE circuit** - one TL072 follower plus N rail
  capacitors, N the only variable: **max net degree <= 4 routes 12/12; max net
  degree >= 5 routes 17/44.**
- **The control separating degree from part count:** the same follower with
  capacitors in a **series chain**, every net at degree <= 3, routed **15/15 at 15
  parts**; 15 parts with one degree-15 net routed **1/5**.
- **`pt2399-core` failed 0/3, identically to the passive Pultec.**
- **Every circuit in `circuits/` exceeds degree 4 on at least one net**, and every
  one has a **ground net of degree 6 or more**: `opamp-buffer` 6, `preamp-lab` 12,
  `pt2399-core` 12, `optical-compressor` 17.

**AND THE HALF THAT MAKES THIS A CONSTRAINT RATHER THAN A WALL: a mature engine
does not fail at it.** ELK, through `netlistsvg`'s analog skin, drew **14
capacitors in parallel in 0.17 s, byte-identical across 30 runs, with zero
crossings between different nets** - the exact probe `schematizer` never once
drew, and ten such probes succeeded 10/10. **Read the degree threshold as a
property of one router, not of the problem.** An entry that recorded only the
failures would be bait: it would read as "high-degree nets are unsolved" and send
someone to build what already exists.

**What this corrected, which is the reason it is in the register.** The
agent-authored-boards spec's two-track section said the axis was *probably*
topological with a measurement in flight, and carried the owner's framing -
*"modern circuit topologies"* versus *"20th-century designs"* - as the axis. **The
chronological framing is dead**: a delay IC and a nine-part op-amp buffer fail
exactly as a 1950s passive EQ does. The spec was corrected at `e619029` and keeps
his framing visible as superseded, because **the architecture he proposed is right
and only the axis he named it by was wrong.**

**One thing this does NOT establish, recorded undiagnosed.** **Where** in
`schematizer.engine.route` the degree threshold bites was not traced, and the
sweep is **non-monotonic** - N=8 routed 5/8 while N=5 routed 2/5. So "degree 5"
is a characterised threshold, not an explained one, and nothing here licenses
treating 4 as a hard boundary in a rule file.

- **Found** 2026-10-19, by the circuit-families prior-art pass,
  `docs/schematic/generation-prior-art-circuit-families.md` §1, §2, §3; the ELK
  half from `docs/schematic/generation-prior-art-third-pass.md` §3.4, §3.5.
- **Evidence** both documents' `[RAN]` marks, with per-run success counts and
  seconds-to-fail given per circuit and per sweep point, and the series-chain
  control as the check that **could have failed and did not** - had part count
  been the variable, 15 parts in a chain would not have routed 15/15.
- **Verified** **no - RELAYED.** This writer ran neither `schematizer` nor
  `netlistsvg`, and re-derived none of the counts. **What this writer did
  confirm** is the two repository-side facts in G88 and G89, which are from the
  same document and did reproduce - that raises confidence in the document, and
  it is not the same as having checked these numbers.
- **Why it is open** it is the measurement, not a defect; it stays because the
  spec now rests on it and because the superseded framing must remain legible to
  anyone reading the owner's words in it.
- **What would settle it** nothing settles a measurement; **what would CHANGE it**
  is tracing where the threshold bites, or re-running the sweep against a router
  that is not `schematizer`. **The claim that would be falsified** by a later
  measurement: that a general layout engine's success is a function of max net
  degree rather than of part count or circuit family. Test it the way this pass
  did - vary one and hold the other.

Open: blocked on something else
-------------------------------

### G9 - nine `pt2399-core` BOM lines are unchosen, and the lead span is blocked

One line was chosen deliberately (the 0.1uF disc capacitor, commit `05e62e0`).
Nine remain. Separately, a recorded lead span cannot be completed because **the
catalog schema has no lead-diameter or lead-length field** - so the span cannot
be stated without inventing a geometry, which `lib/kicad/lead-span.ts` refuses
by design.

- **Found** `2026-10-16-pultec-five-boards` and its predecessor.
- **Verified** yes for the schema gap.
- **Why it is open** the schema gap is a real blocker, not a deferral: the
  honest options are to extend the schema with evidence per field, or to leave
  the span unrecorded and let the refusal stand.
- **What would settle it** an owner decision on extending the catalog schema,
  then `part-researcher` on the nine lines.

### G70 - three IN-FORCE standards hold the layout requirements this project needs, and none of their normative text was obtained

| document | what is in hand | what reading it would settle |
| --- | --- | --- |
| **IPC-2612-2010** §6 Layout, §7 Net Naming, Table 3-2 Font Size Examples | cover, full contents, scope, purpose, classification and applicable-documents clauses, verbatim | §6.1 Connecting Lines, §6.2 Junctions, §6.5 Power and Ground, §6.6 Signal Paths, §7.3 Reserved Characters - the **in-force, electronics-specific** rules for the conventions this project most needs. It blocks any net-naming criterion outright (the reserved-character set is in §7.3), would settle **G72**, and would settle the contaminated sentence in **G69** |
| **IEC 61082-1:2014** clauses 5, 7, 11, 12 | cover, foreword, introduction, full contents, scope, normative references, verbatim | 7.1.1 flow of energy and signal, 7.1.3 connecting lines, 7.4.2 Layout, 7.4.5 supply circuits, 5.2 text orientation, 11 structured documentation, 12 **CAx conformance requirements** - this is the in-force layout standard and **only its clause and figure titles are in hand** |
| **ASME Y14.2-2014 (R2020)** | the scope statement only | the minimum lettering height |

**ONE DISTINCTION IN THAT TABLE MUST NOT BLUR.** Y14.2's number - and
IPC-2612 Table 3-2's - is **UNREAD, not unset.** It exists, it is citable, and it
is behind a paywall. That is a different thing from **G71**, where no source
anywhere states a number. **An unread threshold must be read; an unset one is a
decision.** Conflating them is how a chosen number passes as a cited one.

**Two smaller sources also unread, named so nobody assumes they were consulted:**

- **`klc.kicad.org` returned HTTP 403**, so the KiCad Library Convention rule
  numbers and its exact values for pin length, field placement and text sizes are
  absent from the research. The 50 mil grid and the 50 mil field text size came
  from KiCad's Schematic Editor documentation instead.
- **IPC-2611**, which IPC-2612's own classification clause makes normative
  (*"Classification of Schematic and logic diagrams shall meet the requirements of
  IPC-2611"*), is **unexamined**. It governs grades and completeness modes and may
  carry further presentation requirements.

About a dozen candidate criteria in the readability research are marked *title
only* because of this entry, and **G69**'s rule binds every one of them: a title
establishes that a standard rules on a topic, never what it requires.

- **Found** 2026-10-19, by the standards research pass committed at `51f8362`
  (§1.4, §1.6, §7.1, §7.6), read in full by this writer.
- **Evidence** §7.1's table of what was and was not obtained, each row naming the
  free preview or front-matter PDF it came from; the HTTP 403 recorded in §7.6.
- **Verified** **no - RELAYED.** What is in hand and what is not is the research
  agent's own account of its fetches; this writer did not attempt any of them.
  The documents themselves are not in this repository.
- **Why it is open** procurement, not research. These are paid standards and KLC
  is a fetch that was refused; no amount of further searching substitutes for
  buying or borrowing them.
- **What would settle it** **CRITERION:** for every criterion sourced to
  IPC-2612, IEC 61082-1 or ASME Y14.2, the clause text was read by whoever wrote
  the criterion - and until then the criterion is recorded as *title only* rather
  than stated. **MECHANISM, untried:** obtain the three standards, IPC-2612 §6
  first because it is the in-force electronics-specific one and settles the most;
  and fetch KLC by a route that is not refused. Whether this repository spends on
  standards is an owner decision and **nobody has put it to him.**

### G123 - `render/symbolSelfText.test.ts` is import-clean and still cannot be PORTED: its fixture leaks a mkdtemp directory outright, and **G122**'s per-file exemption does not fit that shape. A hand-written equivalent now covers the module; what is open is the byte-check the port would have given

Task 5 ported `render/symbolSelfText.ts` and added its test to the manifest. The
test is import-clean - `node:fs`/`os`/`path`, `createResolver` from the ported
`render/library.ts`, and the module under test - and it builds its own symbol
library in a temp directory rather than needing a fixture circuit, so unlike
every other clearance test it does not wait on Task 7. It ran, and the FULL
suite then failed on `tests/stripboard/temp-scratch.test.ts`.

**It is a different and worse case than G122.** `render/library.test.ts` does
remove its directories, through a `tempDirs` array the static regex cannot
follow, which is why `REMOVES_VIA_OWN_LIST` could exempt it from ONE regex while
the `still removes` test kept the teeth. `symbolSelfText.test.ts` removes
nothing at all: `lib()` does `fs.mkdtempSync(path.join(os.tmpdir(),
"symtext-"))` and returns the file path, and it is called twice (once per
`describe`), so a run leaks two directories. There is no exemption shape that
fits without weakening the guard, and the guard exists because on 2026-10-13
`TMPDIR` held over 60,000 directories and the owner's disk filled.

**Adding cleanup is content a `cuts` entry cannot supply** - `cuts` are
deletion-only - so under Controller ruling R4 the entry was removed from the
manifest and the file deleted from the tree in the same change that added it,
rather than landing a known-red HEAD.

- **Found** 2026-10-19, Task 5, Step 1, as a full-suite failure after porting
  the test.
- **Evidence** `SCHGEN_SOURCE=... bun test` with the file in the tree: **2660
  pass / 1 fail across 261 files**, the failure being
  `tests/stripboard/temp-scratch.test.ts`'s *"every mkdtemp site under tests/
  either removes its own directory or registers it"* with
  `[ "schgen/render/symbol-self-text.test.ts: \"dir\" is never removed" ]`
  against an expected `[]`. Read directly, not relayed. After removing the
  manifest entry and the file: `bun test tests/schgen tests/stripboard/temp-scratch.test.ts`
  gives **155 pass / 0 fail across 20 files**.
  `grep -n "mkdtempSync" $SCHGEN_SOURCE/render/symbolSelfText.test.ts` shows the
  one site and `grep -c "rmSync" ` that file shows none.

  **For the round-2 discharge:**
  `bun test tests/schgen tests/stripboard/temp-scratch.test.ts` gives **172
  pass / 0 fail across 22 files** with the hand-written test in the tree, and
  the hand-written file alone gives **9 pass / 0 fail**. That `TMPDIR` is left
  as found was measured rather than assumed: counting `schgen-symtext-`
  entries under `TMPDIR` before the run gives 0, and after the run gives 0.
- **Verified** CONFIRMED - this writer ran every command above and read the
  full output, including the before-and-after `TMPDIR` count.
- **Why it is open** **the COST is discharged and the PORT is not.** What this
  entry was really about is that `symbolTextOverlaps` and
  `placedSymbolTextOverlaps` were ported and exercised by nothing, so three
  cells of the obstacle matrix
  (`pin-number`/`pin-number`, `pin-number`/`pin-name`,
  `pin-name`/`pin-name`, in `lib/schgen/render/obstacle-pairs-pin-text.ts`)
  named a function no test ran. **At round 2 a hand-written
  `tests/schgen/render/symbol-self-text.test.ts` closed that**, transcribing
  every fixture and expectation from the pedals test and taking its temp
  directory from `freshTempScratch` with `afterAll(cleanUpTempScratch)`: 9
  tests, `TMPDIR` left as found, the static guard green, no upstream edit, no
  guard change and no ported byte touched. What remains open is narrower and
  real: **that file is hand-written, so `tests/schgen/port-fidelity.test.ts`
  does not byte-check it**, and if the pedals source's expectations change
  nothing here notices. That is the residual, and it is the price of the
  mechanism taken.
- **ROUND 2 CORRECTION: THIS ENTRY'S CRITERION WROTE ITS OWN MECHANISM INTO
  ITSELF, AND THAT IS THE G52 SHAPE.** Round 1's criterion read *"exists in the
  tree, **is ported (not hand-written)**, runs to completion…"*. The "is
  ported" clause is not what anybody needs from this code; it made an upstream
  edit the only admissible route **by construction rather than by necessity**,
  and it is why round 1 concluded the fix had to leave this repository and
  therefore needed an owner decision. It did not. The criterion below is the
  split one.
- **What would settle it** **CRITERION:** `symbolTextOverlaps` and
  `placedSymbolTextOverlaps` are exercised by a test that runs to completion,
  and `TMPDIR` is left as it was found, with
  `tests/stripboard/temp-scratch.test.ts` green and no new exemption entry.
  **MET at round 2 by mechanism (b).** The remaining criterion, which keeps
  this entry open: the test that exercises them is byte-checked against the
  pedals source, so a drift in its expectations fails here rather than passing
  silently.

  **MECHANISM (a), untried, and it leaves this repository:** change
  `digital-pedal-platform`'s `tools/schgen/render/symbolSelfText.test.ts` to
  remove its directory (an `afterAll`, or the `tempDirs` shape
  `render/library.test.ts` already uses and G122 already exempts) and re-run
  `tools/schgen/port.ts`, then re-add
  `{ "from": "render/symbolSelfText.test.ts", "to": "tests/schgen/render/symbol-self-text.test.ts" }`
  with no `cuts` - **deleting the hand-written file in the same change**, since
  two files cannot hold that path. `lib/schgen/README.md` sanctions the route -
  *"the pedals source changes … and `port.ts` runs again"* - but it is an edit
  to another repository and **nobody has asked the owner whether that is
  wanted**, so it stays a decision. It is the only mechanism that meets the
  remaining half of the criterion.

  **MECHANISM (b), TAKEN at round 2: a hand-written equivalent test.**
  `tests/schgen/port-fidelity.test.ts` blesses the shape - a hand-written test
  under `tests/schgen/` is discovered by `bun test`'s glob and needs no
  `handWritten` declaration - and `tests/schgen/render/obstacle-matrix.test.ts`
  and `stock-symbols.test.ts` are both already that shape. Its file header
  names the pedals source as the authority for every assertion, because an
  agent writing a test may not decide what its subject should do.

  **THE MECHANISMS RULED OUT, recorded so nobody re-derives them.** A new
  exemption category in `tests/stripboard/temp-scratch.test.ts` for a genuine
  leak weakens the guard that followed a full disk. Hand-editing the ported
  file breaks `port-fidelity.test.ts`. A wrapper module, a sidecar `afterAll`
  in another file, and a `bunfig` preload all fail for one reason: **the guard
  is a static scan of each file's OWN bytes** for a `mkdtempSync` site whose
  identifier is not passed to `rmSync`, so nothing outside the offending file
  can satisfy it.

### G150 - measured: 31 nets across two of the four parity circuits are not UPPER_SNAKE, so nothing can turn them into KiCad labels without a rule nobody has written - a SIXTH invention beyond G99's five

`NET_NAME` in `lib/schgen/ir/types.ts` is `/^[A-Z0-9][A-Z0-9_]*$/` and
`ir/validate.ts`'s `netNames` rule refuses anything else. The circuit models do
not meet it:

| circuit | nets | not UPPER_SNAKE | examples |
| --- | --- | --- | --- |
| `opamp-buffer` | 7 | **0** | |
| `optical-compressor` | 22 | **14** | `+9V_RAW`, `+9V_PROTECTED` (leading `+`); `audio_BUF_OUT`, `sidechain_Q_COLLECTOR` (the `include()` prefix is lower case) |
| `pt2399-core` | 21 | **17** | `+5V`; `Net-(U1-LPF1-IN)` and ten more like it; `unconnected-(U1-CLK_O-Pad5)` |
| `transistor-preamp` | 18 | **0** | |

**NEITHER CAUSE IS AN ACCIDENT AND BOTH ARE LOAD-BEARING WHERE THEY ARE.**
`includeNetwork` writes `${prefix}_${net}` and the prefixes are the lower-case
block names `circuits/optical-compressor/index.ts` composes with; renaming them
would change what `include()` means. `pt2399-core`'s names are transcribed
verbatim from the netlist of a unit that was built and works, and that file says
so: *"Net names are copied verbatim from the netlist, including KiCad's
auto-generated 'Net-(...)' names"*, because the transcription is the authority
for the board.

**WHY IT IS AN INVENTION AND NOT ONLY A VALIDATION FAILURE.** A generated
schematic carries net names as global labels and power-symbol values. Something
between a `Network` and a `.kicad_sch` therefore has to decide what
`Net-(U1-LPF1-IN)` is called on the sheet - and a renaming is not cosmetic,
because the round-trip check spec §2 names (*"export a netlist from the
generated `.kicad_sch` with `kicad-cli` and compare it against the section
network"*) compares net names. **Task 9 invents nothing: `circuitSpecFrom`
passes every net name through verbatim**, which is why this is recorded rather
than fixed.

- **Found** 2026-10-20, Task 9, while measuring the four circuits.
- **Evidence** `netsNotUpperSnake` in `lib/schgen/authoring.ts`, which tested
  every net of a `Network` against the IR's own `NET_NAME` and was printed per
  circuit by `bun tools/schgen/authoring-census.ts` (the figures above are that
  output on 2026-10-20). A check that could have failed: two of the four
  circuits reported 0, so the function was not simply reporting everything.
  **THAT FUNCTION AND ITS CENSUS LINE ARE DELETED, by Task 3 on 2026-10-23, with
  the rule they measured** - *"supersede means delete"*, and the figures above
  are therefore a 2026-10-20 reading that nothing in the tree now reproduces.
  **What re-derives, and it is a different and smaller number:**
  `tools/schgen/label-syntax/probe.ts` carries the pre-Task-3 casing regex as a
  frozen constant and reports **20 labelled nets** failing it across the eleven
  BOARDS (`probe-run.log`); the 31 above is over the four PARITY CIRCUITS and
  counts every net, labelled or not. Do not read one as a correction of the
  other.
- **Verified** CONFIRMED - this writer wrote the measurement, ran it, and read
  the full list of 31 names.
- **Why it is open** it is a real gap in the chain and it is nobody's in the
  current plan: Task 9 declares what a backend needs and net naming is not in
  its brief; the task that writes a `.kicad_sch` is the one that cannot avoid
  it. **G102 is why this entry matters beyond its own content**: it warned that
  G99's list of five inventions was a lower bound because the check behind it
  had a blind spot, and this is the sixth.
- **What would settle it** **CRITERION: every net of a circuit that reaches a
  generated sheet carries a name the IR accepts, and the mapping from the
  model's name to that name is stated once and is reversible** - reversible
  because spec §2's round trip compares the exported netlist against the model.
  **MECHANISMS, untried, and they disagree:** normalise in the generator
  (cheap, and breaks the round trip unless the comparison normalises too);
  declare a per-circuit rename map in the authoring file (explicit, and 31 more
  lines to keep correct); or relax `NET_NAME` (which would admit a name KiCad
  itself quotes differently, and nobody has checked what KiCad does with
  `Net-(U1-REF)` as a global label). The criterion is what binds.

> **THE OWNER KILLED THE CASE DEMAND, 2026-10-23. His words, verbatim:**
>
> > *"i absolutely do not care about the letter case of net names. That's a silly
> > quibble."*
>
> **THIS IS THE THIRD TIME THIS REPOSITORY HAS ACCEPTED A TOOL'S DEMAND AND
> ARGUED ABOUT HOW TO SATISFY IT RATHER THAN ASKING WHETHER THE DEMAND WAS
> RIGHT**, and all three were caught by him rather than by any agent or review.
> The first two are the BOM gate (**G245**) and the over-long `Value` label.
> **This entry is the worked example in its purest form:** it measured the
> violation precisely, counted 31 nets, and offered three mechanisms for
> *complying* - normalise, rename, or relax - **without once asking what the rule
> was for.** `lib/schgen/ir/validate.ts:49` states no reason, and there is none
> to state: **letter case carries no information a schematic needs.**
>
> **WHAT IT SETTLES.** The case half of `NET_NAME` goes. `hi_boost_out`, `in` and
> `j15_p1` are valid net names and nothing may refuse a drawing for their case.
>
> **WHAT IT DOES NOT SETTLE, AND THE RULE HID THIS BEHIND THE QUIBBLE.** The same
> regex rejected two different things with one message. `hi_boost_out` fails on
> **case alone**, and case is the silly part. **`Net-(C10-Pad1)` fails on case AND
> on parentheses and hyphens**, which is not a case question at all - it is
> whether those characters are legal in a KiCad global label and how the
> s-expression writer must quote them. **This entry already flagged that nobody
> had checked**, in the relax mechanism above: *"nobody has checked what KiCad
> does with `Net-(U1-REF)` as a global label."* That question survives his
> decision untouched, and it is **a measurement rather than a decision** - drive
> `kicad-cli` against a label carrying those characters and read what comes back.
> **So the silly quibble was hiding a real question, which is the specific cost
> of conflating two demands in one rule.**
>
> **AND IT UNBLOCKS NO BOARD ON ITS OWN.** `[RAN]` **G274** clause (2) and
> re-driven 2026-10-23: each of the six boards refused at `validateCircuit`
> carries its net-name violations **plus exactly one other problem** -
> `pt2399-core` a single-pin net, and each of the five Pultec boards **a switch
> mounting pin neither on a net nor declared not-connected.** Removing the case
> demand leaves six boards still refusing, on one thing each.
>
> **THOSE TWO REMAINING DEMANDS ARE NOT OF THE SAME CHARACTER, which is why they
> are not assumed to fall with this one.** A case rule asks a circuit to conform
> to a convention that carries no information. *"Declare the pin not connected"*
> asks the author to **say that they meant to leave it floating**, which is
> information the drawing and the netlist both use. The second is defensible in a
> way the first is not, and the cheap honest path is probably to make the six
> declarations rather than to argue - but **that is not his decision and is not
> taken here.**
>
> - **Found** 2026-10-23, from the owner, on being shown that six of eleven
>   boards never reach geometry. Recorded verbatim per `CLAUDE.md`.
> - **Evidence** `[OWNER]` his words above. The six-boards-plus-one-problem
>   figure is `[RAN]` and re-driven; the rule's lack of a stated reason is
>   `[READ]` at `lib/schgen/ir/validate.ts:49`.
> - **Verified** **CONFIRMED** as his words and for the re-driven census. **The
>   third-instance claim and the conflation argument are this writer's.**
> - **Why it is open** because the rule is still in the code, the punctuation
>   question is unmeasured, and the six boards still refuse.
> - **What would settle it** **CRITERION, REPLACING THE ONE ABOVE: no circuit is
>   refused for the CASE of a net name, and what KiCad does with a label carrying
>   parentheses and hyphens is measured rather than guessed.** The old criterion
>   asked that every net reaching a label satisfy a rule somebody writes; he has
>   said the case part of that rule is not to exist. **MECHANISM: none offered.
>   A written design he reviews**, and note that `partShapes` in the same file
>   carries a separate UPPER_SNAKE demand on part labels which **his decision does
>   not mention and which this entry does not extend it to.**
>
> **DONE, 2026-10-23, TASK 3 - AND THE ENTRY STAYS OPEN, because what it is open
> ON has changed.** The case demand is out of the code. `lib/schgen/ir/validate.ts`'s
> `netNames` rule is **deleted** and `DRAWING_RULES` is ten rules **- WHICH WAS
> TRUE OF ROUND 0 ONLY AND IS NOT TRUE OF HEAD.** `ten` is replaced rather than
> annotated because a reader counting the list today gets a different number:
> fix round 1 RESTORED `netNames` with a narrowed predicate on the coordinator's
> reversal (*"The owner removed the CASING demand, not all net-name
> validation."*), so **`DRAWING_RULES` is ELEVEN rules at HEAD** - `[RAN,
> CONFIRMED]` 2026-10-24, counted off `lib/schgen/ir/validate.ts:236`:
> `netNames, partShapes, pinsDeclared, unitsPlaced, sheetsAndBlocks, renderings,
> singlePinNets, rails, pinSemantics, sheetFiles, mechanicalPads`, which is
> `tools/schgen/port-manifest.json:739`'s figure and the twelve ported rules less
> `bomFields`. The restore is recorded in a later bullet of this entry; the figure
> in THIS block was not corrected with it, and that is what is fixed here.
> `NET_NAME` in
> `lib/schgen/ir/types.ts` is `/^[^\u0000-\u001f]+$/` - non-empty, no control
> character - and no longer mentions case; the census helper this entry cited is
> deleted with the measurement it served; `tests/schgen/ir/validate.test.ts`'s V1
> and two assertions in ported test files go with the rule, the latter as declared
> `cuts` so both files stay byte-checked against the pedals source.
>
> **WHAT IT MEASURABLY BOUGHT, re-driven rather than asserted.** `[RAN]`
> `bun tools/schgen/board-sheets.ts`, before and after, same command, same
> machine, 2026-10-23:
>
> | | before | after |
> | --- | --- | --- |
> | boards producing a schematic | **0 of 11** | **0 of 11** |
> | `pt2399-core`'s refusals | **18** (17 net names + 1 single-pin net) | **1** (the single-pin net) |
> | each Pultec board's NET-NAME refusals | **13 to 27** | **0** |
> | each Pultec board's TOTAL refusals | **14 to 28**, per board **20, 14, 14, 14, 28** (**G259**, **G274** clause 2) | **1** (the undeclared switch pin) |
> | the five `transistor-preamp` boards | unchanged - ELK geometry, never net names | unchanged |
>
> **THE PULTEC ROW WAS ONE ROW READING `13 to 27` (net names + 1 undeclared pin)
> AND IS NOW TWO, because the parenthetical changed the UNIT without saying so**
> (false-greens mechanism 25). `13 to 27` counts net-name violations only; the
> per-board TOTALS are `20, 14, 14, 14, 28`, which is what **G259**'s scoreboard
> and **G274** clause 2 publish, and the two figures are reconcilable only by a
> reader who notices the shift. Both units are now stated, so neither has to be
> inferred.
>
> **SO THE OUTCOME IS "six boards now refuse on ONE problem each", NOT "six
> boards fixed"** - **and `six` is the 2026-10-23 reading, kept as a dated column:
> it is FIVE from 2026-10-24, because `pt2399-core` stopped refusing and
> generates (**G285**). The distinction is the one **G274** exists to protect: the
> census names the FIRST refusing problem per board, so a board with one problem
> left may still have another behind it. On the parity set the same deletion took
> `optical-compressor` from 14 drawing refusals to **0** and `pt2399-core` from 18
> to **1**, re-pinned in `tests/schgen/authoring-complete.test.ts`.
>
> **WHAT THE PUNCTUATION HALF OF THIS ENTRY TURNED OUT TO BE.** This entry's
> relax mechanism warned that *"nobody has checked what KiCad does with
> `Net-(U1-REF)` as a global label"*. Somebody has: **G277**. `kicad-cli` 10.0.5
> parses `Net-(C10-Pad1)` and `unconnected-(U1-CLK_O-Pad5)`, round-trips both
> byte-identical and renders both, and `quoteString` escapes nothing for them -
> **and the boundary census is zero**, so no board would draw such a label today
> anyway. **Punctuation needed no rule and none was written.**
>
> **WHAT REPLACED THE CASE HALF IS NOT NOTHING, and the reason is not the obvious
> one.** The same run drove six CONTROL arms: a tab is accepted **verbatim**, a
> newline fails at exit 3, and a **carriage return and a NUL both export at exit
> 0, draw a label, and come back as a DIFFERENT net name** (`RAWCR`, and `RAW`
> truncated). So *"a control character breaks a net name"* is false; the hazard is
> that two of them **silently rename the net**, and that is the reason `NET_NAME`
> still refuses the class.
>
> - **Found** 2026-10-23, Task 3, implementing the owner's decision above.
> - **Evidence** `[RAN]` the board census before and after, output in both
>   directions; `[RAN]` `SCHGEN_SOURCE=... bun test` green across the change;
>   `[READ]` `DRAWING_RULES` at HEAD. The control-arm and punctuation figures are
>   **RELAYED** from **G277**'s committed probe log and were not re-driven here.
> - **Verified** **CONFIRMED** for everything this writer changed and ran;
>   **RELAYED** for the `kicad-cli` measurements.
> - **Why it is STILL open** three things outlive the decision. **(1)** **FIVE**
>   boards still refuse, on one problem each - the five Pultec, which are Task 4's
>   and Task 5's ground. The figure here read `six` and is **replaced rather than
>   annotated**: `pt2399-core` was the sixth and generates as of 2026-10-24, which
>   Task 6's block at the end of this entry re-drives. **(2)** The
>   deletion of the WHOLE rule in round 0 relocated the control-character refusal for an
>   IR net name to emit time and took with it the refusal-count tripwire against a
>   generator renaming nets. **Both were closed in round 1 and the entry that held
>   them is deleted:** `netNames` is back in `lib/schgen/ir/validate.ts`, narrowed to
>   non-empty and control-character-free and refusing by name before any geometry; and
>   `tests/schgen/ir/net-name.test.ts` compares the model's net set against the IR's
>   over all 13 declared cases, which states this entry's surviving *"stated once and
>   is reversible"* concern directly rather than through a refusal count. That concern
>   was never about letter case, which is why it outlived his decision. **(3)** `partShapes` in the same file still demands
>   UPPER_SNAKE of part LABELS; his decision names net names and nothing here
>   extends it.
> - **What would settle it** **CRITERION, unchanged from the one his decision
>   installed and now half met: no circuit is refused for the CASE of a net name
>   (MET - re-drive the board census and read the refusals), and what KiCad does
>   with a label carrying parentheses and hyphens is measured rather than guessed
>   (MET - G277).** What remains is not this entry's: **G264** and the Pultec switch
>   pins for the **five** Pultec boards, which are Task 4's and Task 5's ground.
>   `six` stood here and is replaced rather than annotated, for the reason clause
>   (1) above gives.

> **THE CASE HALF OF THIS ENTRY'S CRITERION IS RE-DRIVEN AND MET BY READING, NOT BY COUNTING -
> 2026-10-24, TASK 6 OF THE NET-NAMES-AND-FLOATING-PINS PLAN.** The criterion above says *"no
> circuit is refused for the CASE of a net name (MET - re-drive the board census and read the
> refusals)"*, and it names the check rather than a number. `[RAN, CONFIRMED]`
> `SCHGEN_SOURCE=… bun tools/schgen/board-sheets.ts` at a clean tree and read all eleven refusal
> blocks in full: **not one of the eleven boards mentions a net name, a case, or `UPPER_SNAKE` in
> what refuses it.** The five Pultec boards name a switch pin; the five `transistor-preamp` boards
> name ELK geometry; `pt2399-core` names nothing, because it generates.
>
> **THE CONTROL, AND IT COULD HAVE ANSWERED DIFFERENTLY.** The five ELK refusals are not merely
> "still there" - they are the **same blocks at the same coordinates** as the readings taken before
> any of this plan's work, which is what rules out the net-name deletions having moved geometry
> somewhere nobody was looking. `transistor-preamp-lab` still refuses at
> `label BYPASS_JUMPED at (17.78, 3.81) overlaps label BYPASS_CAP at (12.7, 5.08)`, character for
> character what **G259**'s Task 24 amendment recorded on 2026-10-21; `-buffered` and `-staged`
> still touch `GND 0 at (31.75, 27.94)` against `VCC 1 at (31.75, 30.48)`; `-feedback` still
> branches `GND at (38.1, 44.45)` with no junction; `-loop` still overlaps `BUFFER_BASE at (29.21,
> 17.78)` with `BUFFER_EMITTER at (46.99, 19.05)`. **FIVE boards therefore act as a
> no-change control on a change that touched net naming repo-wide, across FOUR distinct refusal
> strings** - `-buffered` and `-staged` share one, which is what one expects of two boards whose
> `tp-stage` block is the same eight components.
>
> > **THE CITATION ABOVE WAS WRONG AND IS CORRECTED HERE, 2026-10-24, BY THE PLAN'S FINAL REVIEW.
> > The comparison holds - the reviewer re-drove all five strings and every one reproduces
> > character for character - but THREE OF THE FOUR BASELINES ARE NOT WHERE THIS BLOCK SAID THEY
> > ARE.** **G259**'s Task 24 amendment records coordinates for **`transistor-preamp-lab` only**;
> > the other four preamp boards appear in it as *"no declaration"*, because the nine declarations
> > landed later the same day. **Where each pre-plan baseline actually is, re-driven and confirmed
> > by the final reviewer and again by this writer:**
> >
> > | board | the pre-plan record |
> > | --- | --- |
> > | `-lab` | **G259**'s Task 24 amendment, as cited - correct |
> > | `-buffered`, `-staged` | **G263**, shape (1), `docs/known-gaps.md:2551` |
> > | `-feedback` | **G263**, shape (3), `docs/known-gaps.md:2585` |
> > | `-loop` | `tools/schgen/label-freedom/probe-run.log:399` - a COMMITTED probe log, and the ONLY pre-plan record of `BUFFER_BASE at (29.21, 17.78)` anywhere in this repository, in no register entry at all |
> >
> > **THIS IS FALSE-GREENS MECHANISM 27** - a check credited in the register with reach it does not
> > have - and the citation was written from where the writer expected the figures to be rather
> > than from where they are. **The result is sound and the paper trail was not.** A later agent
> > opening only the cited amendment would find four of the five boards marked *"no declaration"*,
> > no coordinates at all, and would be entitled to conclude the control was never driven - which
> > is how a sound result gets discarded. **Four** also stood where **FIVE** now stands above: four
> > is the count of distinct refusal STRINGS, five the count of BOARDS, and the unit was never said.
>
> **WHAT THIS DOES NOT DO, SAID BEFORE SOMEBODY INFERS IT.** It does not close this entry.
> `partShapes` in `lib/schgen/ir/validate.ts` still demands UPPER_SNAKE of part LABELS and the
> owner's decision names net names only, which is clause (3) above and is untouched.
>
> - **Found** 2026-10-24, Task 6, re-driving this entry's own named check.
> - **Evidence** `[RAN, CONFIRMED]` the committed census `tools/schgen/board-sheets.ts`, read in
>   full rather than summarised. `[READ]` the four pre-plan baselines named in the correction
>   block above: **G259**'s Task 24 amendment (`-lab` only), **G263** at `:2551` and `:2585`, and
>   `tools/schgen/label-freedom/probe-run.log:399`. **THIS BULLET ONCE CITED G259's Task 24
>   amendment ALONE for all four and that amendment cannot bear three of them**, which is the
>   correction above.
> - **Verified** **CONFIRMED** - this writer ran the census and read every refusal block, and
>   compared the four ELK coordinate strings against the committed earlier readings by eye,
>   character for character. **RELAYED, then CONFIRMED a second time:** the plan's final reviewer
>   re-drove all five strings independently and the 2026-10-24 fix dispatch located each baseline
>   in place before rewriting the citation.
> - **Why it is STILL open** clause (3) above, unchanged: the part-label casing demand.
> - **What would settle it** **unchanged, and Task 6 authored nothing.** The case half is MET by
>   this re-drive; the punctuation half is MET by **G277**; what is left is the part-label demand,
>   which needs the owner.

### G169 - OWNER DECISION, 2026-10-20: KiCad is a dependency, and no path may be unique to one machine

The owner, asked nothing and volunteering it:

> *"treat kicad as a dependency. But make sure there are no hardcoded paths
> unique to this machine. Paths should be configurable with sensible defaults"*

**This closes G119's open question**, which asked whether a vendored symbol's
bytes should be what a drawing reads so that a machine without KiCad could still
draw a wholly-vendored circuit. The answer is no: KiCad is a dependency, so the
consequence G119 recorded and flagged - *"a machine with no KiCad cannot draw at
all"* - is accepted rather than a cost to be engineered away. It is also what
`CLAUDE.md` already said (*"Treat KiCad the way you would a compiler: required,
and not something to engineer around"*), now confirmed by the owner directly
against a specific trade rather than inferred from a general sentence. **The
second half is new and is a requirement, not a confirmation.**

**What the second half binds, measured before the task that fixes it.** This
table is CORRECTED below (see "What Task 10b found that this table missed") -
it undercounted, and its row 7 misattributes a function to the wrong file:

| site | state |
| --- | --- |
| `make/board.mk:44` | `KICAD_CLI ?= /Applications/...`, exported - overridable, macOS-only default |
| `tools/pultec/schematic-sync.ts:92` | `DEFAULT_KICAD_CLI` behind `deps.kicadCli ?? …` - overridable, macOS-only default |
| `tests/circuits/kicad-round-trip.ts:31` | `process.env["KICAD_CLI"] ?? /Applications/...` |
| `tests/kicad/footprint-library.ts:28` | `process.env["KICAD_FOOTPRINTS"] ?? /Applications/...` |
| `tests/kicad/symbol-library-disk.ts:33` | `process.env["KICAD_SYMBOLS"] ?? /Applications/...` |
| `tests/guide/print-pdf.test.ts:30` | `process.env["HTML_TO_PDF"] ?? /Applications/Google Chrome...` |
| `lib/schgen/render/stock-symbols.ts` | **already correct**: `KICAD_SYMBOL_DIR`, then `dirname(KICAD_CLI)/../SharedSupport/symbols`, then `/usr/share/kicad/symbols` |

**So the defect is NOT that paths are unoverridable - every site but one takes
an override already.** It is three narrower things. (1) **The same macOS literal
is duplicated across five sites**, each with its own environment variable, so a
KiCad installed anywhere else needs several variables set and nothing tells a
reader which. (2) **Every default is macOS-only** except `stockSymbolDir()`,
which is the single place that already walks a candidate chain including a Linux
path - it is the pattern to generalise rather than a special case. (3) **The
symbol and footprint roots are written out by hand** instead of being derived
from one resolved install root, so they can disagree with the `kicad-cli` a run
actually uses.

- **Found** 2026-10-20. The owner's directive is verbatim above. The seven-site
  table is the controller's own measurement, by
  `grep -rn "/Applications/\|/Users/orion\|/opt/homebrew" --include="*.ts"
  --include="*.mk"` over the tree excluding `node_modules`, `.superpowers` and
  this file, then reading each hit's surrounding lines for an override.
- **Evidence** a check that could have failed: the grep returns **six** code
  sites plus prose, and reading each one shows five with an override and
  `tools/kicad/vendor-symbols.ts` carrying the path only in a doc comment
  (it takes the directory as an argument). Had any site hard-coded a path with
  no override, the table would say so.
- **Verified** CONFIRMED for the table and the counts, which this writer ran and
  read directly. The owner's words are quoted from the message that carried
  them.
- **Why it is open** the directive is recorded; the work it requires is not
  done. It is assigned to the task inserted after Task 10 and before Task 11,
  **deliberately before Task 11**, because Task 11 adds further `kicad-cli`
  call sites (`exportNetlist`, and gate 6's footprint resolution through
  `lib/kicad/libtable.ts`) and would otherwise widen the duplication this
  entry exists to remove. It also discharges **G121**'s point (b) - see below;
  **G121 itself is NOT deleted**, because this file's Task 4 record of
  `render/emit.kicad.test.ts` cites it by name for the `tsc`-error prediction
  it verified, and G117's own R10 ruling separately lists G121 among the
  entries that cite G117 - deleting it would leave both dangling. (a), its
  port-time-refusal clause, is still open and is Task 11's to pick up or not.

**WHAT TASK 10b (2026-10-20) FOUND THAT THIS TABLE MISSED, measured by
re-running the SAME grep this entry's "Evidence" line specifies.** It returns
**fourteen** hits outside `node_modules`, `.superpowers` and this file, not
"six code sites plus prose": the six in the table above, plus `make/board.mk:58`
(`HTML_TO_PDF ?= ...`, the same shape as `KICAD_CLI`'s line, four rows up in
the same file, simply not given its own row); plus FIVE lines of genuine prose
(`tools/guide/print-pdf.ts:57`'s advisory-message example,
`tools/kicad/vendor-symbols.ts:7`'s doc comment,
`circuits/pultec/physical/parts.ts:83,86`'s verification-command comment - two
lines - and `lib/kicad/lead-span-sources.ts:96`'s `DatasheetRef.documentId`, a
dated citation never compared to a resolved path by any test); plus TWO sites
this table does not mention AT ALL:

1. **`lib/kicad/netlist.ts:33`'s own `KICAD_CLI` definition** - the literal
   row 7 actually derives from. Row 7 names `lib/schgen/render/stock-symbols.ts`
   as "already correct," but `stockSymbolDir()` is defined in
   `lib/schgen/render/library.ts` (confirmed:
   `grep -n "stockSymbolDir" lib/schgen/render/*.ts` - four hits, one the
   `export function stockSymbolDir()` definition in `library.ts`, the other
   three a comment, an import and a call site, all in `stock-symbols.ts`,
   none a second definition), and it derives its
   first candidate from `KICAD_CLI`, imported from `lib/kicad/netlist.ts`. THAT
   file's own default - `process.env["KICAD_CLI"] ?? "/Applications/KiCad/..."`
   - is a bare macOS literal, not "already correct," and is the sixth of the
   "five sites" item (1) above counts for this one literal (`make/board.mk`,
   `schematic-sync.ts`, `kicad-round-trip.ts`, `netlist.ts`, plus
   `stockSymbolDir()`'s own derived-from-it candidate make five derivations of
   one fact, by this writer's recount - G121's "four TypeScript sites" already
   said as much and this entry's table simply left `netlist.ts` out of its row
   count).
2. **`lib/kicad/pin-pattern-sources.ts:23`'s `LIBRARY_ROOT`** - absent from
   this table entirely, and NOT prose: it is a live, hand-written macOS literal
   (`process.env["KICAD_FOOTPRINTS"] ?? "/Applications/..."`, independent of
   `tests/kicad/footprint-library.ts`'s own copy of the same expression) that
   feeds `PinPattern.source.file` for all thirteen recorded footprints, and
   `tests/kicad/pin-pattern.test.ts` asserts that field equal to
   `readFootprintPads()`'s own file path, built from the OTHER copy. The two
   copies happened to be textually identical, which is the only reason that
   assertion has ever passed - a resolver that fixed `footprint-library.ts`'s
   copy without this one would have made that test fail on any machine where
   the two literals stopped agreeing, which a platform-aware resolver is
   exactly the kind of change that would do.

**WHAT TASK 10b DID.** `lib/kicad/install.ts` is the one resolver clause (a)
asks for: `defaultKicadCli(platform)` is a per-platform candidate list (darwin:
the existing literal; linux: `/usr/bin/kicad-cli`, justified because
`stockSymbolDir()`'s own `/usr/share/kicad/symbols` fallback only makes sense if
`kicad-cli` is under `/usr` too; win32: `C:\Program Files\KiCad\10.0\bin\kicad-cli.exe`,
pinned to the major.minor `lib/kicad/symbols/PROVENANCE.md` vendors against,
**UNVERIFIED - no Windows machine exercised it**), and `defaultSymbolDir`/
`defaultFootprintDir` DERIVE the two library roots from a resolved cli path
rather than naming them separately. `tools/guide/browser-install.ts` is the same
pattern for `HTML_TO_PDF`'s Chrome literal, which `tests/guide/print-pdf.test.ts`
also carried outside any override. Six call sites now read through these
resolvers instead of carrying their own literal: `lib/kicad/netlist.ts`
(`KICAD_CLI` itself), `tests/circuits/kicad-round-trip.ts`,
`tools/pultec/schematic-sync.ts`, `tests/kicad/footprint-library.ts`,
`tests/kicad/symbol-library-disk.ts`, `lib/kicad/pin-pattern-sources.ts`, and
`tests/guide/print-pdf.test.ts`.

**`lib/schgen/render/library.ts`'s `stockSymbolDir()` is NOT edited** - it is a
ported file (`tools/schgen/port-manifest.json`'s `files`) and is not declared in
`diverged[]`, so R18 forbids touching it. It keeps its own two literal
candidates verbatim. This is clause (a)'s one remaining gap: on Linux,
`stockSymbolDir()` is now correct anyway, because its own second candidate,
`/usr/share/kicad/symbols`, equals `lib/kicad/install.ts`'s Linux default too -
but on Windows neither of its two candidates matches a Windows install, and it
cannot gain a third without declaring the ported file diverged, which is out of
this task's scope. `tests/kicad/install.test.ts`'s
`"library.ts's stockSymbolDir() agrees with lib/kicad/install.ts's resolver on
this machine"` is the test the brief asked for in clause (a)'s place - it
compares the two implementations' OUTPUT on whatever machine runs it (CONFIRMED
passing on this one; the perturbation below shows it failing loudly, not
silently, when `KICAD_CLI` is pointed somewhere the agreement cannot hold) -
and it is not, and cannot be, a Windows proof, because `stockSymbolDir()` would
simply throw there with no Windows candidate to disagree about.

**TWO PERTURBATIONS, both run, both restored.**

Clause (b): `KICAD_SYMBOL_DIR=/nonexistent-perturbation-dir bun -e '...stockSymbolDir()...'`
threw `KICAD_SYMBOL_DIR=/nonexistent-perturbation-dir does not exist` - names the
variable, as required.

Clause (a): with `KICAD_CLI=/tmp/fake-kicad-install/bin/kicad-cli`,
`defaultSymbolDir(KICAD_CLI)` returned `/tmp/fake-kicad-install/SharedSupport/symbols`
(a path that does not exist, returned WITHOUT complaint, by design - see this
file's module comment on why it never throws) while `stockSymbolDir()` for the
same `KICAD_CLI` threw `KiCad stock symbol directory not found; set
KICAD_SYMBOL_DIR. Tried: /tmp/fake-kicad-install/SharedSupport/symbols,
/usr/share/kicad/symbols` - the two implementations diverge in BEHAVIOUR (one
returns silently, one refuses) under a `KICAD_CLI` that cannot resolve either
candidate, and `tests/kicad/install.test.ts`'s cross-check test fails (loudly,
via `stockSymbolDir()`'s own throw) under exactly this perturbation, which is
what makes it a check that could fail rather than a tautology. Both environment
variables were process-local to each command; `git status --porcelain` was
clean before and after.

**THE CLAUSE-(c) GREP, RE-RUN AFTER THE FIX**, same pattern as "Found" above:
ten hits, not zero. Two are `lib/kicad/install.ts:94` and
`tools/guide/browser-install.ts:38` - the resolvers' OWN darwin candidates,
which is where clause (a) says a literal is now allowed to live: ONE place,
justified, not several unexplained ones. Two are `make/board.mk:44,58` - the
sanctioned Make-cannot-import-TypeScript carve-out this entry's own mechanism
named, now held to the resolver by `tests/kicad/install.test.ts`. One is
`tests/kicad/install.test.ts:57` - a test assertion pinning the darwin
candidate, which is verification, not duplication. The remaining five are the
prose this entry already expected (`print-pdf.ts`'s advisory text,
`vendor-symbols.ts`'s and `parts.ts`'s doc comments,
`lib/kicad/lead-span-sources.ts:96`'s `DatasheetRef.documentId` - a dated
citation of what was read FROM, like `PROVENANCE.md`, never compared to a
resolved path by any test: `grep -n documentId lib/kicad/lead-span.ts
tests/kicad/*.test.ts` shows it used only in error-message interpolation and a
`.not.toBe("")` length check). **So clause (c) does not come back LITERALLY
prose-only** - the resolvers and the Makefile are code, not documentation - but
every surviving code hit is now one of exactly three sanctioned, explained
kinds (the resolver's own single candidate, the Makefile's tested carve-out, or
a test pinning one of the two), down from fourteen unexplained-duplicate hits.
That is this entry's own three clauses refining what "prose-only" has to mean
once a resolver exists at all - a resolver cannot have zero literals in it - and
is recorded here as the deviation CLAUDE.md asks for rather than a silent
redefinition.

- **What would settle it** **CRITERION, three clauses - STATUS as of Task 10b.**
  (a) **MET for every site except `lib/schgen/render/library.ts`'s
  `stockSymbolDir()` on Windows**, which cannot be fixed without declaring that
  ported file diverged (out of scope here); checked by
  `tests/kicad/install.test.ts`, which fails loudly rather than silently when
  it does not hold (demonstrated above). (b) **MET**: `lib/kicad/install.ts`
  and `tools/guide/browser-install.ts` are candidate lists covering macOS,
  Linux and Windows (the linux candidates are justified from this repository's
  own prior fallback literal; the win32 candidates are UNVERIFIED - no Windows
  machine exercised them, recorded here rather than silently assumed), and a
  failure to resolve an unrecognised platform refuses naming the variable
  (`tests/kicad/install.test.ts`'s two "refuses an unrecognised platform" tests).
  (c) **MET IN SUBSTANCE, refined in wording** - see the grep breakdown above.
  **MECHANISM, as implemented**: `lib/kicad/install.ts` and
  `tools/guide/browser-install.ts`, per-platform candidate lists, non-throwing
  at import time (several production modules - `lib/stripboard/board.ts` among
  them - reach `lib/kicad/pin-pattern-sources.ts` unconditionally, so a resolver
  used at module scope must not throw merely because KiCad is absent; the
  existing point-of-use refusals, unchanged, are what still throw and name the
  variable). `make/board.mk` keeps its `?=`/`export` shape exactly as this
  entry's mechanism said, checked against the resolver by
  `tests/kicad/install.test.ts` rather than shared.

### G183 - `elkjs`'s documented node entry point cannot construct an `ELK` under Bun, in every version from 0.9.3 to 0.12.0, and the reason is that Bun defines a global `self`

**THE FIRST RUNTIME DEPENDENCY THIS REPOSITORY HAS ADDED SINCE `eecircuit-engine`**, so what it is
and what it costs are recorded rather than left in `package.json`.

**WHAT WAS PINNED, AND WHY NOT THE LATEST.** `elkjs@0.9.3`, exactly (`bun add elkjs@0.9.3
--exact`). It is one of the two versions **G94** reproduced its crash on (*"elkjs 0.7.1 and 0.9.3
both raise"*), so Task 14's reproduction and G94's measurement are about the same build.
**The cost of that choice: 0.10.0, 0.10.1, 0.10.2, 0.11.0, 0.11.1 and 0.12.0 exist and none of
them has been evaluated here.** **Transitive cost: zero packages** - `elkjs` declares no runtime
dependencies, in 0.9.3 and in 0.12.0 alike. **On-disk cost: 7.7 MB in 12 files**, almost all of it
the GWT-compiled `lib/elk-worker.js` and `lib/elk-worker.min.js`. Licence **EPL-2.0**.

**STEP 1's PREMISE CHECK, AND IT FOUND NOTHING WRONG, WHICH IS WHY IT IS HERE.**
`elkjs@0.9.3` **does** ship `lib/elk-api.d.ts`, plus `lib/main.d.ts`, `lib/elk.bundled.d.ts` and
`lib/elk-worker.d.ts`, and `package.json` declares `"types": "lib/main"`. So no
`lib/schgen/elk/elkjs.d.ts` was written and no declaration file for an untyped dependency exists.
**And there is NO synchronous layout entry point**: the `ELK` interface's five members are
`layout`, `knownLayoutAlgorithms`, `knownLayoutOptions`, `knownLayoutCategories` and
`terminateWorker`, and every one but the last returns a `Promise`. `lib/elk-worker.min.js` exports
only its `FakeWorker` class. **So plan decision D2's premise holds and there is no deviation to
record** - which is the half of a premise check that gets forgotten.

**THE DEFECT.** `require("elkjs")` -> `lib/main.js` asks `lib/elk-worker.min.js` for its
`FakeWorker`, and that file chooses what to be with:

```js
if(typeof document===Yxe&&typeof self!==Yxe){var i=new h(self);self.onmessage=i.saveDispatch}
else if(typeof module!==Yxe&&module.exports){...module.exports={'default':j,Worker:j}}
```

(`Yxe` is `'undefined'`.) **Under Bun `typeof self` is `"object"` and `typeof document` is
`"undefined"`**, so the first branch wins: the module installs itself as a web worker, never
exports its class, and `main.js` then throws

```
TypeError: undefined is not a constructor (evaluating 'new _Worker(url)')
```

Importing that file directly also hangs, because it registers `self.onmessage` and runs
`gwtOnLoad`. **The branch is byte-identical in 0.9.3, 0.10.0, 0.11.0 and 0.12.0**, so no upgrade
fixes it.

**WHAT IS DONE INSTEAD, and it is `elkjs`'s own documented path rather than a workaround on the
library's internals.** `tools/schgen/elk/layout.ts` imports `ELK` from `elkjs/lib/elk-api.js` and
passes `workerUrl` plus a `workerFactory` that builds Bun's native `Worker`. Inside a real worker
`self` IS a worker scope, so the first branch above is the CORRECT one and the library works as
designed. The URL comes from `import.meta.resolve("elkjs/lib/elk-worker.min.js")` - owner ruling
**G169**: no path may be unique to one machine.

**No global is patched.** Deleting `globalThis.self` around the import would also work and was not
taken: it mutates a global for the lifetime of a module load, and a second library testing `self`
during that window would see the wrong answer.

- **Found** 2026-10-20, Task 12, Step 1, on the first attempt to construct an `ELK`.
- **Evidence** the four version tarballs' `lib/elk-worker.min.js`, each grepped for the branch and
  each identical; the `TypeError` above, run; `typeof self === "object"` printed under
  `bun run`; and the `ELK` interface read in `lib/elk-api.d.ts`. A check that could have failed:
  `tests/schgen/elk/layout.elk.test.ts`'s first test reads the installed package's own
  `version` and compares it against `ELK_BACKEND`, so the pinned version and the string a refusal
  prints cannot drift; and 25 further tests in that directory lay out real graphs through the
  worker, which fail outright if the construction regresses.
- **Verified** CONFIRMED - this writer ran every measurement above.
- **Why it is open** it is a defect in a dependency and in Bun's globals, neither of which this
  repository fixes. It is recorded because the fix is non-obvious, because the obvious upgrade does
  not help, and because a future `bun` or `elkjs` release could change it in either direction.
- **What would settle it** **CRITERION: an `ELK` constructs and lays a graph out under the
  repository's own runtime, and the construction is checked by a test that fails when it stops
  working.** That is met today. What is NOT settled is whether the pinned version is the right one:
  **MECHANISM, untried:** run the four later versions against `tests/schgen/elk/` and against
  **G94**'s three arms, which is Task 14's or Task 17's measurement and not this task's - and
  **a version bump is a change to a measured baseline, not a maintenance chore.**

### G207 - BOTH PACKINGS MEASURED, SIDE BY SIDE, WITH NO PREFERENCE EXPRESSED - and the first thing the numbers say is that no packing changes how much ink is on the page

**G165**'s criterion (b) - *"a sheet whose frames use a small fraction of the declared paper is
either reported or packed better"* - **deliberately refuses to let an implementer decide what
"better packing" means**, because *"better" there is an acceptance criterion for an artifact an
agent produces*. That refusal binds Task 15. So: a second packer exists, both are measured, and
**the comparison stands undecided.**

`[RAN]` `packFramesWithElk` against `packFrames`, over the two sheets of the ported `mini` design
and over a probe of the five `transistor-preamp` blocks that draw:

| sheet | packer | extent (mm) | aspect | usable aspect | page use | extent fill | inter-frame span |
| --- | --- | --- | --- | --- | --- | --- | --- |
| `mini/power` A4, 4 frames | shelf | 185.42 x 38.10 | 4.87 | 1.85 | 17.8 % | 78.4 % | - (0 edges) |
| | elk | 109.22 x 71.12 | 1.54 | 1.85 | 19.5 % | 71.3 % | - (0 edges) |
| `mini/signal` A3, 7 frames | shelf | 358.14 x 55.88 | 6.41 | 1.69 | 21.7 % | 56.4 % | 820.42 mm / 8 edges |
| | elk | 245.11 x 127.00 | 1.93 | 1.69 | 33.8 % | 36.3 % | 656.59 mm / 8 edges |
| tp probe A3, 5 frames | shelf | 248.92 x 40.64 | 6.13 | 1.69 | 11.0 % | 91.4 % | 305.44 mm / 4 edges |
| | elk | 203.20 x 81.28 | 2.50 | 1.69 | 17.9 % | 56.0 % | 248.28 mm / 4 edges |

**THE INK IS IDENTICAL AND NO PACKING CAN CHANGE IT.** Frame area over usable area is 13.9 %,
12.3 % and 10.0 % on the three, **the same for both packers**, because `frameSize` is a property of
the blocks. **So G165's complaint that *"the page is mostly empty"* is only partly a packing
question**: the content occupies a tenth to a seventh of the usable area whatever is done with it,
and what a packer moves is the SHAPE of the region it occupies, the fraction of the page that
region spans, and the distance between connected frames.

**WHAT THE ELK PACKER IS PACKING TO.** The aspect ratio it is given is the paper's own usable area
(`elk.aspectRatio`), the spacings and the padding are `pack.ts`'s own `GAP`, `MARGIN` and
`TITLE_BLOCK`, and `elk.layered.wrapping.strategy = MULTI_EDGE` is what makes `layered` honour an
aspect ratio at all. **Why the unconstrained wrapping strategy is this writer's stated rule and not
a reviewed one**: a wrapped edge normally costs a long connector, and here an inter-frame edge is
**drawn as nothing** (**G208**), so a cut costs no ink and `SINGLE_EDGE`'s restriction would
constrain the wrap for a cost this drawing does not pay. A later reader may dispute it.

**THE TWO PAGES WERE LOOKED AT, and this paragraph is an OBSERVATION FOR THE RECORD and NOT AN
ACCEPTANCE** - §3.3 gives these measures no threshold and G165's criterion (b) is the owner's. Both
`mini` signal pages were exported with `kicad-cli` at 150 dpi and read. The shelf page is one row of
seven frames across the top fifth of an A3, read strictly left to right, input connector first and
output connector last, with four-fifths of the page blank. The ELK page is three bands cascading
down and right: the two frames with no inter-frame edge at all (the spare op-amp channel and the
op-amp supply) are pushed into the leftmost layer, **ahead of the input connector**, and the
crystal sits above the output connector rather than beside it. **This writer would rather read the
shelf page**, for a reason that is about reading order rather than area: a schematic sheet read as a
single left-to-right row needs no decision about where to look next, and the ELK page's first
column is two blocks that connect to nothing. **That is a preference, it is recorded as one, and it
is the owner's to accept or reject** - the brief for this task says in terms that a preference found
here *is the finding*.

- **Found** 2026-10-20, Task 15, Step 6.
- **Evidence** the table, computed by `packingMeasures` over both packings of each content list; two
  PDFs exported through `kicad-cli sch export pdf --theme schgen`, converted with
  `pdftoppm -r 150 -png` and read with the Read tool. A check that could have failed:
  `tests/schgen/elk/sheet-graph.test.ts`'s *"BOTH packings are measured and NEITHER is preferred
  here"* asserts the two extents DIFFER and the two ink figures AGREE, so a packer that silently
  returned the other's positions would fail it.
- **Verified** CONFIRMED - this writer ran both packers, exported, converted and read both pages.
**ROUND 2: THE ELK PACKING IS IN PRODUCTION WHILE THE QUESTION IS OPEN, AND THAT BELONGS IN THIS
ENTRY RATHER THAN ONLY IN A REPORT.** `generate` runs `sheetPackPrePass` -> `packSheet`, and the
selection rule - stated once, in `tools/schgen/elk/sheet-layout.ts`, and mandated by Task 15's
brief - sends any sheet with an inter-frame edge to ELK. **So `mini`'s signal sheet now emits as
the ELK page: the page this entry records a preference against.** That is not a rule violation -
the brief required the mechanical selection - but *"the shipped page changed shape to the one the
writer would rather not read, and nobody has ruled on (b)"* is exactly the state this entry
exists to carry, and round 1 left it in a report that `.superpowers/` gitignores.

- **Why it is open** G165's criterion (b) is unanswered and this entry does not answer it. It adds
  the numbers the decision needs and one reader's preference, both of which were missing. **And
  the decision now has a shipped artifact riding on it.**
- **What would settle it** **an OWNER DECISION**, which is what G165 says. The numbers above are
  what there is to decide on. **If the answer is "report it rather than pack it better", the
  change is one line in `packSheet` and the ELK packer stays as a measured alternative.**

### G217 - the readability-baseline registry ships EMPTY and no agent may fill it, and the twelve-field shape departs TWICE - one departure the spec predicted and one it did not

`schematic/readability-baselines.json` holds `"baselines": []` and seven design notes.
`grantedBy` is a whitelist of one - `owner` - and `lib/schgen/readability/baseline-read.ts` refuses
anything else by name, citing `CLAUDE.md`'s invariant: **an agent that could enter its own drawing's
numbers as the reference would be authoring the criterion outright**, which is the failure that file
describes as an agent building the intent from the artifact it had already produced and then
checking the artifact against it.

**THE EMPTY LIST IS THE CORRECT STATE AND NOT AN UNFINISHED ONE.** §3.3's acceptance table: a
circuit generated for the first time *"reports the measures with no pass or fail"*, and every
drawing this repository has produced is a first generation. **One refusal of
`tools/stripboard/approvals.ts` is therefore deliberately NOT carried across**: that loader refuses
an empty `approvals` list - *"a registry that approves nothing is a file that looks like governance
and governs nothing"* - which is right THERE, because an empty approvals file means the gate it
feeds can never open. The protection here is instead that **every consumer prints the count it
read**: `tools/schgen/verify.ts` puts `schematic/readability-baselines.json 0 baseline(s)` on every
`GateResult`, so a reader is told zero rather than left to assume there were some.

**DEPARTURE ONE, WHICH SPEC §3.3 PREDICTED:** *"an approval admits one termination, whereas a
baseline carries four measured numbers"*, so `admits` becomes `measures`. It carries **five**
numbers and not four, because §3.3's table reads *"bends: count, and per edge"* - one measure in two
units - and the loader refuses a sixth by name, since §3.3 refuses a composite score and an extra
figure recorded beside the four is how a composite arrives without anybody deciding to adopt one.

**DEPARTURE TWO, WHICH IT DID NOT PREDICT, AND IT COSTS SOMETHING.** An approval's `board` becomes
`circuit` AND `block`, because a baseline is per block and a block id is unique only within a
circuit. The twelfth field that makes room for the second of those is **`renderedFrom`, which is
deleted.** That field is load-bearing in the approvals registry: it is where *"WHAT HE LOOKED AT WAS
THE PICTURE AND NOT THESE BYTES"* is said in prose a reader can judge, with the picture-to-bytes
link recorded as an agent's claim rather than collapsed into a path that would imply he inspected
the bytes (**G27**(2)). **A baseline has nowhere to say it.** What he was shown has to go in `why`
or `note`, and no field obliges anyone to say it at all.

**THREE RESIDUALS, each stated here rather than discovered later.**

1. **`compareMeasures` has no production exercise, and that follows from the registry being empty.**
   Every lookup is `absent`, so nothing in the pipeline ever builds a comparison; the
   `comparable-hash-moved` arm and the four rows are driven by
   `tests/schgen/readability/baseline.test.ts` and by nothing else. That is a consequence of *no
   agent may populate it*, not a wiring defect, and it will stop being true the first time he grants
   one.
2. **`consultedBy` is unexercised for the same reason.** The approvals loader proves each cited
   consumer exists and `tests/stripboard/approvals.test.ts` proves it reaches the loader; here there
   is no entry to check, so the clause is code no record has driven.
3. **A change in the EDGE COUNT alone is invisible to `compareMeasures`.** Its four rows are §3.3's
   four measures, and `bendsPerEdge` is not a fifth row - the same bends spread over more or fewer
   polylines moves `renderMeasures`'s second number and no row of the comparison.

**AND THE LIMIT THE APPROVALS CHANNEL ALREADY RECORDS IS CARRIED, NOT PAPERED OVER: no file can
prove the owner said anything** (**G27**). The three readings refuse a record that quotes nothing, a
quote in the narrator's voice, and a quote in which nobody is speaking - **the same code**, now in
`lib/owner-words.ts` and called by both loaders - and **a fabricated plausible sentence passes all
three.** What the design buys instead is scope and visibility.

**ONE NARROWING RELATIVE TO THE APPROVALS LOADER, deliberate:** the SELECTION shape
(*"low-cut: part-walk-s1"*) is **not admitted here.** It was added to the approvals registry on
2026-10-17 by a controller ruling **after the voice reading refused a real reply of his**; no
equivalent case has arisen for a baseline, so admitting it would be widening an admission on no
evidence. The refusal nonetheless CALLS `isSelectionFor` and reports whether the quote would have
passed it, so the cost of the narrowing is measured rather than assumed.

- **Found** 2026-10-20, Task 16, Steps 3 and 5.
- **Evidence** `tests/schgen/readability/baseline.test.ts`, which drives a well-formed entry through
  the loader FIRST - a loader that threw on everything would satisfy every refusal - and then each
  refusal in turn. Three perturbations, applied and restored: dropping the `grantedBy` whitelist,
  the voice reading and the narration sweep each turn a named test red (P5, P6, P7). The two
  departures are read off `BASELINE_ENTRY_KEYS` against `APPROVAL_ENTRY_KEYS`, both in the tree.
- **Verified** CONFIRMED - this writer wrote both, ran the tests and drove the perturbations.
- **Why it is open** residual 2 in particular: a clause no record has driven is a clause whose first
  real use is its first test. And the `renderedFrom` loss is a real reduction in what a baseline can
  be held to.
- **What would settle it** **CRITERION for the `renderedFrom` loss: a reader of a granted baseline
  can tell what the owner actually looked at, and whether the link from that to the hashed bytes is
  a measurement or an agent's inference.** **MECHANISM, untried:** a thirteenth field, which would
  take this registry's shape off `render-approvals.json`'s twelve - so the alternative mechanism,
  also untried, is to require it in `why` and have the loader refuse a `why` that does not say what
  was shown. **The criterion is the settlement; neither mechanism has been tried.** For residuals 1
  and 2, **an owner decision is what settles them**, because both end the moment he grants a
  baseline - and nobody is to ask him for one unprompted.

### G225 - THE GENERATION PATH's REFUSAL SURFACE WIDENED INSIDE REPORT RENDERING: `generate` can now fail for a MEASUREMENT reason, attributed to the report rather than to a gate

`buildReport` calls `sheetMeasuresOf(d)` for every drawing (`lib/schgen/report.ts`), and
`sheetMeasuresOf` **throws** when `canonicalTopology` refuses the sheet's wires
(`lib/schgen/readability/measures.ts`): *"sheet `<id>`: the canonical topology of its wires was
refused (`<n>` ambiguous overlap(s)), so its four measures would be taken over a geometry with more
than one reading. It is refused rather than measured on one of them."* `buildReport` is called from
`generatedFiles`, which is called from `generate`. **So the path `generate` -> `generatedFiles` ->
`buildReport` -> `sheetMeasuresOf` can now refuse a generation for a reason that is a MEASUREMENT,
inside report rendering, and the message a user sees is attributed to the report rather than to any
gate.**

**THE REFUSAL ITSELF IS RIGHT AND IS NOT THE QUESTION.** Spec §1.4 revision 4 clause d is *refuse
rather than repair*: an ambiguous overlap has more than one reading and measuring one of them would
publish a number nobody can reproduce. **The question is whether its ATTRIBUTION is right** - a
geometry a generator will not certify arguably belongs to a geometric guard that says so as a gate,
not to the renderer of a diagnostics section - and that is an owner-visible design question rather
than a fix. **Nothing here moves or softens the throw.**

**REACHABILITY ON A REAL TEMPLATE-DRAWN SHEET IS NOT ESTABLISHED, which is why this is a recorded
observation rather than a defect.** `[RELAYED]` The Task 16 review DROVE the throw, with a
constructed cross-net collinear partial overlap, and got exactly the message above. It constructed
the case; nobody has produced one from a template. The two halves of why that is unresolved:

- An **ELK** block's wires are already canonicalised before they leave `adaptElkLayoutReported`
  (`lib/schgen/elk/adapt.ts`'s `pre` pass), and a block whose route is ambiguous is refused THERE,
  as an `invalidGeometry` mismatch naming the block - so an ELK sheet cannot carry an ambiguity into
  `sheetMeasuresOf`.
- A **template-drawn** block's wires are not canonicalised anywhere, and **G212** records that
  sheet-level geometry is not fully guarded: not one whole-sheet guard checks containment in a
  reference box, and the guards that do exist check pairwise straddling and clearance rather than
  collinear overlap across nets. **So nothing in the tree establishes that a template cannot draw
  the shape the review constructed.**

- **Found** 2026-10-20, by the Task 16 review; written up in fix round 1 under the review's
  instruction to record rather than change.
- **Evidence** the call chain read directly (`generatedFiles` line `add("RENDER-REPORT.md",
  renderReport(buildReport(...)))`, `buildReport`'s `drawings.map`, `sheetMeasuresOf`'s `if (!t.ok)
  throw`), and the review's own probe quoted above. **A check that could have failed:** the ELK half
  is a claim that could be false and was checked - `adapt.ts` returns `invalidGeometry` on
  `!pre.ok`, so the ambiguity is caught before a drawing exists, which is why the live corpus does
  not hit this throw.
- **Verified** CONFIRMED for the call chain and for the ELK pre-pass refusal - this writer read
  all four modules. **RELAYED for the probe**: the review constructed and ran it; this writer did
  not reproduce it.
- **Why it is open** because the attribution is a decision nobody has taken, and because a
  generation that fails inside RENDER-REPORT rendering reads, to whoever runs it, as a reporting
  bug rather than as a refusal about their drawing.
- **What would settle it** **CRITERION: a sheet whose wire topology has more than one reading is
  refused by something whose name says it is checking the geometry, and the message says which
  sheet and which overlap.** The second clause is already met; the first is not. **MECHANISMS, both
  untried:** canonicalise a template-drawn block's wires where an ELK block's are canonicalised, so
  the refusal lands on the block that drew it; or add the check to the whole-sheet guard
  neighbourhood (`assertSheetSafe`) and let `sheetMeasuresOf` assume a topology already proven
  unambiguous. **An owner decision about attribution is the other way this settles**, and it is not
  to be asked for unprompted.

### G245 - OWNER DECISION: the BOM requirement is a property of the CONSUMER of an artifact, so the drawing path stopped asking - and `transistor-preamp`'s blocker MOVED rather than cleared

**THE OWNER'S WORDS, VERBATIM, AND THEY ARE THE CRITERION.** He asked first:

> *"why does a schematic need bom-level specificity?"*

and then, when the answer came back that it does not:

> *"the gate you describe \*is\* important for pcb layout intended for outsourced
> manufacture-but a fully specified BOM isn't needed for schematics, stripboard
> layout, and, in many cases, tht pcbs."*

So: **the BOM requirement is a property of the CONSUMER of an artifact rather
than of the circuit.** It binds when a part has to be sourced and placed by
somebody else. **A schematic is never that artifact** - it is upstream of every
one of those decisions. **A stripboard layout built by hand is not either**, and
**a through-hole board the owner stuffs himself usually is not** - those are the
three cases he excluded, by name.

**WHAT WAS WRONG, AND WHERE.** `lib/schgen/ir/validate-parts.ts`'s `bomFields`
requires `Manufacturer`, `MPN`, `Supplier` and `SupplierPart` non-empty on every
part whose `refPrefix` is not `TP`, `H` or `FID`. `lib/schgen/ir/validate.ts`
had it in `validateCircuit`'s single `RULES` list, and
`tools/schgen/generate.ts` calls `validateCircuit` and throws on any problem
before it emits anything. **So four purchasing fields per part gated the
emission of a drawing**, and for one circuit that was the ONLY thing gating it:
`[RAN]` `bun tools/schgen/gate-census.ts` before the change reported
`transistor-preamp` at **101** gate-1 problems - 1 header and **100**
`bomFields` - with nothing else wrong with the circuit.

**THE FIX IS A COMPOSITION AND NOT A RULE CHANGE.** `validateCircuit` now runs
`DRAWING_RULES`, the eleven rules a drawing depends on; a new `validateSourcing`
runs `SOURCING_RULES`, which is `[bomFields]`. **`bomFields` itself is
untouched** - `validate-parts.ts` is still in the port's `files[]` and still
byte-checked, the four keys and `BOM_EXEMPT_PREFIXES` are unchanged, and no
flag, mode or widened exemption relaxes it in place. The split is a **declared
divergence** from the port (`tools/schgen/port-manifest.json`, `Task 20`, with
the upstream `sourceSha`), because a `cuts` entry is deletion-only and could not
carry the half of the ruling that has to survive: the consumer the rule still
binds for.

**WHY THE EARLIER DECISION DID NOT CATCH THIS, WHICH IS THE BETTER LESSON.**
`lib/schgen/authoring.ts`'s `BomSource` comment is an honest, well-reasoned
decision - **G149** - that weighed four options: declaring the fields per
component, blanking them with no declaration, widening `BOM_EXEMPT_PREFIXES`,
and writing plausible manufacturers and supplier part numbers. **All four accept
that a purchasing rule gates a drawing.** The option the owner's question raises
- that the gate is in the wrong PLACE - was not among them, and the plausible
reason is structural: `validate-parts.ts` is port-managed and its header says
*"Edit the pedals source and re-run the port rather than hand-editing this
file"*, so changing the rule was outside the frame the decision was made in.
**A port's edit rule can quietly bound what a decision is allowed to consider**,
and that is worth more than the fix.

**THE PORT'S EDIT RULE REINFORCED THE FRAME; IT DID NOT CAUSE IT. THE CAUSE IS
UPSTREAM OF IT, AND IT IS THE BRIEF** - controller ruling **R69**, which accepts
this diagnosis over its own and asks for the attribution recorded against the
brief rather than against the implementer who followed it. `[RAN]`
`docs/superpowers/plans/2026-10-19-schematic-authoring-m1.md`, Task 9 Step 4,
verbatim: *"**`BomFields` has no source in this model**: `BOM_EXEMPT_PREFIXES`
covers `TP`/`H`/`FID` and nothing else, so **either the authoring file declares
them or `bomFields` refuses** - do not default them to empty strings and do not
widen the exemption list silently. Decide, implement, and record which."*

Both branches of that *"either … or"* are about what the CIRCUIT supplies, and
the two things it forbids by name are the two ways of making the rule stop
asking. **So the move space was enumerated, the fifth option was not in it, and
an implementer obeying the brief exactly COULD NOT REACH *"the gate is in the
wrong place"* without stepping outside its instructions.** That brief is the
controller's, and R69 records the correction as landing there.

**THE GENERALISABLE FORM, in the ruling's own terms: a brief that offers a binary
and forbids the alternatives cannot be escaped by an obedient implementer.** The
more precisely a brief enumerates the options, the more completely it forecloses
the one nobody thought of - and an implementer following it faithfully will
produce the best of the LISTED answers and **never signal that the list was
wrong**. That is a cost of a well-specified brief rather than a defect in one,
and it is the inverse of the usual failure: here the instructions were good
enough to be followed exactly, and being followed exactly is what hid the
option.

**THE MECHANISM IS THE CONTROLLER'S AND IT IS UNTRIED, SO IT IS MARKED AS SUCH
AT ITS AUTHOR'S INSISTENCE: a brief that enumerates options should say what
QUESTION the options answer**, so an implementer can report that the question is
wrong rather than only choosing among answers. **There is no evidence that
works.** It asks an implementer to challenge its own brief, which is the
class of remedy this branch has watched fail: **a discipline stated, accepted,
and then broken by the author who had just stated it.** `[RAN]` three citations,
each from the entry itself rather than characterised: **G235** records that the
implementer put a pattern in a hand-back message and did not write it down *"one
message after writing G234, the entry about exactly that failure"*; **G236**
counts *"three instances in one task - four, counting the one inside the test
written to fix this third"*; **G237**'s own title is *"THE PATTERN THAT SURVIVED
FIVE ROUNDS OF FIXING"*. **Untried, and weak for a known reason** rather than
untried and promising.

**THE MEASUREMENT, PER CIRCUIT.** `[RAN]` a scratch script over
`circuitSpecFrom` + `buildCircuit`, calling both compositions:

| circuit | DRAWING problems (`validateCircuit`) | the classes | SOURCING problems (`validateSourcing`) |
| --- | --- | --- | --- |
| `opamp-buffer` | **3** | 3 `pinsDeclared` (**G151**) | **36** |
| `optical-compressor` | **14** | 14 `netNames` (**G150**) | **148** |
| `pt2399-core` | **18** | 17 `netNames`; 1 `singlePinNets` (**G159**) | **96** |
| `transistor-preamp` | **0** | - | **100** |

`[RAN]` `bun tools/schgen/gate-census.ts` after the change agrees, off by the
one `header` line each as **G178** explains: **4 / 15 / 19** for the first three.
The sourcing figures are **the same 36 / 148 / 96 / 100** the register and
`tests/schgen/authoring-complete.test.ts` carried as `bomFields` counts before
the split, which is the check that the rule still runs on all four circuits.

**AND THIS IS EXACTLY THE FIGURE G178's MECHANISM PREDICTED, BY A ROUTE IT DID
NOT CONSIDER.** That entry's untried mechanism was *"a `bom` entry in
`ComponentOverride` (or a per-circuit BOM beside the authoring declaration)
would drop the remaining refusals to **3 / 14 / 18 / 0**"*. Task 20 supplied no
BOM data at all and the drawing refusals are **3 / 14 / 18 / 0**. The entry also
said *"that would NOT by itself satisfy the criterion"*, and it was right -
see the next paragraph.

**WHAT THE TWO ROUTES AGREEING ACTUALLY ESTABLISHES, and it is evidence FOR the
owner's criterion that nobody set out to produce** (controller ruling, Task 20
review). **G178** predicted those four numbers for a route that SUPPLIES the
purchasing data; Task 20 reached them by a route that supplies none and asks for
none. Two independently-written predictions landing on one figure means **the BOM
demand was ORTHOGONAL to every other rule in the set** - not one of the 380
purchasing refusals was entangled with a net name, a no-connect or a single-pin
net, so satisfying the demand and withdrawing it are indistinguishable in the
arithmetic. **A purchasing requirement that shares nothing with any rule a
drawing depends on is a requirement a drawing does not depend on.** That is the
criterion restated as a measurement, and it is stronger than the argument that
preceded it because the figure was published before this task existed.

**GATE 8's FIRST RUN AGAINST A GENERATED DRAWING IS STILL NOT REACHABLE, AND
THE BLOCKER MOVED RATHER THAN CLEARING. THIS IS THE RESULT WORTH READING.**
`[RAN]` a scratch probe that builds each parity design exactly as
`tools/schgen/gate-census.ts`'s `parityDesign` does and calls `generate` with
`initLock: true` into a `mkdtemp` directory (the committed census forces
`initLock: false`, so it cannot get past the reference lock):

| circuit | where `generate` refuses now |
| --- | --- |
| `opamp-buffer` | validation: `part U1: pin 5 (+) is neither on a net nor declared not connected`, and two more |
| `optical-compressor` | validation: 14 net names, `"+9V_PROTECTED"` first |
| `pt2399-core` | validation: 17 net names and the one single-pin net, `"+5V"` first |
| `transistor-preamp` | **validates clean and refuses at LAYOUT**: `block tp-leg-emitter-bypass: ... JP5#1 (Jumper:Jumper_2_Open): no place for its Reference and Value` |

So for `transistor-preamp` the wall is now **one defect** - the field-placement
refusal **G232** records and **G238**'s block table already measured - instead
of four classes of authoring work. **Nothing here attempted it**: ruling R46
reserves **G232** as an owner-visible scope decision, and the brief for this
task says to report this rather than pursue it. **Gate 8 was NOT run**; the
reachability answer above is read off `generate`'s own refusal, which is the
thing that has to stop happening first.

**COLLATERAL DAMAGE FROM A CORRECT FIX: THE CENSUS BECAME LESS INFORMATIVE FOR
THE ONE CIRCUIT THIS CHANGE UNBLOCKED. PARKED UNDER RULING R68, AND IT IS
G235's PATTERN EXACTLY.** That entry names *a change whose PRIMARY effect is
correct and whose COLLATERAL effect is wrong, so a reviewer checking the changed
behaviour passes it* - and the changed behaviour here is right by every check
that was run.

**BEFORE this change**, `transistor-preamp`'s gate-1 census row reported **the
circuit's own validation refusal**: 1 header and 100 `bomFields`. **AFTER it**,
the row reports
`1 other: <tmpdir>/refs.lock.json not found; run pnpm schgen generate --init transistor-preamp.design.ts to create it`
- **a HARNESS artifact**, because `runGates` forces `initLock: false` so the
generation only reads and the reference lock the circuit needs is never created.
Two consequences, and the first is the dangerous one.

**THE ROW MUST NOT BE READ AS THE CIRCUIT'S STATE.** A reader comparing censuses
across this commit sees `transistor-preamp`'s gate-1 refusal **move from 101 to
1 rather than disappear**, and the obvious reading of a surviving refusal is that
the fix did not work. It did: the circuit has **0** `validateCircuit` problems,
which the probe table above drives directly and which
`tests/schgen/authoring-complete.test.ts` pins. **What the row now measures is
the census's own `initLock` choice**, and nothing in the row says so - which is
why it is said here and in `tools/schgen/gate-census.ts`'s header.

**AND THAT LINE IS NOW NON-DETERMINISTIC.** It carries an absolute `mkdtemp`
path, so it differs on every run where every other line of the census output is
stable. A census whose purpose is to be re-run and compared has one line that
never compares equal.

**NOTHING IS FIXED HERE AND NOTHING IS PRESCRIBED.** Changing `initLock` is a
change to `tools/schgen/verify.ts`'s contract rather than to the census, and it
would make a census run write a lock file; whether that is the right route is
not judged here. The criterion is below as (c).

**WHAT MUST SURVIVE TWO OPPOSITE FUTURE ERRORS.** `bomFields` is **not dead
code and must not be deleted**: it is correct and load-bearing for a consumer
that has to source and place parts, which is the case the owner named -
*"pcb layout intended for outsourced manufacture"*. **G241** on this branch is a
safeguard deleted precisely because no check could fail on it, and restored a
round later. Equally, **it must not be put back into `DRAWING_RULES` to make
validation uniform**: uniformity is what the ruling refuses, and the price is
measured above. `lib/schgen/ir/validate.ts`'s header states both, and
`tests/schgen/authoring-complete.test.ts` asserts that no BOM problem reaches
the drawing path.

**THE UPSTREAM OBSERVATION, FOR THE OWNER, NOT ACTED ON.** This decision is
about THIS repository. `digital-pedal-platform`'s generator may legitimately
require sourcing data before it emits, if what its output feeds is a board going
out for assembly - the divergence here is declared and does not ask upstream to
change. **Nothing in the sibling tree was touched** and it was left clean; this
writer has not read its board process and has no view on whether its gate is in
the right place for it.

- **Found** 2026-10-21, Task 20, from a question the owner asked about
  `transistor-preamp`'s refusal count.
- **How much of the register this change touched, pinned to a commit because the
  figure moves with every round** (review item 5, which corrected a report that
  said *"seven others"*). `[RAN]` attributing every added line of
  `docs/known-gaps.md` to the entry heading it landed under, with the per-entry
  sum checked against the diff's own total: **at `1340e93`, the reviewed commit,
  480 lines - ONE NEW ENTRY (this one, 311) and ELEVEN AMENDED**: **G232** 56,
  **G178** 27, **G238** 22, **G239** 15, **G149** 14, **G240** 14, **G235** 13,
  **G104** 4, **G171** 2, **G226** 1, **G244** 1. The review round then made it
  **twelve** amended, **G241** joining with the control-clause row above.
- **Evidence** every figure above was driven in the same session and its output
  pasted into the task report. **Checks that could have failed, and were each
  driven red once:** putting `bomFields` back into `DRAWING_RULES` fails
  `tests/schgen/authoring-complete.test.ts` naming itself (*"a purchasing field
  refused a DRAWING"*); an empty `SOURCING_RULES` fails that file's sourcing
  counts and both V10 cases in `tests/schgen/ir/validate.test.ts`; a
  `BOM_EXEMPT_PREFIXES` widened to cover `R` fails **both** V10 cases and the
  port's byte-check as well, and the widening was reverted and the revert
  verified by that byte-check rather than by eye.

  **THAT THIRD DRIVE WAS DESCRIBED AS FAILING THE NEW CONTROL "ALONE" AND IT DOES
  NOT; the substantive claim holds at LINE granularity and is restated there**
  (review item 3). `[RAN]` with `"R"` added to the exemption list: **16 pass / 2
  fail** - the DNP case fails too, correctly, because that fixture's `refPrefix`
  is `R` and the widening exempts it; and `tests/schgen/port-fidelity.test.ts`
  fails naming `lib/schgen/ir/validate-parts.ts`, correctly, because the rule
  file is byte-checked. **What is true, and is the claim that matters:** inside
  the exemption case, the **new control** (`part R_B: BOM field MPN is empty`)
  fails while the **old absence-only assertion** (`not.toContain("part R_A …")`)
  still passes - so an assertion that could not fail has genuinely been replaced
  by one that can, and the perturbation distinguishes them line by line. **The divergence declaration is
  load-bearing in both directions:** with the `diverged[]` entry removed,
  `tests/schgen/port-fidelity.test.ts` fails with *"on disk under lib/schgen/
  but in none of files[], diverged[] or handWritten"*; with it restored, 12 pass
  / 0 fail. **And the divergence was necessary rather than convenient:**
  `rewrite(source) === disk` is **false** for `ir/validate.ts` (so the
  byte-check would have caught the edit had the entry stayed in `files[]`) and
  **true** for `ir/validateParts.ts`, which is the control proving the rule file
  is untouched.

  **AND ONE PROBE OF THIS TASK's OWN HAD A FALSE NEGATIVE, recorded because it is
  a reusable way to be wrong - and the FIRST VERSION OF THIS PARAGRAPH THEN
  OVERSTATED IT, which is G244's class committed inside the entry recording it.**
  Both the mechanism and the overstatement are below, measured, because the
  second is the more interesting of the two.

  **THE MECHANISM, AND IT IS REAL.** Ruling **R70** required sweeping for the
  stale CLAIM rather than visiting the sites it named. The first sweep excluded
  the register with `grep -v known-gaps.md` applied to the GREP OUTPUT. `grep -rn`
  prints `file:line:text`, so that filter drops a line when the register is named
  anywhere in that string - **two different drops at once**: the register's own
  lines, because the PATH matches, which is what made the filter look like it
  worked; and, in every other file, **every line that CITES the register**.
  `[RAN]` `bun run tools/schgen/claim-sweep.ts`, which reconstructs the pinned
  commit `34c3412` - the tree the sweep actually ran on - and applies the claim
  over `docs`, `lib`, `tools`, `tests`, `circuits`:

  | form | what the exclusion is applied to | hits |
  | --- | --- | --- |
  | `broken` | the output LINE (`grep -v` after a pipe) | **6** |
  | `excludeFile` | the register FILE (`--exclude`), which is what was meant | **9** |
  | `none` | nothing - **the control, which must be the largest** | **12** |

  **THE THREE LINES THE BROKEN FORM HID ARE NAMED BY THE TOOL**, and all three
  cite `docs/known-gaps.md` **G238** inline:
  `plans/2026-10-19-schematic-authoring-m1.md:1706`, the same file's `:1967`, and
  `specs/2026-10-19-schematic-authoring-design.md:1904`.

  **THE OVERSTATEMENT, AND IT IS THE PART THAT WOULD HAVE MISLED THE NEXT AGENT.**
  This paragraph said *"the four unvisited sites … each cite `docs/known-gaps.md`
  G238 on the same line, so all four were invisible to it"*. **That is false for
  two of them, and the mechanism explains THREE lines rather than four sites.**
  `[RAN]`, same tool: `specs/…-design.md:1192` and `:1926` are hard-wrapped quote
  continuations carrying neither `known-gaps` nor `G238`, and the broken form
  **KEPT both** - they were in its output and were amended from it.

  **WHAT HID THOSE TWO IS DETERMINED, NOT UNDETERMINED, AND THE ANSWER IS
  NOTHING.** They were never hidden. The real error is one level up: **the entry
  described the sweep's coverage from the set of sites that ended up being
  amended, rather than from what the sweep printed** - so two sites the broken
  form found were written up as sites it missed. That is exactly **G244**'s class
  - *a true conclusion reached by a search described more thoroughly than it was
  performed* - and the conclusion was true: four sites did need amending, and all
  four were amended. **This is the second time on this branch that an entry has
  exhibited its own pattern inside itself** (**G235** is the first: its author put
  the pattern in a hand-back message and did not write it down, *"one message
  after writing G234, the entry about exactly that failure"*).

  **THE SHAPE TO REMEMBER IS THEREFORE TWO SHAPES.** (1) **A filter written to
  exclude a FILE, applied to a LINE, excludes every line that mentions the file**
  - and the lines that mention the register are exactly the evidentiary ones.
  (2) **A claim about what a sweep missed is a claim about the sweep's OUTPUT, so
  it is checked against that output and not against what was eventually fixed.**

  **AND THE LESSON ARRIVED AHEAD OF THE DEFECT FOR THE FIRST TIME, which is worth
  recording because three rounds of it arriving afterwards are.** `[RELAYED]` the
  review swept for the claim itself and **found no unamended site**, in its words
  *"the first time on this branch the named set has been complete."* On the three
  previous occasions the sites nobody had named outnumbered the ones that were
  named - including inside this very task, where the sweep found two the brief had
  not listed. **The sweep-for-the-claim habit is what changed, not the care**:
  R70 required sweeping rather than visiting, so the named set stopped being the
  working set.
- **Verified** CONFIRMED - this writer made every edit, ran every probe and read
  every output quoted here. **The `G232` field-placement defect is RELAYED**
  from that entry and from **G238**'s block table; what is confirmed here is
  that `generate` now reaches it for `transistor-preamp`, which is the refusal
  the probe printed.
- **HOW THE SPLIT ITSELF WAS ESTABLISHED, `[RELAYED]` from the review, recorded
  because it answers *"only the BOM rule moved"* better than the implementation
  did.** The implementer's evidence was the composition, the divergence and the
  tests; the review drove the question three independent ways with controls that
  fire: a whole-file diff against upstream with comments collapsed; set algebra
  over both rule literals parsed from source, reporting `MOVED OUT: bomFields`,
  `LOST FROM BOTH: none`, `INVENTED: none`; and reachability showing `generate`
  still calls `validateCircuit` and still throws before emission. **It closed a
  route neither the brief nor this entry had named - a rule KEEPING ITS PLACE
  WHILE ITS BODY IS GUTTED** - by checking that every other rule body is
  byte-identical to upstream.

  **AND IT DROVE THE OWNER'S CRITERION RATHER THAN ARGUING IT**, which is the
  strongest evidence in this entry and is none of it this writer's: `[RELAYED]`
  the `mini` fixture generated twice - control, with its non-empty test BOM,
  exporting **40839 bytes**; then with **every BOM field blanked**, where
  `validateSourcing` reports **68 problems** and **`kicad-cli` parses the
  schematic and exports 40240 bytes**. **A drawing with empty purchasing fields
  is a valid drawing, measured.** That is better support for the criterion than
  the owner's argument or the controller's, and neither of them produced it.

  **TWO OF THE REVIEW's OWN PROBES WERE CAUGHT MID-FLIGHT BY ITS AUTHOR AND ARE
  RECORDED HERE AS ITS OWN `[RELAYED]`, because they are this entry's family.**
  Its set-algebra probe first matched the `[` in `Rule[]` and reported every rule
  list EMPTY - caught only because all three runs printed identically, which is
  the fifth row of **G241**'s table in miniature: a result that cannot differ.
  And its own claim sweep truncated with `head -20` and hid one site until it was
  re-run untruncated, which is **this entry's own `grep -v` miss wearing a
  different filter**. **TWO authors hid true positives behind their own output
  filters in this one round** - a `grep -v` on a line and a `head -20` - and that
  count is this round's, not the branch's: nobody has swept the branch for the
  shape, and stating a larger number would be the overclaim item 1 of this
  review existed to correct.
- **Why it is open** three things, none of them resolved. (1) `validateSourcing`
  **has no production caller**: nothing in this repository emits an artifact
  somebody else sources, so the rule is exercised by tests alone - deliberate
  and recorded, not an oversight. (2) `transistor-preamp` validates and still
  does not generate, for a defect this task did not touch. (3) The census row
  above measures the harness.
- **What would settle it** three criteria, kept apart from their mechanisms.
  **(a) CRITERION: the first consumer in this repository that emits an artifact
  somebody else sources and places refuses on `validateSourcing` before it
  emits.** **MECHANISM, untried:** whatever produces a fabrication or assembly
  package calls it the way `generate` calls `validateCircuit`.

  **THIS IS AN INSTANCE OF G226's PATTERN AND IS DECLARED AS ONE RATHER THAN
  ARRIVING AS A FRESH CASE FOR SOMEBODY TO REDISCOVER** - controller ruling
  **R67**, which also rules that `validateSourcing` **STAYS and is not to be
  collapsed into its two test callers.** **G226**'s claim, adopted there under
  ruling R35, is that *"a mechanism exercised only by its own tests is a
  mechanism whose first real use is its first test; that is acceptable when the
  precondition for wiring it is NAMED and the price is RECORDED, and it is the
  G201 failure when it is not."* So, both halves, explicitly:

  - **THE PRECONDITION, in one sentence: something in this repository must emit
    an artifact that a third party sources and places** - a fabrication or
    assembly package, a board going out for outsourced assembly, an orderable
    BOM. Nothing does today. When one does, `validateSourcing` is what it calls,
    and that is the whole of what wires this.
  - **THE PRICE: `bomFields` runs in tests and in no pipeline.** Until that
    consumer exists, the rule's four keys are checked on the four parity
    circuits by `tests/schgen/authoring-complete.test.ts` and on two hand-built
    cases by `tests/schgen/ir/validate.test.ts`, and by nothing a person running
    `schgen` would ever reach. **A circuit whose purchasing data silently
    regressed would be caught by those tests and by no artifact**, which is
    acceptable precisely because no artifact here needs the data yet - and stops
    being acceptable the moment one does.

  **WHY THE NAMED COMPOSITION IS LOAD-BEARING AND COLLAPSING IT WOULD COST
  SOMETHING, which is R67's reasoning rather than this writer's:** folding the
  rule back into two test call sites would lose the NAME, and **the name is what
  tells a future fabrication path what to call.** The local half of the argument
  is **G152**'s own untried mechanism - *"a rule outside `validateCircuit`, run
  by the consumers that need footprints"* - which is the same shape for the same
  reason; the durable half is this pattern citation. **G201** is what it costs to
  leave a precondition unnamed: five rounds in which the real pipeline could not
  emit a single ELK block, with a test pinning the gap in place.

  **(b) CRITERION:
  `bun tools/schgen/gate-census.ts` reports zero gate-1 problems for a reference
  AND `bun tools/schgen/remeasure-coverage.ts` reports every block of that
  reference as DRAWS** - **G238**'s criterion, unchanged, with the first half now
  met for `transistor-preamp` and the second half not. **MECHANISM, untried and
  it is not this task's:** **G232**'s defect, which ruling R46 reserves.
  **(c) CRITERION: the gate census reports the CIRCUIT's own state for every
  circuit it lists, and no row of it reports an artifact of the harness** - so
  the one circuit that validates is legible in the committed census, and so no
  line of a tool built to be re-run and compared differs on every run.
  **MECHANISM, untried, and deliberately not prescribed under ruling R68:** one
  route is a census that can create a reference lock in its own scratch
  directory, which today means changing what `runGates` forces about `initLock`
  and letting a census run write a file; **whether that is the right route is
  unjudged here**, and the criterion is met by any route that satisfies it.
  Parked, not deferred: **R68** parks it loudly rather than ruling it
  acceptable.

### G251 - MEASURED: the repository root's `make check` does NOT pass, and has not for at least this branch - FOUR of the eleven declared boards refuse, in TWO different cause classes, identically before and after Task 19

**WHY THIS IS WORTH AN ENTRY RATHER THAN A SHRUG.** `README.md` calls `make
check`, *"run from a board's directory ... or from the repository root to check
every declared board"*, **the perfboard workflow's *"front door"***, and
`CLAUDE.md` says it *"invokes `kicad-cli` on every board on every run"* and to
treat KiCad *"the way you would a compiler"*. **An agent that runs it at the
root as a final check gets exit 2 and has to decide, with nothing to consult,
whether it broke something.** Task 19 had to make that decision and measured it
rather than reasoning about it, and the next agent should not have to repeat the
measurement.

`[RAN]` `make -C boards/<board> check` per board, at `8813c6c` (before this task,
in a `git worktree` with `node_modules` and `.tools` linked) and at this commit:

**ALL ELEVEN DECLARED BOARDS, none omitted** - an earlier version of this entry
listed ten and left out the one whose cause is DIFFERENT, which defeated the
entry's whole purpose: a reader found three of four refusals explained and would
reasonably have concluded the fourth was theirs:

| board | before | after | cause class |
| --- | --- | --- | --- |
| the five `pultec-*` boards | exit 0 | exit 0 | - |
| `transistor-preamp-buffered` | **exit 0** | **exit 0** | - |
| `transistor-preamp-feedback` | **exit 0** | **exit 0** | - |
| **`pt2399-core`** | **exit 2, 1 `FAIL`** | **exit 2, 1 `FAIL`** | **a MISSING EXPORT** |
| `transistor-preamp-lab` | exit 2, 1 `FAIL` | exit 2, 1 `FAIL` | an unfinished layout |
| `transistor-preamp-loop` | exit 2, 1 `FAIL` | exit 2, 1 `FAIL` | an unfinished layout |
| `transistor-preamp-staged` | exit 2, 1 `FAIL` | exit 2, 1 `FAIL` | an unfinished layout |

**The passing boards are the control and they could have answered differently**:
a change that broke the board checks generally would have taken `pultec-mid`,
`buffered` and `feedback` down too, and it did not - driven in the same worktree,
in the same run, as the `pt2399-core` figures.

**`pt2399-core` IS A SECOND CAUSE CLASS AND NOT A FOURTH MID-LAYOUT BOARD.**
`[RAN]` its refusal, in full, identically at `8813c6c` and at this commit:

> `circuits/pt2399-core/pt2399-core.ts: no "bomConditions" export. Export `bomConditions(): BomConditions` (tools/bom/conditions.ts).`

Its layout is not the problem; the circuit module does not export what the BOM
conditions check requires. **A reader who knows only about the mid-layout class
will not recognise this one**, which is the reason it is named here rather than
folded into a count.

**WHAT THE THREE MID-LAYOUT BOARDS REFUSE ON.** Not a toolchain problem and not
the lead-span whitelist the message's tail talks about: **the committed layouts
are unfinished.** `transistor-preamp-lab`'s
reports `BASE incomplete`, `BYPASS_CAP incomplete`, `COLLECTOR incomplete`,
`GND blocked (J2 unplaced)`, `OUT blocked (J2 unplaced)` and
`Cuts: not resolved (strip connectivity incomplete - run --update)` among its
nets. **That is a board in progress, which is what this repository is for** -
`CLAUDE.md`: *"This is hardware in progress, not software that ships ... Nothing
here reaches a state called 'done'."* **G62** already records that
`boards/transistor-preamp-lab`'s layout *"has 19 strips joining two different
nets across unpainted holes"* and calls it pre-existing; **nothing recorded that
`loop` and `staged` are in the same state, or that the root `make check`
therefore cannot pass.**

**AND THE REFUSAL ITSELF IS CORRECT, WHICH IS WHY THIS IS NOT A DEFECT ENTRY.**
Its own words: *"This is a REFUSAL TO GRADE and not a verdict that the board is
buildable: the four constraints have no answer about this layout, which is why
the board is reported as failing rather than as passing. A constraint whose check
silently passes is worse than no constraint."* That is `CLAUDE.md`'s rule working.

- **Found** 2026-10-21, Task 19 Step 7, by running the root `make check` after
  the five `pultec-*` boards the brief asked for had all passed.
- **Evidence** the BEFORE column is `make -C <worktree>/boards/<board> check` run
  per board in a detached `git worktree` at `8813c6c`, with `node_modules` and
  `.tools` symlinked so the VeroRoute binary resolves (**G250** is what happens
  without it). **It is per-board rather than the root walk for a reason worth
  having**: `[RAN]` the root `make check` in that worktree refuses before
  reaching any board - *"node_modules: is a symlink to a directory.
  discoverDeclarations does not follow symlinked board directories, because a
  perfboard.json reachable only through one would otherwise be silently
  skipped"* - so **the root walk cannot be taken in a symlinked worktree at all**,
  and a later agent trying to reproduce the BEFORE column this way will meet that
  refusal rather than a result. The AFTER column is the root `make check` walk,
  which covers all eleven declared boards in one run, plus per-board runs of
  `pt2399-core`, `pultec-mid` and `transistor-preamp-buffered` taken beside the
  BEFORE ones so the two columns are compared through the same command.
  **CORRECTION, and it is why this entry needed a second pass: an earlier version
  of this line claimed the walk's output was "read in full", and it was not** -
  the walk's `FAIL` lines were read and `pt2399-core`'s was missed, so the table
  listed ten boards of eleven. The refusal texts quoted above are now read from
  the runs' own output, and the board list is `[RAN]`
  `grep -E '^FAIL' <walk log>`, which returns **four** lines.
- **Verified** CONFIRMED - this writer ran every one of them. **G62**'s 19-strip
  measurement is **RELAYED** from that entry.
- **Why it is open** **nothing here is a defect to fix by this task.** Three
  boards are mid-layout, which is the normal state of a board in this
  repository; `pt2399-core`'s missing export may well be one, and this entry does
  not judge it. It is open
  because the root `make check` is documented as the front door in two places and
  neither says it does not currently exit 0, so the next agent to run it meets an
  unexplained failure at exactly the moment it is most likely to be misread as
  its own.
- **What would settle it** **CRITERION: either the root `make check` exits 0, or
  the two documents that call it the front door say which of the eleven boards
  are expected to refuse and in which cause class.** Both are checkable, and the
  second half says *cause class* because a bare list of four board names is what
  let this entry lose one of them. **MECHANISMS, all UNTRIED and none preferred
  here**: finish the three layouts, which is bench work and nobody's to schedule
  from a register entry; add `pt2399-core`'s `bomConditions` export, which is a
  different and probably much smaller job and is still not this task's; or have
  the per-board walk distinguish *this board is mid-layout* from *this board is
  wrong*, which is a change to `make/board.mk`'s contract and **an owner decision
  rather than a tidy-up** - the current behaviour is deliberate, and an "expected
  to refuse" list is one edit away from a list that excuses a real failure.

### G292 - OWNER DIRECTIVE on how a generated schematic should read, with his words verbatim - and MEASURED: the ROTATION half is available and cuts text collisions by a third, while the ARRANGEMENT half is a DIFFERENT defect, because `edgesForNet` directs every edge by DECLARATION ORDER and ELK lays out by edge direction

> **AMENDED 2026-10-27 (G302): THE ARRANGEMENT HALF OF THIS DIRECTIVE IS MOOT BY THE OWNER'S
> RULING, AND THIS ENTRY IS WHY A PASSING REMARK ACQUIRED THE STANDING OF A RULE.** *"arranged to
> the right of the switch symbol"* is struck, and with it clause (3) below, this entry's arrangement
> criterion, and G293's amendment counting which columns sit left of `SW1`. His ruling: *"when I
> asserted the capacitor bank should be to the right of the switch its because the layout was so
> goofy i couldn't tell signal flow direction. So, that directive is moot."*
>
> **IT WAS A SYMPTOM REPORT, QUOTED ACCURATELY AND READ AS A SPECIFICATION.** This entry's own
> framing - *"IT IS A DIRECTIVE AND NOT A PREFERENCE TO WEIGH"* - is what gave it that standing, and
> the sentence it quotes contains its own purpose for anyone who read it for one. **A verbatim
> quotation is evidence of what he said and is not a finding about what he meant.** Nothing here
> distinguished the two, and two days of measurement were spent on the half that was moot.
>
> **THE ROTATION HALF SURVIVES AND IS PROMOTED**: orientation serves clarity and signal flow, which
> G302 carries in full - including that this entry's own `[READ]` of `orientation.ts` is the
> evidence for his *"the ancien regime never looked at or altered part orientation."*

> **AMENDED 2026-10-26 (G296): THE LIST OF ENTRIES THIS RULE MOVED IS NOW ALSO THE LIST A SECOND
> CHANGE MOVED AGAIN, and the attribution problem this entry corrected has recurred in a new
> form.** G292 established that the orientation rule moved all 24 red tests and the edge-order change
> moved none. The star plus the two 180-degree rules then left 22 red, and **this time the two
> changes INTERACT**: the block census is 10 with neither, 8 with the 180 rules alone, 7 with the
> star alone and 8 with both, so `pt-core` is lost by either alone and drawn by both together.
> **"Which change moved this figure" has no answer for most of them**, which is a stronger statement
> than G292's and is measured the same way, over four trees with a control.

**THE DIRECTIVE, 2026-10-25, reviewing the first `pultec-hi-boost` sheet this
repository ever generated.** His words, verbatim and complete:

> *"just reviewed the high boost. It's definitely serviceable. It would, however,
> be easier to read if the capacitors in the capacitor bank were rotated 90
> degrees and not fanned out to the top and bottom of the switch symbol, but
> arranged to the right of the switch symbol. signal flows left to right."*

**IT IS A DIRECTIVE AND NOT A PREFERENCE TO WEIGH.** `CLAUDE.md` reserves the
criteria a generated artifact is judged by to someone other than the agent
producing it, and readability is exactly that class - **G71** holds that a
readability threshold invented here would be this project's invention wearing a
citation. This is the owner supplying one. *"Signal flows left to right"* is the
general principle; the capacitor bank is the instance he happened to be looking
at.

**IT HAS TWO HALVES AND THEY ARE DIFFERENT PROBLEMS**, which is the finding.

**(1) WHY THE CAPACITORS ARE DRAWN VERTICALLY: no rule answers for them.**
`preferredOrientation` (`lib/schgen/rules/orientation.ts:81`) returns a rotation
only for a part with a RAIL end - its `constraints` come from
`context.rails`, and `if (constraints.length === 0) return null`. The hi-boost
bank sits between signal nodes and touches no rail, so every one of its
capacitors falls through to `null`, which spec §1.5 resolves to **0: the
orientation the symbol library itself draws the part in**. `Device:C` at
rotation 0 has its pins top and bottom, so the plates are horizontal and the
part's axis is vertical. Nothing chose that; it is the default of a rule that
declines to answer.

**(2) ROTATION IS AVAILABLE AND IT MEASURABLY IMPROVES THE DRAWINGS.** `[RAN]` a
throwaway probe making a part with no rail constraint prefer 90 instead of
falling through, then re-rendering every board:

| | production | probe |
| --- | --- | --- |
| boards producing a schematic | 5 of 11 | 5 of 11, **a different five** |
| **fallback field placements** | **26 across 5 boards** | **17 across 5 boards** |
| `pt2399-core` fallbacks | 8 | **4** |
| `transistor-preamp-lab` fallbacks | 5 | **2** |
| `pultec-low-boost` | refused, **missing junction** | **GENERATED** |
| `pultec-hi-boost` | generated | refused: *"blocks do not fit on A3 … needed at least 431.8 x 297 mm"* |
| `pultec-hi-cut` | refused, needs 427.99 mm | refused, needs **457.2 mm** |

**A third fewer text collisions**, and a board whose missing-junction refusal
cleared. **The two it costs are PAPER-SIZE refusals, not collisions**: a
left-to-right layout is wider and shorter, so A3's 420 mm runs out. That is the
directive working as intended and running into a sheet-size decision, not a
defect in it. **The probe is NOT the design** - it rotates every non-rail
two-terminal part in the repository with no account of what the part does - and
no rule should be written from it without its own criteria.

**(3) THE ARRANGEMENT HALF IS NOT DELIVERED BY ROTATION, and the cause is
elsewhere.** `[RAN]` the probe and read the generated `pultec-low-cut` sheet:
the capacitors are rotated as asked **and are placed to the LEFT of `SW1`**,
which is the opposite of the directive. **Rotation and placement are
independent here.**

**THE CAUSE, and it is general rather than about capacitors.**
`edgesForNet` (`lib/schgen/elk/graph.ts:286`) turns a net of degree n into n-1
edges by chaining the terminal list in LIST ORDER:

```ts
const from = terminals[i - 1]
const to = terminals[i]
out.push({ id: `${net}:${i - 1}`, sources: [from], targets: [to] })
```

The list is built as parts are walked, so **the direction of every edge in the
layout graph is an artefact of declaration order.** ELK is run with
`elk.direction = RIGHT` (plan decision **D4**) and `layered` assigns layers from
edge direction - so **what ends up left and what ends up right is decided by the
order somebody wrote the components in**, not by where the signal goes. The
switch landing downstream of its own capacitor bank is one visible instance of
that.

**This is why the directive's second half cannot be met by an orientation rule.**
Nothing in the IR currently carries signal direction for an INTERIOR net.
`portDirections` carries it for boundary nets only (`negotiablePort`), and that
is the input **G186** called *"the only input genuinely missing from the IR"*
before ruling **R29** added it - for boundary nets.

- **Verified** **CONFIRMED by this writer.** The directive is quoted from the
  owner's message of 2026-10-25 and is complete, not excerpted. The probe was run
  in this repository against installed KiCad 10.0.5, restored its one patched
  file in a `finally` block, and `git status lib/` was checked clean afterwards;
  the figures are read off `bun tools/schgen/board-sheets.ts`' own output. The
  left-of-switch placement was read off the rendered PDF rather than inferred.
  `edgesForNet` was read, not remembered. **Nothing here is relayed from another
  agent.**
- **Why it is open** nothing is built. Production still falls through to rotation
  0 for every non-rail part, and still directs every edge by declaration order.
- **What would settle it, and the two halves settle separately.**
  **FOR ROTATION, CRITERION:** a two-terminal signal-path part is drawn with its
  axis along the signal direction, and the board census does not lose a board
  except to a paper-size refusal that names the size needed. **MECHANISM,
  PARTLY TRIED:** extend `preferredOrientation` past its rail-end scope - but the
  probe's blanket 90 is not it, because `RAIL_END_KINDS` exists to name the
  kinds the rule speaks for and widening it to "everything else" would be the
  taste judgement that file forbids. **AND IT FORCES A PAPER DECISION:** two
  boards need more than A3's 420 mm, so either the `SheetSpec` paper is raised or
  the layout is made narrower, and which of those is right is **an owner question
  that has not been put to him.**
  **FOR ARRANGEMENT, CRITERION:** a part's position along the sheet's x axis
  follows the signal path rather than the declaration order, measurable as: for
  a net with a declared input port, no terminal is laid out upstream of the port
  it is fed from. **MECHANISM, UNTRIED:** direct each net's edges by a
  topological walk seeded from the block's declared input ports instead of by
  list order in `edgesForNet`, leaving the chaining itself alone. **It is not
  small** - it changes the layout graph of every block, and `edgesForNet`'s
  chaining is what **G188**'s `nodeSelfLoop` finding is about, so the two
  interact.

**BOTH HALVES ARE BUILT AS OF 2026-10-25, AND THE MEASUREMENT RE-DRIVE REFUTES
THE ATTRIBUTION BOTH COMMITS CLAIM. THAT COMES FIRST, because every figure in
this register that moved that day was moved by ONE of the two changes and the
commits say otherwise.**

**WHAT LANDED, in three commits.**

1. `f754a37` **paper as a FLOOR** - a sheet's declared paper is the smallest size
   it may be drawn on, not the largest; contents that overflow are drawn on the
   smallest larger standard size they fit, and only *nothing fits* still refuses.
   This is what the *"AND IT FORCES A PAPER DECISION"* clause below called an
   owner question, and he declined to answer it (see the DECLINATION below).
2. `22ca29b` **the orientation half** - `preferredOrientation` answers for a
   two-terminal part with NO rail end by laying its axis along the signal, pins
   left and right. The rail entry still runs first and wins. The kind list is
   `RAIL_END_KINDS` shared rather than widened, so a diode is untouched; the
   blanket-90 probe below is NOT what shipped. The tie-break between the two
   horizontal rotations is the lower-numbered pin to the left, stated as
   arbitrary.
3. `df272a7` **the arrangement half** - `edgesForNet`'s terminal list is stably
   sorted by a breadth-first `downstreamDepth` from the block's inbound boundary
   nets, seeded from the `FIRST_SEPARATE` layer constraint that already means
   *"this net enters here"*. A net the search does not reach keeps its list order.

**THE ATTRIBUTION, MEASURED - AND `df272a7` MOVED NOTHING IN THE SUITE.** `[RAN]`
the seven test files that carry the moved measurements, three times: at HEAD;
with `lib/schgen/elk/graph.ts` alone rolled back to `22ca29b`; and with
`lib/schgen/rules/orientation.ts` also rolled back to `f754a37`:

| tree | result over the seven files |
| --- | --- |
| HEAD, both halves | **97 pass / 0 fail** |
| edge order rolled back, orientation kept | **97 pass / 0 fail** |
| both rolled back | **73 pass / 24 fail** |

**So the ORIENTATION rule moved all 24 and the EDGE-ORDER change moved none.**
`[RAN]` the full suite with the old expectations and `graph.ts` rolled back -
i.e. the tree exactly as `22ca29b` left it: **3849 pass / 24 fail / Ran 3873**,
and the 24 failing test NAMES are identical to the 24 at `df272a7`.

**TWO CLAIMS IN THOSE COMMIT MESSAGES ARE THEREFORE FALSE:**

- `22ca29b` says *"WIP, SUITE IS RED at 25"* and *"Suite … 25"*. **It was red at
  24.** No run produces 25.
- `df272a7` says *"RED: 24 tests in the same measurement families the two
  previous geometry changes moved"*, which reads as this commit having moved
  them. **It moved none of them**; the same 24, by name, were already red.

**AND THE CAUSE IS STRUCTURAL RATHER THAN A FLUKE, which makes it a scope
finding about the arrangement half.** `downstreamDepth` seeds only from a
boundary net that `layerConstraintFor` gives `FIRST_SEPARATE`. `[RAN]` over
`ALL_DECLARED_CASES`: **7 of the repository's 52 ELK-selecting blocks have one**,
and all seven are Pultec board blocks - `pultec-hi-boost-own`,
`pultec-hi-boost-junction`, `pultec-hi-cut-junction`,
`pultec-low-boost-junction`, `pultec-low-cut-junction`, `pultec-mid-own`,
`pultec-mid-junction`, each on net `in`. **Not one of the twelve parity blocks
has one**, and the parity blocks are what every pinned measurement in this
register is taken over. **So the arrangement half reaches 7 blocks of 52, and
45 of 52 lay out byte-identically to before it** - which is what that commit's
own *"A NET THE SEARCH DOES NOT REACH KEEPS ITS LIST ORDER"* paragraph says,
without noticing that this is almost every block.

**THE ARRANGEMENT CRITERION THIS ENTRY SET IS MET, AND ITS SUBJECT IS THOSE SEVEN
BLOCKS.** The criterion: *"for a net with a declared input port, no terminal is
laid out upstream of the port it is fed from."* `[RAN]` over every ELK-selecting
block of every declared case, on the laid-out ELK graph: **7 blocks with a
declared inbound boundary net, 7 inbound nets, 0 terminals laid out left of their
port.** The criterion is met with **zero** violations and over **7 of 52 blocks**,
and both halves of that sentence bind.

**THE ROTATION CRITERION IS MET TOO, and its paper clause was discharged rather
than waived.** The criterion: *"a two-terminal signal-path part is drawn with its
axis along the signal direction, and the board census does not lose a board
except to a paper-size refusal that names the size needed."* `[RAN]`
`bun tools/schgen/board-sheets.ts`: **7 of 11 boards produce a schematic, 4
refused, no board lost.** `pultec-hi-cut`'s *"needed at least 427.99 x 297 mm"*
was answered by raising the paper rather than by leaving the refusal standing,
and the four that refuse do so for reasons this entry's mechanism does not touch.
`[RAN]` the port-side census: of the 82 two-port nodes, **42 are now EAST/WEST
where 16 were not NORTH/SOUTH before** - the rule reaches 26 parts across the
parity corpus.

**THE OWNER DECLINED THE PAPER QUESTION, AND HIS WORDS ARE NOT RECORDED
VERBATIM ANYWHERE, WHICH IS A GAP IN THIS ENTRY AND IS STATED AS ONE.** The
clause below raised *"an owner question that has not been put to him"*. It was
put to him, and `f754a37`'s message reports his answer as *"Asked which way he
wanted two boards resolved that needed more than A3, he said: why are you
asking? The refusal already named the size needed … so the answer was derivable
from the message that withheld it."* **That is a PARAPHRASE in a commit message,
not his words.** `CLAUDE.md` requires an owner decision or declination to be
recorded with his words verbatim, and this one is not - so **what would settle
it: his message, quoted.** The substance of the declination is nonetheless
recorded here, because a question he declined is not a closed question and
nobody asks him again unprompted.

**WHAT THE ORIENTATION RULE MOVED, since it is the change that moved everything.**
Each figure is recorded in the entry that carries it and the list is here so a
reader has one place to start: `G96` (crossings by size, aspect range), `G105`
(the integrated experiment - its flat side now REFUSES at the snap and its
stage-matched comparison reversed sign), `G185` (the twelve canvas sizes, the
port-side census, the four legs' node positions), `G188` (self-loops re-driven,
UNMOVED), `G193` (the 4/18/16 anchor split re-driven, UNMOVED), `G200` (wire
total and, for the first time, segment count), `G209`, `G211` (the `lab` sheet's
wire count), `G216` (the five legs' rows and the bends-per-edge contrast),
`G218` (the whole inflation table and the duplicate population, 82 to 64),
`G219` (0-of-64 under ordered keys), `G229` (the junction coordinate, and the
seven-block probe's obligation), `G239` and `G258` (the field-fallback
populations), `G259` (the board scoreboard, 1 to 7 of 11), `G285`
(`pt2399-core`'s eight fallbacks to four), `G291` (six rows of its own table).

**AND TWO THINGS GOT WORSE, reported beside the rest rather than under it.**
`ob-buffer`'s one fallback field now covers FOUR things where it covered one, and
one of the four is a part's BODY rather than a wire. **All NINE of `tp-stage`'s
declared interface ports now disagree with where its layout brings them out**,
where eight did - its `BYPASS_CAP` was the satisfied one
`tests/schgen/render/compose.test.ts` cited as proof the refusal was not a
blanket.

- **Verified** **CONFIRMED by this writer** for everything in this amendment: the
  three-tree attribution runs, the full-suite run at the `22ca29b` tree, the
  52-block and 7-block seed censuses, the arrangement-criterion probe, the
  port-side census, the board census, and the five `make -C boards/pultec-* check`
  runs plus the eleven `perfboard.vrt` checksums that establish the board path is
  untouched. **RELAYED:** the per-step board figures `6 of 11` and `7 of 11`
  attributed to `f754a37` and `22ca29b` individually, which are read off those
  commits' own messages; this writer measured only the endpoints.
- **Why it is open** the directive is implemented and **nobody has read the
  result**. Seven boards generate; `G285` records that the one sheet anyone has
  read cannot be read as a drawing, and the other six have had no such reading.
  The owner asked for a capacitor bank *"arranged to the right of the switch
  symbol"* on `pultec-hi-boost`, and `df272a7` reports that it now is - **that is
  the producing agent's own reading of its own output**, which is the one class of
  judgement `CLAUDE.md` reserves from it.
- **What would settle it** **CRITERION, and it is the owner's to apply:** he looks
  at the `pultec-hi-boost` sheet again and says whether it reads as he asked.
  **MECHANISM:** `bun tools/schgen/board-sheets.ts --out <dir> --pdf` renders all
  seven. **AND A SECOND, NARROWER CRITERION THIS WRITER CAN STATE WITHOUT
  AUTHORING A READABILITY BAR:** the arrangement half currently reaches 7 of 52
  blocks because `FIRST_SEPARATE` is the only seed it has. Whether a block with no
  declared inbound net should have a seed at all is a DECLARATION question, not a
  layout one, and `G99`'s open fifth input is where it belongs. **No mechanism is
  offered for it here**, because inventing a direction for such a block is the
  taste judgement spec 1.5 forbids - which is the same reason `df272a7` gave for
  leaving it alone, and it is the right one.

### G300 - OWNER DECISIONS, 2026-10-26, with his words verbatim: what the generated sheets are FOR, that a wonky sheet must not ship (which RULES on G260), and that the stand-in groups are BUILD OPTIONS rather than clutter

Three decisions in one session, recorded together because each changes what the
drawing work is judged against. None was inferred; all three are quoted.

**1. THE SHEETS ARE BENCH REFERENCE DOCUMENTS INSIDE THE GENERATED BUILD GUIDE.**

> *"They are references documents for the bench when I build the circuits IRL.
> That's why they need to be human-readable. There's a whole build guide that
> gets generated - I want readable schematics to be part of that guide so I can
> refer to the schematic while building to stave off my own in-the-moment
> confusion."*

**This settles a question that had been answered three different ways in front of
him** - whether component values belong on the drawing. They do: a sheet read at
the bench while building carries its values. **Thompson-Bell's own drawing does
not** (see **G301**), so his arrangement cannot be copied here, and that is a
constraint on the construct rather than a preference about it.

**2. A WONKY SHEET IS WORSE THAN NO SHEET, WHICH IS A RULING ON G260.**

> *"If the schematics are wonky, it's worse than having nothing at all."*

**G260** records 31 field pairs drawn over something across the boards and that
*"no check refuses a sheet for it by design"* - it is explicitly a
minimise-and-disclose policy with the refusal question left open. **He has now
closed it in the strict direction**, and the mechanism it implies is a gate on
the deliverable: a sheet that fails its clearance checks degrades to the
no-schematic notice the packet already prints, rather than reaching the bench
drawn-over. **G260 is NOT deleted** - what it measures is still true of the
artifact - but its open policy question has an answer.

**3. THE STAND-IN GROUPS ARE OPTIONAL BUILD CONTENT.**

> *"the stand-in networks are optional at build time - depending if I want to
> build a standalone module (in which case I need them) or some combination of
> connected modules (in which case I need some or none of them)."*

**THIS REVERSES A PROPOSAL THIS WRITER HAD ALREADY PUT TO HIM**, which was to
shrink or suppress the stand-in boxes because they occupy about as much page as
the circuit while holding one or two resistors each. They occupy that page
because **they are the options a builder chooses between at the bench**, which is
what a bench reference is for.

**The observation was right and the inference from it was wrong**, and the
distinction matters for the next agent: *"these boxes are large and nearly
empty"* is a measurement, *"therefore remove them"* was a judgement about what the
artifact is for, made by the agent producing it. `CLAUDE.md` reserves exactly
that judgement to someone else.

**What it makes into a real question is presentation rather than presence:** a
conditional network ought to read as conditional, and which build configuration
calls for which group is information the generated page does not currently
carry. That is open, and it is his to accept.

- **Found** the schematic-in-the-build-guide design, same session.
- **Evidence** his three messages of 2026-10-26, quoted complete rather than
  excerpted.
- **Verified** **CONFIRMED by this writer** - the quotations are from this
  session's transcript and the G260 cross-reference was read in this file, not
  remembered. **Nothing is relayed from another agent.**
- **Why it is open** decisions 1 and 2 are inputs to work not yet done; decision
  3 leaves the presentation question unanswered.
- **What would settle it** decisions 1 and 2 are settled and bind. **For 3, an
  OWNER DECISION on presentation**, which is not asked unprompted: a rendered
  page that distinguishes the conditional groups from the section, offered for
  his judgement, is what would put the question properly.

### G302 - OWNER RULING, 2026-10-27: G292's "bank to the right of the switch" is MOOT and was a symptom report misread as a layout instruction - and the principle underneath it is that PART ORIENTATION serves signal flow, which this generator does not decide at all for any part off a rail

**HIS WORDS, verbatim and complete**, asked which side of the switch the bank
belongs on:

> *"when I asserted the capacitor bank should be to the right of the switch its
> because the layout was so goofy i couldn't tell signal flow direction. So, that
> directive is moot. That entire discussion led us into a boggy quicksand -
> except for the part about rotating parts to better comport with signal flow.
> The orientation of a component should be in the service of clarity and signal
> flow. If a part causes less turbulence when rotated, it should be rotated. If a
> part is facing opposite to the direction of signal flow, rotate or reflect the
> part. My larger point in that discussion is that part orientation is a critical
> factor in reducing turbulence and visual noise - and the ancien regime **never**
> looked at or altered part orientation."*

**WHAT IS STRUCK.** G292's arrangement half - *"arranged to the right of the
switch symbol"* - and with it G293's amendment recording it as still unmet, and
the whole left-versus-right question. **No side of the switch is prescribed.**

**WHY THIS IS NOT MERELY A DIRECTIVE BEING WITHDRAWN, and it is the most
transferable thing in this entry.** The sentence was a **symptom report** -
*"I couldn't tell signal flow direction"* - and it was recorded, quoted and
re-measured for two days as a **specification of a layout**. G292 built an
orientation probe and an arrangement criterion from it; G293's amendment counted
which columns sat left of `SW1`; the pre-registration and this design both
carried it as binding. **The register's own practice of quoting the owner
verbatim is what preserved it accurately enough to be re-read correctly, and is
also what gave a passing remark the standing of a rule.** A quotation is evidence
of what he said; it is not a finding about what he meant, and nothing in the
entries distinguished the two.

**CLAUDE.md already holds the general form of this and this is its fifth
instance**: *"ask what a demand is for before working out how to satisfy it"*, and
*"the tell is a rule that refuses with a restatement of itself."* The four it
lists were demands made by this repository's tools. **This one came from the
owner**, which is why nothing flagged it - an owner directive is the one class of
demand this project treats as not needing interrogation. It still needed its
*purpose* read, and the purpose was legible in the sentence itself.

**WHAT REPLACES IT, in his terms:** orientation is in the service of clarity and
signal flow; a part that causes less turbulence rotated should be rotated; a part
facing opposite to signal flow should be rotated or reflected.

**"TURBULENCE" IS HIS JUDGEMENT WORD AND MUST NOT BE MADE INTO A NUMBER.**
**G71** and the constitution's first principle forbid inventing a score for
whether a drawing reads, and three such proxies in two days each pointed the
opposite way to his judgement on a specific occasion. **A turbulence metric would
be the fourth.** What may be measured is the closed-form part: whether a
two-terminal part's axis lies along its net's signal direction, and whether a
part's pin order runs against it. Whether the result reads is his, by looking.

**HIS LAST CLAUSE IS CONFIRMED BY A CODE READING ALREADY IN THIS REGISTER, not
only by his impression of the sheets.** G292 records, from `[READ]`
`lib/schgen/rules/orientation.ts:81`, that `preferredOrientation` returns a
rotation **only** for a part with a RAIL end - *"its `constraints` come from
`context.rails`, and `if (constraints.length === 0) return null`"* - and that
every other part falls through to `null`, resolved by spec 1.5 to rotation **0**,
*"the orientation the symbol library itself draws the part in. Nothing chose
that; it is the default of a rule that declines to answer."*

**So "the ancien regime never looked at or altered part orientation" is literally
true of the production code for every part not touching a rail**, which is every
capacitor in every Pultec selector bank. He named a defect from the drawings that
the code states plainly about itself.

- **Found** the schematic-in-the-build-guide design,
  `docs/superpowers/specs/2026-10-26-schematic-in-the-build-guide-design.md`,
  whose open question this answers by withdrawing it.
- **Evidence** his message of 2026-10-27, quoted complete rather than excerpted;
  G292's own `[READ]` of `orientation.ts`, re-read in this file rather than
  remembered.
- **Verified** **CONFIRMED by this writer** for the quotation and the
  cross-references. **RELAYED, not re-run:** the `orientation.ts` line number and
  the rail-constraint behaviour are G292's reading, not this writer's; they are
  quoted from that entry and have not been re-established against the current
  tree.
- **Why it is open** nothing is built. `preferredOrientation` still declines to
  answer for every non-rail part.
- **What would settle it.** **CRITERION, and it is his:** a two-terminal part on
  the signal path is drawn with its axis along the signal direction and is not
  facing against it, and the owner, looking at the rendered sheet, finds the flow
  followable. **MECHANISM, PARTLY TRIED AND EXPLICITLY NOT ENDORSED:** G292's
  probe gave every non-rail two-terminal part a blanket 90 degrees and cut
  fallback field placements from 26 to 17 across five boards - **but that entry
  says in terms that the probe is not the design**, because `RAIL_END_KINDS`
  exists to name the kinds the rule speaks for and widening it to "everything
  else" is the taste judgement `orientation.ts` forbids. **A real mechanism needs
  a signal direction for interior nets, which G292 records the IR as not
  carrying.**

### G303 - OWNER DIRECTIVE, 2026-10-27: a gate may refuse to RATIFY an output; it may not HIDE one. The output is still produced and classified as unratified

**HIS WORDS, verbatim:**

> *"this is a persistent pathology: a gate halts rendering and we never look at the picture so we
> can't tell if the gate is insane or not"*

and, when asked to proceed:

> *"We need to systematically reform how gates work before moving any further. Gates can still
> refuse to ratify an output, but they shouldn't **hide** the output. The output should still be
> available, but clearly classified as unratified"*

**HOW HE CAME TO IT, because the demonstration is the evidence.** Asked to try a layout change on
`pultec-low-boost`, this writer patched `elk.direction` to `DOWN` and ran the census. It refused.
Bypassing the junction gate surfaced a clearance gate; bypassing that surfaced an invalid-layout
throw in `blocks.ts`; bypassing that surfaced a fifth. **Four gates bypassed and no picture ever
appeared.** He named the pathology while that was happening.

**THE MEASUREMENT.** `[RAN]` `grep -rc "throw new Error"` over `lib/schgen`: **351 throw sites** -
168 in `render/`, 43 in `gates/`, 36 in `elk/`, 10 in `ir/`. Not all are of this class; a refusal
about bad INPUT has no drawing to preserve. The class this directive is about is the refusal that
fires AFTER a drawable geometry exists and discards it.

**WHAT IT COSTS TODAY, and it is not hypothetical.** Four of eleven boards refuse, and **nobody has
ever seen what any of them would have drawn.** Every census figure this project has quoted -
`0 of 11`, `1 of 11`, `2 of 11`, `5`, `6`, `7 of 11` - counts boards that PRODUCED a sheet, and the
remainder are invisible rather than bad. A refusal's text gets read in place of a drawing, which is
how this repository came to argue about an `UPPER_SNAKE` net-name rule and a BOM gate: `CLAUDE.md`
records four demands satisfied without anyone asking what they were for, every one caught by him.
**A gate whose output nobody can see is a demand that cannot be interrogated.**

**THE FIX SHAPE ALREADY EXISTS HERE, ON A DIFFERENT SUBJECT, AND IS THE PRECEDENT TO COPY.**
`docs/schematic/false-greens.md` mechanism 16 records a classifier whose unclassifiable bucket was
silently exempt, and the remedy that replaced it:

> *"inference was replaced by declaration plus a totality assertion. A block declares itself; every
> block is `VERIFIED`, `NOT-OUTPUT` or `FAILED`; and the suite asserts the three sum to the block
> count - which is exactly the property the hole violated."*

and the reason it prints the unclassifiable ones by name every run:

> *"precisely so that not checked can never be indistinguishable from checked and clean."*

**This directive is that sentence applied to drawings: UNRATIFIED must never be indistinguishable
from NOT PRODUCED.**

**WHAT IT DOES NOT SAY, so nobody reads it as a relaxation.** It does not weaken a gate. A sheet
that fails its checks still must not reach a build guide - that behaviour shipped at `f42c129` and
is correct, and becomes an INSTANCE of this rule rather than an exception to it. The gate governs
**ratification**, which is what may be shipped and built from. It does not govern **visibility**,
which is what may be looked at. Conflating the two is the defect.

**HOW AN UNRATIFIED SHEET ANNOUNCES ITSELF, decided by him the same day, with his reasoning
because the reasoning is the more transferable half.** Asked whether the mark should be a discreet
title-block field, a watermark across the drawing, or both - the objection to a watermark being
that it degrades the very drawing someone is trying to read:

> *"Both. A watermark over the drawing that declares the drawing defective is a critical safety
> signal to NOT USE the drawing at the bench. As such, an unusable schematic doesn't need to be
> easy to read—it just needs to be possible to read"*

**This resolves the tension by reframing it rather than trading it off.** Readability is what a
RATIFIED sheet is for. An unratified one has a different job - to be inspectable without being
mistaken for buildable - and for that job the degradation IS the signal. The objection assumed
legibility was the constant; he made safety the constant and legibility the thing that gives way.

**It also sets the bar for the watermark precisely: POSSIBLE to read, not easy.** So a mark heavy
enough that nobody could mistake the sheet for a build document, and light enough that the geometry
underneath can still be examined - which is the whole point of not hiding it.

**THE LINE BETWEEN DEFECTIVE AND MERELY UGLY, decided 2026-10-27, and it REFINES G300's "wonky"
ruling rather than reversing it.** Asked whether a value label printed over a wire makes a drawing
defective - the consequence being that 6 of the 7 drawings this repository produces would be
watermarked, leaving one clean:

> *"it's ugly but usable. I want to preserve the warning watermark for schematics that are
> incorrect or otherwise should not be trusted or used"*

**So the watermark is for CORRECTNESS, not legibility.** A drawing that is wrong about the circuit
must not be built from. A drawing that is correct and hard to read is a drawing, and it ships.

**G300 recorded him as saying *"if the schematics are wonky, it's worse than having nothing at
all"*, and the gate built on it (`f42c129`) withholds a sheet carrying ANY fallback field
placement. That gate is now too strict and is amended by this.** *Wonky* meant **do not trust
it**, not **hard to read**. Recorded as a refinement because the earlier ruling is not withdrawn -
a drawing that cannot be trusted still must not reach the bench - and because this repository's
practice is to show a narrowing rather than edit it away.

**THE REPOSITORY HAD ALREADY HALF-DRAWN THIS LINE AND NEVER FINISHED IT.** `CLAUDE.md` says of the
missing-junction class that it is *"the one class that must keep refusing, because it makes a
drawing WRONG ABOUT THE CIRCUIT"*, and **G291** records the spec reserving the touching-glyph case
to the owner as *"possibly a CORRECTNESS class rather than a crowding one"*. The distinction
existed in two places as an aside. This makes it the organising principle.

**MEASURED, AND IT IS THE LARGER HALF OF THIS DECISION.** `[RAN]` `bun tools/schgen/board-sheets.ts`:
the four boards that refuse today split across exactly this line.

| board | refuses on | class |
| --- | --- | --- |
| `pultec-mid` | `circuit is invalid` - `SW_MID` pin 12 | **not drawable** - no geometry exists |
| `transistor-preamp-buffered` | clearance: power-symbol value overlaps pin text | **ugly, usable** |
| `transistor-preamp-loop` | clearance: power-symbol value overlaps pin text | **ugly, usable** |
| `transistor-preamp-staged` | clearance: value overlaps a label | **ugly, usable** |

**THREE OF THE FOUR REFUSE ON LEGIBILITY AND SHOULD DRAW.** The census goes from `7 of 11` to
`10 of 11`, one not-drawable, and - today - **zero defective**: no board currently fails a
correctness check, so the watermark has no subjects. That is the right state for a safety mark and
not evidence it is unnecessary; the junction check fired on this writer's `DOWN` probe within the
hour.

**AND IT REACHES THE TWO BOARDS HE IS BUILDING NOW.** `pultec-low-cut` (1 fallback) and
`pultec-low-boost` (5) become usable, so their build guides carry a schematic page **before** any
arrangement work, rather than after it. The drawings remain hard to read and that work still
matters; what changes is that he has something at the bench in the meantime.

**THE THREE STATUSES, as this decision leaves them:**

- **not drawable** - no geometry exists, and the reason is printed. There is no picture to show.
- **defective** - the drawing is wrong about the circuit. Watermarked, and it does not ship.
- **usable** - the drawing is correct. It may be ugly. It ships, and its findings travel with it.

- **Found** the drawing loop, 2026-10-27, on the first layout change attempted.
- **Evidence** his three messages above, quoted complete; the four-gate bypass sequence, each
  refusal text read from the tool's own output; the 351-site count, `[RAN]` in this tree.
- **Verified** **CONFIRMED by this writer.** The bypasses were run here against the installed
  KiCad, each restoring its patched files in a trap and `git status lib/` checked clean after every
  one. **Nothing is relayed.**
- **Why it is open** nothing is built. A spec is the next piece of work.
- **What would settle it.** **CRITERION, and it is his:** every board under `boards/` produces a
  drawing a person can look at, and each is classified ratified or unratified with its findings
  named - so that no board is invisible merely because it failed a check. **MECHANISM, UNTRIED**
  and deliberately not specified here: whether refusals become a status carried on the artifact
  (as `SheetDrawing.fieldFallbacks` already is, which is this pattern working in one place), or a
  separate emit path, is a design question the spec answers.

### G305 - OWNER DIRECTIVE, 2026-10-30: a drawing is never withheld for a LAYOUT reason, and the agent holding it is not a qualified reviewer of it

**HIS WORDS, verbatim:**

> *"we need to get rid of this stupid refusal to generate on error. If I can't
> look at it, I cant decide if the refusal is for dumb reasons. Is the refusal
> because of an electrical problem or for a dumb invented layout "problem" that
> agents have no business deciding?"*

and, shouted, after an agent withheld a page over a layout measurement:

> *"STOP PASSING JUDGEMENT ON LAYOUT!!! DO NOT PASS JUDGEMENT ON LAYOUT!!!!! YOU
> MUST SHOW ME WHAT YOU THINK MIGHT BE WRONG!!!!!!!! YOU ARE NOT A QUALIFIED
> REVIEWER!!!!!!!!!!!!!!!"*

**WHAT IT RULES ON.** `lib/schgen/findings.ts`'s `classOf` already encodes his
line: the four crowding kinds are `usable`, the nine wrong-about-the-circuit
kinds are `defective`, and the mapping is *"the owner's and not this file's to
revise."* `tools/guide/schematic-source.ts` made the same decision a second
time, downstream, its own way - it withheld a build-guide page for ANY finding,
and again for any fallback field placement. Both arms are deleted; what
withholds now is `worstClass(findings) !== "usable"`, plus the two arms where no
artifact exists at all.

**THIS WAS ALREADY DECIDED IN G303 AND THE GUIDE DID NOT FOLLOW IT.** That entry,
2026-10-27, says of the same gate: *"G300 recorded him as saying 'if the
schematics are wonky, it's worse than having nothing at all', and the gate built
on it (`f42c129`) withholds a sheet carrying ANY fallback field placement. That
gate is now too strict and is amended by this."* The same entry also says *"a
sheet that fails its checks still must not reach a build guide."* **Two
sentences in one entry, disagreeing, and the code kept the stricter one for
three days.** The rule that survives is his: the sheet that must not reach a
build guide is the `defective` one.

**WHAT IT DOES NOT SAY.** It does not open the build guide to a drawing that is
wrong about the circuit. `EVALUATING-DRAWINGS.md` §3 permits exactly one ground
for withholding a drawing - an electrical fault - and that ground is kept. Nor
does it touch the watermark: `markBandText("usable")` returns `null` already, so
a crowded sheet carries no mark and never did.

- **Found** 2026-10-30, on `feature/schematics-tooling` (PR #20).
- **Evidence** his messages above, quoted complete; `lib/schgen/findings.ts`'s
  `classOf`; the two deleted arms, which are in git at the commit this entry
  lands in; `DEVELOPMENT-LOG.md` §2, where the same gate hid a whole drawing
  over a label touching a pin number while a value rendering ambiguously passed
  ungated.
- **Verified** **CONFIRMED by this writer.** The arms were read in the file, the
  new behaviour is asserted in both directions by
  `tests/guide/schematic-class-gate.test.ts`, and the eleven drawings were
  exported and are on disk under `build/schgen-boards/`.
- **Why it is open** it is a standing directive, not a defect, and one question
  under it is still his: `tools/schgen/generate.ts`'s strict `generate()` also
  refuses on a `usable` finding. It hides no picture - the census writes the
  same drawing - but it decides whether an unratified drawing may be COMMITTED
  into a circuit directory, which that file records as *"a decision nobody has
  taken."*
- **What would settle the open part.** **CRITERION:** whether a marked,
  unratified drawing belongs in a committed circuit directory. **MECHANISM,
  UNTRIED:** one condition in `generate()`, narrowed the way the guide's was.
  `docs/research/2026-10-30-no-layout-withholding.md` carries the full audit of
  every gate that can withhold, suppress or mark a drawing.


### G306 - OWNER DECISION, 2026-10-30: `lib/schgen/` and `tools/schgen/` are DELETED, and the reason is the honey pot rather than the code

> *"I feel like we should throw away schgen - it has never worked well. Our new
> process works MUCH better"*

and, on how:

> *"refactor whatever is used elsewhere to a more suitable library location. I
> don't want it acting as a honey pot for agents to start thinking it's how this
> project generates schematics."*

**The second quotation is the operative one and it is a statement about what a
file's existence TEACHES, not about whether its code runs.** A large, plausible,
well-documented generator sitting in `lib/` is read by the next agent as the way
this project draws schematics. It was that, and it is not any more.

**The verdict behind it**, the same day, on the eleven `lib/schgen/` pages shown
beside the five build guides: *"the drawings in the build guides are MUCH better
than the lib/schgen pages you just showed me."* Comparing two drawings is the
reviewer's act, and he made it.

**What draws now:** copperhead drafts, akcli-kicad repairs, the loop `TOOLING.md`
describes. Five approved Pultec pages came out of it; `drafted/pultec/` holds
them and the build guides print them.

**THE MEASUREMENT THIS ENTRY FIRST CARRIED WAS WRONG, and it is corrected here
rather than edited away, because how it was wrong is the useful part.** It read:
*"`make check` does **not** touch schgen - zero mentions in a full run - and the
netlist round-trip is `tools/perfboard/`'s `netlist-agrees`, not schgen's."*

**That rested on grepping a `make check` log for the string `schgen`. A log
records what a tool PRINTS, never what it IMPORTS, so the check could not have
failed.** It is the exact class this repository catalogues as a false green, and
this writer produced it while warning subagents about the class.

**Measured properly, with a control: `make check` executes schgen five times
every run.** `make/board.mk`'s `netlist-agrees` runs
`tests/circuits/<board>.test.ts` for every board declaring an `"sch"`; all five
Pultec boards do; all five delegate to `tests/circuits/drafted-sheet.ts`, which
imports `lib/schgen/gates/round-trip.ts`, `ir/build.ts`, `lock/annotate.ts`,
`render/library.ts` and four `tools/schgen/` modules. Control: moving
`round-trip.ts` aside gives `Cannot find module`, `0 pass / 1 fail`; intact it is
`5 pass / 40 expect()`, and that block appears five times in the log.

**FOUR GUARDS ON THE FIVE APPROVED PAGES RIDE ON IT**: each page's bytes against
the digest its `RECORD.md` binds it to; that its netlist came from that sheet and
no other file; that every component and net agrees with the model; and that the
known disagreements are exactly the expected ones.

**A second claim in the first version was also wrong**: four of the five sheet
digests are NOT in `docs/schematic/verdicts.md`. The binding lives in each
board's `RECORD.md`, deliberately - *"a hash copied into a test file is a second
place for one fact to be wrong."*

**The sizes hold**: `lib/schgen/` 110 files / 22,365 lines, `tools/schgen/`
81 / 17,674, `tests/schgen/` 152 / 26,141. **And the reach is not the size**:
the comparison core those guards actually need is 1,958 lines, 3,969 with the
authoring types ten `circuits/` files import - but taking the board gates'
imports as written pulls 22,836, because four glue functions in `tools/schgen/`
import the generator wholesale. 164 source files, 36,479 lines, 134 test files, 25,157
test lines. Four live consumers reached into it for utilities unrelated to
drawing, and those were relocated rather than deleted.

- **Found** 2026-10-30, after the layout-withholding gate was removed and all
  eleven generated pages were put in front of him for the first time.
- **Evidence** his words above; the eleven rendered pages; a full `make check`
  run with no schgen in it; the dependency sweep.
- **Verified** **CONFIRMED by this writer** for the dependency measurements,
  which were run here. The verdict is his.
- **Why it is open** it is a directive, recorded so it is not re-opened. A later
  agent proposing to restore a model-to-sheet generator should read this first.
- **What would settle it.** Nothing to settle - it is a decision. **What would
  REVERSE it is his instruction and nothing else**, and the deleted code is in
  git history, not gone.

---

### G307 - OWNER RULING, 2026-10-31: J1's own ground symbol STAYS, and the agents' standing objection to it is overruled

> *"The ground on J1 is fine"*

**What was asked.** On every Pultec page the input/output connector `J1` carries
its ground pin into a **ground symbol of its own** rather than onto the shared
ground line the way `J2`'s pins do. He was shown a crop of the low-boost page -
`J1` pin 5 running a short wire west into its own `GND` triangle, with `J2`'s
joined grounds visible below it for comparison - and asked whether it keeps its
own symbol or joins the shared ground.

**Why it was asked, and this is the part worth keeping.** This was not an agent
noticing something and wondering. It was an agent's own objection, raised by the
agent, which the agent could not defend. The low-boost record, 2026-10-29, filed
it as *"the weakest defence of the four and flagged for overrule rather than
defended"* - and it was flagged against his own earlier directive on that page:

> *"we dont need five discrete ground symbols here. one will suffice if all the
> wires connect."*

The other grounds were consolidated under that directive. This one was left
standing with a note saying so.

**What the ruling does.** It overrules the objection and closes the item. The
symbol stays. It also fixes the scope of the five-grounds directive above: that
directive was about a cluster of stacked symbols on one node, not a rule that a
page carries one ground symbol - which is how an agent had been reading it
against `J1` for four consecutive pages.

**What it does NOT do.** It is not a verdict on any page, and it is not recorded
in `docs/schematic/verdicts.md`, which binds verdicts to a sheet's sha256. The
five pages were separately re-approved the same day and that is recorded there.

- **Found** 2026-10-31, on being asked to explain the carried item in plain
  terms.
- **Evidence** his words above; the rendered crop he was shown; the symbol
  positions measured off all five committed sheets - `J1`'s nearest ground
  symbol is **11.4 mm** away on every one of the five, which is the same
  arrangement on each.
- **Verified** **CONFIRMED by this writer** for the measurements, which were run
  here. The ruling is his.
- **Why it is open** it is a ruling, recorded so it is not re-raised. **It had
  been carried unresolved onto five pages across three days**, listed each time
  under *"stated to him as not done, and not objected to"* - which is not
  approval, and is why it kept coming back.
- **What would settle it.** Nothing to settle. **A later agent that finds J1's
  separate ground symbol and thinks it should be consolidated has found this
  entry's subject, not a defect.**

**One naming detail, because it will confuse the next reader.** The records call
this symbol `#PWR01`, which is right on `pultec-hi-boost`, `pultec-hi-cut`,
`pultec-low-cut` and `pultec-mid`. On `pultec-low-boost` it is **`#PWR02`** -
the designators were reassigned at some point and that page kept the older
number. Same symbol, same ruling. Identify it by what it is attached to, not by
its designator.

---

### G308 - OWNER RULING, 2026-10-31: no `BOARD=<name>` on `make draw`, or on anything else. The directory is the context

> *"I hate using environment variables"*

**What was asked.** The approved institutionalisation spec and plan specified
`make draw BOARD=<board>`. He was shown the two forms side by side and asked to
confirm or overrule:

```
make -C boards/pultec-mid draw     follows the existing convention
make draw BOARD=pultec-mid         what the plan asked for
```

**The ruling is the first form.** The verb takes no board argument. `$(CURDIR)`
is the whole of the context, exactly as it is for `check`, `bom` and `cuts`, and
a board is acted on from outside with make's own `-C` flag.

**PRECISELY WHAT HE REJECTED, because the terminology will mislead a later
reader.** `make draw BOARD=x` passes a **make variable** on the command line,
not an environment variable in the shell sense; `BOARD=x make draw` would be the
environment-variable form. **Both are the rejected shape** and the distinction
does not rescue either - what he rejected is naming the board anywhere but by
standing in its directory. An agent that proposes `BOARD=` again on the grounds
that it is "not really an environment variable" has found this paragraph.

**This repository had already written the rule down twice, with its reason, and
an agent wrote a spec against it anyway.** `make/board.mk`:

> *"`$(CURDIR)` is the whole of the context - no `BOARD=<name>` variable,
> because two ways to say which board is two places for one fact to be wrong."*

and `make/perfboard.mk`:

> *"TO ACT ON A BOARD FROM OUTSIDE ITS DIRECTORY, use make's own flag:
> `make -C boards/pt2399-core check`. That is the same mechanism driven from
> elsewhere, not a second one - there is deliberately no `BOARD=<name>`
> variable."*

**That is the part worth keeping.** The conflict was caught by a pre-flight
conflict scan before the plan's first task was dispatched, not by the spec
review and not by the owner's approval of the spec - he approved a document that
contradicted his own Makefile, because the contradiction was three files away
from the sentence. **A spec adding a verb to an existing file is checked against
that file's own stated conventions before it is written**, which is cheap and
was not done here.

- **Found** 2026-10-31, in the pre-flight conflict scan for
  `docs/superpowers/plans/2026-10-30-institutionalise-draughting.md`, committed
  at
  `docs/superpowers/plans/2026-10-30-remove-schgen-execution/next-plan-preflight-scan.md`.
- **Evidence** his words above; the two Makefile comments quoted verbatim, both
  read at `HEAD`.
- **Verified** **CONFIRMED by this writer** for the Makefile quotations, which
  were read here. The ruling is his.
- **Why it is open** it is a ruling, recorded so the `BOARD=` form is not
  reintroduced by the next agent that finds naming a board from elsewhere
  convenient.
- **What would settle it.** Nothing to settle. The spec and the plan are amended
  to match, with the old wording shown struck rather than edited away.

**The cost if this turns out wrong, stated rather than hidden.** If drawing ever
needs to act on several boards at once from a directory that is not a board,
the verb needs an argument after all. The shape already available for that is
`check`'s: an aggregate directory walks downward from wherever it is run. That
is the answer to reach for, not `BOARD=`.

---

### G309 - OWNER DECISION, 2026-11-01: copperhead's dependency tree is ACCEPTED, and the reason is the threat model rather than the count

> *"The copperhead dependency tree is fine. We're not running production
> software in a data center"*

**What was put to him, and why it was put at all.** `npm audit` in copperhead's
own checkout reports **22 vulnerabilities - 3 low, 6 moderate, 10 high, 3
critical** - in packages this repository did not choose and does not pin
individually. He was shown that measurement with the vendoring alternative
beside it.

**THE SECOND SENTENCE IS THE RULING AND THE FIRST IS ONLY ITS CONCLUSION.** He
did not weigh 22 against some threshold. He named the **threat model**: this is
a bench tool that draws schematics on one person's machine, run by hand, with
no network service, no untrusted input and no third party relying on it. A
dependency advisory describes what an attacker could do to a host that is
exposed; nothing here is exposed. **An agent that finds this entry and proposes
vendoring, pinning the transitive tree, or gating a drawing on an audit has
found this paragraph**, and the thing to re-examine is whether the threat model
still holds, not whether the number has gone up.

**THIS CORRECTS AN ACCEPTANCE AN AGENT WROTE ON HIS BEHALF, which is the part
worth keeping.** `TOOLING.md` already stated that choosing the install script
over vendoring *"accepted it along with everything else upstream changes"*. It
did not. His recorded word, *"install script"* on 2026-10-30, answered **how to
pin copperhead and akcli** - the question on the table was vendoring versus
installing, not whether an unaudited transitive tree was acceptable. **Those are
two different questions and only the first was ever asked.** A whole-branch
review caught the substitution and said so rather than letting it stand; the
decision is now actually his, and `TOOLING.md` cites this entry instead of
inferring consent from a sentence about something else.

**The general form, because this will happen again.** An agent writing down a
consequence of a decision is doing its job. An agent writing down that the owner
**accepted** a consequence he was never shown is authoring his judgement, which
`CLAUDE.md` forbids in the same breath as acceptance criteria. The tell is the
word *accepted* attached to a thing no quoted sentence of his mentions.

- **Found** 2026-11-01, by the institutionalisation plan's whole-branch review,
  which flagged it as evidence to put to him rather than as a question to invent.
- **Evidence** his words above; `npm audit` run for real in
  `draughting/copperhead/` by two independent agents, both returning the same
  counts.
- **Verified** **CONFIRMED by this writer** for the audit figures, which were
  re-run here. The decision is his.
- **Why it is open** it is a decision, recorded so it is not re-raised every
  time someone runs `npm audit` and sees a red number.
- **What would settle it.** Nothing to settle. **What would REOPEN it is a
  change in the threat model** - copperhead becoming something this repository
  ships, exposes to a network, or runs against untrusted input - and not a
  change in the advisory count.

### G310 - OWNER DECISION, 2026-11-10: Microsoft SchGen answered - harder and more expensive to use than the current discipline, and less useful output. This RESOLVES G304, which is deleted

> *"I don't really care if schgen works on cherry-picked or toy circuits; I want
> to know if it's useful as a general purpose schematic generator"*

> *"No, I think I have my answer. It's harder and more expensive to use than our
> current discipline and produces less useful output."*

**G304 parked SchGen on hardware, and the hardware question was then answered.**
The merged model was served on GKE (4x L4, vLLM, behind Kinference) and asked to
draw the five approved Pultec boards, three attempts each. **0 of 15 attempts
produced a page**: every model-written program raised before a sheet was
written. Input fidelity (token for token against SchGen's own prompt path) and
token identity on every response were verified, so the result is attributed to
the model as run by its authors' method, not to serving. The record is
`docs/superpowers/plans/2026-11-09-schgen-drawing-trial-execution/`, the spec
with its departures is `docs/superpowers/specs/2026-11-09-schgen-drawing-trial-design.md`.

**He declined two further runs, and the reasons are his:** a control on
SchGen's own examples (the first quote - he does not care about cherry-picked
circuits), and a follow-up with glue for the shallow failures (prose before the
code, typographic characters, lower temperature) - *"I think I have my answer."*

**What his answer compares against is "our current discipline"**, which is
`TOOLING.md`'s loop. He did not say SchGen can never be useful, and an agent
must not write that he did - see G309 on attaching *accepted* (or here,
*rejected*) to a thing no sentence of his says.

**G304 is deleted with this entry** because its criterion, a machine capable of
running it, was met. Its measurements (adapter on the MoE experts, the custom
GGUF converter, the mispacked cautionary artifact) are in
`docs/research/2026-10-29-schgen-model-running.md`, and the entry itself is at
`git show 366ba4c:docs/known-gaps.md`.

- **Found** 2026-11-10, his reply after seeing the five presentation images.
- **Evidence** his words above, quoted complete; the execution record named above.
- **Verified** **CONFIRMED by this writer**: the outcomes, token identity and
  failure stages were read from each attempt's `manifest.json` and `emitter.log`.
- **Why it is open** it is his decision, recorded so SchGen is not re-proposed
  as the drawing path without something new to show him.
- **What would REOPEN it** a new SchGen release, or a different model, that he
  asks to see - not an agent's view that the glue run would have changed the
  answer.

### G311 - OWNER DIRECTION, 2026-11-10: on the h7 platform, drawings come first, and no circuit question reaches him without one

> *"I want to be able to review schematics generated by our canonical discipline
> as soon as is feasible. That will be the first asset I will actually be able to
> review as a human."*

> *"I don't care what order you execute in… just know, that I can't make any
> informed review decisions until I can see schematics. I can't read your
> internal circuit encoding—which is fine. But I will have nothing to critique
> until schematics are available"*

> *"There has been an ENORMOUS effort in this repo to establish a canonical
> practice for generating schematics. We will NOT be relitigating ANY of that
> (unless we find a need to improve it)"*

**He then answered two attempts to ask him circuit questions anyway with the
same question back**, after being asked whether he wanted any board changed from
the pedals design, and again after being asked whether the first drawing should
wait for the module-interface freeze his earlier order of work (pedals O-10)
puts before the carrier: *"What did I just say about what I need in order to
evaluate the circuit designs?"* and *"What did I just say about my ability to
evaluate circuits?"*

**What this binds.** The order of work on the h7 boards is the controller's, and
is chosen to put drawn pages in front of him soonest. O-10's sequence (freeze
the contract, then the carrier, then the split schematics) does not hold drawing
back: pages are drawn against the draft contract, the freeze proceeds alongside,
and a page the freeze changes is redrawn. Anything the ported documents leave
open is settled by a labelled controller ruling, visible on the page he
reviews, and never put to him as a question about a circuit he cannot see.
`docs/superpowers/specs/2026-11-10-h7-platform-models-and-schematics-design.md`
is the design that carries it out; `docs/h7-platform/decisions.md` O-10 records
the amendment.

- **Found** 2026-11-10, in the phase 2 design conversation.
- **Evidence** his words above, quoted complete.
- **Verified** **CONFIRMED by this writer**, who asked both questions.
- **Why it is open** it is his direction, recorded so the next agent does not
  ask him circuit questions before the pages exist.
- **What would REOPEN it** his own word, not an agent's view that some question
  is too important to wait for a drawing.

### G312 - OWNER DECISION, 2026-11-13: the `pt2399-core` PCB takes the STANDARD M3 mounting hole - 3.2 mm, with a 7.0 mm washer envelope - and the reason is that the board is a prototype

> *"ok, then use the standard m3 hole. It doesn't matter that much. I have both
> sizes and this is for prototyping"*

**This answers the open question raised against the Phase 1 plan the same day** -
which mounting hardware is fitted - and it is recorded because it fixes board
geometry, so an agent that loses it would re-ask it and stall the layout behind
it.

| Quantity | Value | Source |
| --- | --- | --- |
| hole | **3.2 mm**, non-plated | the standard M3 clearance; `MountingHole:MountingHole_3.2mm_M3` is exactly this |
| envelope, from the washer | **7.0 mm** | M3 flat washer, DIN 125 Type A / ISO 7089 - 3.2 mm ID, 7.0 mm OD |

When sourcing, two neighbours are easy to grab by mistake: **DIN 433 / ISO 7092**
is the small series at 6.0 mm OD, **DIN 9021** the large series at 9.0 mm OD.
Either changes the envelope.

**HE ASKED FOR 8-32 FIRST, AND THE REVERSAL IS THE PART WORTH KEEPING.** On being
shown what the larger fastener cost - a 4.5 mm free-fit hole and an **11.51 mm**
envelope from the #8 SAE washer, nearly double the M3 exclusion at each of four
corners on a small board - he chose the smaller hole on the grounds above: he
owns both sizes, and this board is for prototyping. **The durable rule is his
reasoning, not the number**: on a prototype whose purpose is trying
configurations, hardware that costs board area loses to hardware already in the
drawer. An agent must not read this as a standing preference for M3 on boards
that are not prototypes.

**ONE MEASURED TRAP THIS ENTRY EXISTS TO STOP BEING REDISCOVERED**, and the
8-32 excursion is what exposed it: **a stock footprint's courtyard is not the
envelope.** Every stock mounting-hole courtyard in the KiCad 10.0.5 library
models the **screw head**, and heads are smaller than washers. For 8-32 the gap
was 9.5 mm of courtyard against an 11.51 mm washer - **2 mm short, silently**,
with every check still passing. For M3 it is 6.9 mm against 7.0 mm, which is
why this board uses the stock footprint and takes its keepout from the washer
instead of cutting a custom one. **Whether the gap matters is a property of the
fastener, not of the library, so it is re-measured whenever the fastener
changes** - this entry is not a finding that stock courtyards are fine.

Related, and the reason the Phase 1 DRC reader validates the report's
`ignored_checks` field: **`missing_courtyard` is in KiCad 10.0.5's DEFAULT
ignored-checks set**, so a mounting-hole footprint reaching the board with no
courtyard at all raises nothing, and the envelope check would silently not
exist.

**Where this is implemented** `docs/superpowers/plans/2026-11-12-agent-pcb-place-and-route-phase-1.md`,
Task 3 (the fabrication standard's NPTH row), Task 7 Step 1 (the approved
derivation rule, which carries both diameters) and Task 8 Step 2 (the final
coordinates and the keepout).

### G313 - OWNER DECISION, 2026-11-13: `pt2399-core` is built with a DIP-16 SOCKET, not a soldered PT2399

> *"yes to the dip-16 socket"*

**A socket shares the IC's land pattern, so this is a parts-list fact and not a
layout one.** The board carries one `DIP-16_W7.62mm` footprint either way;
whether an IC or a socket sits in it is decided when the board is stuffed. That
is why this could be asked late and answered without a respin, and an agent
should not treat it as a geometry input.

**Where it lands** `boards/pt2399-core/bom.json` gains the socket as an
`extras` line beside the PT2399's own `lines` entry, and `parts/` gains a
catalogue entry for the socket with sourcing evidence, as for any part.

**The one physical consequence** the PT2399 sits roughly a socket's height
higher. If anything is ever mounted over it, clearance is measured to the
socketed height rather than the bare IC's.

**Why he was asked at all** the board exists to prototype configurations, where
a swappable delay IC is worth a line in the parts list - `G312` records the same
reasoning applied to the mounting hardware on the same day, and it is the same
principle: a prototype's purpose governs its cheap choices.

### G314 - OWNER DECLINATION, 2026-11-13: he will NOT set the ground-pour thresholds, so the pour measurements gate NOTHING - and this is not a delegation to an agent

> *"I don't care about pour thresholds"*

**Asked whether he wanted to set acceptance criteria for `pt2399-core`'s ground
pour - continuity around `U1`, the narrowest bridge between pour regions, spokes
per through-hole ground pad, and whether the supply bypass return rides the pour
- he declined.** The measurements are still taken and still reported beside the
render. They gate nothing, indefinitely.

**THE TRAP THIS ENTRY EXISTS TO PREVENT: reading "I don't care" as "you
decide."** It is not. The rule that would have to be overridden -
**an agent may never author the acceptance criteria for the artifact it is
producing** - is this project's standing invariant, stated in `CLAUDE.md`, and
it is not a gap left open for want of an owner's attention. A declination
removes HIS pass mark; it does not authorise an agent's. So the pour has **no**
threshold rather than an agent-written one, and an agent that later proposes one
because "nobody set it" has reproduced the exact failure `CLAUDE.md` describes:
every check passing because the agent chose what the checks were.

**WHY THIS IS SAFE AND NEEDS NO ESCALATION, which is the other half.** The gates
that decide whether this board is sound are untouched by it: schematic parity,
DRC at error severity against the fabrication standard, and unconnected items. A
pour bad enough to matter is visible in the render he reviews, and
`EVALUATING-DRAWINGS.md` already governs how a ruling on a drawing is made and
by whom. The declination costs an informational gate, not a real one.

**NOBODY ASKS HIM AGAIN UNPROMPTED.** A question he declined is not a closed
question, but re-asking it costs his attention and stalls the work behind it.
What would REOPEN it: his own request, or a measured pour he looks at and
objects to - not an agent's view that thresholds would be tidier.

### G315 - OWNER DIRECTIVE, 2026-11-13: he assembles these boards BY HAND, so parts need room between them - and this binds EVERY output class, not the one it was first recorded against

**HIS WORDS, and he had to say them twice.** 2026-11-13, on the `pt2399-core`
THT PCB:

> *"remember that I have fingers, so I need enough room between parts to use my
> fingers. I'm not a pick and place machine"*

And the figures, when asked what number he wanted:

> *"Use 2mm min spacing and increase the board size to 150mm x 100mm"*

**THE REASON THIS IS AN ENTRY AND NOT JUST A NUMBER: THE SAME DIRECTIVE WAS
ALREADY ON RECORD AND DID NOT REACH THE PCB PATH.** `lib/stripboard/seed-area.ts`
carries it in nearly the same words, from 2026-10-15:

> *"I try to cluster related parts, AND I try to give myself room to work. I have
> actual fingers-I'm not a pick and place machine."*

with his priority beside it - *"Clustering is nice, but secondary to ease of
assembly"* - and it is ENFORCED there, in the stripboard seed builder's tier
order. The PCB place-and-route path, brought into this repository three weeks
later, had no equivalent. **So a directive recorded against one output class did
not reach another, nothing in this repository checked for that, and the cost was
that he had to repeat himself.** The five output classes in `CLAUDE.md` -
topologies, schematics, perfboard, THT PCB, SMD PCB - are five places a build
constraint has to land, and the next one to miss this is the SMD path, where
"room for fingers" means something different again and where nobody has asked
him what it means.

**WHAT THE PCB HAD BEFORE THE RULING, AND NOBODY CHOSE IT.** 0.25 mm. The
placer's `--clearance` flag means *min courtyard gap*, but its default is the
board's Default net-class **copper** clearance, so part-to-part spacing was
silently inheriting a copper-to-copper electrical rule. Measured on a clean
65 x 50 seed before the ruling: tightest pair 0.318 mm courtyard to courtyard,
about 0.8 mm body to body, with 6 of 24 parts inside 0.5 mm of a neighbour.
**A figure that arrives by inheritance from an unrelated rule is worse than one
nobody set, because it looks deliberate.**

**WHY HIS STRIPBOARD TOLERANCE DOES NOT TRANSFER, in his own words.** His built
stripboard layouts mostly leave parts touching - 14 of 16 parts on
`transistor-preamp-feedback` are adjacent to their nearest neighbour with no
free hole between - and `seed-area.ts` therefore makes crowding a PREFERENCE
rather than a refusal. The reason it can: *"Don't worry about body collisions on
the stripboard. It's extremely flexible."* A stripboard part can be jostled
aside; a drilled hole in a fabricated board cannot. **So the PCB gets a refusal
where stripboard gets a tier, and reading the stripboard tolerance as the
general rule would have been the wrong generalisation of a true measurement.**

**EVIDENCE, and it is a check that could have failed.** Seeds 0-7 at
`--clearance 2.0` on his 150 x 100 board: **3 clean of 8**, every failure a
single named cap (C1 or C2, the known structural pair where both bridge +5V/GND
and U1 has one +5V pin), eight decap seats on every run, and no `legality`,
`zone_containment`, `edge_connector` or unseated part - so it meets the Task 8
evidence bar on both of its clauses. On a clean seed the achieved minimum gap is
exactly **2.000 mm** with nothing below it. The earlier candidate rectangles
could not take 2.0 mm: 65 x 50 gave **0 of 8** and pulled a third cap (C4) into
the failures; 50 x 80 gave 3 of 8. At 3.0 mm nothing produces a clean seed and
J1 can no longer reach its edge setback. **2.0 mm therefore sits inside the
feasible range rather than at its edge, which is the thing worth knowing if it
is ever questioned.**

**THE TRADE, because both sides of it are his.** Spacing pushes the bypass caps
away from U1, so this rule fights `decaps.max_distance_mm` of 10.0 mm and the
decap rule is what fails first as spacing rises. Neither is an agent's to relax
to make the other reachable.

**THE BOARD SIZE IS A DECISION, NOT A DERIVATION.** Nothing measured
150 x 100 mm. On the DELIVERED board the 24 circuit parts span
**50.84 x 57.80 mm**, which is **19.6%** of its area. It supersedes the plan's
two-pass step that brought the board edge in to the placed extent: the size is
now an input he set, not an output a task computed.

> **CORRECTED 2026-11-13, AND THE OWNER WAS TOLD THE WRONG FIGURE BEFORE IT WAS
> CAUGHT.** This paragraph read *"about 42.7 x 66.6 mm of it, so roughly a
> quarter of the area carries the circuit. He was told that figure."* The area
> claim survives at 19.6%; the dimensions do not. **42.7 x 66.6 mm was a real
> measurement of the WRONG ARTIFACT** - a throwaway probe seed placed on a bare
> 150 x 100 rectangle before the mounting holes and the final geometry existed,
> not the placement that was adopted. No seed in the sweep produces it. Found by
> the Task 8 reviewer, re-measured independently by the controller, and reported
> to the owner as a correction.
>
> **THE LESSON IS NOT THE 8 MM.** A figure measured on a scratch file and then
> quoted about the deliverable is indistinguishable, in prose, from one measured
> on the deliverable - which is this file's own standing argument for why a
> measurement belongs in a tool that re-runs it rather than in a sentence. The
> controller wrote that argument into the criteria files in the same sitting and
> then broke it here.

**WHERE IT IS RECORDED, since this register is not what binds.**
`circuits/pt2399-core/placement-rules.json` `separation.part_to_part` carries the
2.0 mm with his words and both intended mechanisms;
`circuits/pt2399-core/floorplan-intent.json` `envelope.size_mm` carries the
150 x 100 as a SIZE and not a rect, because a rect carries an origin and an
origin is the board coordinate that file's whole design keeps out. Commit
`29cf4c7`.

**WHAT WOULD SETTLE IT - and the criterion is not the mechanism.** The
CRITERION: no two parts' courtyards closer than 2.0 mm on the delivered board,
checkable without trusting the tool that placed them. The MECHANISM, which is
this writer's guess and is recorded as such: the placer's `--clearance 2.0` as a
hard veto, plus a KiCad `(constraint courtyard_clearance (min 2mm))` custom
design rule as the independent second check.

**BOTH ARE NOW MEASURED AND BOTH ARE NOW ENFORCED - AMENDED 2026-11-13, the
same day, and the superseded wording is kept because an entry whose own
"not yet" clauses have quietly come true is the failure this register was cut
down for.** It read: *"The constraint is confirmed present in the pinned KiCad
10.0.5's own documentation; what violation type it REPORTS is NOT yet
measured"*, and then *"NEITHER NUMBER IS ENFORCED AT THE TIME OF WRITING ... No
tool compares the declared size to the board's Edge.Cuts; no tool yet carries
the courtyard rule."* **Both sentences were true when written and both were
false within hours**, which is exactly why the project's rule sends a
measurement to a tool and not to prose. What is true at this amendment:

- `courtyard_clearance` **reports as `courtyards_overlap`**, at error severity -
  measured against the pinned KiCad rather than reasoned from its docs. That
  type was ALREADY in `tools/pcb/drc-policy.ts`'s required-checks list, so
  nothing was widened to fit, which was the hazard the struck clause existed to
  guard. Verified in both directions: clean at 2 mm, 24 violations naming the
  rule at 2.5 mm.
- `circuits/pt2399-core/pt2399-core.kicad_dru` carries the rule, is generated
  from the approved figure, is compared BY CONTENT as a prerequisite of every
  DRC make target, and refuses when missing or loosened.
- `tools/pcb/resolve-intent-zones.ts` compares the board's Edge.Cuts against
  `envelope.size_mm` and refuses a mismatch, ignoring the origin by design.
- The minimum gap on the delivered board meets the floor, and **the figure that
  stood here is withdrawn rather than corrected.** It read *"Independently
  measured minimum courtyard gap on the delivered board: 2.0000 mm, zero pairs
  below it"* and **named no method**, so the next reviewer could not reproduce
  it: KiCad's own `courtyard_clearance` measure reports about **2.0100 mm**.
  Neither number is wrong. 2.0000 mm is the minimum separation of axis-aligned
  courtyard BOUNDING BOXES, which enclose the courtyard and so give a lower
  bound; KiCad compares the courtyard outlines themselves. **An unattributable
  measurement in a register entry is this file's own named failure mode**, and
  the controller wrote one into an amendment whose subject was stale claims.
  The authority is `tests/pcb/courtyard-rule.test.ts` and
  `make drc-unrouted-pt2399-core`, which fail when the floor stops being met.

**WHAT IS STILL UNCHECKED, stated so this amendment does not overclaim in the
other direction:** `tools/pcb/fab-standard.ts` reads no `.kicad_dru` at all, so
this board's rule is gated by a make prerequisite and nothing else and a second
board gaining one would get no check - recorded in that file's own "WHAT THIS
FILE DOES NOT CHECK" section, and deliberately not solved, there being no second
board.

**ON OPEN FINDINGS, THIS ENTRY POINTS AT THE REVIEWS AND NAMES NOTHING,
DELIBERATELY.** The live record is
`.superpowers/sdd/2026-11-12-agent-pcb-place-and-route-phase-1/` during
execution and, once committed,
`docs/superpowers/plans/2026-11-12-agent-pcb-place-and-route-phase-1-execution/`.
**That path was written as the literal placeholder `<plan-name>-execution/`** -
the same defect class as the `<pre-placement commit>` placeholder this plan had
just made an implementer fix in `make/pcb.mk`, committed by the controller in
the act of correcting placeholder defects. Named in full here because a
placeholder in a pointer is indistinguishable from a path until someone tries
to follow it.
**An earlier version of this paragraph named a specific open defect - that
`place-mounting-holes.ts` would silently delete a real footprint carrying a
single non-plated pad - and it was fixed NINETEEN MINUTES LATER, in the same
push.** A reader following it would have gone after a closed, tested defect. The
re-review that caught it noted the sentence was time-scoped in its own wording,
so it was not strictly the staleness this amendment is about; it is struck
anyway, because **a register entry is the wrong instrument for the state of a
defect that is actively being worked**, and the right lesson is to point at the
record that moves rather than to copy a snapshot of it. (The underlying defect
also turned out to recur one predicate-width over - deletion keyed on a part's
SHAPE rather than its IDENTITY, so an all-non-plated heatsink or DIN-rail
adapter was removed just as silently - which is a second argument for not
naming defect states here: the sentence would have been wrong, then right
again, then wrong.)

### G316 - OWNER DECLINATION, 2026-11-21: he removed the `courtyard_clearance` rule from the board he hand-laid, so the judgement **G315** delegated to a DRC rule is one he makes himself when the layout is his

**His words, verbatim:**

> *"I removed the courtyard rule because I don't need it for hand layout. I can
> make those judgements myself."*

Said after he adopted the routed candidate on 2026-11-17 to edit by hand -
*"some of the layout choices are a little odd, so I want to start with one of
them and make manual edits"* - and after the board he hand-laid went to PCBWay
for fabrication.

**WHAT THIS WITHDRAWS, AND WHAT IT LEAVES STANDING.** **G315** is the directive -
he assembles these boards by hand, so parts need room between them - and it is
NOT withdrawn. What he removed is one of the two mechanisms
`circuits/pt2399-core/placement-rules.json` `separation.part_to_part.enforced_by`
names at that one figure: the KiCad `(constraint courtyard_clearance (min 2mm))`
custom design rule, on a board he placed himself. The figure stays in the
approved rules and the PLACER is still held to it, which is the case the
directive was recorded for - **an agent cannot see whether two parts leave room
for fingers, and he can.** The claim to retire is not the spacing; it is the
assumption that the shipped board's spacing needs checking independently of the
person who placed it when that person is the one who will solder it.

**THE TOOLING HAD IT THE OTHER WAY ROUND, AND THAT IS THE DEFECT HIS SENTENCE
EXPOSED.** `tools/pcb/courtyard-rule.ts` verifies the `.kicad_dru` beside the
BOARD, and `make/pcb.mk` made that verification a prerequisite of
`parity-pt2399-core`, `drc-pt2399-core` and `drc-unrouted-pt2399-core`. So
emptying that file did not loosen a check: it stopped three unrelated checks
from running at all, each exiting non-zero while naming a drift the owner had
authored. The mechanism was built to catch an agent or a tool quietly loosening
the rule - a real failure, and the one `./fab-standard.ts` exists to catch in
the `.kicad_pro` - and it could not tell that case from the owner withdrawing
his own criterion. The dividing line it needed is the one
`tests/pcb/placed-board.ts` already states for the board file itself: a check on
the TOOLING takes the committed agent-produced placement, and a check on the
DELIVERABLE takes his live board. The 2 mm rule is a check on the tooling.

**WHAT IS OPEN, AND IS HIS.** `circuits/pt2399-core/floorplan-intent.json`
`envelope.size_mm` is 150 x 100 mm, from his *"increase the board size to 150mm
x 100mm"*. The board he sent to fabrication is a 45 x 100 mm rectangle, so
`make grade-pt2399-core` refuses to resolve the intent rather than grading
against a rectangle the intent does not declare - correctly, because every zone
in that file is a fraction OF the outline, and resolving against a different
rectangle would silently move the criteria. **Whether the floorplan criteria
apply at all to a board he laid out himself is his call and not an agent's**, so
that file is untouched and the grade target is left refusing rather than quietly
repointed. What would settle it: a ruling from him, either that the declared
envelope now follows his hand layout, or that grading is for agent-produced
placements only.

### G317 - OWNER DECISION, 2026-12-02: he places the h7 Seed prototype's Daisy Seed by hand; an agent lays out only the parts that meet the enclosure

**His words, verbatim:**

> *"our module's socket can be moved, right. We haven't done a pcb layout for it
> yet, so the socket placement is based on nothing but what seemed easiest to you
> when you first started the design."*

and then:

> *"Here's what we should do: if and when there is a suitable schematic for the
> pedal, start a pcb layout placing ONLY the fixed components that have a
> physical interface with the enclosure. Then I will place the daisy seed by
> hand."*

Said after the USB-C access drawing (`docs/h7-seed-prototype/usb-c-access.png`),
which showed the 35 mm straight USB-C plug volume, at layout B's socket rows,
intersecting the jack J6 and the left wall. What it binds and how it was carried
out are in `docs/h7-seed-prototype/decisions.md` ("The owner places the Seed by
hand").

### G318 - OWNER DECISION, 2026-12-03: a pot's turned orientation on the h7 Seed prototype board does not matter to the knobs

**Their words, verbatim:**

> *"the dead spot orientation doesn't matter. To fit the knobs, you rotate all
> the pots fully ccw, then align the knob indicators so they all face the same
> way. That way, the phase of each pot is translated to the common phase of the
> knobs"*

Said in answer to the caveat that turning a pot 180 degrees about its shaft also
turns the end-of-travel gap by half a turn. It came after the owner asked whether
turning one row of pots 180 degrees resolves the front/back pot leg collision
(`docs/h7-seed-prototype/pot-terminals/pot-terminals.png`). What it binds: a
pot's rotation about its own shaft is free for layout purposes; no layout rule
may refuse or prefer a pot pose for the direction of its travel.

### G319 - OWNER DECISION, 2026-12-03: the Seed sockets J1/J2 are placed by hand, and a pot courtyard over a socket is not a collision

**Their words, verbatim:**

> *"I've placed the daisy seed headers in a place that looks to me has plenty of
> room, assuming the usb port is oriented on the right side. One thing to note:
> there's a reported collision between the headers and the courtyard for the
> second row of pots. That's not actually a physical collision, since the pots
> are suspended above the board, so parts *will* fit under them, plus the pots
> are mounted to the front and the daisy/module will be mounted to the back."*

Said on returning the board
(`drafted/h7-seed-prototype/h7-seed-prototype/h7-seed-prototype.kicad_pcb`) with
J1 and J2 placed, per G317 and `HAND-PLACEMENT.md`. The catalogue figures in
`docs/h7-seed-prototype/pot-terminals/catalogue.ts` agree: the RV16AF-41 can's
rear face is 9.1 behind the mounting face and the board is 10.7 behind it, so
the can clears the board's top face by 1.6. What it binds: KiCad's
`pth_inside_courtyard` between a J1/J2 pad and a front-row pot (RV8, RV9, RV10)
is not a defect. The socket-tail trim of `docs/h7-platform/mechanical-and-controls.md`
(at most 0.6 above the board within the module outline) still applies.

### G320 - OWNER DECISION, 2026-12-03: the h7 Seed prototype's Seed USB-C takes a right-angle cable

**Their words, verbatim:**

> *"i can use a right-angle usb cable"*

Said in answer to *"Does the Seed's own USB-C socket need to take a plug in the
closed box?"*, asked with `docs/h7-seed-prototype/usb-plug-at-seed/usb-plug-at-seed.png`,
which showed the straight USB-C plug volume at the owner's Seed pose running 5.21
past the right wall's inner face and through the DC jack J3. What it binds: the
straight 35 mm plug volume no longer stands for the Seed's USB-C; the plug that
must fit is a right-angle one.

### G321 - OWNER DECISION, 2026-12-03: the Seed's USB-C is plugged in only with the h7 Seed prototype's box open

**Their words, verbatim:**

> *"the box will not be closed when i plug in the daisy usb"*

Said right after G320, while the right-angle plug volume was being worked out.
What it binds: a plug in the Seed's USB-C need not fit inside the closed box. The
back plate is off when it is used, so the back plate is no limit on the plug or
its cable; the walls, the board and the parts in the box body still are.

### G322 - OWNER DECISION, 2026-12-03: RV7's leg over the input jack J5's footprint is not a collision

**Their words, verbatim:**

> *"RV7's interference with the input jack seems like a similar courtyard issue.
> The part of the input jack's courtyard that rv7 interferes with is a) on the
> other side of the board from the pot legs and b) represents the overhang of the
> barrel bushing that is suspended above the board. I doubt they actually collide
> in real light."*

Said after being told that RV7's outer leg lands, in plan, 0.03 inside the small
block at the back of the NMJ6 footprint (F.Fab local x -6.83..-3.91, y
3.765..12.465; `docs/h7-seed-prototype/pot-legs-at-seed/`). The controller's
note beside it, not the owner's words: that block is at the jack's rear, away
from the bushing, which faces the right wall; the drawing's heights agree with
the conclusion all the same - the trimmed pot lead ends at z -3.00 and the
block starts at z -5.53. What it binds: KiCad's `pth_inside_courtyard` between
a pot leg and an underside jack is not a defect where the lead's trimmed end is
above the jack body in z.

### G323 - OWNER DECISION, 2026-12-03: the Seed's USB-C takes the owner's own right-angle plug, 16 mm from its tip

**Their words, verbatim:**

> *"i have a right angle plug that only needs 16mm clearance"*

and, asked whether the 16 mm runs from the face of the Seed's socket or from the
plug's tip, *"the latter"*.

Said after being told that every right-angle plug in CR-SEED-USB-RIGHT-ANGLE
(`docs/h7-seed-prototype/decisions.md`) has a 20 mm head that reaches 4.5 into
the DC jack J3 at the owner's Seed pose, and that a head ending within 15.5 of
the socket mouth would clear J3. What it binds: the plug's extent along its
insertion axis is 16 from its tip; the part of that inside the receptacle comes
off before measuring from the mouth.

### G324 - OWNER DECISION, 2026-12-03: the Seed stays where the owner put it; RV5, RV6, RV9 and RV10 turn a quarter turn counter-clockwise

**Their words, verbatim:**

> *"What if you rotate rv5 , rv6, rv9, and rv10 ccw 90 degrees?"*

and, after the result was reported (no pot-to-pot courtyard overlap and no leg
strip meeting another pot's strips or can, on a scratch copy of the board):

> *"I think the daisy position will work. I'd prefer not to move it, since it's
> roughly centered. Can you update the canonical layout and the kicad file with
> the changes we've discussed"*

Also measured by the owner and committed as
`docs/h7-seed-prototype/usb-plug-at-seed/owner-plug-caliper.jpg`: their
right-angle USB-C plug is 15.40 mm from its tip to the back of its hood. What it
binds: J1/J2 keep the owner-placed pose read back in Task 6b; RV5, RV6, RV9 and
RV10 are each turned 90 degrees counter-clockwise seen from above (KiCad +90)
about their own shaft, so RV5's and RV6's legs lie 16 to the right of their
shafts and RV9's and RV10's 16 to the left; RV7 and RV8 keep layout B's poses.
This departs from `docs/h7-platform/mechanical-and-controls.md` §4.1's pin-row
directions, by the owner's directive.

### G325 - OWNER DECISION, 2026-12-03: the Seed's USB plug is not a layout constraint on the h7 Seed prototype

**Their words, verbatim:**

> *"you should stop worrying about the usb plug."*

Said while the question *"How wide is your plug's head across its wide face, and
does the cable leave from the wide face or the narrow edge?"* was open, with
`docs/h7-seed-prototype/usb-plug-at-seed/usb-plug-at-seed.png`. What it binds:
no placement intent, rule, policy or check refuses or reports a layout for the
Seed's USB-C plug volume; the plug's fit is the owner's at the bench. That
question is withdrawn, not answered.

### G326 - OWNER DECISION, 2026-12-03: the h7 Seed prototype board's part spacing is reduced to industry standards

**Their words, verbatim:**

> *"reduce the spacing requirement to industry standards"*

Said in answer to *"The parts still to place need about twice the free room at
2 mm spacing. What do you want to change?"*, asked with
`docs/h7-seed-prototype/board-area/board-area.png`: the 268 parts still to place
need 15,219 mm2 at G315's 2 mm against 7,936 mm2 free (10,965 with the room
under the pots and the Seed opened). What it binds: on this board, the
part-to-part spacing is the industry standard rather than G315's 2 mm. Which
standard and which figure is a controller ruling with its source, in
`docs/h7-seed-prototype/decisions.md`. Asked about this board only; whether it
also amends G315 for other boards was not asked.

### G327 - OWNER DECISION, 2026-12-04: the h7 Seed prototype plan may add any routing-program option it needs

**Their words, verbatim:**

> *"yes, yoy may add any option/flag to the routing program you need to complete your plan"*

Said in answer to *"May I add `--no-fix-drc-settings` to the approved rules, so
routed boards are checked against the board-maker's minimums instead of the
loosened ones?"*. The question explained that the routing program by default
rewrites the `.kicad_pro` beside each board it routes, loosening its minimum
spacing and size rules to what it used, so the owner-approved placement policy's
post-condition (that `.kicad_pro` still meets `tools/pcb/fab-standard.ts`) fails
on every candidate. What it binds: plan 2
(`docs/superpowers/plans/2026-12-02-h7-seed-prototype-layout.md`) may list in
the approved `placement-policy.json` any option or flag of the routing program
that the plan needs; each addition is recorded with its reason in that file and
the approval record re-bound to the new sha256 by this decision. It does not
remove or loosen a criterion: the policy's post-conditions and the fab floor
stand. Asked about this plan only.

### G328 - OWNER DECLINATION, 2026-12-04: the board codec's unfitted surface-mount footprints stay on the h7 Seed prototype

**Their words, verbatim:**

> *"why are you placing surface mount parts?"* and, after the answer, *"got it. no problem"*

The answer given: no surface-mount part is fitted; the 83 surface-mount
footprints are the full pedal's codec path (PCM3060, its oscillator, regulator
and SAI isolation buffers), on the board unfitted as the approved spec
(`docs/superpowers/specs/2026-12-01-h7-seed-tht-prototype-design.md`, "The audio
paths") requires; leaving that path off would free board room and remove their
open heights, at the cost of the prototype never testing it. The owner took no
change: the footprints stay, are placed and routed, and keep their space.

### G329 - OWNER DECISION, 2026-12-04: the h7 Seed prototype's 16 mm control pots are replaced by small board-mount pots

**Their words, verbatim:**

> *"why are you still using the 16mm pots? they are obviously too big for this project."*

Said after a run of drawings of the Seed module clashing with the hung
footswitch boards (`docs/h7-seed-prototype/seed-vs-hung-boards/`,
`front-row-moved/`, `rv9-rv10-turned/`, `pots-angled/`), in which the Alpha
RV16AF-41's pin row sits 16 from its shaft, and after the owner had shown the
Bourns PTV09 datasheet (https://www.mouser.com/datasheet/3/40/1/ptv09.pdf) as
the kind of pot meant. The 16 mm pot had been carried over from the full
pedal's parts list by a controller ruling (CR-SEED-POT,
`docs/h7-seed-prototype/decisions.md`) that was never put to the owner. What it
binds: the six control positions (RV5-RV10) of the h7 Seed prototype no longer
use the RV16AF-41; a 9 mm-class board-mount pot of the PTV09 kind takes its
place. The specific part, its footprint and the board-depth consequences are
for the plan to settle and record.

### G330 - OWNER DECISION, 2026-12-04: the h7 Seed prototype's small pots face their pin rows toward each other, where they fit

**Their words, verbatim:**

> *"If the pots fit rotated such that the pins of each row face the pins of the other row, that would be my preference"*

Said while the small-pot placement (G329) was being measured. What it binds:
the preferred pose for the six small control pots is rear row (RV5-RV7) pins
pointing forward and front row (RV8-RV10) pins pointing rearward, each toward
the other row. It holds where that pose fits; where it does not, what blocks it
is shown to the owner before another pose is taken.

### G331 - OWNER DECISION, 2026-12-04: the h7 Seed prototype adopts the small-pots layout of panel 1

**Their words, verbatim:**

> *"panel 1 looks good--does it avoid collissions?"* and, after the answer, *"yes, adopt it"*

The drawing: `docs/h7-seed-prototype/small-pots/small-pots.png`, panel 1
(commit f6d5e658). The answer given before the adoption: all 176 clearance
tests of that drawing's generator pass, the least margins being the front pot
bodies 1.0 from J2's socket pads (the 1 mm part-to-part limit), the knob gap
4.56 (limit 4) and copper 1.32 (limit 0.25); not yet checked were the 129
unplaced parts, the height consequences of the board at 8.4 below the lid
(footswitch stack, button stem, LEDs D8/D9), and the datasheet gaps (axis boss
hole, feet height, pin order). What it binds: six Bourns PTV09A-6 pots, rear
row (RV5-RV7) pins forward, front row (RV8-RV10) pins rearward (G330); the
front row of control positions (pots, buttons SW4-SW6, their panel holes and
knobs) moves 3.441 toward the rear wall from y 49; the six buttons SW1-SW6 turn
a quarter turn about their own axes; the Seed module (J1, J2) moves 3.834
toward the rear wall, clear of the hung footswitch boards.

### G332 - OWNER DECISION, 2026-12-04: the h7 Seed prototype's parts are placed by industry standard practice, each side chosen by physical constraint

**Their words, verbatim:**

> *"I want to do as much of industry standard practice as possible. Place the parts accordingly, choosing the top or the bottom side of the pcb as necessary considering physical constraints"*

Said when shown the proposed amendment to the approved placement criteria after
the pot swap (`docs/h7-seed-prototype/criteria-amendment-2/`), in answer to
where the seventeen parts too tall for the top face at the 8.4 board depth go
(J8-J11 selector headers with shunts, J12/J14 footswitch lead headers, eleven
5 x 11 electrolytics): option 1, all in the central underside zone; option 2,
each on the underside near its own circuit. Before deciding, the owner asked
what industry standard practice is, and was told: parts near the circuit they
serve (short traces, most of all on audio inputs; capacitors next to what they
serve; user-set jumpers near their circuit and reachable), grouping tall parts
only when the enclosure forces it, and, for height, laying radial capacitors on
their side or using lower parts (right-angle headers, shorter capacitors). What
it binds: placement follows industry standard practice wherever it can; each
part goes on the top or the bottom face as its physical constraints require;
neither option 1 nor option 2 was chosen as drawn.

### G333 - OWNER DECISION, 2026-12-05: the h7 Seed prototype is a bench board, not fitted to an enclosure; controls and jacks are wired to it

**Their words, verbatim:**

> *"the purpose of building a more expansive tht prototype is to manufacture a pcb that i can populate and test on the bench to ensure the circuit works properly. As such, I don't want to be constrained by the enclosure; this version will not be fitted to an enclosure. It is purely to test and debug the circuit. Controls and jacks will be attached with wire to board junctions."*

Said after being told that the through-hole board does not fit as configured
(an independent packing check: 122 of 268 parts with no legal place; the
through-hole parts need about 7,600 mm2 against about 4,000 mm2 free on both
faces, the main board being about 9,000 mm2 in all; the board the criteria were
first approved on packs worse, 148), and after asking *"Is this to compact and
complex for tht? Would we be better off doing a tht prototype without the jacks
and controls soldered to the board?"* and being told that taking the jacks and
controls off the board roughly doubles the free room (about 8,500 mm2) but on
the same outline still leaves it about full. What it binds: the prototype board
is a bench test and debug board; the enclosure (the 1590BB-size box and its
outline) does not constrain it, and it is not fitted to a box; every control
and jack is wired to junctions on the board rather than mounted on it. It
supersedes, for this prototype, the spec's goal 2 (panel parts at their layout
B positions, fit-ready), anti-goal 1, and the decisions "Not in a box
immediately, but fit-ready" and "The 1590BB-size box and layout B"; and with
them G329-G331 (the small pots, their pin rows and panel 1) and G332's premise
of a height limit set by the lid. G332's industry-practice placement still
binds.

### G334 - OWNER DECISION, 2026-12-05: the box layout work is kept for an SMD version; the lab-test board is a separate version

**Their words, verbatim:**

> *"keep the work we've done on the layout we have done thus far--we will return to it when we are satisfied that the circuit works as expected, at which time we will use smd components which are more likely to fit in the space needed. For the prototype that is intended solely for lab testing, let's create a separate version so we don't get them confused and we can iterate on them independently"*

Said when shown the spec amendment written for G333, which would have deleted
the box-fitted layout work (the box, the lid depth, the panel anchors, the hung
boards, the height limits, the small-pot studies, the G332 packing and the
criteria amendment drafts) under "supersede means delete", and asked whether it
captured what they wanted with eight controller calls. What it binds: the
box-fitted h7 Seed prototype and all its layout work stay as they are, paused,
to be resumed once the circuit is proven, with surface-mount parts; G333's
bench board is a separate version, with its own name, files and iteration,
not an amendment of the box-fitted one. G333 binds the bench version only, so
G329-G332 are not withdrawn: they stay with the paused box-fitted version.

### G335 - OWNER DECISION, 2026-12-07: the h7 Seed bench board's size fits orthogonally behind a Eurorack front panel in a Eurorack frame

**Their words, verbatim:**

> *"The board size should be constrained to what will fit orthogonally to a eurorack front panel in a eurorack frame"*

Said after the bench-board implementation plan (docs/superpowers/plans/2026-12-07-h7-seed-bench-board.md)
was revised for its third-party review, whose ruling CR-BENCH-OUTLINE-SEARCH
took the smallest rectangle the placer and router succeed on, with no upper
bound. What it binds: the bench board's outline fits a Eurorack frame with the
board's plane perpendicular to a front panel: one side no longer than the room
between the frame's rails behind a 3U panel, the other no longer than the
frame's usable depth behind the panel. The figures are to be sourced (Doepfer:
3U panel height 128.5 mm; usable depth behind the panel varies by case, about
70-140 mm), not remembered. The bench board is still not fitted to an
enclosure (G333); this bounds its size.

### G336 - OWNER DECISION, 2026-12-07: the bench board's depth behind the Eurorack panel is not a constraint

**Their words, verbatim:**

> *"Don't worry too much about frame depth. I use a custom built eurorack frame that fits into a 19\" rack that's open in the back. you have at least 16\" of depth to work with"*

Said in answer to *"How deep behind the panel should the bench board be allowed
to go: A 80, B 100, C 110 or D 140 mm, or another figure?"*, shown with the
drawing of a board 108 mm tall behind a 3U panel (the 108 mm a controller
ruling from secondary sources: Elby Designs' mechanical specification, revised
2023-08-17, "no greater than 110mm"; the SDIY wiki, "from 108mm (4.25\") to
110mm"; Doepfer states no PCB height). What it binds, with G335: the board's
side parallel to the panel fits between the rails; its depth behind the panel
may be up to 16 in (406.4 mm), so depth sets no practical limit.

### G337 - OWNER DECISION, 2026-12-09: the bench board's USB-C receptacle J19 is fixed in place before the layout program runs

**Their words, verbatim:**

> *"yes to both"*

Said in answer to *"Your design says the layout program places every part except
the Seed's two sockets. May the board's own USB-C socket (J19) instead be fixed
at this spot on the back edge before the layout program runs, so the space for
its cable's plug can be kept clear?"*, shown with
`drafted/h7-seed-bench/h7-seed-bench/renders/usb-receptacle.png` (sha256
`bafde89fe97b00def0d740731561f802d6cfb6c98e82277282b554d8441f13c6`): J19 at
rotation 90, its mouth on the rear edge, 17 mm below the Seed's own USB plug,
with its plug volume. What it binds: controller ruling R19 and
CR-BENCH-USB-RECEPTACLE in `docs/h7-seed-bench/decisions.md` stand as the
owner's; J19 is a locked anchor beside the Seed socket pair, an accepted
departure from the bench spec's "The layout" sentence that the engine places
every part except the Seed pair.

### G338 - OWNER DECISION, 2026-12-09: the h7 Seed bench board plan may add routing-program options as the box version's plan did

**Their words, verbatim:**

> *"yes to both"*

Said, in the same reply as G337, in answer to *"For the box version, you let me
add any routing-program option the plan needed (G327). I used that to stop the
routing program from quietly loosening the board-maker's minimum spacing rules
on each board it routes. Without that option, every routed board fails the
check that it meets the board-maker's minimums. Your permission covered that
plan only. May the bench board's plan add routing-program options the same
way?"*. What it binds: G327's permission extends to
`docs/superpowers/plans/2026-12-07-h7-seed-bench-board.md`; the bench's
`placement-policy.json` may list routing-program options the plan needs, each
with its reason (controller ruling R17's proposals are taken). It removes or
loosens no criterion: the policy's post-conditions and the fab floor stand.

### G339 - OWNER DECISION, 2026-12-09: the h7 Seed bench board uses standard footprints; the board's rules accept them

**Their words, verbatim:**

> *"You should use standard footprints. Why would you suggest using non-standard footprints?"*

Said in answer to *"Should these five parts stay as they are, with the board's
rules relaxed so copper inside each one may be as close as the drawings show?
Or should the four transistors and U15 move to larger footprints, with the
transistors' legs bent wider and the pages that list them coming back to you,
and only the USB-C socket, which has no larger footprint, get the relaxed
rule?"*, shown with the renders in `docs/h7-seed-bench/footprint-question/`
(`overview.png`, `j19.png`, `transistors-q1-q3-q4-q5.png`, `u15.png`, commit
`7dc895fe`). The five parts are J19 (`Connector_USB:USB_C_Receptacle_GCT_USB4085`),
Q1/Q3/Q4/Q5 (`Package_TO_SOT_THT:TO-92_Inline`) and U15
(`Package_SO:Texas_DGN0008D_VSSOP-8-1EP_3x3mm_P0.65mm_EP2x2.94mm_Mask1.57x1.89mm`),
each the standard KiCad library footprint for its part. The "larger
footprints" offered (`TO-92_Inline_Wide`, needing bent legs, and an MSOP
footprint drawn from another maker's data sheet) are not the standard fit for
those parts, and the controller was wrong to offer them. What it binds: the
five keep their footprints; the board's DRC rules are what change, so that
copper inside one standard footprint is judged by that footprint's own
geometry (the rule text in `docs/h7-seed-bench/footprint-question/FACTS.md`,
"The rule option (ii)"), recorded as an amendment in the bench `APPROVAL.md`
with the new `h7-seed-bench.kicad_dru` sha256. The departure from
`docs/standards/pcbway-fab-rules.md`'s 0.254 mm component-ring line (J19's and
the TO-92s' rings are 0.15 mm) is recorded beside that rule.

### G340 - OWNER DECISION, 2026-12-10: the bench board's outline search starts at the largest size, then halves the gap

**Their words, verbatim:**

> *"What if we used a different approach where we start with the largest size to find out if the solution space is even possible, then, if it is, we iteratively try shrinking the board until we reach diminishing returns?"*

and, after the controller's answer, *"good. proceed"*.

The controller's answer, which the go-ahead accepted: run the largest
candidate depth first (405 mm at the fixed 108 mm side). If it fails, what
fails there is not for want of room, and the search stops and reports it. If
it passes, halve the remaining range of candidate depths each time (a pass
moves the upper end down, a fail moves the lower end up) until two candidates
5 mm apart bracket the answer, which is about seven sizes for the 52
candidates between 150 and 405 mm, instead of walking up from the lower
bound 5 mm at a time. Going on to the nearest 5 mm keeps spec ruling 8 ("the
shortest rectangle on which the placer and the router both succeed"), so no
separate "diminishing returns" stop was set. It rests on the same assumption
the ascending search did, that a size that passes means every larger size
passes; if that is false, a smaller passing size can be missed. What it binds:
the search method recorded in CR-BENCH-OUTLINE-SEARCH
(`docs/h7-seed-bench/decisions.md`), replacing the ascending walk in plan
`docs/superpowers/plans/2026-12-07-h7-seed-bench-board.md` decision 13. No
approved criteria file changes.

### G341 - OWNER DECISION, 2026-12-11: the h7 Seed bench board's 2 mm part spacing is removed in favor of industry practice

**Their words, verbatim:**

> *"remove my 2 mm rule in favor of industry best practices"*

Asked after the 405 x 108 outline failed on every seed with /GND pour islands
round the codec block, with a render of seed 1's codec area sent first. The
controller had asked them to choose among smaller vias, more space between the
codec parts, four copper layers, or the codec parts on the top face. They then
asked *"what rules would need to change?"*; the answer said the more-space
option changes G315's 2 mm rule, which allows 2.0 only, and the spacing is a
single whole-board setting. This decision is the answer that followed.

What it binds: on the h7 Seed bench board (`drafted/h7-seed-bench/h7-seed-bench/`),
G315's 2 mm part-to-part spacing is replaced by industry practice, the same
reading G326 gave the box board: the footprint courtyard is the spacing, and
courtyards may touch but never overlap (KiCad Library Convention F5.3, citing
IPC-7351C; source and what was not verified in `docs/h7-seed-prototype/decisions.md`
CR-SEED-PART-SPACING-COURTYARD). The edits to placement-rules.json,
placement-policy.json, the board's .kicad_dru and APPROVAL.md that follow are
recorded in `docs/h7-seed-bench/decisions.md`. This decision does not by itself
choose a fix for the ground islands; that question stays open until measured
under the new spacing. Scope: this board, as asked. G315 is not deleted, because
it still governs other boards.

### G342 - OWNER DECLINATION, 2026-12-11: no smaller vias and no four-layer board for the h7 Seed bench board

**Their words, verbatim:**

> *"smaller vias and 4 layer boards are out of the question"*

Asked while the 405 x 108 outline still left /GND pour islands round the codec
block, after G341. The options before them were smaller vias (0.45 mm pad on a
0.2 mm drill was measured in scratch; the controller had just corrected itself
that its 0.125 mm ring is below what PCBWay publishes, and offered a 0.5 / 0.2
via, unmeasured), a four-layer board, and the codec block on the top face. They
had first asked *"are you asking for vias too small to be manufactured?"*.

What it binds: the bench board's via floor stays route-fab-floor.txt's 0.8 mm pad
on a 0.4 mm drill, and the board stays two-layer, as docs/standards/pcbway-fab-rules.md
sets. A fix for the codec ground islands is not to be sought in either. Of the
options put to them, the codec block on the top face remains, unmeasured and not
yet chosen.

### G343 - OWNER DECISION, 2026-12-11: the h7 Seed bench board leaves the board codec's unfitted surface-mount footprints off

**Their words, verbatim:**

> *"let's go with your recommendation"*

after asking *"your recommendation"*. The question, sent with a render of the
405 x 108 seed 1 codec area (bottom face, G341 spacing) with its cut-off ground
circled, asked what the board should do with the board codec's footprints,
which the spec leaves unfitted: (1) keep them and let the checks accept their
unjoined connections, (2) leave them off this board, which changes the spec, or
(3) keep them with 2 mm spacing within that group only, which needs a new
setting in the layout program. Every routing failure measured at 405 x 108 was
among those footprints (seed 1: 4 unconnected at 2 mm, 36 under G341, 43 with
the block on the top face, 33-36 with the closing pass fixed).

The controller recommended (2): the parts are surface-mount on a board built by
hand from through-hole parts, so the owner never fits them here; kept with
unjoined ground they would not work if fitted; and every failed connection is
in that group. Stated costs: this board then tests only the Seed's own codec
path (the seed-default fit); the board-codec path is tested only on the SMD
version, whose layout work G334 keeps; and it changes the spec's line "The
board codec's path stays as unfitted surface-mount footprints." Stated as not
measured: that routing passes and the board shortens without them.

What it binds: the h7 Seed bench board carries no board-codec path footprints
(the parts of circuits/h7-seed-bench/manifest.ts CODEC_PATH_IDS). The spec
docs/superpowers/specs/2026-12-05-h7-seed-bench-board-design.md is amended to
say so, citing this entry. The SMD (box) version is unaffected.

### G344 - OWNER DECISION, 2026-12-11: the 180 x 108 bench layout (attempt 1) is kept as the fallback while a more compact revision is tried

**Their words, verbatim:**

> *"It looks fine. There's definitely room to reduce the size. the headers on the left of the board can be rotated 90
> degrees to take up less room. there's also a fairly large vertical gap in the middle of the board that can probably
> be collapsed. We should keep this layout in our back pocket while we try to make a more compact revision"*

This answered *"What is your verdict on this layout of the bench board?"*, sent after the six views of the h7 Seed
bench board's layout attempt 1 at 180 x 108 mm, the size search's shortest passing size (CR-BENCH-OUTLINE-SEARCH).
Attempts 1, 3, 4, 5 and 8 passed every check; only attempt 1 had been shown.

What it binds:

- drafted/h7-seed-bench/h7-seed-bench/LAYOUT-APPROVAL.md records this verdict against attempt 1's inputs, board, run
  manifest and renders. That layout is the fallback, not yet the layout for fabrication.
- A more compact revision is to be tried first. The owner named two changes: rotate the wire-pad headers on the board's
  left edge by 90 degrees, and close the vertical gap in the middle of the board. Both change the approved criteria
  (floorplan-intent.json and what follows from it), so they go through the criteria path (drafted, reviewed
  independently, approved by the owner) before any layout is run on them.

### G345 - OWNER DECISION, 2026-12-11: the compact board plan for the h7 Seed bench board is approved

**Their words, verbatim:**

> *"approved"*

This answered *"What is your verdict on this revised board plan?"*, sent alone after
drafted/h7-seed-bench/h7-seed-bench/proposed-compact/intent.png (sha256
`00e80cb84b57a167146cb58c8426a7a897faad7aab3f92ba3b27f6638bdce780`), the board-plan picture of the compact revision
G344 asked for, drawn at 165 x 108 mm and 406.4 x 108 mm.

What it binds:

- The proposal in drafted/h7-seed-bench/h7-seed-bench/proposed-compact/ as committed at e934a398, at the sha256s
  recorded in drafted/h7-seed-bench/h7-seed-bench/APPROVAL.md (amendment of 2026-12-11, G345): the column fractions
  0.441 / 0.713, and the five west-edge junctions J23 J24 J35 J25 J26 at rotation 0 with their silkscreen text at 270.
  It replaces the approved criteria for the compact attempt; the 180 x 108 fallback (G344, LAYOUT-APPROVAL.md) stays
  bound to the files it was run on.
- The proposal sizes its columns from the zone widths at which earlier size-search placements held, not by the R18
  necessary-condition method; CHANGES.md "Two derivations" sets out both. The owner approved the proposal as drafted
  and was not asked to choose between the two methods separately.
- Not yet runnable: the runner sets no silkscreen text angle, so a rotation-0 junction with text at 270 is refused
  before seeding, and circuits/h7-seed-bench/layout/zone-fit.ts fixes every junction at 270. Both need a reviewed tool
  change before the size search runs on the compact criteria. Whether the narrowed controls zone places, the J37
  keep-out failure seen at 165, and text-to-pad clearance at rotation 0 are not measured.

### G346 - OWNER DECISION, 2026-12-11: the compact 165 x 108 bench layout (attempt 17) is approved

**Their words, verbatim:**

> *"looks good to me"*

This answered *"What is your verdict on this layout of the compact bench board?"*, sent alone after the six views of
the h7 Seed bench board's layout attempt 17 at 165 x 108 mm: the compact criteria the owner approved in G345, at the
size search's result (decisions.md CR-BENCH-COMPACT, RESULT). Of attempts 11-18, only 17 passed every check, and it was
the one shown.

What it binds:

- drafted/h7-seed-bench/h7-seed-bench/LAYOUT-APPROVAL.md records this verdict against attempt 17's inputs, board, run
  manifest and renders by sha256. It is the record the plan's fabrication step reads.
- The 180 x 108 fallback's record, which G344 names as LAYOUT-APPROVAL.md, now sits in LAYOUT-APPROVAL-180-FALLBACK.md
  with its table unchanged.
- Known, and in the shown layout: with the five west-edge junctions at rotation 0 and text at 270, their reference text
  extends past the north side of the courtyard, and some pin names touch pads. No check refuses silkscreen over pads:
  the DRC policy reports it as a warning.

### G347 - OWNER DECISION, 2026-12-12: the paused box-fitted prototype's sixteen failing checks are marked paused, not fixed

**Their words, verbatim:**

> *"your recommendation"*

This answered a question with three choices about the sixteen failing checks, all on the box-fitted h7 Seed prototype
that G334 paused: (1) mark them paused, each check unchanged and counted as a skip with the reason, nothing in the box
version changed - recommended; (2) the same, but first bring the box board up to the panel-1 poses (G331), which edits
the version G334 keeps as it is; (3) resume the box version now with surface-mount parts. The owner had asked to "fix
broken tests" before a pull request was opened.

What it binds:

- The sixteen run as skips through tests/support/box-paused.ts, named "PAUSED (G334, G347)". Resuming one is changing
  its `pausedBoxTest(` back to `test(`.
- Why they fail, as told to the owner: about nine because the board file predates G331's poses and the model's pot
  change; about five because the box criteria file predates the G332 figures (an owner-approved file); two by design
  until the board places, which G333 found it does not with through-hole parts.
- Nothing in circuits/h7-seed-prototype, drafted/h7-seed-prototype, boards/h7-seed-prototype or
  docs/h7-seed-prototype changed for this.

### G348 - OWNER DECISION, 2026-12-12: the h7 Seed stack design is approved

**Their words, verbatim:**

> *"yes"*

This answered *"Does the revised design capture what you want? If yes, I'll write the implementation plan next."*,
asked of docs/superpowers/specs/2026-12-12-h7-seed-stack-design.md at 5e443480, after the builder check and after
third-party review issue 41 was taken (bus membership from physical board ownership, watch mode isolating every rig
source, a rig acceptance test before any board threshold).

What it binds: the h7 Seed stack, a new version forked from the bench board, built alongside it: separate module boards
on a common pass-through bus in any order, a controls board behind an owner-made aluminium panel in the owner's 19-inch
open-back rack, 9 V power, every function of the final pedal kept, either fit at each control position, and a
Seed-based test rig on the bus driven from the owner's computer. The owner's own words from the design conversation are
the spec's decisions 1-12. A reply on issue 41 was offered in the same message and is not taken as answered by this.

### G349 - OWNER DECISION, 2026-12-12: the h7 Seed stack bus pinout is approved

**Their words, verbatim:**

> *"approved"*

This answered *"What is your verdict on this bus pinout for the h7 Seed stack?"*, asked of
docs/h7-seed-stack/bus-pinout/pinout.png at 2dd93aff, sha256
c638fd5a779c7a0d2edc68b09e414d6c236d3eeedfd508b78de929f2a97ce89d (rendered from pinout.svg, sha256
428ede28c9c5e59868f3d821f40b439c9664616a33154e9f587eae0a7123c0fd), which is drawn from
circuits/h7-seed-stack/bus.ts.

What it binds: the bus pinout as bus.ts held it at 2dd93aff - 2 x 39 positions on two header parts, the last four
reserved. A change to bus.ts that moves a net changes the drawing's bytes, and the verdict then no longer holds for it.

### G350 - OWNER DECISION, 2026-12-12: the h7 Seed stack bus stays as it is

**Their words, verbatim:**

> *"leave the bus as-is. I'm sure we can find am easy way to connect them"*

This answered *"Should the USB socket move to the io board, and should the five spare Seed pins stay on the bus?"*,
asked after the owner's *"is there a standard connector that will work? Are all channels necessary?"* and after they
were told that a ribbon extender, under the pinout as approved in G349, leaves most audio wires without a ground wire
beside them and interleaves the two USB pairs.

What it binds: circuits/h7-seed-stack/bus.ts as approved in G349 (2 x 39 positions on two header parts, four reserved),
with the USB receptacle on the controls board and SPARE1-5 kept on the bus. No re-pin to shrink the bus or to suit a
ribbon. How the boards connect - the stack-through header parts and the extender's form - is left to find; the ribbon
adjacency finding stays open in docs/h7-seed-stack/decisions.md for the plan that builds the extender.

### G351 - OWNER DECISION, 2026-12-14: the drawing toolchain is declared by version range, npm-style, not by exact version

**Their words, verbatim, in order:**

> *"Use the newer local versions of pinned tooling unless there's a good reason not to."*

> *"use npm-style dependency declaration where you specify a minimum version or range, not an exact version. it's more flexible"*

The first was said when work moved from the owner's laptop (macOS, KiCad 10.0.5, ImageMagick 7.1.1-47) to a Linux
machine carrying KiCad 10.0.9 and ImageMagick 7.1.2-18, against draughting/tools.lock.json's exact pins. The second
answered being told that KiCad 10.0.9's bundled libraries rename `Relay:G6K-2` to `Relay:Omron_G6K-2`, renumber the
`Relay_DPDT_Omron_G6K-2P-Y` footprint's pads, and change `Device:R` so that the drawing loop's own parser refuses it, and
being asked whether to install KiCad 10.0.5 on this machine or move the project to 10.0.9.

**Part of what they were told was false, and the owner caught it:** *"i find it hard to believe a patch version bump
broke kicad. i strongly suggest you are either using the tool wrong or your acceptance criteria are false precision"*.
Checked against KiCad's own repositories (`gitlab.com/kicad/libraries`): the relay half is true - `Relay.kicad_symdir`
holds `G6K-2` at tag 10.0.5 and `Omron_G6K-2` at 10.0.9, and the footprint's pads moved from 1-8 to 11/12/14/21/22/24/A1/A2
in kicad-footprints commit "Improve and Fix Relay_DPDT_Omron_G6K series" (2026-10-27). The `Device:R` half is false: the
line read as a refusal was a PASSING self-test of `draughting/measure/kicad_sheet.py`'s token guard. Two other failures
reported with it were also not KiCad: a carrier replay run concurrently with the full suite (both write `build/`), which
passes alone, and the paused box version's footprint replay (its model took PTV09A-6 pots after its panel was drawn;
G347). The render-binding test's byte-for-byte SVG comparison across renderer versions is the false precision the owner
named.

What it binds: every `version` in draughting/tools.lock.json is an npm range (`^10.0.5`, `*`), not an exact version, and
the toolchain check accepts any installed version the range satisfies. It does not by itself settle the KiCad library
differences above, which are a property of the libraries a KiCad install ships rather than of the binary's version
number; those remain open in the change that applies this decision.

**The owner's answer, 2026-12-14, to the question that change put** - *"Should I copy the relay into the
repository's own libraries (each bypass page would then need your verdict again), and change the render
check to compare pictures instead of bytes?"* - was:

> *"yes"*

Applied to the render check as asked in substance and not in mechanism: rasterised with the version stamp
removed, 10.0.9's pages still differ from 10.0.5's by a few dozen pixels, all at wire-over-bus crossings
(the two versions draw them in the other order) and their edge shading, and no pixel tolerance would be
safe, since one changed reference character is about as many pixels. So
tests/circuits/drafted-render-binding.test.ts compares what the two renders draw, in any order
(tests/circuits/svg-drawn-elements.ts). Not yet applied to the relay: its name is written in
circuits/h7-seed-bench/parts.ts, which the stack and the prototype reuse and which plan 2's guard
(`git diff --quiet 1d87b315 HEAD -- circuits/h7-seed-bench ...`) forbids changing, and a project library
holding the nickname `Relay` or `Relay_THT` beside the installed one is refused by
lib/kicad/footprint-pads.ts's one-place rule. Which of the two gives way is put back to the owner.

**The owner's answer, 2026-12-14, to the question put back** - *"Should I make an exception to plan 2's
freeze, just to rename the relay in the bench and prototype files, and move the relay symbol and footprint
into the repository's own libraries?"* - was:

> *"yes"*

What it binds: plan 2's guard on circuits/h7-seed-bench, drafted/h7-seed-bench, circuits/h7-seed-prototype
and drafted/h7-seed-prototype is lifted for the relay's symbol and footprint names, and the files those names
force to change, only; the relay symbol (KiCad 10.0.5's `Relay:G6K-2`) and its 1-8-pad footprint (10.0.5's
`Relay_THT:Relay_DPDT_Omron_G6K-2P-Y`) are held in this repository's own libraries; every page whose bytes
that changes needs the owner's verdict again.

### G352 - OWNER DECISION, 2026-12-15: a unit test takes a second or so at most, and the slow tests are a separate tier

**Their words, verbatim, in order:**

> *"15 minutes for a test suite is insane"*

> *"Is this the standard unit test suite, or is it an extended test suite? A single unit test should never take more
> than a second or so. Test suites that take a long time to run present a moral hazard"*

> *"split the test suite now or we will forget"*

Said when a full `bun test` had sat at 100% CPU for 17 hours with nothing printed after its first file and nobody
noticing, because a long run was normal here; the agent then gave each file 15 minutes to find the one that hung.
Until then `bun test` was the only suite: every file under `tests/`, unit tests and tests that drive `kicad-cli`,
render pages or build whole boards, with no limit on a test's time but the one passed on the command line.

What it binds: the unit tier, which plain `bun test` runs, holds a test to about a second, and a test over that fails
rather than slowing everyone quietly; tests that need longer are a separate tier with their own command, not left in
the unit tier. Where each tier lives, its command and its limit are in `TESTING.md`.

### G353 - OWNER DECISION, 2026-12-16: the h7 Seed stack panel takes standard Eurorack mounting and a standard panel thickness

**Their words, verbatim:**

> *"I use standard eurorack mounting. Use a standard thickness for the panel stock. I'll be hand-fabricating it, so it
> doesn't have to be perfect"*

Said in answer to the two questions h7 Seed stack plan 3 (`docs/superpowers/plans/2026-12-16-h7-seed-stack-3-panel.md`,
Task 1 step 2) puts before any panel criteria are written: whether the case's rails take the standard Eurorack mounting
positions, and what thickness of aluminium the panel is made from. Nothing in the repository recorded the case's rails.

What it binds: the panel's mounting slots, rail keep-outs and outline follow the Eurorack standard as plan 3 Task 1
cites it, with no case-specific figures; the panel thickness is the standard Eurorack panel stock thickness, taken from
a cited source in that task and checked against every panel part's thread length; the panel is hand-made, so the
template's tolerances are for hand drilling, not machining.

### G354 - OWNER DECISION, 2026-12-16: the h7 Seed stack panel does not wait on nut sizes

**Their words, verbatim:**

> *"dont worry about nut sizes"*

Said in answer to h7 Seed stack plan 3 Task 3's report (commit b8ecba56), which found no source for the nut of the
Amphenol ACJS-MV-5 (the 1/4 in jacks) or for the nuts and cap of the NKK MB2011SS1G03 (the buttons), refused to place
either part until they were found, and asked for the nut and button-cap sizes to be measured, a drawing to be supplied,
or the parts re-chosen.

What it binds: the panel's part data does not hold those parts back for want of a nut size; the panel is arranged and
checked without the two parts' nuts in their front envelopes. The question asked about the button cap in the same
breath, and the agent reads the answer as covering it too; that reading is the agent's, not his words.

### G355 - OWNER DECISION, 2026-12-16: the h7 Seed stack panel is 26 HP, the drawing as shown

**Their words, verbatim:**

> *"approved"*

Said in answer to *"What is your verdict on this front panel drawing for the h7 Seed stack, at 26 HP?"*, with the 300 dpi
render of `drafted/h7-seed-stack/panel/h7-seed-stack-panel-template.pdf` (sha256s of the board file, PDF, DXF and render
in `docs/schematic/verdicts.md`, "The h7 Seed stack front panel drawing").

What it binds: plan 3 decision 6 left the width unfixed until this verdict; it is now 26 HP (131.73 mm), the narrowest
width the arranger placed (`circuits/h7-seed-stack/panel/arrangement.ts`), and the positions there are the panel's.
What it does not bind: the criteria's open questions Q1-Q6, and the paper check of the printed bars, both still his.

### G356 - OWNER DECISION, 2026-12-16: the h7 Seed stack's controls board is set aside

**Their words, verbatim:**

> *"stop screwing around with the control board. we’’ll deal with it later. I don’t care about it yet"*

Said in answer to plan 4 Task 2's finding (commit cab2c18c) that no one panel-to-board distance seats every controls-board
part (pots and DC jack 8.4-8.5 behind the panel, 1/4 in jacks and buttons about 24), and its question whether to wire the
pots and DC jack, use two controls boards, or re-choose the pots.

What it binds: plan 4 lays out the other six boards (power, bypass, audio in, audio out, I/O, Seed) without the controls
board. The depth question stays open and is not raised again unprompted. The bus header and standoff poses are chosen
for the six boards alone, so the controls board must later be laid out around them.

### G357 - OWNER DECISION, 2026-12-16: the h7 Seed stack's four over-height parts are laid down

**Their answer, verbatim:** *"Lay them down"*, the option described as *"Bend U2 flat (horizontal TO-220 footprint) and
lay the three caps on their sides, keeping the same parts. Changes 3 approved pages (power, audio-in, io)."*

Asked after plan 4 Task 3's height census (commit e91af7b9), with this question: with 16 mm standoffs a part may stand
13.6 on the five boards that may go in any order, and four parts are taller:

- audio-in C12 and C17 (KEMET C326, 15.49);
- power U2 (LM2940 in TO-220, standing, 17.01);
- io C87 (12.5 mm 2 kV disc, 16.8).

The other options were to re-choose shorter parts, to fix the stack's order, or to leave it for now.

What it binds:

- The four keep their parts and take laid-down footprints.
- The power, audio-in and io pages change (their footprint fields), and the changed pages go back to the owner for a
  verdict before any of those three boards is laid out.
- This is the plan 2 freeze's exception for these footprints only.

**Narrowed the same day.** Re-reading the current maker data before drawing the footprints showed that the KEMET C326
stands 7.62 high, not 15.49. Both KEMET's current GoldMax 300 C0G datasheet (C1049, 8/5/2025, p. 3: outside kink, H
measured from the seating plane, 0.300 (7.62) max) and its spec sheet for C326C161FAG5TA give that figure. The 15.49 was
the 2003 catalogue's. The owner was asked whether C12 and C17 should stay standing and answered, verbatim: *"Keep them
standing (Recommended)"*, the option described as *"Use KEMET's current 7.62 mm figure for C12/C17; lay down only U2 and
C87. The audio-in page is untouched; only the power and io pages change."*

So only power U2 and io C87 are laid down, and only the power and io pages change.

### G358 - OWNER DECISION, 2026-12-16: the h7 Seed stack's module boards need not share one outline

Shown the six module boards' placement zones on plan 4's common 129.5 x 106 outline (decision 1, a controller's
choice), the owner, verbatim: *"that board size seems massive. I have a hard time believing that each board needs to be
that large. The boards don't actually need to be the same size, they just need to share a physical interface"*.

What it binds:

- Plan 4's decision 1 (one outline for every board) is reversed. Each board is sized to its own parts.
- What every board shares is the physical interface: the bus header's pose and the standoff holes. The other boards
  must still fit within the panel's width and the rails' aperture.
- The Task 5 criteria drawn on the common outline go back through the drafter and reviewer for the new outlines.

**The interface, asked the same day.** The owner was asked where the shared standoffs go, since a hole low on a board
must sit within the shallowest board. He chose, verbatim, *"4 holes, low pair shared (Recommended)"*, the option
described as *"Two holes at the header's ends, two more at a common depth of about 40 mm. Every board is at least about
108 x 45 mm. The deeper boards (audio, io) extend below the low pair. Each board is held at all four corners of that
rectangle."*

### G359 - OWNER DIRECTION, 2026-12-16: tall parts may go where no board overhangs, and the board spacing may grow

Following G358, the owner, verbatim: *"Having different sizes means you can place high elevation parts in places where
there's no overhang in the board above it. Also, if we need to, we can use standoffs and socket extenders to increase
the distance between boards to create enough elevation."*

What it binds:

- The height limit (plan 4 decision 4, `frame.ts` heightLimit) holds only where a neighbouring board can overlap the
  part. With the boards in any order (spec goal 3), that is everywhere within the deepest other board's depth. Beyond
  it, nothing stands over the part.
- Taller standoffs, with socket extenders for the ESQ, are an accepted remedy if a part needs more height than the gap.
  The ESQ -14 alone seats up to a 17.96 standoff (`pitchRange`).

### G360 - OWNER DECISION, 2026-12-17: the h7 Seed stack's bus is split by function, audio on one socket

Shown that the bus header's second socket begins at column 21 only because Samtec's ESQ stops at 36 positions per row,
so the audio socket J38 carries USB data, USB-C CC, VBUS, the USB shield and the expression nets beside its audio pins,
the owner, verbatim: *"why are the switching pins on the same connector as the audio pins. this super dumb"*. Asked
whether to draft a pinout split by function (an audio socket carrying the audio nets, their grounds and the audio
supplies; a digital socket carrying everything else) and bring it back for a verdict, he answered, verbatim: *"yes"*.

What it binds:

- `circuits/h7-seed-stack/bus.ts` is redrafted so that no switching net, and no net that is not audio, an audio supply
  or ground, is on the audio socket. The bus rules gain that as a check on the part each pin is on.
- G349's approval and G350's "leave the bus as-is" do not hold for the new pinout. It goes to the owner for a verdict
  as a drawing, as G349's did.
- Every stack page that draws the header changes with it and goes back for a verdict.
- The layout work of plan 4 Task 5 waits for the new pinout: every zone and the header arrangement depend on it.

**Added the same day, before the split pinout was drafted.** The owner, verbatim: *"put the switching pins and the audio
pins to the end of their respective rows. that will allow maximum separation"*. Read as: on the audio socket the audio
signal pins sit at the end of its rows farthest from the digital socket, the audio supplies and grounds toward the
digital side; on the digital socket the switching pins sit at the end farthest from the audio socket, the slow nets and
supplies toward the audio side. Which ends are "farthest" depends on the two sockets' poses, which follow the pinout.
The drafted pinout states the reading it used, so the owner can correct it at the verdict.

**Added 2026-12-17, at the split pinout's verdict.** Shown the split pinout (docs/h7-seed-stack/bus-pinout/pinout.png,
sha256 83fe67a7b19c5f16efc4993768dace86edea9eea80efbaf0b20b05bfbfa77cd3, at 13cb50ab), the owner asked, verbatim: *"is
it accepted industry practice to pair different high frequency lines next to each other?"* Told that each USB pair had a
ground on one side only (V_COIL beside the Seed's pair, the CC lines beside the panel socket's) where the usual connector
pattern is ground, signal, signal, ground, and asked whether to put a ground on both sides of each USB pair, he
answered, verbatim: *"yes"*. That drawing is not approved; the revised pinout goes back to him.

**Added the same day.** The owner, verbatim: *"also, shouldn't we pair audio pins with ground pins?"* Offered option A
(each audio signal's pin across the row is its own ground, so on a ribbon extender every audio wire has ground on both
sides; along the row a signal sits beside the other channel of the same stage, never an input beside an output; the
audio socket grows to about 2 x 14), option B (a checkerboard: ground on every side on the header, but signals beside
each other on a ribbon), or isolation on both at about twice the length, with A recommended, he answered, verbatim:
*"your recommendation"*. So option A.

**Added 2026-12-17: the revised pinout approved.** Shown the revised pinout (docs/h7-seed-stack/bus-pinout/pinout.png,
sha256 28d0e43f4bb4e9c8e8616151d9d044e6b8e92272eac8be819d299a45795154a8; pinout.svg sha256
a9e2941b5bce844d3addd03519c6263e4112ca920c9a1d99eec20da91b142f50; at 3915e0b0: J38 ESQ-114-14-G-D 2 x 14, J39
ESQ-132-14-G-D 2 x 32), with the question *"What is your verdict on this bus pinout, including that pin 1 (the edge wire
on a ribbon) and VMID_PROTO (VA_PROTO on its other side) have ground on one side only?"*, the owner answered, verbatim:
*"approved"*. The approval binds those bytes; a change to the pinout goes back to him.

**Added 2026-12-17, before the header arrangements were measured on the approved pinout.** Offered a re-measurement of
the L arrangement, the diagonal one and the rest, the owner, verbatim: *"Don't try the L arrangement. It constrains the
minimum width for no reason."* So the L (one socket along the north edge, the other down a side edge) is not measured or
proposed again.

### G361 - OWNER DECISION, 2026-12-17: the h7 Seed stack's header is arranged on the diagonal, on the side edges

Shown `docs/h7-seed-stack/header-arrangement/arrangements.png` (sha256
35a68b12a6bb9abfdbccbc2908b6163ec9a26af62e16214714e9500daf58f336; arrangements.svg sha256
510fd2523a3399600e19298a3429915e21d32e035f23b511c1236f7c12a7721d) with the question *"Which of these
header arrangements should the boards be laid out on?"*, the owner asked, verbatim: *"what's the eurorack standard for
pcb dimensions? Does arrangement 3 fit inside them?"* Told that the standard fixes no PCB size, only the 128.5 panel,
the HP width and about 108 between the rails, and that every arrangement 3 board fits the stack's 129.5 x 106 envelope
(audio-out, 47 x 98, with 8 to spare in height), he answered, verbatim: *"let's use arrangement 3"*.

What it binds: J38, the audio socket (2 x 14), lies along the board's west edge at the north; J39, the digital socket
(2 x 32), lies along the east edge and reaches the south; every board carries both, so every board is at least as deep
as J39 is long. The figures in the drawing are a lower-bound measurement; the socket spacing, the holes' positions and
each board's size are set from it as controller rulings, which the owner may override.

### G362 - OWNER DECISION, 2026-12-17: the h7 Seed stack's audio parts are kept about 11 mm from J39's switching pins; the sockets 20 columns apart

Asked, verbatim: *"How far should the audio boards' audio parts be kept from J39's switching pins (USB, switched supplies,
MIDI, relay)? This sets the gap between the two sockets. The areas are the six boards' total."*, with three options:
*"~11 mm, 20 cols (Recommended)"* (audio parts at least about 11.25 mm from J39's switching pins, the sockets 20 columns
apart, about 35,060 mm2 in all, 4% over the least); *"~3 mm, 19 cols"* (about 2.9 mm from the pins' copper, 33,730 mm2);
and *"All on J38's side, >=27 cols"* (at least about 28 mm, at 27-36 columns, the total not measured). The owner chose,
verbatim: *"~11 mm, 20 cols (Recommended)"*.

The figures are Task 5 round 9-10's sweep (`docs/h7-seed-stack/header-arrangement/round-8/results/table.md`, reading (b)).
What it binds: PART_SPACING_COLUMNS is 20; every audio-board zone (audio_in, audio_out) is held west of J39's binding
line, 11.75 from its pads, so a part's courtyard comes no nearer than about 11.25; the board sizes are the least that
reading packs at.

### G363 - OWNER DECISIONS, 2026-12-17: the h7 Seed stack's io board may extend past J39; the Seed faces south

Asked, verbatim: *"With the sockets 20 columns apart, the io board's parts don't fit in any searched shape if J39 sits on
its east edge. Its least is 65 × 100, which puts about 6.6 mm of board (the spare header and part of the USB circuit)
east of J39. Is the io board extending past J39 acceptable?"*, with *"Yes, 65 wide (Recommended)"* and *"No, find another
way"*, the owner chose, verbatim: *"Yes, 65 wide (Recommended)"*. So G361's "J39 along the east edge" does not bind the io
board, which is 65 wide.

Asked, verbatim: *"Which way should the Seed face on its board? Both take the same area (about 60 × 89). Rotation 0: the
USB plug points north, the longest Seed audio run is 65 mm, the USB runs 36–40 mm. Rotation 180: the plug points south,
the longest audio run is 36 mm, the USB runs 49–53 mm. Either way the plug points at a rail, and how a USB cable reaches
it is still your open question."*, with *"Rotation 180, plug south (Recommended)"* and *"Rotation 0, plug north"*, the
owner chose, verbatim: *"Rotation 180, plug south (Recommended)"*. How a USB cable reaches the plug stays open.

### G364 - OWNER DECISION, 2026-12-17: the h7 Seed stack's six placement-zone drafts approved

Shown the six boards' placement zones (drafted/h7-seed-stack/h7-seed-stack-<board>/renders/intent.png, at 9fd36872)
with the question *"What is your verdict on these six boards' placement zones?"*, the owner answered, verbatim:
*"approved"*. The approval binds these bytes:

- intent.png: power a106919854b7ecea684a6ee335cda90ebdf5c45f557f3ed62a50c408817ceff6, bypass
  d842914d6158e1b07f76c33d4c5f48d5b61bdd3554f9e92d9b922fbe53c26c27, audio-in
  e3303379d8b05020815b6143223d728fc46f2d8052472f881c84fa63a29867bc, audio-out
  cbb8a80bd4da25f7057a9718667a45496551e201d5ee41cc16d3fbddbf1e8cc1, io
  e80a08a1e19ee0e380375b009055228c1341f127c3782c86fc79ededbfc773f1, seed
  3f61b8da6a4a695f080824a1c1f2bf573cd3420a5d91c151315f3bb3423ce7d4;
- floorplan-intent.json: power 9f60ac0532ec3fffe9115e66860a375807b16c28787b0fccd8a4b1d05ddafa09, bypass
  36dca6431ba65926009062cab9f994ddee059657b1c96ab7e7abf5ce637e9048, audio-in
  8490758a55e2cf0cd6c41aac8b593dbfa9771a683ef4e868151bf0493024cdec, audio-out
  e6f7c8a13132dc226c0dcdb940a462690d4859874523226c92b0aa3934bafb54, io
  5c26e2e4281cef1e0c9a698ddb36244807f4a376ff073ef3bd97ef9b6c69a3d2, seed
  b3ae9f33eef3362ffea212f056cfc6679e0571500aaf8e558f9481239da1bf65;
- layout-criteria placement-rules.json 2416ecdf363a74b1a0ea91babf2b0644859a06f8c31eb7ca0bf9ddb06f2ea611 and
  placement-policy.json 811014b6436fbb2cd6f8a97422109533100f434c01dc186d295971f2aafde7d8.

The verdict was given on the zones; the bus pages sent before it (the redrawn bus.kicad_sch, G360) have no verdict yet.
A change to any of these files goes back to him.

### G365 - OWNER DECISION, 2026-12-18: the io board's USB data pairs are routed as ordinary signals

Asked, verbatim: *"How should the io board's two USB data pairs (J20 to header J39) be routed? Nothing in the repo
states a pair gap, width, impedance or length match for them. Both pairs are full-speed USB (12 Mbit/s;
docs/h7-platform/firmware-facing-requirements.md), and J20 sits next to J39's USB pins, so each run is short (likely
under ~10 mm). The pair router hands any leg under 5.5 mm to ordinary routing anyway."*, with the options *"Ordinary
routing (Recommended)"* (*"Route the four nets like any other signal (0.3 width, 0.25 clearance). Full speed over a run
this short does not need impedance control. usb_pair becomes 'placed short beside J39' with no pair check. No new
figures needed."*), *"Coupled pair, board widths"* and *"90 Ω controlled pair"*, the owner chose, verbatim:
*"Ordinary routing (Recommended)"*.

The four nets are /USB_DP, /USB_DM, /io_USB_C_DP and /io_USB_C_DM. placement-rules.json `usb_pair` (approved in G364)
still describes routing as a pair; its change to match this decision changes that file's bytes, and goes back to him
with the change.

### G366 - OWNER DECISION, 2026-12-18: the stack boards are laid out as previews before the criteria are put to him

Asked to approve the revised stack layout criteria (placement-rules.json and placement-policy.json after G365, commits
c9ec7d2c and 4f85ce54), the owner declined the question and said, verbatim: *"please show me the boards before asking
for approval"*. The layout runner (tools/pcb/approval-record.ts) refuses to start unless an APPROVAL.md binds every
criteria file by sha256, and two of the stack's have never been put to him. Asked, verbatim: *"No board can be laid out
yet. The layout runner refuses to start until you have approved, by hash, every criteria file a board uses. Two of
those files have never been put to you: the stack's fab floor (route-fab-floor.txt) and each board's KiCad
design-rules file (.kicad_dru, generated from the rules). The rules and policy have also changed since G364. How should
I get the boards in front of you?"*, with *"Preview runs (Recommended)"* (*"Run the six boards outside the branch, under
a record headed PREVIEW that binds the current files' hashes and says you have not approved them. Show you the
renders. Then ask for your verdict on the criteria and the layouts together. Nothing is committed as approved."*) and
*"Ask approval first"*, the owner chose, verbatim: *"Preview runs (Recommended)"*.

So a PREVIEW record is never committed as an APPROVAL.md, and no preview candidate is a layout he approved. His verdict
on the criteria and on the layouts comes after he has seen the renders.

### G367 - OWNER DECISION, 2026-12-18: the h7 Seed stack's layout criteria approved, all of them, and the guard's baseline moved

After G366 he stopped the preview runs and asked what he had been asked to approve, then said, verbatim: *"I can't offer
you a verdict on what you asked for because i can't see what you're asking me to review. You must walk me through what
you are asking"*. He was walked through, in the conversation: why the layout runner needs approved criteria (the five
files per board and what each controls); the rules and policy changes since G364 field by field (the USB rule to G365;
the 13.6 limit judged as stated, not net of the bench frame's further 1.0 measurement margin, which would make it 12.6
and refuse the 13.0 electrolytics; the enforcement wording made true; the bounding-box wording; the status lines); the
fab floor's eight values, identical in key and value to the bench's approved floor; the design-rules files' rules (G315's
2 mm, G312's washers, and on power G357's three rules for the laid-down U2); and moving plan 4's model-diff guard
baseline from 8249569b to 2cb8598c. The owner answered, verbatim: *"everything is approved"*.

Read as: the revised rules and policy, the fab floor, the six intents and the six design-rules files, at the hashes
below; the 13.6 limit judged as stated (placement-rules.json heights.limit_reading); and the guard baseline moved to
2cb8598c. Each board's APPROVAL.md carries its rows. A change to any of these bytes goes back to him.

- shared (drafted/h7-seed-stack/layout-criteria/): placement-rules.json 49f3b87f70f7defd2719be2172bd2cb6cf3821abc7233240f975051d4dba1b90; placement-policy.json f3bb40db07649aa4c2a8a2e6c0ba6a71351e270638b28dcf41496eb5a6e60be7; route-fab-floor.txt 558c43529458823cad04c0198bbc7a8148e91305b6af4a16463545d29b25c92d
- power: floorplan-intent.json 9f60ac0532ec3fffe9115e66860a375807b16c28787b0fccd8a4b1d05ddafa09; h7-seed-stack-power.kicad_dru 33fa20993b8d2685da6deac65a6d317940ed39aea1f96453bba4a59298d53f43
- bypass: floorplan-intent.json 36dca6431ba65926009062cab9f994ddee059657b1c96ab7e7abf5ce637e9048; h7-seed-stack-bypass.kicad_dru 46fe1ecbb3a99a73bc801d70d48ae36b9d9e5b2c95b67873dad507296be3dad0
- audio-in: floorplan-intent.json 8490758a55e2cf0cd6c41aac8b593dbfa9771a683ef4e868151bf0493024cdec; h7-seed-stack-audio-in.kicad_dru 9c5994b9441d51633b5fc44de680afb37e375c0d817936e5bfb47ef62bf415f7
- audio-out: floorplan-intent.json e6f7c8a13132dc226c0dcdb940a462690d4859874523226c92b0aa3934bafb54; h7-seed-stack-audio-out.kicad_dru 9c5994b9441d51633b5fc44de680afb37e375c0d817936e5bfb47ef62bf415f7
- io: floorplan-intent.json 5c26e2e4281cef1e0c9a698ddb36244807f4a376ff073ef3bd97ef9b6c69a3d2; h7-seed-stack-io.kicad_dru 39b1a94e0cb85301205ab0bc07fbe6e25d12d7267e9253c3e0e40091efbbf0f9
- seed: floorplan-intent.json b3ae9f33eef3362ffea212f056cfc6679e0571500aaf8e558f9481239da1bf65; h7-seed-stack-seed.kicad_dru 9c5994b9441d51633b5fc44de680afb37e375c0d817936e5bfb47ef62bf415f7

### G368 - OWNER DECISION, 2026-12-18: the stack boards get room by a smaller part-to-part gap in places, not bigger boards

Task 6's first runs left power, audio-in, audio-out and io with no passing candidate
(docs/superpowers/plans/2026-12-16-h7-seed-stack-4-layouts-execution/task-6-diagnosis.md). Asked, verbatim: *"Four stack
boards (power, audio-in, audio-out, io) don't fit at your 2 mm part-to-part gap (G315). Each board was sized to the
smallest outline at which a careful offline packing just fits, so the busiest zones are 86-97% full (audio-in's level
stage 97%, audio-out's output stage 95%). The layout engine packs less tightly than that, and when a part won't fit it
quietly retries at 1 mm and then 0.02 mm. That is where all 182 too-close pairs come from. How should the boards get
room?"*, with *"Bigger boards (Recommended)"*, *"Smaller gap in places"* (*"Keep the board sizes and relax G315's 2 mm
(for example to 1 mm) between some or all part pairs. The drafter proposes where and the new figure, and it comes back
to you."*) and *"Search more first"*, the owner chose, verbatim: *"Smaller gap in places"*.

So the board sizes stay; the criteria drafter proposes where G315's 2 mm is relaxed and to what figure, and the
proposal goes back to him. Until he approves it, G315's 2 mm stands everywhere.

### G369 - OWNER DECISION, 2026-12-18: the stack boards' 2 mm part-to-part rule is replaced by industry practice

Right after G368 (*"Smaller gap in places"*), the owner stopped its recording and said, verbatim: *"Let's change the 2mm
part to part gap rule to conform to industry standards instead. That large gap rule was put in place for simpler
boards. It doesn't apply here"*.

What it binds: on the six h7 Seed stack module boards (power, bypass, audio-in, audio-out, io, seed), G315's 2 mm
part-to-part spacing is replaced by industry practice, the reading G341 gave the bench board and G326 the box board:
the footprint courtyard is the spacing, and courtyards may touch but never overlap (KiCad Library Convention F5.3,
citing IPC-7351C; source and what was not verified in docs/h7-seed-prototype/decisions.md
CR-SEED-PART-SPACING-COURTYARD). It supersedes G368's direction (a smaller gap chosen in places): the board sizes stay,
and no per-pair figure is drafted. The edits to placement-rules.json, placement-policy.json and the six .kicad_dru files
that follow change bytes G367 bound, so they go back to him. G315 is not deleted: it still governs other boards.

### G370 - OWNER DECISION, 2026-12-18: a runner keep-out step keeps the router out from under the power board's laid-down U2

Task 6 found the router puts other nets' tracks and vias under the laid-down U2 and runs /VIN_9V near its tab, against
G357's rules: the router reads only clearance rules from the .kicad_dru (docs/superpowers/plans/2026-12-16-h7-seed-stack-4-layouts-execution/task-6-diagnosis.md,
cause 2). Asked, verbatim: *"On the power board the router runs other nets' tracks and vias under the laid-down U2
(LM2940), and runs VIN_9V near its tab. That breaks your G357 rules. The router never sees those rules: it reads only
clearance rules from KiCad's design-rules file and skips the rest. How should the router be kept out from under U2?"*,
with *"Keep-out step (Recommended)"* (*"Before routing, the runner draws a KiCad keep-out area on the front copper over the
placed U2's body, leaving its pad row open: no tracks and no vias there. This is slightly stricter than G357, which also
allows U2's own ground and supply under it. It is a new runner step, so the policy changes and comes back to you with
the boards."*), *"Router option"* and *"Teach the router"*, the owner chose, verbatim: *"Keep-out step (Recommended)"*.

### G371 - OWNER DECISION, 2026-12-18: route at a high via penalty, and show him the passing candidate with the fewest vias

The owner, on being sent layouts carrying 10 to 120 vias, verbatim: *"what are the results of your vias experiment? You
have asked me to approve board layouts that have clearly unnecessary vias--and vias are NOT free to manufacture."* The
via test (docs/superpowers/plans/2026-12-16-h7-seed-stack-4-layouts-execution/via-test.md) found the router's
`--via-cost` at 1500 took bypass candidates from 10-14 vias to 0 and seed candidates from 82-97 to 33-52, every check
passing; the approved policy allowed only the default. The verdict requests on every layout sent so far were withdrawn.
Asked, verbatim: *"Shall the drafter add the via penalty and the fewest-vias selection to the policy on that basis?"*,
the proposal being (1) the policy allows the router's via penalty at 1500, the highest tested, on every board; (2) the
runner records each candidate's via count, and among candidates passing every check the one with the fewest vias goes
to him; (3) both go into one revision with the G370 keep-out, reviewed, then all six boards re-run. The owner answered,
verbatim: *"yes"*.

### G372 - OWNER VERDICT, 2026-12-18: the preview layouts of power, audio-in, audio-out and bypass; the seed board's 33 vias are excessive

Shown, one message per board carrying only *"What is your verdict on this layout of the <board> board (candidate N)?"*,
the passing candidate with the fewest vias (G371) from preview runs (G366) of seeds 1-8 under the G369-G371 revision,
which he had NOT yet approved (each run bound an uncommitted "PREVIEW - NOT AN APPROVAL" record; the committed
APPROVAL.md files still bind G367). io had no passing candidate and was not shown. The runs are gitignored; copies are
kept at /tmp/claude-1000/s/287322337281/scratchpad/shown372/.

| board | candidate | vias | run.json sha256 | final board sha256 |
| --- | --- | --- | --- | --- |
| power | 1 | 0 | `2eac1c776d9b8d02...` | `d7259cc74c6b5dba...` |
| audio-in | 8 | 3 | `807cbf64df061b59...` | `9ba883332113df12...` |
| audio-out | 6 | 2 | `2698fc74bd5f7972...` | `e533abe218987c7f...` |
| bypass | 1 | 0 | `9800c7f3a24415cc...` | `c88196e28d0071c1...` |
| seed | 5 | 33 | `14ea094789060cc8...` | `1efd16c16e16a6eb...` |

The owner's words, verbatim: *"All the boards except the seed board look good. I think 33 vias on the seed board is
excessive."*

Not yet bound: these are verdicts on layouts made under criteria he has not approved, so no LAYOUT-APPROVAL.md is
written until the revision's criteria are approved and the candidates' inputs are checked against them by sha256.

### G373 - OWNER DECISION, 2026-12-18: the power board's keep-out covers U2's whole courtyard, pad row included

Diagnosis: docs/superpowers/plans/2026-12-16-h7-seed-stack-4-layouts-execution/diag372.md, part A. Asked, verbatim:
*"Power board, U2 keep-out: on candidate 8, tracks of another net clipped the corners of U2's courtyard beyond its pad
row, in the strip G370 left open. Your G357 rule forbids that, so the design-rule check failed the board. Keeping the
whole courtyard closed instead fixes it: in a scratch test, all 8 power candidates passed the U2 rules, with vias at 0–6
per board (two candidates gained 1–2). U2's own supply and ground then reach its pads from the back copper. That departs
from your G370 choice to leave the pad row open. Which do you want?"*, with *"Close whole courtyard (Recommended)"*
(*"The keep-out covers all of U2's courtyard, pad row included. A one-line board setting, no code change. Your accepted
power candidate 1 would be re-routed and re-shown to you."*), *"Keep the strip open"* and *"Pads' length only"*. The
owner chose, verbatim: *"Close whole courtyard (Recommended)"*. This supersedes G370's "leaving its pad row open"; his
G372 verdict on power candidate 1 does not carry to the re-routed board.

### G374 - OWNER DECISION, 2026-12-18: io's C87 gets its own zone, the pocket south of J39, which no other part may enter

Diagnosis: diag372.md, part B. Asked, verbatim: *"io board: the large laid-down capacitor C87 fits its USB zone in only
one spot, a pocket south of J39 with about 3 mm to spare. On all 8 candidates the placer put a resistor there first,
then silently placed C87 30 mm outside the zone. Separately, the placer often moves C86 17.5 mm from its chip U19 (the
limit is 10). How should C87 be fixed?"*, with *"Reserve the pocket (Recommended)"* (*"Give C87 its own zone, the
pocket south of J39, which no other part may enter. A change to io's zone file only, so your verdicts on the other four
boards are untouched. It comes back to you with the io board."*), *"Fix the placer"* and *"Enlarge the zone"*. The owner
chose, verbatim: *"Reserve the pocket (Recommended)"*. C86 was not decided by this answer.

### G375 - OWNER DECISION, 2026-12-18: io's U19 and C86 get a zone of their own inside MIDI-in, at most 17.14 mm tall

Evidence: docs/superpowers/plans/2026-12-16-h7-seed-stack-4-layouts-execution/g374-scratch.md. Asked, verbatim: *"io
board, C86 (the decoupling capacitor for opto-isolator U19): U19 fills the full 10 mm width of its MIDI-in zone, so C86
can only sit above or below it, and nothing stops the placer moving it far away. With C87 now in its own pocket, C86
ends up 13.5–20.5 mm from U19 on 6 of 8 trial placements; the limit is 10 mm. How should C86 be kept within 10 mm?"*,
with *"U19+C86 own zone (Recommended)"* (*"Give U19 and C86 a zone of their own inside MIDI-in, at most 17.14 mm tall,
so they can never be more than 10 mm apart. The rest of MIDI-in goes to the other three parts. I'd put the pair at the
north end, toward J39's MIDI pins; that position is my choice and comes back to you with the board."*), *"Widen
MIDI-in"* and *"Fix their positions"*. The owner chose, verbatim: *"U19+C86 own zone (Recommended)"*.

### G376 - OWNER DECISION, 2026-12-18: the seed board alone routes its whole-board pass at the 0.05 mm grid with a via cost of 15000

Evidence: docs/superpowers/plans/2026-12-16-h7-seed-stack-4-layouts-execution/seed-vias.md. Asked, verbatim: *"Seed
board vias: the experiment found the router misses gaps between header pins. Routing the whole board on a 0.05 mm grid
instead of 0.1 mm, with a via penalty of 15000 instead of 1500, brought the six seed placements to 10–20 vias on the four
that passed every check (they had 33–42). The fewest-vias rule would show you candidate 6 at 10 vias, which equals that
placement's crossing floor. Layer planning on its own gave 21–39. The cost is about 1.8× routing time. Where should this
apply?"*, with *"Seed board only (Recommended)"* (*"Only the seed board routes at the 0.05 mm grid with a 15000 via
penalty. Your verdicts on audio-in, audio-out and bypass stand; power is re-routed anyway for the keep-out."*), *"All six
boards"* and *"Neither yet"*. The owner chose, verbatim: *"Seed board only (Recommended)"*. G371's 1500 stands on the
other five boards.

### G377 - OWNER VERDICTS, 2026-12-19: on the G369-G376 preview layouts, every board except io

Shown, one message each with only a verdict question: power candidate 1, io candidate 1 and seed candidate 6, from
preview runs under the G369-G376 revision. audio-in 8, audio-out 6 and bypass 1 were not re-shown: their placement and
copper are the same as the G372 copies (sorted line sets identical ignoring UUIDs), so his G372 verdicts carry.

| board | candidate | vias | run.json sha256 | final board sha256 |
| --- | --- | --- | --- | --- |
| power | 1 | 0 | `38e81f816bdd7efc...` | `0ae73b62081cc681...` |
| seed | 6 | 10 | `8b7a0f2e2c4def2c...` | `76a0909a45796071...` |
| audio-in | 8 | 3 | `182da9c355ad07f2...` | `4d0d7c38ba73f0db...` |
| audio-out | 6 | 2 | `14343566bb2a4530...` | `d8c4eb939aaac390...` |
| bypass | 1 | 0 | `3ac7212583a34e90...` | `d74af4ab313024ae...` |
| io | 1 | 30 | `43ea93e5b09a89bb...` | `6c156adcbad8fab9...` |

The owner's words, verbatim: *"all the boards except the io board look fine. I want to try the stricter via settings on
the io board to see if we can reduce the via count"*

Not yet bound, as with G372: no LAYOUT-APPROVAL.md until the revision's criteria are approved.

### G378 - OWNER DECISION, 2026-12-19: try G376's stricter via settings on the io board

Same message as G377, verbatim: *"I want to try the stricter via settings on the io board to see if we can reduce the
via count"*. The stricter settings are G376's: the whole-board route pass at the 0.05 mm grid with a via cost of 15000.
"Try" is recorded as he said it: the io board is to be routed that way and shown to him; it does not by itself decide
that the setting stays.

### G379 - OWNER VERDICT, 2026-12-19: io candidate 1 under G378's via settings

Shown, in one message with only a verdict question: io candidate 1 from a preview run with G378's settings (whole-board
pass at the 0.05 mm grid, via cost 15000 on every pass; policy sha256 a9991d92...). 17 vias, against 30 under 1500
(G377); 2 of 8 seeds passed; its B.Cu GND pour is 4 connected regions, which he was told no criterion addresses.

| board | candidate | vias | run.json sha256 | final board sha256 |
| --- | --- | --- | --- | --- |
| io | 1 | 17 | `9bb234a752ee227d...` | `a747088af064d3be...` |

The owner's words, verbatim: *"approved"*

He gave a verdict on the layout; he did not say in words whether G378's trial setting stays. The policy keeps it,
since this candidate exists only under it, and the criteria walk-through that follows puts that to him with the rest.
Not yet bound: no LAYOUT-APPROVAL.md until the revision's criteria are approved.

### G380 - OWNER DECISION, 2026-12-22: the stack's revised layout criteria approved; io keeps G378's via settings; ties go to the lowest seed

He was walked through, in the conversation, every value that changed in the layout criteria since G367 (compared against
commit f3c13f20, prose fields aside), each with the decision it came from: the part spacing (G369: courtyards may touch,
never overlap; the placer's --clearance 0.25), the via cost of 1500 and the fewest-vias selection (G371), power's keep-out
over U2's whole courtyard (G370, G373), the seed board's 0.05 mm grid and via cost of 15000 (G376), and io's C87 pocket and
U19+C86 zone (G374, G375), told that the zone's north-end position was the earlier agent's choice, not his. He was told
the fab floor, the other five boards' intents, the design-rules files and the layout code changed in wording only, and
that power, seed, audio-in, audio-out and bypass were laid out on the policy before io's G378 lines were added
(833718d1... against a9991d92...), which changes nothing on those five, whose run records show the same route flags.

Asked, verbatim: *"So: on (a), does io keep the stricter via setting? On (b), is "lowest seed wins a tie" acceptable? And
on (c), do you approve the revised rules?"* - where (a) was G378's trial (io at --via-cost 15000 on every pass and
--grid-step 0.05 on its whole-board pass, which took io from 30 vias to 17 and is the only setting his G379 candidate
exists under), (b) the drafter's candidate_selection.tie_break (it decided one board so far: bypass, four candidates at
0 vias, seed 1 shown), and (c) items 1-6 of the walk-through. He was also told, without being asked, that the three route
options still marked PROPOSED in the policy (--no-fix-drc-settings, --output, and --grid-step 0.05 on the closing pass)
were in the bytes he approved in G367 and would be read as accepted.

The owner's words, verbatim: *"yes to all"*

Read as: G378's setting stays on the io board (no longer a trial); the lowest-seed tie-break is his; and the criteria are
approved at the hashes below, which each board's APPROVAL.md now carries. The files' own status texts still say the
revision awaits his verdict and the three options are proposed: they are not edited, because their bytes are what he
approved, and an edit would need his approval again. This entry is where the approval is recorded; the texts are brought
into line with it in the next revision that goes to him.

- shared (drafted/h7-seed-stack/layout-criteria/): placement-rules.json 332be333b59a22264d1e0568256ee29de63caf1db68037544ce5fc531b3f404b; placement-policy.json a9991d92b581657d09cd302f4a6ab56ef75a7ac9e76488cd2060803b7e093d7e; route-fab-floor.txt 0bbff961421cf183108a2c0fea530aedb20808d549d5cc12258d3f3961c4a8bc
- each board's floorplan-intent.json and design-rules file: in its APPROVAL.md.

### G381 - OWNER DECISION, 2026-12-26: R35, R43 and R127 are bought as 0.6 W resistors, not held to 1/4 W by judgement

The parts-list tool requires a resistor's rating to be at least twice the most it can dissipate. Three stack resistors
fail that against a 1/4 W part, each only under a fault: audio-out's R35 and R43 (audio_out_r_s_l/r, 100 ohm, in series
with the output jack), at the TLC2272's absolute-maximum output current of 50 mA into a shorted jack, 0.25 W, 0.5 W
doubled (circuits/h7-seed-stack/bom/audio-out.ts held them at a 30 mA judgement pending this ruling); and io's R127
(io_r_rc, 10 ohm), with the MIDI OUT patched into another 3.3 V MIDI OUT, about 173 mA, 0.300 W, 0.600 W doubled
(circuits/h7-seed-stack/bom/io.ts). The owner was told the faults are rare and usually brief, that 0.6 W parts are
normally the same body size as 1/4 W ones and cost a few cents more, that a fitting part at both suppliers was not yet
confirmed, and was asked: *"Do you want the 0.6 W parts, or ¼ W with the faults ruled out of the design?"*

The owner's words, verbatim: *".6 watt parts is fine"*

Read as: the three bounds take the datasheet's worst case (R35/R43 at 50 mA, no longer the 30 mA judgement; R127 as
it stands), and those lines are filled with resistors rated at least 0.6 W that fit the boards' footprints.

### G382 - OWNER DECISIONS, 2026-12-26: R127 a 5 % 1 W resistor; C10/C15 the KEMET 47 nF; U2 bought as LM2940CT-12

Three parts-list choices on the h7 Seed stack, put to the owner together.

1. R127 (io_r_rc, 10 ohm, io board). Its G381 bound needs 0.60031 W, so a 0.6 W part fails and a 1 W part was chosen,
   Vishay Dale CPF110R000FKEE6 (1 %) at 1.32 USD each. The owner was told this, and that a 5 % 1 W Vishay PR01 part costs
   about 0.12 USD and that 5 % is plenty for a resistor that only limits current, and was asked to keep the 1.32 USD
   part or switch.
2. C10 and C15 (audio-in, 47 nF). The model's TDK FG16C0G1H473JNT00 is unbuyable; offered KEMET C315C473J3G5TA, the same
   C0G kind, value and 5 % tolerance, rated 25 V against the TDK's 50 V (the board's highest rail is 12.6 V), Mouser
   only (none at Digi-Key), about 0.74 USD.
3. U2 (power board regulator). The model's LM2940CT-12/NOPB has no stock at either supplier; offered LM2940CT-12, the
   same TI datasheet, pins and specs, possibly a tin-lead finish, called not recommended for new designs by one third
   party (unconfirmed with TI), Digi-Key only. Told that buying it needs a small tool addition: a per-line record in the
   board's bom.json that this part stands in for the model's, carrying the owner's reason.

The agent recommended yes on 2 and 3, twice. The owner's words, verbatim: *"switch to the 5% resistor. Your
recommendations for the other two"*

Read as: R127 is bought as the 5 % 1 W PR01 part; C10/C15 as KEMET C315C473J3G5TA; U2 as LM2940CT-12, standing in for
the model's LM2940CT-12/NOPB, which the frozen model keeps naming. The reading of the second sentence as acceptance of
the recommendations is the agent's, and was said back to the owner in the same exchange.

### G383 - OWNER DECLINATION, 2026-12-27: the part-selection tool does not track parts on hand, for now

Designing part selection (docs/superpowers/specs/2026-12-27-part-selection-design.md), the owner was asked whether the
tool should keep a list of parts already on his shelf (the 100-piece stock buys), so a later order could leave them out
and prefer them, at the cost of keeping the list current; the agent suggested leaving it out for now.

The owner's words, verbatim: *"I don't want to worry about my parts on hand yet. We can add that to later versions. I
want to focus on cost efficiency first."*

Read as: no on-hand inventory in this version; every order is priced as if nothing is held. Declined for now, not
closed: it belongs to a later version, and is not to be raised again unprompted.

### G384 - OWNER DECISION, 2026-12-27: the part-selection design approved

The owner was shown the part-selection design (docs/superpowers/specs/2026-12-27-part-selection-design.md at commit
8e062f97): roles and per-position constraints for resistors and capacitors, envelopes for every other bought part,
couplings checked on the final picks, choosing by what the whole order would actually cost under the existing buying
rule (a disclosed local search, not a guaranteed optimum), one site preferred, only active normally-stocked parts, and
a live stock check before upload files are written. It included both findings of the PR 43 design review.

The owner's words, verbatim: *"approved"*

Read as: the design binds the implementation plan written from it; the calls marked as the agent's in it stand unless
the plan's execution finds a reason to rule otherwise, recorded in its execution record.

### G385 - OWNER DIRECTIVE, 2026-12-27: the h7 Seed stack's PCB layouts may not change; they are in fabrication

During the part-selection plan (docs/superpowers/plans/2026-12-27-part-selection.md), the owner said, verbatim:
*"you can't change the pcb layout. It's already in fabrication"*

Read as: part selection must fit the six stack boards exactly as laid out and ordered (Plan 4's fab packages, commit
441c6d94) - same footprints, same holes, same spacing. The design already excludes a different footprint (spec
Non-goals); this makes it binding for every task, and a part that would need a layout change is not a candidate.

### G386 - OWNER DIRECTIVE, 2026-12-27: future designs optimise parts for cost before PCB layout

After G385 (the stack's layouts are in fabrication and fix its footprints), the owner said, verbatim:
*"Future designs should optimize parts for cost prior to pcb layout"*

Read as: for a board headed to PCB layout, part selection runs before layout, and the layout is drawn for the parts
chosen, so a cheaper part with a different footprint stays available. The current part-selection plan keeps its
non-goal (no footprint change) because its first boards are already fabricated; choosing footprints by cost before
layout is follow-on work, noted in the spec's "Left open". Recorded in CLAUDE.md beside "WHERE A FULLY SPECIFIED BOM
BINDS".

### G387 - OWNER DIRECTIVE, 2026-12-28: supplier API calls are cached, with a multi-day expiry, using an off-the-shelf library

After the part-selection plan, told that nothing cached the Mouser and Digi-Key lookups and that `make select` was hitting
Mouser's per-minute limit, the owner said, verbatim:
*"If you're hitting api limits, you MUST cache api calls with a sensible expiration. Caching is a well understood
capability and there are off-the-shelf open source caching solutions that will help you declare caching policy without
having to implement the logic yourself. Prices and stock are not so volatile that a multi-day cache expiry will have a
negative impact."*

Read as: every supplier lookup (catalog refresh, select's live stock check, the researcher's searches) goes through a
cache whose expiry is declared, not hand-written, and is measured in days; a stock or price answer up to that age is
acceptable for select's live check. This supersedes the agent's suggestion of the same day, which was to keep answers
only within one run.

### G388 - OWNER DIRECTIVE, 2026-12-28: one common supplier API access layer, with the read-through cache inside it

While the agent was writing the G387 design as a wrapper around the supplier clients, the owner said, verbatim:
*"You need a common api access layer with a read-through cache built in behind it so caching and policy is not
optional. No client code should be able to call apis directly."*

Read as: there is exactly one module that sends requests to a supplier API. Caching, expiry and pacing live inside
it and cannot be bypassed; every other module (the site clients, refresh, select, the researcher, capture) reaches a
supplier only through it, and a check that can fail enforces that nothing else calls a supplier API.

### G389 - OWNER DIRECTIVE, 2026-12-28: the supplier cache persists on disk across invocations

Reviewing the G387/G388 design, the owner said, verbatim:
*"The cache must be persistent to survive for multiple days across all invocations. In-memory cache only is not
acceptable"*

Read as: a stored answer is on disk before the call that fetched it returns, and every later run (any command,
any process) reads it from disk until it expires; nothing depends on a process staying alive or exiting cleanly.

### G390 - OWNER DIRECTIVE, 2026-12-28: cache policy and rate limiting come from standard engines, not code written here

Reviewing the G389 revision (which had the layer save after every store, merge concurrent writers, and pass fetch
dates to callers), the owner said, verbatim:
*"Client code does not get to decide if a cached response is too old. All cache policy and logic must be contained in
the caching layer inside the api access layer. The api access layer should have no caching logic of its own, beyond
using a robust, industry standard caching engine. Caching is hard to get right--you MUST NOT re-invent caching logic
(hence the demand for a read-through cache). This is not a high performance system, so you don't need to optimize for
in-memory caching. You need to optimize for API politeness. The API access layer should have rate limiting built into
it so client code doesn't need to be polite. All of this is a well-understood problem domain with robust tooling
available to support it. DO NOT INVENT YOUR OWN"*

Read as: the access layer configures a standard read-through caching engine with a persistent store, and a standard
rate-limiting/retry library; it writes no expiry, persistence, merge, staleness or pacing logic itself, and no caller
sees or judges a cached answer's age. The hand-written pacing in tools/suppliers/pacing.ts is superseded and deleted.

### G391 - OWNER DECISION, 2026-12-28: the supplier access-layer design approved

The owner was shown the supplier access-layer design (docs/superpowers/specs/2026-12-28-supplier-cache-design.md at
commit 9291cc2d): one access layer as the only sender of supplier requests; cache-manager's read-through `wrap` over a
Keyv SQLite store at ~/.cache/audio-circuits/suppliers/cache.sqlite with a 3-day expiry; p-queue and p-retry for rate
limiting and retry; Digi-Key's token exchange queued but never cached; no caller told an answer's age; pacing.ts
deleted; a scan test that fails on a direct call; and the stated limit that the rate cap holds within one run, not
across simultaneous runs.

The owner's words, verbatim: *"approved"*

Read as: the design, its 3-day expiry and its stated limit bind the plan written from it.

### G392 - OWNER DIRECTIVE, 2026-12-28: client code knows nothing about where supplier answers came from

Shown the access-layer plan's note that a catalog refresh from cached answers would stamp today's `checked` date on
prices up to 3 days old, the owner said, verbatim:
*"Why does client code care about freshness of the catalog if I've already told you that cache policy is ONLY allowed
in the api access layer? The client code should ALWAYS request from the access layer, the caching layer decides if the
responses are fresh enough, the access layer imposes the rate limit. Client code knows NOTHING about where those
answers came from."*

Read as: no code outside the access layer records, compares or reports when a supplier answer was fetched, and none
keeps its own copy of supplier answers to judge later. Where client code needs a price, stock or status, it asks the
access layer.

### G393 - OWNER DECISION, 2026-12-28: a BOM is an approved parts list and needs no lookups

The agent proposed, from G392, that `make bom` and `make check` ask the access layer for prices, stock and status
instead of reading the catalog, dropping the catalog's `checked` dates, the 45-day stale-price report and the refresh
command. The owner said, verbatim:
*"No. BOMs are not the same as api lookups. A BOM is an approved parts list. The approved parts list should not need
any lookups"*

Read as: the proposal is declined. `make bom` and `make check` stay offline and read the approved parts list and the
catalog as they do now; supplier lookups are for the commands that look parts up (lookup, search, source, refresh,
select's live check, the part researcher). G392 binds those commands: below the access layer they carry no fetch date
and no freshness judgement of a supplier answer.

### G394 - OWNER DIRECTIVE, 2026-12-28: a separate, occasional step checks whether an approved BOM is still available

Following G393, the owner said, verbatim:
*"We can have a separate build step that checks a BOM to see if its still available. But, that shouldn't be a regular
occurrence"*

Read as: a make target, separate from `bom`, `check` and `select`, looks up each part of a board's (or a set's)
approved parts list through the access layer and reports what is no longer listed, short of stock, or no longer
qualifying. It writes nothing, and no other target runs it, so it happens only when someone asks for it.

### G395 - OWNER DIRECTIVE, 2026-12-28: the supplier rate limit is enforced at the API level

Told that the access layer's rate limit holds within one command only, so separate commands, at the same time or one
after another, each start their own spacing, the owner said, verbatim:
*"the rate limit should be enforced at the api level."*

Read as: a site's rate limit is one budget for that API, shared by every command and process that reaches it through
the access layer, not one budget per process. As with G390, it comes from a standard rate-limiting engine with a shared
store, configured inside the access layer, and is not hand-written.

### G396 - OWNER DECISION, 2026-12-28: library versions are the agent's call

Asked whether to accept package.json forcing keyv 6.2.0 under cache-manager, which declares keyv 5 (the SQLite store
that runs under Bun needs keyv 6), the owner said, verbatim:
*"i don't care about library versions"*

Read as: the keyv override stands, and choosing or pinning a library version is not an owner question. The tests are
what show a version pairing works.

### G397 - OWNER DECLINATION, 2026-12-04: the ground pour sitting under all four mounting washers is NOT a question for this board, because it is a prototype

**NUMBERED G348 UNTIL 2026-12-29.** When `feature/digital-pedal-platform` merged `main`, that branch had
independently taken G348, G349 and G350 for the h7 Seed stack, and one of its citations sits in a frozen file,
so these three moved to G397, G398 and G399. A `G348` written on `main` before 2026-12-29 means this entry.

**NUMBERED G340 UNTIL 2026-12-12.** It was written on the `feature/pt2399-core`
branch while a second branch independently took G340, G341 and G342 for the h7
Seed bench board; the collision surfaced when the branches merged, and these
three entries moved to G348, G349 and G350. A `G340` in a commit message from
that branch means this entry. Nothing about the decision changed and his words
are untouched.

> *"don't worry about washer clearance for this prototype board"*

**What was put to him.** The generated build guide reports, as a measurement,
that copper comes 1.85 mm from each of the four hole centres against a 3.5 mm
washer radius - so the B.Cu ground pour lies 1.65 mm inside the washer at all
four holes. It is under solder mask rather than bare: the mask opening at each
hole is 3.2 mm against a 3.2 mm drill at `pad_to_mask_clearance 0`, so nothing
but the hole itself is uncovered. The guide stated the figures and the choice
they imply - a washer bearing on mask over the ground plane is a
chassis-to-ground bond waiting to happen if the mask ever wears through, wanted
if the enclosure is meant to be bonded and not wanted if it is meant to be
isolated - and gave no verdict, because that is his.

**What the declination covers, and what it does not.** It is scoped to THIS
board, by the reason he gave: it is a prototype. It is the same reason he gave
in **G312** for taking the standard M3 hole on this board - *"It doesn't matter
that much. I have both sizes and this is for prototyping"* - and it is the
second time that reason has settled a mounting-hardware question here. It is
NOT a ruling that pour-to-washer clearance never matters, and it is NOT
permission for a tool to stop measuring it: the measurement is cheap, it is
already taken on every run, and a board destined for an enclosure is a
different question he has not been asked.

**What this does to the artifacts.** Nothing is gated on it, so nothing
unblocks. `tests/pcb/settled-mounting-holes.test.ts` keeps re-measuring the
four clearances on every run and keeps asserting nothing about whether they are
acceptable. The build guide keeps printing the figures, and now prints this
declination beside them, so the next person to read it does not re-raise a
question he has answered - which is the whole reason an owner declination is
the one thing still recorded in this file.

**What would REOPEN it** this circuit going into an enclosure, or any board
whose pour-to-washer geometry he has not been shown. A declination on a
prototype is not a standing rule, and **CLAUDE.md** is explicit that *"a
question he declined is not a closed question, but nobody asks him again
unprompted."*

### G398 - OWNER DECISION, 2026-12-10: pushing the PT2399 past its recommended operating conditions is part of the experiment, so the resistance floor is a control and not a chosen value

**NUMBERED G349 UNTIL 2026-12-29.** When `feature/digital-pedal-platform` merged `main`, that branch had
independently taken G348, G349 and G350 for the h7 Seed stack, and one of its citations sits in a frozen file,
so these three moved to G397, G398 and G399. A `G349` written on `main` before 2026-12-29 means this entry.

**NUMBERED G341 UNTIL 2026-12-12**, for the reason **G397** records.

Asked which of the three pin-6 resistance floors should bind the bench
experiment that drives pin 6 - 9.2 kOhm from the recommended operating
conditions, 2 kOhm from the ElectroSmash analysis, or 1 kOhm from the
datasheet's note 5 - he declined the premise of the question:

> *"I want to be able to push the chip to its limits in breadboard testing...
> that's part of the experiment"*

**WHAT IT DECIDES.** Not a value. It rules that the design must not pick a
floor at all, because the frontier is the thing being explored. R_sense in
`circuits/vco-current-drive/` is therefore a fixed 1K2 at 1 percent in series
with a 20K pot (RANGE), spanning a controlled fast end of 46.5 ms to 224.6 ms -
from 2.95 times the datasheet's 5 MHz clock ceiling down to inside it.

**AND IT SEPARATES TWO BOUNDS THE QUESTION HAD CONFLATED, which is the part
worth keeping.** `docs/pt2399-core/DATASHEET.md` carries both figures but they
are not the same kind of limit. 9.2 kOhm follows from the recommended operating
conditions and the clock ceiling: under it the part is out of spec, with rising
THD and noise, which is the territory he is asking for. 1 kOhm is note 5 and is
about **latch-up at power-on** - not degraded performance but a part that may
not start. So his ruling turns the first into a knob and leaves the second
enforced in copper. The 1 percent tolerance on the fixed resistor is there
because it is the only part holding that bound: worst case it keeps pin 6 at
1158 Ohm, 16 percent clear.

**WHAT IT DOES NOT LICENSE.** Driving current *into* pin 6. A builder check on
2026-12-10 found that the design's previous revision did that by accident over
half of its control range, through a forward-biased base-collector junction,
and `DATASHEET.md` records that pin 6's direction of programming is NOT STATED
and that it has no maximum current figure. That fault is bounded to about 22 uA
by a 47K base resistor and a V_ctrl clamp, and the clamp holds at every RANGE
setting. **Exploring that direction deliberately, from a current-limited
source, is a separate experiment he has not asked for and the design forbids.**

**WHAT WOULD SETTLE THE REST.** Two further limits are undesigned, and the
first bears on every value: Vcc is specified 4.5 / 5 / 5.5 V, and because pin
2's REF is VCC/2, moving Vcc moves pin 6's voltage and rescales every current
in the RANGE table. The design is sized from a 2.5 V figure the manufacturer
does not state. A measurement on the fabricated board - pin 6 loaded and
unloaded, and its I-V behaviour in both directions - is the open owner question
that remains, recorded in
`docs/superpowers/specs/2026-12-09-off-board-experiments-design.md`.

### G399 - OWNER DECISION, 2026-12-12: *"looks good"* is approval, so the two off-board experiment pages may be printed and built from

**NUMBERED G350 UNTIL 2026-12-29.** When `feature/digital-pedal-platform` merged `main`, that branch had
independently taken G348, G349 and G350 for the h7 Seed stack, and one of its citations sits in a frozen file,
so these three moved to G397, G398 and G399. A `G350` written on `main` before 2026-12-29 means this entry.

**NUMBERED G342 UNTIL 2026-12-12**, for the reason **G397** records. The h7 Seed
bench board's own `G342` - a declination about vias, written the same week on
the other branch - is a different decision entirely.

Asked whether *"looks good"* - his verbatim verdict of 2026-12-11 on the
`cmos-chaos-lfo` and `vco-current-drive` schematic pages - carries what the
2026-10-29 ruling gave *"serviceable"* and *"MUUUUCH better"*, namely approval
sufficient to print those pages in a build guide and build from them:

> *"looks good means approved"*

**WHAT IT DECIDES.** The two pages recorded at
`docs/schematic/verdicts.md` - `cmos-chaos-lfo.kicad_sch` sha256
`f04f6f23...` and `vco-current-drive.kicad_sch` sha256 `d6a7171a...` - are
approved, and the bench build packet may print them for him to build from.

**IT IS HIS OWN NAMING OF HIS OWN WORDS, WHICH IS THE ONLY WAY THIS QUESTION
COULD BE ANSWERED.** `EVALUATING-DRAWINGS.md` §5 says approval is state the
reviewer writes and is never derived, and `docs/schematic/verdicts.md` says in
terms that an agent reasoning about whether some new phrase amounts to approval
*"has the answer already - it does not, and the question goes to him."* So the
question went to him and this is the answer. **It is not a decision procedure an
agent may now run.** The 2026-10-29 parenthesis - *"do not generalize this into
a dumb rule"* - still binds for every phrase he has not named, and this entry
adds exactly one phrase to the set he has.

**WHAT IT DOES NOT DECIDE.** It is a verdict on two drawings and not a clearance
of either circuit: both experiments are unbuilt and unmeasured, and it closes no
bench check. It settles neither open owner question - how far R9 may go down, and
whether the first bench measurement may run on his fabricated board (**G398**,
and
`docs/superpowers/specs/2026-12-09-off-board-experiments-design.md`).

**THE CROPS.** The eight region crops of each page went out on 2026-12-11 *after*
the verdict, which the verdicts record states plainly is a defect in the handover
- all three repairs that loop made were invisible at whole-page zoom. They were
sent carrying only the question of whether the verdict still stands. He answered
after they were sent and did not withdraw it. **That the verdict stands rests on
his words, not on any check or on the absence of a reply.**

### G400 - OWNER DECISION, 2026-12-29: how a register-number collision is resolved is the agent's call

Merging `main` into `feature/digital-pedal-platform` found both sides had taken G348, G349 and G350 for different
decisions. Asked whether to renumber main's three or to make a one-off exception to the plan 2 freeze for one comment
in circuits/h7-seed-stack/bus.ts, the owner said, verbatim:
*"I dont care"*

Read as: the agent chooses. Main's three moved to G397, G398 and G399 (each carries the note), so nothing frozen
changed and no citation on the branch changed its meaning.

### G401 - OWNER DECISION, 2026-12-29: for the h7 Seed stack power board's C5, a stated maximum ESR is accepted as showing the LM2940's 0.1 ohm minimum

Part selection's question 4: no 100 uF part fitting C5 (power_c_va_out, the LM2940's output capacitor) states a
minimum or typical ESR, and the picked KEMET ESL107M050AGMAA states only a maximum, 0.12 ohm at 100 kHz, which
cannot show the regulator's 0.1 ohm stability floor is met. Offered three choices (a part stating a typical or
minimum ESR in the window; accepting the stated maximum as good enough; dropping the lower bound), the owner said,
verbatim:
*"accept the max esr as good enough"*

Read as: on this one position, and on the u_va / C5 coupling, a capacitor's stated maximum ESR at or above the
window's minimum counts as meeting the minimum. A stated maximum below the minimum still fails, since the part's ESR
is then certainly under it. The 0.1-1 ohm window itself is unchanged, and no other position takes a maximum for a
minimum.

### G402 - OWNER DIRECTIVE, 2026-12-29: G401's acceptance is flagged for any proposed production PCB and BOM

Told why C5's ESR matters (the LM2940 relies on its output capacitor's resistance to keep its regulation loop steady,
and a part whose resistance is only stated as at most 0.12 ohm may sit under the 0.1 ohm floor, so the 12 V supply
could oscillate), the owner said, verbatim:
*"flag it as an issue for any proposed production pcb and bom so we don forget"*

Read as: G401 holds for the prototype. Any production PCB or BOM proposed from the h7 Seed stack power board must
resolve C5's ESR minimum with a stated minimum or typical figure (or the owner's fresh decision) rather than inherit
the acceptance. Every BOM.md whose pick is met only through `minShownByStatedMax` carries a "prototype only" flag
naming it (tools/bom/render-selection.ts), and a GitHub issue tracks it.

### G403 - OWNER DECISION, 2026-12-30: for the h7 Seed stack prototype, part selection ignores stacking

Told that part selection left many lines on the power and audio-in boards (and others) with the one part already
fitted, partly because a stacked board's parts may be no taller than the frame allows (the five non-rearmost boards'
`bodyHeightMaxMm`, circuits/h7-seed-stack/bom/conditions.ts `STACK_BODY_HEIGHT_MAX`, and the part search's ruling
that no candidate be taller than the part it replaces), the owner said, verbatim:
*"for the prototype, ignore stacking"*

Read as: for the prototype order, a part's body height is not a reason to refuse it on any h7 Seed stack board, and
the search for cheaper parts does not hold a candidate to the fitted part's height. Footprints, holes and spacing
stay fixed (G385). The frame's height limit is not deleted: it still binds any production PCB or BOM, so a pick that
is taller than it, or states no height, is flagged "prototype only" in BOM.md, as G402 does for G401. A board built
with such a part may not fit in the stack.
