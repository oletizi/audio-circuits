Task 7 report: records

Status: DONE_WITH_CONCERNS.

Changes
- open-items.md, within existing lines (146 lines before and after): OSCAR-AUDIO-LICENCE-L1's "Affects" cell now says the carrier carries codec_sup, codec and sai_iso unchanged through include() (linked to CR-CARRIER-LOOPBACK-FORM), plus its loopback. CARRIER-LOOPBACK-FORM's status cell states form ruled (analog, through CR-CARRIER-LOOPBACK-ATTENUATOR), modelled in loopback.ts, drawn on loopback.kicad_sch (UNREVIEWED), and "Still open: the gain, which only a built board reads"; its settle cell now names the bring-up reading.
- architecture.md line 358 only: cites CR-CARRIER-LOOPBACK-FORM, says the gain is read only at bring-up. The line carried no link, so none was altered. Port verifier: 17 PASS, no FAIL.
- decisions.md: not touched (2483 lines).
- RECORD.md: added "Ruling index" section (ruling x page table, CR-CONTRACT-SOURCE-STRINGS marked as drawing on no page) and "Where each page's measurements are" (points to the existing before/after tables; no figure added). Existing sha256 table untouched.
- Execution record: docs/superpowers/plans/2026-11-30-h7-carrier-loopback-execution/ with 29 copied files (no review-*.diff) and README.md. Control-character check by byte scan: 0 files.

Deviation: the first wording of the CARRIER-LOOPBACK-FORM row broke tests/circuits/h7-carrier-rulings.test.ts, which asserts the phrase "form chosen (CR-CARRIER-LOOPBACK-FORM); the gain conditional until bring-up". I kept that phrase and appended the final state after it. The test was not edited.

Checks
- bun run typecheck: clean.
- Full bun test before the fix: 3479 pass, 2 fail (temp-scratch, known; and the row test above). After the fix tests/circuits and tests/docs: 708 pass, 0 fail. temp-scratch still the one known failure.
- No .kicad_sch, .svg or module-interface.json changes.

Concern: the full suite was not re-run after the one-line row fix; the targeted rerun covered the citing tests.
