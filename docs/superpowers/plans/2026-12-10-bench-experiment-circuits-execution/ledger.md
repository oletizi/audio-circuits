# SDD ledger — plan: docs/superpowers/plans/2026-12-10-bench-experiment-circuits.md

Spec: `docs/superpowers/specs/2026-12-09-off-board-experiments-design.md` (revision 5,
commit `7ec5f233`, approved by the owner 2026-12-10). Reachable; rulings below are
against it.

Branch: `feature/pt2399-core` (worktree `/Users/orion/work/audio-circuits-work/pt2399-core`).
Start of execution: HEAD `7330d18c`.

Execution method: subagent-driven, chosen by the owner ("yes. use sub agents", 2026-12-10).

## Pre-flight scan

### Per task: does its own text agree with itself?

| Task | Files it creates vs files it later touches | Tests it specifies vs code it specifies | Found |
| --- | --- | --- | --- |
| 1 | creates `tests/circuits/pt2399-datasheet.{ts,test.ts}`, modifies `pt2399-pin6-current.test.ts`; nothing later recreates them | 7 tests, each against one named export; `DATASHEET` path export needed by the anchor-gone test and declared in step 3 | agrees |
| 2 | creates 3 circuit files + 1 test; Task 3 adds a 4th file to the same directory, Task 8 a 5th | test calls `unitPin(...)` — **not an export of `tests/circuits/network-probes.ts`** (R1) | one gap |
| 3 | creates `oscillation.ts`, its test, `docs/cmos-chaos-lfo/BENCH.md` | `rateRangeRatio` asserted `toBeCloseTo(64, 0)` against Task 2's mandated 500K pot + 10K stop, which gives 51 at nominal (R2) | one conflict |
| 4 | creates 3 circuit files + 1 test | test calls `assertBlockingDiode(network)`, **absent from the task's Produces block** (R3) | one gap |
| 5 | creates `budget.ts` + test | `delayMilliseconds` in `budget.ts` needs Task 1's `delayMillisecondsFor`, which lives under `tests/` — would make a `circuits/` module import a test helper (R4) | one conflict |
| 6 | creates `hold.ts`, `docs/vco-current-drive/BENCH.md`, test | test calls `withCapacitance(...)` — **not an export of the probes** (R1); `permittedRiseSeconds()` needs BENCH.md, written at step 4 before the test runs at step 5 | one gap, ordering fine |
| 7 | creates `rig-pt2399-core.ts` + test | `prefixedName`, `Network.blocks[].prefix` both verified to exist | agrees |
| 8 | creates both `*.drawing.ts` + test | both files export `drawingIntent()`; the one test imports both, so it must alias (R5) | naming only |
| 9 | creates `drafted/<name>/<name>/…` for both | ends at the owner's verdict by design; no step may advance it | agrees |

### Per pair sharing a file or an interface

| Pair | Produced | Consumed | Found |
| --- | --- | --- | --- |
| 1 → 5 | `pin6Volts`, `noteFiveFloorOhms`, `iccMaxMilliamps`, `vccRecommended`, `tableOne`, `delayMillisecondsFor` | all six | only `delayMillisecondsFor` is needed *inside* `budget.ts`; the rest are test-side (R4) |
| 1 → 6 | `resetMilliseconds`, `vccRecommended` | both test-side | clean |
| 2 → 3 | `OSCILLATORS`, `cmosChaosLfo`, `CD40106B`, `SUPPLY`, `TOLERANCE` | same names | clean; `OscillatorSpec` carries every field `asymptotesFor` needs |
| 2 → 7 | `cmosChaosLfo()`, port names `cv_out`/`vcc`/`gnd` | same three in the `include()` map | clean |
| 2 → 8 | `DESIGNATORS`, `PIN_NUMBERS`, `part.symbol` on every component | swept | clean |
| 4 → 5 | network, `SENSE_NET`, `SUMMING_NET`, `DIODE_1N4148`, `ACTIVE_REGION_VCE_MIN`, `TRANSISTOR_2N3904`, `TLC2272` | same names | clean |
| 4 → 6 | network, `MOSFET_2N7000` | same | clean |
| 4 → 7 | `vcoCurrentDrive()`, ports `cv_in`/`vco_drive`/`vcc`/`gnd` | same four | clean |
| 4 → 8 | `DESIGNATORS`, `PIN_NUMBERS` | swept | clean |
| 2 ∥ 4 | two `parts.ts` files each declaring `RESISTOR`, `FILM_CAP`, `CERAMIC_CAP`, `PANEL_POT`, `PIN_NUMBERS`, `panelPotDivider`, `panelPotRheostat`; Task 4's `OPAMP_DUAL` duplicates `circuits/h7-seed-prototype/parts.ts` field for field | — | **plan-mandated duplication** that the review rubric calls a defect (R6) |
| 2 ∥ 6 | both add a probe to `tests/circuits/network-probes.ts` | — | sequential execution, no write conflict (R1) |
| 7 → core | `pt2399Core()` imported | — | an import is not a change; Global Constraint "no change to `circuits/pt2399-core/`" holds |
| 8 → 9 | `drawingIntent()` per circuit | drafted from | clean |

### Rulings

- **R1 — the two missing probes.** `tests/circuits/network-probes.ts` exports
  `componentById`, `parameterOf`, `ohmsOf`, `netOfPin`, `packageNet`, `netsTouched`,
  `withResistance`, `elementLine`, `lastField`. It does **not** export `unitPin` (Task 2's
  unused-output test) or `withCapacitance` (Task 6's C11-at-1µF test). Ruling: the task that
  needs one adds it to that file, in that file's existing style — Task 2 adds
  `unitPin(network, id, unitName, pin): Connection`, Task 6 adds
  `withCapacitance(network, id, farads): Network` mirroring `withResistance`. Cost if wrong:
  a probe lands in the wrong file and a later task moves it.
- **R2 — `rateRangeRatio`'s 64:1.** The spec's "64:1 of rate range per cap" implies an 8 kΩ
  series stop; the parts table both documents mandate is 10 kΩ with a 500 kΩ pot, which gives
  **51:1** at nominal tolerances. Ruling: `rateRangeRatio` is the ratio of maximum to minimum
  timing resistance at **nominal** values, the test asserts the computed figure, and the
  deviation from the spec's 64 is stated in the commit message — which is Task 3's own step 4
  rule ("the computation wins and the plan's figure is noted in the commit message"). The
  spec is binding on the component values, not on a ratio it derived from different ones.
  Cost if wrong: a figure in a test differs from the spec's prose; no component changes.
  **R2'S FIRST CLAUSE IS WRONG AND WAS STRUCK 2026-12-11 after the final review raised it and
  I recomputed it myself. The spec's 64:1 implies NO 8 kΩ stop.** From the spec's own
  worst-case corner `(1.2 × pot + 1.05 × stop) / (0.95 × stop)` with the spec's own mandated
  500 kΩ pot and 10 kΩ stop: **64.26**, which is its figure. Its 1M case gives **127.42**
  against its printed 127:1, and the reviewer reproduced its 10 µF rows as 4.959 s and 77.2 ms
  against its printed 4.96 s and 77 ms. **Four of the spec's figures reproduce; the spec was
  internally consistent and this ruling invented a defect in it** to explain a difference that
  is simply two different quantities — worst-case versus nominal. The RULING'S ACTION was
  nonetheless right (`rateRangeRatio` is a nominal ratio and its docstring says so); only the
  cause was wrong, which is the worse half: *a stale cause is worse than a stale count.* The
  real cost was higher than the "cost if wrong" line estimated — the wrong cause reached a
  test comment **and commit `2e20fee0`'s message, which is pushed and cannot be rewritten**,
  so the corrected comment in `tests/circuits/cmos-chaos-lfo-oscillation.test.ts` is the
  correction of record, and a new test now pins the spec's real worst-case figure.
- **R3 — `assertBlockingDiode`.** Named in Task 4's test, absent from its Produces block.
  Ruling: it is an export of `circuits/vco-current-drive/vco-current-drive.ts`,
  `assertBlockingDiode(network: Network): void`, throwing with the message Task 4's test
  describes. Cost if wrong: one export in the wrong module.
- **R4 — no `circuits/` module may import from `tests/`.** Nothing in `circuits/` or `lib/`
  imports from `tests/` today, and the shared PT2399 reader is placed under
  `tests/circuits/` by the plan. Only one planned function crosses that line:
  `delayMilliseconds` in `budget.ts`. Ruling: **`delayMilliseconds` is dropped from
  `budget.ts`**; `budget.ts` exports `pinSixMilliamps` as planned, and
  `tests/circuits/vco-current-drive-budget.test.ts` composes it with Task 1's
  `delayMillisecondsFor` where the plan's delay assertions need it. Every other Task 1 reader
  was already test-side. This keeps one transcription of the ElectroSmash fit and leaves the
  import graph acyclic. Rejected alternatives: re-declaring `ES_SCALE`/`ES_ASYMPTOTE` in
  `budget.ts` (a second transcription, against the plan's Architecture), and moving the reader
  into `circuits/pt2399-core/` (forbidden by a Global Constraint). Cost if wrong: if a
  non-test consumer ever needs the delay law, the reader moves out of `tests/` then.
- **R5 — `drawingIntent()` twice.** Task 8's single test imports both circuits'
  `drawingIntent`. Ruling: import with aliases (`as lfoIntent`, `as driveIntent`); the export
  name stays identical in both files because `circuits/transistor-preamp/staged-board.drawing.ts`
  is the pattern Task 8 is told to follow exactly. Cost if wrong: a rename in one test file.
- **R6 — the mandated duplication stands.** Two `parts.ts` files declaring the same passive
  specs, and a `TLC2272` spec duplicating `circuits/h7-seed-prototype/parts.ts`, are the
  plan's own call ("What I settled", bullet 3: an experiment the owner may delete must not be
  wired into the platform circuits, and that file already duplicates `NFET_LOGIC` between two
  circuits for the same reason). Ruling: the mandate stands, it is handed to each reviewer as
  a plan-mandated decision, and if a reviewer reports it as a plan-mandated Important finding
  I adjudicate it here rather than refactoring. Cost if wrong: part specs drift between two
  experiments the owner may delete.

Nothing else in the scan needed a ruling.

## Task log

- Task 1 dispatched (sonnet), BASE `7330d18c`, brief `task-1-brief.md`, report
  `task-1-report.md`. Agent `a138236cd49b3e1f8`. Carried R4's consequence into the dispatch
  as "nothing in `circuits/` or `lib/` may import from `tests/`".
- Task 1 reported DONE_WITH_CONCERNS: commit `1ec47dfa`, 13 tests across the two files,
  typecheck clean. One disclosed deviation — `iccMaxMilliamps` anchors on the AC
  characteristics row, not the recommended-conditions table the brief named.
- **Ruling: the deviation is accepted and the brief was wrong.** Verified in the document
  myself: `docs/pt2399-core/DATASHEET.md:317` is the recommended-conditions table and has
  **no Icc row** (Vcc only, 4.5/5/5.5); `:326` is the AC characteristics row carrying
  `Icc | - | - | 15 | 30 | mA`; `:308` is the absolute-maximum row, 100 mA, a different
  claim. 30 mA is the figure the plan intends and the only 30 mA in the document, so the
  anchor is the right one and the plan's prose named the wrong table. No fix dispatched. The
  task review was dispatched without this ruling in its prompt, so the reviewer judges the
  anchor independently. Cost if wrong: a figure sourced from a table whose test conditions
  (Vcc 5.0 V, 25 °C) are narrower than the recommended range — which is the conservative
  direction for a maximum, and Task 5 only ever compares a predicted draw against it.
- Task 1 review dispatched (sonnet), agent `a775dcf4417449eb4`, package
  `review-7330d18c..1ec47dfa.diff`. Verdict: ✅ spec compliant, task quality **Approved**,
  no Critical and no Important findings. It independently confirmed the Icc anchor against
  the document and reached the same conclusion as the ruling above, which it was not told.
  Five Minors parked, none dispatched for fix: the `anchor` string duplicating its regex
  literal; `ES_SCALE`/`ES_ASYMPTOTE` as constants rather than parsed from the fit's own line
  (plan-mandated); the non-anchor refusals (`delayMillisecondsFor` on non-positive current,
  `figure`/`quantity` on non-numeric) untested; `mkdtempSync` directories not cleaned up; and
  the two plan-text errors below. Parked because none of them can change a figure or a
  circuit, and the final whole-branch review sees them again.
- **Two of those Minors were errors in the plan document, and are fixed in `36470ec8`**:
  the recommended-conditions table has no Icc row (the plan told the reader to take the
  figure from it), and `pt2399-pin6-current.test.ts` has six tests, not the seven the plan
  claimed. Fixed in the plan itself rather than noted, because every later brief is cut
  mechanically out of that document. Task 2's brief was re-cut after the fix.
- `Task 1: complete (commits 7330d18c..1ec47dfa, review clean)`

- Task 2 dispatched (sonnet), BASE `36470ec8`, brief `task-2-brief.md`, report
  `task-2-report.md`. Carried R1 (add `unitPin` to the probes) and R6 (local part specs are
  mandated, the duplication is deliberate) into the dispatch.
- Task 2 reported DONE_WITH_CONCERNS: commit `df4501c0`, 12 tests passing (the brief's ten
  plus SW2's contacts and a `DESIGNATORS` completeness check), typecheck clean, symbol sweep
  passing. Four concerns, of which one needed settling before review:
- **Ruling: the failing footprint sweep is PRE-EXISTING and not this plan's to fix.**
  `bun test tests/kicad/footprint-names.test.ts` fails on `h7_seed_bench:Junction_`. Checked
  rather than assumed: `df4501c0` contains no occurrence of the string, and the same test
  fails identically in a detached worktree at `36470ec8`, the commit before the task. The
  string is a `startsWith` **prefix** at `tests/circuits/h7-seed-bench-intent.test.ts:194`,
  introduced by `672b46a9`; the real footprints live in
  `circuits/h7-seed-bench/footprints.pretty` as `Junction_<n>`. So the sweep has a false
  positive: it treats any quoted `lib:name`-shaped string as a footprint name, including a
  prefix passed to `startsWith`. Not fixed here — it belongs to the h7-seed-bench board, and
  widening the sweep's parser is a change to a shared gate that this plan has no mandate for.
  **Consequence for Task 7, recorded now so it is not mistaken for a regression:** that
  task's step 4 says `bun run check` is expected to PASS, and it cannot while this stands.
  Task 7's gate is therefore "no failure other than `h7_seed_bench:Junction_`", and the
  pre-existing failure is reported to the owner at the end of the plan rather than silently
  absorbed. Cost if wrong: if the name is in fact reachable as a real footprint, a genuine
  missing footprint stays hidden behind a failure I classified as noise.
- Task 2's other three concerns go to the reviewer rather than being settled here:
  `FILM_CAP` and `CERAMIC_CAP` are identical `PartSpec`s because the model has no dielectric
  field, so the film test shows only which constant each cap uses; C6 (10 µF) is declared
  `CERAMIC_CAP`; and the switch position names and the `SUPPLY`/`TOLERANCE` allocations are
  the implementer's, with source strings saying they are allocations.
- Task 2 review dispatched (sonnet), agent `a539a3b843606cd7f`, package
  `review-36470ec8..df4501c0.diff`. The pre-existing sweep failure was named in the prompt as
  already settled so no review effort goes to it; everything else was left for it to judge.
  Verdict: ✅ spec compliant row by row against the parts table, task quality **Approved**,
  no Critical, **one Important**, three ⚠️, six Minors.
- The three ⚠️ items, resolved by me as `references/cannot-verify.md` requires:
  - *`TOLERANCE.pot` / `TOLERANCE.resistor` quote a spec phrase that may not exist* — **not a
    gap.** The spec states `R_t = 1.2 × pot + 1.05 × stop` at
    `docs/superpowers/specs/2026-12-09-off-board-experiments-design.md:372`. Only the
    character `×` was transliterated as `x`; the fix round asks for the spec's own characters.
  - *`TOLERANCE.filmCap` quotes the plan's `WORST_CORNER` tuple* — **a real gap, and worse
    than the reviewer could see.** That tuple is
    `(railVolts, potExcess, stopExcess, couplingDeficit, inputLeakageAmps)`: its two 0.05s are
    the stop's excess and the coupling resistor's deficit, and **the corner carries no
    capacitor tolerance at all**, so the citation names a source that does not state the
    figure. Nothing consumes the field either. Ruling: delete it; Task 3 adds one with its own
    source if its period model turns out to need it. Entered the fix loop.
  - *`Switch:SW_SPDT` pin 2 is the common* — **not a gap, checked against the thing itself.**
    Read the installed `Switch.kicad_sym`: `SW_SP3T` has pin 3 alone at x = −5.08 with throws
    1, 2 and 4; `SW_SPDT` has pin 2 alone at x = −5.08. Both brief claims hold.
- **Ruling on the Important finding (the film-cap test that cannot fail).** The two cap specs
  are field-for-field identical, so the test's film claim is unfalsifiable. The dielectric
  cannot become a model fact: `part.value` is refused on any kind with a numeric parameter
  (`lib/kicad/value-notation.ts:281-287`) so `value: "film"` is impossible on a capacitor, and
  `PartSpec` has no dielectric field — adding one is a change to the shared model this plan has
  no mandate for. So: collapse to one `NON_POLARIZED_CAP`, let the test assert the property a
  mutation can break (every cap on the non-polarized symbol, which is a real wiring-fault
  check), and move the film requirement to where it binds — a comment at the declaration
  saying the model cannot express it, plus **Task 3's `BENCH.md` parts table**, which is
  carried into Task 3's dispatch. Cost if wrong: the dielectric reaches the builder through a
  document rather than a test, which is where a leakage requirement was always going to have
  to live.
- `Task 2: minor (deferred): the chain test's object spread only to read .components`
- `Task 2: minor (deferred): the pinNets wrapper only forwards to netsTouched`
- `Task 2: minor (deferred): the ring test re-implements assertRingClosed's algorithm —
  independent of OSCILLATORS but not of each other; the literal expected map gives it teeth`
- `Task 2: minor (deferred): mainNets reads units[0] only, valid for single-unit kinds, no
  comment saying so`
- `Task 2: minor (deferred): C6 is a 10 µF part named CERAMIC_CAP on a non-polarized symbol;
  an electrolytic there is likely and its polarity is an owner question, not an agent's`
- Task 2 fix round 1/5 dispatched by resuming `aeb8930521d953fa4` with two findings: the
  film-cap test and the two citation defects. Covering tests named:
  `tests/circuits/cmos-chaos-lfo.test.ts` and `bun run typecheck`.
- `Task 2: fix round 1/5 (2 addressed, 0 open — the film-cap test collapsed to one
  NON_POLARIZED_CAP spec with the dielectric requirement moved to a declaration comment;
  TOLERANCE.filmCap deleted and the × characters corrected; commits df4501c0..6c2784d6)`.
  Reported DONE_WITH_CONCERNS: the implementer had taken the page number for the three Static
  figures from the **design spec's citation** rather than from the datasheet, and said so.
- **Checking that concern retired one of the five items the plan raised for the owner, and
  this is the most consequential ruling of the task.** The PDF is in the scratchpad from
  earlier in this session; its sha256 `353407f2…` matches the source strings, so it is the
  same document. Read in it:
  - **Pages**: VPmin p. 5; VPmax and both VN figures p. 6; both VH figures p. 7; `IINmax`,
    `VOHmin` and `VOLmax` **p. 8**. So the original "p. 5–6" was right for VP and VN, wrong
    for VH, and the round-1 fix had put the output levels and input current on 5–6, also
    wrong. Every figure now cites its own page.
  - **`IINmax` is ONE row over temperature**: ±0.1 µA at T_A = −55, −40 and 25 °C and
    **±1 µA at 85 and 125 °C**, p. 8. And the page-1 feature list — the plan's supposed second,
    looser source — is that row's hottest cell, printed with its own sub-bullet
    *"– 100 nA at 18 V and 25°C"*. **There is no disagreement between two documents, and
    raised item 2 is withdrawn**: the design's 500K/4M7 sizing is the correct
    room-temperature sizing and the stall case is an 85 °C case a breadboard does not sit in.
    `FEATURE_LIST_LEAKAGE` is renamed `HOT_CORNER`, `inputCurrentFeatureListMax` is renamed
    `inputCurrentMaxHot`, and both corners are still asserted — the hot one is a real property
    of the part — as a temperature boundary rather than an open question.
  - **What was wrong with the item I raised:** it compared a feature-list headline against a
    table row without reading the sub-bullet under the headline. Struck in place in the plan
    rather than deleted, because a later reader who re-derives the contradiction should find
    the answer and not the question.
  - Cost if wrong: if some other CD40106B source states a room-temperature input current
    above 0.1 µA, the withdrawal is premature and the 250K fix returns — which is why
    `BENCH.md` keeps the 250K instruction and the start-up observation.
- Plan corrected in `55741636`: raised item 2 withdrawn with its reasoning kept, per-figure
  page citations, the renamed corner and field, and the film-capacitor requirement added to
  Task 3's `BENCH.md` contents so the dielectric reaches the builder.
- `Task 2: fix round 2/5 (4 addressed, 0 open — per-figure pages; inputCurrentMaxHot renamed
  and re-sourced with the one-specification-over-temperature comment; commits
  6c2784d6..bb973e96)`
- Task 2 scoped re-review dispatched (sonnet), agent `a251ac334f5bd7e49`, package
  `review-df4501c0..bb973e96.diff`, with the PDF named as the one check worth making outside
  the diff. Verdict: **all five findings ADDRESSED, no new Critical or Important breakage.**
  It re-read the PDF and confirmed each cited page and all eleven VDD = 5 V figures
  (2.2 / 2.9 / 3.6, 0.9 / 1.9 / 2.8, 0.3 / 0.9 / 1.6, 4.95, 0.05) against the document, and
  confirmed the `IINmax` row's two temperature bands independently.
- `Task 2: minor (deferred): vpTypAt5V cites p. 6 (the 25 C cell of the VPmax rows); the same
  2.9 V figure also appears on p. 5 as the typ cell of the VPmin row, which is the row it
  pairs with`
- `Task 2: complete (commits 7330d18c..bb973e96, 2 fix rounds, re-review clean)`

- Task 3 dispatched (sonnet), BASE `55741636`, brief `task-3-brief.md` (re-cut after the plan
  corrections), report `task-3-report.md`. Agent `a83769e2dc43abf58`. Carried into the
  dispatch: Task 2's real export names; that `TOLERANCE.filmCap` no longer exists; the
  `HOT_CORNER` rename with the temperature framing; **R2 pre-ruled** so the task does not
  stall on it (`rateRangeRatio` at nominal values is 51:1, not the spec's 64:1, which implies
  an 8 kΩ stop — computation wins, deviation in the commit message); and the standing rule
  that it may not author acceptance criteria in `BENCH.md`, which is the owner's document.
- Task 3 reported DONE_WITH_CONCERNS: commit `2e20fee0`, 9 tests passing, typecheck clean.
  Three concerns, all real, two of them findings against the plan rather than the code. Fixed
  before review, per `references/handling-reports.md`.
- **Ruling: the plan's rate-spread figures are wrong and the implementer's are right — raised
  item 4's numbers move.** It reported the constrained slowest coefficient as 1.5163 at
  (2.500, 0.900) rather than the plan's 2.4608, because the plan's pair (3.6, 0.9) has 2.7 V
  of hysteresis against a stated VH maximum of 1.6 V. **I recomputed it myself over a 1 mV
  grid with the constraint enforced at both ends and reproduce exactly that:** slowest 1.5163
  at (2.500, 0.900) sitting on VH max, fastest 0.2403 at (2.650, 2.350) sitting on VH min,
  spread **6.31:1**; widest-against-typical 1.87:1 and typical-against-fastest 3.38:1, where
  the plan said 3.03:1 and 10.24:1. **My error was applying the hysteresis constraint only to
  the narrow end of the envelope** — the end it was introduced to constrain — and leaving the
  wide end open. The item stands on its substance: the spec's 3.5:1 still understates the
  spread by most of a factor of two and the three RATE knobs still will not track. Cost if
  wrong: a ratio in a withdrawn-and-restated plan item; the circuit is untouched either way.
- **Ruling: R4 was violated by my own brief, and the fix is structural.**
  `circuits/cmos-chaos-lfo/oscillation.ts:25` imported `ohmsOf` from
  `tests/circuits/network-probes.ts` — the first such import in the repository — because Task
  3's Interfaces block in the plan told it to. Three copies of a six-line reader across Tasks
  3, 5 and 6 would be the duplication the rubric blocks on, so: **`lib/model/read.ts`** now
  holds `componentById`, `ohmsOf` and `faradsOf` with the probe's refusal text carried over,
  exported from `lib/model/index.ts`; `network-probes.ts` re-exports them rather than defining
  its own, so there is one implementation and no existing test import changed; `parameterOf`
  stays in the probes because it returns `unknown` and has no business in `lib`. Cost if
  wrong: three small functions of new platform surface for an experiment — justified because
  reading a parameter numerically off a `Network` is core model functionality, and its living
  only in a test helper was the actual defect.
- **Ruling: `Corner.railVolts` is deleted and the oscillation analysis is a 5 V analysis.** The
  implementer found the field carried and never used, which reads as a rail that was stressed
  when it was not. The asymptotes come from VOH min and VOL max and the thresholds from the
  VP/VN columns, all stated at VDD = 5, 10 and 15 V only, so a 5.25 V corner needs both
  extrapolated between columns — which this project refuses. The 207 mV cycling margin is
  therefore a 5 V figure, said so in the module, and `SUPPLY.max`'s 5.25 V allocation enters
  the pin-6 budget in Task 5 where the rail genuinely appears in the arithmetic.
- `Task 3: fix round 1/5 (2 addressed, 0 open — lib/model/read.ts with the probes re-exporting
  it; Corner.railVolts deleted with the 5 V comment; commits 2e20fee0..76dd99bc)`. 36 tests
  pass across the oscillation, LFO and optical-compressor files — the last being the only
  other importer of the probes.
- Plan corrected in `d946ea58`: raised item 4 restated with the recomputed figures and the
  reason the first pair was impossible, `lib/model/read.ts` added to the file structure, all
  three Consumes blocks told never to import from `tests/`, `delayMilliseconds` struck from
  `budget.ts` with the composition moved into Task 5's test, `Corner.railVolts` removed, and
  the `rateRangeRatio` and `periodSpread` test expectations corrected to 51:1 and 6.31:1.
- Task 3 task review dispatched (sonnet), agent `ac8483c1d1eba082f`, package
  `review-55741636..76dd99bc.diff` (both commits, so the review sees the fix too). Named the
  three settled rulings so no effort is spent re-deriving them, and named the two checks worth
  making outside the diff: that the `lib/model/read.ts` move weakened no refusal, and the
  asymptote arithmetic itself. Verdict: ✅ spec compliant, task quality **Approved**, no
  Critical, **one Important** (plan-mandated), three ⚠️, six Minors. It confirmed both named
  checks: every moved refusal message is verbatim, `parameterOf` stayed in the probes, nothing
  under `circuits/` or `lib/` imports from `tests/`, and the asymptote code computes the stated
  formulas with the leakage term's signs right.
- The three ⚠️ items, resolved by me, none a gap: the drive circuit's R13 **is** 1M (the plan's
  Task 4 parts table, which Task 4 will enforce); U1's `symbolPins` give A out 2, B out 4,
  C out 6 and POWER vdd 14, matching `BENCH.md`'s pin instructions; and `BENCH.md`'s parts
  table matches `DESIGNATORS` designator for designator (checked both files).
- **Ruling on the Important finding: accepted, and it is my defect.** `BENCH.md:64-66`
  restated the 0.1 µA / 1 µA figures that `datasheet.ts` holds and then stated a conclusion
  ("a 500K pot clears the guaranteed threshold only on the room-temperature row"). My own Task
  3 dispatch asked for both. The figures are a second transcription, which is the rule this
  plan is built around; the conclusion is an agent authoring the owner's acceptance criteria.
  Fix round 2 rewords the boundary qualitatively and points at `datasheet.ts` and the test.
  The 250K build instruction stays — it is an action for a person at a bench, not a criterion.
- **Ruling: two of the review's suggestions are declined, with reasons recorded so a later
  review finds them.** `faradsOf` is unconsumed in this diff and stays, because Task 6's hold
  model reads capacitances and I asked for it deliberately to avoid a second pass through
  `lib/model/read.ts`. And `BENCH.md`'s parts table keeps its values although the model holds
  them too: its reader is at a bench with a parts bin and cannot run `cmosChaosLfo()`, so a
  parts list without values is useless to him. Cost if wrong: one unused export until Task 6,
  and one list of values that could drift from the model.
- **Reclassified upward by me and bundled into round 2: the high-side asymptote is asserted
  nowhere.** The review called it Minor. I checked the arithmetic: with R_c far larger than
  R_t, `high` sits near VOH at about 4.3 V against VPmax 3.6 V, so flipping the sign of its
  leakage term moves it ~54 mV and never crosses the threshold `cycles()` tests — a sign error
  in `high` is invisible to every test in the file. Two assertions asked for.
- `Task 3: minor (deferred): oscillator A's analysis is the full-CHAOS-depth case only;
  intermediate wiper positions are neither modelled nor tested (comment asked for in round 2)`
- Task 3 fix round 2/5 dispatched by resuming `a83769e2dc43abf58`: the `BENCH.md` rewording,
  plus the tautological assertion, the high-side assertions, the full-depth comment and an
  import-placement tidy bundled because the implementer is already in those files.
- `Task 3: fix round 2/5 (5 addressed, 0 open — BENCH.md's temperature paragraph made
  qualitative with the 250K instruction untouched; the self-referential assertion deleted; the
  high-side asymptote asserted at 4.307 V / 0.707 V margin and at 2.996 V / −0.604 V in the
  stall case; the full-CHAOS-depth comment added; imports grouped; commits 76dd99bc..ab95b05b)`
- Task 3 round-2 re-review (sonnet, `a3205a1a837497ba6`): **all five ADDRESSED, no new
  breakage.** It recomputed both high-side figures by hand from the diff's own formulas and
  reproduced them, cross-checked the low asymptote at 0.693 V, and confirmed a flipped leakage
  sign would now move `high` by ~107 mV and break the assertion. It read the reworded bench
  paragraph as the bench's owner would and found no number and no implied verdict.
- Process note against myself: I dispatched that re-review without first confirming the fix
  report carried the round-2 command output, which `references/fix-loop.md` asks for. The
  re-reviewer noticed — the round-2 note cites the commit's run rather than pasting counts.
  I then ran `bun test tests/circuits/cmos-chaos-lfo-oscillation.test.ts
  tests/circuits/cmos-chaos-lfo.test.ts` myself: **21 pass, 0 fail, 144 expect() calls**, so
  the state is confirmed by a run I watched rather than by a claim.
- `Task 3: complete (commits 55741636..ab95b05b, 2 fix rounds, re-review clean)`

- Task 4 dispatched (sonnet), BASE `ab95b05b`, brief `task-4-brief.md`, report
  `task-4-report.md`. Agent `a068e9562a1db023e`. Carried into the dispatch: R3
  (`assertBlockingDiode` is an export of `vco-current-drive.ts`, the brief's Produces block
  omits it); the no-dielectric-field consequence with **two** cap specs that genuinely differ
  (`NON_POLARIZED_CAP` on `Device:C`, `ELECTROLYTIC` on `Device:C_Polarized` — both verified on
  disk, as is `Capacitor_THT:CP_Radial_D5.0mm_P2.50mm`) and why C11's being non-polarized is
  load-bearing; Q2's transcribed numeric pins; the local-part-spec mandate; that `CV_IN`'s one
  pin is legal only as a declared port; the pre-existing footprint-sweep failure and what its
  gate therefore is; and the three lessons from Task 2's review — every figure cites its own
  page, an allocation says it is an allocation, and a figure nothing consumes is not declared.
- Task 4 reported DONE_WITH_CONCERNS: commit `55186bde`, 13 of 13 tests passing, typecheck
  clean, symbol sweep passing, footprint sweep failing only on the pre-existing
  `h7_seed_bench:Junction_` with none of its own names reported. Five concerns.
- **Ruling (Important, fix round 1): `PRECISION_RESISTOR` is deleted.** It differed from
  `RESISTOR` by exactly one field, an MPN (`MFR-25FBF52-1K2`), and the module comment said the
  1 % "is carried by WHICH SPEC it is … by its MPN". Two defects in one: the MPN was written
  rather than resolved against a manufacturer or distributor page, which this project's rule
  on verifying identifiers against the thing itself forbids and which purchasing data binding
  only for outsourced manufacture makes unnecessary; and with the MPN gone the two specs are
  field-for-field identical, so the "R9 is the only part so specified" test cannot fail — the
  same defect Task 2 shipped with its two capacitor specs. R9 takes the ordinary `RESISTOR`
  spec; the 1 % stays in `TOLERANCE.resistor1pct`, where **Task 5's `floorOhmsWorstCase`
  consumes it** (1200 Ω at −1 % is 1188 Ω, asserted above note 5's 1000 Ω floor) and that is
  the falsifiable test; a comment at R9 names the figure and that test; and the 1 % metal-film
  requirement reaches the builder through Task 6's bench parts table. Cost if wrong: the
  fitted tolerance is stated in a document and a tolerance figure rather than on the part.
- The other four concerns settled with no action, and recorded because each could be re-raised:
  - **onsemi page numbering** — not a defect. The module comment states that the 2N7000/D file
    has a cover sheet as its page 1, so printed page 1 is PDF p. 2, and the citations say
    "PDF p. 3" explicitly. That is better than the brief, which said "p. 1" without saying
    which numbering it meant.
  - **Two cap specs rather than three** — the ruling, correctly applied.
  - **`TOLERANCE.pot` omitted, `filmCap` kept** — right both ways: nothing consumes a pot
    tolerance here (both wipers are analysed at the rail, where the division is a ratio), and
    `filmCap` at 0.10 is consumed by Task 6's ±10 % hold corners.
  - **Five figures with no reader yet** — all kept, and Task 5's dispatch gives four of them
    assertions: `hfeMinAt1mA`, `reverseAmpsMaxAt25C` (the 76.6 µA → 25 nA ratio that is D2's
    whole reason, becoming a check instead of a sentence), `vicrBelowTop`, and both supply
    bounds.
- **A finding of my own, carried into Task 5 rather than left in the margin: the base-drive
  margin is quoted against an hFE minimum measured at a condition this circuit does not
  reach.** Both transcribed hFE minima are specified at V_CE = 1.0 V, and the worst-case stack
  puts Q1 at V_CE = V₆ − V_F − V_ctrl = 2.4920 − 1.0 − 0.9504 = **0.5416 V** — just above this
  design's own 0.5 V active-region floor, and about half the datasheet's test condition, where
  hFE is lower. The 14.8× margin very probably absorbs it, but "14.8×" has been read in this
  plan as unconditional and it is not. `hfeTestVce` is the figure that makes it statable, which
  is why it stays. Task 5 states it; the owner hears it.

- Task 4 review (sonnet, `a25377f0638d4aaec`): **Approved, no Critical and no Important.** It
  checked every parts-table row, the four ports, U2's unit assignment, D2's orientation and the
  two-member `Q1_COLLECTOR` net, the RANGE strap, R9's two nets, Q2's three numeric pins with
  no package pin, and the capacitor symbols, each against a `file:line`. Two warnings, both of
  which I resolved myself rather than leaving open:
  - **The KiCad name sweeps** it declined to run: I ran them. `tests/kicad/symbol-names.test.ts`
    is 10 pass / 0 fail, and `tests/kicad/footprint-names.test.ts` reports only the
    pre-existing `h7_seed_bench:Junction_` — **none of this diff's names**, including
    `Package_TO_SOT_THT:TO-92_Inline`, the DO-35 diode and `Capacitor_THT:CP_Radial_D5.0mm_P2.50mm`.
  - **The datasheet figures it took on trust.** I opened the PDFs. Results below.
- Three minors parked, none blocking: the figures test largely restates its own constants and
  its page-citation regex covers four figures rather than all of them (the reviewer's suggested
  loop over every figure asserting a page citation and the allocation wording is the right
  shape, and is the strongest of the three); one assertion in the R9 test restates the network
  instead of testing R9; one over-long comment line. **Carried to the final review's attention
  list**, with the figures-test loop named as the one worth doing.
- **Ruling (Important, fix round 2): the op-amp's two output-swing figures cite the split-supply
  table, and this circuit is single-supply.** `datasheet.ts:45-46` sourced `vohDrop1mA` and
  `volRise500uA` from SLOS190H **§6.6, "Electrical Characteristics VDD± = ±5 V", p. 8** — a
  ±5 V split rail, 10 V across the part, whose output parameters are named VOM+/VOM− because
  they are referred to a midpoint. U2 has `v+` on VCC and `v-` on GND. The applicable table is
  **§6.5, "Electrical Characteristics VDD = 5 V"**, output rows on **p. 7**, which states VOH
  and VOL directly — the names the figures already use.
  **Why it survived an implementer, a self-review and a reviewer: the number agrees.** §6.5's
  VOH at IOH = −1 mA is 4.25 V at both TA = 25 °C and Full Range, so the drop below a 5 V rail
  is the same 0.75 V. The value is very likely right and the evidence pointed at a condition
  the circuit is not in. Cost if wrong: a later reader checking the citation lands in the
  split-supply table. The implementer is re-reading §6.5 p. 7 and reporting the exact cells;
  the document wins if a value moves.
- **`vicrBelowTop` verified by me and correct**: the §6.3 VI row reading `VDD−` to `VDD+ −1.5`
  is on p. 5 for all four temperature grades. No change.
- Also verified first-hand, against the extracted page text: the 2N3904's hFE and VBE(sat) rows
  are on p. 2 as cited, and the 1N4148's VF and IR rows are on p. 2 as cited.
- `Task 4: fix round 2/5 (1 addressed, 0 open — both op-amp output-swing citations repointed from
  SLOS190H §6.6 (VDD± = ±5 V, p. 8) to §6.5 (VDD = 5 V, p. 7) with the §6.5 parameter names;
  commit e979c120)`. The implementer reported the cells it read: **VOH at IOH = −1 mA, MIN
  4.25 V / TYP 4.65 V at TA = 25 °C and MIN 4.25 V over Full Range; VOL at IOL = 500 µA with
  VIC = 2.5 V, TYP 0.09 V / MAX 0.15 V at 25 °C and MAX 0.15 V over Full Range.** **Both agree
  with my own independent extraction of p. 7**, which is the check that matters here, and
  neither value nor any assertion moved. The supply-range figures additionally now state the
  cell read and the arithmetic applied to it (2 × 2.2 = 4.4 V, 2 × 8 = 16 V), which is the
  distinction between a transcribed figure and a derived one; §6.5's supply-rejection test
  range is cited as a cross-check on 4.4 V. Scoped re-review dispatched on the cheapest tier,
  since the diff is citation strings with no numeric movement.
- Task 4 round-2 re-review (haiku, `a97cb888bc017c8de`): **all addressed, no new issues.** It
  confirmed the diff is one file and four changed lines, that no test file and no numeric
  literal moved, that the §6.6 clause reads as a cross-check rather than as the source, and
  that the commit message carries no AI attribution.
  **It then raised a note worth more than the diff: two figures inside the NEW source strings
  were not in the implementer's confirmed-cell list** — §6.5's supply-rejection test range, and
  the §6.6 "same 4.25 V / 0.15 V" cross-check. A citation that cites an unverified figure is
  the defect this plan keeps finding, one level down. **I checked both against the extracted
  text:** §6.5 p. 7's kSVR row does read "VDD = 4.4 V to 16 V", and §6.6 p. 8 gives VOM+ 4.25 V
  at IO = −1 mA and VOM− −4.85 V at IO = 500 µA, both at 25 °C and over Full Range — so 0.15 V
  above the negative rail. Every figure in those strings is now verified. As a bonus
  corroboration of the doubling arithmetic, §6.6's own kSVR row reads "VDD+ = 2.2 V to ±8 V"
  against §6.5's "4.4 V to 16 V".
- `Task 4: complete (commits 55186bde..e979c120, 2 fix rounds, re-review clean, 3 minors parked)`

- Task 5 dispatched (sonnet), BASE `e979c120`, brief `task-5-brief.md`, report
  `task-5-report.md`.
- **Ruling (Task 5, mid-flight, correcting my own dispatch): the R9 base-drive table stays on
  `hfeMinAt100uA` (40) at every R9 value, and `hfeMinAt1mA` becomes the cross-check.** My
  dispatch told the implementer to use "whichever hFE figure the current at that R9 actually
  calls for", which contradicts the brief's four tabulated ratios. I recomputed all eight cases
  by hand: the brief's **14.8x / 5.8x / 2.7x / 1.8x** are hFE 40 throughout (470 Ω draws
  1.7730 mA, needs 44.3 µA, against 256.67 µA available = 5.79x; 220 Ω = 2.71x; 150 Ω = 1.85x),
  and the applicable-row reading with hFE 70 would give **10.1x / 4.7x / 3.2x**. The brief is
  right because understating hFE overstates the base current needed — it errs toward refusing a
  circuit that works rather than passing one that does not. The cross-check assertion gives
  `hfeMinAt1mA` a genuine reader and shows the conclusion survives either reading, so the
  1.8x worst case is a floor and not an estimate. Cost if wrong: none to the circuit; the test
  would merely be more conservative than the part.
- Also verified by hand before dispatching, so the report can be adjudicated quickly: the
  summer is V × (2/R)/(2/R + 1/R11) = V/6 at nominal → **0.83333**; at the worst corner
  (R6, R7 at 95K and R11 at 10.5K) the ratio is 0.1810345 → **0.95043**, so the brief's
  0.9504 is right and my first pass at it (0.875, from forgetting the tolerance legs) was
  wrong. Demand 2.45043, margin against pin 6's 2.4920 V is **41.6 mV**; at a 5.5 V rail the
  demand is 2.49569 and the margin is **−3.7 mV**, matching the brief's "short by about
  3.7 mV". Floor 1200 × 0.99 = 1188 Ω. Base drive (5 − 0.75 − 0.85 − 0.83333)/10K = 256.67 µA.
- Task 5 reported DONE_WITH_CONCERNS: commit `5f98be94`, 20 tests / 101 expects passing,
  typecheck clean. It flagged that the brief's RANGE-travel figures were computed at a rounded
  pin-6 voltage of 2.5 V and kept its own, recomputed at the reader's 2.4920 V: equivalent
  resistance 3334/5771/9151/26990 Ω against the brief's 3344/5787/9175/27027, and three delays
  moved. **Accepted — the computation wins, and I verified the first row by hand**
  (0.83333/1200 + 2.4920/47000 = 7.4746e-4 A; 2.4920/7.4746e-4 = 3333.6 Ω, where the brief's
  3344 is what you get with 2.5 V on both sides).
- **Ruling: three refusal functions and a throwing `controlVolts` stand** although the brief's
  Produces block omitted them, because the brief's own tests demanded them — the same defect
  Task 4's brief had, same resolution. Deleting a component from the network in memory for the
  clamp-removed test is right; no removal probe added for one test.
- **Ruling (Important, fix round 1): the 9.2 kΩ figure was transcribed into a test, and the
  plan had the boundary's direction INVERTED.** Both found by reading `DATASHEET.md:370-390`
  to adjudicate a figure the implementer could not reproduce.
  - The figure is stated at `DATASHEET.md:384` **in the same sentence as the 1 KΩ that
    `noteFiveFloorOhms()` already reads**, so it reaches the test through the one reader like
    every other PT2399 figure. `recommendedMinOhms()` added, named for the side it bounds.
  - **Direction:** recommended conditions cap fck at 5 MHz, which is Table 1's R = 9.2K row, so
    everything FASTER is outside them (`:377-379`). Lower resistance, faster clock. Equivalent
    resistance rises with `rangeFraction`, so **R ≥ 9.2K is inside recommended conditions and
    it is the BOTTOM eighth of RANGE's travel that pushes the chip past its recommended clock
    ceiling** — the plan's comment said the opposite, and the test written from it inherited
    the inversion. Cost if wrong: the bench document would tell the owner the wrong end of his
    own knob is the risky one.
- **The plan's "about 2.0x and not 2.95x" is STRUCK, not corrected** (commit `381fb4b0`): the
  2.95x it was denying is what reproduces (2.93–2.94 from the network), and the 2.0x it
  asserted instead cannot be derived from any quantity in the model. What replaces it is a
  comparison between two computed quantities — the sweep's reach against R_sense's own ratio,
  8.1x against 17.7x — which is what D2 and R10 cost and cannot go stale. The implementer had
  already written it that way unprompted.
- `Task 5: fix round 1/5 (2 addressed, 0 open — commit 65d7b6e3; `recommendedMinOhms()` added
  to the reader with a value test and an anchor-removed refusal test, the 9200 literal gone,
  the comment and test name rewritten with the direction right, and two new assertions that
  equivalent resistance is below the minimum at rangeFraction 0 and above it at 1;
  28 pass / 0 fail across both files, typecheck clean)`
- **Branch pushed through `381fb4b0`** — 16 commits that existed only in this worktree are now
  on `origin/feature/pt2399-core`. The plan's work had not been pushed since `7330d18c`.
- Task 5 task review dispatched (sonnet, `a9af07ad30872e83e`) over the full range
  `e979c120..381fb4b0`, which is the implementer's two commits plus my plan correction. Its
  first instruction is to recompute the figures, because this plan has now shipped four wrong
  ones and every one was caught by someone redoing the arithmetic.
- Task 5 review (sonnet, `a9af07ad30872e83e`): **Approved, no Critical and no Important.** It
  **recomputed twenty-two figures independently from the network and the brief's formulas and
  every one agreed** — V_ctrl at both corners, the demand and margin, the R11 = 12K and 5.5 V
  failure cases, the 1188 Ω floor, the base drive, all four hFE-40 ratios and all three
  hFE-70 cross-checks, the R8 = 220K failure, V_CE at 0.5416 V, all four equivalent
  resistances, the 0.131 crossing, top/boundary at 2.934, the 8.09x against 17.67x reach, the
  D2 leak ratio, and both common-mode checks. It confirmed the refusals assert message text on
  mutated networks and that the five Task 4 figures each have a real reader at a named line.
  One ⚠️: it could not verify `delayMillisecondsFor` from the diff and took the delay figures
  and `pin6Volts()` as given — acceptable, since Task 1's own tests cover that reader and I
  verified `pin6Volts()` at 2.4920 V over 19 rows during Task 1.
- **Ruling (re-rated to Important, plan-mandated, fix round 2): the RANGE-travel test could not
  fail, and the plan prescribed it.** `collectorEmitterVolts` and `pinSixDemandVolts` read
  neither R9 nor the range fraction, so evaluating them at fraction 0 and 1 is the same call
  twice; the test would pass with the sink disconnected. The reviewer filed it Minor. I am
  re-rating it because it is **the third test in this plan that could not fail** — two
  identical capacitor specs compared with a deep equality, a resistor spec distinguished only
  by an unverified MPN, and this — and the first two were ruled Important. Consistency is the
  whole value of a severity scale.
  **The instruction's opening clause is true and is the point:** V_CE = V6 − V_F − V_ctrl, and
  not one of those terms involves R9 or RV7, so no position of the RANGE knob can pull Q1 out
  of its active region because the knob is not in that loop. That independence is a fact to
  state in a comment — a stronger statement than the inequality — and what the test asserts
  instead is what varies and could fail: `sinkMilliamps` moving in the right direction across
  the sweep, and the base drive clearing at both ends. Plan corrected in place, with the wrong
  instruction left visible beside the right one (commit `21d937f2`, pushed).
- Four other minors sent with it, all cheap and all the same family: a refusal hardcoding
  "10K" in prose, a leakage assertion comparing two transcribed constants rather than the
  circuit, a message paraphrasing note 5's "below" as "at or under" where the code deliberately
  refuses at equality too, and a duplicated K/M multiplier parse in the reader. Plus one the
  reviewer called fragile rather than wrong: the R9 = 150 Ω ratio computes 1.848 and passes
  `toBeCloseTo(1.8, 1)` with 0.002 to spare, which will fail on an unrelated change and send
  someone hunting.
- Process note against myself, carried forward: I asked for the actual command output in this
  fix report. Round 1's report cited the commit's run instead of showing it, which is the same
  gap the Task 3 re-reviewer caught, so it is a habit rather than an incident.
- `Task 5: fix round 2/5 (5 addressed, 2 reopened — commit a1903a04; 28 pass / 0 fail /
  131 expects with the output pasted, typecheck clean)`
- Task 5 round-2 re-review (sonnet, `a8bedd5cf715d9787`): **findings remain, and the finding is
  that the fix reproduced the defect in a new costume.** I asked it to say, for each new
  assertion, what change would make it fail. Two cannot fail at all, and I checked its algebra:
  - **`fast / slow` of the sink against `R_sense(1) / R_sense(0)` is an identity.**
    `sinkMilliamps` is `V_ctrl / senseOhms`, so V_ctrl cancels and the equality holds whatever
    the summer, the clamp, R8 or the rail do. It is a wiring check on the helper. Replaced with
    the two absolute currents — 0.83333 V over 1200 Ω and over 21200 Ω — which fail if R6, R7,
    R11, R9 or RV7 moves, i.e. exactly the right set.
  - **`hotRatio < fault / leak / 100` simplifies to `hot / leak > 100`**: the computed `fault`
    term cancels, leaving two `datasheet.ts` constants compared with each other. The temperature
    point now asserts `fault / hot` ≈ 5.4, one side computed and one transcribed.
  - **This is the fourth and fifth unfalsifiable assertion in this plan**, and the first two
    found inside a fix for an unfalsifiable assertion. The pattern is worth naming for the
    final review: when a test is replaced, the replacement needs the same question asked of it.
  - It also found a new issue its own round introduced — a parenthetical inserted mid-sentence
    in the floor refusal, which now breaks the sentence and states the same thing twice — and,
    out of scope, a test title still hardcoding "past 10K" after the code stopped doing so.
- **Two rulings against the re-review, recorded so they are not re-raised:** `needed(0) >
  needed(1)` is `slow < fast` divided by a constant and adds no evidence, but it is the
  statement a reader looks for in a base-drive test, so it stays with a comment saying it
  follows from the sink falling; and `assertBaseDriveClears` repeating the fraction-0 check is
  coverage of the guard rather than duplication of the assertion, at a different corner with a
  different hFE figure.
- Hold figures verified by me before dispatching Task 6, on a 1 M / 2.2 µF constant:
  **SHORTEST τ = 1.8810 s, hold 762.68 ms; NOMINAL τ = 2.2000 s, 1123.82 ms; LONGEST
  τ = 2.5410 s, 4780.57 ms**; C11 at 1 µF at the shortest corner holds **346.7 ms**, under the
  400 ms reset; ElectroSmash's 100K × 1 µF gives **51.1 ms at a 3.0 V threshold and 183.3 ms at
  0.8 V**, both under 400 ms. Every one of the brief's figures reproduces. Computed with a
  script rather than by eye, after my own mental arithmetic slipped twice on the same figure.
- `Task 5: fix round 3/5 (4 addressed, 0 open — commit ca73bc98; the sink identity replaced by
  absolute currents of 0.6944 mA and 0.0393 mA, the tautological leakage bound replaced by the
  computed fault current against the transcribed hot leak at 5.4, the floor refusal made
  grammatical, the R11 test retitled; 28 pass / 0 fail / 132 expects, output pasted, typecheck
  clean)`
- Round-3 re-review (haiku, `ad80cc8ab2dfa7fef`): **all addressed, nothing blocking.** It
  confirmed no ratio of sink currents survives anywhere in the file, that `senseOhms` is still
  used elsewhere so no import broke, and quoted the floor refusal's full text so the sentence
  could be read. It noted the equality rule is still stated twice — once as "not above" and
  once as the deliberate-refusal sentence that gives the reason — and called that defensible.
  I agree: the second occurrence carries the why, which this project requires.
- **Ruling (parked Minor, for the final review's fix wave): the reach inequality at
  `vco-current-drive-budget.test.ts:261` is weak but not vacuous, and I did the algebra rather
  than guess.** It asserts `reach < senseOhms(1)/senseOhms(0)` where
  `reach = equivalentOhms(1)/equivalentOhms(0)`. Writing a = V/Rs0, b = V/Rs1, c = pin6/R10,
  the assertion is `(a+c)/(b+c) < a/b`, which reduces to `bc < ac`, i.e. to `Rs1 > Rs0` — so
  **V_ctrl cancels and the inequality holds for any positive R10 and any V_ctrl.** It is a
  property of the formula's shape (a fixed parallel leg always compresses a ratio) rather than
  of these values. It is NOT vacuous: removing R10 sets c = 0 and turns it into an equality,
  which fails, and miswiring RV7 fails it too. **What it does not pin is the magnitude** — the
  8.09x against 17.67x that is the whole point of the test, and the figure the plan cites as
  what D2 and R10 cost. The fix is one added assertion on the absolute reach.
  **Parked rather than sent as round 4 because Task 6's implementer is running and a concurrent
  `git commit` in the same worktree can collide on the index lock** — the files do not overlap,
  but the index does. Named in the final-review attention list.
- `Task 5: complete (commits 5f98be94..ca73bc98, 3 fix rounds, re-review clean, 1 parked)`

- Task 6 reported DONE_WITH_CONCERNS: commit `c246ef14`, hold test 14 pass / 0 fail / 60
  expects, 47 pass across the three drive test files, typecheck clean. **It refuted one plan
  claim and three plan figures, and it was right on all four — I verified each myself with a
  script.**
- **Ruling: the plan's "no value fixes that" claim is FALSE and struck, not softened.** C11 at
  4.7 µF gives τ = 4.0185 s at the shortest corner and a gate peak of **3.545 V** against the
  3.0 V threshold, so it DOES hold through a 2 s rise. What is true is narrower: for any FIXED
  set of values a slow enough rise defeats the hold, because the peak goes as V·τ/T_r once
  T_r exceeds τ, hence to zero. Raising C11 buys rise-time tolerance and pays in hold length —
  the delay stays shunted longer after power-on — so it is **a trade for the owner, not a fix
  to apply**, and the permitted-power-on condition in the bench document is the cheaper answer.
- **The ramp figures were 3.493 V and 463 ms; they are 3.490378 V and 461.638 ms.** And the
  463 is worth keeping on the record because **it was not bad arithmetic: it is exactly what a
  forward-Euler integration of the same model gives at a 1 ms step** — 463.000 ms, converging
  to 461.900 at 0.1 ms, 461.670 at 10 µs and 461.638 at 1 µs. The plan reported a
  discretisation artifact to four significant figures, which is the shape of error that looks
  most like a measurement. **A figure needs its method stated, not only its value** — a new
  instance of the governing rule, and the sharpest one this plan has produced.
- **The modulation ratio's low end was 8.4:1 and is 14.098:1**; the high end's 1.7414:1 was
  right. Both reproduce under the definition the bench document now states and attributes:
  total pin-6 current at the controls' maximum over the current with the sink off,
  `(sinkMilliamps + pin6Volts/R10) / (pin6Volts/R10)`. Verified: fixed leg 53.021 µA, sink at
  RANGE down 694.44 µA → 14.098; at RANGE up 39.308 µA → 1.7414.
  **Probable origin of the 8.4, recorded as inference and NOT as fact:** it comes out near
  8.5:1 with R10 at 27K and an exact 8.4 needs 26.6K, so it most likely predates R10 becoming
  47K and was carried forward unrecomputed. No earlier revision was consulted.
- Plan corrected and pushed (`8f6e4d18`), all four items, with the struck claim left visible
  beside the true one and the Euler diagnosis recorded.
- Task 6 review dispatched (sonnet, `ae8a6e420b23d5ca0`) over `ca73bc98..8f6e4d18`. Its
  highest-yield instruction is the falsifiability sweep — five unfalsifiable assertions so far,
  two of them inside a fix for the first — and the second is to read `BENCH.md` as the person
  at the bench would, checking that no sentence hands the builder a verdict.
- Task 6 review (sonnet, `ae8a6e420b23d5ca0`): **Approved, no Critical and no Important.** It
  recomputed the 1 µF, ElectroSmash and summing-node figures by hand (346.7 ms, 51.1 and
  183.3 ms, 8333 Ω) and they check out; confirmed all five Produces items, the three corners'
  values, the ramp model's algebra and its edge cases (a peak exactly at the threshold returns
  0 continuously, `!(riseSeconds > 0)` catches NaN as well as zero and negatives); confirmed
  `permittedRiseSeconds` resolves from `import.meta.dir` with a test that chdir's to a tmpdir
  to prove it; and confirmed `withCapacitance` mirrors `withResistance` without mutating.
  **It also read BENCH.md as a document and found no sentence that hands the builder a
  verdict** — the opening disclaims any pass/fail criterion, step 4 ends "The reading is
  yours", every figure to compare against is attributed to the function that computes it, and
  every table cell is empty.
- **Ruling (re-rated to Important, fix round 1): the "conservative in the safe direction"
  claim in `hold.ts:43-46` rests on an unsourced figure.** The reviewer filed it Minor. The
  comment says Q2 is asked for about 100 µA and passes it well below threshold; **the first
  half is derivable and the second is a physical claim with no citation**, and `datasheet.ts`
  carries only the two gate thresholds, which say when Q2 is on or off and nothing about how
  hard it conducts. Split: the 100 µA is the summer's short-circuit current, `V/R6 + V/R7` =
  2 × 5 V / 100 kΩ, so it is computed and asserted rather than asserted in prose; the
  conduction claim either gets the 2N7000's on-state drain-current row in `fig()` form with
  its page and condition, or is dropped. **A softened guess is still a guess** — this project
  refuses rather than hedges. Cost if wrong: a conservatism claim nobody can check.
- Six smaller items sent with it, five of them the same families this plan keeps producing: a
  `cornerHz` assertion where the node resistance cancels so it restates the line above it
  (**the sixth unfalsifiable assertion**), a header comment still quoting the 463 ms that this
  very commit corrected to 461.6, a reshaped-sentinel test a wrong regex would still satisfy,
  an unremoved `mkdtempSync` directory, a bench claim about being "clear of every floor" that
  the document gives no figure to check, and a step telling the builder to record the clock
  without saying where or with what.
- **Three rulings against the review, recorded so they are not re-raised:** `vccRecommended`
  being absent from the hold test is drift and not a gap, since the budget test backs the rail
  claim and a second reader of one figure buys nothing; the corner-field assertions stay as
  source-pinning, with a comment saying that is what they are, because a typo against
  `vgsThresholdMax` fails them and the ordering assertions beside them carry the behaviour; and
  the two bench sentences stating analysis outcomes stay, because the power-on table records
  the rail rise time and SUM release that would contradict them, and both are attributed.
- `Task 6: fix round 1/5 (7 addressed, 1 reopened — commit 5007af37; 48 pass / 0 fail / 249
  expects across the three drive test files, typecheck clean)`. The implementer took the
  drop-the-claim option on the Important finding because it had not read an on-state row, and
  **flagged that Task 4's `datasheet.ts` carries the same unsourced wording** while correctly
  declining to touch another task's file.
- **Ruling (fix round 2, reversing half my own instruction): the conservatism claim is
  PROVABLE from a figure already transcribed, and is restored.** `datasheet.ts` already cites
  the gate threshold as *"VGS(th) min at VDS = VGS, ID = 1.0 mA"* — **the threshold is
  specified AT a drain current of 1.0 mA.** That is not an extra claim about conduction; it is
  the condition defining the 0.8 V and 3.0 V bounds. So at the instant the decaying gate
  reaches the worst-case 3.0 V threshold, the part is passing 1.0 mA by the definition of the
  figure, against the summer's **100 µA** demand — **a factor of ten.** The modelled release
  point is therefore conservative: the shunt still sinks ten times the circuit's demand at
  that instant and holds the node down slightly longer than the model says. Both sides of that
  ratio can move, so it is asserted rather than written in prose.
  **I had offered only "cite a new row or drop the clause" and both were wrong** — the source
  was in the figure's own test condition, which is the kind of thing a citation is FOR. Worth
  recording as a controller error: when a claim looks unsourced, check whether an existing
  figure's stated CONDITION already carries it before asking for a new transcription.
- I looked up the on-state rows while adjudicating and **ruled against adding them**: the part
  specifies `Id(on)` at 75 mA minimum and `rDS(on)` at 6 Ω maximum, both at V_GS = 4.5 V, and
  neither is needed once the threshold's own condition carries the argument. A figure nothing
  consumes does not get declared.
- The duplicate clause in Task 4's `datasheet.ts` is authorised for this one edit, replaced by
  a pointer to where the reasoning now lives rather than the argument restated in two files.
- Third instance of the fix-report gap, now a standing instruction rather than a note: the
  report had not been updated since the first commit, so two rounds existed only in commit
  messages.
- **Ruling (accepting a correction to my own round-2 instruction): the factor of ten is
  established at the datasheet's TEST CONDITION, not at Q2's operating point, and the strong
  conservatism claim is NOT established.** The implementer restored the derivation as asked and
  then found the limit: the 1.0 mA is specified at `VDS = VGS`, about 3 V for the
  max-threshold part, whereas **Q2 holding the summing node down sits at a drain-source voltage
  well under a volt, where the datasheet states no current at all.** A MOSFET's drain current
  in the ohmic region scales with V_DS, so 1 mA at V_DS = 3 V implies nothing about 1 mA at
  V_DS = 50 mV. It wrote the limit into the code and test comments instead of claiming
  conservatism outright, which is the correct outcome under this project's refuse-rather-than-
  guess rule. A rigorous statement at the release point needs a low-`VDS` row the part does not
  publish.
  **Note on what the right argument would have been:** the release point's real question is not
  current capability but whether `rDS(on)` against the summer's 50 kΩ source resistance keeps
  the node near ground — at 100 µA through even a few hundred ohms the node sits tens of
  millivolts up, three orders below the ~0.95 V the sink needs to see. But `rDS(on)` is
  specified only at V_GS of 4.5 V and 10 V, not at the 3.0 V worst-case threshold, so **that
  route is not available from this datasheet either.** The honest position is the one taken.
  Cost if wrong: none — the claim is weaker than reality, not stronger.
- **And the gap this leaves is already covered by a measurement, which is why it needs no owner
  question.** `docs/vco-current-drive/BENCH.md:102-103` instructs probing SUM at U2 pin 3,
  Q2's drain, switching the rail on, and recording how long SUM stays held at ground with the
  rail's rise time beside it; the power-on table at `:136` has the columns. **The release point
  is where the model is weakest and it is the one thing the procedure measures directly.**
- Task 6 rounds 1 and 2 re-review dispatched (sonnet, `a6902b71247c86822`) over
  `8f6e4d18..b5d1b01d`, told to check hardest that the comments state the limit rather than
  smuggling the strong claim back in, and that the new ratio test compares two quantities that
  can move independently rather than a seventh algebraic restatement.
- Task 7's brief cut (83 lines).
- `Task 6: fix round 2/5 (3 addressed, 4 residues — commit b5d1b01d; 48 pass / 0 fail / 250
  expects, typecheck clean)`
- Rounds 1-2 re-review (sonnet, `a6902b71247c86822`): all findings addressed, four residues,
  none blocking. **It confirmed the ratio test is genuinely falsifiable** — a transcribed
  numerator against a denominator computed from the network's R6, R7 and the supply figure, so
  the inputs move independently; it fails if any of the four changes. And it read the
  qualification's wording closely and judged it honest rather than smuggled, quoting the text:
  the limit is in the heading's second clause, in the body's *"not established by this
  figure"*, and in the test comment.
- `Task 6: fix round 3/5 dispatched` — four residues:
  - a stale "463 ms" at `:100`, **nine lines from the correction that names 463 as wrong**;
  - **the seventh unfalsifiable assertion in this plan, and the second found inside a fix for
    an earlier one**: the "halved" case mutates R6 with `withResistance`, reads it back with
    `ohmsOf`, and recomputes from what it just wrote, so it proves only that the two probes
    round-trip. Deleted rather than repaired — the assertion above it already makes the point
    against the real network, and one honest assertion beats two.
  - the `datasheet.ts` pointer comment repeating "err in the safe direction" without the
    limit, so a reader of that file alone gets the strong phrase and none of the qualification
    the last two rounds were about. A pointer's job is to route, not to assert.
  - `BENCH.md:78`'s "clear of every floor in play" still unquantified beside the now-stated
    21.2K, so the claim cannot be checked from the page.
- **Ruling against the re-review on one point:** it noted `hold.ts`'s heading leads with "WHY
  THE RELEASE POINT ERRS TOWARD A LONGER HOLD" before "AND WHERE THAT ARGUMENT STOPS", and said
  plainly it does not read as smuggling. Left alone — the limit appears in the heading, the body
  and the test comment, and tightening prose three readers have called honest is over-fitting.
- `Task 6: fix round 3/5 (4 addressed, 0 open — commit edbda675; 48 pass / 0 fail / 249
  expects, typecheck clean)`
- Round-3 re-review (haiku, `aa968f99ccbee59ef`): **PASS, all four fixed, nothing else touched.**
  It checked the deletion rather than taking it on trust — **the expect count went 53 to 52,
  matching a single removed assertion**, no replacement was added, and `withResistance` is
  still imported and used at `:80`, so no dead import was left behind. It confirmed the only
  surviving "463" hits are the two lines that record 463 as the plan's wrong value, and it
  quoted both new passages: the `datasheet.ts` pointer now routes without asserting a
  conclusion, and `BENCH.md` names `noteFiveFloorOhms()` and `recommendedMinOhms()` as the
  resistances to compare 21.2K against, restating neither, with the 1188 Ω attributed to
  `floorOhmsWorstCase` because the builder needs that one at the bench.
- `Task 6: complete (commits c246ef14..edbda675, 3 fix rounds, re-review clean)`
- Branch pushed through `edbda675`.

- Task 7 dispatched (sonnet), BASE `edbda675`, brief `task-7-brief.md`, report
  `task-7-report.md`. Agent `ad9c4676dba7f541c`. **All three circuits' port names verified by
  me on disk before dispatching**, since the whole task is bindings: the LFO has `cv_out`,
  `vcc`, `gnd` (`cmos-chaos-lfo.ts:208`); the drive has `cv_in`, `vco_drive`, `vcc`, `gnd`; and
  `circuits/pt2399-core/pt2399-core.ts:205-209` has `vcc`, `gnd`, `vco`, `output`, `input` —
  the brief's bindings match all three. `prefixedName` is exported from `lib/model/index.ts`.
  Carried into the dispatch: that the rig declares no component of its own; that `include()`
  refuses a network already holding blocks, which is why all three go in flat, and that the
  refusal test must assert the message `lib/model/include.ts` really carries rather than an
  assumed one; the four specific assertions that must be exact rather than merely non-empty;
  and **that its `bun run check` gate means "nothing failing except the pre-existing
  `h7_seed_bench:Junction_`"**, with the instruction not to report the suite as green.
- Task 7 reported DONE_WITH_CONCERNS: commit `23f73780`, rig test 8/8, typecheck clean, **and
  `bun run check` reporting 5191 pass / 29 fail, so the gate I set was NOT met.** It refused to
  call the 29 pre-existing without having run a baseline, named the one plausible cause it saw
  (a krt engine mismatch suggesting `make krt-preflight`), and said plainly that calling them
  pre-existing would be an inference. **That is the right place for an implementer to stop**,
  and it is the behaviour the "a skipped check must never look like a passing one" rule is for.
- **Ruling (Important, fix round 1): the mkdtemp failure IS this plan's, in two of its files,
  and one of them leaks a directory on every run of the suite.** The convention at
  `tests/stripboard/temp-scratch.test.ts:208-225` counts every `mkdtempSync(` occurrence, then
  matches only the form `const NAME = fs.mkdtempSync(`, reporting the difference as "unnamed
  site(s)". Both of this plan's files import `mkdtempSync` bare from `node:fs`, so neither
  matches:
  - `tests/circuits/pt2399-datasheet.test.ts:52` calls it **inline inside a `path.join(...)`**,
    so the path is never held in a variable and **nothing removes it** — a real leak, not just
    a convention miss. **It came in with Task 1 and six reviews passed over it.**
  - `tests/circuits/vco-current-drive-hold.test.ts:168` holds it in `const dir` and does remove
    it in the `finally` added in round 3, so it leaks nothing and fails only the static form.
  Fixed with the repository's sanctioned helper rather than by satisfying the regex:
  `freshTempScratch` (`tests/support/temp-scratch.ts:55`) with `cleanUpTempScratch` (`:102`),
  which registers the directory and removes it, **so the `mkdtempSync` call leaves both files
  entirely and the static check has nothing to count.** Task 1's file authorised for this fix
  only. Cost if wrong: none; the helper is the convention's own mechanism.
  **THE PROCESS LESSON, which is the reason Task 7's gate is the whole suite: nothing in this
  plan ran `bun run check` until now.** Every task ran its own files, every review read its own
  diff, and a repo-wide convention test that names the offending file by path sat failing
  through six tasks. A per-task gate cannot see a repo-wide invariant.
- **Ruling: Task 7's VCO test asserting FOUR pins rather than the brief's three is correct and
  stays.** The core's header J1 pin 3 sits on that net too — it is what brings pin 6 out to the
  drive — and the brief missed it. The plan is corrected, not the test, and the test's comment
  now names J1 pin 3 so the fourth member reads as expected rather than as a surprise.
- **Baseline run launched detached** (`nohup`, pid 61977) in a separate worktree at `7330d18c`,
  the plan-document commit before any code task, logging to
  `/private/tmp/claude-501/s/033689413881/scratchpad/baseline-check.log`. **Establishing whether
  the other 27 failures pre-date this plan is the controller's job, not the implementer's** —
  it had no way to run a baseline without disturbing the shared worktree.
- `Task 7: fix round 1/5 (2 addressed — commit 042176fe; temp-scratch convention test 13 pass /
  0 fail, the three touched circuit test files 31 pass / 0 fail, typecheck clean)`. Both files
  now go through `freshTempScratch` with `afterAll(cleanUpTempScratch)` and the `mkdtempSync`
  calls and imports are gone from both, which is the condition the static check counts.
- **First baseline attempt failed and the failure is worth recording, because it would have
  produced a false answer rather than no answer.** `bun run check` runs `typecheck` first, and
  a freshly added `git worktree` has no `node_modules`, so `tsc` was not on the path and the
  run died at exit 127 **before executing a single test**. Had I read only the exit code I
  would have concluded the baseline was catastrophically broken and drawn the opposite
  inference about the 29 failures. Relaunched with the main worktree's `node_modules`
  symlinked and with `bun test` directly rather than through `check`, logging to
  `baseline-check2.log`.
- Task 7 round-1 re-review dispatched (haiku, `afaec1004a40f58f4`), told to grep the two files'
  after-state for any surviving `mkdtempSync` (the actual condition the static check counts),
  to say what now removes the datasheet test's directory since that was the leak, and to
  re-run the convention test itself, which is fast and is the whole point of the fix.
- **Ruling: the 27 group-3 failures are a PRE-EXISTING LOCAL TOOLCHAIN MISMATCH, not this
  plan's, and the evidence is decisive without the baseline run.** Two independent checks:
  - **This plan's entire footprint outside its own directories is `git diff --numstat
    7330d18c..HEAD -- lib/ tools/ Makefile package.json` = `1 0 lib/model/index.ts` and
    `33 0 lib/model/read.ts`. Thirty-four lines ADDED, zero modified, zero deleted**, and
    nothing at all under `tools/`, the `Makefile` or `package.json`. An additive export plus a
    new file cannot break 27 PCB and seed-board tests; a name collision in `index.ts` would
    have failed typecheck, which is clean, and would have broken far more than 27.
  - **I ran one of the failures directly and read its message.** `build/krt/invocations.json`
    was recorded against engine `749cfa8333765288a807f825064b68015fd10ea9+route-finalize-strap-floor.patch@sha256:68c8a28d…`
    while the engine built at `.tools/krt` is the bare `749cfa8333765288a807f825064b68015fd10ea9`
    **without that patch**. The refusal names its own remedy: `make krt-preflight`. The
    veroroute suites fail the same way, on a binary that is a build artifact rather than source.
- **NOT running `make krt-preflight`.** It is an environment repair that may rewrite committed
  invocation records, it is outside this plan's scope, and it is the owner's call — exactly the
  class of side effect that stops an execution rather than being decided inside one. **Reported
  to him instead.**
- Baseline worktree and its run stopped and removed: the comparison was confounded anyway, since
  a fresh worktree has neither `.tools/krt` nor the built veroroute binary, so it would have
  produced MORE failures than the main tree and invited the wrong inference in the other
  direction. The footprint diff and the read refusal are better evidence than a count.
- **So Task 7's gate is met in substance**: nothing fails that this plan caused. The literal
  gate I wrote — "nothing except `h7_seed_bench:Junction_`" — was wrong, because I set it from
  a footprint sweep I had verified in isolation without knowing the local krt engine was also
  out of step. The honest statement of the suite's state is **28 failures, none of them this
  plan's: one footprint-sweep artifact and 27 from an un-preflighted router engine.**
- **CORRECTION, against myself: I had the direction of the krt staleness backwards, and the
  remedy I was about to ask the owner to approve would have DESTROYED a correct committed
  record.** I told him `make krt-preflight` "may rewrite committed invocation records" and asked
  whether to run it. Checking before asking him to decide:
  - `krt.pin` names `patch tools/krt/patches/route-finalize-strap-floor.patch`, so **the patched
    engine is the pinned engine** — the patch is part of the specification, not a local deviation.
  - That patch landed in `cb1af90d` at 2026-12-09 21:09, and `build/krt/invocations.json` was
    re-proved against the patched engine 24 minutes later in **`3a9969e3`, "krt: invocation
    record re-proved on the patched engine"**.
  - `.tools/krt` on disk was built **Nov 13**, a month before the patch existed.
  **So the committed record is correct and current; the stale side is my local binary.** Running
  `krt-preflight` would have re-recorded against the unpatched engine and quietly reverted
  `3a9969e3` — a tracked file, since `git ls-files` confirms `build/krt/invocations.json` is
  committed. The refusal message's own suggested remedy is the WRONG one in this state, which is
  the governance rule about mechanism versus criterion exactly: **the criterion is "the record
  and the engine agree"; `krt-preflight` is one mechanism for that and it satisfies the criterion
  from the wrong end.**
  Correct action, and it needs no owner decision because it touches nothing tracked: `make krt`,
  which rebuilds the engine from the pin and applies the committed patch. Launched detached.
  **The lesson, and it is the same one as the 463 ms and the 2N7000 threshold: I nearly spent the
  owner's attention on a question whose answer was in the repository**, four commands away — the
  pin, two `git log` dates and one `git ls-files`. "Search for whether this repository already
  answers it" applies to a permission question as much as to a technical one.
- **Engine rebuilt and the identity now matches the committed record exactly**:
  `749cfa8333765288a807f825064b68015fd10ea9+route-finalize-strap-floor.patch@sha256:68c8a28df6e94afc254a432e685058ce45d3d1ffa8952c716507a9bc07b9158e`,
  which is the string `build/krt/invocations.json` was recorded against. Nothing tracked was
  touched; the stale binary was replaced, not the record. Full `bun run check` relaunched to
  confirm the 27 clear and to see what, if anything, is left besides the footprint-sweep artifact.
- **Task 7's TASK REVIEW was still outstanding** — the fix round came from the implementer's own
  reported concerns and from my investigation, not from a reviewer, so the spec-compliance and
  quality gate had never run. Caught by grepping the ledger rather than by recollection, which is
  the ledger earning its keep: the scoped re-review passing round 1 reads, from a distance, like
  the task having been reviewed. **A fix-round re-review is not a task review.**
  Dispatched (sonnet, `ae58001083d38e8b1`) over the FULL range `edbda675..042176fe`, both
  commits, with the review package at `review-edbda675..042176fe.diff`. Told to ask of every test
  "what single edit to the non-test source turns this green test red?" and to name the edit or
  report that none exists — the seven unfalsifiable assertions this plan has already produced
  make that the question most likely to find the eighth. Also told the plan's own prefixing and
  internal-net claims may be asserted for a couple of names rather than checked.
- **Task 7 task review: spec ✅, quality approved, 0 Critical / 1 Important / 3 Minor.** I verified
  all four findings against the files myself, which was necessary: **the reviewer's line numbers
  were wrong** — it cited `rig-pt2399-core.test.ts:220-222`, `:249-254` and `:194-199` in a file
  that is **150 lines long**, and `rig-pt2399-core.ts:66-67` in a file of 49. The substance of
  every finding checks out at the real lines (`:86-87`, `:112-119`, `:59`, and `.port` at `:44-47`).
  **Lesson: a finding's citation and its substance fail independently, and the citation is the
  half that looks authoritative.** Had I forwarded the line numbers to the implementer unchecked
  it would have hunted in empty space and plausibly reported the findings as unreproducible.
- **Ruling (Important, fix round 2): the eighth unfalsifiable assertion, and the first with a
  consequence a listener would hear.** `tests/circuits/rig-pt2399-core.test.ts:86-87` is named
  "…and input and output pass through" but asserts only `Object.keys(ports).sort()`. **Swapping
  lines 46 and 47 of `rig-pt2399-core.ts` — `.port("input", OUTPUT)` / `.port("output", INPUT)` —
  leaves every test in the file green** while the rig feeds the instrument into the delay's output
  and takes its signal from the input. Verified by reading both files. The fix must resolve the
  core's own input and output pins to their nets and compare those against `ports.input` and
  `ports.output`; asserting `ports.input === "INPUT"` is the same unfalsifiable shape and would
  also survive the swap. **The implementer is required to prove the fix by swapping the two lines,
  showing the test FAIL, restoring them, and showing it pass** — a repaired assertion is
  demonstrated by failing when it should, never by passing.
- Ruling (Minor, fix): the twelve hand-listed net names at `:112-119` become a scan over the rig's
  net set for any name beginning with a prefix. The list is honest today and cannot catch the case
  it exists for — a port added to one of the three circuits later and left unbound.
- Ruling (Minor, fix): `:59` names SW2 and RV5 where the code uses `shape_select` and `depth_pot`.
  **Keep both vocabularies** — `SW2 (shape_select)` — rather than dropping the designator: it is
  what a person reads off a silkscreen, and the project's rule is that the two meet in the
  `DESIGNATORS` map, not that a comment may not name both.
- **Ruling, no action: the "unbound core port" and "nested LFO refused" tests stay**, although no
  edit to `rig-pt2399-core.ts` can turn them red. They exercise `include()`'s refusals, which this
  task's flat composition depends on, and the brief asked for them. **The distinction worth
  keeping: an unfalsifiable test claims to check the thing it is named for and cannot; a control
  test checks a dependency and is honest about it.** A one-line comment on each marks them so a
  later reader does not count them as coverage of the rig.
- **The suite after the rebuild: the krt family is gone, and 7 failures of a DIFFERENT character
  remain** (run still in progress) — h7 seed-board intent, part heights, the seed zone, the fit
  figures, and two "board against the model" cases. Two of these look like the owner's already
  parked disagreements (the declared envelope 150x100 vs the fabricated 45x100, and the
  `placement-policy.json` vs `placement-rules.json` clearance conflict), **which would make them
  his open decisions rather than defects at all.** Not asserting that until a baseline says so.
- `Task 7: fix round 2/5 (4 addressed — commit 777852b0; rig test 8 pass / 0 fail, typecheck
  clean)`. The ports test now resolves `ports.input` to the net on the outer pin of the core's
  `input_coupling_cap` and on J1 pin 5, and `ports.output` likewise against `output_coupling_cap`
  and J1 pin 4, all read from the rig's own components rather than from string constants.
  **The implementer proved the repair by breaking it, as required**: with the two `.port` lines
  swapped the test failed `Expected: "INPUT", Received: "OUTPUT"` (7 pass / 1 fail); restored,
  8 pass / 0 fail. That is the demonstration an unfalsifiable assertion's repair needs, and the
  only one that settles it.
- **MY ERROR, recorded against myself: the scan mechanism I specified for Finding 2 was wrong and
  would have FAILED ON A CORRECT RIG.** I told the implementer to assert that no net name begins
  with a block prefix. **Block-private nets are legitimately prefixed** — `lfo_OSC_A_OUT`,
  `core_Net-(...)` — which is the whole point of prefixing on `include()`, so my scan would refuse
  a rig that is exactly right. The implementer declined it and substituted a correct one: take
  each source circuit's DECLARED PORTS, build the prefixed name each port's internal net would
  take if it were not bound, and assert none of those names exists in the rig. **That is stronger
  than my suggestion and stronger than the twelve-name list it replaced**, and it is the criterion
  I actually wanted rather than the mechanism I guessed at.
  **This is the second time this session the project's own mechanism-versus-criterion rule has
  caught me, and the first time an implementer caught it rather than me** — the krt-preflight
  remedy was the other. The rule earns its place in `CLAUDE.md`: *"the criterion is the
  settlement; the mechanism is advice from someone who had not yet tried it."* I was the someone
  who had not tried it, both times. **Recorded so the pattern is visible: when I hand down a
  mechanism, it is advice, and an implementer refusing it with a reason is doing its job.**
- Task 7 round-2 re-review dispatched (sonnet, `a8c9c482cb5e0c4f0`), told to verify the ports
  assertions are falsifiable and for the right reason, and **to check my own refuted claim
  independently** — whether block-private nets really are legitimately prefixed, and whether the
  substituted scan catches the later-unbound-port case it exists for or is merely different.
- **Ruling (Minor, round 3): the scan's stated CAUSE was wrong, and it was MY wording.** The
  comment claimed the scan catches a port added later and left unbound. It does not: `include()`
  refuses an unbound port before the rig can be built, so the scan never runs in that case — and
  **the proof sits eleven lines up in the same file**, the control test asserting
  `'port "input" of the included network is not bound'`. I verified that from the file rather than
  taking the reviewer's word. I wrote the false reason in the round-2 dispatch and the implementer
  carried it over, so the defect is mine. Corrected to what the scan genuinely catches: a binding
  that did not take effect — the port bound, yet the block's internal net still present under its
  prefixed name, **which is a silent fault, unlike the unbound case, which is loud.**
  **Worth a whole round for one comment because of "a stale cause is worse than a stale count":**
  a wrong count misleads about progress; a wrong cause sends the next reader after a guarantee
  that was never there. The test was always good; only its reason was wrong.
  Comment verified by reading `cf795f0d` first-hand; no AI attribution in the message.
- `Task 7: complete (commits edbda675..cf795f0d, review clean)` — spec ✅, quality approved,
  3 fix rounds, all findings addressed, none parked. **Three of this task's four findings were
  about assertions or reasons rather than about code**, which is what a task whose product is a
  composition check looks like when it is reviewed properly.
- **Task 8 pre-flight: every interface the brief names exists, and the brief's one load-bearing
  figure is right.** Checked first-hand rather than assumed, since three of this plan's briefs
  have carried wrong figures:
  - reference pattern `circuits/transistor-preamp/staged-board.drawing.ts` exists, 28 lines;
  - `intentFromNetwork(network, designators, pinNumbers, inputs)` plus `DrawingInputs` and
    `CopperheadIntent` exported from `tools/draught/intent-from-network.ts`;
  - `PIN_NUMBERS` is in **`parts.ts`** of each circuit (`cmos-chaos-lfo/parts.ts:65`,
    `vco-current-drive/parts.ts:77`), NOT in the circuit module the brief's Interfaces line
    might suggest — stated explicitly in the dispatch so it is not hunted for;
  - `DESIGNATORS` in each circuit's main module;
  - **`UNUSED_INVERTERS = ["D", "E", "F"]` — three, so the brief's "the three unused 40106
    outputs and nothing else" is correct**, with `in: net("GND")` and `out: NC` at `:165`.
- Task 8 dispatched (sonnet, `aebda84982b8021ae`), BASE `cf795f0d`, brief `task-8-brief.md`,
  report `task-8-report.md`. Carried R5 as a ruling: both drawing files export `drawingIntent()`,
  so the test imports both **with aliases** and neither export is renamed — the name is part of
  the pattern every drawing file here follows and `make draw` depends on it.
- **Dispatch warns at length about the brief's second test, which is the exact shape that would
  produce this plan's NINTH unfalsifiable assertion.** It asks for the intent's net partition to
  be compared against one "rebuilt from the `Network` independently" — and "independently" is the
  entire content of the test. Deriving the expected partition through `intentFromNetwork`, or
  from the intent under test, compares a value against itself. The implementer is told to walk
  the `Network`'s own components and pins and map through `DESIGNATORS` and `PIN_NUMBERS` by
  hand, **and to name, for each of the five tests, the single edit to non-test source that would
  turn it red** — reporting any test for which no such edit exists rather than leaving it in.
- Suite still running; 14 failure lines so far, every one in `h7-seed-*` or `h7-module-*`. A
  targeted baseline script is written and ready at `baseline-targeted.sh`: it re-runs exactly the
  failing FILES at `7330d18c` in a worktree with `node_modules`, `.tools` and `build` symlinked,
  so the engine and the invocation record are the same on both sides. **Holding it until the main
  run finishes rather than contending for the same toolchain.**
- Task 8 reported DONE_WITH_CONCERNS: commit `ccf6e767`, drawing-inputs test 5 pass / 0 fail,
  typecheck clean. It named a falsifying edit for each of the five tests, unprompted, and raised
  three limitations against its own work. **All three were worth raising.**
- **Verified first-hand, and it is the thing this task could most easily have got wrong: the
  partition test IS independent, so there is no ninth unfalsifiable assertion.** `modelPartition`
  (`tests/circuits/bench-drawing-inputs.test.ts:52-71`) walks `c.network.components` itself,
  treats package pins and unit pins as separate groups, and maps through `c.designators` and
  `pinNumber(...)`; **the test file never imports `intentFromNetwork` at all**, only the two
  `drawingIntent()` wrappers. R5's aliasing is correctly done at `:14` and `:17`.
- **Ruling on concern 1 (no red step): one targeted demonstration, not five.** Reconstructing
  "no modules" proves only that an absent file cannot be imported. The keystone is test 2, so the
  implementer must make the edit it itself named — have `intent-from-network.ts` ignore package
  pins — show the partition test FAIL, restore, and show `git diff` empty and green. **Reading
  establishes independence; only a run establishes that a fault carries through to a failure**,
  and those are different claims.
- **Ruling on concern 2 (the partition test cannot catch a wrong pin number): correct, and it is
  a property of the test's CLAIM, not a defect in it. No change to the test; the comment is
  mandatory.** Both sides derive pin numbers from the same tables, so a wrong number moves a pin
  identically on both sides and cancels. A test whose stated guarantee is wider than its real one
  is *a stale cause is worse than a stale count* exactly. The comment must say what is not caught
  and name what does catch it.
- **OPEN GAP FOR THE OWNER, and it is a sequencing fact rather than anyone's defect: the two new
  circuits' `PIN_NUMBERS` are unverified against a real KiCad symbol, and cannot be verified
  until their pages are drafted and committed.** The mechanism this repository actually uses is
  the netlist comparison against a committed page — `tests/circuits/sheet-pin-numbers.ts:23-27`
  states it outright: *"a wrong number here moves a pin to a net the drawing does not put it on,
  and `compareSheetToModel`'s `netMembership` reports the pair"* — with
  `tests/circuits/drafted-kicad-round-trip.test.ts` the live example. **So a wrong pin number in
  either circuit would pass every test in this plan and first appear as a wrong drawn page**,
  which matters because Task 9 ends at the owner reading those pages. Carried to the final-review
  list and to his report.
- Ruling on concern 3 (test 5 guards one rig path): fix. The single-path check becomes a scan over
  `*.drawing.ts` in the circuit directories asserting exactly the two files this task created, so
  a rig drawing under ANY name fails it. The existing no-`drawingIntent`/no-`*_DRAWING` assertions
  stay — they catch the other route to the same mistake.
- `Task 8: fix round 1/5 (3 addressed — commit c162abc7; drawing-inputs 5 pass / 0 fail,
  typecheck clean)`.
  **The keystone demonstration worked and is worth recording in detail, because it is the first
  time in this plan that an assertion's falsifiability was established by RUNNING rather than by
  reading.** The implementer made the edit it had itself named — the package-pin group in
  `tools/draught/intent-from-network.ts` emptied to `pins: {}` — and the partition test failed
  with the drive circuit expecting `C10.1 C11.1 C9.1 RV6.3 U2.8` and receiving the same list
  **without `U2.8`**, and likewise losing `U2.4`. Restored with `git checkout`, `git diff` empty,
  5 pass. **The other four tests passed throughout, which is the right result**: a fault in how
  package pins reach the intent is the partition test's business and none of theirs.
  It also noted, unprompted, that **the LFO has no package pins, so only the drive circuit
  catches that particular edit** — the kind of qualification that makes a demonstration worth
  trusting.
- **Ruling, accepted with a stated limit: the rig scan now walks every `circuits/*/` directory
  for `*.drawing.ts` and asserts the two circuit directories hold exactly the two files this task
  created**, so a rig drawing file under ANY name in either directory fails it — including
  `rig-pt2399-core.drawing.ts` in `vco-current-drive/`, which is where one would actually land,
  since that is where the rig module lives. The implementer reported the residual itself: a rig
  drawing placed in some OTHER circuit's directory would not be caught. **Accepted.** Chasing it
  further would mean a repository-wide scan for a file nobody has a reason to write in a place it
  does not belong, and the test's purpose is to record a decision — no rig page, because a third
  page of the same parts is a fourth place for values to drift — not to defend against an
  arbitrary filename anywhere in the tree.
- Task 8 task review dispatched (sonnet, `aca2721e8919c934b`) over the full range
  `cf795f0d..c162abc7`, both commits. Told to produce its OWN five falsifying edits and **check
  the implementer's list rather than copy it**, to confirm `modelPartition`'s independence by
  citing the lines that establish it, and **to read the cited lines behind the new comment's
  pointer** — a comment that names a mechanism which does not say what the comment claims would
  be the same stale-cause defect in a new place.
- **Task 8 task review: spec ✅, quality Approved, 0 Critical / 0 Important / 3 Minor.** It
  produced its own five falsifying edits rather than copying the implementer's, confirmed
  `modelPartition`'s independence by citing the lines (`:56-75` calls none of `intentFromNetwork`,
  `pinNumberFor` or `pinKey`), and **read the lines behind the new comment's pointer**: it
  confirmed `sheet-pin-numbers.ts:23-27` is the netlist-comparison paragraph, that
  `netMembership` is used in `drafted-kicad-round-trip.test.ts`, and that **neither new circuit
  has an entry under `drafted/`** — so the comment's admission that their pin numbers stay
  unverified is literally true. That is the check I asked for and it closes the stale-cause risk
  on that comment.
- **Ruling (Minor 1, fix): the rig scan's comment overstates the scan, and the sentence is MINE.**
  It claims a rig drawing "under any name" fails, but `found` is filtered to the two circuit
  directories. The implementer had reported this limit correctly in its own report and then wrote
  my sentence into the comment. **Second time in two tasks I supplied a reason wider than the
  test's real guarantee** — Task 7's leaked-net scan was the first. Both times the test was right
  and my sentence was not. **The pattern to carry: when I dictate a comment's reason I am
  authoring an acceptance claim I have not checked**, which is uncomfortably close to the
  invariant this project exists to protect. The filter stays; only the comment changes.
- **Ruling (Minor 2, fix, upgraded in importance): the no-connect test's equality is
  self-consistent — both sides derive from the same model — so its only absolute is the number 3.**
  Nothing asserts the three ARE the 40106's D, E and F outputs. Adding that assertion is **the
  only thing in this task that could catch a wrong entry in `PIN_NUMBERS`/`part.symbolPins`**, for
  the three pins it covers, which partially closes the gap I am reporting to the owner.
  **Instructed to read the three numbers from the KiCad symbol on disk or the datasheet and cite
  the source — explicitly NOT from me and NOT from memory.** I believe I know the 40106 pinout;
  that belief is worth nothing here, *transcription is evidence, not memory*, and this repository
  has twice shipped a footprint written from recollection. **Told that "could not verify" is an
  acceptable answer and a remembered number is not:** a missing check is a known gap, a check
  resting on a recalled pinout is a false green.
- **Minor 3 DECLINED, with the check that settles it.** The review flagged the local `pinNumber`
  helper's `/^\d+$/` as diverging from the platform's `isPinNumber`. `lib/kicad/from-network.ts:66-68`
  is `/^[0-9]+$/`, and in JavaScript `\d` **is** `[0-9]` — no divergence exists. **And the
  duplication must stay**: importing the platform helper would couple the test to the code under
  test and destroy the independence that makes the partition test mean anything. A clause goes on
  the helper saying it is duplicated deliberately, so nobody "fixes" it by importing the real one.
- `Task 8: fix round 2/5 (2 addressed, 1 declined — commit 937af9bd; 5 pass / 0 fail, typecheck
  clean)`.
- **The 40106 transcription VERIFIED FIRST-HAND, which is the point of having asked for it.** The
  implementer read `~/.pcb/cache/gitlab.com/kicad/libraries/kicad-symbols/9.0.3/4xxx.kicad_sym`,
  symbol `40106`, and reported units 4/5/6 as input 9 output 8, input 11 output 10, input 13
  output 12. I read the same file at `:3240`, `:3314` and `:3388` and get exactly that. **So the
  test now pins `<ref>.8`, `<ref>.10` and `<ref>.12` to a real symbol on disk rather than to
  anybody's memory of a hex inverter**, and it is the one assertion in this task that can catch a
  wrong `PIN_NUMBERS` entry. It covers three pins; the rest stay unverified until a page exists.
  **Worth noting what did NOT happen: I was confident I knew this pinout and I did not supply it.**
  The number being right would not have made supplying it right — the same check with the number
  taken from me would have been a false green with a correct value, and nothing in the test would
  have recorded which it was.
- `Task 8: complete (commits cf795f0d..937af9bd, review clean)` — spec ✅, quality approved,
  2 fix rounds, 1 finding declined with the check that settles it, none parked.
- **Task 9 pre-flight found the brief's stated reason for not using `make draw` to be INCOMPLETE,
  and the correct reason is stronger.** The brief says `make draw` "requires a `perfboard.json`
  these circuits do not have", which reads as an impossibility. It is not:
  - `make/perfboard.mk:19` — "A directory holding a perfboard.json is a BOARD", and `:38` — every
    directory opts in with **exactly one line**, the Makefile include. `make/perfboard.mk:10-11`
    advertises this as the intended extension path: *"a new board costs exactly a perfboard.json
    and this file's one include line - never a list to update."*
  - **There is a board kind that fits: `"kind": "pcb"`, "a board with no VeroRoute layout"**
    (design change C1), whose `check` runs netlist-agrees plus `tests/circuits/<board>.test.ts`
    and never veroroute, wiring, scaffold-membership or `perfboard.ts check`.
  - And the drawing skill confirms `make draw` resolves an intent from **a `drawingIntent()`
    export on a model-authoritative circuit**, which is exactly what Task 8 just built;
    `transistor-preamp-staged` is the precedent.
  **So `make draw` was two small files away, and the brief's reason was the wrong one.**
- **Ruling: still do NOT use `make draw`, for the better reason.** These are off-board bench
  experiments, not boards. Declaring them boards to borrow a verb would add two entries to **the
  repository's board set**, which every sweep that enumerates boards then sees — the footprint
  name sweep among them — and would require a `tests/circuits/<board>.test.ts` per board that
  neither circuit has under that name. **That is a governance change about what counts as a board
  here, not a mechanical convenience**, and the approved spec did not ask for it. The brief's own
  "extending `draw` is a follow-on once there is a third experiment to generalise from" is right.
  Cost if wrong: the hand loop is more work and more error-prone than the verb.
- **Ruling, and it is the half the brief omits: hand-run the loop but CALL THE REPOSITORY'S OWN
  mechanical pieces rather than reimplementing them** — `repaperToUSLetter` in
  `tools/draught/draw-render.ts`, `tools/draught/draw-sheet.ts`, and the measurement suite
  (`selftest.py` FIRST, then `crossings.py`, `junction_audit.py`, `label_survey.py`). The skill is
  explicit: *"If you are ever drafting outside `make draw` ... you must call the same re-paper
  step yourself"*, because **copperhead cannot draft US Letter and silently produces A4** —
  `hints.paper: "USLetter"` is ignored, and the owner has no A4 printer. Reimplementing any of
  this by hand is how a page comes out on the wrong paper with nothing reporting it.
- **Ruling on the brief's step 6 / step 7 conflict**, which are in tension as written: step 6 says
  commit the repair and the page together, step 7 says the page is committed under `drafted/`
  **only after** his verdict. **Resolution: commit now, under `drafted/<name>/<name>/`, with
  `RECORD.md` stating the status as UNREVIEWED and carrying the sha256 the verdict will bind to.**
  This satisfies both: the owner's own rule that the repair must not live only in a scratch
  directory a plan's end deletes (*"we should keep the repair info committed. That's important
  work we shouldn't lose."*), and `EVALUATING-DRAWINGS.md` §5, under which **an agent may say a
  drawing is unreviewed and may never say it is ready.** Committing an artifact is not claiming a
  status; the status is a line in `RECORD.md` and only he writes the verdict.
- **Full-suite run STOPPED deliberately.** It was contending for `kicad-cli`, which the drawing
  loop needs, and the footprint-diff evidence I already have is stronger than the count it would
  have produced. 17 failures seen, every one in `h7-seed-*` or `h7-module-*`, none in a file this
  plan touches. The targeted baseline script remains on disk for the final review.

## Task 9 — both pages drafted, shown, and the owner's verdict recorded

- **Implementer:** opus agent `aa407c02060a33151`. Commits `ce6ba592`, `e2a4edd3`, `70f59b04`,
  `16d58f3b`, `3e5c04cd` (BASE for the review package is `937af9bd`, Task 8's head).
- **Renders went out FIRST**, both in one message, carrying only *"Do you give a verdict on either
  page?"* — no summary, no measurements ahead of them, per `EVALUATING-DRAWINGS.md` §4 and the
  skill's ordering rule. No page was withheld: connectivity agrees with the model on both
  (0/0/0/0) and ERC reports 0 errors, so the one permitted ground did not exist.
- **The owner's verdict, 2026-12-11, verbatim: *"looks good"*.** Recorded in
  `docs/schematic/verdicts.md` with both sheet and render sha256s, what he was shown and in what
  form, and what the verdict does not claim. Both `RECORD.md` status lines now carry **his words**
  and no agent-chosen state word.
- **Ruling: record the words, do not name the state.** `verdicts.md` is explicit that the status
  vocabulary is deliberately absent because *"an agent may not author the vocabulary its own output
  is judged in"*, and that **an agent reasoning about whether a new phrase amounts to approval
  already has its answer — it does not, and the question goes to him.** So "looks good" is written
  down verbatim and the word *approved* appears nowhere; whether it carries what the 2026-10-29
  ruling gave *"serviceable"* / *"MUUUUCH better"* (fit to print and build from) is a question put
  to him, not a thing inferred here. Cost if wrong: one more question of his attention. The
  opposite error — writing "approved" myself — would be the invariant breach this file exists to
  prevent, and it has been attempted four times before.
- Precedent for reading one phrase over two pages shown together: the h7-seed-bench entry records
  *"schematics approved"* as covering all fourteen sheets shown. Stated explicitly in the entry
  rather than left implicit.
- **Three defects the implementer found in repository tooling, all committed:**
  1. `draughting/pages/counts.py` matched `power:` while copperhead emits `copperhead_power:`, so
     **every copperhead-drafted page in the repository** has reported `0 power, 0 flags` and
     counted power symbols among its parts — six Pultec pages, the staged preamp, the h7 carrier
     draft. Fixed in `ce6ba592`; the staged preamp's count moves `38 (38, 0, 0)` → `38 (34, 2, 2)`.
  2. `draughting/pages/pins.py` applied one component mirror to every unit of a multi-unit part.
     **It then committed the wrong fix** (`70f59b04`, a `--prefer-lib` flag that would have wired
     the error amplifier's inputs backwards), corrected in `16d58f3b`. akcli was right; the guard
     was wrong. The arc is in the file's own header.
  3. Its own `verify.sh` piped the label survey through `tail -4` — and that survey *is* the
     duplicate-label check, so it cut `CV_IN` off a two-label page and reported one.
- **The brief was wrong about step 3, and the implementer proved it rather than asserting it.**
  Task 8's committed intents cannot be drafted by the pinned copperhead: `ir.ts:334` refuses a net
  with fewer than two endpoints, and each circuit's CV port reaches exactly one pin because the
  approved spec forbids a connector on these experiments. Controls run before concluding it —
  Task 8's test passes on both intents, the same driver drafts `transistor-preamp-staged` cleanly,
  and the bare CLI in the brief's own form reproduces the refusal. Taken: withhold the one-pin net
  from the drafted intent and have the repair put a LOCAL label of that net on that pin, which is
  `TOOLING.md` C3's own mechanism; `netcompare.ts` proves the net comes back.
- **Replays re-proved after the verdict edits.** Editing each `repair/layout.py` docstring (it
  claimed the arrangement was "unreviewed as an arrangement", stale the moment he answered) meant
  re-running both `repair/replay.sh` to confirm each still reaches its committed sha256 byte for
  byte. A stale status claim inside the repair record is the "stale cause" failure, so it was
  corrected rather than left.

### Task 9 task review — spec ✅, quality NOT APPROVED (1 Critical, 4 Important, 7 Minor)

Reviewer `ac1c7c314e556ba5f` on opus; report at `task-9-review.md`. It re-ran both `repair/verify.sh`
(every figure in both `RECORD.md` reproduces exactly), re-exported both SVGs with the pinned
`kicad-cli` (0 differing lines), checked every sha256 in `verdicts.md` against disk, confirmed the
step-3 copperhead refusal at `ir.ts:334`/`:481`, and confirmed all three of my rulings hold —
including that `ff24b2d5` smuggles in no state claim.

- **C1, CONFIRMED BY ME BEFORE DISPATCHING, and it is the ninth unfalsifiable assertion this plan
  has produced.** `repair/draft.ts:47-48` claimed the local label is *"the only thing putting
  `CV_OUT` on that export"* and that the comparison *"fails on net membership"* without it. The
  reviewer deleted the label and `netcompare.ts` returned `binding differences 0`, exit 0. I read
  the mechanism rather than trusting the report: `partitionOf` (`lib/kicad/sheet-agreement.ts:223-225`)
  reduces each net to a sorted MEMBER string and `:484` compares those strings — **net names never
  enter the comparison**, so the orphaned pin becomes a singleton that matches the model's own
  one-member set for that port net. **And the false claim sits three lines below `draft.ts:39-41`,
  which argues against writing a check that cannot fail.** That is the pattern, not the sentence.
- **I4 is MINE and the reviewer was right.** `TOOLING.md:510` requires *"the page, the crops of
  every region you changed, and the question"*; I sent two whole-page PNGs. **Both records say all
  three repairs were invisible at whole-page zoom and were found only in a crop** — so the verdict
  was given on a view that could not resolve what had changed. This is P4's lamp-post problem
  committed by the person applying the rule. Remedy: all eight region crops from each page's own
  `repair/crop.sh` sent 2026-12-11, carrying only the question of whether the verdict still stands,
  and the defect recorded in the `verdicts.md` entry rather than quietly fixed.
- **Ruling: the implementer does not touch `docs/schematic/verdicts.md`.** The fix dispatch says so
  explicitly. An agent must not edit the record of the owner's own words, and the fix-loop rule
  against controller fixes yields to the stronger rule here. Cost if wrong: one file's corrections
  are mine and skip the implementer's eyes — mitigated by the re-review seeing them in the diff.
- **M7, mine, fixed:** `verdicts.md:32` read *"all four of the pages below that carry a positive
  verdict are approved"*. True when four entries existed; there are now 28 headings. As written it
  undercounted the positive verdicts **and silently widened a ruling he had scoped to the drawings
  in front of him** — a figure in prose going stale in the direction that enlarges an owner's
  ruling. Rewritten to point at the entries dated on or before 2026-10-29 rather than count from
  there.
- **Fix round 1/5 dispatched** to the original implementer `aa407c02060a33151` (resumed, context
  intact) with C1, I1, I2, I3, and the comment-class minors M1-M4 and M6 marked as not gating the
  round. Instructions written to a file rather than pasted into the message. Hard constraint in the
  dispatch: **both sheet sha256s are now bound to the owner's verdict**, so a fix that would move
  either hash stops and reports instead of applying, and both `replay.sh` re-run after any change
  under `repair/`.
- **I2 is the gap I already owe the owner**, now sharpened: `drafted-kicad-round-trip.test.ts:59`
  and `drafted-render-binding.test.ts:29` are board-keyed, so **neither new page is in any test or
  any `make check` arm and nothing invokes either `verify.sh`.** Not closeable by declaring these
  circuits boards — that ruling stands. The implementer records the gap in each `RECORD.md` and may
  propose, not implement, a way to register a non-board page.
- **M5, mine, for the final review:** brief step 1's `make draught-doctor` is unrecorded and neither
  `replay.sh` nor `verify.sh` checks the toolchain. The reviewer ran it: every pinned tool matches.
  Not fixed now because `replay.sh` is the implementer's file and a fix round is live on it.

### Task 9 fix round 1/5 — commit `d33604f3` (23 files, +643/-107), scoped re-review dispatched

Checked by me before dispatching the re-review: **both sheet sha256s unmoved** from the hashes the
owner's verdict binds to, **no `.kicad_sch`, `.kicad_pro`, render or op-list changed** between
`ff24b2d5` and `d33604f3`, working tree clean, HEAD pushed.

- **C1 was WIDER than the review found, and the implementer measured the case nobody had.** A
  withheld port label that is *present but misnamed* was caught by **nothing at all** — netcompare
  clean, ERC clean, indistinguishable from the correct page. Only a *deleted* label showed up, and
  only in ERC (`1 pin_not_connected`). Root cause: the net and the pin are declared **twice**, in
  `draft.ts`'s `WITHHELD_PORT_NETS` and `layout.py`'s `EXTRA_PINS`/`LABEL_NETS`, with nothing
  comparing the two. **So minor M3 — "named here and nowhere else" being false — was not a wording
  defect: it was this hole, written down as if it were not there.** The remedy is a guard
  (`opgen.Wiring._check_withheld`) that reads the full intent and refuses unless the withheld net is
  a net of the model reaching exactly the labelled pin, plus ERC promoted from an asserted sentence
  to a step `verify.sh` gates on.
- **A FIFTH comment-says-more-than-the-code defect, found the same way:** `repair/replay.sh:10` said
  *"It does NOT write into the committed directory"* — **it does.** Each op-list carries a
  `target_file` field naming the sheet, so running `repair.py` against a differently-named scratch
  sheet silently rewrites a committed artifact. The implementer did exactly that while falsifying
  its own new guard, found `01-place.json` altered, and restored it from `HEAD`. **Every one of the
  five was found by running a check to see whether it could fail, not by reading it** — which is
  the lesson of this whole round and belongs in the final report.
- **The reviewer's I3 was also incomplete, in the same direction:** `verify.sh` read
  `symbol_pins.py` through a `grep` **pipeline**, so making the script exit non-zero would still
  have discarded its status. Three defects in one check, not two. The skip now exits **2**, distinct
  from 1, so an unrun check is distinguishable from a failed one.
- **M1 was fixed with a check rather than a reworded comment** — `tests/circuits/bench-repair-opgen-copies.test.ts`
  globs `drafted/*/*/repair/opgen.py` and refuses unless every copy is byte-identical, so a third
  copy is covered the day it lands. That is the right shape: the project's rule is that a
  measurement belongs in something that re-runs it.
- **M6 was confirmed at all five sites and three more were found**, including one in the
  implementer's own new text — §2's ban is on the vocabulary, so **a denial spends it too.** Nine
  hits judged and left, two of them the reviewer's own attributed verdict (§2 permits a quoted
  verdict). The re-reviewer is asked to check that judgement site by site rather than accept it.
- **Ruling on the one decision the implementer left me: accept the loud refusal.** `_check_withheld`
  reads `build/draw/<name>.intent.json`, which `replay.sh` produces in the same run but which is
  gitignored, so `repair.py` run standalone on a fresh checkout now refuses — naming `draft.ts` as
  the remedy — rather than skipping the check. **That is this project's stance and not a
  regression:** refuse rather than guess, a fallback is loud or it does not exist, and a skipped
  check must never look like a passing one. The documented path (`replay.sh`) produces the file
  before the check needs it, and both replays pass. Cost if wrong: one more prerequisite on a script
  nobody is expected to run standalone, and the refusal says how to satisfy it.
- **`bun run check`: 5210 pass, 17 fail, and none is this round's.** Same 17 already recorded at
  `progress.md:1168`, all `h7-seed-*`/`h7-module-*`. The 9 files that read anything changed were
  found by grep rather than guessed: 91 pass, 0 fail.
- Nothing was declined; every finding was reproduced before being acted on.

### Task 9 fix round 1 re-review — every finding ADDRESSED; one new Important; round 2 dispatched

Re-reviewer `abaffce8c4bf84170` on opus; report at `task-9-rereview.md`. Verdicts: **C1 ADDRESSED at
all six sites**, I1, I2 (recorded-not-closed as required), I3, I4, M1, M2, M3, M4, M6 all ADDRESSED;
**M5 NOT ADDRESSED, which is correct and mine.** Tree clean, both verdict-bound sha256s unmoved,
`bun run typecheck` clean.

**It verified all five load-bearing claims by making the gates fail itself, two of which the
implementer had only asserted** — the renamed-label hole reproduced on scratch copies (unaltered
exit 0 / deleted exit 1 with 1 ERC error / **renamed: exit 0, 0 differences, 0 errors,
indistinguishable**), `_check_withheld` shown non-vacuous at four distinct refusals, the ERC gate
fired, the symbol-cache skip shown to exit 2, a real pin position changed in a scratch cache to
prove `symbol_pins.py` now exits 1 **and** that `verify.sh` no longer discards its status, the
opgen-copies test failed on a perturbed copy and was restored, and the LFO `replay.sh` re-run into a
scratch directory reached `f04f6f23…b2b808` byte for byte. **That is the standard to hold the final
review to: a gate described as falsifiable is not a gate.**

- **NEW-1 (Important), confirmed by me by reading it, and it is this round's own subject turned on
  the file added to close that class.** `tests/circuits/bench-repair-opgen-copies.test.ts:44-48` is
  titled *"is committed in more than one place"* and its comment says it exists so that a drop to
  ONE copy does not make the identity assertion pass vacuously — and the assertion is
  `toBeGreaterThan(0)`. With one copy, `1 > 0` passes and the `Set` of one digest has size 1, so
  **both tests go green in exactly the situation the comment was written to catch.** Round 2
  dispatched: `toBeGreaterThan(1)` plus a falsification run that must print the failing condition.
- **The vocabulary figure was understated.** The implementer wrote that nine §2 hits remain, judged
  and permitted; the re-reviewer checked each site, found the judgement sound, **and found four
  more** — including two that this very round wrote. All permitted senses, nothing to change, and
  the figure itself is the lesson: a count in prose was wrong before the commit that wrote it
  landed.
- ~~**For the final review, a consequence of the `counts.py` fix outside this plan's pages:**
  `drafted/h7-seed-prototype/h7-seed-prototype/h7-seed-prototype.kicad_sch` now counts
  `6 (0 parts, 0 power, 6 flags)` under the corrected predicate. A figure moved on a page the
  owner has already approved, and no record in this task mentions it.~~
  **STRUCK 2026-12-11, REFUTED BY THE FINAL REVIEW AND RE-CHECKED BY ME.** The figure did not
  move: `grep -o '(lib_id "[^"]*"'` on that sheet returns **6 instances and all six are
  `power:PWR_FLAG`**, which the OLD predicate matched identically — the fix only added
  `copperhead_power:`. **I had taken this from a re-reviewer's deferred note without deriving it**,
  which is the transcription failure this repository names: a figure read from another agent's
  report is not a measurement. The genuinely affected set is the five Pultec pages, the staged
  preamp and the two new pages; the reviewer also checked whether any approved page's record went
  stale and **none did** — the Pultec records quote totals only, and
  `drafted/transistor-preamp/.../RECORD.md:66`'s split now AGREES with the corrected counter
  exactly. Nothing to report to the owner here and nothing to fix.
- **Two in-scope notes, one sent as non-gating and one deliberately not re-opened.** Sent: the new
  guard binds to the gitignored `build/draw/<board>.intent.json`, and while an ABSENT file refuses
  loudly (my ruling last round), a **stale** one is not detected, and `replay.sh:48-52` compares
  only the draft intent. Not re-opened: the guard's reach is generation-time, so a hand-renamed
  label on the committed sheet is caught only by `replay.sh`'s byte comparison, which nothing
  invokes — honestly scoped at LFO `draft.ts:66-71` and part of I2, which stays recorded-not-closed.

### Task 9 fix round 2/5 — commit `05a930a5` (3 files, +85/-1), re-review dispatched on sonnet

Checked by me before dispatching: both verdict-bound sha256s unmoved, the assertion now reads
`toBeGreaterThan(1)` (`tests/circuits/bench-repair-opgen-copies.test.ts:65`), no `.kicad_sch`,
`.kicad_pro`, render or `docs/schematic/verdicts.md` touched since `d33604f3`, tree clean, pushed.

- **NEW-1 fixed, and the failing run was made to print rather than described.** With one copy the
  identity test still reports `1 pass` — **which is the finding itself**: the identity check is
  vacuous in that state and the anti-vacuity test is now what catches it. The implementer also ran
  the ZERO-copy case unprompted, on the reasoning that the same assertion covers it, and the
  refusal names it (`the glob now finds 0: (none)`), so a broken `opgenCopies()` cannot read as a
  repository with nothing in it. **That distinction — a search that finds nothing is not a
  repository with nothing in it — is the one worth keeping from this round.**
- **In-scope note (a) was CLOSED rather than written down, and the implementer's reason is good:**
  `draftIntentOf` returns the full intent with the withheld nets filtered and nothing else changed,
  so the two files must agree exactly on every other net by name and pin list, and
  `Wiring._check_full_intent_fresh` pins the full side to the draft side using two files
  `repair.py` already reads. No new plumbing. Falsified twice, including the better diagnosis: a
  renamed WITHHELD net is caught as STALE *before* the "circuit has no such net" check, because the
  net did not vanish — the file is old.
- **Its limit is stated beside the guard, deliberately, and the stated reason matters:** the check
  compares nets only, so a full intent whose components, values or pin numbers moved is not
  detected by it or by anything else in the repair. The implementer wrote that down because *an
  absent file refusing loudly had already made it tempting to call the guard complete* — which is
  the same temptation that produced C1.
- Model selection: this re-review went to sonnet rather than opus. The diff is 13 KB, one commit,
  two findings, and the work is reproducing two falsification runs rather than judging a design.

### Task 9 fix round 2 re-review (sonnet) — both findings ADDRESSED, no new breakage

- **NEW-1 ADDRESSED.** `tests/circuits/bench-repair-opgen-copies.test.ts:53-64` now throws naming
  the condition and `:65` asserts `> 1`. Reproduced on a scratch copy: two copies 2 pass / 0 fail;
  one copy **1 pass / 1 fail** with the glob naming the single path; zero copies **0 pass / 2 fail**,
  the identity test failing at `:85` (Expected 1, Received 0). Repository untouched.
- **Note (a) ADDRESSED, and the re-reviewer checked the GROUNDS and not just the gate.** It read
  `draftIntentOf` (`draft.ts:103-137`) and confirmed it returns `{ ...full, nets: filtered }` with
  pin list order preserved and nothing else changed — which is what makes the full-vs-draft
  comparison legitimate rather than merely plausible. Then fired the gate four ways including one
  the implementer had not reported: **pin ORDER of a kept net reversed → REFUSED, "Same name,
  different pins"**. The stated limit at `opgen.py:216` is accurate.
- **On my design question** (should the identity test refuse under two copies rather than rely on
  its sibling): the re-reviewer's answer is that both tests live in one file, so the file fails
  whenever the identity check would be vacuous. **One residual hole it named: a `-t`-filtered run
  of the identity test alone still goes green on a single copy.** Deferred, and recorded here
  rather than fixed — a filter-invoked subset is not how either `bun run check` or the Makefile
  runs it.
- **Deferred note I did NOT accept on report alone:** the re-reviewer exercised the new guard only
  by direct `Wiring()` calls and did not run `replay.sh` end to end. Round 2 changed `opgen.py`,
  which generates the op-lists that build the sheets **the owner's verdict is bound to**, so I
  re-ran both replays myself rather than take the implementer's "re-verified" claim.

- `Task 9: complete (commits ce6ba592..05a930a5, 2 fix rounds, re-review clean, 2 minors deferred)`

**Deferred minors from Task 9, for the final review's triage:**
- `Task 9: minor (deferred): a -t-filtered run of the opgen identity test alone is vacuous with one copy`
- `Task 9: minor (deferred): M5 - brief step 1's make draught-doctor is unrecorded and neither replay.sh nor verify.sh checks the pinned toolchain, although both REPLAY.md:9 cite it`
- ~~`Task 9: minor (deferred): drafted/h7-seed-prototype's sheet now counts 6 (0 parts, 0 power, 6 flags)`~~ **STRUCK — refuted; the sheet's six symbols are all `power:PWR_FLAG`, matched by the old predicate too. See the strike note above.**
- `Task 9: minor (deferred): neither new page is in any automated arm (I2, recorded not closed in both RECORD.md); the {sheet, model}-pair proposal is written down and unimplemented`

### Ruling: the final review is scoped to this PLAN's range, not the branch's

`references/final-review.md` says MERGE_BASE = where the branch started, e.g. `git merge-base main
HEAD`. Here that is `05f4a2a4`, and the branch holds **671 commits across many earlier plans, each
of which had its own final review**, with a diff against `main` of 2,480 files and 2.56 million
insertions. **That is not a reviewable package and reviewing it would re-litigate finished work.**
So BASE is `7330d18c`, the commit that added this plan's own document: 40 commits, 79 files, 51,193
insertions, of which 7,322 are authored rather than generated.

Cost if wrong: a cross-plan interaction this plan introduced goes unexamined. Mitigated, and the
mitigation is in the package so the reviewer can check it rather than trust it — **this plan's
entire footprint outside its own directories is `lib/model/read.ts` (new, 33 lines),
`lib/model/index.ts` (+1 line), `draughting/pages/counts.py` and `draughting/pages/pins.py`** (the
two tool fixes Task 9 found), plus `tests/` and `docs/`. The package prints that footprint stat
separately for exactly this reason.

### Ruling: the workspace is NOT deleted — the execution record is committed instead

The skill's default is `rm -rf <workspace>` once the final review is clean. **This project's
`CLAUDE.md` overrides it explicitly:** *"That default is right when the diff IS the record and
wrong when the plan's product is knowledge"*, and it requires the record at
`docs/superpowers/plans/<plan-name>-execution/` with a README saying plainly that it is not
findings. Ten such directories already exist as precedent. **This plan's product is substantially
knowledge** — nine unfalsifiable assertions and the pattern behind them, five
comment-says-more-than-the-code defects in one directory, the `counts.py` blast radius across every
copperhead-drafted page in the repository, the `pins.py` wrong-fix-then-correct-fix arc, two
defects in the verdict record itself, and the `krt-preflight` inversion that would have reverted a
correct committed record. Deleting that would destroy it.

## Final whole-plan review — 0 Critical, 3 Important, 11 Minor; "merge with fixes"

Reviewer `a768d24603a69f375` on opus, range `7330d18c..05a930a5`, report at `final-review.md`. It
ran **eleven falsification experiments** rather than reading, which is what the dispatch asked for
and what found both of my wrong rulings.

### It found TWO OF MY RULINGS WRONG. Both stand corrected.

- **R2 (`progress.md:56-64`) was wrong, and I verified the correct arithmetic myself before
  accepting the correction.** I had ruled that the spec's 64:1 rate-spread figure *"implies an 8K
  stop"*, and that wrong cause is committed in a test comment **and in commit `2e20fee0`'s
  message**, which is pushed and cannot be rewritten. From the spec's own worst-case corner with
  the spec's own mandated 500K pot and 10K stop I compute **64.26** — the spec's figure exactly —
  and the nominal ratio `rateRangeRatio` returns is **51.00**. The 1M figure reproduces as
  **127.42** against the spec's 127:1, and the reviewer reproduced the spec's 10 µF rows as 4.959 s
  and 77.2 ms against its printed 4.96 s and 77 ms. **The spec was internally consistent and I
  invented a defect in it to explain a difference that is two different quantities.** The fix wave
  corrects the comment as the correction of record and adds the falsifiable assertion of the spec's
  real figure that I had missed.
- **The h7-seed-prototype parked minor was wrong and is STRUCK.** I had recorded that a count moved
  on a page the owner already approved. It did not: all six of that sheet's symbol instances are
  `power:PWR_FLAG`, which the OLD predicate matched identically. **I took the figure from a
  re-reviewer's deferred note without deriving it** — a figure read from another agent's report is
  not a measurement, which is this repository's own rule about transcription. Re-checked by me
  directly before striking.

Every other ruling it read it agreed with, including the two it checked hardest — the rate-spread
correction at `:256` (it reproduced 1.5163 / 0.2403 / 6.311 independently) and the
5 V-not-5.25 V oscillation ruling at `:280`, where it adds a figure worth having: **the untested
corner is adverse by 32 mV and still clears.** The record is stronger for saying so.

### Triage of the parked minors, as dispatched

- **`vco-current-drive-budget.test.ts:261` — FIX BEFORE MERGE**, and the reviewer found the sharper
  form my own parked ruling had missed: **R10 at 4.7 MΩ, a hundred times its fitted value, still
  passes** (reach 8.0956 → 17.4448). A gate that cannot detect a 100× error in the resistor whose
  cost it measures. In the fix wave.
- **Task 4's figures test — MAY SHIP**, and it checked rather than assumed: it enumerated **all 39
  `Figure` entries across both `datasheet.ts` files** and every datasheet figure already carries a
  `p. N` citation; the only entries without one are exactly the declared allocations, which the
  test does check. Under-coverage, not an unfalsifiable gate, and the value-restating assertions
  can fail.
- **Task 9's M5 toolchain — MAY SHIP**, mitigated three ways: `replay.sh`'s byte comparison fails
  loudly on drift, the pinned versions are recoverable from the committed
  `draughting/tools.lock.json`, and the spec records a doctor pass dated the day before the drafts.
  The honesty fix is one line and is not required for merge.

### I3 — recorded, not closed, and it surfaces to the owner

`drafted-kicad-round-trip.test.ts:6` scopes itself to the sheet each BOARD declares, so neither new
page is in any automated arm: **a one-line model edit silently invalidates two pages bound to an
owner verdict while `bun test` and `make check` stay green.** My ruling stands that closing this by
declaring the experiments boards is a governance change the spec did not ask for. The fix wave only
sharpens the wording in both `RECORD.md`. **This is the one finding that reaches the owner as an
open gap rather than a fix.**

### Declined to judge — 15 items, all correctly set aside; I rule on each: accepted as declined

Four are his open questions (R9's floor, the bench task on his board, whether *"looks good"* is
approval, whether the crop re-ask changes it) and I hold all four. Four are bench outcomes no test
here asserts and the modules say so. Three are outside the range (the 17 pre-existing failures, the
footprint sweep, the 671 branch commits). The rest are correctly relocated or genuinely unjudgeable
— including the dielectric of C1-C5, which the model cannot express and `BENCH.md`'s parts table
carries. **No item on that list needs work this plan should have done.**

### Also verified mechanically by the reviewer, not by eye

Four verdict-bound sha256s unmoved; **no AI attribution on any of the 40 commits**; typecheck
clean; the ten test files 98 pass / 0 fail; `drafted-kicad-round-trip` 22 pass and covering neither
new page; no `any`/`as Type`/`@ts-ignore`; every relative import carries `.ts`;
`docs/known-gaps.md` untouched; no `bomConditions`, no `boards/` entry, no change to
`circuits/pt2399-core/`; every authored `.ts` under 500 lines (largest 326 — `opgen.py` is 522 in
two copies, Python rather than TypeScript); and no §2 forbidden vocabulary in the range except as
owner quotes, rule citations, or "worse" about a check.

- **One fix wave dispatched** (sonnet, fresh — the task implementers are long finished): I1, I2, I3
  wording, and four dead transcribed figures (`vpTypAt5V`, `vnTypAt5V`, `hysteresisTyp`, the LFO's
  `SUPPLY.max`) that nothing reads while the test they exist for hard-codes `2.9, 1.9`. Deletions
  included although the reviewer rated them may-ship, because **a transcribed figure nothing reads,
  beside a test that hard-codes the same values, is a figure nobody will notice going stale** —
  same family as the Important findings. Seven other minors left.

## Final fix wave re-review — all ADDRESSED, no new breakage. The plan's review loop is closed.

Re-reviewer `a4d6d36ff0886c258` (sonnet), range `05a930a5..b864b8a9`, report at
`final-rereview.md`. I1, I2, I3 and the minors all ADDRESSED; typecheck clean; both verdict-bound
sha256s unmoved; the only `git status` entry was my own untracked execution-record directory, which
it correctly identified as not its doing.

**It derived the pinned reach constant independently rather than accepting it** — from raw
constants in a scratch script: Vc = 5/6 V, V₆ = 2.492 V from the datasheet reader, R_sense
1200..21200 Ω, R10 = 47 kΩ, giving **8.09564**. That is the check that mattered, because **a wrong
pinned constant is worse than the inequality it replaced** and I said so in the dispatch.

Falsifications reproduced, all four: pot tolerance 0.2 → 0.25 gives 66.8947; `rate_a_stop`
10K → 8K gives 80.0526; R10 47K → 4M7 gives 17.4448 against the pinned 8.0956 (with the earlier
`crossed` assertion stripped in a scratch copy so the reach line is reached); and the two datasheet
figures the period-coefficient test now READS rather than hard-coding — `vnTypAt5V` 1.9 → 1.8 and
`vpMaxAt5V` 3.6 → 3.5 — each make it fail. **The fixer chose to make the test read `vpTypAt5V` and
`vnTypAt5V` instead of deleting them, which is the better of the two options I offered**: the
figures were dead because the test hard-coded the same values, so wiring the test to the
transcription fixes the cause rather than removing the evidence.

### Three deferred notes. Two settled by measurement, two parked with rulings.

- **Settled: `SUPPLY.max` appears nowhere in the tracked tree.** The re-reviewer flagged that the
  plan or spec "may still mention" it and said it had not checked. One `git grep` answers it: no
  occurrences. **An unchecked "may" is not a finding, and it costs one command to turn it into
  one.**
- **Parked, Ruling: the plan document's stale interface sketch stands.**
  `docs/superpowers/plans/2026-12-10-bench-experiment-circuits.md:315` still lists `hysteresisTyp`
  in a `Figure` interface sketch, and that figure is now deleted — it was read by nothing. **The
  plan is a historical document: it records what was planned, and editing it after execution to
  match the code destroys the record of the deviation**, which this repository treats as the thing
  worth keeping. The deletion and its reason are in the fix report and in this ledger, both
  committed in the execution record. Cost if wrong: a later reader of the plan re-adds a figure
  nothing reads, and the test that would have justified it now reads the two figures that replaced
  it.
- **Parked, Ruling: the weak not-equal check at `cmos-chaos-lfo-oscillation.test.ts:138` stands.**
  `not.toBeCloseTo(..., 0)` would miss a ratio within 0.5 of the nominal. It is redundant rather
  than load-bearing: the line two above it pins the worst case at **64.26 to two decimals** and the
  nominal is **51.00**, so the two cannot come within 0.5 while the primary assertion holds. The
  weak check documents that they are different quantities; the strong check is what fails. Cost if
  wrong: nothing, unless the primary assertion is deleted — in which case the weak one going with
  it is the right outcome anyway.

### Ruling: the execution record is committed and `extract-rulings.py` with it

`RULINGS.md` is DERIVED from `ledger.md` and regenerates identically, which is this repository's
rule for a derived artifact — compared by content, never trusted. The extractor is committed beside
it so the extraction can be re-run rather than believed. **Two defects in my own record-building,
both the family this plan kept producing:** the first extraction clipped every ruling that began as
a continuation line, so blocks arrived without the subject being ruled on — a record that reads
complete while missing the thing it is about; and the generated header then claimed "two of these
rulings were found wrong" when only one is in that file, the other being a parked minor the
extractor does not collect. **"The wrong calls are the ones below" would have read as exhaustive
and was not.** Both fixed at the source, in the script and the ledger, not in the output.
