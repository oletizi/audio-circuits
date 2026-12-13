# Brief: commit the compact size search's result and set OUTLINE_SIZE from it (G345)

## Where this fits

h7 Seed bench board, Task 10. The size search on the owner-approved compact criteria (decisions.md CR-BENCH-COMPACT)
has finished. Log: build/size-search-compact.log. Its last line: "DONE: the smallest passing candidate is 165x108".
165 is the first candidate (the first-fit step); 165, 175, 190, 220, 280 passed all four seeds; 405 seeds 2 and 4 failed
(drc-routed; schematic-parity (refused); engine-connected; model-parity-drc). Records:
drafted/h7-seed-bench/h7-seed-bench/size-search.json and size-search-records/ (now written, not committed).

Do what commit 094c8be4 (the 180 search's records) and commit 1749e2be (OUTLINE_SIZE from the 180 result) did, for this
search. Read both commits first.

## Your job

1. Verify the log against size-search.json yourself (every probed size, every seed verdict, the answer). Report any
   disagreement and stop if there is one.
2. Commit size-search.json and size-search-records/ (check .gitignore: the 180 search's records were force-added where
   needed; follow 094c8be4). Explicit paths.
3. Set OUTLINE_SIZE in circuits/h7-seed-bench/layout/outline-size.ts to the search's answer, with its source no longer
   provisional: quote the search's per-size results as 1749e2be did, cite G345 and CR-BENCH-COMPACT, and state that the
   answer is the first candidate, bracketed by the first fit (161.2 mm, binding controls_north's wire-pad run), not by a
   failing size below. Rewrite the committed board only if its geometry changes (it was written at 165 already; check).
   Run the geometry, size-search, zone-fit and layout-approval tests: the geometry test must now pass in its
   "file present" state.
4. Add a short "RESULT" section under CR-BENCH-COMPACT in docs/h7-seed-bench/decisions.md: the answer, the per-size
   table, and that 405 seeds 2 and 4 failed with the checks named (no diagnosis beyond what the records say; say what is
   not diagnosed).
5. Typecheck; the covering tests above; commit and push.

## Hard constraints

- Box version untouched: never edit circuits/h7-seed-prototype, drafted/h7-seed-prototype, boards/h7-seed-prototype,
  docs/h7-seed-prototype; before committing run
  `git diff --quiet 62f46517 HEAD -- circuits/h7-seed-prototype drafted/h7-seed-prototype boards/h7-seed-prototype docs/h7-seed-prototype`.
  NEVER touch or stage drafted/h7-seed-prototype/h7-seed-prototype/h7-seed-prototype.kicad_pro.
- Do not edit any criteria file (floorplan-intent.json, placement-rules.json, placement-policy.json,
  route-fab-floor.txt, h7-seed-bench.kicad_dru, APPROVAL.md, LAYOUT-APPROVAL.md, proposed-compact/), docs/known-gaps.md,
  or runs/. Do not run pcb-run, the size search or the router.
- kicad-cli is at /Applications/KiCad/KiCad.app/Contents/MacOS/kicad-cli (prepend that directory to PATH).
- TypeScript: no any, no `as` casts (`as const` allowed), no @ts-ignore; relative .ts imports; files under 500 lines; no
  fallbacks.
- The .tools/krt git remote URL holds a credential: never run `git remote -v` there, never print it.
- No git hooks, never --no-verify. No Claude/AI attribution in commits. No memory files.
- Never put `#` inside Bash heredocs or multi-line quoted args; write files with the Write tool; commit via
  `git commit -F file`. No sed writes. Prefer a script file. No control-character escapes in tool params. The shell is
  zsh: use a bash script with an array for multi-path commits.
- Do not dispatch subagents. Never call anything "production-ready".

## Report

Write the full report with the Write tool to
/Users/orion/work/audio-circuits-work/digital-pedal-platform/.superpowers/sdd/2026-12-07-h7-seed-bench-board/task-10-compact-result-report.md.
Return only: status, commits, a one-line test summary, concerns.
