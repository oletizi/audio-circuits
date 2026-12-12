### Task 4b: Project footprints for the parts KiCad does not ship

Inserted by controller ruling during execution: Task 4 found that two kept through-hole parts have no footprint in the installed KiCad libraries, and no task in the plan created one. Task 10 asserts every fitted Seed-default part is through-hole, which needs a footprint for each.

**Parts:**
- the Alpha RV16AF-41 panel pot (full design `parts.md:131`; kept by the spec), one per control position;
- the CUI PJ-057AH DC jack (kept because the enclosure's DC hole is built on it; see `docs/h7-seed-prototype/decisions.md` for Task 4's open entry).

**Files:**
- Create: `circuits/h7-seed-prototype/footprints.pretty/<name>.kicad_mod`, one per part.
- Modify: `lib/kicad/footprint-pads.ts`, so `footprintPadKinds` and `isThroughHole` can resolve a footprint from a project library as well as from the installed library root. Keep the existing signatures working unchanged; add the smallest interface that names the project library (for example, an optional map from library nickname to `.pretty` directory). No silent search order: an fpid resolves from exactly one place, and a nickname present in both places throws.
- Modify: the footprint-name sweep (`tests/kicad/footprint-names.test.ts` and whatever module it uses) so a name in the project library resolves there, and a mistyped project-library name still fails.
- Modify: `circuits/h7-seed-prototype/parts.ts` and `docs/h7-seed-prototype/decisions.md`: move the two parts from open to chosen, naming the project footprint.
- Test: `tests/kicad/footprint-pads.test.ts` (project-library cases) and the parts test.

**Requirements:**
- Each footprint is drawn from the manufacturer's data-sheet drawing, fetched, with document number, revision and page cited in the footprint file's description and in decisions.md. Pad count, pitch, drill and row spacing are the drawing's figures; each pad's number matches the part's pin numbering, and the KiCad symbol pin numbers the blocks will use.
- Every pad is through-hole (`thru_hole` or `np_thru_hole` for mounting pegs, as the drawing shows).
- If a drawing cannot be fetched, that footprint is not made, the part stays open in decisions.md saying so, and the report says so. Nothing is drawn from memory or from a similar part.
- Library nickname: `h7_seed_prototype`. The fpid form is `h7_seed_prototype:<Name>`.

- [ ] Step 1: failing tests: a project-library footprint resolves with the expected pad counts; an unknown project footprint throws naming it; a nickname present in both the installed root and the project map throws; the sweep accepts the two project names and still rejects a mistyped project name (built in code, as Task 1's negative controls are).
- [ ] Step 2: run them, expect FAIL.
- [ ] Step 3: fetch the drawings, write the footprints, implement.
- [ ] Step 4: run them, then the full checks. Expect PASS, 17 PASS from verify.sh.
- [ ] Step 5: commit "h7 Seed prototype: project footprints for the RV16AF-41 pot and PJ-057AH DC jack".
