Task 11c dispatch: Mouser sources, refresh, select on every board, regenerate, check

Where this fits: the part-selection code is complete and reviewed (Tasks 1-12). This step runs it for real against the
live suppliers and commits what it writes. Mouser's daily API limit reset at 22:23 today; spend Mouser calls carefully,
because hitting the limit again stalls the plan for a day.

Read first, in this order; they are your requirements:
1. .superpowers/sdd/2026-12-27-part-selection/task-11-brief.md, Step 4 (11c's part).
2. .superpowers/sdd/2026-12-27-part-selection/task-11-addendum.md (items 6, 7, 8, 9 bind this step).
3. .superpowers/sdd/2026-12-27-part-selection/global-constraints.md.
4. docs/superpowers/plans/2026-12-27-part-selection-execution/owner-questions.md (pt2399-core's open questions).

Steps:
1. Before any Mouser call, count how many Mouser lookups the whole step will make (sources to add + refresh + the
   live check in each select run) by reading tools/suppliers and tools/bom/live-check.ts. Write the count in your report.
   If a refresh would re-query every source and a select live check queries them again, run only what is needed: the
   select live check is the one the plan requires.
2. Add Mouser sources for the staged-preamp entries that have only a Digi-Key source
   (task-10b-staged-report.md lists them): `bun run parts source <mpn> --supplier mouser --use standard`. Where Mouser
   does not carry a part, record that and move on; do not invent a source.
3. Run `make select` in boards/h7-seed-stack-set (it writes the six members), boards/transistor-preamp-staged and
   boards/pt2399-core. pt2399-core is expected to refuse, naming C13/C14 and the PT2399, pending the owner's answers.
   That refusal is the correct result: record its exact message and do not work around it (no exclusion, no pin, no
   allowance without the owner's words).
4. If a select refuses for any other reason, stop and diagnose: report the line, the reason and what would settle it.
   You may fix catalog data (parts/*.json, with evidence and `bun run parts source`), but you may not edit
   bomRequirements, requirements-review.json, any circuit, layout or footprint file, or tools/ code. A code defect goes
   in your report for the controller.
5. Run `make bom` in each board that selected, then root `make check`. pt2399-core's `make check` also fails on
   "Net-(U1-Pad5) removed"; that failure predates this plan (verified at 0dda54f1) and is not yours to fix. Report every
   other failure verbatim.
6. Run `bun run test` (unit tier) and `bun run typecheck`. Known pre-existing failures: print-pdf, bench-isolation,
   controls round-trip. Report anything else.
7. Commit the regenerated bom.json, BOM.md and upload files, plus any parts/*.json changes, in coherent commits, and
   push. Before every commit run both freeze guards; both must exit 0:
   - bash docs/superpowers/plans/2026-12-12-h7-seed-stack-2-schematics-execution/freeze-check.sh
   - git diff --cached --quiet 2cb8598c2690bd60a4c49769d3d8ee1ab2921197 -- ':(glob)circuits/h7-seed-stack/*.ts' circuits/h7-seed-stack/drawing circuits/h7-seed-stack/footprints.pretty ':(glob)drafted/h7-seed-stack/h7-seed-stack-*/*.kicad_sch'

Rules:
- The h7 stack's PCB layouts are in fabrication (G385). circuits/h7-seed-stack/layout and circuits/h7-seed-bench are
  read-only. No pick may need a different footprint.
- Supplier credentials are read only by tools/suppliers/credentials.ts. Never read, print, log or commit a key.
- The .tools/krt git remote URL holds a credential: never run `git remote -v` there, never print it.
- No subagents. No memory files. No AI attribution in commits (no Co-Authored-By, no Claude-Session).
- No `#` in Bash heredocs or multi-line quoted args: write commit messages with the Write tool and `git commit -F`.
- No sed writes. Prefer a script file over a long one-liner. Use nohup for anything over 10 minutes.
- Stage explicit paths only. Never add drafted/h7-seed-stack/h7-seed-stack-seed/fab/h7-seed-stack-seed-fab/.
- Scratch goes in /private/tmp/claude-501/-Users-orion-work-audio-circuits-work-digital-pedal-platform/c729a991-f777-4832-b741-bdd4bc3b0883/scratchpad/task-11c/ only.
- Work in /Users/orion/work/audio-circuits-work/digital-pedal-platform on branch feature/digital-pedal-platform.

Report: write it with the Write tool to .superpowers/sdd/2026-12-27-part-selection/task-11c-report.md. It holds: the
Mouser call count (planned and made); Mouser sources added and parts Mouser does not carry; each board's select result
(site plan, order total at each site, lines away from the primary site, struck sources, refusal text); make bom and
make check results; test and typecheck results; commits. Reply in under 15 lines: status, commits, per-board select
result in one line each, concerns, report path.
