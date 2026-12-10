# Bench experiment circuits, and the first two: `cmos-chaos-lfo` and `vco-current-drive`

**Status:** design, awaiting owner approval. Nothing is built from this yet.

**Revision, 2026-12-10.** The first draft of this document was committed at
`f7bac8cd` knowing it needed a pass. Three things have changed, and each is
recorded in place rather than quietly edited away:

1. **The supply is one 5 V rail, not ±12 V.** This follows from the owner
   asking whether we could build our own LFO: once the modulation source is
   ours, nothing in the circuit needs a bipolar supply, and the core board
   already has 5 V. This removes two of the three open owner questions.
2. **This is two circuits, not one.** The LFO is its own circuit feeding the
   current drive.
3. **The vocabulary follows `feature/digital-pedal-platform`**, merged at
   `4ebfa52b`, rather than a parallel one invented here. See "Vocabulary".

## Intent, and why now

The owner wants to modulate the PT2399's delay clock, on a breadboard, against
the fabricated `pt2399-core` board. He expects this to be the first of several
bench experiments against that board, and said plainly what makes the filing
question hard:

> *"I won't know the final disposition of any of them until I've tinkered with
> them."*

So the repository needs somewhere to keep a bench circuit that is a first-class
model with a schematic he can read at the bench, **and** that costs nothing to
graduate into a built board or to abandon. A home that forces the disposition
decision up front is the wrong home, because that decision is the one he cannot
make yet.

The circuit exists because `pt2399-core` brings pin 6 out raw: the `VCO` net's
only other member is `U1.6`, so the delay-time control element is entirely off
the board by the board's own design. Whatever gets hung on J1 pin 3 *is* the
delay-time control.

**And the character is specified.** The owner: *"I am not looking for hifi
sound. I'm looking for weird and unpredictable."* That is a design input, not a
tolerance. It is why the oscillator core is three cross-coupled CMOS inverters
rather than one clean triangle generator: **a single oscillator is periodic, so
it is predictable by construction**, and no choice of waveform shape changes
that. Unpredictability has to come from the structure.

## Vocabulary

**`off-board` is already taken, and this document does not take it.** On the
platform branch `circuits/h7-seed-bench/off-board.ts` means *panel hardware on
flying leads wired to on-board junction pads* — a DC jack, a pot, a footswitch —
with `OffBoardItem`/`OffBoardFit` types and a `wiring` map. That is not what
these circuits are. The first draft of this document used "off-board experiment"
for a plug-in circuit, which would have put two meanings on one word. **The term
here is "bench experiment".**

**`rig` IS adopted, in that branch's established meaning.**
`circuits/h7-seed-bench/rig.ts`: *"the board plus each off-board item's fitted
part, each of its pins on the net of the junction pad it is wired to. It is the
circuit a person builds on the bench."* Compose, bind, and let a check compare
the result — the same thing this document needs, so it reuses the word rather
than coining one.

## Goals

1. **Two circuit models** in `circuits/`, built from this repository's own model
   vocabulary: a modulation source and a pin-6 current-drive interface.
2. **A rig** composing `pt2399-core` with both, binding declared ports, so the
   pairing is checked by `done()` rather than discovered at the bench.
3. **KiCad schematic pages** he can read while wiring, produced through
   `TOOLING.md`'s draughting loop. The verdict on every page is his.
4. **A bench procedure** carrying the measurements the component values depend
   on, with somewhere to record the readings.
5. **A convention for bench experiments generally** — where they live, how they
   declare what they attach to, and how they graduate — demonstrated by two
   circuits rather than asserted in the abstract. Two matters: it is the chained
   case, experiment → experiment → host, that one circuit cannot exercise.

## Non-goals

- **No BOM gate, and no `bomConditions` export.** `CLAUDE.md` records the
  owner's ruling that a fully specified BOM binds where someone else sources and
  places the parts; it does not bind a hand-built circuit. Parts carry an `mpn`
  where one is genuinely known and nothing is gated on sourcing.
- **No rail-bound resistor wattage check.** `railBoundResistorWatts` assumes the
  worst case is the whole rail across any resistor. That was the wrong
  instrument on ±12 V and it is still the wrong one on 5 V; nothing here
  dissipates more than a few tens of milliwatts.
- **No stripboard or perfboard layout, and no `boards/` entry.** That is what
  graduation adds.
- **No PCB.**
- **No SPICE operating point.** No PT2399 model exists, which `CLAUDE.md`
  records. Stage A, Stage B and the oscillator core are each made of parts this
  repository has models for; see "What is left to the builder".
- **No change to `pt2399-core`**, its model, its board, or its `regen_*`
  component ids. That naming defect is recorded in
  `docs/pt2399-core/DATASHEET.md` and renaming it is a separate decision of his.
- **No external-CV input path, in this revision.** The 5 V decision changed its
  requirements: a ±5 V Eurorack LFO into a single-supply summing node needs
  offsetting and clamping that the ±12 V draft did not. `cv_in` is still a
  declared port so the path is not designed out, but it is **not designed here**.
  Half-designing it is worse than deferring it.

## Anti-goals

These would make the work a failure even if it functioned.

- **A status directory.** `circuits/experiments/<name>/` files a circuit by how
  settled it is, which is the one thing the owner says he cannot know. Every
  graduation would be a move, a rename and a broken link. `CLAUDE.md` records
  this mistake once already, in the deleted `reference/` directory: a name that
  described status rather than kind and quietly asserted nobody would change it.
- **A second transcription of the datasheet figures.** The resistance floors and
  the delay-versus-resistance data live in `docs/pt2399-core/DATASHEET.md`, held
  by `tests/circuits/pt2399-pin6-current.test.ts`. Values here are **checked
  against that document**, never restated beside it.
- **A rate figure asserted from memory.** See "What must be transcribed first".
- **An agent verdict on the drawing.** `EVALUATING-DRAWINGS.md` §1, §2 and §5
  bind: a drawing has no quality until a qualified reviewer says so, the agent
  reports observations and never verdicts, approval is state the reviewer writes.
- **Values that can drift between the model and the schematic.** Pages are
  drafted from the model, never typed alongside it.

## Constraints

- **`EVALUATING-DRAWINGS.md` binds before anything here.** Every drawing is
  shown; only an electrical fault may withhold one; a message carrying a drawing
  carries a question and nothing else.
- **`TOOLING.md` is the procedure for producing a page**: `make draught-doctor`
  first, build the copperhead intent from the repository's own model, draft more
  than one arrangement, render, look at the render, repair with akcli, re-render,
  commit the repair, then hand it to the reviewer.
- **The draughting toolchain is pinned and verified.** `draughting/tools.lock.json`
  — copperhead 0.12.0, akcli 0.22.0, kicad-cli 10.0.5. `make draught-doctor`
  passed on the merged tree on 2026-12-10.
- **`make draw` cannot be used as-is.** It resolves its context from
  `$(CURDIR)` and requires a `perfboard.json` board declaration; a bench circuit
  has none. See "The drawing route".
- **Pin 6's voltage is NOT STATED by the manufacturer.** 2.5 V is a working
  figure supported by two independent published sources and held by a committed
  test. Every component value below depends on it, and this design must keep
  saying so rather than quietly promoting it to fact.
- `CLAUDE.md` house rules: explicit relative imports with the file extension, no
  `any` and no casts, files of 300-500 lines, no fallbacks or mock data outside
  test code.

## Approaches

**For the filing convention**, three were considered and the owner picked B.

- **Rejected before the choice — a status directory.** Dropped for the reason
  under Anti-goals.
- **A — flat `circuits/<name>/`, standalone.** The experiment declares its ports
  and knows nothing about its host. Graduation is purely additive. Trades away
  any check that the ports mate; a mismatch surfaces at the bench.
- **B — flat `circuits/<name>/`, plus a committed rig. CHOSEN.** The same
  directory shape, plus a module that `include()`s the circuits and binds their
  ports. The binding becomes a construction error at `done()` instead of a bench
  surprise, and "bench experiment" becomes a modelled relationship rather than a
  folder name.

**For the oscillator**, three were considered and the owner took the
recommendation.

- **A — op-amp relaxation oscillator on ±12 V.** Comparator plus integrator,
  clean linear triangle, square output free. Rejected: periodic by construction,
  and it needs a bipolar supply the rest of the circuit no longer wants.
- **B — CMOS hex Schmitt inverter (CD40106) oscillator core on 5 V. CHOSEN.**
  Three cross-coupled oscillators in one 14-pin package for six passives,
  native to the 5 V rail the core board already has. Aperiodic because the
  oscillators pull each other's timing nodes. Costs one part number this
  repository has never used. The triangle on a timing cap is not usable without
  buffering, so the output is a square, shaped passively.
- **C — two cross-modulating rail-to-rail op-amp LFOs on 5 V.** Real triangles,
  quasi-chaotic. Rejected on parts count once the section budget was worked:
  three DIP-8s and roughly 25 passives, against B's one DIP-14 and six, for
  *less* aperiodicity. **Kept as the stated fallback if the 40106 is not to
  hand**, since every part in C is already in this repository.

**The recommendation moved between the two messages that produced this
document**, from C to B, and it moved for the two reasons above rather than on
taste. Recorded because the first draft recommended C.

## The convention

**A bench experiment is an ordinary circuit.** It lives at `circuits/<name>/`
like any other, because it is one. What marks it as not-yet-built is the absence
of a `boards/<name>/` entry, and `boards/` already carries that meaning — "a
thing that was or will be built". No directory anywhere encodes status.

**What it attaches to is declared in the model, not in the path.** An experiment
carries one rig module per host it attaches to, named for that host, in its own
directory. An experiment attaching to two hosts carries two rigs; one attaching
to none carries none.

```
circuits/cmos-chaos-lfo/
    cmos-chaos-lfo.ts            the oscillator core and its declared ports
    cmos-chaos-lfo.kicad_sch     the page, once the owner has given a verdict
circuits/vco-current-drive/
    vco-current-drive.ts         the interface and its declared ports
    rig-pt2399-core.ts           composes core + drive + lfo, binds every port
    vco-current-drive.kicad_sch  the page, once the owner has given a verdict
docs/cmos-chaos-lfo/BENCH.md
docs/vco-current-drive/BENCH.md
tests/circuits/cmos-chaos-lfo.test.ts
tests/circuits/vco-current-drive.test.ts
```

**Graduation is additive and moves nothing:** add
`boards/<name>/perfboard.json` and the existing targets apply.
**Abandonment is a deletion**, and the rig makes it obvious what else referenced
it.

**Why two circuits and not one breadboard's worth of parts in one model.** The
LFO is a general modulation source that will be pointed at other things; the
current drive is specifically a pin-6 interface. They have different lifespans —
either may be kept while the other is binned. Physically it is still one
breadboard; **the model does not have to mirror the breadboard.**

## The circuits

Supply is **one +5 V rail**, taken from the core board through J1. Values rest
on V₆ = 2.5 V and on `docs/pt2399-core/DATASHEET.md`.

**That the op-amp works on this rail is established from this repository's own
committed transcription**, not from memory:
`circuits/h7-seed-prototype/supplies.ts` carries TI SLOS190H figures for the
TLC2272 with page and section citations — `vicrBelowTop` 1.5 V (so inputs are
good to 3.5 V on a 5 V rail), `vohDrop1mA` 0.75 V (output reaches 4.25 V),
`volRise500uA` 0.15 V — and states that *"The +/-5 V and 5 V tables state the
same rail drops."* The stages below need 2.5 V at the inputs and 3.3 V at the
output, both inside those figures.

### `cmos-chaos-lfo`

**Ports:** `cv_out`, `vcc`, `gnd`.

| Ref | Value | Role |
| --- | --- | --- |
| U1 | CD40106BE | hex Schmitt inverter, DIP-14 |
| RV1 | 1M | RATE A, oscillator A |
| R1 | 10K | stops RV1 short of zero |
| C1/C2/C3 | 10µF / 100nF / 10nF | timing cap for A, selected by SW1 |
| RV2 | 1M | RATE B, oscillator B |
| R2 | 10K | stops RV2 short of zero |
| C4 | 10µF | timing cap, B |
| RV3 | 1M | RATE C, oscillator C |
| R3 | 10K | stops RV3 short of zero |
| C5 | 10µF | timing cap, C |
| RV4 | 2M2 | **CHAOS** — B's output into A's timing node |
| R4 | 1M | C's output into B's timing node |
| SW2 | — | SHAPE: A's output direct, or through R5/C6 |
| R5 | 100K | smoothing |
| C6 | 1µF | smoothing |
| C7 | 100nF | decoupling at U1 |

Each oscillator is one inverter with a resistor from output to input and a cap
from input to ground. **The three unused inverter inputs are tied to `gnd`** —
a floating CMOS input is not a don't-care, and this is the kind of thing that
costs an afternoon on a breadboard.

**RV4 is the control that matters.** At zero, A and B are independent and A is
periodic. Turned up, B drags A's timing node around and A stops repeating on any
short cycle. Turned far enough, A can latch until B releases it — **that is
behaviour, not a defect**, and `BENCH.md` says so, because the alternative is
someone debugging it.

SW1 spans slow sweep to audio-rate FM on the delay clock, which is where the
PT2399 stops sounding like vibrato and starts producing sidebands. The rate
figures are rules of thumb until transcribed; see below.

### `vco-current-drive`

**Ports:** `cv_in`, `vco_drive`, `vcc`, `gnd`.

| Ref | Value | Role |
| --- | --- | --- |
| U2 | TLC2272ACP | dual rail-to-rail op-amp, DIP-8 |
| RV5 | 100K | **DEPTH**, across `cv_in` |
| R6 | 100K | DEPTH wiper into the summing node |
| RV6 | 100K | **CENTRE**, across `vcc` |
| R7 | 100K | CENTRE wiper into the summing node |
| R8 | 1K | U2B output to Q1 base |
| R9 | **2.2K** | **R_sense — sets the current scale AND the floor** |
| R10 | 47K | R_fixed, `vco_drive` to `gnd` — sets the slow end |
| C8 | 100pF | compensation, U2B out to in− |
| Q1 | 2N3904 | the sink. Model at `lib/sim/models/2N3904.spice` |
| C9 | 100nF | decoupling at U2 |
| C10 | 10µF | bulk |

**Stage A is U2A as a follower** over a passive two-input summer: V_ctrl is the
average of the DEPTH and CENTRE wipers. CENTRE sets the base delay, DEPTH adds
the LFO's swing on top. Above 2.5 V the stage is pinned at the floor, which is a
usable hard stop rather than a fault.

**Stage B is U2B, Q1 and one resistor, and the reason is the headroom.** The
±12 V draft had `R_limit` in the collector *and* `R_sense` in the emitter. On
5 V that cannot work: pin 6 has only 2.5 V to give, and at 1.1 mA two 2.2K
resistors want 5 V of it. Putting the sense resistor in the emitter and running
the collector straight to pin 6 fixes it **by removing a part**. U2B holds the
emitter at V_ctrl, so I_sink = V_ctrl / R9.

**R9 ALONE ENFORCES THE FLOOR, and that is the point of it.** Pin 6 can never
see less than R9 ∥ R10 whatever the control loop does — and the bound holds if
Q1 fails collector-to-emitter short, because the resistor is in the current
path and not in the control path. It is two resistors, not a loop behaving.

**Which floor binds is the owner's ruling, and it costs one resistor.** The
test reads the floor out of `DATASHEET.md`, so his decision is a one-line change
the test accepts or refuses:

| His ruling | R9 | Pin 6 never below | Fast end |
| --- | --- | --- | --- |
| Note 5, 1 kΩ | 1.1K | 1.07 kΩ | ~42 ms |
| ElectroSmash, 2 kΩ | **2.2K (default)** | 2.10 kΩ | ~54 ms |
| Recommended conditions, 9.2 kΩ | 12K | 9.56 kΩ | ~140 ms |

R10 at 47K puts the sink-off end near 570 ms in all three — deliberately past
the end of Table 1, where he has said he wants to be.

## What must be transcribed first

**No value above is committed until these are read from a named datasheet
revision with a sha256**, the way `docs/pt2399-core/DATASHEET.md` was done.
Every rate figure in this document is a rule of thumb and is marked as one.

1. **CD40106B Schmitt thresholds at 5 V.** V_T+ and V_T− set the oscillator
   period entirely. The `f ≈ 1/(1.2·R·C)` used above is a rule of thumb, the
   thresholds spread widely part to part, and the spread is itself worth
   recording because it is part of the unpredictability.
2. **TLC2272 minimum supply voltage.** `supplies.ts` records `vddMax` but no
   minimum, and this design runs it at a 5 V span. The figure exists; it is not
   in this repository yet.
3. **2N3904 h_FE at 50 µA to 1.2 mA.** Low-current beta sets the base current
   U2B must supply and whether R8 at 1K is right.

## Tests

- Every declared port resolves to a net the circuit carries, and every component
  sits on declared nets.
- **The floor is checked against the datasheet document, not against a number
  written here.** The test reads the floor out of `docs/pt2399-core/DATASHEET.md`
  and asserts R9 ∥ R10 clears it. Lowering R9 fails, and the failure names the
  note it breaks.
- The sink's maximum current, computed from R9 at V₆ = 2.5 V, lands on a delay
  inside the range Table 1 tabulates.
- Every unused 40106 inverter input is bound to `gnd` — the test names them, so
  adding an oscillator without rebinding fails.
- The rig binds `cv_out` to `cv_in`, and `vco_drive` to the core's `vco`, each
  on one net, and leaves no port unbound.

## The drawing route

`make draw` needs a board declaration these circuits do not have. **This design
does not extend it.** The loop is run by hand for these first pages, exactly as
the five run directories under `docs/research/` did before `draw` existed — and
`draw` itself, per `make/perfboard.mk`, was written to absorb mechanics those
runs had already hand-written five times. Extending it from a single instance
would be designing against a shape nobody has seen twice.

Instead: run `TOOLING.md`'s loop by hand, commit the repair beside each page per
§5.5, and record what the run took. Extending `draw` to resolve a circuit
declaration becomes a follow-on once there is a third experiment to generalise
from.

**Op-amp pages are not new ground here.** `circuits/h7-platform` and
`circuits/h7-seed-bench` both carry op-amps, and the owner has given a verdict
on all fourteen bench pages. The first draft of this document named "no op-amp
circuit has been through the drawing path" as a risk; that was false on the
platform branch and the claim is struck.

Each page is handed to the owner for a verdict per `EVALUATING-DRAWINGS.md` §3
and §4, and committed only after he gives one.

## What is left to the builder

- The copperhead intent's shape and the arrangement variants to draft.
- **My call, flagged so it can be overruled:** the experiments declare ports and
  carry **no connector component**. The physical interface is jumper wires to
  the core board's J1, and a header a breadboard does not have would be a false
  component. A graduated board gets a connector at that point, not before.
- **My call:** Stage A is a follower over a passive summer rather than an active
  summing amplifier. It costs one op-amp section instead of one section plus
  four resistors, and the two controls interact only through the averaging,
  which is predictable and documented. An active summer is the change if the
  interaction turns out to annoy him at the bench.
- **My call:** C8's 100pF stays. It is cheap insurance on a feedback loop with a
  transistor inside it.
- **My call:** SW1 and SW2 are drawn as switches but may be jumper wires on the
  breadboard. The model declares switches because that is what the circuit
  means; how he fits them is his.
- Whether to simulate Stage A, Stage B and one oscillator alone. All are made of
  parts this repository has models for, so an operating point is reachable even
  though the PT2399 side is not. Worth doing if it is cheap; not a goal.
