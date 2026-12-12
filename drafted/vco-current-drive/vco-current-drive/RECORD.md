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
  orientation: all three are identical, and it runs in `verify.sh` on every pass** rather than
  being asserted here. The pins are the only part of a symbol that carries a circuit claim.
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
refusal. `repair/draft.ts` names the withheld net in one place and refuses if the circuit changes
under it; `repair/netcompare.ts` is what proves the net came back.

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
