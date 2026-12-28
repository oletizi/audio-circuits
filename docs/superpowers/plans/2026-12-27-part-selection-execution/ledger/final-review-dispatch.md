Final whole-plan review: part selection (docs/superpowers/plans/2026-12-27-part-selection.md)

You are a senior code reviewer. Review the completed part-selection plan against its spec and plan, and find issues
before the branch goes further. Work in /Users/orion/work/audio-circuits-work/digital-pedal-platform.

What was implemented: a part-selection module for the BOM tool. Per-position requirements (roles for passives,
envelopes for actives, footprint kinds, couplings), a catalog with supplier stocking/lifecycle status, a candidate
filter, a purchase-plan cost, a local search with a stated guarantee, a one-site rule, a networked `make select` with a
live stock check (now paced for Mouser 30/min and Digi-Key 120/min), a renderer for BOM.md, and an order comparison
tool. First use: the six h7 Seed stack boards as one order, transistor-preamp-staged, and pt2399-core (which refuses
pending owner answers, by design).

Requirements: the spec docs/superpowers/specs/2026-12-27-part-selection-design.md is the authority (including its
"Left open (owner directives after approval)" section); the plan is docs/superpowers/plans/2026-12-27-part-selection.md;
binding constraints are in .superpowers/sdd/2026-12-27-part-selection/global-constraints.md. Owner directives after
approval: G385 (the stack's PCB layouts are in fabrication; no change to footprints, holes or spacing) and G386 (future
designs optimise parts for cost before layout; follow-on work, not in this plan).

Range: base 0dda54f1, head df61ce5a (62 commits). The full package
.superpowers/sdd/2026-12-27-part-selection/review-0dda54f1..df61ce5a.diff is 2.8 MB, mostly parts/*.json and generated
board files. Read the code-only package instead:
.superpowers/sdd/2026-12-27-part-selection/final-review-code.diff (commit list, full stat, and the diff of tools/,
tests/ without fixtures, circuits/ .ts, make files, CLAUDE.md, .claude/). Sample the data with `git show` as you need:
parts/*.json (evidence and status), boards/h7-seed-stack-set/BOM.md, boards/transistor-preamp-staged/BOM.md,
boards/*/requirements-review.json, docs/superpowers/plans/2026-12-27-part-selection-execution/ (README, comparison.md,
owner-questions.md).

Triage this list of deferred minors and final-review items and say, for each, must-fix before merge or can stay, with a
reason: .superpowers/sdd/2026-12-27-part-selection/deferred-minors.md, plus the ledger lines in
.superpowers/sdd/2026-12-27-part-selection/progress.md that contain "Final-review", "deferred", "minor" or "parked".

Project rules to check the code against: TypeScript with no any, no `as` except `as const`, no ts-ignore, relative .ts
imports with extension, files under 500 lines, no fallbacks or mock data outside tests (throw with a reason instead),
supersede means delete (no superseded path left), refusals name what is missing and why. Supplier credentials are read
only by tools/suppliers/credentials.ts. A skipped check must never look like a passing one.

The spec is a vision document. For behaviour it is silent on, judge by what a reasonable person using this tool would
expect (the owner is not an electrical engineer and reads BOM.md), and grade by the effect on that person.

Declined to judge: before your verdict, list every behaviour you considered and set aside as outside the plan or spec,
one line each with the reason.

Read-only: do not change the working tree, index, HEAD or branch. Use git show/diff/log; for another revision use a
separate `git worktree add` under the scratchpad
/private/tmp/claude-501/-Users-orion-work-audio-circuits-work-digital-pedal-platform/c729a991-f777-4832-b741-bdd4bc3b0883/scratchpad/final-review/
and remove it after. You may run offline commands (`bun test tests/bom tests/suppliers tests/cli`, `bun run typecheck`,
`make bom` in a board directory, `bun tools/bom/compare-orders.ts`). Never run `make select` or any command that calls a
supplier. Never read the credential files. Never run `git remote -v` in .tools/krt. Do not dispatch subagents; if the
diff is too large for one pass, review it in passes and say so.

Check: plan alignment (every task delivered, deviations justified); correctness of the selection (search guarantee,
one-site rule, pins honoured offline, coupling repair, strike-and-recompute, refusal vs shortage); error handling;
type safety; tests that verify real behaviour and could fail; the BOM.md a non-engineer reads (does it say anything the
tool does not know); security of credential handling.

Output, written with the Write tool to .superpowers/sdd/2026-12-27-part-selection/final-review.md:
Strengths; Issues (Critical / Important / Minor, each with file:line, what is wrong, why it matters, how to fix);
the triage of deferred items; Declined to judge; Recommendations; Assessment (ready to merge: yes / no / with fixes,
and why). Calibrate severity honestly. Do not call anything "production-ready".

Reply in under 15 lines: the verdict, counts by severity, and the Critical and Important items in one line each.
