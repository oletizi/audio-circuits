# vco-current-drive — drafted page

| | |
| --- | --- |
| **status** | the reviewer's verdict, 2026-12-11, in his words: *"looks good"* |
| sheet | `vco-current-drive.kicad_sch` |
| sha256 | `d6a7171a21e01b2bec57eed82b095d64b2068067f96657ad4980b6c06ac60b96` |
| model | `circuits/vco-current-drive/vco-current-drive.ts`, authoritative |
| drawing inputs | `circuits/vco-current-drive/vco-current-drive.drawing.ts` |
| drafted | 2026-12-11 |
| remade by | `sh repair/replay.sh` — reproduces the sha256 above byte for byte |

**The status line is his words and nothing else.** No check in this file and no agent may advance
that status, and no agent-chosen state word stands in for what he said; `EVALUATING-DRAWINGS.md` §5
is why, and `docs/schematic/verdicts.md` is the authority for the verdict and carries its full
entry — what he was shown, in what form, and what the verdict does not claim. The page was shown to
him on 2026-12-11 as the render below, carrying a question and nothing else. The writer of this file
produced the drawing and is therefore not a qualified reviewer of it, so nothing below is a
judgement of it — only what was measured and what was decided.

**The sha256 binds to the bytes on disk at this commit.** If `vco-current-drive.kicad_sch` changes
and this line does not, the verdict that eventually attaches here does not hold for the file.

## What this page is for

A bench experiment, not a board. A TLC2272 scaler feeding an emitter-sensed current sink that pulls
current out of a PT2399's pin 6 to modulate its delay time, with a 2N7000 that shunts the control
node while the supply comes up so the chip's auto-reset window passes with no current demanded of
it. Its `cv_in` is driven by the CMOS chaos LFO's `cv_out` through flying leads. There is no
connector component and no PCB; see
`docs/superpowers/specs/2026-12-09-off-board-experiments-design.md`.

## The verification set

Run `sh repair/verify.sh <dir>` to re-derive every number here. All of them come from a tool that
re-runs; none is a transcription that cannot be checked.

| measure | value |
| --- | --- |
| parenthesis depth | end 0, lowest 0 |
| netlist vs model — component identity | 0 differences |
| netlist vs model — net membership | 0 differences |
| netlist vs model — pin identity | 0 differences |
| netlist vs model — values | 0 differences |
| exported nets / pins / components | 14 / 49 / 19 |
| ERC errors | 0 |
| ERC warnings | 21 — 14 `lib_symbol_issues`, 6 `lib_symbol_mismatch`, 1 `isolated_pin_label`; all three named below |
| true crossings | 0 |
| T-meetings | 0 |
| wire-to-wire tees | 0, of which 0 without a dot |
| orphan junction dots | 0 of 17 |
| pins on a wire interior | 0 |
| collinear overlapping wire pairs | 0 |
| duplicate on-page labels | none — 2 labels on 2 nets, `CV_IN` and `VCO_DRIVE`, 1 each |
| per-net wire stroke consistency | 24 wire groups, 0 with more than one stroke |
| symbols | 35 — 21 parts, 12 power, 2 `PWR_FLAG` |
| placed pins | 63, of which 49 on parts |
| wires / total length | 76 / 662.94 mm |
| wire corners | 18 |
| paper fit | US Letter, fits — content x 19.050..247.650, y 25.400..158.750 inside the frame's x 11.980..267.377, y 11.980..203.877 (the content extent is the group rectangle, which encloses everything drawn) |

### All three kinds of ERC warning, named

- **14 × `lib_symbol_issues`**, every one *"The current configuration does not include the symbol
  library 'copperhead_power'"*. copperhead synthesises its ground, supply and flag symbols into a
  library of its own, which is not registered in KiCad's library table on this machine. It scales
  exactly with the count of power symbols on the page (14), is a toolchain-configuration fact, and
  no edit to this page removes it.
- **6 × `lib_symbol_mismatch`**, on `TLC272` (×3, one per unit), `1N4148` (×2) and `2N3904`. The
  sheet embeds its own copy of each symbol from copperhead's vendored `sym-lib-cache/`, and KiCad
  compares that against the installed library. **The installed library defines all three as
  `(extends ...)` ALIASES** — `TLC272` extends `LM2904`, `1N4148` extends `1N4001`, `2N3904`
  extends `Q_NPN_EBC` — while the vendored cache expands each one inline, so the bodies differ
  textually. **`repair/symbol_pins.py` resolves the alias and compares pin number, position and
  orientation: all three are identical** when it last ran, rather than being asserted here. The pins
  are the only part of a symbol that carries a circuit claim.

  **IT DOES NOT RUN ON EVERY PASS, AND THIS RECORD SAID IT DID.** It compares the page against
  copperhead's vendored `sym-lib-cache/`, which lives under `build/` and is **gitignored**
  (`.gitignore:6`), so on a fresh checkout it is absent and the step is SKIPPED — the default, not
  the exception. Two further defects found with it, both fixed 2026-12-11: `symbol_pins.py` printed
  `PIN GEOMETRY DIFFERS` and **exited 0**, and `verify.sh` read it through a `grep` pipeline that
  reported grep's status rather than its own, so a real difference could have been printed and
  passed over twice. `symbol_pins.py` now exits 1 on any difference, `verify.sh` checks its status
  before reading its output, and a skipped run makes `verify.sh` exit **2** naming the unrun step
  instead of printing that every step ran. To make the step run: `bun repair/draft.ts`, or
  `sh repair/replay.sh`, which rebuilds the cache.
- **1 × `isolated_pin_label`**, *"Label connected to only one pin"*. This is `CV_IN` on `RV5.3`,
  and it is the direct and expected consequence of the deviation below: the port reaches one pin
  because the circuit carries no connector component. A page without this warning would mean the
  port had acquired a second endpoint.

### Reported and NOT gating: footprints

13 of 19 components are drawn with no `Footprint` field although the model declares one — `U2`,
`Q1`, `Q2`, `D1`, `D2`, `C10` and the resistors `R6 R7 R8 R9 R10 R11 R13`. A further 6 declare no
footprint in the model at all and are therefore **compared against nothing, which is not a pass**:
`centre_pot`, `depth_pot`, `loop_compensation_cap`, `range_pot`, `startup_hold_cap`,
`supply_bypass`.

The cause is the drafting path, not this circuit: a copperhead intent carries a part's ref, lib id,
value and group and nothing else (`tools/draught/intent-from-network.ts`), so **no drafted page in
this repository has ever carried a footprint.** The count is printed on every `verify.sh` run so a
change in it is visible.

## The arrangement, and what was traded

### The variants that were drafted

`sh repair/variants/make.sh <out>` redrafts all three. Group assignment is copperhead's only real
lever over a draft's arrangement, so a difference between two rows is a difference the grouping made.

| variant | groups | wires | total length | true crossings | labels | fits US Letter |
| --- | --- | --- | --- | --- | --- | --- |
| v1 one group | 1 | 74 | 425.45 mm | 0 | 15 on 11 nets | yes |
| v2 per-stage | 5 | 71 | 369.57 mm | 0 | 18 on 11 nets | yes |
| v3 control + sink | 2 | 72 | 373.38 mm | 0 | 18 on 11 nets | yes |

### What the choice between them actually decided, which is less than it looks

**The repair deletes every wire, label and junction copperhead drew and re-places every symbol
(`01-place.json`), so none of a draft's placement survives into this page.** What the base variant
contributes is the symbol set and their lib ids, the per-net wire stroke colours the repair reuses,
the group rectangle, and the title block. The figures above therefore describe three drafts, **not
three versions of this page**, and quoting them as if they ranked the committed arrangement would
be false.

**v1 was taken as the base**, because it is the intent `vco-current-drive.drawing.ts` itself
declares — Task 8's committed, tested drawing inputs — and starting anywhere else would mean the
committed drawing inputs and the committed page disagreed about the circuit's grouping. Its single
group also yields the one group rectangle the page keeps; v2's five rectangles and v3's two would
have had to be deleted, and akcli 0.22.0 has no operation for a group rectangle.

### The committed arrangement is authored, in `repair/layout.py`

The control path reads west to east along one row, in the order the circuit works: the two panel
pots, their summing resistors, the summing node, the follower, the error amplifier, the base
stopper, Q1. The two ports sit at the two ends and above the row — `CV_IN` enters at the north-west,
`VCO_DRIVE` leaves at the north-east — so the page reads in the direction the signal travels. The
startup hold is a block in the south-west with one wire leaving it; the supply is a block in the
east.

**What this trades, in numbers that could have come out otherwise.** The summing node has five
members, so it is drawn as a vertical bus rather than a corner: 35.56 mm, the longest single wire
segment on the page, against the alternative of a label on each member or a pin on a wire's
interior. The feedback path runs back west underneath the forward path — the SENSE bus, whose
longest segment is 25.40 mm — rather than beside it, which keeps the forward row unbroken at the
cost of the page being two bands deep instead of one.

**There are no power rails.** The ground pins are spread over 200 mm of page and the supply pins
over 190 mm, so a rail would mean runs of 40 to 75 mm to reach it; each of the nine ground symbols
and three supply symbols takes a 5 mm stub instead. `EVALUATING-DRAWINGS.md` P1 is explicit that a
repeated ground symbol earns its place by shortening a run. **An arrangement with rails was not
drafted, so there is no measured figure for what it would have cost.**

### Two things were changed after looking at the render

1. **The ground and supply symbols in the west column were 12.7 mm apart and their value text
   collided** — a ground symbol's `GND` sits 5.08 mm below its origin and a supply symbol's `VCC`
   5.08 mm above, so two facing each other need about 13 mm and had 12.7. The whole column was
   respaced; the CENTRE pot, the clamp, the hold FET and the hold block all moved down, and the
   group rectangle's bottom went from 147.32 to 158.75 mm. Connectivity unchanged.
2. **The ground `PWR_FLAG` read as a dangling tail.** `copperhead_power:PWR_FLAG` draws its diamond
   ABOVE its pin, so a flag reached by a wire coming down had the diamond sitting on its own stub.
   It is placed at rotation 180 so the diamond points away from the wire, as the supply flag's
   already did. **Nothing in the verification set sees either of these.** Both were found in a
   crop and were invisible at whole-page zoom.

## The deviation from the brief

**The brief's step 3 does not work as written, for this circuit and for the CMOS chaos LFO
identically.** `drawingIntent()`'s output — committed and tested by Task 8 — cannot be drafted by
the pinned copperhead: `cv_in` reaches exactly one pin, `RV5.3`, and
`draughting/copperhead/src/kicad/draft/ir.ts:334` refuses a net with fewer than two endpoints,
fatally at `ir.ts:481`, with no CLI override. It reaches one pin because the approved spec forbids
a connector component.

`CV_IN` is therefore withheld from the intent copperhead is given, and the repair puts a local label
of that name on `RV5.3` — the mechanism `TOOLING.md` design change C3 already states for this exact
refusal.

**WHAT CHECKS THAT, CORRECTED 2026-12-11.** This paragraph said *"`repair/netcompare.ts` is what
proves the net came back"*, and **that was false** — the task review found it and the measurements
below were taken on the committed page to settle it:

| the committed page, altered | `netcompare.ts` | ERC |
| --- | --- | --- |
| unaltered | binding differences 0 | 0 errors |
| `CV_IN` label **deleted** | binding differences 0 | **1 error `pin_not_connected`** |
| `CV_IN` label **renamed** `WRONG_NAME` | binding differences 0 | 0 errors |

`compareSheetToModel` reduces every net to a sorted **member** string and compares those
(`lib/kicad/sheet-agreement.ts:223-225`, `:484`), so net names never enter it; with the label gone
the pin is a singleton `unconnected-(RV5-Pad3)`, whose one-member set equals the model's own
one-member set for the port. So netcompare says which pins share a net and nothing about what a net
is called. **ERC is what a missing label fails**, and `repair/verify.sh` now exits non-zero on a
non-zero ERC error count instead of printing it. **Nothing caught the misnamed label**, so a guard
was added: `repair/opgen.py`'s `Wiring._check_withheld` refuses unless a withheld label net is a net
of the model reaching exactly the pin `layout.EXTRA_PINS` labels, read from the full intent. It
covers `CV_IN` and not `VCO_DRIVE`, which copperhead drafts; the reach of each guard is written out
in `repair/draft.ts`'s module comment.

No production code was changed for the withholding itself; the guard and the ERC gate are in this
page's own `repair/`, and `tests/circuits/bench-repair-opgen-copies.test.ts` was added so the two
copies of `opgen.py` cannot drift apart unnoticed.

## A tooling defect found, misdiagnosed, and corrected while drawing this page

copperhead drafts `U2` with **unit 2 mirrored in x** and units 1 and 3 unmirrored.
`draughting/pages/pins.py` took the single `mirror` value `akcli component --json` reports for a
whole component and applied it to every unit, so it refused this sheet, naming pins 5 and 6 as
being "at each other's positions". **akcli was right.** The first fix (commit `70f59b04`) added a
`--prefer-lib` flag so a caller could take the library's position instead — which on this sheet
would have wired the error amplifier's `+` and `-` the wrong way round. That flag is deleted and
the correct fix is commit `16d58f3b`: read each instance's own `(mirror ...)` node. pins.py's
header carries the arc; it is recorded because what went wrong was reading a guard firing as
evidence about the tool it guards.

A separate defect, in `draughting/pages/counts.py`, is at commit `ce6ba592`: it matched only
KiCad's `power:` library, so every copperhead-drafted page in the repository reported `0 power,
0 flags`. The figures in this file are post-fix.

## This page is in no test and in no `make check` arm

**Its agreement with the model is proven only by a script a person runs by hand**, and that is a gap
rather than a decision. The two registries that would otherwise cover it are keyed by BOARD:

- `tests/circuits/drafted-kicad-round-trip.test.ts:59` — re-exports every committed page with the
  real `kicad-cli` and compares it against the board model.
- `tests/circuits/drafted-render-binding.test.ts:29` — binds each committed render to its sheet.

**The failure is silent, which is the sharp form of the gap.** A one-line edit to this circuit's
model can leave the committed page saying a circuit the model no longer says, a page the owner's
verdict is bound to, while `bun test` and `make check` both stay green: no check reads the page
against the model, so nothing turns red. Only the two commands below, run by hand, can show it.

This circuit is deliberately not a board (see the deviation above), so neither enumerates it, and
nothing invokes `repair/verify.sh` or `repair/replay.sh` automatically. **Until that closes, a
change anywhere near this page or its model needs both run by hand:**

```
sh drafted/<circuit>/<board>/repair/verify.sh drafted/<circuit>/<board>
sh drafted/<circuit>/<board>/repair/replay.sh
```

`verify.sh` says the committed bytes still agree with the model and still pass ERC; `replay.sh` says
the committed bytes can still be remade from the model. Neither is a judgement of the drawing.

**A way to close it without declaring these circuits boards, proposed and NOT implemented**, because
the ruling that they are not boards stands and this is not the task's to decide: the round-trip test
enumerates boards to find a page and a model. It could instead take a list of `{sheet, model}` pairs
to which the board-derived ones are appended — the bench pages supply their own pair directly, with
no board entry, no `perfboard.json` and no change to what a board-enumerating sweep sees. **Cost, as
far as this writer can see it:** the test's fixture plumbing changes shape, so every board page's
row moves through a new code path and the change has to be shown not to weaken what it already
proves; `verifyPageAgainstModel` is unusable for these two pages (it wants a committed netlist
export, which only a board has), so the pair's comparison would have to be `compareSheetToModel`,
which is what `repair/netcompare.ts` already calls — two comparison paths to keep in step. Whether
that is worth it is not this writer's call, and the gap is recorded here so the next reader meets it
at the page rather than in a plan file.
