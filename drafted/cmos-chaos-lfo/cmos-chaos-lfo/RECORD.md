# cmos-chaos-lfo — drafted page

| | |
| --- | --- |
| **status** | the reviewer's verdict, 2026-12-11, in his words: *"looks good"* |
| sheet | `cmos-chaos-lfo.kicad_sch` |
| sha256 | `f04f6f23290be4fe0aff7bdd85f718f55ca610f5bdaf66780955587f14b2b808` |
| model | `circuits/cmos-chaos-lfo/cmos-chaos-lfo.ts`, authoritative |
| drawing inputs | `circuits/cmos-chaos-lfo/cmos-chaos-lfo.drawing.ts` |
| drafted | 2026-12-11 |
| remade by | `sh repair/replay.sh` — reproduces the sha256 above byte for byte |

**The status line is his words and nothing else.** No check in this file and no agent may advance
that status, and no agent-chosen state word stands in for what he said; `EVALUATING-DRAWINGS.md` §5
is why, and `docs/schematic/verdicts.md` is the authority for the verdict and carries its full
entry — what he was shown, in what form, and what the verdict does not claim. The page was shown to
him on 2026-12-11 as the render below, carrying a question and nothing else. The writer of this file
produced the drawing and is therefore not a qualified reviewer of it, so nothing below is a
judgement of it — only what was measured and what was decided.

**The sha256 binds to the bytes on disk at this commit.** If `cmos-chaos-lfo.kicad_sch` changes and
this line does not, the verdict that eventually attaches here does not hold for the file.

## What this page is for

A bench experiment, not a board. Three CD40106B Schmitt relaxation oscillators coupled in a ring
through 4.7 MΩ resistors, a CHAOS depth pot in the B-to-A link, a three-way timing-capacitor
selector on oscillator A, and a SHAPE switch choosing the raw or RC-smoothed output. It drives the
VCO current drive experiment's `cv_in` through flying leads. There is no connector component and no
PCB; see `docs/superpowers/specs/2026-12-09-off-board-experiments-design.md`.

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
| exported nets / pins / components | 20 / 61 / 21 |
| ERC errors | 0 |
| ERC warnings | 8 — 7 `lib_symbol_issues`, 1 `isolated_pin_label`; see below |
| true crossings | 0 |
| T-meetings | 0 |
| wire-to-wire tees | 0, of which 0 without a dot |
| orphan junction dots | 0 of 26 |
| pins on a wire interior | 0 |
| collinear overlapping wire pairs | 0 |
| duplicate on-page labels | none — 1 label on the page, `CV_OUT`, 1 of 1 group |
| per-net wire stroke consistency | 20 wire groups, 0 with more than one stroke |
| symbols | 34 — 27 parts, 5 power, 2 `PWR_FLAG` |
| placed pins | 68, of which 61 on parts |
| wires / total length | 76 / 969.01 mm |
| wire corners | 13 |
| paper fit | US Letter, fits — content x 21.590..254.000, y 20.320..158.750 inside the frame's x 11.980..267.377, y 11.980..203.877 (the content extent is the group rectangle, which encloses everything drawn) |

### Both kinds of ERC warning, named

- **7 × `lib_symbol_issues`**, every one *"The current configuration does not include the symbol
  library 'copperhead_power'"*. copperhead synthesises its ground, supply and flag symbols into a
  library of its own, which is not registered in KiCad's library table on this machine. It is a
  toolchain-configuration fact and scales exactly with the count of power symbols on the page (7).
  It is not a property of the circuit and no edit to this page removes it.
- **1 × `isolated_pin_label`**, *"Label connected to only one pin"*. This is `CV_OUT` on `SW2.2`,
  and it is the direct and expected consequence of the deviation below: the port reaches one pin
  because the circuit carries no connector component, so its label is on one pin. A page with no
  such warning would mean the port had acquired a second endpoint.

### Reported and NOT gating: footprints

8 of 21 components are drawn with no `Footprint` field although the model declares one — `U1`
(`Package_DIP:DIP-14_W7.62mm`) and the seven resistors `R1 R2 R3 R4 R5 R12 R13`
(`Resistor_THT:R_Axial_DIN0207_L6.3mm_D2.5mm_P10.16mm_Horizontal`). A further 13 components declare
no footprint in the model at all and are therefore **compared against nothing, which is not a pass**:
`chaos_depth_pot`, `rate_a_pot`, `rate_b_pot`, `rate_c_pot`, `shape_select`, `shape_smoothing_cap`,
`supply_bypass`, `timing_cap_a_fast`, `timing_cap_a_mid`, `timing_cap_a_slow`, `timing_cap_b`,
`timing_cap_c`, `timing_cap_select` — the panel parts, which the spec puts on flying leads.

The cause is the drafting path, not this circuit: a copperhead intent carries a part's ref, lib id,
value and group and nothing else (`tools/draught/intent-from-network.ts`), so **no drafted page in
this repository has ever carried a footprint.** The staged preamp's hidden `Footprint` fields were
added from the model when that page was *promoted* into `circuits/`, not when it was drafted. The
count is printed on every `verify.sh` run so a change in it is visible.

## The arrangement, and what was traded

### The variants that were drafted

`sh repair/variants/make.sh <out>` redrafts all three. Group assignment is copperhead's only real
lever over a draft's arrangement, so a difference between two rows is a difference the grouping made.

| variant | groups | wires | total length | true crossings | labels | fits US Letter |
| --- | --- | --- | --- | --- | --- | --- |
| v1 one group | 1 | 86 | 485.14 mm | 1 | 24 on 14 nets | no — x out to 284.48 |
| v2 per-oscillator | 6 | 78 | 369.57 mm | 0 | 28 on 14 nets | no — x out to 275.59 |
| v3 ring + output | 2 | 79 | 375.92 mm | 0 | 27 on 14 nets | yes |

### What the choice between them actually decided, which is less than it looks

**The repair deletes every wire, label and junction copperhead drew and re-places every symbol
(`01-place.json`), so none of a draft's placement survives into this page.** What the base variant
contributes is the symbol set and their lib ids, the per-net wire stroke colours the repair reuses,
the group rectangle, and the title block. The crossing, length and label figures above therefore
describe three drafts, **not three versions of this page**, and quoting them as if they ranked the
committed arrangement would be false.

**v1 was taken as the base**, because it is the intent `cmos-chaos-lfo.drawing.ts` itself declares —
Task 8's committed, tested drawing inputs — and starting anywhere else would mean the committed
drawing inputs and the committed page disagreed about the circuit's grouping. Its single group also
yields the one group rectangle the page keeps; v2's six rectangles and v3's two would have had to be
deleted, and akcli 0.22.0 has no operation for a group rectangle (`TOOLING.md`, repair classes).

### The committed arrangement is authored, in `repair/layout.py`

Three oscillator cells of identical form, side by side, in the order the ring couples them — C, B,
A, west to east. Each cell is, west to east: the 4.7 MΩ coupling resistor that drives it, the RATE
pot, the timing capacitor, the inverter; the 10 kΩ stop resistor above the pot, and the feedback
from the inverter's output returning along a row above the cell. CHAOS sits in the B-to-A link,
SHAPE east of A, and `CV_OUT` leaves at the page's east edge. The three spare inverters, the
40106's supply unit and the bypass capacitor form a separate block in the south-west.

**What this trades, in numbers that could have come out otherwise.** Three cells in a line make the
A-to-C ring closure the one link with no short route: it is drawn as a single path up, along the top of
the page and back down — 190.50 mm over three segments, 19.7% of the page's 969.01 mm of wire on
its own, and its 160.02 mm horizontal is the longest single wire segment on the page by a factor of
3.5 — the next longest is 45.72 mm, a stretch of the ground rail. What is bought for it is
that the other two ring links are each a straight run from one inverter's output pin into the next
cell's coupling resistor, the three cells are identical in form so a reader learns the cell once,
and the page has 0 true crossings and 0 T-meetings. **An arrangement that shortened the closure —
stacking the cells, or placing them on a triangle — was not drafted, so there is no figure for what
it would have cost; it would make at least one coupling link non-straight and the three cells
non-identical.** That is a statement about structure, and it ranks nothing: which arrangement a
reader would rather have is the reviewer's to say.

### Two revisions were made after looking at the render

The first repair ran a second ground rail under the south-west block. The bypass capacitor's ground
leg was then 39 mm to reach it, and the 40106's VSS pin 22 mm. `EVALUATING-DRAWINGS.md` P1 says a
long run needs a reason and a repeated ground symbol earns its place by shortening one; there was no
reason for a decoupling capacitor's return to cross the block. Three ground symbols replaced the
rail. **Measured: 80 → 76 wires, 1066.80 → 969.01 mm total length, 28 → 26 junctions, 2 → 4 ground
symbols on the page; true crossings, T-meetings and orphan dots stayed at 0 throughout.**

The second changes no connectivity and no number in the table above. `copperhead_power:PWR_FLAG`
draws its diamond ABOVE its pin, so the ground flag — reached by a wire coming down from the rail —
had the diamond sitting on top of its own stub and read as a dangling tail. It is placed at
rotation 180, so the diamond points away from the wire as the supply flag's already did. **Nothing
in the verification set sees this.** It was found by looking at a crop, which is the whole reason
`EVALUATING-DRAWINGS.md` puts a measurement second.

## The deviation from the brief

**The brief's step 3 does not work as written, for this circuit and for the VCO current drive
identically.** `drawingIntent()`'s output — committed and tested by Task 8 — cannot be drafted by
the pinned copperhead: `cv_out` reaches exactly one pin, `SW2.2`, and
`draughting/copperhead/src/kicad/draft/ir.ts:334` refuses a net with fewer than two endpoints,
fatally at `ir.ts:481`, with no CLI override. It reaches one pin because the approved spec forbids a
connector component.

`CV_OUT` is therefore withheld from the intent copperhead is given, and the repair puts a local
label of that name on `SW2.2` — the mechanism `TOOLING.md` design change C3 already states for this
exact refusal.

**WHAT CHECKS THAT, CORRECTED 2026-12-11.** This paragraph said *"`repair/netcompare.ts` is what
proves the net came back, since the label is the only thing putting `CV_OUT` on the page's netlist
export"*, and **that was false** — the task review found it and the measurements below were taken on
the committed page to settle it:

| the committed page, altered | `netcompare.ts` | ERC |
| --- | --- | --- |
| unaltered | binding differences 0 | 0 errors |
| `CV_OUT` label **deleted** | binding differences 0 | **1 error `pin_not_connected`** |
| `CV_OUT` label **renamed** `WRONG_NAME` | binding differences 0 | 0 errors |

`compareSheetToModel` reduces every net to a sorted **member** string and compares those
(`lib/kicad/sheet-agreement.ts:223-225`, `:484`), so net names never enter it; with the label gone
the pin is a singleton `unconnected-(SW2-B-Pad2)`, whose one-member set equals the model's own
one-member set for the port. So netcompare says which pins share a net and nothing about what a net
is called. **ERC is what a missing label fails**, and `repair/verify.sh` now exits non-zero on a
non-zero ERC error count instead of printing it. **Nothing caught the misnamed label**, so a guard
was added: `repair/opgen.py`'s `Wiring._check_withheld` refuses unless a withheld label net is a net
of the model reaching exactly the pin `layout.EXTRA_PINS` labels, read from the full intent. The
reach of each guard is written out in `repair/draft.ts`'s module comment.

No production code was changed for the withholding itself; the guard and the ERC gate are in this
page's own `repair/`, and `tests/circuits/bench-repair-opgen-copies.test.ts` was added so the two
copies of `opgen.py` cannot drift apart unnoticed.

## A defect found and fixed while measuring this page

`draughting/pages/counts.py` matched only KiCad's `power:` library, so **a copperhead-drafted page
reported `0 power, 0 flags` and counted those symbols among its parts.** This record said the
affected set was *"six Pultec pages, the staged preamp page and the h7 carrier draft"*; **two of
those three claims were wrong** and the review caught it. There are **five** committed Pultec pages
under `drafted/`, and `drafted/h7-platform/h7-carrier/carrier.kicad_sch` is **unchanged** — it
matches the text `copperhead_power:` only inside its own `lib_symbols` cache and carries zero
instances of such a symbol, which is the very distinction this counter is about. The criterion,
which does not go stale the way a list does: a page's output changes iff it holds at least one
symbol **instance** whose lib_id names a library in `POWER_LIBS`, and the set is re-derived by
running `counts.py` over `git ls-files '*.kicad_sch'`. Fixed at commit
`ce6ba592`; a page drawn with KiCad's own `power:` library is unchanged. The figures in this file
are post-fix.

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
