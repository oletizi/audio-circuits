G353 re-review: fix c9964fbf..c566eef8 (read-only)

### Finding Verdicts

- **I1 (board-finding rule was a proxy): addressed.** `boardRows` (tools/cad/fit-reach.ts) classifies by `zRule`: "raised" for a face part with a rise, "seated" otherwise. Rows between bodies of the same rule are board findings. Rows between a raised and a seated body get `holes: side` (lines 15-18) and a note saying they bear on the side holes only. `zRule` throws for an unknown body. The report's J5/POT1 and J9/POT3 rows (0.606 against 1.938) now sit on lines 15-18 and in the "what stands between" list, and they count in the new-fail rule. J2/LED1, J4/LED2 and the pins-to-pads rows stay board findings (report lines 113-114). The report's board-findings text states the exception. The G351/G353 decision texts say the jack-pin clearance bears on the side-hole lines.
- **I2 (moved lines must say check 2 still fails): addressed.** Each moved pot line (1-5, 8) says "still FAILS at the new position: check 2 POTn axis to hole N centre: FAIL, 0.049-0.114 mm against -0.075 (finding play-under-stack); 'changed' is not a pass". The "Count" section opens with a sentence saying everything below is measured on the original template, not the proposal, and that the re-run's values are in the drill table. The 0.059-0.114 values are consistent with the review's 0.06-0.08 estimate, a little higher for POT1 and POT3.
- **M1 (0.161 row spacing): addressed.** The re-run's "template spacing" rows are printed, including 36.191 against 36.352. The decision texts mention the kept disagreement.
- **M2 (stale 17.3 offset): addressed.** `assertOnPads` runs on every `onPadsHole` call and throws if the pins miss their pads by more than 1e-6. `pinMiss` is shared with the pins-to-pads row. A test shifts the pads by 1.3.
- **M3 (`?? NaN`): addressed.** `mmOf` throws, and the three `?? NaN` uses in drill.ts are replaced. A test covers it.
- **M4 (absent collision read as cleared): addressed.** `requireBodies` runs in measureFit. `gone` is false when the re-run has a "(no solid)" row for one of the collision's bodies, and the "why" text says so. Tests were added.
- **M6 (contradicting decision text): addressed.** The G351 and G353 texts in parts-digikey.json, and the G353 known-gaps entry, are consistent with the new rule.

Other checks:
- **G353 owner quotes:** the diff of docs/known-gaps.md touches only agent-written prose. Both quoted owner lines are unchanged in the entry (the second quote was already in the base commit).
- **Proposal file:** differs from tayda-125B-soundsketch.txt only on lines 1-5 (y), 8 (y), 9, 10 (6.0 to 7.7) and 14 (8.1 to 12.0). x values are unchanged.
- **Private-repository name and attribution:** no private-repository name or github.com URL in the added lines. The commit message carries no Co-Authored-By, Claude or session lines.
- **File size:** largest touched files are tools/cad/fit-checks.ts at 423 lines and tools/cad/fit-reach.ts at 357. All are under 500.
- **Casts:** no `as` casts were added. The only match is `as const`.
- **Verification:** `bun run typecheck` is clean. `bun test` on fit, report and place (58 tests) passes. I did not run the full tests/cad suite or regenerate the report.

### New Breakage in the Fix Diff

None Critical or Important. Observations (Minor):
- Rows moved from board finding to side-hole lines now make lines 15-18 "undecided" for J5/POT1 and J9/POT3, which is the intended effect. They already failed at both positions, so no new fail appears.
- Line 12's "still FAILS" text lists only non-board-finding fails, which is right.
- M5 (knobs unmodelled) was not requested and remains open.

### Verdict

All findings addressed, no new Critical/Important breakage.
