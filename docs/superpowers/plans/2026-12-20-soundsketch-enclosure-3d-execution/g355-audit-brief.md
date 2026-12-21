# G355 audit brief: find every fit workaround in the SoundSketch enclosure model

Repository: /Users/orion/work/audio-circuits-work/guitar-ml (branch feature/guitar-ml, commit 036c34c1).
READ-ONLY task. Do not edit any file except your report.

## The owner's directive (docs/known-gaps.md G355, read it in full)

"The purpose of building a 3d model is to find errors or inconsistencies in the
mating between the assembled board and the enclosure. I don't want sneaky
workarounds to make it fit--I want to find out when there's a problem so we can
fix it."

And: "The pots and toggles can't be raised to the face--they are constrained by
the jacks".

## The known instance (already found; confirm and characterise it, then look for others)

The build state lifts each pot (1.32 mm) and toggle (2.37 mm) off the board up its
own pins until its mounting face meets the face's inner surface (check 6, `riseOf`,
`zRule`, `writeBuildState` / `buildMoves`, `tools/cad/py/move_assembly.py`). The
owner says this cannot happen: the jacks set the board's height and the controls
are seated on the board.

## Your task

Read the fit tool and find EVERY place where the model's geometry, pose, allowance,
substitution, or a check's framing could make a mating problem disappear, shrink,
or read as other than a problem. Candidates to examine (not a conclusion, examine
each on its merits, and look beyond this list):

- how the board's position is chosen (jack-centred pose, the face-part fit offset
  `fit.t`, jacks "floating radially" in 12.5 holes when the ferrule diameter is not
  known), and whether that freedom is real and bounded by a stated datum;
- every allowed overlap in `cad/enclosure.json` (or wherever allowances live),
  confirmed or PROPOSED;
- any part placed by something other than its pads / its datasheet;
- any datum defaulted, any tolerance applied that widens a pass, any row that
  turns a fail into "no limit", "not run", "provisional", "board finding" or a
  finding with no limit, and whether that classification is honest;
- the side-hole origin reading and the enclosure-dimension readings;
- the "simple" STEP's boxed bodies and anything the build-state STEP or renders
  show differently from what the checks measured;
- the proposed-template re-run (assembled from a different pose than the build state?).

Files to start from: tools/soundsketch/enclosure.ts, tools/cad/fit-checks.ts,
fit-reach.ts, fit-face.ts, fit.ts, fit-run.ts, fit-findings.ts, drill.ts, place.ts,
assemble.ts, enclosure.ts, part-set.ts, report.ts, tolerance.ts, cad/tolerances.json,
cad/enclosure.json (or the spec file enclosure.ts loads), docs/soundsketch/enclosure/
parts-digikey.json, the published report docs/soundsketch/enclosure/fit-report-digikey.md,
and the spec docs/superpowers/specs/2026-12-20-soundsketch-enclosure-3d-design.md.
Owner decisions G351-G355 in docs/known-gaps.md are binding (pots pin-located per
datasheet is the owner's decision G353, not a workaround; tabs removed is G351).

## Report

Use the Write tool to write your report to
/Users/orion/work/audio-circuits-work/guitar-ml/.superpowers/sdd/2026-12-20-soundsketch-enclosure-3d/g355-audit-report.md

For each item: file:line, what the model does, what the physical assembly does,
whether it can hide or soften a mismatch (YES / NO / UNCLEAR, with the reasoning),
the measured effect if you can read it from the report or code, and what an
honest version would measure instead. Separate items into: WORKAROUND (hides a
mismatch), UNSTATED ASSUMPTION (may be right but is not cited/stated in the report),
and CLEAN (examined, fine; one line each). Return only a short summary and the count
per category.

Constraints: never use sed for writes; never put a # character inside a Bash heredoc
or multi-line quoted argument; prefer writing a script file over complex one-liners;
do not write auto-memory files; do not spawn subagents; do not commit.
