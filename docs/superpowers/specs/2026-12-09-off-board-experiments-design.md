# Off-board experiment circuits, and the first one: `vco-current-drive`

**Status:** design, awaiting owner approval. Nothing is built from this yet.

## Intent, and why now

The owner wants to modulate the PT2399's delay clock from an LFO, on a
breadboard, against the fabricated `pt2399-core` board. He expects this to be
the first of several off-board experiments against that board, and said plainly
what makes the filing question hard:

> *"I won't know the final disposition of any of them until I've tinkered with
> them."*

So the repository needs somewhere to keep an off-board circuit that is a
first-class model with a schematic he can read at the bench, **and** that costs
nothing to graduate into a built board or to abandon. A home that forces the
disposition decision up front is the wrong home, because that decision is the
one he cannot make yet.

The circuit itself exists because `pt2399-core` brings pin 6 out raw: the `VCO`
net's only other member is `U1.6`, so the delay-time control element is entirely
off-board by the board's own design. Whatever gets hung on J1 pin 3 *is* the
delay-time control.

## Goals

1. **A circuit model** for the CV-to-current-sink interface that drives the
   `vco` port of `pt2399-core`, in `circuits/`, built from this repository's own
   model vocabulary.
2. **A rig** that composes `pt2399-core` and the experiment through their
   declared ports, so the pairing is checked by `done()` rather than discovered
   at the bench.
3. **A KiCad schematic page** he can read while wiring, produced through
   `TOOLING.md`'s draughting loop. The verdict on that page is his.
4. **A bench procedure** carrying the step-0 measurement that the component
   values depend on, with somewhere to record the reading.
5. **A convention for off-board experiments generally** — where they live, how
   they declare what they attach to, and how they graduate — demonstrated by
   this one rather than asserted in the abstract.

## Non-goals

- **No BOM gate, and no `bomConditions` export.** `CLAUDE.md` records the
  owner's ruling that a fully specified BOM binds where someone else sources and
  places the parts; it does not bind a hand-built circuit. Parts carry an `mpn`
  where one is genuinely known and nothing is gated on sourcing.
- **No rail-bound resistor wattage check**, and the reason is specific rather
  than convenience. `railBoundResistorWatts` assumes the worst case is the whole
  rail across any resistor. On a ±12 V supply that is a 24 V span, which would
  refuse the 1 kΩ base resistor at 576 mW — a figure no part of this circuit can
  reach, since that resistor sits between an op-amp output and a base clamped
  near 0.7 V and sees at most about 11 V. The crude bound is simply the wrong
  instrument here. Nothing in the circuit dissipates more than a few tens of
  milliwatts.
- **No stripboard or perfboard layout, and no `boards/` entry.** That is what
  graduation adds.
- **No PCB.**
- **No SPICE operating point.** No PT2399 model exists, which `CLAUDE.md`
  already records. The op-amp and transistor stage alone could be simulated, and
  this design does not do so; see "What is left to the builder".
- **No change to `pt2399-core`**, its model, its board, or its `regen_*`
  component ids. That naming defect is recorded in `docs/pt2399-core/DATASHEET.md`
  and renaming it is a separate decision of his.

## Anti-goals

These would make the work a failure even if it functioned.

- **A status directory.** `circuits/experiments/<name>/` files a circuit by how
  settled it is, which is the one thing the owner says he cannot know. Every
  graduation would be a move, a rename and a broken link. `CLAUDE.md` already
  records this mistake once, in the deleted `reference/` directory: a name that
  described status rather than kind and quietly asserted nobody would change it.
- **A second transcription of the datasheet figures.** The resistance floors and
  the delay-versus-resistance data live in `docs/pt2399-core/DATASHEET.md`, with
  `tests/circuits/pt2399-pin6-current.test.ts` holding them. Component values
  here are **checked against that document**, never restated beside it.
- **An agent verdict on the drawing.** `EVALUATING-DRAWINGS.md` §1, §2 and §5
  bind: a drawing has no quality until a qualified reviewer says so, the agent
  reports observations and never verdicts, and approval is state the reviewer
  writes.
- **Values that can drift between the model and the schematic.** The page is
  drafted from the model, never typed alongside it.

## Constraints

- **`EVALUATING-DRAWINGS.md` binds before anything here.** Every drawing is
  shown; only an electrical fault may withhold one; a message carrying a drawing
  carries a question and nothing else.
- **`TOOLING.md` is the procedure for producing a page**: `make draught-doctor`
  first, build the copperhead intent from the repository's own model, draft more
  than one arrangement, render, look at the render, repair with akcli, re-render,
  commit the repair and not only the page, then hand it to the reviewer.
- **The draughting toolchain is pinned and verified.** `draughting/tools.lock.json`
  — copperhead 0.12.0, akcli 0.22.0, kicad-cli 10.0.5. `make draught-doctor`
  passed on this tree on 2026-12-09.
- **`make draw` cannot be used as-is.** It resolves its whole context from
  `$(CURDIR)` and requires a `perfboard.json` board declaration; an off-board
  circuit has none. See "The drawing route" below.
- **Pin 6's voltage is NOT STATED by the manufacturer.** 2.5 V is a working
  figure supported by two independent published sources, held by a committed
  test. Every component value below depends on it, and the design must keep
  saying so rather than quietly promoting it to fact.
- `CLAUDE.md` house rules: explicit relative imports with the file extension, no
  `any` and no casts, files of 300-500 lines, no fallbacks or mock data outside
  test code.

## Approaches

Three were considered. The owner picked **B**.

**Rejected before the choice — a status directory.** `circuits/experiments/<name>/`.
Dropped for the reason under Anti-goals: it files by a property that changes,
and the owner has said he cannot set that property yet.

**A — Flat `circuits/<name>/`, standalone.** The experiment declares its own
ports and knows nothing about `pt2399-core`. Graduation is purely additive: it
gains a `boards/<name>/` entry and nothing moves. The simplest thing that works.
Trades away any check that the experiment's output port actually mates with the
core board's `vco` port; a mismatch surfaces at the bench.

**B — Flat `circuits/<name>/`, plus a committed rig. CHOSEN.** The same
directory shape, plus a small module that `include()`s both circuits and binds
their ports. Costs about fifteen lines. Buys three things: the port binding
becomes a construction error at `done()` instead of a bench surprise; the
schematic can show the interface as a real connection rather than a floating
label; and "off-board experiment" becomes a modelled relationship rather than a
folder name, which is what was actually asked for. It also costs nothing at
graduation — a rig describing how a circuit connects to its host stays correct
when that circuit becomes a board.

## The convention

**An off-board experiment is an ordinary circuit.** It lives at
`circuits/<name>/` like any other, because it is one. What marks it as not-yet-built
is the absence of a `boards/<name>/` entry, and `boards/` already carries that
meaning — "a thing that was or will be built". No directory anywhere encodes
status.

**What it attaches to is declared in the model, not in the path.** An experiment
carries one rig module per host it attaches to, named for that host, inside its
own directory. An experiment that attaches to two hosts carries two rigs; one
that attaches to none carries none.

```
circuits/vco-current-drive/
    vco-current-drive.ts        the model and its declared ports
    rig-pt2399-core.ts          composes host + experiment, binds ports
    vco-current-drive.kicad_sch the page, once the owner has given a verdict
docs/vco-current-drive/
    BENCH.md                    procedure, with the step-0 reading recorded
tests/circuits/vco-current-drive.test.ts
```

**Graduation is additive and moves nothing:** add `boards/vco-current-drive/perfboard.json`
and the existing targets apply. **Abandonment is a deletion**, and the rig makes
it obvious what else referenced it.

## The circuit

Values rest on V₆ = 2.5 V and on `docs/pt2399-core/DATASHEET.md`. Supply is
±12 V, from the owner's Eurorack case or a bench supply.

**Ports:** `cv_in`, `vco_drive`, `gnd`, `v+`, `v-`.

**Stage A, scaler and offset** — inverting summer on U1A.

| Ref | Value | Role |
| --- | --- | --- |
| RV1 | 100K | DEPTH. `cw` to `cv_in`, `ccw` to `gnd`, `wiper` to R1 |
| R1 | 100K | LFO input resistor, wiper to the summing node |
| RV2 | 500K | CENTRE trim, as a rheostat from `v-` to the summing node |
| R2 | 10K | feedback, summing node to U1A out |

U1A: `in-` on the summing node, `in+` on `gnd`, `out` is V_ctrl. A ±5 V LFO at
full depth gives ±0.5 V; the trim near 220 kΩ puts the centre near +0.55 V, for a
V_ctrl span of roughly 0.05 V to 1.05 V. Stage A inverts, which matters only for
an asymmetric LFO shape.

**Stage B, current sink** — U1B, Q1 and three resistors.

| Ref | Value | Role |
| --- | --- | --- |
| R3 | 1K | op-amp output to Q1 base |
| R4 | 2.2K | R_sense, emitter to `gnd` |
| R5 | 2.2K | R_limit, `vco_drive` to collector |
| R6 | 47K | R_fixed, `vco_drive` to `gnd` — sets the long end |
| C1 | 100pF | compensation, U1B out to `in-` |
| Q1 | 2N3904 | the sink. A SPICE model already exists at `lib/sim/models/2N3904.spice` |
| U1 | TL072 | both sections |
| C2, C3 | 100nF each | decoupling, `v+` and `v-` to `gnd` |

U1B: `in+` on V_ctrl, `in-` on the emitter, `out` through R3 to the base. Current
is `V_ctrl / R4`, so 0 to about 500 µA before Q1 saturates.

**Why R5 and R6 are the values they are, and this is the part a test holds.**
R5 alone sets the lowest resistance pin 6 can ever see, whatever Stage A does:
R5 ∥ R6 = 2.10 kΩ. That clears Princeton note 5's 1 kΩ floor and also clears the
stricter 2 kΩ figure from the ElectroSmash analysis. It is enforced by two
resistors rather than by the control loop behaving. R6 at 47K puts the sink-off
end near 600 ms, which is deliberately past the end of Table 1, where the owner
has said he wants to be — he asked for "weird and unpredictable", and measured
THD there runs to 3% and beyond.

Resulting sweep: roughly 600 ms down to 86 ms.

## Tests

In `tests/circuits/vco-current-drive.test.ts`:

- Every declared port resolves to a net the circuit actually carries, and every
  component sits on declared nets.
- **The resistance floor is checked against the datasheet document, not against
  a number written here.** The test reads the floor out of
  `docs/pt2399-core/DATASHEET.md` and asserts R5 ∥ R6 clears it. Lowering R5
  fails the test, and the failure names the note it breaks.
- The sink's maximum current, computed from R4 and R5 at V₆ = 2.5 V, lands on a
  delay inside the range Table 1 tabulates.
- The rig binds `vco_drive` and the core's `vco` to one net, and leaves no port
  unbound.

## The drawing route

`make draw` needs a board declaration this circuit does not have. **This design
does not extend it.** The loop is run by hand for this first page, exactly as the
five run directories under `docs/research/` did before `draw` existed — and
`draw` itself, per `make/perfboard.mk`, was written to absorb mechanics those
runs had already hand-written five times. Extending it from a single instance
would be designing against a shape nobody has seen twice.

What this plan does instead: run `TOOLING.md`'s loop by hand, commit the repair
beside the page per §5.5, and record what the run took. Extending `draw` to
resolve a circuit declaration becomes a follow-on once there is a second
experiment to generalise from.

The page is handed to the owner for a verdict per `EVALUATING-DRAWINGS.md` §3
and §4, and is committed only after he gives one.

## What is left to the builder

- The copperhead intent's exact shape and the arrangement variants to draft.
- Whether C1's 100pF is kept after the page is drawn — it is cheap insurance on
  a feedback loop with a transistor inside it, and my call is to include it.
- **My call, flagged so it can be overruled:** the experiment declares `vco_drive`
  and `gnd` as ports and carries **no connector component**. The physical
  interface is jumper wires to the core board's J1, and a header the breadboard
  does not have would be a false component. A graduated board gets a connector
  at that point, not before.
- Whether to simulate Stage A and Stage B alone. Both are made of parts this
  repository has models for, so an operating point is reachable even though the
  PT2399 side is not. Worth doing if it is cheap; not a goal.
