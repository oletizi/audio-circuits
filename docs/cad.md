# The CAD facility

A board, its parts and its enclosure as solids, so that how each part meets its
hole can be measured rather than guessed. Built on CadQuery (OpenCascade) and
KiCad's own STEP export. SoundSketch in a Tayda 125B is its first user; the
design is `docs/superpowers/specs/2026-12-20-soundsketch-enclosure-3d-design.md`.

## One command

```
make soundsketch-enclosure PARTS=digikey
```

`PARTS` names a part set, `docs/soundsketch/enclosure/parts-<set>.json`. There
is no default: an unset `PARTS` is refused. `PUBLISH=1` also writes the
committed copies (below). The run prints how long it took. The first CadQuery
import in a fresh environment is slow on its own.

What it needs, each refused loudly when absent: the CAD environment
(`make cad`), the SoundSketch fork (`make soundsketch`), the manufacturer
models (`make cad-models`, network once), and KiCad (`kicad-cli`).

`make cad-models` stops at the Hammond 1590N1 entry in a fresh clone:
hammfg.com refuses automated downloads, so that zip is placed in the vendor
cache by hand (the refusal names the URL, the destination and the expected
sha256). The run itself does not need it: the enclosure is generated from
Tayda's datasheet, and only the Hammond comparison test
(`tests/cad/enclosure-measure.test.ts`) reads the zip. Until it is placed,
`make cad-models` does not reach the generated and one-solid models after it,
so build those with `bun tools/cad/generated.ts --all` and
`bun tools/cad/simple.ts --all`.

What it does (`tools/soundsketch/enclosure.ts`):

1. Assembles the set in the enclosure drilled to upstream's template
   (`tools/cad/assemble.ts`) and runs the eight fit checks
   (`tools/cad/fit-run.ts`, judged by `tools/cad/fit.ts`).
2. Proposes a drill template (`tools/cad/drill.ts`): a diameter changes only
   where a check with a cited limit fails and the part states the hole it
   needs; the set is then re-assembled and re-checked on the proposal, and a
   change is kept only where the re-run no longer fails it. A position changes
   only where a part placed on its pads by an owner decision (the pots by their
   pins, `docs/known-gaps.md` G353) puts its axis off the template's hole: the
   hole is carried with the axis, x and y only, under the same re-run rules.
   A row bears on a line only if that line's change can change it. Between two
   seated board bodies it holds no line (a board finding, `boardRows`,
   `tools/cad/fit-reach.ts`). A pot's or toggle's rows at each height it may be
   held at are mode rows (`tools/cad/fit-modes.ts`): two nuts, and body on the
   face, each at the heights its pins allow. They are not counted on their own;
   the control's one mounting row is, passing when one way passes at one
   height, failing when every way fails, and holding its face line and, where a
   failing row moves with the board's height, the side-hole lines.
   A change stands only if the whole re-run fails no row that did not fail
   before, on any line or on none; the report gives the re-run's count and
   every row whose verdict it changed.
3. Writes, for the original template and for the proposal, the assembly as it
   can be built (the board at the face-part fit, every part seated, each pot
   and toggle at the height of a way of holding it that fits, body on the face
   first, else seated: `writeBuildState`, `tools/cad/fit-run.ts`), and from
   each the one-solid STEP for Onshape (`tools/cad/simple.ts`) and the renders
   on one contact sheet (`tools/cad/render.ts`); then the report
   (`tools/cad/report.ts`, `tools/cad/report-mounting.ts`), which states which
   file shows which drilling and heights, and the bodies the one-solid STEP
   boxes.

A model built to an owner decision (the pots without their anti-rotation tab,
`docs/known-gaps.md` G351), or placed by one (the pots seated by their pins,
G353, `onPads` in `tools/cad/place.ts`), is used only where the part set cites
every such decision in the part's `build` and records his words;
`tools/cad/part-set.ts` refuses it otherwise.

## Outputs

Under `build/soundsketch-enclosure/<set>/` (gitignored, rebuilt every run):

| File | What it is |
| --- | --- |
| `soundsketch-125B.step` | the assembly as built, in the jack-centred pose, before the build-state moves: enclosure body and lid, board, every modelled part, the Daisy Seed; each a named body |
| `template-original/`, `template-proposed/` | for each template: `soundsketch-125B-build-state.step` (the assembly as it can be built on it; the one to open), `soundsketch-125B-simple.step` (one solid per body, for Onshape: a body of several solids becomes its bounding box, the report lists which), `contact-sheet.png` and `views/` |
| `fit-report.md` | the report: the drill template first, then the owner's open questions, the findings, one table per check |
| `tayda-125B-soundsketch-proposed.txt` | the proposed template in Tayda's format, written only when a line changes |
| `proposed/` | the assembly re-run on the proposed template |

With `PUBLISH=1`, the report is copied to
`docs/soundsketch/enclosure/fit-report-<set>.md` and the proposed template to
`docs/soundsketch/drill/tayda-125B-soundsketch-proposed-<set>.txt`.

## How to read a verdict

`fit.ts` says it in full; in short:

- **pass**: the measurement clears its limit with every published tolerance
  stacked against it.
- **fail**: it does not, on the tolerances known.
- **not run**: something it needs is missing (a datum, a tolerance). Never a
  pass.
- **no limit**: nothing publishes a limit for it. Never a pass.
- **provisional**: an overlap within an allowance the owner has not confirmed.
- **owner decision**: no change to a hole settles it; each option is given with
  its consequence.

A **finding** is one cause behind several rows (`tools/cad/fit-findings.ts`);
the report shows its rows under it, still counted.

## Adding a part set

Write `docs/soundsketch/enclosure/parts-<set>.json` (see `tools/cad/part-set.ts`
for its form; the loader refuses a set that does not account for every board
reference) and run the target with `PARTS=<set>`. No code changes.

## The renders

They are drawings: they are shown to the owner, and nothing here judges them
(`EVALUATING-DRAWINGS.md`). They show the build state, as the build-state STEP
does. The enclosure is drawn see-through in the outside
views so the parts inside show; the cut view keeps the half of everything on
the -X side of the enclosure's centre plane.
