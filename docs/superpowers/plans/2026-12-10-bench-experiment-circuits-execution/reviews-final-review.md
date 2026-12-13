# Final whole-plan review — bench experiment circuits

**Range:** `7330d18c..05a930a5` (40 commits). **Branch** `feature/pt2399-core`.
**Spec:** `docs/superpowers/specs/2026-12-09-off-board-experiments-design.md` (revision 5), read in
full and treated as binding where the plan disagrees.
**Read-only.** `git status --porcelain` empty at start and at end. HEAD, index and branch untouched.
Three scratch mutants were built under `/private/tmp/claude-501/s/033689413881/scratchpad/`; nothing
in the working tree was modified.

**On the scoping ruling:** accepted, and checked rather than trusted. The out-of-directory footprint
is `lib/model/read.ts` (33 lines, new), `lib/model/index.ts` (+1 re-export), and the two
`draughting/pages/` fixes. I read all four. `git diff --name-only 7330d18c..HEAD` shows nothing else
outside `circuits/{cmos-chaos-lfo,vco-current-drive}/`, `docs/{cmos-chaos-lfo,vco-current-drive}/`,
`drafted/{cmos-chaos-lfo,vco-current-drive}/`, `tests/circuits/`, `docs/schematic/verdicts.md` and the
plan document. The scoping hides nothing I can find.

**Counts: 0 Critical, 3 Important, 11 Minor.**

---

## Strengths

Named specifically, because several of these are the reason the Important list is short.

- **Every pin-number claim in the diff is verified against the installed symbol libraries, and all
  of them hold.** I re-derived each from
  `/Applications/KiCad/KiCad.app/Contents/SharedSupport/symbols`: `Switch:SW_SP3T` has pin 3 alone at
  x = −5.08 (the pole) with throws 1, 2, 4 — exactly what `cmos-chaos-lfo.ts:178-179` wires;
  `Switch:SW_SPDT` has pin 2 alone at x = −5.08, which is the common `shape_select` uses;
  `Diode:1N4148` resolves through `1N4001` to K=1/A=2, matching `parts.ts:82`;
  `Transistor_BJT:2N3904` resolves to E=1/B=2/C=3, matching `parts.ts:81`;
  `Transistor_FET:2N7000` is S=1/G=2/D=3, matching `NFET_PADS`; `Amplifier_Operational:TLC272`
  resolves through `LM2904` to 1/2/3, 5/6/7, 4/8, matching `OPAMP_DUAL.symbolPins` field for field;
  and `4xxx:40106`'s seven units carry (1,2), (3,4), (5,6), (8,9), (10,11), (12,13), (7,14) — exactly
  `HEX_SCHMITT.symbolPins`. This is the "verify names against the thing itself" rule honoured
  completely, across 30-odd claims, with no exception.
- **The analysis modules compute where the design documents merely quote, and the one case where
  computing contradicted the plan was escalated rather than reconciled.** `periodSpread()`
  (`oscillation.ts:151-173`) searches the threshold envelope on a 1 mV grid with the hysteresis
  constraint enforced at *both* ends, and found that the plan's slowest pair (3.6 V, 0.9 V) is a
  2.7 V hysteresis against a stated 1.6 V maximum — a pair the part cannot have. I reproduced the
  corrected figures independently: slowest 1.5163 at (2.500, 0.900), fastest 0.2403 at (2.650,
  2.350), spread 6.311:1. The ruling at `progress.md:256` is right and the plan text was wrong.
- **The refusals teach, and I confirmed one refuses exactly where it says it does.**
  `assertFloorClears` claims it refuses *at* note 5's floor and not only below it; I sized R9 so the
  worst case lands on 1000.000000 Ω and it threw. Its message names the note, says the bound is not
  the knob's business, and lists the four measurements (pin voltage, sink current, supply current,
  clock, staged loads) that must exist before anyone argues — all four asserted at
  `vco-current-drive-budget.test.ts:142-144`.
- **`assertRingClosed` is derived from the nets, not from the map it checks, and it caught both
  mis-wirings I built.** Feeding A's coupling resistor from C's output instead of the CHAOS wiper
  refused with *"oscillator "a" is driven by "c" in the nets but OSCILLATORS declares "b""*; feeding
  it from A's own output refused as undriven. The test's literal expected map
  (`cmos-chaos-lfo.test.ts:103`) is what stops the two derivations agreeing with each other.
- **The one-reader extraction is a real supersede-means-delete.** `tests/circuits/pt2399-datasheet.ts`
  took the Table 1 parser, the implied-voltage derivation and the floor out of
  `pt2399-pin6-current.test.ts`, and the diff shows the originals *deleted*, not left as stubs. The
  former hard-coded `FLOOR_OHMS = 1000` is now `noteFiveFloorOhms()`, parsed from note 5's own
  sentence. Every reader takes an optional path and
  `pt2399-datasheet.test.ts:59-80` points seven of them at mutilated copies and asserts each throws
  naming both its anchor and the file.
- **`permittedRiseSeconds` binds a bench-document sentence to an assertion, in both directions.** It
  parses `BENCH.md`'s one sentinel line, refuses on a reshaped line (no bold markers) rather than
  accepting it, and resolves its path from the module so `process.chdir(tmpdir())` cannot change the
  answer — all three asserted at `vco-current-drive-hold.test.ts:160-188`. This is the best thing in
  the diff: a prose condition that cannot drift from the arithmetic silently.
- **The HEAD commit is a self-correction of exactly the defect class the plan was hunting.**
  `bench-repair-opgen-copies.test.ts:44-66` had read `toBeGreaterThan(0)`, which passes with one
  copy in precisely the situation the test exists to catch; it now throws below two with a message
  saying to delete the test file rather than leave a check that compares nothing. The comment says
  plainly that the defect was committed inside the file added to close that class.
- **The ERC gate added to `verify.sh` works, and I measured it.** On a scratch copy with the `CV_OUT`
  label deleted, `netcompare.ts` reported *binding differences 0* and `kicad-cli sch erc` reported
  *errors 1* — `verify.sh` failed, naming the step. The record's claim at
  `drafted/cmos-chaos-lfo/cmos-chaos-lfo/RECORD.md:176` reproduces exactly.
- **Both `draughting/pages/` fixes are honest about what they got wrong the first time.**
  `pins.py`'s header records that the original repair added a `--prefer-lib` escape hatch which
  "would have written the WRONG positions into the page and wired an error amplifier's inputs
  backwards", that it is deleted rather than stubbed, and that the lesson is *"a guard firing was
  read as evidence about the tool it guards rather than about the guard."* `counts.py`'s comment
  replaces a wrong list of affected pages with a re-derivable criterion — and I re-derived it: the
  affected committed `drafted/` pages are the **five** Pultec pages, `transistor-preamp-staged` and
  the two new ones, and `drafted/h7-platform/h7-carrier/carrier.kicad_sch` is indeed unchanged,
  matching `copperhead_power:` only inside its `lib_symbols` cache with zero instances. Both halves
  of the corrected claim hold.
- **`EVALUATING-DRAWINGS.md` compliance is clean, including the part that is checkable from
  outside.** I grepped every authored file in the range for the §2 vocabulary: every hit is a quote
  of the owner, a citation of the rule itself, or "worse" used about a *check*. The verdict entry in
  `verdicts.md` records his words verbatim, declines to name a state, records that the crops went out
  after the verdict as a defect in the handover, and says the finding came from the task reviewer and
  not from the writer. The four sha256s the verdict is bound to are unmoved — I checked all four.
- **Housekeeping is clean across the board.** `bun run typecheck` passes; no `any`, no `as Type`, no
  `@ts-ignore` anywhere in the range (every grep hit is prose); every relative import carries its
  `.ts`; `docs/known-gaps.md` untouched; no `bomConditions`, no `railBoundResistorWatts`, no
  `boards/` entry, no change to `circuits/pt2399-core/`; no AI attribution on any of the 40 commits;
  every authored `.ts` under 500 lines (largest 326). The ten test files run 98 pass / 0 fail.

---

## Issues

### Critical

None.

### Important

#### I1. `tests/circuits/cmos-chaos-lfo-oscillation.test.ts:109` — the stated cause of the spec's 64:1 is wrong, and ruling R2 is wrong with it

**What's wrong.** The comment reads *"The spec's 64:1 implies an 8K stop; the parts table both
documents mandate is 500K with 10K."* Ruling R2 (`progress.md:56-64`) says the same, and so does the
commit message of `2e20fee0` (*"The spec's 64:1 implies an 8K stop; the parts table is 10K"*).

It does not imply an 8K stop. The spec's 64:1 reproduces exactly from the spec's **own stated
worst-case formula**, with the 500K pot and 10K stop both documents mandate. The spec
(`2026-12-09-off-board-experiments-design.md:372`) states `R_t = 1.2 × pot + 1.05 × stop` with the
coupling resistor at −5 %. Taking that over the fast end at `0.95 × stop`:

| | computed | the spec's figure |
| --- | --- | --- |
| 500K + 10K, worst R ratio | **64.26** | **64:1** |
| 10 µF slowest | **4.959 s** | **4.96 s** |
| 10 µF fastest | **77.2 ms** | **77 ms** |
| 1M + 10K, worst R ratio | **127.42** | **127:1** |

Four independent figures, all reproducing. There is no inconsistency in the spec and no 8K stop
anywhere. `rateRangeRatio`'s docstring is honest — it says "at NOMINAL values" — so the function is
fine; the comment invented a defect in the spec to explain a difference that is just two different
quantities.

**Why it matters.** `CLAUDE.md`: *"A STALE CAUSE IS WORSE THAN A STALE COUNT... a stale count
misleads about progress; a stale cause sends the next agent after a rule that is not there."* The
next reader goes looking for an 8K stop. Worse, the real finding was available and was not taken:
the spec's 64:1 **is** reproducible from the model at the corner the spec names, so a falsifiable
assertion of the spec's own claim was one line away and instead the test asserts a nominal 51:1 that
neither document states.

**How to fix.** Correct the comment to say what is true — that 51:1 is the nominal ratio and the
spec's 64:1 is the same parts at the spec's worst-case corner (1.2 × pot + 1.05 × stop over
0.95 × stop = 64.26) — and add that corner as a second assertion, so the spec's figure is held by a
check rather than explained away. The commit message cannot be rewritten; the correction belongs in
the comment, which is where the next reader will look.

#### I2. `tests/circuits/vco-current-drive-budget.test.ts:261` — the reach assertion cannot fail

**What's wrong.** `expect(reach).toBeLessThan(senseOhms(net, 1) / senseOhms(net, 0))`. Writing
`a = V_ctrl/R_sense(0)`, `b = V_ctrl/R_sense(1)`, `c = V₆/R10`, the assertion is
`(a+c)/(b+c) < a/b`, which reduces to `bc < ac`, i.e. to `R_sense(1) > R_sense(0)`. V_ctrl cancels;
R10 cancels except for being positive. **It is an identity of the formula's shape, not a property of
this circuit.** The ledger's own ruling (`progress.md:597-612`) reached the same algebra, and I
confirmed it empirically — the inequality holds at R10 = 1 kΩ, 47 kΩ, 4.7 MΩ, 4.7 GΩ and 4.7e15 Ω,
and at R9 = 100 Ω, 470 Ω, 10 kΩ, 19 kΩ.

The sharper version, which the ruling does not state: **R10 at 4.7 MΩ — a hundred times its fitted
value — still passes**, with reach rising from 8.0956 to 17.4448. This gate cannot detect a 100×
error in the resistor whose cost it claims to measure.

**Why it matters.** The comment above it names a figure — *"the sweep reaches 8.1x from its fast
end, against R_sense's own 17.7x"* — that nothing asserts. That is a measurement in prose, which
`CLAUDE.md` sends to a tool or a test, and it is the figure the plan cites as what D2 and R10 cost.
The two assertions beside it (lines 258 and 255-256) are real; this one is the hole.

**How to fix.** `expect(reach).toBeCloseTo(8.0956, 3)` (verified: 8.09564 with the committed
network). Keep the inequality if you like the statement, but the absolute is the gate.

#### I3. Neither committed page is compared against its model by anything automated

**What's wrong.** `tests/circuits/drafted-kicad-round-trip.test.ts` is, in its own words, *"the only
proof that KiCad reads a committed `drafted/` page the way the circuit means it, running inside
`bun test`"* — and its subject is *"the sheet each board declares as its `sch`"*. Neither bench
experiment is a board (deliberately — ruling at `progress.md:1141`), so neither page is in it. I ran
it: 22 pass, and neither new page appears. The equivalent comparison exists only in each page's
`repair/verify.sh` and `repair/replay.sh`, both hand-run. The ledger records this as the parked minor
at `progress.md:1416` and both `RECORD.md` files carry it as I2, "recorded not closed".

**Why it matters.** Edit a value in `circuits/vco-current-drive/vco-current-drive.ts` and `bun test`
stays green, `make check` stays green, and two pages carrying an owner verdict silently stop saying
the circuit the model says. This is the suite-level form of *"a skipped check must never look like a
passing one"*, and the owner's verdict is what makes it expensive: his judgement is bound to those
exact bytes, and the thing that can invalidate them is a one-line edit with no alarm. A reasonable
person with these files would expect the opposite.

I am not calling this fix-before-merge, for three reasons: the comparison exists and I ran it
successfully (`verify.sh` reports 21 components, 20 nets, binding differences 0 on both pages);
`replay.sh` step 2 refuses if the committed `intent.json` has drifted from the model, so the drift is
detectable by a committed artifact; and the gap is recorded in the two places `CLAUDE.md` sends a
defect you are not fixing. But it is the one item I would want a named follow-on for before this
pattern is repeated for a third experiment.

**How to fix.** A test that, for each `drafted/<c>/<c>/`, exports the sheet with `kicad-cli` and runs
`compareSheetToModel` against the circuit's `Network` — about thirty lines reusing
`lib/kicad/sheet-agreement.ts` and `pinNumbersFromTable`, which `repair/netcompare.ts` already does
per page. Driving it off the `drafted/` directory tree rather than off the board set is what makes it
cover a non-board.

### Minor

#### M1. Four declared figures that nothing reads, and the test they exist for uses literals instead

`circuits/cmos-chaos-lfo/datasheet.ts:30` (`vpTypAt5V`), `:33` (`vnTypAt5V`), `:36`
(`hysteresisTyp`) and `:58` (`SUPPLY.max`) have **zero** references outside their own file — I
counted across `circuits/`, `lib/`, `tools/` and `tests/`. `SUPPLY.max`'s only mention anywhere is
`oscillation.ts:23`, a comment explaining why it is *not* used.

The module docstring says the typical thresholds *"are carried so a test can show what the wrong
pair to design against would have claimed"* — but
`cmos-chaos-lfo-oscillation.test.ts:87-88` writes `periodCoefficient(2.9, 1.9)` and
`periodCoefficient(3.6, 0.9)` as literals. The one purpose the figures were declared for is served
with magic numbers, so the figures are dead and the numbers are untraceable. The sibling file states
the rule this breaks: `vco-current-drive/datasheet.ts:16` — *"Nothing is declared here that no module
reads."*

**Fix:** read `CD40106B.vpTypAt5V.value` / `vnTypAt5V.value` in that test (which also serves the
docstring's stated purpose), and delete `hysteresisTyp` and the LFO's `SUPPLY.max`. Supersede means
delete. This also absorbs the parked minor at `progress.md:241` about `vpTypAt5V`'s page citation —
a figure nothing reads does not need its citation adjudicated.

#### M2. `assertBaseDriveClears` is never exercised at the lowest rail the design declares

`budget.ts` declares two corners, `NOMINAL` (5 V) and `WORST_CORNER` (5.25 V), and every call site
passes one of them. For the base drive, a **higher** rail helps: available current rises ~83 µA/V
while needed rises ~3.5 µA/V. The adverse rail is the low one, and the design already declares it —
`datasheet.ts:92`, `SUPPLY.lowestBenchRail` 4.5 V, which `hold.ts`'s `SHORTEST` corner uses. Measured
at 4.5 V with the summer at −5 % and the clamp at +5 %:

| R9 | available | needed (hFE 40) | ratio |
| --- | --- | --- | --- |
| 1K2 (fitted) | 208.5 µA | 17.0 µA | **12.29×** |
| 470 Ω | 208.5 µA | 43.3 µA | 4.81× |
| 220 Ω | 208.5 µA | 92.6 µA | 2.25× |
| 150 Ω | 208.5 µA | 135.8 µA | **1.54×** |

Every row clears, so the conclusion is unchanged and nothing electrical is at risk. But the
comment at `vco-current-drive-budget.test.ts:190` — *"At the worst corner too... the rail and V_ctrl
both move against it"* — is loose: the rail moves *for* it, and the genuinely worst declared rail is
not tested. **Fix:** add a `LOWEST` corner to `budget.ts` and assert `assertBaseDriveClears` there
too; correct the comment to say that V_ctrl's rise outweighs the rail's at 5.25 V and that the low
rail is the adverse one.

#### M3. The LFO cycling analysis deviates from the spec's stated test condition, and the record does not say which way

The spec's Tests section requires the coupling ratio asserted *"with the rate pot at maximum, the
coupling resistor at −5 %, **the rail at 5.25 V** and input leakage at the datasheet maximum."*
`oscillation.ts:20-26` runs it at 5 V and says why: VOH/VOL and the VP/VN columns are stated at
VDD = 5, 10 and 15 V only, so 5.25 V means extrapolating between columns, which the project refuses.
The ruling at `progress.md:280` is **right** and I would not change it.

What is missing is the direction. Scaling VOH/VOL with the rail (the extrapolation the ruling
declines, done here only to size the omission): the low asymptote goes 0.6931 V → 0.7251 V, so the
margin to VNmin falls from **207 mV to 175 mV** — the untested corner is more adverse on the binding
side, by 32 mV, and still clears. A later reader needs that to know the omission is safe. **Fix:** one
sentence in `oscillation.ts`'s RAIL paragraph saying the untested 5.25 V corner is the adverse one on
the low side and that a rail-scaled estimate still clears VNmin; cite it as an estimate, not an
assertion.

#### M4. `tests/circuits/vco-current-drive-budget.test.ts:131` — a tautology

`expect(floorOhmsWorstCase(net)).toBeCloseTo(ohmsOf(net, "sense_floor_resistor") * (1 - TOLERANCE.resistor1pct.value), 6)`
restates `floorOhmsWorstCase`'s body (`budget.ts:85`) exactly. It cannot fail for any network or any
tolerance. Harmless — lines 129 and 130 pin the absolute 1188 Ω and the inequality against note 5 —
but it is a check that cannot fail sitting beside two that can, in the plan whose highest-value
finding was that class. This is the parked minor at `progress.md:409`. **Fix:** delete it.

#### M5. `opgen.py` is 522 lines, in two copies

`drafted/cmos-chaos-lfo/cmos-chaos-lfo/repair/opgen.py` and its VCO twin are 522 lines each, over
`CLAUDE.md`'s 500-line ceiling. `bench-repair-opgen-copies.test.ts` already names the right remedy —
promotion into `draughting/pages/` — and `TOOLING.md`'s rule (two sightings make a pattern) is
already satisfied. **Fix:** promote it, which closes the size overrun and the duplication in one
move; until then the identity test is the correct holding action.

#### M6. The pinned toolchain is named on the replay path and checked nowhere on it

`repair/REPLAY.md:9` lists *"the pinned toolchain in `draughting/tools.lock.json`"* among what the
replay reaches outside its directory, and neither `replay.sh` nor `verify.sh` consults it.
`tools/draught/draw-draft.ts:252` declares `DRAFT_TOOLS = ["copperhead"]` so that *"`tools/cli/draw.ts`'s
pre-draft gate can refuse on these"* — but these pages were drafted through `draftRenderMeasure`
directly from `repair/draft.ts`, which bypasses that gate. Neither `RECORD.md` records that
`make draught-doctor` ran or at what versions, although `TOOLING.md:216` makes it step 1 of the loop.
This is the parked minor at `progress.md:1414`.

Mitigating, which is why this is Minor and not Important: `replay.sh` step 4 compares bytes, so a
toolchain drift fails loudly rather than passing quietly; the pinned versions (copperhead 0.12.0,
akcli 0.22.0, kicad-cli 10.0.5) are recoverable from the committed `draughting/tools.lock.json` at
these commits; and the spec's Constraints record a `make draught-doctor` pass dated 2026-12-10, one
day before the drafts. **Fix:** a `bun "$root/tools/cli/draught.ts"` line at the top of `replay.sh`,
and one line in each `RECORD.md` naming the three versions. Alternatively reword `REPLAY.md:9` to say
the replay reaches the *installed* toolchain and that a mismatch surfaces as the byte comparison
failing — the honesty fix is as good as the gate here.

#### M7. `panelPotDivider` / `panelPotRheostat` duplicated verbatim

`circuits/cmos-chaos-lfo/parts.ts:72-85` and `circuits/vco-current-drive/parts.ts:86-99` are
character-identical, and the rheostat strap idiom has a third instance in
`circuits/transistor-preamp/parts.ts` (both files cite it). Ruling R6 (`progress.md:67-75`) mandates
the duplication and asks a reviewer reporting it to let the controller adjudicate, so I am narrowing
rather than contesting: **the part specs are right to duplicate** — which package and symbol an
experiment fits is that experiment's own fact, and the stated reason (an experiment the owner may
delete must not be wired into the platform circuits by an import) is sound. **The two builders are
not part specs.** "Wire a pot's wiper to its cw end so it fails to maximum" is circuit-agnostic model
construction, which is exactly the argument ruling R4 used to move `ohmsOf`/`faradsOf` into
`lib/model/read.ts` (*"reading a parameter numerically off a `Network` is core model
functionality"*). The asymmetry is the finding. **Fix:** either move the two builders beside
`lib/model/read.ts` and keep the specs local, or record in R6 why construction helpers are treated
differently from readers. Low stakes — four lines of behaviour, in three places.

#### M8. C6: the model forbids a part that would be correct, and the owner has not been asked

`cmos-chaos-lfo.ts:204` declares `shape_smoothing_cap` 10 µF on `Device:C`, and
`cmos-chaos-lfo.test.ts:201-213` asserts every capacitor is on the non-polarized symbol. CV_SMOOTH
swings 0 → 5 V and never goes negative, so an electrolytic with its plus end on CV_SMOOTH is
electrically fine — and a 10 µF non-polarized part is physically large, which is why `BENCH.md`
calls the film requirement a cost for C1–C5. `BENCH.md`'s dielectric table covers C1–C5 and not C6,
so the person at the bench gets no guidance on the one cap where the choice is genuinely open. The
ledger (`progress.md:195`) identified this correctly as *"an owner question, not an agent's"*. It has
not been put to him. **Fix:** put it to him; do not decide it. Either answer is a one-line change.

#### M9. `bench-repair-opgen-copies.test.ts` — a filtered run of the identity test alone is still vacuous

The count guard and the identity assertion are two sibling `test()` blocks, so
`bun test -t "byte-identical"` runs the identity test with the guard skipped, and with one copy
`new Set([oneDigest]).size === 1` passes. The HEAD commit fixed the `> 0` defect inside the guard;
the ordering dependency between the two tests survives it. This is the parked minor at
`progress.md:1413`. **Fix:** throw on `copies.length < 2` in the `describe` body, or inside the
identity test as a precondition, so no invocation can reach the comparison without the count holding.
Low stakes — a filtered run is a developer action, not a gate.

#### M10. A renamed label passes the whole verification set, which is recorded and worth restating

`drafted/cmos-chaos-lfo/cmos-chaos-lfo/RECORD.md:177` records that renaming the `CV_OUT` label to
`WRONG_NAME` leaves netcompare at 0 binding differences **and** ERC at 0 errors. I reproduced both
on a scratch copy: `verify.sh` runs to *"every step ran"* with the page naming the wrong net. The
cause is correct and recorded in `opgen.py:157-172` — `compareSheetToModel` reduces every net to a
sorted member string, so net names never enter it, and a one-pin net reads the same whatever its
label says. The generation-time half is closed by `Wiring._check_withheld`, which binds the label
name to the full intent; the hand-edit half is caught only by `replay.sh`'s byte comparison, not by
`verify.sh`. No fix asked for — the record is honest and the guard is real. Restated here because
`verify.sh`'s header says *"a skipped check can never print a result that looks like a pass"*, and
this is a case where every step ran and the page was wrong. One sentence in that header pointing at
`RECORD.md:177` would close the gap between the two documents.

#### M11. The verdict rests on a view that both records say could not resolve the repairs

`verdicts.md` records this itself and names it a defect in the handover: the two whole-page PNGs went
out, `TOOLING.md` step 6 requires the crops of every changed region too, and both records state that
all three repairs this loop made were invisible at whole-page zoom
(`drafted/cmos-chaos-lfo/.../RECORD.md:151`, `drafted/vco-current-drive/.../RECORD.md:155`). The
crops were sent after the verdict carrying the question of whether it still stands, and **no answer
is recorded.** I am not advancing or questioning any status — `EVALUATING-DRAWINGS.md` §5 reserves
that — only noting that the record currently has an open question in it, which is a thing a merge
decision should see. No fix: the remedy already happened and the answer is the owner's.

---

## Declined to judge

One line each, with the reason. Nothing is dropped silently.

1. **Whether either drawing is any good, in any respect.** `EVALUATING-DRAWINGS.md` §1 — I am not a
   qualified reviewer of a drawing, and §2's vocabulary is forbidden to me.
2. **Whether *"looks good"* amounts to approval.** `verdicts.md` is explicit that an agent reasoning
   about whether a new phrase amounts to approval already has its answer; it is the owner's to say.
3. **Whether the crop-level re-ask changes the verdict.** §5 — status is state the reviewer writes.
4. **Whether R9 may drop below 1K2.** Open owner question in the spec, and `CLAUDE.md` forbids the
   agent producing an artifact from authoring its acceptance criteria.
5. **Whether the first bench task may run on the owner's fabricated board.** Open owner question;
   his hardware.
6. **Whether the circuits will oscillate, wander or lock on a bench.** Both `BENCH.md` files and both
   module comments say this is a bench outcome no test here asserts. Correct, and not reviewable.
7. **Whether V₆ really is 2.49 V.** Not stated by the manufacturer; the figure is derived from the
   committed transcription and the bench measurement is what settles it.
8. **The 17 pre-existing `h7-seed-*` / `h7-module-*` failures** and the pre-existing footprint sweep
   failure (`progress.md:136`). Outside this range; I confirmed no file this plan touches is in them.
9. **The 27 group-3 geometry failures ruled a local toolchain mismatch (`progress.md:838`).** Not
   reproducible read-only without changing the installed toolchain, which is out of scope.
10. **The 671 commits and 2,480 files between `main` and this branch.** Each had its own final
    review; re-reviewing them is not this pass.
11. **`circuits/pt2399-core/pt2399-core.kicad_pcb` and `boards/pt2399-core/`.** Forbidden by the
    brief; untouched by this range, which I verified.
12. **Whether `make draw` should be extended to cover bench experiments.** The ruling at
    `progress.md:1141` declines it as a governance change about what counts as a board; I agree it is
    not this plan's to make, so I take no position on the governance question itself.
13. **The dielectric of C1–C5.** Not expressible in the model (`part.value` is refused on a
    capacitor, `PartSpec` has no dielectric field) and the requirement is correctly relocated to
    `BENCH.md`'s parts table.
14. **`counts.py`'s remaining hole** — a third drafter with a third library name is still missed. The
    comment says so and calls it a hole in the whitelist; no third drafter exists, so there is nothing
    to judge.
15. **Whether the two `RECORD.md` files' geometry figures are correct.** They are measurements taken
    by hand in the loop per `TOOLING.md`; re-taking all of them would mean re-running the measurement
    suite on both pages, which contends for `kicad-cli` and was out of proportion. I verified the two
    figures that gate something (the ERC error count and the netlist comparison) by running
    `verify.sh` on both.

---

## Recommendations

1. **Close I3 with a named follow-on before a third experiment is filed.** The convention this plan
   establishes is the deliverable, and the convention currently has no automated model-to-page check
   in it. Thirty lines driven off the `drafted/` tree rather than the board set.
2. **Take I1's correction as a worked example, not just a comment fix.** The spec's 64:1 was
   reproducible all along; the ruling reached for an inconsistency in the spec instead of the spec's
   own stated corner. The general lesson — when a document's figure disagrees with yours, try
   reproducing it at the conditions the document states before concluding the document is wrong — is
   worth a line in the execution record, because this plan otherwise got that right five times.
3. **Fold M1, M4 and M9 into one tidy-up commit.** Three dead or tautological things, all one-line
   deletions, all in the same defect family the plan spent nine findings on.
4. **Put M8 to the owner in the same breath as the crop re-ask.** It is a one-line question about
   one capacitor, and he already has an open message.
5. **Do not revisit R6 beyond M7's narrowing.** The mandated duplication of part specs is correct
   and the reasons are recorded; only the two builders are worth moving, and only if it is cheap.

---

## Assessment

**Ready to merge? With fixes.**

The engineering is strong and unusually well evidenced. Every verifiable claim I checked against the
world — thirty-odd KiCad pin numbers, the sha256s the verdict is bound to, the four datasheet figure
groups' page citations, the ERC gate's behaviour, the affected set of the `counts.py` fix, the
corrected period spread, the refusal-at-equality of the floor check, two deliberate mis-wirings of
the ring — came back as the diff says it is. The refusals teach, the analysis modules compute rather
than quote, the one-reader extraction deleted what it superseded, and the plan's own hunt for
unfalsifiable assertions produced a genuine self-correction at HEAD. There are no Critical findings
and nothing here is electrically unsafe.

The two fixes I would want before merge are both one-liners and both in the class this plan was
hunting: **I2**, a gate that cannot fail where the comment names a figure nothing holds; and **I1**,
a wrong cause committed to a comment and to a ruling, where the right answer makes the spec's figure
assertable instead of explained away. **I3** is the finding I would not let out of sight: two pages
now carry an owner verdict and nothing automated notices when the model stops agreeing with them.
It is recorded in the two places the project requires, the comparison exists and I ran it, so it does
not block — but it is the first thing the next experiment will need.

The eleven Minors can all ship. Most are deletions.

**`git status --porcelain`:** empty.
