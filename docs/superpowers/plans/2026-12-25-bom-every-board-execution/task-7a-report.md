Task 7a report: lead spacing tolerance and measured body allowances

Status: DONE. Commit 20cb22df on feature/digital-pedal-platform, pushed.

What was built

Ruling 1, lead spacing tolerance (tools/bom/fit.ts)
- `LEAD_SPACING_TOLERANCE_MM = 0.05`, exported, with the reason in its comment: 2.54 mm (0.1 in) and
  KiCad's metric 2.50 name the same hole pattern; 0.04 mm is far inside a plated hole's clearance.
- `checkLeadSpacing` replaces the `checkEqual("leadSpacingMm", ...)` call in the capacitor branch, the
  only physical that compared lead spacing (axial parts deliberately do not). Misfit text is unchanged
  (`needed "2.5", found "2.6"`), unstated is still a misfit.

Ruling 2, measured body allowance per line
- tools/bom/board-bom.ts: `Allowance { diameterMm, why }`; `BoardBom.allowances` (required in the type,
  optional in bom.json, absent -> {}). Parse refuses: non-object / array, a non-object entry, a missing
  or non-positive diameterMm, an empty or missing why, and any field other than diameterMm/why.
- tools/bom/fit.ts: `misfits(line, entry, allowance?)`. With an allowance, the capacitor body check is
  `<= allowance.diameterMm`, and its misfit reads `<= 5.6 (bom.json allowance)`; without, unchanged.
  `checkAllowance(line, allowance, where)` refuses an allowance on a footprint with no body diameter
  (only radial-electrolytic, disc-capacitor, radial-capacitor have one) and one not larger than the
  footprint's D. `footprintBodyDiameterMm(line)` is the one place that knows which physicals have a D.
- tools/bom/report.ts: `checkAllowances(lines, bom, where)` validates every allowance whose line exists
  (chosen or not); `compareBom` calls it (where = "bom.json"), adds stale allowance keys to `removed`
  (so the list is incomplete, like a stale choice or exclusion), and passes `bom.allowances[key]` to
  `misfits`. The removed-section text now reads "chosen, excluded or allowed line(s)".
- tools/bom/run.ts: `evaluate` calls `checkAllowances(lines, bom, bomFile)` before comparing, so the
  refusal names the board's real bom.json path - which also covers the set path, since run-set.ts
  evaluates each member through `evaluate` with that member's own bom (allowances carried with it).
- tools/bom/allowance-text.ts (new): the "Body allowances" rows shared by both renderers - Designators,
  Needs, Footprint D (mm), Allowed D (mm), Why. render.ts adds the section after "Not bought here";
  render-set.ts adds it (with a Board column) after "Not bought here". No section when there are none,
  so every existing BOM.md is unchanged.
- Nothing names a board or circuit. No bom.json edited; no allowances written.

Seam choice: the allowance is an optional third argument to `misfits` rather than a field on the line,
because it is a property of the board's bom.json, not of the derived need, and the line is shared with
deriveNeeds and rendering.

RED / GREEN
- RED: `bun test tests/bom/allowance.test.ts tests/bom/board-bom.test.ts` - allowance.test.ts failed to
  load (`Export named 'LEAD_SPACING_TOLERANCE_MM' not found`), and the four new board-bom tests failed
  (allowances absent / not parsed / not refused). The run.test.ts refusal test failed before run.ts
  called checkAllowances.
- GREEN: `bun test tests/bom` 327 pass, 0 fail. `bun run typecheck` clean.
- Tests added (tests/bom/allowance.test.ts unless noted): tolerance is 0.05; 2.54 fits 2.50; 2.60 does
  not; exact still fits and unstated still misfits; oversize body refused without allowance; fits up to
  and at the allowance; over the allowance refused naming it; compareBom applies it (unmet -> met,
  complete); stale allowance reported as removed and list incomplete; allowance of 5.0 and 4.5 on a
  D 5.0 line refuses; allowance on an axial resistor refuses; board BOM.md section with why and none
  without; set BOM.md section naming the board and none without. board-bom.test.ts: absent -> {};
  parses with why; empty/missing why refuses; non-object, array, missing/zero diameter, unknown field
  refuse. run.test.ts: the refusal names the board's bom.json path and writes nothing.
- Fixtures constructing a BoardBom literal gained `allowances: {}` (bulk, render, report, set tests).

BOM.md byte identity
- With the COMMITTED catalog (`git archive HEAD parts` extracted to the scratchpad, passed as
  `repoRoot` to `checkBoardBom`): pt2399-core ok, transistor-preamp-staged ok (BOM.md and upload files
  identical).
- With the working-tree catalog, transistor-preamp-staged's BOM.md differs only in the uncommitted price
  refreshes in parts/pin-header-3position-2.54mm.json, parts/resistor-100k-metal-film-0207.json and
  parts/resistor-15k-metal-film-0207.json (checked dates, prices, Mouser total 83.77 -> 83.89). Not
  committed; the file was restored with git checkout. (Note: the brief said three resistor entries; the
  dirty ones are two resistors plus the 3-pin header - parts/resistor-1k is also modified but
  transistor-preamp-staged does not use it.)

Unit tier (`bun run test`): 4659 pass, 6 skip, 6 fail.
- The three known failures: print-pdf converter timeout, bench-isolation timeout, h7-seed-stack-controls
  round-trip.
- Three more, all caused by UNTRACKED parts/ entries other agents are writing, not by this change:
  tests/kicad/lead-span-parts.test.ts "a part whose span geometry names a different manufacturer is a
  RECORDED divergence" and "the 0207 divergence is the one on record" (parts/resistor-10m-metal-glaze-
  0207-vr25.json and parts/resistor-22m-metal-film-vr25-0207.json record Vishay MBB/SMA geometry for a
  VR25 part with no DIVERGENT entry), and tests/stripboard/materialize-span.test.ts "every two-lead part
  materialises at the separation the document declares" (parts/resistor-0r-jumper-zor-25-0207.json, mpn
  ZOR-25-R-52-0R, expected to contain "MFR-25"). These will fail at commit time for whoever commits
  those entries unless they add the divergence records.

Guards: both freeze guards exit 0. Committed by explicit path; nothing under parts/ touched.

Concerns
- h7 stack boards cannot be checked end to end right now: with the committed catalog, audio-in and
  audio-out name `socket-dip8-open-frame-tin-7.62mm` (uncommitted), and io refuses in rail-bound.ts
  (circuits/h7-seed-stack/bom/io.ts: resistor io_r_rc 10 ohms dissipates up to 0.3 W over its rating).
  Neither involves this change; flagged for the integration step.
- An allowance on an EXCLUDED line is accepted and rendered (it allows nothing useful). Not refused
  because the ruling did not ask for it; easy to add if wanted.
- The design spec's bom.json section does not yet describe `allowances`; the Decisions table entry for
  these two rulings is the controller's to record.
