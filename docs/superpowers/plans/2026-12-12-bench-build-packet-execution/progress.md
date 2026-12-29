# SDD ledger — plan: docs/superpowers/plans/2026-12-12-bench-build-packet.md

Spec: `docs/superpowers/specs/2026-12-12-bench-build-packet-design.md` (revision 4;
approved by the owner at revision 3, 2026-12-12 — *"ok, proceed"*). Spec is reachable
and binding; rulings below cite it.

Branch `feature/pt2399-core`, worktree `/Users/orion/work/audio-circuits-work/pt2399-core`.
Execution method: subagent-driven, chosen by the owner 2026-12-12 (*"execute with sub-agents"*).

Owner decision in force: *"looks good means approved"* (`docs/known-gaps.md` G342) —
the two pages may be printed and built from. The packet still only quotes him.

## Pre-flight scan, 2026-12-12

### Interfaces consumed from outside the plan — all verified to exist on disk

| consumed | from | found |
| --- | --- | --- |
| `STYLE`, `CHECKBOX`, `table`, `plainTable`, `tableWithHead` | `tools/guide/guide-page.ts` | all exported |
| `defaultPdfPageCount`, `defaultPdfPageSizes`, `SCHEMATIC_PAGE` | `tools/guide/merge-pdf.ts` | all exported |
| `defaultPrintGuidePdf`, `PDF_MAGIC` | `tools/guide/print-pdf.ts` | both exported |
| `PageSize`, `samePaper` | `tools/guide/paper.ts` | both exported |
| `intentFromNetwork`, `CopperheadIntent` | `tools/draught/intent-from-network.ts` | both exported |
| `DESIGNATORS` | both circuits' main modules | present |
| `PIN_NUMBERS` | both circuits' `parts.ts` (**not** the main module) | present |
| `drawingIntent()` | both circuits' `*.drawing.ts` | present |
| `noteFiveFloorOhms`, `recommendedMinOhms` | `tests/circuits/pt2399-datasheet.ts` | present; existing tests pin 1000 and 9200 |
| `rigPt2399Core(): Network` | `circuits/vco-current-drive/rig-pt2399-core.ts` | present |
| `parseValue` | `lib/model/units.ts` (**not** `lib/model/value.ts`) | present |

### Figures the plan asserts — re-measured, every one matches

| | nets | endpoints | two-pin | GND pins | noConnect | parts | DESIGNATORS |
| --- | --- | --- | --- | --- | --- | --- | --- |
| `cmos-chaos-lfo` | 17 | 58 | 8 | 12 | 3 | 21 | 21 |
| `vco-current-drive` | 14 | 49 | 5 | 11 | 0 | 19 | 19 |

Rig: 64 components, 45 nets. `CV` = {lfo_shape_select:2, drive_depth_pot:cw}.
`VCO` = {core_delay_ic:6, core_power_signal_header:3, drive_collector_blocking_diode:anode,
drive_fixed_delay_resistor:a}. `+5V` 10 pins, `GND` 34. J1 pin map
`{1:+5V, 2:GND, 3:VCO, 4:OUTPUT, 5:INPUT}`. Every one as the plan states.

Also verified: no intent net has duplicate pin strings in either circuit (the intent keys
by `REF.PIN` with KiCad pin numbers), so Task 2's set equality is sound. **Note for later
adjudication, not a defect:** Task 3 keys endpoints `component_id:pin` while Task 2 keys
`REF.PIN` — two formats because two sources (the rig has no cross-block designators; the
intent does). Both correct for their source.

`bun test.each` with `$name` interpolation works on Bun 1.3.8 — checked, so the plan's
`test.each(CASES)("$name: …")` form needs no rewrite.

### Pairwise task rows

| pair | shared | found |
| --- | --- | --- |
| 1 → 7 | `renderMarkdown` over the amended `BENCH.md` | consistent; 7 runs after 1 |
| 1 → 8 | `renderSlice` / `renderExcept` with `FRONT_HEADINGS` | consistent |
| 2 → 8 | `FRONT_HEADINGS`, `renderStages` | consistent |
| 3 → 8 | hookup rows inside `frontHtml` | consistent |
| 4 → 7 | 7 re-runs 4's test to prove the parts table untouched | consistent |
| 5 → 8 | `boundFiles`, `assertBound`, `verdictQuote`, `approvalQuote` | consistent after plan rev 3 |
| 6 → 8 | `pageContentHashes` reused for the slot binding; `PacketTools.sheets` name-keyed | consistent — this is the review's own fix and it holds |
| 2 ‖ 4 | both read each circuit's `DESIGNATORS` | read-only, no conflict |
| 8 alone | only task touching `Makefile` | no conflict |

### Intra-task self-agreement

| task | found |
| --- | --- |
| 1 | **R1, R2** below |
| 2 | tests agree with the code specified; four controls each nameable |
| 3 | **R3** below |
| 4 | **R4, R5** below |
| 5 | agrees with itself after plan revision 3's two-anchor parse |
| 6 | agrees, and states in-task why it carries no swap control |
| 7 | **R6** below |
| 8 | **R7, R8** below |

### Rulings

- **R1 — `MarkdownSlice` is struck.** Declared in Task 1, consumed by nothing (Task 8
  hands `FRONT_HEADINGS`, a `readonly string[]`, to `renderSlice`). An exported type with
  no consumer is what the review rubric flags. Cost if wrong: a later caller wanting a
  named slice type writes it then. Plan edited.
- **R2 — Task 1's construct fixture is `[source, constructName]`**, not `[construct, line]`
  as destructured; every construct sits on line 3, which is what the assertion pins. Added
  a second assertion that the refusal also names the construct. Cost: none.
- **R3 — Task 3 declares `hookupRowsFrom(rig: Network)` and `assertHookup(rows)`**, which
  its own tests already call and revision 2's Produces block named neither. **`assertHookup`
  must re-resolve expectations from `rigPt2399Core()` itself, never from the rows handed to
  it** — otherwise the swap control cannot fail, which is exactly the defect the external
  review found in revision 1's Task 6. Cost if wrong: a control that reads green while
  establishing nothing, the failure family `docs/schematic/false-greens.md` catalogues.
- **R4 — THE SPEC CONTRADICTS ITSELF ON GROUPED ROWS, and the narrowing is mine.** The
  design says the parser *"refuses, naming the line, on any other count"* and, one
  paragraph earlier, names `RV1, RV2, RV3` / `500K linear, wired as rheostats` as a row
  that is *"not positional"* and whose pairing the fixtures must assert. That cell splits
  into two items against three designators — "any other count" — so both sentences cannot
  hold. Narrowed by the least amount: refuse only when the split yields more than one item,
  the counts disagree, **and every item parses through `parseValue`**. Measured before
  ruling: `parseValue` accepts `10K/10u/100n/22K/4M7` and throws on
  `SP3T/SPDT/500K linear/wired as rheostats`. The design's stated residual hazard is
  unchanged. Given up: a refusal on unparseable prose with a mismatched comma count, now a
  shared value — caught by the bidirectional model comparison in the same task. The plan's
  own refusal fixture `| A1, A2, A3 | x, y |` **could not have passed** under any rule that
  also parses the RV row, and is now `| A1, A2, A3 | 10K, 22K |`.
- **R5 — the parts tables have three columns; parse column 1 and 2 and ignore the rest.**
  The plan's synthetic fixtures were two-column. The real third column carries its own
  commas (`| RV1, RV2, RV3 | … | RATE A, B, C |`), so a split over the whole row reads
  notes as values. Two fixtures added.
- **R6 — Task 7 inserts at position 3 and renumbers the following two steps.** The steps
  are explicitly numbered 1–4. Appending at the end would satisfy the plan's ordering
  assertion but bury the step the deferred hookup row points at behind two unrelated
  measurements. Verified before ruling: **nothing references these steps by number**
  anywhere in `docs/vco-current-drive/`, `circuits/vco-current-drive/` or
  `tests/circuits/`. Cost if wrong: a renumbered list in his authored file.
- **R7 — Task 8's slot-binding comment credited Task 7 with what Task 6 establishes.**
  Stale cross-reference from inserting Task 7 in revision 2; it pointed at the `BENCH.md`
  amendment. Corrected in place with the correction visible.
- **R8 — "beside the existing six" Makefile includes: there are five.** Plan now says to
  read the file rather than trust a count in prose, which is this repository's own rule
  arriving in its own plan.

Plan edited for R1–R8 so each task's extracted brief carries its ruling.

## Task log

- Task 1 dispatched (sonnet), BASE b22c3eeb. Brief task-1-brief.md, report task-1-report.md.
  Briefs for Tasks 2-8 pre-extracted in the same message.

### Task 1 — the markdown renderer and its slices
- Implementer (sonnet) reported DONE. BASE b22c3eeb, HEAD 3f4df4a6, one commit
  `3f4df4a6 bench-packet: markdown renderer with section slices`. 7 tests pass,
  typecheck clean, both committed BENCH.md files render without throwing.
- Files: `tools/bench-packet/markdown.ts` (~230 lines), `tests/bench-packet/markdown.test.ts`.
- Four implementer-raised concerns carried into the review rather than adjudicated here:
  (1) it imported none of the four `guide-page.ts` exports the brief's Consumes block names,
  on the grounds that `tableWithHead` adds a checkbox header column and `table`/`plainTable`
  escape cells, losing bold and inline code; (2) `<` followed by a letter, `/` or `!` outside
  code refuses as raw HTML; (3) a slice parses the whole file, so an unsupported construct
  anywhere refuses, not only in the sliced sections; (4) duplicate `## ` headings refuse.
- Task reviewer dispatched (sonnet) against review-b22c3eeb..3f4df4a6.diff, with the four
  concerns named for judgement and the false-greens check made explicit: for each refusal
  test, what would make it fail, and can the code produce that.
- Serial by design: no Task 2 implementer dispatched while this review is open. Interleaved
  commits would corrupt the BASE..HEAD range a fix-round re-review needs.
- Task 1 review (sonnet): spec ❌ on one point, task quality Needs fixes. One Important
  finding: `markdown.ts` `opensBlock` tests bullet/ordered/table-row only at column 0, so an
  indented `- sub-step`, `1. sub-step` or table row is silently flattened into the parent
  paragraph with its marker becoming literal text, and nothing refuses. Latent in the two
  committed files today (they indent only wrapped continuations) and it IS the plan's Review
  Focus item 4 for this task.
  Reviewer verified the existing refusal fixtures refuse for the reasons their names claim,
  and ran the one test file because the "both committed files render" claim was load-bearing:
  7 pass, no warnings.
  All four implementer concerns judged sound, including the departure from the brief's
  Consumes block - reviewer read `tools/guide/guide-page.ts:92-110` and confirmed the
  checkbox column plus `escapeXml` over plain strings would lose bold and code spans.
- Ruling: the reviewer's second-h1 finding (`markdown.ts:229-241`) is re-classified from
  Minor to Important and sent into the fix round. Reason: its own description is that "a
  slice would then carry or omit it silently", which is the same defect family as the
  Important finding - silent reshaping a slice then propagates - and not the "coverage could
  be broader" class that fix-loop.md keeps out of the loop. Cost if wrong: one extra refusal
  and one test in a round that was happening anyway.
- Carried into the round as FINDING 3: a table-driven test for the ~10 refusal guards with no
  test, which the reviewer tied to this task's load-bearing stop-the-build claim.
- Flag for the task that writes the stylesheet (Task 8): `markdown.ts` imports nothing from
  `guide-page.ts`, so Task 8 must state how the packet gets `STYLE` and how the `writable`
  class is given print height. Raised by the reviewer, not a defect in Task 1.
- Task 1: fix round 1/5 dispatched to the original implementer (3 findings; FINDING 1 Important,
  FINDING 2 re-classified Important, FINDING 3 test coverage). FIX_BASE 3f4df4a6.
- Task 1: fix round 1/5 implemented, commit 9e43ee9b. 11 pass, 0 fail, 69 expect() calls,
  typecheck clean, markdown.ts 256 lines, both committed BENCH.md files still render.
  Finding 1: paragraph starts and continuation lines whose trimmed form opens a block now
  refuse by path:line and construct - bullet, ordered, table row, heading, fence, blockquote,
  rule, `+ `/`* ` markers, `N)` markers, and a 4-space or tab paragraph start as an indented
  code block. Finding 2: a second h1 refuses. Finding 3: one table-driven test over the
  remaining guards plus a whitespace-only-cell test, each row asserting path:line AND the
  construct name.
  The implementer ran a partial MUTATION CHECK of its own accord - disabled the hidden-opener
  match and the second-h1 check, saw exactly two tests fail, restored - which is the control
  discipline this repository asks for. It did NOT run that check on the other refusal rows.
- Scoped re-review dispatched (sonnet), FIX_BASE 3f4df4a6..9e43ee9b, pointed at the two places
  this fix could have gone wrong: (a) a new refusal firing on a legitimate indented wrapped
  continuation line in today's committed files, with `+`, `* ` and `N)` prose detection named
  as the specific risk; (b) whether every new table row asserts something only its own guard
  can produce, or could pass because an earlier guard fires first on the same fixture.
- Task 1: fix round 1/5 re-review: all three findings ADDRESSED, no new breakage.
  Re-reviewer independently grepped both committed BENCH.md files for any indented line
  starting with a marker character and found none, so the new refusals cannot fire on today's
  input; and traced every table row's fixture and line number by hand (7,3,3,3,4,5,3),
  finding no row that could go green off a different guard - `---` does not match `^- ` and
  `1)` does not match `^\d+\. `, so ordering in FOREIGN_OPENERS cannot shadow a row.
- Task 1: minor (deferred): the two list-marker rows share a loose `/list marker/` regex.
  Re-reviewer's judgement: weak, not a false green, since each fixture can only match its own
  pattern. For the final whole-branch review to triage.
- Task 1: minor (deferred): `opensBlock` still tests column 0 only, so indented-opener
  detection depends on `refuseHiddenOpener` being called in both continuation loops. It is,
  on the paragraph and bullet/ordered paths. NEITHER reviewer checked whether any other
  continuation path exists in the unchanged code. Carry to the final review - this is the
  one residual "could not verify" on Task 1.
- Task 1: complete (commits b22c3eeb..9e43ee9b, review clean)

### Task 2 - build stages and coverage
- Dispatched (sonnet), BASE 9e43ee9b. Brief task-2-brief.md, report task-2-report.md.
- Carried into the dispatch what the brief could not know: PIN_NUMBERS lives in each circuit's
  parts.ts and not the main module (the brief's Consumes block names it without a file); every
  figure in the brief's table re-measured and matching; intent net pins are `REF.PIN` strings
  with no duplicates in either circuit, so set equality against `new Set(net.pins)` cannot
  silently lose an endpoint; FRONT_HEADINGS is consumed by Task 8's two renderSlice calls.
- Instructed to verify each of the four controls by making its mutation and watching the
  specific test fail, then undo - and to report the mutation, the test and the message. Task 1
  did this of its own accord and it is the discipline that caught the real defect there.
- Task 2: implementer reported DONE, commit 75fd783c. 13 pass, typecheck clean. All four
  controls mutated and watched to fail (U1 unstaged, R999 not in model, open pin U1.10,
  swapped pin on CHAOS_W), then reverted; and replacing the per-net set comparison with a size
  comparison made the swap control fail, which is the discrimination the plan demands.
- Ruling: ACCEPT the implementer's extra export `assertPrintedMatches(printedText, intent)`,
  subject to the reviewer's judgement on its shape. Reason: it found that the brief's controls
  3 and 4 COULD NOT FAIL as written, because the printed output is derived from the intent, so
  mutating the intent mutates the expectation too. That is the same defect family the external
  review found in revision 1's Task 6 and the same one the Task 3 preflight ruling (R3) guards
  against - third sighting on this plan. The remedy renders the committed intent and compares
  against the mutated one. Cost if wrong: one exported function more than the brief lists.
- Controller verification of the implementer's own concern, the C10 polarity note: the fact
  chain holds entirely inside this repository with no appeal to a KiCad convention -
  `vco-current-drive.ts:123` puts pin `a` on VCC, `parts.ts:70` says "Pin `a` is the plus end,
  on VCC", and `PIN_NUMBERS.capacitor` maps `a` to "1". So "+ lead is pin 1" is TRUE of the
  model and of the CP_Radial footprint.
  What I did NOT settle and routed to the reviewer: whether a caution phrased in schematic pin
  numbers is usable at a bench, since a radial electrolytic in the hand has a stripe and a long
  lead and no visible pin numbers. The authored precedent at `BENCH.md:43` states its caution
  as a claim about the part and the circuit ("C11 is non-polarized, and a polarized part there
  is a fault"), not about pin numbers.
- Task 2 review dispatched (sonnet) with both questions named, plus the instruction to check
  whether controls 1 and 2 share the defect the implementer fixed in 3 and 4.
- Task 2 review (sonnet): spec ✅, task quality Needs fixes, one Important finding.
  Reviewer confirmed: controls 1 and 2 do NOT share the defect fixed in 3 and 4 - they mutate
  `stages` and compare against the independent `designators` argument, and the ref check throws
  before any rendering. `assertPrintedMatches` judged the correct remedy and a thin extraction,
  not a duplicate. The test file parses rendered output with its OWN parser rather than reusing
  `parsePrinted`, so tests 2 and 3 do not grade the renderer with its own reader. Stage refs
  counted from the diff: 21 LFO, 19 drive, no repeats, matching DESIGNATORS. Every stage note
  checked against the repo - the U1 open-pin note matches intent.noConnect (8,10,12), and the
  film, R13-collision, D2, C11 and 2N7000 notes all match BENCH.md and the model. stages.ts
  196 lines.
- Ruling on the routed C10 question: the reviewer's verdict is that a pin-number note is NOT
  usable at a bench, and I accept it - a note can be followed correctly and still put the plus
  lead on the wrong rail, because the builder cannot map "pin 1" onto a radial can.
  BUT I DEPARTED FROM THE REVIEWER'S SUGGESTED WORDING. It proposed "the long lead, opposite
  the stripe". That is correct electronics and it is a PART-MARKING CONVENTION TAKEN FROM
  GENERAL KNOWLEDGE, stated nowhere in this repository. CLAUDE.md: "Refuse rather than guess",
  and "Every component, value and connection comes from reading that source - never from
  remembering what that kind of circuit usually looks like." So the fix states the rail (the
  model fact) and the fault, and does NOT tell him how to identify the lead. Cost if wrong: one
  fewer sentence on the page.
- Promoted two reviewer Minors into the fix round, each against a governing rule rather than
  taste:
  * `stages.ts:5-11` and the swap-test names OVERSTATE what the check protects - in production
    the net-set and open-pin comparisons are a render/parse round trip, and the independent
    protection is the ref-versus-designators comparison. Behaviour is correct and unchanged;
    the CLAIM is what is wrong. "A STALE CAUSE IS WORSE THAN A STALE COUNT", and "a skipped
    check must never look like a passing one."
  * `cmos-chaos-lfo.packet.ts:35` hand-types pin numbers that the generated "Pins left open"
    table already prints. "A measurement goes in a tool or a test that re-runs it, never in
    prose." Preferred remedy: drop the transcribed numbers, keep the table.
- Task 2: minor (deferred): `stages.test.ts:204` couples the drive's zero-noConnect length into
  the LFO control. For the final review to triage.
- Task 2: minor (deferred): redundant `inOpen` toggle at `stages.ts:354-355`, harmless.
- Task 2: fix round 1/5 dispatched to the original implementer (3 items). FIX_BASE 75fd783c.
- Task 2: fix round 1/5 implemented, commit cb142fa0. 13 pass, 0 fail, 51 expect() calls,
  typecheck clean. C10 note now reads "C10 is polarized, and its plus lead goes to VCC. Fitted
  the other way round it is a fault." - states the rail, says nothing about the part's markings,
  which is the ruling. stages.ts header now distinguishes the independent checks from the
  round trip; the two assertPrintedMatches tests renamed and re-commented; behaviour unchanged.
  LFO stage-1 note no longer carries pin numbers and points at the net rows and the table.
- Scoped re-review dispatched (sonnet), FIX_BASE 75fd783c..cb142fa0, with three things named:
  (a) verify the MARKING-CONVENTION RULING was obeyed, not merely that the note changed - a
  reintroduced stripe/long-lead description is NOT ADDRESSED even though it reads helpfully;
  (b) Finding 2 was documentation-only, so check no behavioural change was smuggled in beside
  the renames AND that the new comment is accurate rather than merely different;
  (c) the reworded note is still safety-relevant - if it names a rail the model does not put
  pin `a` on, that is Critical. Told it the two source lines it may read to confirm.
  Also flagged that the test count stayed at 13 while a note's content changed, and asked
  whether any assertion should have pinned the removed numbers - the finding's whole point
  being that none did.
- Task 2: fix round 1/5 re-review: all three findings ADDRESSED, no new breakage. Reviewer
  confirmed the marking-convention ruling was obeyed (no stripe, long lead, band or can
  symbol), that the stages.ts diff is a comment block only with no comparison, throw condition
  or ordering moved, that the new comment is accurate rather than merely different, and that
  the LFO note's remaining text refers to no number that is gone - D, E and F match
  UNUSED_INVERTERS at cmos-chaos-lfo.ts:65. Test count staying at 13 is consistent: no test
  ever pinned the typed numbers, which was the finding's point.
- Task 2: complete (commits 9e43ee9b..cb142fa0, review clean)

- CROSS-TASK HAZARD FOUND BY THE CONTROLLER, not by either reviewer, which neither was scoped
  to see: THE SAME CONDUCTOR WILL BE PRINTED UNDER TWO NAMES IN ONE PACKET. Verified on disk -
  `circuits/vco-current-drive/rig-pt2399-core.ts:32` sets `RAIL = "+5V"`, while the drive
  circuit's own model names that net `"VCC"` (`vco-current-drive.ts:92,102,122,123,130`). So
  Task 2's stage rows and the C10 note say VCC, and Task 3's hookup rows will say +5V, for the
  same wire. Each is correct in its own source's vocabulary and neither is a defect in its own
  task; the hazard is only visible once both print on one page. Carried into the Task 3 and
  Task 8 dispatches; the resolution belongs at the assembly boundary, where both appear.

### Task 3 - the hookup section
- Dispatched (sonnet), BASE cb142fa0. Implementer reported DONE, commit 5fc70bd3, pushed.
  10 pass, 0 fail, 25 expects, typecheck clean. Five mutation checks M1-M5.
  Push is within the owner's standing instruction to commit and push early and often, and the
  branch already carries PR #35; nothing new was authorised here.
- M1 (assertHookup taking expectations from its own rows) fails three swap/drop tests;
  M2 wrong J1 pin on +5V, M3 instructing U1 pin 6, M4 un-deferring VCO each fail their own test.
- THE IMPLEMENTER SELF-REPORTED A CONTROL THAT CANNOT DISCRIMINATE, which is the review's
  primary question. Its M5 - making the code fall back to another core component - was NOT
  caught by the renamed-header test, because a later `headerPin` throw also names
  `core_power_signal_header`. So that test passes whether the by-designator lookup refuses or a
  different guard fires downstream. It matters more than ordinary coverage because
  "select the part by designator" is THE rule this task exists to enforce and the rule whose
  violation reached a design revision. Found and reported by the implementer itself.
- Routed to the reviewer with the question stated: how serious, and what assertion would
  discriminate the two paths. Also routed three reported-as-deliberate choices (the VCO
  note/instruction split, the deferred row carrying no tick box, and whether assertHookup
  genuinely re-resolves from the rig), plus the multi-unit key-collapse risk - the hex
  Schmitt's three `in` pins collapsing under a `${id}:${pin}` key.
- Task 3 review (sonnet): spec ✅ for what the diff shows, task quality Needs fixes, one
  Important finding plus two ⚠️. Reviewer confirmed from the code: the note/instruction split is
  STRUCTURAL, not formatting - the deferred branch builds the instruction cell only from
  endpoints whose ref is HEADER_ID, and other endpoints reach the page only through `inNote`,
  which never emits backticks, so `U1 pin 6` can only come from a Note cell; the deferred VCO
  row is last, `assertHookup` enforces that deferred rows come last, and every other row's Done
  cell is empty; and `assertHookup` builds `want` from `hookupRowsFrom(rigPt2399Core())` and
  never reads `rows`, so M1 is genuine. Noted limit: expected and produced rows share one
  generator, so a bug inside `hookupRowsFrom` passes by construction - the hard-coded EXPECTED,
  RAIL_* and render tests are what cover that, and they do.
  MULTI-UNIT KEY COLLAPSE: not a hazard here. `netPins` THROWS on a duplicate `ref:pin` key, so
  a collapsed endpoint fails at build time rather than reaching a Set; and `assertHookup`
  compares sorted arrays, preserving multiplicity.
- Ruling on the reviewer's ⚠️ (it said "the brief decides"; the brief does not, so I did):
  non-header endpoints must print BOARD DESIGNATORS, not raw rig ids. `lfo_shape_select:2`
  appears nowhere in the owner's parts list, on the printed schematic page bound into the same
  packet, or on his boards - the same defect class as the C10 pin-number note, and inconsistent
  with the header row's own `J1 pin 3` and with Task 2's designator-named stage rows.
  Verified the whole chain on disk before ruling: strip the rig prefix, look up the remainder in
  that circuit's DESIGNATORS - shape_select→SW2, depth_pot→RV5, fixed_delay_resistor→R10,
  collector_blocking_diode→D2 - and take the pin number from PIN_NUMBERS, with the model's pin
  name in parentheses where it differs (`RV5 pin 3 (cw)`). Both printed because I will not choose
  for him whether `3` or `cw` is the useful word on a pot; both are in the model.
  Refuse naming the id when one does not resolve; NO raw-id fallback. Endpoint KEYS in the data
  stay rig-id form so the brief's EXPECTED/RAIL_* assertions are untouched.
  Cost if wrong: a longer cell, and a refusal if a future id is added without a designator.
- Task 3: minor (deferred): effectively unreachable multiplicity branch at hookup.ts:342.
- Task 3: fix round 1/5 dispatched to the original implementer (4 items: the three
  discriminating assertions for M5, the designator ruling, an unreachable `?? ""` fallback at
  hookup.ts:249, and two over-loose `toThrow` regexes at hookup.test.ts:146,148).
  FIX_BASE 5fc70bd3.
- Task 3: fix round 1/5 implemented, commit 7935cea5. 14 pass, 0 fail, 41 expects, typecheck
  clean. Three discriminating tests for FINDING 1 (header deleted; header cloned under a new id
  with pins kept; decoy with core_delay_ic present), each requiring the by-designator message
  and excluding /pins on net/. Mutation evidence:
    A fallback to any core_ component -> deleted, renamed and decoy tests fail
    B fallback to a core_ CONNECTOR -> ONLY the renamed test fails, a row produced silently with
      no throw, and THE OLD TEST COULD NOT SEE THIS
    C fallback to core_delay_ic -> deleted, renamed and decoy tests fail
  B is the vindication of the round: it demonstrates the new test catches something the old one
  provably could not, rather than asserting it.
  FINDING 2: endpoints now print SW2 pin 2; RV5 pin 3 (cw); D2 pin 2 (anode); R10 pin 1 (a);
  U1 pin 6 in the VCO note. Unresolvable id throws naming it. Data keys unchanged.
- MY OWN RULING MAY HAVE INTRODUCED A COLLISION, raised to the re-review as FINDING 5 rather
  than left for the final review. Verified on disk: `pt2399-core.ts:85` maps delay_ic -> U1
  (the PT2399 on the fabricated core board) and `cmos-chaos-lfo.ts:69` maps hex_schmitt -> U1
  (the CD40106 on the board he is about to build). Both are named in one packet, so the note's
  new "U1 pin 6" is ambiguous where the old `core_delay_ic:6` was merely unusable. The plan's
  own test requires the note to match /U1 pin 6/, so a board-qualified form containing that
  string satisfies both, and the approved design itself writes "the core's U1 pin 6".
  Precedent cited to the reviewer: the R13 collision between the two circuits is real and both
  authored BENCH.md files already warn about it, so qualification is this project's established
  response and not an invention.
  Told the reviewer to judge it rather than assume I am right.
- Also routed: whether the rail rows still printing `lfo:+5V`-style keys is FINDING 2 half
  applied - the implementer kept them "because the rail tests require them", which is a test
  constraining the printed page, the very shape FINDING 2 was about.
- Task 3: fix round 1/5 re-review: FINDINGS 1, 3, 4 ADDRESSED; FINDING 2 NOT ADDRESSED for the
  header endpoints; FINDING 5 confirmed REAL. Re-reviewer RENDERED THE TABLE ON DISK rather than
  reading intent, and found the printed cells still carry backticked `core_power_signal_header:N`
  after the board name, which the new "never rig ids" test cannot catch because its list of five
  ids omits that one.
- Ruling (deviation from the brief, recorded): the rail assertions' MECHANISM changes, the
  CRITERION does not. `RAIL_PLUS5V`/`RAIL_GND`/`instructedEndpoints` worked by scraping
  backticked rig ids out of the printed HTML, which made a test dictate the page - the very
  shape FINDING 2 is about - and the brief only ever required the DATA keys to be rig-id form.
  So the instructed-set criterion and its swap control are asserted over the row data, and what
  the page prints is asserted separately. CLAUDE.md's own criterion/mechanism rule is the
  authority: the criterion binds, the mechanism beside it is advice from someone who had not
  tried it, and the deviation is recorded rather than silently worked around.
  Cost if wrong: the instructed set is checked one layer below the page, so a renderer that
  drops an endpoint is caught by the separate print assertions instead.
- MEASURED, which settles FINDING 5 as a rule rather than an exception - designators shared
  between the three boards this packet names:
    core/LFO  13  C1 C2 C3 C4 C5 C6 C7 R1 R2 R3 R4 R5 U1
    core/drive 7  C8 C9 C10 C11 R6 R7 R8
    LFO/drive  1  R13
  So EVERY printed component endpoint must be board-qualified. Also checked: among these three
  circuits only pt2399-core has a J1, so J1 is unambiguous today - I ruled it gets qualified
  ANYWAY, uniformly, because a rule with an exception carved out for today's data rots when a
  fourth board joins, and three other circuits in this repository already use J1 for something
  else.
- Promoted to the round: `hookup.ts:222` pin-number fallback to the model pin name (bans on
  fallbacks outside test code; latent today, which is when to fix it), and `renderHookup` now
  calling `rigPt2399Core()` internally - a hidden dependency letting `hookupRowsFrom(rig)` and
  `renderHookup(rows)` describe different rigs, which would quietly weaken the swap controls.
- Task 3: minor (deferred): the two swap assertions share one generic regex; re-reviewer judged
  it acceptable. Plus the unreachable multiplicity branch at hookup.ts:342.
- Task 3: fix round 2/5 dispatched to the original implementer (FINDINGS 2, 5, 6, 7), and I
  asked for the RENDERED TABLE pasted into the fix report - both rounds so far turned on what
  the page says rather than what the code intends.
- Task 3: fix round 2/5 implemented, commit c25205ef. 17 pass, 0 fail, 119 expects, typecheck
  clean. instructedEndpoints moved from an HTML scrape to a data assertion over an exported
  accessor; the "no rig ids" test now iterates EVERY rig component id instead of a hand-listed
  five; every printed endpoint including J1 is suffixed "on the <prefix> board" from CIRCUITS;
  a pin with no number refuses; renderHookup(rows, rig) takes the rig explicitly.
- CONTROLLER VERIFICATION: I rendered the hookup table myself from the committed code rather
  than trusting the report, and it agrees - no rig ids, no backticks, every component endpoint
  board-qualified, the VCO row instructing only J1 pin 3 with U1 pin 6 appearing board-qualified
  in the note. The four rendered rows are in my message to the owner.
- EVIDENCE HYGIENE, logged because it is the kind of thing that decays into a false green: the
  implementer disclosed that the table pasted in its own report is a PRE-FIX CAPTURE PATCHED
  WITH `sed`, not a verbatim capture of current output, and `sed` as a write operation is
  forbidden by this project's constraints (Edit/Write required; read-only `sed -n` is fine).
  I had asked for the rendered table precisely because the last two rounds turned on what the
  page says. No harm resulted - my independent render agrees - but the re-reviewer was told to
  prefer the diff and the code over anything quoted in that report, and to say if a second
  quoted artifact disagrees with the code. The constraint breach is on a scratch report file,
  not project code, so it does not warrant its own round.
- Round-2 re-review dispatched (sonnet) with the render explicitly OFF its plate and its effort
  pointed at the one real risk: whether the criterion survived the mechanism change - the same
  rail sets asserted exactly, the cross-row swap still able to fail, and whether the new
  accessor is INDEPENDENT of what it is checked against, since an accessor reading the same
  structure it is compared with would reintroduce the derive-from-input defect this plan has
  already hit three times. Also asked whether 41 -> 119 assertions is a broader table-driven
  check or a loop repeating one assertion.
- Task 3: fix round 2/5 re-review: all four findings ADDRESSED, no new breakage.
  THE CRITERION SURVIVED THE MECHANISM CHANGE, verified point by point: RAIL_PLUS5V, RAIL_GND
  and EXPECTED are unchanged literals from the brief; the VCO instructed set is still asserted
  exactly as {core_power_signal_header:3}; the swap control can still fail because
  swapAcrossRows mutates the row data, the accessor reads that mutated data, and the result is
  compared to the hand-typed literal; and `instructedEndpoints(row)` reads ONLY the row it is
  given and is compared against brief constants, so the derive-from-input defect did not recur.
  The "never rig ids" test now loops the rig's own components, so the list cannot go stale -
  which is what let FINDING 2 survive round 1. The 41 -> 119 assertion jump is genuine
  table-driven breadth (one assertion per rig id and per qualification match), not one
  assertion repeated.
- Task 3: minor (deferred): the test helper `render()` hard-codes rigPt2399Core(), so the swap
  controls always render against the committed rig.
- Task 3: minor (deferred): for non-deferred rows the accessor is the identity on row data, so
  the rail test asserts the row's endpoints rather than the printing; printing is covered by
  separate exact-string assertions. And the accessor is shared with rowCells, so a bug in it
  shows in both places.
- Task 3: minor (deferred): the qualification regex only inspects `<designator> pin` patterns;
  a designator printed without "pin" would escape it, though no such path exists today.
- Task 3: complete (commits cb142fa0..c25205ef, review clean, 2 fix rounds)

### Task 4 - pin the hand-typed parts tables to the model
- Dispatched (sonnet), BASE c25205ef. Brief task-4-brief.md, report task-4-report.md.
- Carried into the dispatch, as a REQUIREMENT rather than advice, the risk the brief does not
  solve: the "every table value equals the model's" test has no body and the comparison is NOT
  uniform across kinds - a resistor's `10K` compares to a number, a pot's
  `500K linear, wired as rheostats` to `parameters.ohms` plus a taper, a switch's `SP3T` to
  something else again. A comparison that silently skips what it cannot handle would read green
  while establishing nothing about most of the table, which is the family this plan has already
  produced FOUR times across three tasks. So: every row must fall under exactly one NAMED rule,
  the test must assert the per-rule row counts, and a row matching no rule must refuse by name
  rather than be skipped. Told it to measure what the model holds per kind rather than guess,
  and to name any row with no comparable model value instead of inventing an equivalence.
- Also carried: parseValue lives in lib/model/units.ts (not value.ts); the test belongs under
  tests/circuits/ not tests/bench-packet/; and designators collide across circuits (both the
  LFO and the drive have an R13), so each comparison stays scoped to its own DESIGNATORS and no
  cross-circuit map is built.
- Two new constraints added to this dispatch after Task 3's evidence-hygiene breach: no `sed`
  for writes INCLUDING on its own report file, and any pasted output must be a verbatim capture
  of a real run - re-run and re-capture rather than patching a stale paste.
- Task 4: implementer reported BLOCKED, nothing committed, and it was right to stop.
  MY RULING R4's RESIDUAL HAZARD IS REALISED ON A COMMITTED ROW. `BENCH.md:27` of the drive
  reads `| RV5, RV6 | 100K linear, wired as dividers | DEPTH, CENTRE |` - 2 designators, 2
  comma-items - so rule 2 (count equals, therefore positional) fires before the parseability
  check and the parser reads RV5 = "100K linear" and RV6 = "wired as dividers". It is
  indistinguishable by count or parseability from `| SW1, SW2 | SP3T, SPDT |`, which must stay
  positional: 2 designators, 2 items, neither parsing as a value. This is exactly the design's
  own stated residual hazard - "a shared phrase that happens to carry exactly N-1 commas would
  be read as positional and would pair the wrong value with the wrong part" - with N = 2.
  THE BIDIRECTIONAL MODEL COMPARISON CAUGHT IT, which is the net I said it would be when I
  narrowed the rule.
- The implementer declined to edit BENCH.md (not its task) or to put a word heuristic in the
  parser. Both correct. It offered two options: a "wired as" fragment test, or having Task 7
  reword the row and re-sequencing Task 4 after Task 7.
- RULING: NEITHER. Resolve it by asking the MODEL which reading is consistent, which is what
  this task exists to do anyway. `parsePartsTable` takes an injected predicate
  `isConsistent(designator, value) => boolean` supplied by the caller from the model. Compute
  both candidate readings; keep the one the predicate accepts; refuse naming the line if
  neither is accepted, or if both are and they differ. Traced against every fixture before
  ruling:
    RV5,RV6 | 100K linear, wired as dividers  positional REJECTED ("wired as dividers" has no
                                              magnitude), shared ACCEPTED -> shared. Correct.
    SW1,SW2 | SP3T, SPDT                      positional ACCEPTED, shared rejected -> positional.
    C6,C7   | 10u, 100n                       positional ACCEPTED, shared rejected -> positional.
    R1,R2,R3| 10K                             one item -> shared.
    C1,C2,C3| 10u, 100n, 10n                  positional.
    A1,A2,A3| 10K, 22K  (the refusal fixture) positional impossible, shared inconsistent
                                              -> STILL REFUSES. The fixture survives.
  Why this over the two offered options: a word heuristic puts an agent's reading of English
  inside the parser, and rewording his table reshapes the owner's authored bench document to
  suit my punctuation rule. The model is the authority this task is built on, so the tie-break
  belongs there. It also costs no edit to any authored file and keeps the parser free of kind
  knowledge, since the predicate is injected.
  Deviation from the brief: `parsePartsTable(source, path)` gains a third parameter. Recorded
  here because the brief's signature was written before this hazard was known.
  Cost if wrong: a cell whose two readings are BOTH model-consistent refuses instead of
  guessing, which is the right direction for build paper.
- Flagged for the Task 4 review, not ruled: the implementer's part-identity rule "accepts a
  family prefix", on the strength of the table saying TLC2272 where the model MPN is
  TLC2272ACP. A bare prefix match would also accept "TLC2" or "T". Review should judge whether
  the rule is tight enough.
- Task 4 re-dispatched to the same implementer with the ruling carried in.
- Task 4: re-dispatched with the ruling, returned DONE_WITH_CONCERNS, commit b2fcb2c5.
  26 pass, 0 fail; typecheck clean. Both on-disk controls failed as intended and were reverted
  (R5 10K->12K; deleted R1,R2,R3 row, failure naming all three). parsePartsTable now takes the
  injected predicate, the predicate is built from the same rules that assert the comparison, the
  RV5/RV6 row has its own fixture and parses as shared, and the 10K,22K row refuses because
  neither reading stands. parseValue dropped from the parser.
- FOUR CONCERNS, all routed to the review rather than ruled by me:
  1. The both-readings-stand refusal cannot be exercised from the real model, because its rules
     accept a shared cell only when it is one value, so that test uses a synthetic () => true
     predicate and says so. I asked the reviewer to judge whether the branch is reachable under
     ANY predicate the real caller supplies, and if not whether it should exist at all - this
     project forbids unreachable paths that look like guards.
  2. Part-identity tightened to: exact, or the table text ends in a digit and the MPN remainder
     is 1-4 capital letters. TLC2272 matches TLC2272ACP; TLC2, T, TLC227 and TLC2272ACPX5
     rejected and reportedly tested. Residual looseness named by the implementer: it still
     accepts other grades or packages of the same family.
  3. The pot wiring phrase and C11's "non-polarized" named in NOT_COMPARED. Asked the reviewer
     whether NOT_COMPARED is ASSERTED by a test or merely declared - an exemption list no test
     checks is how a silent skip comes back.
  4. AN UNREQUESTED CHANGE, and the one that matters: the passive rule now rejects a cell whose
     tail after the comma is itself a value, because without it `R1, R2, R3 | 10K, 22K` read as
     a valid shared "10K". SO MY OWN TRACE OF THE RULING WAS WRONG IN ONE STEP - I wrote that
     the 10K,22K fixture refuses because "shared is inconsistent", and in fact shared would have
     been ACCEPTED as "10K" under the passive rule as it stood. The implementer found that and
     tightened the rule; the refusal fixture refuses only because of this addition. Routed to
     the review as the hardest look: is the tightening correct, does it reject any row in the
     two committed tables or any plausible shared cell with a value-like tail, and is it tested
     in BOTH directions.
- Task review dispatched (sonnet), BASE c25205ef, HEAD b2fcb2c5, with the derive-from-input
  pattern named explicitly - four instances across three tasks on this plan - and a specific
  instruction to check whether any per-rule count or expected set is computed from the same
  parse it asserts, and whether the 21/19 totals are asserted against the model's own count
  rather than a hard-coded figure that would drift.
- Task 4 review: spec compliance ✅ on every requirement except the uncomparable-row one;
  the ruling implemented as ruled with exactly ONE notion of consistency (consistentWith calls
  the same RULES table compareTableToModel applies, so there is no second predicate); both
  controls verified able to fail, and missingFromTable is computed from the model's DESIGNATORS
  rather than from the parse, so the derive-from-input defect did not recur for a fifth time;
  the per-rule counts' SUM asserted against network.components.length and each count by toEqual,
  so a drifted count and a skipped row are both caught.
- CONCERN 4 VINDICATED IN FULL: the reviewer confirmed the passive tail rule is correct, rejects
  no committed row, and that the plan's refusal fixture refuses ONLY because the implementer
  added it. My trace needed a strictness the passive rule did not have; the diff supplies it.
- Finding 1 (Important): NOT_COMPARED is a bare const with `void NOT_COMPARED` and no test reads
  it, so the exemption list is decoration - the silent skip the requirement existed to prevent.
  RULING: add the test, KEEP the const, rather than the reviewer's alternative of deleting the
  const and keeping the comment. NOT_COMPARED is a claim, a claim in a comment cannot fail, and
  this project's rule sends what a later reader needs into the form that CAN fail. Driving the
  test from the const makes the list load-bearing. Asked for the mutation too: start comparing
  one of the named tails and confirm the new test fails - a positive control on non-comparison
  is worthless if it passes either way, which is the class this plan has now produced five times.
- Promoted Finding 3 from Minor: consistentWith returns false for a designator not on the model,
  so a grouped row naming an unknown part refuses with "neither as a list nor as one shared
  value" - the wrong cause. The single-designator path already reports it correctly. Promoted
  because this project's standing rule is that a refusal names what is missing and how to fix
  it, and a MISDIRECTING refusal costs more than a terse one: it sends the next reader after a
  parse ambiguity that is not there.
- Promoted Finding 4 from Minor: the passive tail rule is tested only in the rejecting
  direction. Load-bearing and not in the brief, so it needs both: `10u, non-polarized` ACCEPTED
  and a single-designator `10K, 22K` rejected. Declined to handle the bare-number tail
  (`10u, 5`) the reviewer raised - it judged it implausible in a bench table and I agree - but
  asked for the current behaviour pinned if cheap, so a later reader knows it was considered.
- Promoted Finding 2 from Minor: `as Type` casts and CIRCUITS[0]/CIRCUITS[1] positional
  indexing. This project's typing rule has no test-code exemption, and positional indexing into
  a shared table is what silently swaps two circuits' expectations when an entry is added -
  which is the very class this task exists to catch.
- Declined to change, with the reviewer's reasoning accepted: the hard-coded per-rule counts
  (asserted both ways, and the hand-edit is the intended tripwire), and the both-readings-stand
  branch (unreachable under the real rules, but a throw rather than a fallback, and the parser
  is generic over an injected predicate, so it is a contract refusal and not a dead guard).
- Carried forward: the reviewer could not settle from the diff that control_opamp has MPN
  exactly TLC2272ACP and a DIP-8 footprint; asked the implementer to confirm it rather than
  leave it inferred from a passing run.
- Task 4: fix round 1/5 dispatched (4 findings).
- Task 4: fix round 1/5 implemented, commit 3f779ed8. 30 pass, 0 fail, 54 expects; typecheck
  clean. All four findings addressed:
    1. NOT_COMPARED is now a list of entries (pot wiring on RV1, capacitor qualifier on C11)
       that DRIVES the test: the committed cell passes, a different-TAIL cell passes, and a
       different-HEAD cell FAILS - that third assertion is the negative control that stops the
       test being vacuous, since a test asserting only passes would survive deleting the
       comparison entirely. Mutation evidence: the capacitor rule mutated to compare its tail,
       and separately the pot rule to compare its wiring, each failing the matching
       `not compared:` test at 29 pass / 1 fail, restored from a saved copy (not sed).
    3. The predicate now THROWS for a designator on no model component and the parser prefixes
       path:line, so `| R1, R99 | 10K, 22K |` refuses as "R99 is on no model component" rather
       than as an ambiguity.
    4. Both directions pinned: C11's `2.2u, non-polarized` accepted, `10K, 22K` rejected, and
       `10K, 5` pinned as rejected with a comment recording that it was considered and no
       handling added.
    2. No `as` casts and no `!` remain; type predicates from lib/model/types.ts replace them,
       and circuits are selected by NAME rather than by index.
- CONFIRMED BY ASSERTION RATHER THAN INFERRED, which is what I asked for: control_opamp has mpn
  exactly TLC2272ACP and footprint exactly `Package_DIP:DIP-8_W7.62mm`. Note the footprint is
  the full library-qualified name, NOT the bare "DIP-8" the first review had been told - this
  repository has twice shipped a footprint name that does not exist, so asserting it against
  the thing itself is the point.
- Scoped re-review dispatched (sonnet), FIX_BASE b2fcb2c5, HEAD 3f779ed8, pointed at: whether
  the different-head assertion exists for EVERY entry and really requires a failure; whether
  NOT_COMPARED is load-bearing such that an entry with no mechanism FAILS rather than being
  silently ignored by a loop that only visits what it recognises; whether the new unknown-
  designator refusal swallowed the ambiguity refusal it replaced (both paths must still exist);
  whether the type predicates are predicates rather than a cast by another name; and that the
  footprint assertion is in the TEST and not in the report's prose.
- Task 4: fix round 1 re-review: all four findings ADDRESSED, no new Critical/Important
  breakage, and both of the things I said not to change verified intact (the per-rule counts and
  the both-readings-stand branch).
  NOT_COMPARED judged GENUINELY LOAD-BEARING: `test.each(NOT_COMPARED)` visits every entry, all
  three assertions are mandatory, and an entry with a wrong circuit, designator or committed
  string FAILS because circuitNamed/componentNamed throw. The different-head negative control
  is inside the loop body so it runs per entry, and both heads really differ from the model
  (RV1 250K against the committed 500K; C11 3.3u against 2.2u). The reviewer judged both
  reported mutations catchable from the test's own code.
  Not enforced and NOT REQUIRED, recorded so nobody mistakes it later: a tail missing from
  NOT_COMPARED entirely goes unnoticed. The list is a pinned claim, not an exhaustive census,
  which is what I intended.
  The footprint and MPN assertions are IN THE TEST (exact string equality against the model),
  not only in the report. Still unchecked by anyone: whether
  `Package_DIP:DIP-8_W7.62mm` exists in the KiCad library on disk - carried to the final review,
  since this repository has twice shipped a footprint name that does not exist.
- CORRECTION TO MY OWN LEDGER, two entries up: the implementer's report claimed the type
  predicates come "from lib/model/types.ts". THEY DO NOT. isResistor/isCapacitor/
  isPotentiometer/isSwitch are defined LOCALLY in the test file; lib/model/types.ts exports only
  the *Component interfaces with no guards, and Component is a plain interface rather than a
  discriminated union. So their return types are trusted rather than compiler-checked - a mild
  cast by another name, made safe in practice by the `c.kind === ...` bodies and the wrongKind
  runtime throw. Logged as a correction rather than edited away, because I had already carried
  the false provenance claim into this ledger.
- Task 4: fix round 2/5 dispatched, two items:
  (1) FINDING 3 IS NARROWED, NOT ELIMINATED - the unknown-designator refusal fires only if the
      every() short-circuit reaches that designator, so `| R1, R99 | <value inconsistent for
      R1> |` still refuses as "neither as a list". The new test puts a consistent R1 first and
      so does not cover it. Ruled the fix is by ORDERING - resolve every designator against the
      model BEFORE evaluating any consistency, because an unknown designator is not a parse
      question at all - plus the test the current one misses. Spending a round on a Minor
      deliberately: this is the exact defect I promoted the finding for, and a refusal that is
      correct only when the inputs cooperate is not yet a refusal that teaches. Asked for the
      new test shown FAILING first, since an ordering change that happens to pass is not
      evidence the order is what fixed it.
  (2) Correct the report's false provenance claim, and record its read on whether those guards
      belong in lib/model/types.ts as real predicates - without moving them, since that is
      production surface outside this task. Flagged for the final review.
- Task 4: fix round 2/5 implemented, commit b6cc87e6. 31 pass, 0 fail, 55 expects; typecheck
  clean.
  Item 1: the third parameter is now a `PartsModel { hasDesignator, isConsistent }` and every
  designator in a grouped row is resolved with hasDesignator BEFORE any value is judged.
  RED/GREEN EVIDENCE AS ASKED: the new test `| R1, R99 | 22K, 33K |` (R1 inconsistent, R99
  unknown) FAILED before the parser change - `(fail) an unknown designator behind an
  inconsistent one is still refused as unknown`, 30 pass 1 fail - and passes after. That is the
  evidence that the ORDERING is what fixed it, rather than an ordering change that happens to
  pass.
  Item 2: report corrected. Its read for the final review, recorded without acting on it: real
  guards belong in lib/model/types.ts beside the *Component interfaces, as control-state.ts
  already keeps private ones. Production surface, so not moved.
- A SIGNATURE CHANGE MY RULING DID NOT SPECIFY: I ruled a bare predicate
  `isConsistent(designator, value)`; the ordering fix needs a second capability, so it became a
  PartsModel object. Sensible evolution, but routed to the re-review with the specific risk
  named - whether hasDesignator and isConsistent can DISAGREE about what is on the model, which
  would create a second source of truth where the earlier review established exactly one. They
  must resolve through the same lookup by construction.
- Round-2 re-review dispatched (sonnet), FIX_BASE 3f779ed8, HEAD b6cc87e6, also required to
  confirm explicitly that the per-rule counts, the both-readings-stand branch, and NOT_COMPARED
  with its test.each and different-head negative control are all UNCHANGED, and that both
  refusal paths survive - ambiguity refusing as ambiguity, unknown designator as unknown.
- Task 4: fix round 2 re-review: both items ADDRESSED, no new Critical/Important breakage.
  The ordering is STRUCTURAL, not a reordered condition - the unknown-designator throw now
  happens before `stands()` is even defined (parts-tables.ts diff 303-309), so every()
  short-circuiting cannot hide an unknown designator at all.
  The RED/GREEN was traced BY HAND rather than taken on trust: under the old code items (2)
  equal designators (2) so the positional reading is built, positional stops at R1, shared stops
  at R1 because the passive rule rejects a value-like tail, so the old message was "neither as a
  list" and the new test's `R99 is on no model component` regex CANNOT match it. It would fail
  under the short-circuit and passes only because of the ordering.
  Confirmed unchanged: per-rule counts, the both-readings-stand branch and its synthetic caveat
  comment, NOT_COMPARED with its test.each and different-head negative control. Both refusal
  paths survive and still assert their own cause.
- THE RISK I NAMED WAS CONFIRMED REAL, Minor: PartsModel's two members use two different
  lookups - hasDesignator is `Object.values(c.designators).includes(d)` while consistentWith is
  `network.components.find(comp => c.designators[comp.id] === d)`. They disagree if DESIGNATORS
  holds an entry whose component id is not in the network: hasDesignator says yes, isConsistent
  throws "on no model component". Not a live bug - the suite's other guards make it unreachable
  for these two circuits - and isConsistent is still the single consistentWith over the same
  RULES, so no second RULE SET appeared.
- Ruling: close it anyway, round 3 of 5, for the SHAPE rather than the risk. This repository's
  own convention gives two things that must agree ONE place to keep correct rather than two -
  the rule behind nets being implied by pin references instead of declared - and a PartsModel
  whose members answer the same question by different routes is that defect in miniature, in the
  harness guarding what reaches build paper. It is also the exact divergence I named when
  sending the signature change to review, so leaving it recorded-but-open after confirmation is
  worse than the two minutes. Fix: one `byDesignator` map, both members resolving through it.
  Asked for a demonstration rather than an assertion - a model whose DESIGNATORS carries an
  entry with no matching component, with both members shown to agree on it.
  Cost if wrong: none identified; the change is a narrowing of two lookups to one.
- Also round 3: pin both forms of the `unknown.length === 1 ? "is" : "are"` refusal branch,
  untested and free to cover while in there.
- Task 4: fix round 3 re-review: both items ADDRESSED. `componentsByDesignator(c)` is the single
  map and all three consumers go through it; the old `Object.values(...).includes` and the
  `components.find(...)` in consistentWith are both removed and consistentWith itself deleted.
  THE GHOST TEST IS NOT VACUOUS, traced from its own code: the fixture is
  `{ ...lfo.designators, ghost_part: "R99" }` with no `ghost_part` component, and the first
  assertion is `hasDesignator("R99") === false` - the OLD lookup returns TRUE because ghost_part
  maps to R99, so the assertion fails. The reported 32 pass / 1 fail is consistent.
  Both refusal forms pinned by real toThrow regexes: "R98, R99 are on no model component" and
  "R99 is on no model component". Per-rule counts, NOT_COMPARED and its test.each, and the
  both-readings-stand branch all confirmed unchanged.
- Task 4: minor (deferred): a residual reverse designator-to-id lookup survives in unchanged
  context at bench-parts-tables.test.ts:116 inside the NOT_COMPARED test.each body. Outside
  PartsModel, cannot make the two members disagree, and fails loudly if the designator is absent
  because componentNamed(c, "") throws. Not new.
- Task 4: complete (commits c25205ef..0a8a15b7, review clean, 3 fix rounds)

### Task 5 - the verdict binding
- PRE-FLIGHT RULING R6, FOUND BEFORE DISPATCH, AND IT WOULD HAVE BLOCKED THE TASK ON ITS FIRST
  RUN. Design rev 4 says each quotation is parsed from its own named line with a refusal when
  that line is absent or duplicated, and no search fallback. MEASURED on disk just now:
    `Verdict, verbatim`   28 occurrences file-wide in docs/schematic/verdicts.md
    `Approval, verbatim`   1 occurrence file-wide
  So a whole-file search for the verdict line finds 28 and refuses as duplicated - the function
  could never succeed, and the plan's own test pinning {words:"looks good", date:"2026-12-11"}
  would fail. The approval line happens to be unique TODAY, which is worse than the verdict
  case rather than better: it would work by accident and break the first time another entry
  records an approval.
- RULING: both quotes resolve WITHIN THE BENCH ENTRY'S SLICE, never the whole file, and both use
  THE SAME entry-scoped mechanism - approvalQuote may not lean on its file-wide uniqueness.
  The entry is located by its `## ` heading, verbatim:
    `## cmos-chaos-lfo and vco-current-drive, the first two off-board bench experiments, copperhead drafts repaired with akcli`
  and the slice runs to the next `## ` heading, which today is `## What this record is for,
  beyond not losing a verdict`. Four distinct refusals, because a reader needs to know WHICH
  thing is wrong: heading absent; heading duplicated; anchored line absent within the slice;
  anchored line duplicated within the slice. The heading anchor itself gets a test, so a
  reworded heading fails loudly instead of silently selecting a neighbouring entry - that is the
  failure this ruling exists to prevent, since the entries on either side also carry a
  `Verdict, verbatim` line and a wrong slice would return another circuit's verdict as this
  circuit's.
  Cost if wrong: the binding refuses and the packet does not build, which is the right direction
  for a page someone builds from.
- Task 5: implemented, commit 1e555491, DONE. 20 pass, 0 fail; typecheck clean. Both quotes read
  inside the bench entry's slice through ONE shared `quoteFor(label)`; the slice runs from the
  exact heading line to the next `## ` and a `### ` does not end it; approvalQuote does not lean
  on its file-wide uniqueness. Four distinct refusals each with a test, and the two heading
  refusals tested for BOTH quote functions. Five mutations applied, each failing its specific
  test - the four refusals disabled one at a time, and verdictQuote made to return the approval
  line - file restored from a saved copy, suite back to 20 pass. verdicts.md and known-gaps.md
  not modified.
- MEASURED BEFORE DISPATCHING THE REVIEW, and routed to it as the hardest item: the entry's
  Sheets block holds FOUR path+sha256 pairs (2 .kicad_sch + 2 .kicad_pro), so the implementer's
  "exactly four" is the right number - BUT THE SAME SLICE ALSO CARRIES TWO MORE path+sha256
  lines, `cmos-chaos-lfo.png` and `vco-current-drive.png` in the Shown block, plus a prose
  mention of sha256. A parser scoped only to "sha256-bearing lines in the slice" finds SIX. If
  it refuses on six, the scoping is real; if it takes the FIRST FOUR it gets the right answer
  only by the order they happen to appear in the file, which is a control passing by luck - the
  class this plan has now produced five times. Asked the reviewer to say which, with the code.
  Also asked whether four is derived or magic, and what happens if a third circuit joins the
  entry.
- THE IMPLEMENTER'S ONE CONCERN IS PROBABLY NOT A DEFECT, and I told the reviewer my read while
  asking it to judge rather than assume. It flagged that the heading literal appears in both the
  module and the test, so retitling means updating both. That duplication is CORRECT and
  deliberate: the test's copy is an INDEPENDENT RESTATEMENT of the expected value, and a test
  importing the constant from the module under test could not catch the module's heading being
  reworded - it would pass silently, which is exactly what ruling point 5 exists to prevent.
  Distinguished explicitly from the Task 4 round 3 case: there, two lookups inside the
  PRODUCTION path answered one question and could disagree; here the test's copy IS the control.
  Same words, opposite shapes.
- Task 5 review: APPROVED, no Critical or Important findings. All five ruling points verified
  implemented. The two quotes CANNOT CROSS, traced from the code rather than the tests: the
  label match is `l.startsWith("- **" + label + "**")` so the closing `**` is included and
  neither label is a prefix of the other, and the extraction regex's `[^"]+` stops at the first
  closing quote so the span cannot run past the quotation.
- THE SUSPICION I ROUTED TO REVIEW CAME OUT CLEAN, and for the right reason: boundFiles is FOUR
  BY SCOPE, NOT BY ORDER. The Sheets block's children are indented (`  - \`...\``) so they do
  not match `- **`, and the block ends at `- **Produced by**` which precedes `- **Shown**`
  entirely. The two .png hashes are never candidates, so the code never has to choose among six
  and cannot be getting the right four by luck. The exact `!== 4` then refuses on anything else.
- Reviewer AGREED with my read on the duplicated heading literal: the test's copy is an
  independent restatement, importing the module constant would change both on a retitle and fail
  nothing, and the extra edit is the price of the control. The implementer's concern was well
  raised and the answer is that it works as intended.
- Task 5: fix round 1/5 dispatched, four items, all of them pinning things currently
  correct-by-construction but asserted by nothing:
  (1) No test for the `### ` boundary. `startsWith("## ")` is right and a `### ` cannot match it,
      but a later edit to `startsWith("#")` would be caught only if this entry happened to gain
      a `###`. THIS WAS MY OWN RULING POINT 3, and an unpinned ruling evaporates the first time
      somebody refactors past it - which is why I am spending a round on a Minor again.
  (2) No test for MORE than four pairs - the count test only exercises the three-found case, so
      the direction this review was probing is unpinned. A third circuit refusing loudly rather
      than subsetting is currently a deduction; make it a test.
  (3) verdict.ts:223-226 - a bare .kicad_pro before any sheet leaves dir as "" and builds
      "/name". Unreachable today and assertBound would fail reading it, so not a silent wrong
      answer, but constructing "/name" is a GUESS that happens to fail downstream, and this
      project's rule is refuse rather than guess.
  (4) Cosmetic: the `\\"` in two refusal messages prints a literal backslash-quote. A refusal a
      person reads should not carry escaping artefacts.
  Declined to change, with the reviewer concurring: the hard-coded 4 and its "two circuits"
  comment (deliberate and loud - a third circuit refuses, does not subset); the duplicated
  heading literal; the redundant not.toContain("approved") guard (redundant AND the cheapest
  guard against the prefix hazard, so kept); and benchLine re-implementing the slice
  independently in the test, where independence is a feature for the same reason.
- Task 5: fix round 1 re-review: all four items ADDRESSED, no new breakage, and the two things
  I declined to change confirmed untouched. The `###` placement reasoning was checked rather
  than accepted: the first test puts `### x` directly under the entry heading so the mutation
  empties the slice, the second puts it before the Verdict line so the mutation truncates the
  slice short of the label - BOTH fall inside the slice, so both fail under
  `startsWith("#")`, as reported. The fifth-pair refusal message is one line so the
  `/yields 5.*four/` regex matches, and relaxing to `< 4` lets 5 through with no throw.
  The bare-name refusal fires BEFORE any path is built, so "/name" can no longer be produced.
- Task 5: complete (commits 0a8a15b7..31bc7c38, review clean, 1 fix round)

### Task 6 - export the sheets and concatenate, with page identity
- MEASURED ON DISK BEFORE DISPATCH. Two facts that would each have produced a wrong packet:
  1. `kicad-cli` IS NOT ON PATH and never is. `which kicad-cli` fails; it resolves to
     `/Applications/KiCad/KiCad.app/Contents/MacOS/kicad-cli`, and `tools/krt/preflight.ts:383`
     states it outright - "kicad-cli is an absolute system path and is machine-specific
     (lib/kicad/install.ts defaultKicadCli); it is never on PATH." The resolver to use is
     `bun tools/cli/resolved-default.ts kicad-cli`, or KICAD_CLI, which is what make passes.
  2. `defaultExportSchematicPdf` (tools/guide/schematic-export.ts:21) PASSES `--black-and-white`
     at line 24, and THE COMMITTED BENCH PDFS ARE COLOUR. Measured by decompressing
     `drafted/cmos-chaos-lfo/cmos-chaos-lfo/cmos-chaos-lfo.pdf`: 1120 rg/RG operators of which
     1064 are non-grey, including `0.517647 0 0` and the `0.960784 0.956863 0.937255`
     background. So reusing that helper would export a page that differs from the one committed
     AND from the render he gave his verdict on - a verdict-binding failure, not merely a hash
     mismatch. The task must not reuse it.
- Also checked and NOT a problem: `drafted/**/cmos-chaos-lfo.kicad_prl` exists on disk with a
  later mtime than its siblings, but it is correctly gitignored (.gitignore:68) and zero .prl
  files are tracked anywhere, which is what CLAUDE.md requires. Local KiCad view state only.
- Task 6: implemented, commit c1d0af1b, DONE. 10 pass, 0 fail; typecheck clean. exportSheetPdf
  exports in COLOUR with no --black-and-white and matches the committed pages by content stream.
  Page identity is the sha256 of each page's DECODED CONTENT STREAM read through qpdf, and the
  timestamp-independence was measured the way I asked: two real exports two seconds apart
  differed in 1 byte with IDENTICAL content-stream hashes (55044caa...). concatPdfs requires
  qpdf exit 0 and refuses unless page count, every page size and every content hash survive in
  order, naming the page.
- SIX MUTATIONS, each caught and restored: black-and-white export; hash ignoring content (the
  swapped-pages control); stale output not cleared; hash comparison dropped; size comparison
  dropped; exit 3 accepted.
- THE IMPLEMENTER CAUGHT ITS OWN VACUOUS CONTROL, which is the first time on this plan that
  happened before review rather than in it: "My first run of the resize control passed
  vacuously, because the height check alone still caught it. I tightened that test to require
  RESIZED and re-ran it." SIXTH instance of the control-that-cannot-fail family across four
  tasks. Routed to the review with an instruction to check the OTHER five for the same defect -
  a mutation caught by a different assertion than the one under test is not evidence that
  assertion works.
- MEASURED MYSELF, and it reframes the implementer's own concern. It flagged that the content
  hash covers "fonts and images" not at all. Resolved precisely against the committed PDF:
    the page's /XObject dict is EMPTY (`<< >>`) and /Subtype /Image occurs ZERO times, so
      THERE ARE NO IMAGES - that half of the concern is not material. My first pass misread a
      /Image count of 2, which was the ProcSet strings /ImageC and /ImageB, not image objects.
    /BaseFont occurs ZERO times.
    the page's /Font dict references SIX TYPE3 FONTS, /KiCadStroke0 through /KiCadStroke5
      (objects 252, 276, 358, 376, 406, 442).
  TYPE3 FONTS DEFINE EVERY GLYPH AS A CONTENT STREAM INSIDE THE FONT OBJECT'S CharProcs, not in
  the page's content stream. So the hash covers the text-showing operators and glyph CODES while
  every drawn character SHAPE lives where the hash cannot see. A PDF whose CharProcs were
  altered would be byte-identical by this check and print different text.
  AND IT IS NOT THEORETICAL FOR A CONCATENATION STEP: both sheets are KiCad exports, so BOTH
  carry fonts named KiCadStroke0-5, and concatenating puts two identically-named Type3 sets in
  one document. A merge that remaps or deduplicates across that collision would render page 2's
  text from page 1's glyphs - invisible to the content hash AND to the page-size check. That is
  precisely the "plausible-looking wrong page" I told the task to engineer against, reachable
  through the very tool it uses.
  Routed to review with the measurement and three specific questions, explicitly told not to
  assume I am right and to say so if qpdf provably renames colliding resources. Offered the
  end-to-end option for it to judge as warranted or disproportionate: this repository pins
  magick and each sheet has a committed .png beside it, so rasterising a concatenated page and
  comparing against the committed render would catch glyph, colour and content together.
- Task 6 review: APPROVED, no Critical or Important findings. kicad-cli never invoked bare,
  colour export confirmed with tools/guide/ absent from the diff stat, timestamp independence
  judged STRUCTURAL rather than observational (only decoded content-stream bytes are hashed and
  /CreationDate lives in the Info dictionary), qpdf exit-0-only confirmed, and nothing under
  drafted/ or the other protected paths touched. All six mutations judged to fail for the reason
  their own test claims - M5's tightened regex requires "RESIZED" which only the size branch
  emits, so the fix to the vacuous control is valid.
- MY TYPE3 CONCERN WAS REFUTED BY MEASUREMENT, AND THE REVIEWER DID THE RIGHT THING BY TESTING
  IT RATHER THAN CONFIRMING IT. Merging the two committed PDFs gives each page ITS OWN six font
  objects - 235-240 for page 1, 241-246 for page 2 - and every merged font hashes equal to its
  source font on both pages. The names are PER-PAGE RESOURCE-DICTIONARY KEYS, not
  document-global, so there is no collision to mishandle. It also showed the check would have
  had teeth rather than being vacuous: the two sheets' glyph sets genuinely differ in
  /KiCadStroke1, 3, 4 and 5 (/KiCadStroke1 is ba4593782e on page 1 and b3a8cbf94f on page 2), so
  a cross-resolution would have been visible and none occurred. The concatenation path is sound.
- BUT IT FOUND A SECOND EXPOSURE I MISSED, AND THAT ONE STANDS. exportSheetPdf compared against
  the committed PDF passes if kicad-cli emits identical content streams with DIFFERENT GLYPH
  DEFINITIONS - which is what a KiCad version change to the stroke-font data does. That is the
  "page he approved" path: an upgrade changes glyph shapes, the content hash still matches byte
  for byte, and the packet prints visibly different text under his recorded approval. More
  realistic than the merge scenario I was chasing, because KiCad upgrades actually happen.
- Ruling: add the per-page font CharProcs hashing, compared in BOTH directions (source vs
  merged, export vs committed). Rejected the two alternatives the reviewer offered, agreeing
  with its reasoning on the first: a magick raster comparison against the committed .png is
  end-to-end but needs a threshold and is brittle under anti-aliasing and pinned-version drift,
  whereas a glyph hash is exact and cannot drift; and recording the limitation in the Task 8
  packet record is a documented gap where a ~30-line exact check is available, on the one path
  that decides whether the page he approved is the page printed. The reviewer left a working
  walk at scratchpad/fonts.py and the implementer was told to read it rather than re-derive.
- Task 6: fix round 1/5 dispatched, four items: the CharProcs hashing; a test TITLED "differ in
  bytes" that asserts only the content-stream half, so the /CreationDate trap it exists to pin
  goes unexercised whenever both exports land in the same second (ruled: assert the differing
  region IS the /CreationDate, pinning the trap rather than describing it); a qpdf stub that
  exits 3 AND writes a valid PDF, since the inherited exit-0 rule exists for
  success-with-warnings and that case is currently correct but unpinned; and the leaking temp
  dir. Declined to change the "Measured 2026-12-12" comment - normally a dated figure in prose
  is a defect here, but the test asserts the value, so the comment labels a live check rather
  than standing in for one.
- Task 6: fix round 1/5 implemented, commit 376fd3f4. 13 pass, 0 fail; typecheck clean. Added
  pageFontHashes, a per-page per-font sha256 of every /CharProcs glyph stream, compared source
  against merged in concatPdfs and export against committed in the export test. THE CONTROL IS
  THE RIGHT SHAPE: a temp copy of the committed LFO PDF with ONE DIGIT changed in ONE glyph
  stream, whose CONTENT hash is unchanged and where only /KiCadStroke0 differs, refused with
  "does not carry the glyphs of page 1 of ...cmos-chaos-lfo.pdf: font /KiCadStroke0". That is
  the exact gap the round was for, and the content hash provably does not catch it.
  CreationDate test now sleeps 1.1s and asserts the bytes differ ONLY inside the /CreationDate
  value. New stub exits 3 AND writes a valid merged PDF, refused with stderr attached. afterAll
  removes the temp dir.
- Accepted cost, not spending a round: the suite went ~2s -> ~16s because font hashing runs qpdf
  once per glyph. Correctness over speed on a verdict-binding check, and a wrong batching
  optimisation could reintroduce the very gap just closed. The implementer says batching is
  possible; if Task 8's make target makes the whole suite painful, that is the moment. Asked the
  re-reviewer whether the per-glyph approach carries a CORRECTNESS risk (empty glyph stream, a
  font with no CharProcs), which is the part I actually care about.
- Round-1 re-review dispatched (sonnet), FIX_BASE c1d0af1b, HEAD 376fd3f4, pointed first at
  whether the doctored-glyph fixture REALLY leaves the content hash unchanged - if that digit
  also perturbs the content stream, the new font check is being credited for what the old check
  already caught, which is the seventh possible instance of the control-passing-for-the-wrong-
  reason family.

### Task 7 - amend the drive's authored procedure
- VERIFIED ON DISK BEFORE DISPATCH, because this task edits an AUTHORED file and line numbers
  rot:
  - `## First measurements, in this order` is at line 87 of docs/vco-current-drive/BENCH.md,
    with four numbered steps at absolute 92, 96, 103 and 105. The plan (line 874) places the
    amendment AFTER STEP 2.
  - NOTHING IN THE REPOSITORY REFERENCES THESE STEPS BY NUMBER. Checked repo-wide across .md
    and .ts, excluding node_modules and the gitignored workspace. So inserting or renumbering
    breaks no cross-reference - which is the fact that makes this edit safe.
  - Historical line-number citations DO exist in a PAST plan's committed execution records
    (docs/superpowers/plans/2026-12-10-bench-experiment-circuits-execution/, citing BENCH.md:64-66,
    :78 and :102-103). Those are history, not live pointers - one of them is already off by
    about two lines against the current file. Task 7 MUST NOT update them: they record what was
    found at the time, and rewriting a committed execution record to match a later edit would
    falsify the record. To be carried in the dispatch as an explicit do-not.
  - The only other BENCH.md edit in this plan was forbidden to Task 4 precisely to avoid a
    collision here, and Task 4 is committed, so there is no conflict to manage.
- Task 6: fix round 1 re-review: all four items ADDRESSED, no new breakage.
  THE DOCTORED-GLYPH CONTROL IS EXACT, which was my first question: only the /KiCadStroke0 font
  hash changes, the page content hash is unchanged, and BOTH HALVES ARE PINNED BY ASSERTIONS -
  pageContentHashes(altered) must equal the committed page's, and `changed` must equal exactly
  ["/KiCadStroke0"]. So the new font check is credited only for what the content check cannot
  catch, and this is NOT a seventh instance of the control-passing-for-the-wrong-reason family.
  The merge test goes through the content check first, so the altered page passes that and is
  refused only by the font check.
  Both directions confirmed: source-vs-merged inside concatPdfs, export-vs-committed in the
  export test. Glyph data is hashed DECODED (--filtered-stream-data), so recompression cannot
  change it, and the UNION of font names is compared, so a missing or extra font is caught.
  No correctness gap in the per-glyph approach: an empty glyph stream still differs if it became
  empty on one side only; a font with no /CharProcs refuses by name; a page with no /Font of its
  own refuses; a non-reference glyph entry refuses; a non-stream object makes qpdf exit non-zero
  which runBuffer throws on. No try/catch converts a failure into a pass - the only `try` wraps
  JSON.parse and rethrows through `refuse`.
  The exit-3 stub runs the REAL qpdf first so the output is a genuine merged PDF, and the throw
  comes from runBuffer's status check BEFORE any existence or magic check, so it provably is not
  the "wrote no PDF" path.
- Task 6: fix round 2/5 dispatched, ONE line plus a comment. `hash.update(glyph)` concatenates
  the glyph name and its bytes WITH NO DELIMITER, so name `g1` + data beginning `2` hashes
  identically to name `g12` + the corresponding shorter data. The re-reviewer rated it
  negligible (names fixed and sorted) and it is narrow.
  Closing it anyway for a specific reason: it is a FALSE-EQUAL PATH IN THE EXACT MECHANISM THE
  PREVIOUS ROUND EXISTED TO ADD. A round was spent establishing that a one-digit glyph change
  must be caught; leaving a known way for two different glyph sets to hash equal undercuts that.
  It is also less remote than it looks - KiCad Type3 glyph names here run g1, g2, ... so g1 and
  g12 very likely coexist in one font, and a PDF glyph stream can legitimately begin with a
  digit (`1 0 0 1 0 0 cm`). Both sides of the collision are plausible; only the coincidence is
  unlikely.
  Ruled LENGTH-PREFIX each component rather than inserting a separator, because a separator byte
  can itself appear in glyph data while a length prefix cannot be forged.
  Told it that if a genuinely colliding fixture is not constructible from real KiCad fonts it
  must SAY SO rather than manufacture a contrived one - a test built backwards from the
  implementation proves nothing, and this plan has enough controls-that-cannot-fail already.
  Left standing as accepted: the ~16s suite time, the per-glyph spawn approach, and the
  /CreationDate 15-byte key-name prefix slack.
- Task 6: fix round 2/5 implemented, commit c20ddb77. pageFontHashes now hashes a 4-byte
  big-endian name length, the name, a 4-byte data length, then the data, sorted-name order
  unchanged. 13 pass, 0 fail including the altered-glyph control, the glyph-refusal stub test
  and the export-vs-committed comparison; typecheck clean.
- MY JUSTIFICATION FOR THIS ROUND WAS WRONG, AND I AM RECORDING IT RATHER THAN LETTING IT STAND.
  I argued the g1/g12 boundary collision was "less remote than it looks" because KiCad glyph
  names run g1, g2, ... The implementer declined to build a colliding fixture and said why: the
  committed fonts use FIXED-WIDTH TWO-DIGIT names. I measured it myself to check rather than
  take its word: 26 distinct glyph names, `g01` through `g26`, every one two digits. So the
  collision was NOT reachable from real KiCad fonts at all, and my premise was simply false.
  The implementer was right to decline, and right to say so instead of manufacturing a synthetic
  fixture built backwards from the implementation - which is precisely what I had told it to do
  if it came to that, and the one time this plan's honesty instruction paid off directly.
  The change itself still stands on its own: length-prefixing is correct, costs nothing, and is
  defensive against a future font whose names are not fixed-width. But there was no live defect
  behind it, and the honest accounting is that this round was DEFENSIVE HARDENING I should have
  deferred to the final whole-branch review rather than spent a round on. Mild over-iteration on
  my part, logged so the pattern is visible if it recurs.
- Round-2 re-review dispatched (haiku - a 2.4 KB single-mechanism diff), FIX_BASE 376fd3f4,
  HEAD c20ddb77, told explicitly that the ABSENCE of a collision test is the correct outcome
  here and not a gap, so it does not reopen a decision already settled by measurement.
- Task 6: fix round 2 re-review: item ADDRESSED. The encoding is unambiguous - 4-byte BE name
  length, name bytes, 4-byte BE data length, data bytes, BOTH lengths present and both
  fixed-width so the length field itself cannot shift a boundary. Sorted ordering untouched
  (both sorts are context lines). One hunk, 12 insertions 2 deletions, confined to the glyph
  loop inside pageFontHashes; the comparison logic, refusal messages, /CreationDate test,
  exit-3 stub and afterAll are all outside the diff. No protected path in the stat. The
  reviewer independently agreed the absence of a collision test is the correct outcome.
- Task 6: complete (commits 31bc7c38..c20ddb77, review clean, 2 fix rounds)
- Task 7: dispatched (sonnet), BASE c20ddb77.
  CROSS-TASK HAZARD CARRIED INTO THE DISPATCH, which nothing in the brief would have told it:
  Task 4 committed a test that pins the `## Parts` table of this very file to the circuit model
  in both directions. Task 7 edits the measurements section, so there should be no contact - but
  if it touches the parts table at all, tests/circuits/bench-parts-tables.test.ts will fail, and
  the correct response is to revert the table edit rather than to adjust the test. Told it that
  explicitly, because "make the test pass" is the wrong instinct when the test is the thing
  guarding what gets printed.
- Task 7: implemented, commit a4dfe5f0, DONE_WITH_CONCERNS. The two floor figures printed inline
  in the power-on section; a new step 3 "Hand pin 6 to the drive" inserted after the
  resistors-to-ground step; old 3 and 4 renumbered to 4 and 5. drive-procedure 5/5 (3 failed
  first), bench-parts-tables 33/33, typecheck clean, `## Parts` untouched.
- ITS CONCERN WAS THE RIGHT ONE TO RAISE: the step's wording is the agent's own because the brief
  gave none, and it stated no power state and no expected reading. I did not route this to him -
  the repository answers it, which is this project's rule before raising an owner question.
  Read `## Wiring to the core board`, `## Power-on: the permitted rail rise` and `## What this
  drive cannot tell you about pin 6` and resolved all three points:
  - "No expected reading" is CORRECT and not a gap. Steps 1, 2, 4, 5 are measurements; this is a
    connection step. Its closing sentence echoes the section's own opening invariant nearly
    verbatim, and `J1 pin 3` matches what Task 3's hookup table instructs. In voice, well placed.
  - The POWER STATE is already established by the procedure's own sequence: step 1 powers on with
    pin 6 disconnected, so the rail is up from step 1 and the chip is out of its reset window by
    step 3. The hold is a rail-rise phenomenon (Q2's gate capacitor-coupled through C11) and is
    not in play at a step that does not touch the rail. Nothing to restate.
  - THE REAL OMISSION, derived entirely from figures already in the file: the step does not say
    WHERE RANGE MUST BE when you attach. The power-on section already establishes that RANGE
    fully up puts R_sense at its largest, 21.2K (senseOhms(net, 1)), "which holds back the
    current the sink can demand", against the note-5 floor of 1000 ohms and the recommended
    minimum of 9200; and that R9 alone worst-case at the other end of travel is 1188 ohms. So
    attaching to a LIVE pin 6 with RANGE fully DOWN lands about 1188 ohms - below the 9200
    recommended minimum, barely above the 1000 floor - at the instant of connection, with no
    hold in play because the rail is already up. With RANGE fully up it is 21.2K. A real
    difference in what the sink demands the moment the wire lands, currently left to chance.
  - Ruled: add "set RANGE fully up before attaching" with the reason stated as the power-on
    section states it, and DO NOT repeat the three figures - that section owns them and a figure
    in two places is a transcription waiting to drift.
- Also asked it to report whether the per-step tick box was VERIFIED against Task 1's renderer or
  inferred. If numbered steps get no box, the one action step in this section cannot be marked
  done on paper - a Task 8 question, but I need to know which it is before assembling.
- Task 7: correction implemented, commit 9abec033 on top of a4dfe5f0. Step 3 now says to set
  RANGE fully up before attaching, pointing at the power-on section, with no figures restated.
  drive-procedure 5/5, bench-parts-tables 33/33, typecheck clean.
- TICK BOX: VERIFIED BY THE IMPLEMENTER, NOT INFERRED - markdown.ts's renderList emits a plain
  `ol` with `li` items, no checkbox, and nothing in tools/bench-packet/*.ts mentions one. It
  flagged that it had not checked layers outside that directory. I CHECKED THOSE, and the answer
  is worse than a missing tick box:

  **EVERY BLANK RECORDING CELL IN THE PACKET WOULD PRINT AS NOTHING.**
  - `tools/bench-packet/markdown.ts:124` emits `<td class="writable"></td>` for a blank cell, and
    its own comment at line 11 says this is "for the stylesheet to give it print height".
  - **NO STYLESHEET ANYWHERE DEFINES `.writable`.** `tools/guide/guide-page.ts`'s `STYLE`
    (line 26) defines `td.tick { width: 0.3in }` and `.box { 11pt x 11pt, 1.25pt border }`, and
    exports `CHECKBOX` (line 71) as `<td class="tick"><span class="box"></span></td>`. There is
    no `.writable` rule in it or anywhere else.
  - So an empty `<td class="writable">` has no height rule and collapses to a thin line on
    paper. The hookup table's Done column, every stage row's tick cell and every blank recording
    cell would have NOWHERE TO WRITE.
  - Root cause is the Task 1 deviation I accepted and flagged forward: `markdown.ts` imports
    NOTHING from `guide-page.ts`, while design line 179 says `tools/bench-packet/` "borrows
    guide-page.ts's style, tick boxes and table". The borrow never happened, so the class name
    was invented locally and the rule that would give it height was left behind.
  THIS IS THE "LOOK AT THE OUTPUT, NOT ONLY THE TESTS" FAILURE IN ITS PUREST FORM ON THIS PLAN:
  33 tests pass on the parts table, the hookup renders, every control fails when mutated - and
  the printed page has no space to record a single reading. It is also why Task 8 step 6, print
  it and read it on paper, is not optional.
  Carried into Task 8 as a REQUIREMENT with three parts: define `.writable` with a real print
  height, or use the existing `.box`/`td.tick` mechanism where a tick rather than a write-in is
  wanted; reconcile the design's "borrows guide-page.ts's style" with markdown.ts importing
  nothing from it; and settle the numbered-step tick box, which design line 503 does contemplate
  for the drive procedure ("with its own tick box there rather than on the ...").
- Task 7 review: APPROVED with one change recommended. RANGE instruction landed in voice citing
  the power-on section with NONE of 21.2K, 1000, 9200 or 1188 repeated; renumbering complete and
  consecutive (1-5 at lines 92, 96, 103, 109, 111) with "from step 2" still pointing at the
  resistors-to-ground step; J1 pin 3 verified correct against pt2399-core.ts:197 which maps J1
  pin "3" to the VCO net; `## Parts` and the LFO BENCH.md untouched; historical citations
  untouched; no stray reflow; file plain ASCII, no CR or control bytes. The reviewer
  independently agreed with BOTH of my rulings on the implementer's original concerns.
- Fix round 1/5 dispatched, ONE item: drive-procedure.test.ts:91-93 checks that "1000 ohms" and
  "9200 ohms" appear SOMEWHERE IN THE FILE, and separately asserts the two functions return 1000
  and 9200 - but NOTHING ties the printed figure to its function's value. A drifted prose figure
  passes as long as some "1000 ohms" survives anywhere. And the test's own comment claims it
  "re-derives both on every run", which OVERSTATES what it checks - the worse half, because a
  comment asserting a guarantee the code does not provide is how the next reader stops looking.
  Ruled: assert adjacency, built from the function's return value rather than a literal, and
  correct the comment. Control required: drift one figure, confirm the test names which
  function's figure moved.
- Left for a separate change, noted for the final review: the pre-existing figures at BENCH.md
  lines 78 (21.2K), 83 (1188) and 94 (2.4920 V) carry the same unbound-prose-figure exposure.
  They predate this task; widening scope to them is not this task's.
- Declined to fix, ruled Minor and sufficient: step 5 switches the rail on with the drive
  attached and does not restate RANGE. Step 3 already sets RANGE fully up, and switching the
  rail is the case where the hold IS in play, which is the protected direction.
- OWNER QUESTION RAISED (3), the lead-in contradiction. BENCH.md:89-90 says "Nothing is forced
  into pin 6 at any step. Only the resistors-to-ground load below ever touches it from outside,
  and the circuit's own Q1 pulls current out of it through D2." The new step 3 attaches
  vco_drive to pin 6. Two readings: clause 2 already names the drive's own Q1, so the sentence
  arguably still holds with "from outside" meaning outside the DRIVE; or "from outside" means
  outside the core board, in which case step 3 contradicts "only". The sentence was written when
  NO step attached the drive - step 1 still says "with the circuit disconnected from pin 6" - so
  the second reading is probably what he meant, and the new step changes the situation it
  describes. Not resolvable from the file, and unlike the RANGE omission it is not applying a
  rule he stated: it changes what he asserts about his own procedure, or restructures his
  section. HIS CALL. Both his lead-in and the new step left exactly as they are meanwhile;
  nothing is electrically wrong, it is a clarity question on paper.
- Task 7: fix round 1 re-review: item ADDRESSED. The expected strings are built ONLY from
  noteFiveFloorOhms() and recommendedMinOhms() - no literal 1000 or 9200 anywhere in the test -
  so changing a function's return value changes what the test demands of the prose. Adjacency is
  an EXACT substring with zero tolerated separation, which also rules out a false match on
  "11000 ohms" or "19200 ohms". BENCH.md does NOT appear in the diff, so the control's temporary
  edit was correctly restored and not committed - I asked for that check specifically.
- Task 7: minor (deferred): the corrected comment says "the number printed directly after each
  function name", which still reads as a universal claim where the test requires the pair to
  appear at least once; and `toContain` would tolerate a second drifted occurrence of the same
  function name. The file has one occurrence of each today.
- Task 7: complete (commits c20ddb77..1ff6ebd6, review clean, 1 fix round)

### Task 8 - assemble the packet, the CLI and the make target
- PRE-FLIGHT RULING R7, and it is the one that decides whether the packet is usable on paper.
  The brief's own test at line 62 reads
  `test("every blank recording cell carries the writable class")` - WHICH CANNOT CATCH THE REAL
  DEFECT. Measured: `grep -rn '\.writable'` across every .ts, .css and .html in the repository
  returns ONLY the emitter at markdown.ts:124. No stylesheet anywhere defines `.writable`.
  guide-page.ts's STYLE (line 26) defines `td.tick { width: 0.3in }` and
  `.box { 11pt x 11pt, 1.25pt border }` and exports CHECKBOX, and has no `.writable` rule.
  So a cell can carry the class, pass the brief's test, and still print as a hairline with
  nowhere to write. The brief DOES say Task 8 consumes STYLE and CHECKBOX from guide-page.ts
  (line 14-15), which is the reconciliation of the Task 1 deviation - but importing STYLE does
  not conjure a rule STYLE does not contain.
  Ruled: Task 8 must add a `.writable` rule with a real print height, and must add a test that
  asserts THE RULE IS PRESENT IN THE EMITTED STYLESHEET, not merely that the class is on the
  cell. The brief's test stays as a necessary-but-insufficient check beside it.
- PRE-FLIGHT RULING R8. The brief tells Task 8 to consume `defaultPrintGuidePdf` from
  `tools/guide/print-pdf.ts` (line 15). That function's own check is `fs.existsSync(pdfPath)`
  plus a `%PDF` magic (line 108, and its header comment at line 21 says as much), and Chrome
  exits 0 when it prints nothing - so at a fixed output path it can publish a PREVIOUS RUN'S
  FILE and report success. Ruled: consume the function as the brief says, but do not rely on its
  check - verify the printed PDF is from THIS run. And do NOT fix print-pdf.ts: that hole
  reaches `make guide` and is recorded as a separate change for the owner.
- Verified, NOT a blocker: the packet prints the authored sections verbatim through
  renderSlice/renderExcept (brief lines 132-133), so it never needs a `PartsModel` and
  `parsePartsTable` stays test-only. That matters because `modelOf`, `componentsByDesignator`
  and the RULES table live ONLY in bench-parts-tables.test.ts - had Task 8 needed to parse, it
  would have had to duplicate them and recreate the two-notions-of-consistency defect I ruled
  out in Task 4 round 3. It does not.
- Exact signatures carried into the dispatch, read off the files rather than from my notes:
  renderMarkdown(source, path) / renderSlice(source, path, headings) / renderExcept(same);
  renderStages(stages, intent) / assertPrintedMatches(printedText, intent) / assertStageCoverage;
  hookupRows() / hookupRowsFrom(rig) / assertHookup(rows) / instructedEndpoints(row) /
  renderHookup(rows, rig); parsePartsTable(source, path, model);
  verdictQuote(md) / approvalQuote(md) / boundFiles(md) / assertBound(files, read);
  exportSheetPdf(kicadCli, sch, pdf) / pageContentHashes(pdfMerge, pdf) /
  pageFontHashes(pdfMerge, pdf) / concatPdfs(pdfMerge, inputs, out).
  Note the three concat-pdf consumers take the QPDF path first, so Task 8 resolves qpdf as well
  as kicad-cli, and kicad-cli is never on PATH.
- Task 8: implemented, DONE_WITH_CONCERNS, commits 9e3b8038 and 381c512c. 151 pass across
  tests/bench-packet/ plus bench-parts-tables; 218 pass across tests/guide and not-source;
  typecheck clean; `make bench-packet` writes a 15-page PDF whose page count equals the sum of
  its parts. R7 satisfied: `.writable` added in tools/bench-packet/style.ts at 0.36in, measured
  rows on paper 0.355-0.365in, a test reads the rule out of the EMITTED stylesheet, and deleting
  the rule fails only that test while the class-on-cell test still passes - which is the
  necessary-and-insufficient pair I asked for, demonstrated. R8 satisfied: fresh directory per
  run, output path asserted absent before Chrome runs, %PDF and page count checked directly
  rather than through assertPrinted, and with the absence checks off a planted old part IS
  published and the stale test fails.
- Task 8: I VERIFIED ITS CHANGE TO TASK 6's REVIEWED CODE MYSELF rather than taking the report.
  `pageFontHashes` grew an `embeddedProgramHash` path for Type0 fonts because Chrome-printed
  pages carry no `/CharProcs`. Read the diff: the Type3 branch is UNTOUCHED - the new path fires
  only under `if (!isRecord(procs))` - so Task 6's verified behaviour on the kicad-cli pages is
  intact, and a font that is neither Type3 nor Type0-with-an-embedded-program still refuses.
  Ruled the `/W` and `ToUnicode` omission acceptable and told it to record the REASON rather than
  leave an open gap: glyph placement lives in the content stream, which is hashed per page
  already, so a width-array difference that changed the printed page would surface there first.
- Task 8: fix round 1/5 dispatched, two items, both self-reported gaps.
  ITEM 1 - `assertBound` had no mutation test, which it attributed to not being allowed to edit
  the bound files. THE SIGNATURE ANSWERS THAT: `assertBound(files, read)` takes an INJECTED
  reader, so doctored bytes need no file touched, and nothing under `drafted/` is even read.
  That function is what stops the cover printing his verdict against sheets that have since
  changed, so untested it is the highest-value could-not-fail check on the branch. Positive
  control required beside the negative, so the refusal is shown to discriminate.
  ITEM 2 - its paper read is STALE FOR PAGES 12 AND 13: "I read pages 12 and 13 as images only
  before the last layout change." A layout change is exactly what moves a table across a page
  boundary, and 12-to-13 IS a boundary - which its own observation about each BENCH.md title
  printing mid-document makes more likely, not less. Re-read after the final layout.
- Task 8: declined four, so no round is spent on them: the frontHtml(RunFacts) signature
  deviation (accepted - passing the run's facts in beats reaching for them inside); the absent
  clean RED (mutation proof of every control is stronger evidence and it has it - explicitly told
  it NOT to retrofit a fake RED); the concat-pdf change (verified above); and the two
  wrong-guard-fired mutations, which it caught and bound in 381c512c.
- SEVENTH INSTANCE of the controls-that-cannot-fail / wrong-guard-fired family on this plan, and
  the SECOND an implementer self-reported before any reviewer saw it. Worth noting that the rate
  of self-catching is rising, which is what carrying the family forward in each dispatch was for.
- OWNER QUESTION RAISED (4): the cover's "Names", "Two sources" and "Exported with" paragraphs
  are the agent's prose, not his, on the first page of a document he builds from - and the rail
  naming resolution with them (`+5V` in the hookup, `VCC` on each circuit's page, the cover
  saying they are one net). The resolution is defensible and I did NOT override it. Left exactly
  as committed for him to read.
- Task 8: fix round 1 closed, commit d8141535. BOTH items addressed and the assertBound control
  produced the sharpest piece of reasoning any implementer has returned on this plan:
  under a mutation where assertBound ALWAYS throws, three of the four negative tests STILL FAIL,
  because the refusal names the first path rather than the doctored one - so it concluded that
  THE PATH-NAMING ASSERTION is what separates a real discriminator from an exception that fires
  on everything. That is precisely the distinction this plan's seven control failures turn on,
  arrived at independently. The positive control (real reader, four real files, no throw) and the
  never-throws mutation ("Received function did not throw") complete the pair. Nothing under
  drafted/ is read: the injected `read` returns real bytes plus one appended byte.
- Task 8: paper re-read of pages 12 and 13 after the FINAL layout, 100 dpi images and 200 dpi
  measurement. The Item/Reading table DOES break between rows across the 12-13 boundary and the
  repeated header carries over, which is the right behaviour at a break. Ink within the 0.5in
  margins on both pages. Blank cell rows 0.355-0.365in, consistent with the 0.36in rule.
- Task 8: TWO PAPER OBSERVATIONS CARRIED TO THE REVIEW RATHER THAN RULED ON, because I could not
  source either from the code and guessing at a cause is how a stale cause gets recorded:
  (a) "a heavier rule is drawn between the 33K and 22K rows than between the others" in the
  load-to-ground table. I checked both stylesheets: `th, td { border: 0.75pt solid #000 }` under
  `border-collapse: collapse` is UNIFORM, and nothing in the source distinguishes that boundary.
  My hypothesis is sub-pixel rasterization - 0.75pt is about 2.08 px at 200 dpi, so some
  boundaries land on 3 px and others on 2 - which would be benign and would move with the table.
  I TOLD THE REVIEWER I AM NOT CONFIDENT IN THAT and to say so if it cannot source it either,
  rather than manufacture a cause.
  (b) three tables stacked with no vertical gap on page 13, which raises whether one table's rows
  can be mistaken for the next table's.
- Task 8 review dispatched on the most capable model: integration task, three commits, 61 KB
  diff, six consumed modules, and the deliverable is the artifact he prints.
- Task 8 review (most capable model): SPEC COMPLIANCE PASSED. All fourteen of the brief's tests
  present and none dropped, plus four strengthening tests; both orderings correct (renderSlice ->
  renderStages -> renderExcept, and assertSheets/assertBound BEFORE mkdirSync); R7 and R8 applied
  as ruled; protected paths clean (12 files, none protected); every file inside 300-500 (largest
  created 294, concat-pdf.ts grew to 325); zero NUL, zero CR, zero non-ASCII across all 23 files;
  every local import relative with .ts; no forbidden word outside his own quotation.
- The reviewer RE-RAN MY `.writable` MEASUREMENT independently and confirmed style.ts:36 is the
  only definition in the repository - the one load-bearing measurement of mine on this task,
  checked by someone else rather than taken from my dispatch.
- It also confirmed the implementer's assertBound reasoning: the regex pins the doctored path AND
  that file's recorded sha256, the message is single-line so `.*` spans it, and the loop throws on
  the first mismatch - so the set discriminates in both directions. It added the honest limit:
  the FIRST path's negative test alone would pass under always-throws; the suite as a whole does
  not. And `expect(FILES.length).toBe(4)` stops test.each degenerating to zero tests.
- It walked both BENCH.md files against the printed structure and found NOTHING a procedure asks
  for with nowhere to go: 72 blank cells in the LFO with height, every drive step mapped to its
  destination, the film-dielectric and parts-fitted tables in the FRONT slice so they are in hand
  at fit time. renderSlice + renderExcept partition every parsed block, so no section can be
  silently dropped.
- FOUR CONTROLS NAMED THAT COULD PASS WHILE BROKEN, which is the question I asked it to ask:
  (1) the new non-Type3 refusal arm has no test at all - the one real gap;
  (2) "two runs byte-identical" compares two ADJACENT calls, so only sub-millisecond variation is
      caught (no such field exists today);
  (3) the box-count tests are COUNTS, NOT SETS - a box moved from one net row to another keeps
      the total, and this plan's history with counts surviving an exchange is why it is named;
  (4) the writable-height test cannot see the cascade - a later overriding rule or one nested in
      a non-print @media would still satisfy it; the paper measurement is the real evidence.
- Fix round 2/5 dispatched, SIX items: the missing refusal-arm control; a refusal that prints
  "has 1 embedded programs; exactly one is expected" when the count is right and the REFERENCE is
  malformed (the wrong-cause failure, worse than a terse one); `labelOf`'s
  `c?.title ?? String(p.circuit)` silent fallback, which disagrees with assertSlots throwing on
  the same condition; three `bun` subprocesses now spawned at PARSE TIME on every root `make`
  (was zero - board.mk's identical blocks are only reached in a board directory); a test pinning
  the wording of print-pdf.ts's assertPrinted, which would fail on someone else's correct repair
  of the hole we know is there; and the table separation below.
- MY CALL, recorded as mine: add `table { margin: 0 0 10pt; }` to PACKET_RULES. The reviewer
  found the only heavier rule the code can produce - no margin is set on `table`, and
  border-collapse collapses only WITHIN a table, so where two tables abut the first's last-row
  bottom border meets the second's header top border, 1.5 pt against 0.75 everywhere else, at
  three junctions on page 13. The reason for the margin is NOT appearance and I said so: three
  tables with different column counts abutting, separated only by a header row, is a page where a
  person writes a reading into the wrong table's row.
- AND A MEASUREMENT DISAGREEMENT SENT BACK RATHER THAN GUESSED. The implementer reported the
  heavier rule between the 33K and 22K rows, which is MID-TABLE; the only cause the code can
  produce is at a table JUNCTION. The reviewer explicitly declined to assert the paper read
  mislocated it, which was right. Asked for the y-position and measured weight of EVERY
  horizontal rule in that table, so the heavy one is located by number rather than by eye - if it
  really is between 33K and 22K then something structural puts it there and I want to know before
  this ships. My own rasterization hypothesis is unconfirmed and stays that way.
- OWNER QUESTION (4) enlarged by the reviewer, same paragraph of the cover: it noted that the
  cover prints the 2026-12-11 verdict without the caveat recorded beside it in
  docs/schematic/verdicts.md:1130-1137 - that the eight region crops went out AFTER the verdict
  and that all three repairs were invisible at whole-page zoom. The brief asked for the two
  quotations and nothing added, so this is not a defect in the task. Whether the packet he builds
  from should carry that caveat is his.
- Task 8: fix round 2 implemented, commit bb0abf27. All six items. 165 pass 0 fail / 486 expect()
  / 11 files; typecheck clean; 15-page PDF; root `make help` runs.
- THE MEASUREMENT SETTLED THE DISAGREEMENT, AND SETTLED IT AGAINST THE EYE RATHER THAN AGAINST
  EITHER PARTY'S THEORY. At 600 dpi every row boundary in the load-to-ground table measures
  0.72-0.84 pt INCLUDING the 33K/22K boundary at y=2.875in (0.72 pt), and the only 1.44 pt rules
  were the three table junctions at y = 1.865, 6.115 and 7.125 in. So the heavier line it first
  reported is a 100 dpi RASTERISATION EFFECT - rules of 0.72-0.84 pt land on one or two pixels
  depending on position - and the reviewer's doubled-junction finding was separately true about
  the junctions. Neither read was wrong; they were about different things.
- AND IT PRODUCED THE CONTROL THAT MAKES THAT EXPLANATION TESTABLE, which I did not ask for:
  after the margin change a one-pixel-heavier line STILL SHOWS at 100 dpi, at a DIFFERENT
  boundary (22K/15K), which measures 0.72 pt at 600 dpi. A structural cause would not move with
  the pixel grid. That is a positive control on a diagnosis, not just a diagnosis - and it is the
  distinction this whole plan has been drilling.
- MY SUGGESTED MECHANISM ON ITEM 4 WAS INSUFFICIENT AND IT SAID SO. I wrote "switch to recursive
  assignment (`KICAD_CLI = $(shell ...)`)". It reports that `:=` to `=` ALONE would not have
  fixed it, because an EXPORTED recursive variable still expands for every recipe - the `export`
  had to go too. The criterion I set (zero resolver calls on an unrelated target) was right and
  is what it met; the mechanism was advice from someone who had not tried it. Recorded as the
  deviation this project's rule asks for, not edited away. This is the second time this plan my
  stated mechanism was wrong while the criterion held (the first was Task 3 FINDING 2).
- And its control is better than the one I asked for: tests/bench-packet/make-target.test.ts
  uses a `bun` SHIM THAT LOGS RESOLVER CALLS - `make help` and `make -n typecheck` make 0 calls,
  `make -n bench-packet` makes exactly kicad-cli, html-to-pdf and pdf-merge. Two mutations (`:=`,
  and `export` of a recursive variable) each fail the zero-calls assertion, so it discriminates
  on both halves of the real cause rather than on the half I named.
- Self-corrected in its own report, unprompted: "Its junction-position wording is loose: I
  measured rule weights and gaps, but I did not derive exact junction y-positions after the
  margin change." Flagged rather than left to be found.
- Scoped re-review of bb0abf27 dispatched, with item 4 named as the one to weigh hardest.
- Task 8: fix round 2 re-review: ALL SIX ITEMS ADDRESSED. Item 6 marked PARTIALLY on the REPORT'S
  WORDING only - the unverified junction y-positions the implementer had already flagged itself -
  and the reviewer said explicitly "That is wording, not code." Not a code defect; accepted.
- The reviewer independently confirmed the GNU make claim that defeated my mechanism: an exported
  recursive variable is expanded when make builds each recipe's environment, so every
  recipe-running target would pay for it, and removing `export` was NECESSARY rather than just
  `:=` to `=`. It also checked that nothing else exports the three at the root - board.mk exports
  all three at lines 67/84/103, but perfboard.mk:94 includes it only under a perfboard.json
  condition, so the root is unaffected.
- It found the shim test's own anti-degeneracy control, which is the part that makes the zero
  counts mean anything: `make -n bench-packet` MUST resolve exactly three, because without that
  case a broken shim would read as "zero calls" everywhere. And it named the one gap honestly:
  `-n typecheck` alone would not catch the `export` mutation since `-n` runs no recipes - the
  `make help` case is what covers it, and it does.
- Refusal messages verified to meet the standard rather than restate a rule. The reference arm:
  "has exactly one embedded program, /FontFile2, but its value "/A+" is not an indirect reference
  of the form "<n> 0 R", so the stream cannot be read by object number to hash it; it is not
  skipped, because an unhashed font is an unchecked glyph set" - names the key, the value found,
  why the stream is not followed, and why it is not skipped, and mentions no count. The test also
  asserts `not.toMatch(/exactly one is expected/)`, which pins the SPLIT rather than just the new
  message. `contentsLabel` names the part, the undeclared circuit, packet-circuits.ts, and why it
  is not made up from the internal name.
- TWO HONEST LIMITS CARRIED FORWARD rather than fixed, both noted by the reviewer:
  (a) item 5's test is weaker in one direction by my own instruction - `.toThrow()` with no
      message means a throw from an UNRELATED cause would satisfy the first assertion. Bounded by
      the seeded-path setup and the packet-absence check. This is the cost of not pinning
      print-pdf.ts's wording, which I ordered deliberately; the trade is recorded, not hidden.
  (b) item 6's rasterisation explanation is CONSISTENT EVIDENCE, NOT PROOF - it rests on
      measurements the reviewer did not re-take, and does not rule out another cause that also
      moved. Correct characterisation and I am not upgrading it.
- Task 8: complete (commits 1ff6ebd6..bb0abf27, review clean, 2 fix rounds)
- ALL EIGHT TASKS COMPLETE. Next: the whole-branch final review on the most capable model.

### Final whole-branch review (most capable model, 23 commits, 28 files)
- SPEC COMPLIANCE PASSED. Every spec goal and every row of its checks table implemented, with two
  rows honestly weaker than the spec's wording and documented as such in the code. The reviewer
  ran its own evidence: typecheck clean, 165 pass / 0 fail / 486 expect() in 26.78 s matching the
  reported figures exactly, assemble() into a scratch dir giving 15 pages (front 2, LFO procedure
  5, LFO sheet 1, drive procedure 6, drive sheet 1), 13 pages US Letter portrait and pages 8 and
  15 landscape, the cover's contents table reading 1-2 / 3-7 / 8 / 9-14 / 15 and matching the
  measured layout, and the protected-path filter over the range returning EMPTY.
- IT CONFIRMED THE RECORDING WALK INDEPENDENTLY rather than restating the task review's: every
  item both procedures ask to be written down has a destination, the new step 3 is an action with
  a tick box (verified in the emitted HTML), and the renumbering is safe because the only
  intra-document step reference is the new step's own "from step 2".
- THE FINDING FOUR PASSES MISSED, INCLUDING MINE. `docs/vco-current-drive/BENCH.md:64` reads
  "`vco_drive` goes to the PT2399's pin 6 and `cv_in` takes the control voltage" - and the
  packet's hookup row AND the new step 3 at line 105 both say `J1 pin 3, on the core board's
  external header` instead. `tools/bench-packet/hookup.ts:6` records WHY: naming the IC pin would
  instruct a solder joint on a DIP leg. I verified both lines myself by reading them. They agree
  electrically (J1 pin 3 is on the VCO net) and DIFFER AS INSTRUCTIONS, and in page order the
  builder reads line 64 roughly three pages BEFORE the instruction that corrects it. This is the
  exact defect the spec's own revision 3 identifies. Task 7's implementer, its reviewer, the Task
  8 reviewer and I all read that section and none of us saw it.
  NOT FIXED BY ME: it is his authored prose and no plan sanctioned this edit. Recorded in the
  committed spec and put to him as the item that gates printing.
- AND IT CAUGHT THAT MY OWN OWNER QUESTION WAS UNRECORDED. The BENCH.md:89-90 lead-in question I
  ruled HIS CALL existed ONLY in this gitignored ledger - not in the spec, not in the plan, not in
  known-gaps.md. CLAUDE.md records a prior incident where exactly this lost an open owner
  question, and I reproduced it in the same session that cites the rule. Both questions now go in
  the committed spec.
- THREE MORE CONTROLS THAT CANNOT FAIL, none previously named, bringing the plan's total to ten:
  (1) `assertHookup` IS INERT AT ITS PRODUCTION CALL SITE - packet-html.ts:110 passes
      `hookupRows()` and assertHookup builds its expectation from `hookupRowsFrom(rigPt2399Core())`,
      the same generator with the same argument, so in production it compares a function's output
      with itself. The ledger had noted the shared generator in the TEST; nobody noticed the
      production guard is therefore a no-op. The real binding is the hard-coded EXPECTED sets.
  (2) `packet.test.ts:280-282` "supplying one circuit's sheet twice refuses" fires on the
      NAME-MATCH guard at packet.ts:88, and the duplicate branch at packet.ts:95 IS UNREACHABLE -
      dead code with a test that appears to cover it.
  (3) `assertSheets` is inert too: packet-cli.ts:32 builds exactly the map it checks against.
- Plus it found `packet.test.ts:286-296`'s seeded-stale premise UNREACHABLE (the seeds go in
  `dir`, the run prints into a mkdtemp subdirectory, so no seeded path is ever a print target),
  and three weak regexes that would admit an unrelated failure: `/lfo/`, `/four|4/`,
  `/remove .*load/i`.
- It also CLOSED one deferred item by checking it rather than repeating it: task 1's column-0
  `opensBlock` residual - there are exactly two continuation loops, markdown.ts:145 and :210, and
  both call refuseHiddenOpener, so no unguarded path exists.
- Triaged all 21 distinct deferred findings: 18 legitimately left (with reasoning, and two
  verified closed), 3 to fix before integration.
- THE CENTRAL INVARIANT HELD: nothing in the diff authors the acceptance criteria for its own
  output. The cover prints only his two dated quotations plus "This packet adds nothing to those
  two lines", and explicitly declines what it cannot establish: "these are two sources, and
  nothing in this packet compares one with the other". Criteria reach the code through
  DESIGNATORS, the drawing intents, rigPt2399Core() and verdicts.md's sha256 values - none
  authored by the producing agent.
- ONE FIX WAVE dispatched (there is no second), seven items plus six minors: record BOTH owner
  questions in the committed spec; commit the execution record per CLAUDE.md; bind or drop four
  transcribed component values in two stage notes; box counts to SET assertions; pin the two bare
  .toThrow() to assertPdf's OWN message rather than tools/guide/'s; delete the unreachable
  packet.ts:95 branch under "supersede means delete"; and the six small ones.
- FINAL FIX WAVE: DONE_WITH_CONCERNS, four commits 9bf15307 / c2c87931 / 2de04678 / efdbbc57.
  166 pass 0 fail, typecheck clean, 15-page PDF still built. Execution record verified by me: 20
  files, 264K, ZERO .diff files committed (the 68 MB whole-branch diff correctly excluded).
- MY MECHANISM WAS WRONG A THIRD TIME, and the reason is itself a finding. I told it to pin the
  two bare .toThrow() calls to `assertPdf`'s OWN message rather than tools/guide's. It reports
  THAT CANNOT BE DONE: `assertPdf`'s three throws are DEAD CODE, because earlier guards in
  tools/guide plus exportSheetPdf and defaultPdfPageCount all fire first - including on a
  hand-built zero-page PDF. So the only reachable guard IS in the protected file, and it pinned
  to `/wrote no PDF at .*cmos-chaos-lfo\.pdf/` and said so rather than pretending otherwise.
  The criterion I set (do not depend on a protected file's wording) IS UNMEETABLE as the code
  stands; my mechanism assumed a reachable message that does not exist. Recorded as the deviation
  the project's rule asks for. Third instance this plan of a wrong mechanism over a sound
  criterion - Task 3 FINDING 2, the make `export`, and now this.
- AND A FUNCTION NAMED `assertPdf` WHOSE CHECKS CANNOT FIRE is itself the false-green shape: the
  next maintainer will read it and believe the check happens there. Sent to the re-review to rule
  on deleting it versus commenting what actually guards. It left the throws in place.
- ONE ASSERTION IS UNVERIFIED BY MUTATION, and the handling is the point: the drive-procedure
  regex was tightened to his exact sentence, but mutating it needs a temporary edit to his
  BENCH.md and THE PERMISSION CLASSIFIER REFUSED. It reported that rather than asking me to do it
  for it. I DID NOT ROUTE AROUND THE DENIAL - doing the blocked edit myself on a subagent's
  behalf is permission laundering, and the refusal also agrees with my own instruction that
  BENCH.md is off limits. Left unverified and surfaced. Noted for the re-review that a
  copy-to-temp would have verified it without touching his file, which is the mechanism the next
  such test should use.
- One scoped re-review dispatched (the only one; there is no second wave), with item 5 named as
  the one to weigh hardest and with the instruction NOT to attempt the refused edit.
- LAST ROUND (d7de321d), and I verified all three claims myself by reading rather than taking the
  report: `assertPdf` and its false sentence are GONE (grep for both returns nothing); the spec
  record now cites step 3 at line 103 and BENCH.md:103 really is "3. **Hand pin 6 to the
  drive.**"; and the load-bearing claim in record (a) STANDS - pt2399-core.ts has `"6": "VCO"` on
  the IC and `"3": "VCO"` on J1, so J1 pin 3 and the chip's pin 6 are the same net.
  It chose DELETION over a kept backstop and gave the right reason: a retained dead guard needs a
  comment about dead code, which is the thing that misled in the first place. The two call sites
  now name what actually guards (defaultPrintGuidePdf's assertPrinted and defaultPdfPageCount;
  exportSheetPdf and defaultPdfPageCount).
- Final state verified by me: typecheck clean, 166 pass / 0 fail / 618 expect() across 11 files,
  `make bench-packet` writing a 15-page PDF. Branch pushed: bb0abf27..d7de321d.
- THE PROJECT GATE `make check` IS RED, AND IT IS NOT THIS PLAN'S DOING - PROVEN, NOT ASSUMED.
  It fails on boards/pt2399-core/pt2399-core.perfboard.vrt with a REFUSAL TO GRADE: no lead span
  is recorded for footprint "Capacitor_THT:C_Disc_D5.0mm_W2.5mm_P2.50mm". Evidence that it
  predates this work: neither lib/kicad/lead-span.ts nor boards/ nor lib/kicad is among this
  plan's 28 changed files, and the commit that last touched that footprint's UNSOURCED entry is
  81922edf, 2026-10-10, which `git merge-base --is-ancestor` confirms is an ancestor of this
  plan's base b22c3eeb.
  AND IT IS WORKING AS DESIGNED. Its own message: the footprint "is listed in UNSOURCED in
  lib/kicad/lead-span.ts precisely so that it refuses here rather than being given a plausible
  figure", and "This is a REFUSAL TO GRADE and not a verdict that the board is buildable: the
  four constraints have no answer about this layout, which is why the board is reported as
  failing rather than as passing. A constraint whose check silently passes is worse than no
  constraint, because the verdict claims it held." That is this repository's loud-fallback
  principle behaving correctly, not a regression. Settling it needs a sourced lead-span figure
  for that capacitor family - an owner-facing parts question, outside this plan.
- STILL OPEN AFTER EVERYTHING, the complete list: the two recorded owner questions on the drive's
  BENCH.md (line 64 versus step 3, and lines 89-90 versus step 3); the drive-procedure regex
  tightened to his exact sentence but NOT mutation-tested, because the permission classifier
  refused the temporary edit to his file and I declined to route around it; the cover's
  agent-authored prose and the verdict-caveat question; the paper read, which is his and cannot
  be done here; and the pre-existing print-pdf.ts hole, recorded in the committed plan.
