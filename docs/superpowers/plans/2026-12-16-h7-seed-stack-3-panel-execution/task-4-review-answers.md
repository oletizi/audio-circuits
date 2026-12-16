# Task 4: answers to the criteria review

The review is `task-4-criteria-review.md` in this directory, by an agent that wrote neither the criteria nor any code.
The criteria author answered the findings about the criteria in `drafted/h7-seed-stack/panel/CRITERIA-NOTES.md`,
section 7 ("Answers to the review"). This file answers the findings about the checker, which the implementer wrote
(`tools/stack/panel-rules.ts`, `tools/stack/panel-check.ts`, `tools/stack/panel-intent-render.ts`). The figures the
checker now applies are the criteria author's; the checker chose none of them.

- **F1, order not checked.** Fixed. `orderFindings` holds each zone's order: a row zone left to right on one line; a grid
  zone row-major, rows level, columns plumb, and, where the zone's new `even` key is true, row and column spacings even.
  The tolerance is the author's new `alignTolerance` (0.5). The author set `even` true for outputs and controls and
  false for inputs, where MC line 274's own centres are uneven. Tests: a swapped pair, a row out of level, a grid with
  uneven spacing, one out of column, one column-major, and the uneven grid passing where `even` is false.
- **F6, an item with no front shapes passes every gap; hole-only measurement silent.** Fixed. An item with neither an
  opening nor a front shape is refused with an error, and `gapOf` refuses an empty side rather than returning Infinity.
  `holeOnlyParts` names the parts measured by their drilled holes alone (the ACJS-MV-5 and the MB2011, under G354), and
  the intent picture prints that list in red beside the gap grid. Test: the LED with its openings and front removed.
- **F9, back envelopes not held inside the panel's side edges.** Fixed by the author's new `backEdgeMargin` (1.0), which
  the checker applies to every back envelope and footprint courtyard. The plug off the rail band is the author's to
  state, and CRITERIA-NOTES now says it is relied on through apertureMargin.
- **F11, an LED nearer the other footswitch.** Fixed by the author's new `ledNearerOwnFootswitch` (1), which the checker
  applies.
- **F15, backGap compares bodies, not footprints.** Not changed. Footprint courtyards on the controls board are plan 4's
  board check (KiCad DRC on the controls board); the panel checker holds bodies apart behind the panel and courtyards
  inside the rail aperture and off the side edges.
- **F7, page layout.** The author's maxWidthHp source now states the template's page layout (bars stacked below the
  panel); Task 6 draws the template to that layout and measures it.

## After the re-check

- **F6 (b), the check itself silent about hole-only parts.** Fixed. `checkPanel` now returns a report, `{ findings,
  notices }`, not the bare list of findings the plan's interface names: the notices hold on every run, a pass included,
  and today they name the ACJS-MV-5 and the MB2011 as measured by their drilled holes alone (G354). A caller cannot take
  the findings without the notices beside them. Test: the passing synthetic panel's report carries both names.
- **N1, the back-gap guard after the call it guarded.** Fixed by refusing the case outright: a part front with no body
  behind the panel is refused when the item is placed, so every pair has back shapes and the guard is gone. Test: the
  LED with its back removed.
- **F5.** The plug, fingertip, socket and printer estimates stay estimates (CRITERIA-NOTES E1-E8) and go to the owner at
  Step 5 as the author's questions Q1-Q6. No source for them was fetched.
