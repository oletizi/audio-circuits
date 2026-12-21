# SoundSketch in its 125B: the fit model's inputs and report

The 3D fit model (`../../cad.md`) puts the SoundSketch board and every part
into a Tayda 125B drilled to upstream's template and checks how each part
meets its hole, so that the drill template can be confirmed or corrected
before the enclosures are ordered.

| File | What it is | Edited here? |
| --- | --- | --- |
| `parts-digikey.json` | the Digi-Key part set: which model each board reference gets, the stacked Daisy Seed, the panel parts by template line | yes |
| `enclosure.json` | the allowed overlaps (a part's own mounting features entering another body), each with its reason; **awaiting the owner's confirmation**, so every overlap it allows is reported provisional | yes, by the owner's ruling |
| `fit-report-digikey.md` | the report for the Digi-Key set, committed copy | no: written by `make soundsketch-enclosure PARTS=digikey PUBLISH=1` |

The report opens with the drill template, one row per line: **kept**,
**changed** (old → new) or **undecided** with what would settle it. The
proposed template it refers to is `../drill/tayda-125B-soundsketch-proposed-digikey.txt`
(`../drill/README.md` says what it is and is not).

A second part set (the Mouser order, or the template-fitting LED, bezel and DC
jack) is a new `parts-<set>.json`; no code changes. The report, STEP files and
renders for any set are rebuilt under `build/soundsketch-enclosure/<set>/`.
