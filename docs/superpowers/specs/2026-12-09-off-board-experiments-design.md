# Bench experiment circuits, and the first two: `cmos-chaos-lfo` and `vco-current-drive`

**Status:** design, awaiting owner approval. Nothing is built from this yet.
**Two questions are open to the owner**, marked **OWNER** below: how far R9 may
drop, and whether the first task may be a measurement on his fabricated board.
A third — which resistance floor binds — he answered on 2026-12-10, and the
answer changed the architecture rather than the value. See "The RANGE control".

**Revision 5 answers a third-party review posted on PR #35.** All five of its
findings were recomputed here before being accepted, and all five hold; two of
them turned out to reach further than the review said. The parts list changed
in three places as a result, and the first bench task changed shape. See
"Revision history".

## Revision history

**First draft, `f7bac8cd`.** ±12 V, one circuit, an external Eurorack LFO.

**Revision 2, `742f3c38`.** One 5 V rail and our own LFO, after the owner asked
whether we could build one. Two circuits. Platform-branch vocabulary.

**Revision 3, `f778e764`.** A builder check read revision 2 and found four
electrical faults. They are recorded rather than silently repaired, because two
of them falsify claims revision 2 made in bold, and because the first one
changes the order of the work.

1. **Q1 left its active region inside the ordinary control range, and past
   that the base-collector junction forward-biased and pushed current *into*
   pin 6** — the one direction the datasheet never documents. Fixed by
   clamping V_ctrl, and bounded a second time by R8.
2. **The LFO's coupling ratios could not oscillate.** `k = R_c/R_t ≤ 1`
   admits no threshold pair at all, and one of the two coupling resistors sat
   at k = 0.99. Fixed by making the coupling pots dividers feeding fixed
   resistors.
3. **"Cross-coupled" was false.** Revision 2 had two one-way resistors — a
   chain, C → B → A, with nothing returning from A. A third resistor closes
   the ring.
4. **The CHAOS control's sense was backwards**, the timing caps' leakage was
   the same order as their charging current, the default R_sense cleared the
   2 kΩ floor by less than a 5 % resistor's tolerance, and the SHAPE switch
   moved depth and centre as well as shape. All fixed below.

**Revision 4, `e798f2cd`.** The anti-latch-up section of the ElectroSmash page
transcribed into `DATASHEET.md`, the RANGE control added after the owner's
2026-12-10 decision (**G341**), and a startup hold added. **It was never
entered in this list when it was written, which is recorded here rather than
tidied away** — a revision that does not name itself cannot be cited, and the
section below still called revision 3 "this one" for a day.

**Revision 5, this one.** A third-party design review was posted on PR #35 on
2026-12-10. Every figure in it was recomputed before anything was changed.
**All five findings hold, and two of them reach further than the review
stated.** What changed:

1. **The startup hold could release before the 400 ms it exists to outlast.**
   At 4.5 V with C11 at −20 % the hold is 324 ms; at 5 V with the same part it
   is 409 ms, a 9 ms margin. Revision 4 quoted 511 ms from nominal parts at
   5 V only. **And the review found the worse half underneath**: a
   capacitor-coupled gate responds to dV/dt, so a slowly advanced rail never
   raises the gate far enough to shunt anything. C11 is 2.2 µF now and the
   permitted power-on is a stated condition with a measured release.
2. **The 22 µA injection bound was computed at V₆ = 2.5 V and does not hold
   elsewhere** — it is 76.6 µA at V₆ = 0 V, which is where pin 6 sits during
   the hold. And the clamp's own margin was thinner than the test asserting
   it: R11 at +5 % alone takes V_CE to 0.453 V against a 0.5 V assertion.
3. **R8 at 47K bounded the forward drive as hard as the fault, and this goes
   further than the review said.** Both scale as 1/R8. At h_FE 100 the sink
   tops out at 3.43 mA, so **the 470 Ω and 220 Ω rows in revision 4's R9 table
   were unreachable, not merely unqualified** — and at h_FE 50 the ceiling
   makes the recommended 1K2 itself marginal. Fixed by a route that does not
   trade the two against each other: **D2, a series diode that blocks reverse
   drive outright**, which frees R8 to drop to 10K.
4. **The bench procedure contradicted this document's own non-goals** — it
   deferred deliberate sourcing into pin 6 and then made forcing current into
   pin 6 part of first bring-up. First bring-up is passive loads to ground
   only now.
5. **The oscillator could not be relied on to start, and this is worse than
   the review stated.** The CD40106B thresholds are transcribed now rather
   than deferred, and the 2.9 V / 1.9 V pair revision 3 reasoned from is the
   **typical** column: the guaranteed figures at 5 V are VPmax 3.6 V and
   **VNmin 0.9 V**. Against those, 1M rate pots with 4M7 coupling put the low
   asymptote at 1.106 V — **a stall, by 206 mV, and by 354 mV with input
   leakage at its maximum.** Even at nominal part values the margin was 16 mV.
   Fixed by taking the rate pots to 500K, which raises k rather than raising
   the coupling resistance into the leakage.

**Four of the five transcriptions this document said must come first are done,
first-hand, with sha256s.** They were the critical path and they could not be
invalidated by how the owner answers either open question. See "What must be
transcribed first".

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
tolerance. It is why the oscillator core is a ring of three coupled CMOS
inverters rather than one clean triangle generator: **a single oscillator is
periodic, so it is predictable by construction**, and no choice of waveform
shape changes that. Unpredictability has to come from the structure.

## Vocabulary

**`off-board` is already taken, and this document does not take it.** On the
platform branch `circuits/h7-seed-bench/off-board.ts` means *panel hardware on
flying leads wired to on-board junction pads* — a DC jack, a pot, a footswitch.
That is not what these circuits are. The term here is **"bench experiment"**.

**`rig` is adopted as a TERM, and the mechanism is NOT the same.**
`circuits/h7-seed-bench/rig.ts` composes a board with fitted parts by
**rewiring pads onto junction nets**, and never calls `done()`. The rigs here
compose circuits by **binding declared ports through `include()`**, and do call
`done()`. Revision 2 said this design "adopts that branch's established
pattern", which overstated it: what carries over is the word and the
compose-bind-and-check idea, not the implementation. Said plainly so nobody
reads one for the other.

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
  places the parts; it does not bind a hand-built circuit.
- **No rail-bound resistor wattage check.** `railBoundResistorWatts` assumes the
  worst case is the whole rail across any resistor. That was the wrong
  instrument on ±12 V and it is still wrong on 5 V; nothing here dissipates more
  than a few tens of milliwatts.
- **No stripboard or perfboard layout, and no `boards/` entry.** That is what
  graduation adds.
- **No PCB.**
- **No SPICE operating point.** No PT2399 model exists, which `CLAUDE.md`
  records. See "What is left to the builder".
- **No change to `pt2399-core`**, its model, its board, or its `regen_*`
  component ids.
- **No external-CV input path, in this revision.** A ±5 V Eurorack LFO into a
  single-supply summing node needs offsetting and clamping the ±12 V draft did
  not. `cv_in` is still a declared port so the path is not designed out, but it
  is **not designed here**. Half-designing it is worse than deferring it.
- **NO CURRENT DRIVEN INTO PIN 6, BY THIS CIRCUIT OR BY ITS BENCH PROCEDURE.**
  Revision 4 stated this as a non-goal and then put *"pin 6's I–V behaviour in
  both directions"* in its first bench task. Both halves cannot stand, and the
  non-goal is the one that survives: D2 now blocks that direction in copper,
  and first bring-up uses loads to ground only. **Characterising pin 6 under
  reverse drive is a separate experiment with its own current limit and its own
  approval**, not a step inside this one.

## Anti-goals

- **A status directory.** `circuits/experiments/<name>/` files a circuit by how
  settled it is, which is the one thing the owner says he cannot know. Every
  graduation would be a move, a rename and a broken link. `CLAUDE.md` records
  this mistake once already, in the deleted `reference/` directory.
- **A second transcription of the datasheet figures.** The resistance floors and
  the delay-versus-resistance data live in `docs/pt2399-core/DATASHEET.md`, held
  by `tests/circuits/pt2399-pin6-current.test.ts`. Values here are **checked
  against that document**, never restated beside it.
- **A rate figure asserted from memory.** See "What must be transcribed first".
- **An agent verdict on the drawing.** `EVALUATING-DRAWINGS.md` §1, §2 and §5
  bind.
- **Values that can drift between the model and the schematic.** Pages are
  drafted from the model, never typed alongside it.

## Constraints

- **`EVALUATING-DRAWINGS.md` binds before anything here.**
- **`TOOLING.md` is the procedure for producing a page.**
- **The draughting toolchain is pinned and verified.** copperhead 0.12.0,
  akcli 0.22.0, kicad-cli 10.0.5. `make draught-doctor` passed on the merged
  tree on 2026-12-10.
- **`make draw` cannot be used as-is.** It resolves its context from
  `$(CURDIR)` and requires a `perfboard.json`; a bench circuit has none.
- **Pin 6's voltage is NOT STATED by the manufacturer.** 2.5 V is a working
  figure supported by two independent published sources and held by a committed
  test. **Revision 5 separates the two things that rested on it.** The fault
  case no longer does: D2 blocks drive back into pin 6 whatever V₆ turns out to
  be, where revision 3's 47K base resistor only bounded it and bounded it by an
  amount that grew as V₆ fell. What still rests on the figure is the **voltage
  budget** — V₆ = V_F(D2) + V_CE + V_ctrl — so a V₆ lower than 2.5 V does not
  reintroduce injection, it pushes Q1 toward saturation and breaks the control
  law `I = V_ctrl / R_sense`. R11 is sized for the worst case the datasheets
  permit so that failure cannot happen un-measured, and the measurement buys
  the range back.
- **`include()` refuses a network that itself contains blocks** (verified at
  `lib/model/include.ts:76`). The rig composes all three circuits **flat**; it
  cannot nest the LFO inside the drive.
- **`pt2399-core` declares five ports** — `vcc`, `gnd`, `vco`, `output`,
  `input`. The rig binds every one; `input` and `output` become pass-through
  ports on the rig. Revision 2 never mentioned them and would have thrown.
- `CLAUDE.md` house rules: explicit relative imports with the file extension, no
  `any` and no casts, files of 300-500 lines, no fallbacks outside test code.

## Approaches

**For the filing convention**, three were considered and the owner picked B.

- **Rejected before the choice — a status directory.** See Anti-goals.
- **A — flat `circuits/<name>/`, standalone.** Graduation is purely additive.
  Trades away any check that the ports mate.
- **B — flat `circuits/<name>/`, plus a committed rig. CHOSEN.** The binding
  becomes a construction error at `done()` instead of a bench surprise.

**For the oscillator**, three were considered and the owner took the
recommendation.

- **A — op-amp relaxation oscillator on ±12 V.** Rejected: periodic by
  construction, and it needs a bipolar supply nothing else wants.
- **B — CMOS hex Schmitt inverter (CD40106) ring on 5 V. CHOSEN.** Three
  cross-coupled oscillators in one 14-pin package, native to the 5 V rail the
  core board already has.
- **C — two cross-modulating rail-to-rail op-amp LFOs on 5 V.** Rejected on
  parts count: three DIP-8s and ~25 passives for *less* aperiodicity. **Kept as
  the stated fallback if the 40106 is not to hand**, since every part in C is
  already in this repository.

**The recommendation moved from C to B between two messages**, on parts count
and aperiodicity rather than on taste. Recorded because the first draft
recommended C.

## The convention

**A bench experiment is an ordinary circuit.** It lives at `circuits/<name>/`
like any other, because it is one. What marks it as not-yet-built is the absence
of a `boards/<name>/` entry, and `boards/` already carries that meaning. No
directory anywhere encodes status.

**What it attaches to is declared in the model, not in the path.** An experiment
carries one rig module per host, named for that host, in its own directory.

```
circuits/cmos-chaos-lfo/
    cmos-chaos-lfo.ts            the oscillator ring and its declared ports
    cmos-chaos-lfo.kicad_sch     the page, once the owner has given a verdict
circuits/vco-current-drive/
    vco-current-drive.ts         the interface and its declared ports
    rig-pt2399-core.ts           composes all three FLAT, binds all five ports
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
current drive is a pin-6 interface. Either may be kept while the other is
binned. Physically it is still one breadboard; **the model does not have to
mirror the breadboard.**

## The circuits

Supply is **one +5 V rail**, taken from the core board through J1. Values rest
on V₆ = 2.5 V and on `docs/pt2399-core/DATASHEET.md`.

**That the op-amp works on this rail is established from this repository's own
committed transcription**, not from memory:
`circuits/h7-seed-prototype/supplies.ts` carries TI SLOS190H figures for the
TLC2272 with page and section citations — `vicrBelowTop` 1.5 V (inputs good to
3.5 V on a 5 V rail), `vohDrop1mA` 0.75 V (output reaches 4.25 V),
`volRise500uA` 0.15 V — and states that *"The +/-5 V and 5 V tables state the
same rail drops."*

**One rail, not two. My call.** The 40106 switches on the same rail the PT2399
sits on, and the part's PSRR is only −40 dB typical. Separate decoupling at each
package is specified below. If switching noise proves audible, a 100 Ω + 100 µF
RC isolation on the 40106's rail is the fix; that is a two-part change and does
not restructure anything, so it is not designed in pre-emptively.

### `cmos-chaos-lfo`

**Ports:** `cv_out`, `vcc`, `gnd`.

| Ref | Value | Role |
| --- | --- | --- |
| U1 | CD40106BE | hex Schmitt inverter, DIP-14 |
| RV1 | **500K** | RATE A |
| R1 | 10K | stops RV1 short of zero |
| C1/C2/C3 | 10µF / 100nF / 10nF **film** | timing cap for A, selected by SW1 |
| RV2 | **500K** | RATE B |
| R2 | 10K | stops RV2 short of zero |
| C4 | 10µF **film** | timing cap, B |
| RV3 | **500K** | RATE C |
| R3 | 10K | stops RV3 short of zero |
| C5 | 10µF **film** | timing cap, C |
| RV4 | 100K | **CHAOS** — a DIVIDER across B's output, not a rheostat |
| R12 | 4M7 | RV4's wiper into A's timing node |
| R4 | 4M7 | C's output into B's timing node |
| R13 | 4M7 | A's output into C's timing node — closes the ring |
| SW2 | — | SHAPE: A's output direct, or through R5/C6 |
| R5 | 10K | smoothing |
| C6 | 10µF | smoothing |
| C7 | 100nF | decoupling at U1 |

Each oscillator is one inverter with a resistor from output to input and a cap
from input to ground. **The three unused inverter inputs are tied to `gnd`** —
a floating CMOS input is not a don't-care, and this costs an afternoon on a
breadboard when it is missed.

**THE THRESHOLDS ARE TRANSCRIBED NOW, AND THE TYPICAL PAIR WAS THE WRONG ONE TO
DESIGN AGAINST.** TI SCHS097F (Nov 1998, revised Mar 2017,
sha256 `353407f22e66d14bd0d5c2aefc798601b4a917e802bab7c31340ee550bf167c1`),
Electrical Characteristics: Static, p. 5–6, at VDD = 5 V and over the operating
free-air temperature range:

| Parameter | MIN | TYP | MAX |
| --- | --- | --- | --- |
| VPmin, positive trigger threshold | 2.2 V | 2.9 V | — |
| VPmax, positive trigger threshold | — | 2.9 V | 3.6 V |
| VNmin, negative trigger threshold | 0.9 V | 1.9 V | — |
| VNmax, negative trigger threshold | — | 1.9 V | 2.8 V |
| VH, hysteresis | 0.3 V | 0.9 V | 1.6 V |

Revisions 2 and 3 reasoned from **2.9 V and 1.9 V, which is the typical
column.** The guaranteed envelope is **V_T+ as high as 3.6 V and V_T− as low as
0.9 V**, and the low figure is the one that decides whether a coupled
oscillator runs at all.

**WHY THE RATE POTS ARE 500K AND NOT 1M, which is the part a test holds.** For
a timing node charged through R_t from its own output and through R_c from
another oscillator's, with k = R_c/R_t, the node's asymptotes while the coupling
source sits still are VDD·k/(k+1) and VDD/(k+1). Completing a cycle needs
**V_T+ below the first and V_T− above the second** — so at k = 1 both asymptotes
are VDD/2, the condition becomes V_T− > V_T+, and **k ≤ 1 cannot oscillate at
any threshold.** Revision 2's k = 0.99 was on the wrong side of that. Revision 3
then put k = 4.65 against a *typical* V_T− of 1.9 V and read it as clear. It is
not, against 0.9 V:

| Rate pot | Coupling | k worst case | Low asymptote | vs. VNmin 0.9 V |
| --- | --- | --- | --- | --- |
| 1M | 4M7 | 3.69 | 1.106 V | **stalls, −206 mV** |
| 1M | 4M7, leakage at max | 3.69 | 1.254 V | **stalls, −354 mV** |
| 1M | 10M | 7.85 | 0.609 V | ok, +291 mV |
| **500K** | **4M7** | **7.31** | **0.645 V** | **ok, +255 mV** |
| 500K | 4M7, leakage at max | 7.31 | 0.729 V | ok, +171 mV |

Worst case is RATE at maximum (R_t = 1.2 × pot + 1.05 × stop), the coupling
resistor at −5 %, and the coupling output sitting high. The high asymptote
clears VPmax 3.6 V by at least 755 mV in every row, so **the low side is the
only one that binds.**

**AND THE REASON THE FIX IS A SMALLER RATE POT RATHER THAN A BIGGER COUPLING
RESISTOR** is leakage, which is already why the timing caps are film. The same
datasheet gives IINmax as **±0.1 µA at VIN = 0 or 18 V, VDD = 18 V, T_A = 25 °C**
(typ ±0.00001 µA), and its feature list claims a maximum of 1 µA at 18 V over
the full package-temperature range. A 5 V step across 4M7 is 1.06 µA — **11×
the 25 °C bound.** Across 10M it is 0.50 µA, 5×. Both the 1M/10M and 500K/4M7
rows above clear the threshold, and only one of them keeps the coupling current
an order of magnitude above the part's own input current.

**What that costs: 64:1 of rate range per cap instead of 127:1.** SW1's three
caps cover decades, so the loss is overlap rather than reach. From the
transcribed thresholds the uncoupled period is **T = 0.812 × R_t × C** at the
typical pair:

| Cap | Fastest | Slowest |
| --- | --- | --- |
| 10 µF | 77 ms, 13.0 Hz | 4.96 s, 0.20 Hz |
| 100 nF | 0.77 ms, 1.30 kHz | 49.6 ms, 20.2 Hz |
| 10 nF | 77 µs, 13.0 kHz | 5.0 ms, 202 Hz |

**The part-to-part spread is a feature here and it is large.** The same
coefficient is 2.461 at the widest threshold pair the datasheet permits, so at
one setting with 100 nF and RATE at maximum, two legitimate parts run at
6.66 Hz and 23.3 Hz — **3.5:1 at the same knob position.** Output levels do not
add to that: VOH min is 4.95 V and VOL max 0.05 V at 5 V, so the rail-to-rail
asymptote model above is good to 50 mV and output-level error is not worth
stacking.

**And RV4 is a divider because a rheostat has its sense backwards.** As a
rheostat, zero ohms is *maximum* coupling — a CMOS output straight across a
10 µF cap — and the decoupled end is full resistance, where k is already the
perturbed case. There is no periodic end at all. As a divider feeding a fixed
4M7, the coupling *ratio* is constant and the pot sets modulation *depth*: at
zero the wiper sits at ground, so R12 becomes a 4M7 resistor to ground, A's
link to B carries no signal, and **A free-runs** with asymptotes of 4.35 V and
0 V — faster at the bottom of its swing than when coupled, and periodic, which
is what revision 2 claimed and did not deliver.

**The ring is closed: B → A, C → B, A → C.** Revision 2 had only the first two,
which is a chain with nothing returning from A, while calling it "cross-coupled"
three times. One resistor fixes the netlist to match the prose.

**BUT A CLOSED RING IS CONNECTIVITY AND NOT APERIODICITY, and the design does
not claim the second.** The review's point, accepted: three coupled relaxation
oscillators can lock into a repeating pattern rather than wander, and nothing
here predicts which they do. The ring test asserts the topology; **what the
controls actually do is a bench outcome**, captured as a recording of `cv_out`
across representative RATE and CHAOS settings and kept with the run. If it
locks, that is a finding about the circuit and not a failure of the test.

**The timing caps are film, and the reason is leakage.** At RV1 full the node
charges with about 5 µA. A 10 µF aluminium electrolytic leaks roughly
`0.01·C·V + 3 µA` ≈ 3.5 µA — the same order — and leakage acts as a resistor
across the timing cap, pulling the asymptote down exactly as a coupling
resistor does. With enough of it the node never reaches V_T+ and the oscillator
does not start. The slow end of all three oscillators sits in that zone. 10 µF
film is a physically large part and that is the price.

### `vco-current-drive`

**Ports:** `cv_in`, `vco_drive`, `vcc`, `gnd`.

| Ref | Value | Role |
| --- | --- | --- |
| U2 | TLC2272ACP | dual rail-to-rail op-amp, DIP-8 |
| RV5 | 100K | **DEPTH**, across `cv_in` |
| R6 | 100K | DEPTH wiper into the summing node |
| RV6 | 100K | **CENTRE**, across `vcc` |
| R7 | 100K | CENTRE wiper into the summing node |
| R11 | **10K** | **summing node to `gnd` — clamps V_ctrl to 0.833 V** |
| R8 | **10K** | U2B output to Q1 base |
| **D2** | **1N4148** | **anode on `vco_drive`, cathode on Q1 collector — passes the sink current and blocks any drive back into pin 6** |
| R9 | **1K2, 1 %** | R_sense floor — the one part enforcing note 5's 1 kΩ |
| RV7 | 20K | **RANGE** — in series with R9; sets how far past spec the sweep reaches |
| R10 | 47K | R_fixed, `vco_drive` to `gnd` — sets the slow end |
| C8 | 100pF | compensation, U2B out to in− |
| Q1 | 2N3904 | the sink. Model at `lib/sim/models/2N3904.spice` |
| C9 | 100nF | decoupling at U2 |
| C10 | 10µF | bulk |
| Q2 | 2N7000 | **startup hold** — N-MOSFET, drain on the summing node, source to `gnd` |
| C11 | **2.2µF film** | `vcc` to Q2 gate — couples the power-on step |
| R13 | 1M | Q2 gate to `gnd` — sets the hold time, τ = 2.2 s |
| D1 | 1N4148 | cathode on Q2 gate, anode on `gnd` — clamps and resets C11 |

**Stage A is U2A as a follower** over a passive three-resistor summer:
V_ctrl = (V_DEPTH + V_CENTRE) × 0.0833, so **both wipers at the rail give
0.833 V**, not 5 V and not revision 4's 1.99 V.

**D2 IS THE CHANGE REVISION 5 MAKES, AND IT REPLACES A BOUND WITH A BLOCK.**
Revision 3 found that U2B railing up forward-biases Q1's base-collector
junction and pushes current *out* of the collector and *into* pin 6 — the one
direction `DATASHEET.md` records as **NOT STATED**, on a pin described only as
a resistance to ground, with no maximum current figure anywhere. Revision 3
bounded it with a 47K base resistor and called it ~22 µA. **Two things were
wrong with that:**

- **The bound was computed at V₆ = 2.5 V and scales with V₆.** The current is
  `(V_out − V₆ − V_BC) / R8`: 23.4 µA at V₆ = 2.5 V, 44.7 µA at 1.5 V, and
  **76.6 µA at 0 V** — which is exactly where pin 6 sits while the startup hold
  is holding.
- **R8 bounds the forward drive by the same factor as the fault**, because both
  are `ΔV / R8`. That is the finding the review reached and this document had
  not: at 47K the sink could never exceed 3.43 mA at h_FE 100, so **revision
  4's 470 Ω and 220 Ω rows were not reachable at all.**

A diode in the collector does not trade the two off. The sink current flows
pin 6 → D2 → collector → emitter → R9, which is D2's forward direction; the
fault current would flow the other way, and D2 blocks it. Vishay's 1N4148
(document 81857, Rev. 1.6, 07-Nov-2024, sha256
`aefe85400a427ed886a4e1c88205ceabb9f9b38044b29c6acee4bb00146a44b7`) specifies
reverse current at **25 nA maximum at V_R = 20 V, 25 °C** — about **3000×
smaller** than the 76.6 µA worst case it replaces. **And because the sink is
emitter-sensed, I_sink = V_ctrl / R_sense is unchanged by the diode's drop**:
D2 costs headroom and nothing else.

**WHAT IT COSTS IS PIN 6's VOLTAGE BUDGET, AND THAT IS WHY R11 DROPPED TO 10K.**
Pin 6 has only V₆ to divide, and now three things divide it:
**V₆ = V_F(D2) + V_CE(Q1) + V_ctrl.** The same Vishay sheet gives V_F as **1 V
maximum at I_F = 10 mA** and states no maximum at 1 mA, so a design that is
safe unmeasured must assume 1 V. With V_CE held at 0.5 V to keep Q1 active,
V_ctrl may not exceed **1.0 V**:

| R11 | V_ctrl nominal | V_ctrl worst case | Within budget | Fast end at R9 = 1K2 | Sweep |
| --- | --- | --- | --- | --- | --- |
| 8K2 | 0.704 V | 0.806 V | yes | 74.4 ms | 7.6:1 |
| **10K** | **0.833 V** | **0.950 V** | **yes** | **68.0 ms** | **8.4:1** |
| 12K | 0.968 V | 1.101 V | no | 63.0 ms | 9.0:1 |
| 15K | 1.154 V | 1.307 V | no | 57.9 ms | 9.8:1 |
| 22K | 1.528 V | 1.718 V | no | 51.3 ms | 11.1:1 |
| 33K (revision 4) | 1.988 V | 2.214 V | no, and no diode either | 46.5 ms | 12.2:1 |

Worst case is the rail at 5.25 V, R6 and R7 at −5 % and R11 at +5 % — the
combination that caught revision 4's clamp, where R11 at +5 % alone took V_CE
to 0.453 V against a test asserting 0.5 V.

**R11 IS A ONE-RESISTOR RECALIBRATION AND IT IS DELIBERATELY SIZED FOR THE
UNMEASURED CASE.** At the nominal numbers that actually obtain — V₆ = 2.5 V, a
1N4148 dropping about 0.65 V at 1 mA — V_CE is 1.017 V and R11 could be 15K or
18K, worth 10 ms of fast end and about 2 extra turns of sweep ratio. **That
recovery is the first thing the bench measurement buys**, and it is one resistor
on a breadboard. Sizing it the other way round — assuming the typical drop and
discovering V₆ is lower than 2.5 V — puts Q1 into saturation, where I_sink no
longer equals V_ctrl/R9 and the whole control law stops holding.

**R8 AT 10K IS NOW A BASE STOPPER RATHER THAN A CLAMP, and the margin is the
point.** onsemi's 2N3904 (2N3904/D, Rev. 3, October 2024, sha256
`712eb4632ccd8786c58156bcf58802e6452aaadc067e9731d63f05fd7d803bc9`) gives h_FE
minima of **40 at I_C = 0.1 mA and 70 at 1.0 mA, both at V_CE = 1.0 V** — a
condition this circuit sits slightly under, so beta here is unspecified rather
than merely low. R8 at 10K makes that not matter:

| R9 | I_sink | Base current at h_FE 40 | Available through R8 | Margin |
| --- | --- | --- | --- | --- |
| 1K2 | 0.69 mA | 17.4 µA | 256.7 µA | 14.8× |
| 470 Ω | 1.77 mA | 44.3 µA | 256.7 µA | 5.8× |
| 220 Ω | 3.79 mA | 94.7 µA | 256.7 µA | 2.7× |
| 150 Ω | 5.56 mA | 138.9 µA | 256.7 µA | 1.8× |

**So the drive ceiling is no longer what decides how low R9 may go** — which is
the whole reason the OWNER question below is answerable at all. The remaining
cost of R8 is a pole inside the feedback loop, five times smaller than
revision 4's; **loop stability is a bench observation, not a claim made here.**

**Stage B is U2B, Q1, one diode and one resistor, and the reason is the
headroom.** The ±12 V draft had `R_limit` in the collector *and* `R_sense` in
the emitter. On 5 V that cannot work: pin 6 has only 2.5 V to give, and at
1.1 mA two 2.2K resistors want 5 V of it. Putting the sense resistor in the
emitter fixes it by removing a part; D2 then spends 0.65–1.0 V of what that
freed, to buy the block.

**TLC2272's SUPPLY MINIMUM IS NOW TRANSCRIBED AND IT MATTERS FOR ONE OF THE
OWNER'S OTHER IDEAS.** TI SLOS190H (Feb 1997, revised Mar 2016, sha256
`e6890fdfe01a39165a27223d12a1549e00a9a0d155849b4efae666356bf2ae5a`) §6.3 gives
VDD± as **±2.2 V minimum, ±8 V maximum** — a single-supply range of 4.4 V to
16 V. At 5 V there is 600 mV of headroom above the minimum; **at the PT2399's
own 4.5 V minimum there is 100 mV.** So exploring the delay chip's supply
range downward also walks the op-amp to the edge of its own, and that is a
separate experiment rather than a knob on this one.

**R9 bounds pin 6 from below, and the bound survives two failures.** Pin 6
cannot see less than R9 ∥ R10 if Q1 fails collector-to-emitter short, because
the resistor is in the current path rather than the control path; and it cannot
be bypassed through the base, because the base's route to pin 6 is through D2
backwards. **With R11 in place the control loop never reaches that bound at
all** — it is a safety limit, not an operating point, which is the distinction
revision 2 collapsed by quoting the saturated figure as the circuit's "fast
end".

### The RANGE control, and why the floor stopped being a value

Revisions 2 and 3 put the resistance floor to the owner as a choice between
three resistors. He answered on 2026-12-10:

> *"I want to be able to push the chip to its limits in breadboard testing...
> that's part of the experiment"*

**That makes picking any one floor the wrong shape**, so R_sense became a fixed
resistor in series with a pot instead of a chosen value. `docs/known-gaps.md`
**G341** records the decision.

**The two bounds are different in kind, and only one of them is a limit worth
respecting.** `DATASHEET.md` carries both: 9.2 kΩ comes from the recommended
operating conditions and the 5 MHz clock ceiling, so going under it means out
of spec — rising THD, rising noise, a part behaving oddly, which is the
territory he is asking for. 1 kΩ comes from note 5 and is about **latch-up at
power-on**: not degraded performance but a chip that may not start. **So the
design enforces note 5 in copper and turns the recommended-conditions boundary
into a knob.**

- **R9, 1K2 at 1 %, fixed.** The only part enforcing the hazard boundary, which
  is why it gets the tight tolerance. Worst case it holds pin 6 at 1158 Ω, 16 %
  clear of note 5's 1 kΩ; even a 10 % part would clear it at 1053 Ω.
- **RV7, 20K, in series.** The frontier, as a control he can turn while
  listening.

| RV7 | R_sense | Floor | Fast end | Equivalent R at pin 6 | Sweep | Clock vs. the 5 MHz ceiling |
| --- | --- | --- | --- | --- | --- | --- |
| 0 | 1200 Ω | 1170 Ω | 68.0 ms | 3.34 kΩ | 8.4:1 | **2.01× over** |
| 1K | 2200 Ω | 2102 Ω | 96.0 ms | 5.79 kΩ | 5.9:1 | 1.43× over |
| 2K6 | 3800 Ω | 3516 Ω | 134.8 ms | 9.17 kΩ | 4.2:1 | 1.02× over |
| 3K | 4200 Ω | 3855 Ω | 143.6 ms | 9.94 kΩ | 4.0:1 | inside |
| 6K | 7200 Ω | 6244 Ω | 199.3 ms | 14.80 kΩ | 2.9:1 | inside |
| 13K8 | 15.0 kΩ | 11.37 kΩ | 293.2 ms | 22.99 kΩ | 1.9:1 | inside |
| 20K | 21.2 kΩ | 14.61 kΩ | 339.4 ms | 27.03 kΩ | 1.7:1 | inside |

R10 at 47K puts the sink-off end at 568 ms at every setting — deliberately past
the end of Table 1.

**THE EQUIVALENT-RESISTANCE COLUMN IS NEW AND IT IS THE HONEST ONE.** A
transistor sink is not a resistor: at a given current it presents pin 6 with an
equivalent `V₆ / I`, which is `R_sense × V₆ / V_ctrl`. Because V_ctrl is clamped
to 0.833 V out of V₆'s 2.5 V, **1K2 of R_sense looks like 3.34 kΩ to pin 6**,
and the recommended-conditions boundary at 9.2 kΩ is crossed at about
RV7 = 2K6 rather than near the top of its travel. So the reach past spec is
real but narrower than revision 4 implied — **2.01× over the clock ceiling, not
2.95×** — and the cost is the diode's share of the voltage budget. That is the
trade D2 makes, stated with a number rather than asserted away, and it is the
strongest argument for the question below.

**The clamp survives the whole sweep, which is what makes this safe to hand
him.** V_CE = V₆ − V_F(D2) − V_ctrl and V_ctrl is capped by R11, so **V_CE does
not depend on R_sense at all** and is at or above 0.55 V at every RANGE setting
even at the worst-case tolerance stack. Turning RANGE to zero cannot
reintroduce the injection fault that revision 3 fixed — and with D2 fitted,
nothing can.

**What this costs: R_sense sets the current scale as well as the floor**, so
DEPTH and CENTRE recalibrate as RANGE turns, and the modulation ratio moves
from 8.4:1 to 1.7:1 across its travel. That is inherent to a one-resistor
sink and is documented in `BENCH.md` rather than engineered away.

**One more limit he may want, and it is now cheaper to say no to.** Supply
voltage: `DATASHEET.md` gives Vcc 4.5 / 5 / 5.5 V, and because pin 2's REF is
VCC/2, moving Vcc moves V₆ and rescales every current in the table. It also
walks U2 toward its own 4.4 V minimum, transcribed above — at Vcc 4.5 V there
is 100 mV of margin left. Another reason the measurement below comes first.
**Driving current *into* pin 6 is no longer on this list at all**: revision 4
bounded it and called the deliberate version a different experiment; revision 5
blocks it with D2, so the different experiment now needs a different circuit
too, which is the right place for that cost to land.

### The startup hold, and why it is ours rather than ElectroSmash's

The owner, 2026-12-10: *"we should also explore the anti-latch-up circuit
described in the electrosmash analysis document"*. Transcribed into
`docs/pt2399-core/DATASHEET.md` under "The anti-latch-up circuit on that same
page", with its evidence quality recorded there.

**IT IS NEEDED HERE FOR A SPECIFIC REASON, which G341 created.** With RANGE at
zero the floor is 1170 Ω. That is below ElectroSmash's stated 2 KΩ power-on
minimum and only 17 % above Princeton's note 5. **A power cycle with the knob
down is therefore the one setting most likely to be used and the one most
exposed**, and nothing in the circuit stopped the sink conducting at power-on.
The hold makes where RANGE is set irrelevant to starting.

**ITS TOPOLOGY IS NOT A TRANSCRIPTION, AND MUST NOT BE READ AS ONE.**
ElectroSmash's schematic exists only as images that were not retrievable, so
what carries over is the *requirement* — hold pin 6 above the floor for longer
than the 400 ms auto-reset, then get out of the way — and not a circuit.

**Its own example values fail its own requirement**, which is the argument for
sizing ours independently. The page states R = 100K, C = 1µF with a time
constant of *"1 s"* and *"more than 1 second of start-up time"*. **100 KΩ × 1 µF
is 0.1 s.** A single-pole decay from 5 V with that constant holds a switch on
for 51 ms to 183 ms across the 2N7000's whole threshold range — **every one of
them shorter than the 400 ms it is supposed to outlast.**

**What is used here, and why a MOSFET rather than the page's BJT.** C11 couples
the power-on rail step onto Q2's gate, which starts near the rail and decays
through R13; Q2 shunts the summing node to ground while it conducts, so V_ctrl
is 0, Q1 is off, and pin 6 sees only R10's 47 KΩ. **A MOSFET gate draws no
current, so the decay is a pure exponential**; a bipolar base clamps at its
V_BE and the capacitor then discharges through the junction instead of the
resistor, which is what makes the page's BJT timing hard to predict and
beta-dependent. D1 clamps the gate on power-down, when C11 would otherwise
drive it to −5 V, and in doing so discharges C11 so a fast power cycle still
starts held — the job the page assigns to its diode.

**THE THRESHOLD IS TRANSCRIBED NOW, AND REVISION 4's FIGURE WAS CARRIED FROM
MEMORY.** onsemi 2N7000/D, Rev. 8, April 2011, sha256
`b9cfecc7be11b19ac817e3160d6c862494f28cae0bdc3e826ab83ab15749c228`:
**V_GS(th) minimum 0.8 V, maximum 3.0 Vdc, at V_DS = V_GS, I_D = 1.0 mA.** The
0.8–3.0 V span revision 4 used happens to be right, which does not redeem how
it got there — it was stated from memory in a document whose own rules forbid
exactly that, and the only reason it survived is luck.

**C11 IS 2.2 µF AND NOT 1 µF, BECAUSE THE REVIEW FOUND THE HOLD RELEASING
EARLY.** At 1 µF the corners do not clear 400 ms: 4.5 V with the capacitor at
−20 % gives `0.8 × ln(4.5/3.0) = 324 ms`, and even at 5 V the same part gives
409 ms — a 9 ms margin on the one assertion the hold exists to satisfy.
Revision 4 quoted 511 ms, from nominal parts at nominal rail. With 2.2 µF film
at ±10 % and R13 at ±5 %:

| Corner | τ | Hold |
| --- | --- | --- |
| **Shortest: 4.5 V, C −10 %, R −5 %, V_th 3.0 V** | **1.881 s** | **763 ms** |
| 5.0 V, nominal parts, V_th 3.0 V | 2.200 s | 1124 ms |
| Longest: 5.25 V, C +10 %, R +5 %, V_th 0.8 V | 2.541 s | 4781 ms |

The cost is up to ~4.8 s before the delay responds after power-on. On a bench
experiment that is noise, not a specification.

**AND THE SECOND HALF OF THAT FINDING IS TOPOLOGICAL, WHICH NO CHOICE OF VALUES
FIXES.** A capacitor-coupled gate responds to the rail's *rate of change*, not
to its level, so a slowly advanced supply never lifts the gate far enough to
shunt anything. At the worst-case corner above:

| Rail rise time | Peak gate | Hold above 3.0 V |
| --- | --- | --- |
| ≤ 10 ms | 4.50 V | 762 ms |
| 100 ms | 4.38 V | 745 ms |
| 300 ms | 4.16 V | 703 ms |
| 1.0 s | 3.49 V | 462 ms |
| 2.0 s | 2.77 V | **never holds** |

**So the permitted power-on is a stated condition of the experiment and belongs
in `BENCH.md`: the rail is switched, not advanced.** Anything that reaches its
final value inside a second satisfies it — a switch, a plug, a bench supply's
output enable. Winding a variable supply up by hand does not, and neither does
a brown-out that leaves the rail partway up. **In that case the knob is the
mitigation**: RANGE up before power-on puts R_sense at 21.2 kΩ, clear of every
floor on the page, which is a procedure rather than a circuit and is written
down as one.

**The release is measured at the summing node, not inferred from the gate.**
V_GS(th) is specified at I_D = 1.0 mA, and Q2 is being asked to sink about
100 µA — a current it passes well below its threshold voltage — so conduction
fades gradually and the figures above are conservative in the direction that
matters. What the test and the bench procedure record is **when V_ctrl at the
summing node starts to rise**, which is the thing the PT2399 actually sees.

**No new model kind.** `lib/model/kinds.ts` has no `mosfet`, and this design does
not add one: `circuits/h7-seed-bench/parts.ts` already models TO-92 MOSFETs as
`kind: "ic"` with an open pin vocabulary, and Q2 follows that precedent.

**It is NOT in the signal path, which rules out the cheaper version.** A
capacitor on the summing node would hold V_ctrl low at power-on with one part
and no transistor — and the summing node is 8.3 kΩ with R11 at 10K, so a
capacitor big enough to hold it through the 400 ms window (about 48 µF) rolls
the modulation off at 0.4 Hz, destroying the audio-rate FM the LFO exists to
produce. Q2 is off
and contributing only leakage once the hold releases.

### OWNER QUESTION — how far down should R9 go now?

**The hold changes what bounds the floor, and revision 5 changes which bound
binds.** If the resistance floor is only a start-up constraint — which note 5's
*"when power on"* supports and ElectroSmash asserts, but which Princeton
nowhere confirms — then after start-up the limits are **Icc** and the drive
itself. Revision 4 put both in the way. Neither is in the way now:

| R9 | Floor | Pin 6 draw | Fast end | Equivalent R at pin 6 | Icc total vs. 30 mA max | Sweep |
| --- | --- | --- | --- | --- | --- | --- |
| **1K2 (current)** | 1170 Ω | 0.75 mA | 68.0 ms | 3.35 kΩ | 15.7 mA | 8.4:1 |
| 820 Ω | 806 Ω | 1.07 mA | 56.5 ms | 2.34 kΩ | 16.1 mA | 10.1:1 |
| 470 Ω | 465 Ω | 1.83 mA | 45.4 ms | 1.37 kΩ | 16.8 mA | 12.5:1 |
| 220 Ω | 219 Ω | 3.84 mA | 37.2 ms | 0.65 kΩ | 18.8 mA | 15.3:1 |
| 150 Ω | 150 Ω | 5.61 mA | 34.8 ms | 0.45 kΩ | 20.6 mA | 16.3:1 |

**Two things moved since revision 4, and they move in opposite directions.**
The clamp at 0.833 V means every current here is about 2.4× smaller than
revision 4's table claimed, so **Icc stops being the wall** — even 150 Ω sits
at 20.6 mA against a 30 mA maximum, where revision 4 had 100 Ω going over.
Against that, every delay figure is slower: 470 Ω reaches 45.4 ms, not the
36.4 ms revision 4 quoted, and ElectroSmash's independently stated 35 ms
practical minimum is now only reached around 150 Ω.

**MY RECOMMENDATION HAS CHANGED, AND THE REVIEW IS THE REASON.** Revision 4
recommended 470 Ω. The review's position — *"retain the existing R9 for first
bring-up, then record PT2399 supply current, pin voltage, actual sink current
and clock with staged loads before qualifying any lower option"* — is better
reasoning than mine was, for a reason I had not weighed: **every row above
except the first predicts a current and then adds it to a typical Icc.** A
predicted current added to a typical figure cannot establish margin against a
maximum. So: **keep R9 at 1K2, build it, measure, and decide afterwards.** If
he wants a value provisionally pencilled in for after the measurement, 470 Ω
is where I would go first, at 45.4 ms and 16.8 mA.

**And the test that currently rejects every R9 below 1 kΩ stays as it is.** It
asserts note 5's bound against `DATASHEET.md`, so lowering R9 is **a deliberate
edit to that test, citing an owner decision, with the measurement beside it** —
never a quiet widening. `CLAUDE.md`'s rule about refusals that teach applies:
the failure message names the note, says the bound is not the knob's business,
and now also says what has to be measured before anyone argues with it.

**Why this is his and not mine.** Dropping R9 below 1 kΩ rests on reading note
5 as a start-up constraint. That reading is an inference from an ambiguous
translated sentence plus an uncited third-party claim, and R9 is the one part
holding the bound. `CLAUDE.md` forbids the agent producing an artifact from
authoring its acceptance criteria, and this is one. **The hold and D2 go in
either way** — both are strict improvements at any R9 — so a decision to leave
R9 at 1K2 forever costs nothing already built.

## What must be transcribed first

**No value above is committed until it is read from a named datasheet revision
with a sha256**, the way `docs/pt2399-core/DATASHEET.md` was done. **Four of the
five are done now, first-hand, in revision 5** — they were the critical path and
nothing the owner decides could invalidate them. The figures live in the
sections that use them and will live in `fig()` entries beside the model, the
way `circuits/h7-seed-prototype/supplies.ts` carries the TLC2272's.

1. **CD40106B Schmitt thresholds at 5 V — DONE.** TI SCHS097F (Nov 1998,
   revised Mar 2017), sha256
   `353407f22e66d14bd0d5c2aefc798601b4a917e802bab7c31340ee550bf167c1`, p. 5–6.
   **This one changed the circuit**: the 2.9 V / 1.9 V pair revisions 2 and 3
   designed against is the typical column, and against the guaranteed VNmin of
   0.9 V the 1M rate pots could not be relied on to oscillate. The same sheet's
   IINmax and output levels are transcribed in that section too.
2. **TLC2272 minimum supply voltage — DONE.** TI SLOS190H (Feb 1997, revised
   Mar 2016), sha256
   `e6890fdfe01a39165a27223d12a1549e00a9a0d155849b4efae666356bf2ae5a`, §6.3:
   VDD± ±2.2 V min, ±8 V max, so 4.4 V to 16 V single-supply. `supplies.ts`
   records `vddMax` and no minimum; this is the missing half.
3. **2N3904 h_FE at low current — DONE.** onsemi 2N3904/D, Rev. 3,
   October 2024, sha256
   `712eb4632ccd8786c58156bcf58802e6452aaadc067e9731d63f05fd7d803bc9`: minima
   of 40 at I_C = 0.1 mA and 70 at 1.0 mA, **both at V_CE = 1.0 V**, which this
   circuit sits slightly below — so beta here is unspecified rather than low,
   and R8 at 10K is sized to make that not matter.
4. **2N7000 V_GS(th) — DONE.** onsemi 2N7000/D, Rev. 8, April 2011, sha256
   `b9cfecc7be11b19ac817e3160d6c862494f28cae0bdc3e826ab83ab15749c228`: 0.8 V
   min to 3.0 V max at V_DS = V_GS, I_D = 1.0 mA. Revision 4's hold table used
   that span **from memory**, which is the thing this section exists to forbid;
   it happened to be right, which is luck and not method.
5. **1N4148 forward and reverse figures — DONE, and the forward one is
   load-bearing.** Vishay document 81857, Rev. 1.6, 07-Nov-2024, sha256
   `aefe85400a427ed886a4e1c88205ceabb9f9b38044b29c6acee4bb00146a44b7`: V_F
   **1 V maximum at I_F = 10 mA**, with no maximum stated at 1 mA, and reverse
   current 25 nA max at V_R = 20 V, 25 °C (50 µA at T_j = 150 °C). The 1 V
   figure is what sizes R11, and it is the reason the un-measured design gives
   up range.
6. **Icc, re-read against the R9 decision — STILL OPEN, and it cannot be closed
   by reading.** The 15 mA typical and 30 mA maximum figures are transcribed in
   `DATASHEET.md` from Princeton V1.6. The R9 table treats them as a budget
   that pin 6's draw adds to; **whether the quoted Icc already includes a pin-6
   path at some reference resistance is NOT STATED**, and if it does, those
   totals double-count. This is a measurement, not a transcription — which is
   why the review's "measure Icc with staged loads" is the answer and a
   re-reading is not.

## Tests

- Every declared port resolves to a net the circuit carries, and every component
  sits on declared nets.
- **The floor is checked against the datasheet document, not a number written
  here**, at **worst case over R9's declared tolerance with RV7 at zero** —
  the pot can only raise R_sense, so its minimum is the only case that can
  violate. The assertion is against **note 5's 1 kΩ specifically and not the
  recommended-conditions figure**, because the owner's RANGE decision put the
  latter under his hand and left only the latch-up bound to the copper.
  Lowering R9 fails, and the failure names the note it breaks, says why that
  bound is not the knob's business, and names what has to be measured before
  anyone argues with it.
- **The whole pin-6 voltage budget is asserted, not just the clamp.** The
  summer's worst-case output plus D2's maximum forward drop plus the 0.5 V
  minimum V_CE must not exceed the V₆ the test reads from `DATASHEET.md`.
  Removing R11, raising it past 10K, or raising the rail fails — and the
  failure says that Q1 leaving its active region breaks the control law
  `I = V_ctrl / R_sense`, which is what the whole circuit rests on. **It is
  asserted at both ends of RV7's travel**, because the budget not depending on
  R_sense is the property that makes RANGE safe to hand him.
- **D2's orientation is asserted** — anode on `vco_drive`, cathode on Q1's
  collector. Reversing it or removing it fails, and the failure says that the
  direction it blocks is the one `DATASHEET.md` records as **NOT STATED** with
  no maximum current figure, so there is no value at which the path is known to
  be safe.
- **The base drive is asserted against the transcribed h_FE minima**: the
  current available through R8 at U2B's guaranteed output swing exceeds
  `I_sink / h_FE(min)` at the fitted R9, by a stated margin. Raising R8 or
  lowering R9 past that margin fails. **This test exists because revision 4 had
  no such check and shipped an R9 table whose lower half the circuit could not
  reach.**
- **Every coupling ratio is asserted against the transcribed thresholds, at the
  worst case**: with the rate pot at maximum, the coupling resistor at −5 %,
  the rail at 5.25 V and input leakage at the datasheet maximum, the low
  asymptote is below VNmin and the high asymptote above VPmax. Raising a rate
  pot or lowering a coupling resistor fails. **Asserting it against the typical
  thresholds is what let revision 3 ship a ratio that stalls**, so the test
  reads the MIN and MAX columns and the typical column is not used.
- **The ring is asserted closed** — each of the three oscillators both drives
  one coupling resistor and is driven by one. A chain fails.
- **The startup hold outlasts the auto-reset at the worst corner**, not at
  nominal: the test takes the rail at 4.5 V, C11 at −10 %, R13 at −5 % and the
  gate threshold at the top of the transcribed 0.8–3.0 V span, and asserts the
  resulting hold still exceeds the 400 ms it reads from `DATASHEET.md`. It is
  written this way because ElectroSmash's published values fail precisely this
  assertion at every point in the same span, **and because revision 4's own
  values failed it at 4.5 V while a nominal-case figure said they passed.**
- **The hold's dependence on rail rise time is NOT a test, and saying so is the
  point.** No assertion over component values can constrain how the operator
  switches on. The sizing is tested; the rise-time condition is carried in
  `BENCH.md` as a procedure, and the release is a measurement taken at the
  summing node rather than a figure anyone asserts.
- **Q2 shunts the summing node and nothing else**: the test asserts its drain is
  on the summing node and not in the pin-6 path, so the hold can never become a
  second current route into pin 6.
- Every unused 40106 inverter input is bound to `gnd`; the test names them.
- The sink's maximum current lands on a delay inside the range Table 1
  tabulates.
- The rig binds `cv_out` to `cv_in`, `vco_drive` to the core's `vco`, each on
  one net, passes `input` and `output` through, and leaves no port unbound.

## The bench procedure comes FIRST, and that is a change

**OWNER QUESTION 2 — may the first task be a measurement on your board rather
than a circuit?** Pin 6's behaviour is a dependency, not a figure: R11, R9,
R10, D2's share of the budget and both pots' scaling are sized from V₆ = 2.5 V,
and that number comes from fitting ElectroSmash's table, not from Princeton.
`DATASHEET.md` records pin 6's programming method as **NOT STATED**. So the
plan's first task is to measure, on the fabricated board:

- **V₆ unloaded**, against the 2.5 V figure.
- **V₆ under load, with resistors to ground only** — a staged set, 47K down to
  1K2, recording at each step the load resistance, V₆, the resulting current,
  **the chip's supply current**, and the clock. That set of rows is what answers
  the open Icc question, settles whether the quoted Icc already includes a pin-6
  path, and gives the delay-versus-current curve for this part rather than for
  ElectroSmash's.
- **The fitted D2's forward drop at about 1 mA**, which is two minutes with a
  meter and is worth 10 ms of fast end: it is what lets R11 go from the 10K the
  unmeasured worst case demands to the 15K or 18K the real parts allow.
- **The hold's release at the summing node**, with the rail's rise time
  recorded beside it.

**NOTHING IS FORCED INTO PIN 6, and revision 4 said otherwise.** Revision 4
listed *"pin 6's I–V behaviour in both directions"* as part of this first task
while the non-goals forbade driving current into pin 6 — the review caught the
contradiction and it is the review's point 4. The non-goal wins: **loads to
ground only.** Characterising pin 6 under reverse drive needs a current-limited
source, a stated limit, its own approval, and a circuit that is not this one,
since D2 now blocks that direction deliberately.

That is a few resistors and a meter on a board he already has. It needs his
go-ahead because it is his hardware, and it reorders the work: **bench first,
values second.** If he would rather not probe it, the fallback is the design
exactly as written — R11 at 10K is already sized for the worst case the
datasheets permit — at a sweep of 8.4:1 instead of whatever the measurement
allows. **That fallback is a real option and not a refusal**, and it is also why
nothing here is blocked on him: the unmeasured values are the safe ones.

## The drawing route

`make draw` needs a board declaration these circuits do not have. **This design
does not extend it.** The loop is run by hand for these first pages, exactly as
the five run directories under `docs/research/` did before `draw` existed — and
`draw` itself, per `make/perfboard.mk`, was written to absorb mechanics those
runs had already hand-written five times. Extending it from a single instance
would be designing against a shape nobody has seen twice.

Instead: run `TOOLING.md`'s loop by hand, commit the repair beside each page per
§5.5, and record what the run took. Extending `draw` becomes a follow-on once
there is a third experiment to generalise from.

**Op-amp pages are not new ground here.** `circuits/h7-platform` and
`circuits/h7-seed-bench` both carry op-amps, and the owner has given a verdict
on all fourteen bench pages. The first draft named "no op-amp circuit has been
through the drawing path" as a risk; that was false on the platform branch and
the claim is struck.

Each page is handed to the owner for a verdict per `EVALUATING-DRAWINGS.md` §3
and §4, and committed only after he gives one.

## What is left to the builder

- The copperhead intent's shape and the arrangement variants to draft.
- Pot tapers. Linear for RATE and CHAOS, linear for DEPTH and CENTRE; the model
  requires a `taper` object on each and `validate.ts` refuses one without.
- **My call:** the experiments declare ports and carry **no connector
  component**. The physical interface is jumper wires to the core board's J1,
  and a header a breadboard does not have would be a false component.
- **My call:** Stage A is a follower over a passive summer rather than an active
  summing amplifier. The two controls interact only through the averaging, which
  is predictable and documented. Full travel needs both knobs up — that is what
  a two-input averaging summer does, and it is a documented feel rather than a
  fault. An active summer is the change if it annoys him at the bench.
- **My call:** SW2's R5 dropped from 100K to 10K and C6 rose from 1µF to 10µF.
  At revision 2's values RV5's 100K loaded the smoothed path 2:1, so SHAPE
  halved depth *and* centre and flipping it jumped the delay — a 6 dB change
  dressed as a waveform switch. At 10K/10µF the loss is 9 % and the time
  constant is ~91 ms.
- **My call:** C8's 100pF stays. Cheap insurance on a feedback loop with a
  transistor inside it. The pole R8 puts inside that loop is five times smaller
  at 10K than at revision 4's 47K, which helps rather than hurts.
- **My call:** D2, a series diode in Q1's collector, rather than verifying a
  sink-only property that revision 3 could only bound. The review offered both
  routes. The diode costs 0.65-1.0 V of pin 6's 2.5 V budget, which is 22 ms of
  fast end at R9 = 1K2 and visible in every table above; it buys the removal of
  a drive path into a pin whose programming method the manufacturer never
  documents. **Spending a quarter of the budget to delete an undocumented
  failure mode is the trade I made**, and the measurement that opens the budget
  back up is one resistor and a meter.
- **My call:** the rate pots are 500K rather than 1M, and the coupling
  resistors stay at 4M7. Taking the coupling to 10M clears the same threshold,
  and both are defensible; 500K keeps the coupling current an order of
  magnitude above the 40106's own input-current maximum and 10M does not. The
  cost is 64:1 of rate range per cap instead of 127:1.
- **My call:** SW1 and SW2 are drawn as switches but may be jumper wires on the
  breadboard. The model declares switches because that is what the circuit
  means; how he fits them is his.
- Whether to simulate Stage A, Stage B and one oscillator alone. All are made of
  parts this repository has models for, so an operating point is reachable even
  though the PT2399 side is not. Worth doing if it is cheap; not a goal.
