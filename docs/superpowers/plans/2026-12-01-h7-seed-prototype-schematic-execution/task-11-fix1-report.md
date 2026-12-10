Task 11 fix round 1: DONE.
- board.ts: PAGE_NOTES.codec from the pedal's NOT_FITTED_PARTS and CODEC10_SHEET_NOTE (plus its two header lines); page-notes test now binds the codec sheet. PAGE_NOTES is not read by the drawing tool, so the sheet is unchanged.
- tests/circuits/h7-seed-prototype.test.ts: NOTES length assertion now io + codec lines (NOTES, which Task 12 cites, now includes the codec note lines).
- decisions.md: CR-SEED-CODEC-NOTE, Controller ruling (the owner may override).
- round-trip test comment reordered; RECORD.md carries the root blank sha256.
- Checks: typecheck ok; bun test 3902 pass, 1 fail (temp-scratch); round-trip 20 pass; verify.sh 17 PASS; replay.sh every sha256 reached; git status shows nothing under drafted/ except RECORD.md.
- Not done: repair/codec/layout.py comment (says the pedal's test holds this sheet) left, to avoid touching replay inputs.
