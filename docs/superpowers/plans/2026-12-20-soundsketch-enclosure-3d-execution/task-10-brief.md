### Task 10: The run, the report, the renders

**Files:**
- Create: `tools/cad/report.ts`, `tools/cad/render.ts`, `tools/cad/py/contact_sheet.py`, `tools/soundsketch/enclosure.ts`, `docs/cad.md`, `docs/soundsketch/enclosure/README.md`, `docs/soundsketch/enclosure/fit-report-digikey.md` (committed copy)
- Modify: `make/cad.mk` (`soundsketch-enclosure:` runs `bun tools/soundsketch/enclosure.ts $(PARTS)`, refusing an unset `PARTS`), `docs/soundsketch/README.md` (pointer)
- Test: `tests/cad/report.test.ts`

**Interfaces:**
- Consumes: everything above.
- Produces: `writeReport(results: FitResult[], meta: { partSet: string; forkCommit: string; unmodelled: string[]; layerOverrides: string[]; omitted: Record<string, string[]> }): string`; outputs under `build/soundsketch-enclosure/<part-set>/`: `soundsketch-125B.step`, `soundsketch-125B-simple.step`, `fit-report.md`, `contact-sheet.png`.

Also produced (owner, 2026-12-20: the purpose is a drill spec that is correct before ordering): `tayda-125B-soundsketch-proposed.txt` in the template's own format, and a "Drill template" section at the top of the report with one row per template line: kept / changed (old → new) / undecided, the check that decides it, and for undecided rows what would settle it (e.g. the wall-panel origin reading, a panel part's missing dimension). A hole is changed only where a check with a cited limit fails and the change makes it pass; position changes that depend on an unconfirmed reading are reported under both readings, never chosen.

The report opens with the fork commit, part set and date; then one table per check (subject, measured, limit, limit source, verdict); then unmodelled parts, layer overrides, and each modelled part's omitted features beside its rows. Renders: the assembly from top, front, each side, and cut away along the length, on one labelled sheet.

- [ ] **Step 1: Write the failing tests**: `the report names the fork commit and part set`; `an unmodelled part appears in the report`; `omitted features appear beside their part`; `"not run" and "no limit" rows are never counted as passes in the summary line`.
- [ ] **Step 2: Run.** Expected: FAIL.
- [ ] **Step 3: Implement**, then run `make soundsketch-enclosure PARTS=digikey`.
- [ ] **Step 4: Run** `bun test && bun run typecheck`. Expected: PASS. Open `contact-sheet.png` and the report.
- [ ] **Step 5: Ask the owner** to confirm `enclosure.json`'s allowed overlaps and to import `soundsketch-125B.step` into Onshape. Do not describe the result as good; report the verdicts as the table gives them.
- [ ] **Step 6: Commit** the report copy and docs: "SoundSketch fit model: first run on the Digi-Key part set".
