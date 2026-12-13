# Brief: put the owner-approved compact criteria in place (G345), and prepare the size search from 165

## Where this fits

h7 Seed bench board, plan docs/superpowers/plans/2026-12-07-h7-seed-bench-board.md, Task 10. The owner approved the
compact criteria in drafted/h7-seed-bench/h7-seed-bench/proposed-compact/ (docs/known-gaps.md G345 and the last amendment
of drafted/h7-seed-bench/h7-seed-bench/APPROVAL.md, which lists the approved bytes by sha256). The tool change that lets
them run is in (commits 6a2454b6, e121d403; review at
.superpowers/sdd/2026-12-07-h7-seed-bench-board/task-10-text-angle-review.md). The 180 x 108 layout stays the fallback
(G344, LAYOUT-APPROVAL.md); its inputs are recoverable from git at 1b50009c.

You are not authoring criteria. You copy approved bytes into place and do the mechanical consequences.

## Your job

1. Promote. Copy proposed-compact/floorplan-intent.json and proposed-compact/placement-rules.json over
   drafted/h7-seed-bench/h7-seed-bench/floorplan-intent.json and placement-rules.json. After copying, check that their
   sha256s equal the APPROVAL.md G345 table (f3433b6a... and ed449abe...); refuse and stop if not. Regenerate
   h7-seed-bench.kicad_dru the way the repo does (`bun circuits/h7-seed-bench/layout/drc-rules.ts`; read it) and report
   whether it changed. placement-policy.json and route-fab-floor.txt are not in the proposal and stay as they are.
2. Records (prose, no owner words invented):
   - APPROVAL.md: under the G345 amendment, add a short "Promoted" paragraph: the commit, the two files now in place
     with their sha256s, and the kicad_dru sha256 (changed or not). Update the "files this approval binds" table near
     the top if it lists these files' sha256s, saying which approval each row now rests on.
   - LAYOUT-APPROVAL.md: one paragraph saying the inputs this layout was run on are no longer the files on disk, that
     they are at git commit 1b50009c, and that verifyLayoutApproval on the current tree will therefore name intent and
     rules (and kicad-dru if it changed) as differing. Do not change the table or the owner's words.
   - docs/h7-seed-bench/decisions.md: a new section "CR-BENCH-COMPACT (G344, G345)" stating what was promoted, from
     where, and what follows (the size search below).
3. Fix review findings from the tool change (task-10-text-angle-review.md):
   - m-1: tools/pcb/run-stage.ts:19-20 comment, to say the runner sets the text angle.
   - m-4: tools/pcb/footprint-orientations.py: refuse `textAngle` unless `textUpright` is false, with a message naming
     why.
   - m-3: a committed regression test that seeding with the approved-at-1b50009c rules (use a fixture copy of those
     rules, or the orientation test's fixture pattern) leaves each required junction's text position and angle as
     before. Read the review's m-3 for what it asks.
   - m-6: proposed-compact/measure-first-fit.ts and render-intent.ts pass parts to zone-fit without rotations and now
     throw at J23. Wrap them with `withRequiredRotations(...)` (see zone-fit.ts) and fix the stale comment at
     measure-first-fit.ts:14. These two scripts are NOT in the approved sha256 table, so you may edit them. Do NOT edit
     proposed-compact/CHANGES.md, floorplan-intent.json, placement-rules.json, intent.png or intent.svg (approved
     bytes); CHANGES.md:106's stale sentence about JUNCTION_ROTATION is recorded in the APPROVAL.md promoted paragraph
     instead. Run both scripts afterwards and report that measure-first-fit gives 161.2 and render-intent reproduces
     intent.png's sha256 (or say exactly how it differs; do not overwrite the committed intent.png if it differs -
     write to scratch).
4. Prepare, but do not run, the size search. Read tools/pcb/size-search-cli.ts, size-search.ts, the Makefile and
   decisions.md CR-BENCH-OUTLINE-SEARCH to learn how the 180 search was run, where it writes (size-search.json,
   size-search/, size-search-records/) and its resume identity. Write in your report the exact command that searches
   upward from 165 x 108 on the promoted criteria, which committed files it will overwrite, and whether the old 180
   records stay recoverable (they are committed at 094c8be4). If the search's lower bound is taken from OUTLINE_SIZE or
   the first fit and cannot be given on the command line, say what must change; do not change OUTLINE_SIZE yourself
   unless the search's own documented procedure says the provisional size is set to the first-fit step before searching
   (decisions.md R37h says the provisional size follows the first fit) - if it does, set OUTLINE_SIZE to 165 with its
   source citing G345 and the measured first fit 161.2, rewrite the committed board the way the 180 change did (read
   commit 1749e2be), and update the tests that read it.
5. Run `bun run typecheck` and the full test suite with --timeout 60000. Known failures (16): h7-seed-prototype-board (2),
   -geometry (4), -intent (5), -tall-parts (2); anchors-check "anchors survive the run"; run-layout R30 "seed input
   locks J1 and J2"; run-layout "declares every role". Explain any other failure; a test that reads the 180 size-search
   result or the old fractions may need to read its value from the committed file rather than a literal - fix it that
   way, never by loosening an assertion.
6. Commit in coherent pieces with explicit paths, push.

## Hard constraints

- Box version untouched: never edit circuits/h7-seed-prototype, drafted/h7-seed-prototype, boards/h7-seed-prototype,
  docs/h7-seed-prototype; before each commit run
  `git diff --quiet 62f46517 HEAD -- circuits/h7-seed-prototype drafted/h7-seed-prototype boards/h7-seed-prototype docs/h7-seed-prototype`.
  NEVER touch or stage drafted/h7-seed-prototype/h7-seed-prototype/h7-seed-prototype.kicad_pro.
- Never edit docs/known-gaps.md, the owner's words anywhere, size-search.json, size-search-records/, runs/, or
  placement-policy.json / route-fab-floor.txt. Do not run pcb-run, the size search, the placer's search or the router.
- kicad-cli is at /Applications/KiCad/KiCad.app/Contents/MacOS/kicad-cli (prepend that directory to PATH).
- TypeScript: no any, no `as` casts (`as const` allowed), no @ts-ignore; relative imports with .ts; files under 500
  lines; no fallbacks: throw naming what is missing and why.
- The .tools/krt git remote URL holds a credential: never run `git remote -v` there, never print it.
- No git hooks, never --no-verify. No Claude/AI attribution in commit messages. No memory files.
- Never put `#` inside Bash heredocs or multi-line quoted args; write files with the Write tool; commit via
  `git commit -F file`. No sed writes. Prefer a script file over a long one-liner. No control-character escapes in tool
  params. The shell is zsh: use a bash script with an array for multi-path commits. nohup for anything over 10 minutes.
- Do not dispatch subagents. Never call anything "production-ready". Do not describe any drawing with the words
  better, best, good, clean, readable, legible.

## Report

Write the full report with the Write tool to
/Users/orion/work/audio-circuits-work/digital-pedal-platform/.superpowers/sdd/2026-12-07-h7-seed-bench-board/task-10-promote-report.md.
Return only: status (DONE / DONE_WITH_CONCERNS / BLOCKED / NEEDS_CONTEXT), commit hashes, a one-line test summary, the
size-search command, concerns.
