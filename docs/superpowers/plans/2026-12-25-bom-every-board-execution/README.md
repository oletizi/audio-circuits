Execution record: parts lists (BOM) for every board

This directory is the decision record and audit trail of the plan "Parts lists for every board", kept
because the plan's product includes knowledge the code does not carry: what was ruled, why, and what each
ruling would cost if wrong.

It is NOT findings. Nothing here binds. What binds is:

- `docs/known-gaps.md`, entries G381 (the owner's choice of 0.6 W parts for R35, R43 and R127) and G382
  (the owner's choices for C10/C15 and U2 on the h7 Seed stack), and
- the code and data: `tools/bom/`, `tools/suppliers/`, `parts/`, each board's `bom.json`, and the generated
  `BOM.md` and upload files under `boards/`.

Where a file here disagrees with those, those win.

What is here

- `ledger.md` - the controller's running ledger: every ruling with its stated cost-if-wrong, every review
  verdict, every deferred minor, in order.
- `constraints.md` - the global constraints and review focus given to every implementer.
- `task-N-brief.md`, `task-N-report*.md` - what each task was told and what its implementer reported.
- `task-N-review.md`, `task-N-rereview.md` - the reviewers' verdicts and re-reviews.
- `task-7-research-brief.md`, `task-7b-brief.md`, `task-7c-brief.md` - the part-research and owner-choice work.
- `task-8-extra.md` - the controller's additions to the final task.
- `final-review.md` - the whole-plan review of 10d1fad8..25f5b06a, with its triage of every ledger item.
- `final-fix-brief.md`, `final-fix-report.md` - the fixes made after that review and what was run to show them.
- `allowances/` - the committed script that measured the per-line body allowances (it predates this README).

Not kept: the `review-*.diff` packages, which regenerate from `git diff`, and the Task 7 scratch mapping
files, whose content is in each board's `bom.json`.
