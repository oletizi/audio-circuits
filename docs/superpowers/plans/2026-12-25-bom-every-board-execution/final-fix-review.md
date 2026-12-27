Final fix wave re-review (25f5b06a..d2b4b7eb)

Items
1. I1 set check in root make check: FIXED. make/aggregate.mk:146-156 asks `bom --set-paths` (discoverNamedFiles on the file name bom-set.json, no names). The discovery command's failure exits through `|| exit $$?`, so there is no quiet skip. An empty result skips only when discovery succeeded. A board failure and a set failure both set status, and the set sweep still runs after a board failure. The target exits with status. Tests cover a nested set, a near-miss file name and an extra flag. The reported stale-BOM run showed the root target failing.
2. M1 footprints.ts:8: FIXED, generic `<project_lib>`.
3. I2 rail-bound.ts:311-318: FIXED. The comment states that the figure is compared with the resistor claim, not the pot's rating, and what would close it.
4. Relay coil comment, line-input.ts:22-28: FIXED.
5. Round-up display: FIXED. needs-text.ts wattsText is used only inside needs-text.ts, so it is display-only and no fit decision changes. Checked by hand: 0.60031 gives 0.601, 0.6 gives 0.6, 0.9994 gives 1, and an exact value is not bumped. The shown minimum is never below the real one.
6. 48-character reference cap: FIXED. upload.ts customerReference is general. The result is at most 48 characters, since the head is budget+1 and the cut is at a space. Designator lists are cut at a ", " boundary with the trailing comma stripped, so no designator is cut in half. An unbroken token is cut mid-token but marked "... see BOM.md". Only the fourth CSV column changed, and the controller confirmed the first three are identical. Three tests were added. The BOM.md upload section states the rule.
7. Spec "Left open after execution": FIXED. Items (a), (b) and (c) are present with finding, evidence and what would settle each.
8. Execution record copied (README, ledger, review, brief, report): FIXED.

Checks I ran: `bun test tests/bom tests/cli/perfboard-bom-verb.test.ts` gave 358 pass, 0 fail. Line counts: perfboard.ts 498, upload.ts 288, rail-bound.ts 361, line-input.ts 276, all under 500. The diff in tools/ has no board, project, library or part names, and no any/as/ts-ignore. I did not re-run the root make check.

New findings
- Critical: none.
- Important: none.
- Minor, tools/bom/upload.ts customerReference: the 48-character figure is unverified (the report says so), and a multi-board reference keeps only its first board. The report discloses both.
- Minor, tools/cli/perfboard.ts: 498 of 500 lines, so any further flag needs a split.
- Minor, tools/cli/perfboard-bom-verb.ts: `--set-paths` reuses the declaration walk. That walk refuses symlinked directories and skips vendored directories, which matches board discovery by design.

Verdict: APPROVED. All eight items do what the brief says, and nothing nearby is broken.
