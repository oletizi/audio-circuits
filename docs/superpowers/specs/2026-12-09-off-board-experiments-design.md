# Bench experiment circuits, and the first two: `cmos-chaos-lfo` and `vco-current-drive`

**Status:** design, awaiting owner approval. Nothing is built from this yet.
**Two questions are open to the owner**, marked **OWNER** below: how far R9 may
drop now that a startup hold exists, and whether the first task may be a
measurement on his fabricated board. A third — which resistance floor binds —
he answered on 2026-12-10, and the answer changed the architecture rather than
the value. See "The RANGE control".

## Revision history

**First draft, `f7bac8cd`.** ±12 V, one circuit, an external Eurorack LFO.

**Revision 2, `742f3c38`.** One 5 V rail and our own LFO, after the owner asked
whether we could build one. Two circuits. Platform-branch vocabulary.

**Revision 3, this one.** A builder check read revision 2 and found four
electrical faults. They are recorded here rather than silently repaired,
because two of them falsify claims revision 2 made in bold, and because the
first one changes the order of the work.

1. **Q1 left its active region inside the ordinary control range, and past
   that the base-collector junction forward-biased and pushed current *into*
   pin 6** — the one direction the datasheet never documents. Fixed by
   clamping V_ctrl, and bounded a second time by R8.
2. **The LFO's coupling ratios could not oscillate.** `k = R_c/R_t ≤ 1`
   admits no threshold pair at all, and one of the two coupling resistors sat
   at k = 0.99. Fixed by making the coupling pots dividers feeding fixed
   resistors sized for k ≈ 4.65 worst case.
3. **"Cross-coupled" was false.** Revision 2 had two one-way resistors — a
   chain, C → B → A, with nothing returning from A. A third resistor closes
   the ring.
4. **The CHAOS control's sense was backwards**, the timing caps' leakage was
   the same order as their charging current, the default R_sense cleared the
   2 kΩ floor by less than a 5 % resistor's tolerance, and the SHAPE switch
   moved depth and centre as well as shape. All fixed below.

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
tolerance. It is why the oscillator core is a ring of cross-coupled CMOS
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
  test. **Revision 3 makes this load-bearing in a new way**: the V_ctrl clamp
  below is sized from it, so if V₆ is lower than believed the clamp is too
  high. That is exactly why R8 bounds the fault a second time, by a route that
  does not depend on the figure.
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
| RV1 | 1M | RATE A |
| R1 | 10K | stops RV1 short of zero |
| C1/C2/C3 | 10µF / 100nF / 10nF **film** | timing cap for A, selected by SW1 |
| RV2 | 1M | RATE B |
| R2 | 10K | stops RV2 short of zero |
| C4 | 10µF **film** | timing cap, B |
| RV3 | 1M | RATE C |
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

**WHY THE COUPLING RESISTORS ARE 4M7 AND NOT 1M, which is the part a test
holds.** For a timing node charged through R_t from its own output and through
R_c from another oscillator's, with k = R_c/R_t, the node's asymptotes while
the coupling source sits still are VDD·k/(k+1) and VDD/(k+1). Completing a
cycle needs V_T+ below the first and V_T− above the second — so **at k = 1 both
asymptotes are VDD/2 and the condition becomes V_T− > V_T+, which no Schmitt
trigger satisfies. k ≤ 1 cannot oscillate at any threshold.** Revision 2 put a
1M coupling resistor against a timing resistance whose maximum is 1.01M, giving
k = 0.99: oscillator B would have stalled into a flip-flop over the top of its
rate travel. With R_t max 1.01M and R_c 4M7, k = 4.65 at the worst case and the
asymptotes are 0.88 V and 4.12 V, clear of any plausible threshold pair.

**And RV4 is a divider because a rheostat has its sense backwards.** As a
rheostat, zero ohms is *maximum* coupling — a CMOS output straight across a
10 µF cap — and the decoupled end is full resistance, where k is already the
perturbed case. There is no periodic end at all. As a divider feeding a fixed
4M7, the coupling *ratio* is constant and the pot sets modulation *depth*: at
zero the wiper sits at ground, A's link to B carries no signal, and **A
free-runs periodically**, which is what revision 2 claimed and did not deliver.
Turned up, A joins the ring and stops repeating.

**The ring is closed: B → A, C → B, A → C.** Revision 2 had only the first two,
which is a chain with nothing returning from A, while calling it "cross-coupled"
three times. One resistor fixes the netlist to match the prose.

**The timing caps are film, and the reason is leakage.** At RV1 full the node
charges with about 3 µA. A 10 µF aluminium electrolytic leaks roughly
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
| R11 | 33K | **summing node to `gnd` — clamps V_ctrl to 1.99 V** |
| R8 | 47K | U2B output to Q1 base — **bounds injection into pin 6** |
| R9 | **1K2, 1 %** | **R_sense floor — the one part enforcing note 5's 1 kΩ** |
| RV7 | 20K | **RANGE** — in series with R9; sets how far past spec the sweep reaches |
| R10 | 47K | R_fixed, `vco_drive` to `gnd` — sets the slow end |
| C8 | 100pF | compensation, U2B out to in− |
| Q1 | 2N3904 | the sink. Model at `lib/sim/models/2N3904.spice` |
| C9 | 100nF | decoupling at U2 |
| C10 | 10µF | bulk |
| Q2 | 2N7000 | **startup hold** — N-MOSFET, drain on the summing node, source to `gnd` |
| C11 | 1µF | `vcc` to Q2 gate — couples the power-on step |
| R13 | 1M | Q2 gate to `gnd` — sets the hold time, τ = 1 s |
| D1 | 1N4148 | cathode on Q2 gate, anode on `gnd` — clamps and resets C11 |

**Stage A is U2A as a follower** over a passive three-resistor summer:
V_ctrl = (V_DEPTH + V_CENTRE) × 0.199, so **both wipers at the rail give
1.99 V**, not 5 V.

**R11 IS THE FIX FOR THE WORST FAULT IN REVISION 2, and it is worth stating
what it prevents.** Without it V_ctrl reached 5 V. The sink needs
V_CE ≳ 0.3 V, i.e. V_ctrl ≲ 2.2 V, so **more than half the DEPTH/CENTRE range
was past the sink's compliance** — an ordinary setting, not a fault case. Past
it U2B rails up, Q1's base-collector junction forward-biases, and base current
flows out of the collector **into pin 6** instead of through R9. `DATASHEET.md`
records that whether pin 6 is current- or voltage-programmed is **NOT STATED**
and that there is **no maximum current figure for it**, so that is an active
drive, in the one direction the part has never been documented in, on a pin
described only as a resistance to ground. If pin 6 is a high-impedance mirror
input, injection lifts it above 2.5 V and the delay goes *long* again: the
control is non-monotonic, not hard-stopped. Revision 2 called this "a usable
hard stop rather than a fault". It was neither.

With R11 at 33K, V_CE never falls below 0.51 V and Q1 stays in its active
region across the whole of both pots' travel.

**R8 at 47K bounds the same fault by a route that does not depend on V₆.** The
clamp is sized from 2.5 V, which the manufacturer does not state; if V₆ is
really lower, the clamp is too high and injection returns. A 47K base resistor
holds any injection to about 22 µA regardless. The base needs only 8–17 µA at
these currents, dropping 0.4–0.8 V across it, well inside U2B's 4.25 V reach.
The cost is a pole inside the feedback loop; **loop stability is a bench
observation, not a claim made here.**

**Stage B is U2B, Q1 and one resistor, and the reason is the headroom.** The
±12 V draft had `R_limit` in the collector *and* `R_sense` in the emitter. On
5 V that cannot work: pin 6 has only 2.5 V to give, and at 1.1 mA two 2.2K
resistors want 5 V of it. Putting the sense resistor in the emitter and the
collector straight on pin 6 fixes it **by removing a part**. U2B holds the
emitter at V_ctrl, so I_sink = V_ctrl / R9.

**R9 bounds pin 6 from below, and the bound survives two failures.** Pin 6
cannot see less than R9 ∥ R10 if Q1 fails collector-to-emitter short, because
the resistor is in the current path rather than the control path; and it cannot
be bypassed through the base now that R8 is 47K. **With R11 in place the
control loop never reaches that bound at all** — it is a safety limit, not an
operating point, which is the distinction revision 2 collapsed by quoting the
saturated figure as the circuit's "fast end".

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

| RV7 | R_sense | Floor | Controlled fast end | Sweep | Clock vs. the 5 MHz ceiling |
| --- | --- | --- | --- | --- | --- |
| 0 | 1200 Ω | 1170 Ω | 46.5 ms | 12.2:1 | **2.95× over** |
| 1K | 2200 Ω | 2102 Ω | 59.6 ms | 9.5:1 | 2.30× over |
| 3K | 4200 Ω | 3855 Ω | 84.1 ms | 6.8:1 | 1.63× over |
| 6K | 7200 Ω | 6244 Ω | 116.7 ms | 4.9:1 | 1.17× over |
| 13K8 | 15.0 kΩ | 11.37 kΩ | 184.0 ms | 3.1:1 | inside |
| 20K | 21.2 kΩ | 14.61 kΩ | 224.6 ms | 2.5:1 | inside |

R10 at 47K puts the sink-off end at 568 ms at every setting — deliberately past
the end of Table 1.

**The clamp survives the whole sweep, which is what makes this safe to hand
him.** V_CE = V₆ − V_ctrl and V_ctrl is capped at 1.988 V by R11, so **V_CE is
0.512 V at every RANGE setting** — independent of R_sense. Turning RANGE to
zero cannot reintroduce the injection fault that revision 3 fixed. And if Q1
fails collector-to-emitter short at RV7 = 0, pin 6 still sees 1170 Ω.

**What this costs: R_sense sets the current scale as well as the floor**, so
DEPTH and CENTRE recalibrate as RANGE turns, and the modulation ratio moves
from 12.2:1 to 2.5:1 across its travel. That is inherent to a one-resistor
sink and is documented in `BENCH.md` rather than engineered away.

**Two more limits he may want, neither of them designed in.** Supply voltage is
one: `DATASHEET.md` gives Vcc 4.5 / 5 / 5.5 V, and because pin 2's REF is
VCC/2, moving Vcc moves V₆ and rescales every current in the table — another
reason the measurement below comes first. Driving current *into* pin 6 is the
other: revision 3 bounded that to ~22 µA because it was happening *by accident
and uncontrolled*. Exploring it deliberately, from a current-limited source, is
a different experiment, and the present design forbids it rather than
supporting it.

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
than the 400 ms auto-reset, then get out of the way — and not a circuit. The
part types the page does give (BC337, 1N4001, an RC) are not what is used below,
and that is deliberate: see the arithmetic.

**Its own example values fail its own requirement**, which is the argument for
sizing ours independently. The page states R = 100K, C = 1µF with a time
constant of *"1 s"* and *"more than 1 second of start-up time"*. **100 KΩ × 1 µF
is 0.1 s.** A single-pole decay from 5 V with that constant holds a switch on
for 51 ms to 183 ms across any threshold from 0.8 V to 3.0 V — **every one of
them shorter than the 400 ms it is supposed to outlast.**

**What is used here, and why a MOSFET rather than the page's BJT.** C11 couples
the power-on rail step onto Q2's gate, which starts near 5 V and decays through
R13 with τ = 1 s; Q2 shunts the summing node to ground while it conducts, so
V_ctrl is 0, Q1 is off, and pin 6 sees only R10's 47 KΩ. **A MOSFET gate draws
no current, so the decay is a pure exponential**; a bipolar base clamps at its
V_BE and the capacitor then discharges through the junction instead of the
resistor, which is what makes the page's BJT timing hard to predict and
beta-dependent. D1 clamps the gate on power-down, when C11 would otherwise drive
it to −5 V, and in doing so discharges C11 so a fast power cycle still starts
held — the job the page assigns to its diode.

| Gate threshold | Hold time at τ = 1 s |
| --- | --- |
| 0.8 V | 1833 ms |
| 2.1 V | 868 ms |
| 3.0 V | 511 ms |

**The 2N7000's threshold is specified over 0.8-3.0 V and every point in that
range clears 400 ms**, so the hold does not depend on which part is fitted —
which is the property the page's values lack. The cost is up to ~2 s before the
delay responds after power-on.

**No new model kind.** `lib/model/kinds.ts` has no `mosfet`, and this design does
not add one: `circuits/h7-seed-bench/parts.ts` already models TO-92 MOSFETs as
`kind: "ic"` with an open pin vocabulary, and Q2 follows that precedent.

**It is NOT in the signal path, which rules out the cheaper version.** A
capacitor on the summing node would hold V_ctrl low at power-on with one part
and no transistor — and would also low-pass the modulation at about 0.24 Hz,
destroying the audio-rate FM the LFO exists to produce. Q2 is off and
contributing only leakage once the hold releases.

### OWNER QUESTION — how far down should R9 go now?

**The hold changes what bounds the floor, and the new bound is Princeton's
rather than ElectroSmash's.** If the resistance floor is only a start-up
constraint — which note 5's *"when power on"* supports and ElectroSmash asserts,
but which Princeton nowhere confirms — then after start-up the binding limit is
**Icc, which the datasheet does state: 15 mA typical, 30 mA maximum.**

| R9 | Floor | Fast end | Pin 6 draw | Icc total vs. 30 mA max |
| --- | --- | --- | --- | --- |
| **1K2 (current)** | 1170 Ω | 46.5 ms | 1.71 mA | 16.7 mA |
| 470 Ω | 465 Ω | 36.4 ms | 4.28 mA | 19.2 mA |
| 220 Ω | 219 Ω | 32.9 ms | 9.09 mA | 24.0 mA |
| 100 Ω | 100 Ω | 31.1 ms | 19.9 mA | **~35 mA, over the maximum** |

**My recommendation is 470 Ω**, for three reasons that are not just "lower is
more extreme". It lands on 36.4 ms against ElectroSmash's independently stated
practical minimum of 35 ms, so two sources agree there. Icc stays at 19.2 mA
against a 30 mA maximum. And it widens the sweep to 15.6:1 from 12.2:1.

**220 Ω is available if he wants the Icc wall**, at 24.0 mA. **Below that the
part is out of specification on supply current for almost nothing**: the
ElectroSmash fit's own asymptote is 29.70 ms, so 100 Ω buys 1.8 ms over 220 Ω
while exceeding the maximum — which is exactly what the page means by *"an
increase in the current demand without shorting the delay time"*, now with a
number on it.

**Why this is his and not mine.** Dropping R9 below 1 KΩ rests on reading note
5 as a start-up constraint. That reading is an inference from an ambiguous
translated sentence plus an uncited third-party claim, and R9 is the one part
holding the bound. `CLAUDE.md` forbids the agent producing an artifact from
authoring its acceptance criteria, and this is one. **The hold goes in either
way** — it is a strict improvement at any R9 — so a decision to leave R9 at 1K2
costs nothing already built.

## What must be transcribed first

**No value above is committed until these are read from a named datasheet
revision with a sha256**, the way `docs/pt2399-core/DATASHEET.md` was done.
Every rate figure here is a rule of thumb and is marked as one.

1. **CD40106B Schmitt thresholds at 5 V.** They set the oscillator period, and
   — this is what revision 2 missed — **they decide which side of the
   oscillate/stall boundary each coupling ratio lands on**. The deferral is not
   neutral. The 4M7 choice leaves k = 4.65 against a boundary near 1.6, so
   there is margin, but the margin is a claim until the figures are read. The
   part-to-part spread is itself worth recording: it is part of the
   unpredictability.
2. **TLC2272 minimum supply voltage.** `supplies.ts` records `vddMax` but no
   minimum, and this design runs a 5 V span.
3. **2N3904 h_FE at 50 µA to 1.2 mA.** Low-current beta sets the base current
   U2B must supply and whether R8 at 47K is right.
4. **2N7000 V_GS(th), and its Icc-relevant siblings.** The hold-time table above
   spans 0.8 V to 3.0 V because that is the threshold range this agent carried
   **from memory**, which is exactly what this section exists to forbid. The
   conclusion is robust — every point in that span clears 400 ms, and the span
   is wide enough that a narrower real one cannot break it — but the span itself
   is unverified and the table must be regenerated from a cited revision.
5. **Icc, re-read against the R9 decision.** The 15 mA typical and 30 mA maximum
   figures are already transcribed in `DATASHEET.md` from Princeton V1.6. The
   R9 table treats them as a budget that pin 6's draw adds to, which is an
   assumption about how the part's supply current is specified — whether the
   quoted Icc already includes a pin-6 path at some reference resistance is
   **NOT STATED**, and if it does, the totals in that table double-count.

## Tests

- Every declared port resolves to a net the circuit carries, and every component
  sits on declared nets.
- **The floor is checked against the datasheet document, not a number written
  here**, at **worst case over R9's declared tolerance with RV7 at zero** —
  the pot can only raise R_sense, so its minimum is the only case that can
  violate. The assertion is against **note 5's 1 kΩ specifically and not the
  recommended-conditions figure**, because the owner's RANGE decision put the
  latter under his hand and left only the latch-up bound to the copper.
  Lowering R9 fails, and the failure names the note it breaks and says why that
  bound is not the knob's business.
- **V_ctrl's clamp is asserted**: the summer's maximum output keeps V_CE at or
  above 0.5 V at V₆ = 2.5 V. Removing or raising R11 fails, and the failure says
  why pin 6 must not be driven. **It is asserted at both ends of RV7's travel**,
  because the clamp not depending on R_sense is the property that makes RANGE
  safe to hand him.
- **Every coupling ratio is asserted above the oscillate boundary**: for each
  coupling resistor, k at the worst case (rate pot at maximum) exceeds the
  threshold-derived minimum. Lowering a coupling resistor or raising a rate pot
  fails.
- **The ring is asserted closed** — each of the three oscillators both drives
  one coupling resistor and is driven by one. A chain fails.
- **The startup hold outlasts the auto-reset at every gate threshold in the
  fitted part's range**, not just at its typical value — the test sweeps the
  threshold span and asserts the shortest hold still exceeds the 400 ms it reads
  from `DATASHEET.md`. It is written this way because ElectroSmash's published
  values fail precisely this assertion, at every point in the same span.
- **Q2 shunts the summing node and nothing else**: the test asserts its drain is
  on the summing node and not in the pin-6 path, so the hold can never become a
  second current route into pin 6 — the fault class R8 and R11 exist to bound.
- Every unused 40106 inverter input is bound to `gnd`; the test names them.
- The sink's maximum current lands on a delay inside the range Table 1
  tabulates.
- The rig binds `cv_out` to `cv_in`, `vco_drive` to the core's `vco`, each on
  one net, passes `input` and `output` through, and leaves no port unbound.

## The bench procedure comes FIRST, and that is a change

**OWNER QUESTION 2 — may the first task be a measurement on your board rather
than a circuit?** Finding 1 turns pin 6's behaviour from a figure into a
dependency. The clamp, R8, R9, R10 and the pot scaling are all sized from
V₆ = 2.5 V and from the assumption that pin 6 only ever *sinks*. Both come from
a transcription that says NOT STATED. So the plan's first task is to measure, on
the fabricated board:

- V₆ unloaded, and under load at several currents, against the 2.5 V figure.
- **Pin 6's I–V behaviour in both directions** — what it does when a few
  hundred µA is forced *into* it, which is the case the fault above would have
  produced and which nothing documents.

That is a few resistors and a meter on a board he already has. It needs his
go-ahead because it is his hardware, and it reorders the work: **bench first,
values second.** If he would rather not probe it, the fallback is to size
everything from the worst case the datasheet permits and accept a narrower
sweep, which is a real option and not a refusal.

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
  transistor inside it, now with a 47K base resistor also in it.
- **My call:** SW1 and SW2 are drawn as switches but may be jumper wires on the
  breadboard. The model declares switches because that is what the circuit
  means; how he fits them is his.
- Whether to simulate Stage A, Stage B and one oscillator alone. All are made of
  parts this repository has models for, so an operating point is reachable even
  though the PT2399 side is not. Worth doing if it is cheap; not a goal.
