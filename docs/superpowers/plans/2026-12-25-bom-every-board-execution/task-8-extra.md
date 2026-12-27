# Task 8: controller additions (read after task-8-brief.md)

Items parked for Task 8 in the ledger (.superpowers/sdd/2026-12-25-bom-every-board/progress.md; read it, it is the
record of every ruling and review):

1. Refresh the stale prices before regenerating: parts/ entries for ceramic-100nf, electrolytic-10uf and the 22 uF
   electrolytic's Mouser price (find the exact ids under parts/). Use `bun run parts lookup <mpn>` and update the price
   breaks and checked dates the way other entries record them. If any other catalog entry the stack uses has a
   `checked` date older than 2026-12-24, refresh it too and list it.
2. Fix the stale `why` text on the C315, C320 and C326 catalog entries (and any bom.json allowance why that quotes
   them) so it matches what the parts now are and the measured allowances (task-7-report-*.md and the allowance
   section of boards/h7-seed-stack-set/BOM.md say what is current).
3. Step 2's integration baseline: find the pre-plan figure in the ledger or in earlier reports; if none was recorded,
   run `bun run test:integration` on this HEAD, report the result exactly, and say plainly that no pre-plan figure exists
   to compare it with. Run it detached with nohup if it may exceed 10 minutes (`nohup ... > log 2>&1 &`), and wait on it
   with bounded checks.
4. Step 3's execution record: copy the workspace's ledger, constraints, briefs, reports and reviews (not the
   review-*.diff packages; those regenerate from git) into docs/superpowers/plans/2026-12-25-bom-every-board-execution/
   beside the allowances/ directory already there, with a README that says plainly it is the decision record and audit
   trail, not findings, and that docs/known-gaps.md (G381, G382) and the code are what bind. Before committing, grep the
   copied files for anything that looks like an API key, token, or an email address, and remove it if found; report
   what the grep checked.
5. Skip Step 4 (telling the owner): the controller does that. Instead, put in your report each supplier's total and
   item count, what each lacks, and the exact paths of the two upload files.

Rules: all of constraints.md (freeze guards before every commit, explicit-path commits, push, no AI attribution, Write
tool plus `git commit -F`, no `#` in heredocs or multi-line quoted args, no sed writes, never read ~/.config or print a
key, never `git remote -v` in .tools/krt, never touch drafted/h7-seed-stack/h7-seed-stack-seed/fab/h7-seed-stack-seed-fab/,
do not edit docs/known-gaps.md, no memory files, no subagents).

Report to .superpowers/sdd/2026-12-25-bom-every-board/task-8-report.md with the Write tool; reply in under 10 lines.
