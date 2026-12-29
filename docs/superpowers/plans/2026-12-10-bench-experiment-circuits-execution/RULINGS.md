# The decision record: every ruling, in the order it was made

**This is not findings and nothing here binds.** It is the record `CLAUDE.md` asks for -
*what was ruled, why, and what it would cost if wrong*. A ruling is a decision an agent took
on the owner's behalf while the plan was running, rather than stopping the plan to ask. He
reads this to find the ones that were wrong and rework them; that is the whole purpose, and
a ruling that died with a gitignored workspace would have been a decision made in secret.

Derived from `ledger.md` by `extract-rulings.py`, committed beside this file so the
extraction can be re-run and compared rather than trusted. Each block cites the `ledger.md`
line it came from - read around that line for the surrounding context, the measurements, and
the review exchange that produced it.

**ONE OF THE RULINGS BELOW WAS LATER FOUND WRONG, and it is corrected in place rather than
deleted.** R2 claimed the spec's 64:1 rate-spread figure implied an 8K stop. It does not: the
spec's own worst-case formula over its own mandated 500K pot and 10K stop gives 64.26, and
the 51:1 the code returns is the nominal ratio - a different quantity. The ruling's ACTION
was right and only its cause was wrong, which is the worse half, and the wrong cause reached
a test comment and a pushed commit message. **A decision record that silently drops its own
errors is not a record**, which is why it is still here with the strike attached.

**A second wrong call of the same session is NOT in this file**, because it was a parked
minor rather than a ruling: a claim that a symbol count moved on a page the owner had already
approved, taken from another agent's report without being derived, and refuted by
measurement. It is struck in `ledger.md` - search there for `h7-seed-prototype`. Said here
because "the wrong calls are the ones below" would otherwise read as complete, and it is not.

49 ruling blocks.

---

### ledger.md:48

- **R1 — the two missing probes.** `tests/circuits/network-probes.ts` exports
  `componentById`, `parameterOf`, `ohmsOf`, `netOfPin`, `packageNet`, `netsTouched`,
  `withResistance`, `elementLine`, `lastField`. It does **not** export `unitPin` (Task 2's
  unused-output test) or `withCapacitance` (Task 6's C11-at-1µF test). Ruling: the task that
  needs one adds it to that file, in that file's existing style — Task 2 adds
  `unitPin(network, id, unitName, pin): Connection`, Task 6 adds
  `withCapacitance(network, id, farads): Network` mirroring `withResistance`. Cost if wrong:
  a probe lands in the wrong file and a later task moves it.

---

### ledger.md:56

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

---

### ledger.md:78

- **R3 — `assertBlockingDiode`.** Named in Task 4's test, absent from its Produces block.
  Ruling: it is an export of `circuits/vco-current-drive/vco-current-drive.ts`,
  `assertBlockingDiode(network: Network): void`, throwing with the message Task 4's test
  describes. Cost if wrong: one export in the wrong module.

---

### ledger.md:82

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

---

### ledger.md:94

- **R5 — `drawingIntent()` twice.** Task 8's single test imports both circuits'
  `drawingIntent`. Ruling: import with aliases (`as lfoIntent`, `as driveIntent`); the export
  name stays identical in both files because `circuits/transistor-preamp/staged-board.drawing.ts`
  is the pattern Task 8 is told to follow exactly. Cost if wrong: a rename in one test file.

---

### ledger.md:98

- **R6 — the mandated duplication stands.** Two `parts.ts` files declaring the same passive
  specs, and a `TLC2272` spec duplicating `circuits/h7-seed-prototype/parts.ts`, are the
  plan's own call ("What I settled", bullet 3: an experiment the owner may delete must not be
  wired into the platform circuits, and that file already duplicates `NFET_LOGIC` between two
  circuits for the same reason). Ruling: the mandate stands, it is handed to each reviewer as
  a plan-mandated decision, and if a reviewer reports it as a plan-mandated Important finding
  I adjudicate it here rather than refactoring. Cost if wrong: part specs drift between two
  experiments the owner may delete.

---

### ledger.md:117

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

---

### ledger.md:150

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

---

### ledger.md:176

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

---

### ledger.md:191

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

---

### ledger.md:270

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

---

### ledger.md:282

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

---

### ledger.md:294

- **Ruling: `Corner.railVolts` is deleted and the oscillation analysis is a 5 V analysis.** The
  implementer found the field carried and never used, which reads as a rail that was stressed
  when it was not. The asymptotes come from VOH min and VOL max and the thresholds from the
  VP/VN columns, all stated at VDD = 5, 10 and 15 V only, so a 5.25 V corner needs both
  extrapolated between columns — which this project refuses. The 207 mV cycling margin is
  therefore a 5 V figure, said so in the module, and `SUPPLY.max`'s 5.25 V allocation enters
  the pin-6 budget in Task 5 where the rail genuinely appears in the arithmetic.

---

### ledger.md:323

- **Ruling on the Important finding: accepted, and it is my defect.** `BENCH.md:64-66`
  restated the 0.1 µA / 1 µA figures that `datasheet.ts` holds and then stated a conclusion
  ("a 500K pot clears the guaranteed threshold only on the room-temperature row"). My own Task
  3 dispatch asked for both. The figures are a second transcription, which is the rule this
  plan is built around; the conclusion is an agent authoring the owner's acceptance criteria.
  Fix round 2 rewords the boundary qualitatively and points at `datasheet.ts` and the test.
  The 250K build instruction stays — it is an action for a person at a bench, not a criterion.

---

### ledger.md:330

- **Ruling: two of the review's suggestions are declined, with reasons recorded so a later
  review finds them.** `faradsOf` is unconsumed in this diff and stays, because Task 6's hold
  model reads capacitances and I asked for it deliberately to avoid a second pass through
  `lib/model/read.ts`. And `BENCH.md`'s parts table keeps its values although the model holds
  them too: its reader is at a bench with a parts bin and cannot run `cmosChaosLfo()`, so a
  parts list without values is useless to him. Cost if wrong: one unused export until Task 6,
  and one list of values that could drift from the model.

---

### ledger.md:377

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

---

### ledger.md:428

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

---

### ledger.md:473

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

---

### ledger.md:499

- **Ruling: three refusal functions and a throwing `controlVolts` stand** although the brief's
  Produces block omitted them, because the brief's own tests demanded them — the same defect
  Task 4's brief had, same resolution. Deleting a component from the network in memory for the
  clamp-removed test is right; no removal probe added for one test.

---

### ledger.md:503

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

---

### ledger.md:544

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

---

### ledger.md:611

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

---

### ledger.md:631

- **Ruling: the plan's "no value fixes that" claim is FALSE and struck, not softened.** C11 at
  4.7 µF gives τ = 4.0185 s at the shortest corner and a gate peak of **3.545 V** against the
  3.0 V threshold, so it DOES hold through a 2 s rise. What is true is narrower: for any FIXED
  set of values a slow enough rise defeats the hold, because the peak goes as V·τ/T_r once
  T_r exceeds τ, hence to zero. Raising C11 buys rise-time tolerance and pays in hold length —
  the delay stays shunted longer after power-on — so it is **a trade for the owner, not a fix
  to apply**, and the permitted-power-on condition in the bench document is the cheaper answer.

---

### ledger.md:670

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

---

### ledger.md:699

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

---

### ledger.md:722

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

---

### ledger.md:771

- **Ruling against the re-review on one point:** it noted `hold.ts`'s heading leads with "WHY
  THE RELEASE POINT ERRS TOWARD A LONGER HOLD" before "AND WHERE THAT ARGUMENT STOPS", and said
  plainly it does not read as smuggling. Left alone — the limit appears in the heading, the body
  and the test comment, and tightening prose three readers have called honest is over-fitting.

---

### ledger.md:807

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

---

### ledger.md:827

- **Ruling: Task 7's VCO test asserting FOUR pins rather than the brief's three is correct and
  stays.** The core's header J1 pin 3 sits on that net too — it is what brings pin 6 out to the
  drive — and the brief missed it. The plan is corrected, not the test, and the test's comment
  now names J1 pin 3 so the fourth member reads as expected rather than as a surprise.

---

### ledger.md:852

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

---

### ledger.md:925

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

---

### ledger.md:936

- Ruling (Minor, fix): the twelve hand-listed net names at `:112-119` become a scan over the rig's
  net set for any name beginning with a prefix. The list is honest today and cannot catch the case
  it exists for — a port added to one of the three circuits later and left unbound.

---

### ledger.md:939

- Ruling (Minor, fix): `:59` names SW2 and RV5 where the code uses `shape_select` and `depth_pot`.
  **Keep both vocabularies** — `SW2 (shape_select)` — rather than dropping the designator: it is
  what a person reads off a silkscreen, and the project's rule is that the two meet in the
  `DESIGNATORS` map, not that a comment may not name both.

---

### ledger.md:943

- **Ruling, no action: the "unbound core port" and "nested LFO refused" tests stay**, although no
  edit to `rig-pt2399-core.ts` can turn them red. They exercise `include()`'s refusals, which this
  task's flat composition depends on, and the brief asked for them. **The distinction worth
  keeping: an unfalsifiable test claims to check the thing it is named for and cannot; a control
  test checks a dependency and is honest about it.** A one-line comment on each marks them so a
  later reader does not count them as coverage of the rig.

---

### ledger.md:982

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

---

### ledger.md:1037

- **Ruling on concern 1 (no red step): one targeted demonstration, not five.** Reconstructing
  "no modules" proves only that an absent file cannot be imported. The keystone is test 2, so the
  implementer must make the edit it itself named — have `intent-from-network.ts` ignore package
  pins — show the partition test FAIL, restore, and show `git diff` empty and green. **Reading
  establishes independence; only a run establishes that a fault carries through to a failure**,
  and those are different claims.

---

### ledger.md:1043

- **Ruling on concern 2 (the partition test cannot catch a wrong pin number): correct, and it is
  a property of the test's CLAIM, not a defect in it. No change to the test; the comment is
  mandatory.** Both sides derive pin numbers from the same tables, so a wrong number moves a pin
  identically on both sides and cancels. A test whose stated guarantee is wider than its real one
  is *a stale cause is worse than a stale count* exactly. The comment must say what is not caught
  and name what does catch it.

---

### ledger.md:1059

- Ruling on concern 3 (test 5 guards one rig path): fix. The single-path check becomes a scan over
  `*.drawing.ts` in the circuit directories asserting exactly the two files this task created, so
  a rig drawing under ANY name fails it. The existing no-`drawingIntent`/no-`*_DRAWING` assertions
  stay — they catch the other route to the same mistake.

---

### ledger.md:1076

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

---

### ledger.md:1101

- **Ruling (Minor 1, fix): the rig scan's comment overstates the scan, and the sentence is MINE.**
  It claims a rig drawing "under any name" fails, but `found` is filtered to the two circuit
  directories. The implementer had reported this limit correctly in its own report and then wrote
  my sentence into the comment. **Second time in two tasks I supplied a reason wider than the
  test's real guarantee** — Task 7's leaked-net scan was the first. Both times the test was right
  and my sentence was not. **The pattern to carry: when I dictate a comment's reason I am
  authoring an acceptance claim I have not checked**, which is uncomfortably close to the
  invariant this project exists to protect. The filter stays; only the comment changes.

---

### ledger.md:1109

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

---

### ledger.md:1155

- **Ruling: still do NOT use `make draw`, for the better reason.** These are off-board bench
  experiments, not boards. Declaring them boards to borrow a verb would add two entries to **the
  repository's board set**, which every sweep that enumerates boards then sees — the footprint
  name sweep among them — and would require a `tests/circuits/<board>.test.ts` per board that
  neither circuit has under that name. **That is a governance change about what counts as a board
  here, not a mechanical convenience**, and the approved spec did not ask for it. The brief's own
  "extending `draw` is a follow-on once there is a third experiment to generalise from" is right.
  Cost if wrong: the hand loop is more work and more error-prone than the verb.

---

### ledger.md:1163

- **Ruling, and it is the half the brief omits: hand-run the loop but CALL THE REPOSITORY'S OWN
  mechanical pieces rather than reimplementing them** — `repaperToUSLetter` in
  `tools/draught/draw-render.ts`, `tools/draught/draw-sheet.ts`, and the measurement suite
  (`selftest.py` FIRST, then `crossings.py`, `junction_audit.py`, `label_survey.py`). The skill is
  explicit: *"If you are ever drafting outside `make draw` ... you must call the same re-paper
  step yourself"*, because **copperhead cannot draft US Letter and silently produces A4** —
  `hints.paper: "USLetter"` is ignored, and the owner has no A4 printer. Reimplementing any of
  this by hand is how a page comes out on the wrong paper with nothing reporting it.

---

### ledger.md:1171

- **Ruling on the brief's step 6 / step 7 conflict**, which are in tension as written: step 6 says
  commit the repair and the page together, step 7 says the page is committed under `drafted/`
  **only after** his verdict. **Resolution: commit now, under `drafted/<name>/<name>/`, with
  `RECORD.md` stating the status as UNREVIEWED and carrying the sha256 the verdict will bind to.**
  This satisfies both: the owner's own rule that the repair must not live only in a scratch
  directory a plan's end deletes (*"we should keep the repair info committed. That's important
  work we shouldn't lose."*), and `EVALUATING-DRAWINGS.md` §5, under which **an agent may say a
  drawing is unreviewed and may never say it is ready.** Committing an artifact is not claiming a
  status; the status is a line in `RECORD.md` and only he writes the verdict.

---

### ledger.md:1197

- **Ruling: record the words, do not name the state.** `verdicts.md` is explicit that the status
  vocabulary is deliberately absent because *"an agent may not author the vocabulary its own output
  is judged in"*, and that **an agent reasoning about whether a new phrase amounts to approval
  already has its answer — it does not, and the question goes to him.** So "looks good" is written
  down verbatim and the word *approved* appears nowhere; whether it carries what the 2026-10-29
  ruling gave *"serviceable"* / *"MUUUUCH better"* (fit to print and build from) is a question put
  to him, not a thing inferred here. Cost if wrong: one more question of his attention. The
  opposite error — writing "approved" myself — would be the invariant breach this file exists to
  prevent, and it has been attempted four times before.

---

### ledger.md:1258

- **Ruling: the implementer does not touch `docs/schematic/verdicts.md`.** The fix dispatch says so
  explicitly. An agent must not edit the record of the owner's own words, and the fix-loop rule
  against controller fixes yields to the stronger rule here. Cost if wrong: one file's corrections
  are mine and skip the implementer's eyes — mitigated by the re-review seeing them in the diff.

---

### ledger.md:1318

- **Ruling on the one decision the implementer left me: accept the loud refusal.** `_check_withheld`
  reads `build/draw/<name>.intent.json`, which `replay.sh` produces in the same run but which is
  gitignored, so `repair.py` run standalone on a fresh checkout now refuses — naming `draft.ts` as
  the remedy — rather than skipping the check. **That is this project's stance and not a
  regression:** refuse rather than guess, a fallback is loud or it does not exist, and a skipped
  check must never look like a passing one. The documented path (`replay.sh`) produces the file
  before the check needs it, and both replays pass. Cost if wrong: one more prerequisite on a script
  nobody is expected to run standalone, and the refusal says how to satisfy it.

---

### ledger.md:1578

- **Parked, Ruling: the plan document's stale interface sketch stands.**
  `docs/superpowers/plans/2026-12-10-bench-experiment-circuits.md:315` still lists `hysteresisTyp`
  in a `Figure` interface sketch, and that figure is now deleted — it was read by nothing. **The
  plan is a historical document: it records what was planned, and editing it after execution to
  match the code destroys the record of the deviation**, which this repository treats as the thing
  worth keeping. The deletion and its reason are in the fix report and in this ledger, both
  committed in the execution record. Cost if wrong: a later reader of the plan re-adds a figure
  nothing reads, and the test that would have justified it now reads the two figures that replaced
  it.

---

### ledger.md:1587

- **Parked, Ruling: the weak not-equal check at `cmos-chaos-lfo-oscillation.test.ts:138` stands.**
  `not.toBeCloseTo(..., 0)` would miss a ratio within 0.5 of the nominal. It is redundant rather
  than load-bearing: the line two above it pins the worst case at **64.26 to two decimals** and the
  nominal is **51.00**, so the two cannot come within 0.5 while the primary assertion holds. The
  weak check documents that they are different quantities; the strong check is what fails. Cost if
  wrong: nothing, unless the primary assertion is deleted — in which case the weak one going with
  it is the right outcome anyway.

---

