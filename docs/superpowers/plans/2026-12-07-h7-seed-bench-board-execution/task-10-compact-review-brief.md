# Brief: independent review of the drafted compact criteria (G344)

You are the independent reviewer of a drafted criteria revision for the h7 Seed bench board. You did not draft it.
Criteria reach a layout only through a drafter, an independent reviewer and the owner (CLAUDE.md, "Who does what";
plan docs/superpowers/plans/2026-12-07-h7-seed-bench-board.md, the Global Constraints line "Criteria are never the
producing agent's").

## Inputs (read all)

- The drafter's brief: .superpowers/sdd/2026-12-07-h7-seed-bench-board/task-10-compact-brief.md (it quotes the
  owner's request, G344, verbatim).
- The drafter's report: .superpowers/sdd/2026-12-07-h7-seed-bench-board/task-10-compact-report.md.
- The proposal, commit 7fcf029b: drafted/h7-seed-bench/h7-seed-bench/proposed-compact/ (CHANGES.md,
  floorplan-intent.json, placement-rules.json, measure-first-fit.ts, render-intent.ts, intent.png, intent.svg).
- The approved originals beside it: drafted/h7-seed-bench/h7-seed-bench/floorplan-intent.json, placement-rules.json,
  APPROVAL.md; the picture the owner commented on: runs/1/render/bench-view.png.
- circuits/h7-seed-bench/layout/zone-fit.ts, tools/pcb/orientation.ts, the Junction_* footprints in
  circuits/h7-seed-bench/footprints.pretty, and the size-search evidence:
  drafted/h7-seed-bench/h7-seed-bench/size-search-records/ (committed) and size-search/<W>x108/runs/*/logs/ (ignored,
  on disk).
- CLAUDE.md and CONSTITUTION.md.

## What to establish

1. Does the proposal do what the owner asked (rotate the five west-edge headers 90 degrees; close the middle gap), and
   nothing they did not ask for? List every changed field (`diff` the proposal against the approved files yourself; do
   not rely on CHANGES.md) and say whether each is required by the request, follows from it, or is extra.
2. Re-measure the drafter's figures yourself: the first fit 161.2 mm and its binding condition (run the repository's
   zone-fit code on the proposal); the 175 mm failure causes (read the placement-grade logs); the west junctions'
   depth and edge-run figures. Report each as confirmed, refuted (with your figure), or unverifiable.
3. The rotation blocker: confirm or refute that, with the current runner, rotation 0 with silkscreen_text_angle 270
   fails the orientations check. Name the smallest change that would let it run, and whose decision each option is.
4. The derivation method: the drafter sized the columns from zone widths at which earlier placements held, instead of
   R18's necessary-condition method. Weigh this against CLAUDE.md's invariant that an agent may never author the
   criteria for the artifact it produces, and against its account of the failure that invariant exists to prevent.
   Say whether it is a violation, a risk, or neither, and why.
5. Anything else that is wrong: JSON validity, texts that now contradict a field, rules the proposal silently breaks
   (Seed pose, J19, panel edge, the 0 mm part gap of G341, top face only, block membership, keep-outs, the envelope).

Grade each finding Critical / Important / Minor, with file and line or field path, and what would settle it.

## Constraints

- Read-only except your report. Do not edit any repository file, do not commit.
- The .tools/krt git remote URL holds a credential: never run `git remote -v` there, never print it.
- No `#` inside Bash heredocs or multi-line quoted args; no sed writes; prefer a script file over a long one-liner;
  scratch files go under /private/tmp/claude-501/-Users-orion-work-audio-circuits-work-digital-pedal-platform/c729a991-f777-4832-b741-bdd4bc3b0883/scratchpad/.
  The shell is zsh.
- Do not dispatch subagents. Do not describe any drawing with the words better, best, good, clean, readable, legible.

## Report

Write the full report with the Write tool to
/Users/orion/work/audio-circuits-work/digital-pedal-platform/.superpowers/sdd/2026-12-07-h7-seed-bench-board/task-10-compact-review.md.
Return only: a verdict (ready for the owner / needs fixes), and the count of Critical, Important and Minor findings.
