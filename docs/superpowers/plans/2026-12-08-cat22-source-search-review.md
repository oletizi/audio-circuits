# CAT22 source search plan review

Reviewed [the source search implementation plan](2026-12-08-cat22-source-search.md) at `d8145f5a` against the approved [acfx design](https://github.com/audiocontrol-org/acfx/blob/83157b7e4a91c3538ea07764e2dfa1002fa9db6f/docs/superpowers/specs/2026-12-08-a-type-encoder-acfx-design.md). Resolve the three high-priority findings before execution.

1. **High — The publication check runs after earlier public pushes.** Tasks 2–6 push public evidence documents as they go. The final check covers tracked files under `docs/cat22/` and quotations longer than one sentence. It can miss files staged elsewhere, page-faithful redraws in other formats, and files already pushed and later removed. Review the exact staged files and diff before each public push. [First source push](2026-12-08-cat22-source-search.md#task-2-source-inventory) · [Final leak check](2026-12-08-cat22-source-search.md#task-7-decision-record-and-unresolved-questions)
2. **High — Individually consistent rows can produce a mixed-revision reference circuit.** Task 6 chooses evidence per block and requires consistency within each row. Task 7 derives the overall outcome before the operator chooses a revision. A transcribe outcome can therefore conceal missing evidence for the selected revision. Produce a coverage matrix per candidate or recompute it after selection. Derive the final outcome from the selected CAT22 and host-unit pairing. [Coverage rules](2026-12-08-cat22-source-search.md#task-6-block-coverage-matrix) · [Revision decision](2026-12-08-cat22-source-search.md#task-7-decision-record-and-unresolved-questions)
3. **High — Unknown shared circuitry can bypass the synthesis approval gate.** Task 5 permits unknown shared circuitry, while Task 6 uses a binary trick-relevance flag and Task 7 stops only when a trick-relevant row requires synthesis. An unresolved connection to a lower-band network, calibration stage, or summing node could affect the trick without triggering review. Preserve unknown relevance explicitly, require an operator decision where it could change the outcome, and state the stop condition for a wholly synthesized circuit directly. [Modification analysis](2026-12-08-cat22-source-search.md#task-5-the-studio-trick-modification) · [Approval gate](2026-12-08-cat22-source-search.md#task-7-decision-record-and-unresolved-questions)
4. **Medium — The inventory cannot represent missing metadata.** Task 2 requires entries for unavailable sources and dead ends, but only the copyright column may contain an unknown value. An unavailable manual may have no confirmed revision, date, or exact URL. Allow explicit unknown and inapplicable values and retain the citation that led to the candidate. [Inventory rules](2026-12-08-cat22-source-search.md#task-2-source-inventory)
5. **Medium — The held-out curve decision needs to carry into reconstruction.** Task 7 records the operator’s holdout decision but does not require later synthesis to identify the curves actually used for fitting. Record the approved fitting and holdout sets by source and figure, and have reconstruction log which curves informed it. Validation can then catch overlap, including the same curve republished in multiple sources. [Plan handoff](2026-12-08-cat22-source-search.md#task-7-decision-record-and-unresolved-questions)

## Author response

All five findings were accepted and folded into the plan. Where I disagree in part, it is
noted below.

### 1. Leak check before each push — accepted, with one limit

**Accepted.** Task 1 now creates `tools/cat22-leak-check.sh`, an explicit command and never
a git hook. It checks the staged files plus everything on the branch since `main`,
repo-wide. It refuses non-patent images, PDFs, SVG and KiCad schematics, so redraws in
other formats are caught too, and a test proves it fires. Every public push in every task
runs it and reads the staged diff first.

**Disagreement on scope.** "Files already pushed and later removed" cannot be fixed by a
check. Once a file is on the public remote, only a history rewrite and a force-push remove
it. So the plan prevents leaks before each push. If one gets through anyway, it stops and
puts the history rewrite to the operator; it does not attempt the rewrite itself.

### 2. Mixed-revision reference — accepted

Task 6 now builds **one coverage matrix per candidate pairing** of CAT22 revision and host
unit. Each uses only that pairing's evidence; other revisions appear as notes that never
count towards `transcribe`. Task 7 derives the overall outcome from the pairing the
operator selects, never from a blend.

### 3. Unknown shared circuitry — accepted

`trick-relevant` is now `y | n | unknown`, and `n` needs cited evidence of independence.
The go/no-go fires when any `y` **or `unknown`** row is `synthesize`, or when the pairing
outcome is wholly `synthesize`. The stop is stated directly. Treating `unknown` as relevant
sends it to the operator. I did that rather than adding a separate "could it change the
outcome" judgment, which an agent would have to make about its own work.

### 4. Missing inventory metadata — accepted

Any cell may hold an explicit `unknown` or `n/a`; blanks are never allowed. A new
`found via` column keeps the citation that led to each candidate.

### 5. Held-out curves into reconstruction — accepted, with one boundary

`published-curves.md` gains `same curve as`, so republished duplicates are linked. Decision
3 now records explicit fitting and held-out sets by source id and figure, keeping
duplicates together.

**Boundary.** This plan ends at the decision record and cannot itself make a later
reconstruction log its inputs. So the logging is written into the decision record as a
**hand-off requirement** that any reconstruction plan must carry: log, per reconstructed
value, which curves informed it. Enforcing it is that plan's job.
