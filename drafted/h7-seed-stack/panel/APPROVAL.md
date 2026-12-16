# The h7 Seed stack panel criteria: the owner's approval

h7 Seed stack plan 3, Task 4 Step 5 (`docs/superpowers/plans/2026-12-16-h7-seed-stack-3-panel.md`).

**Verdict, 2026-12-16, the owner's words verbatim:**

> *"approved."*

**What was shown.** `renders/intent.png` (sha256 below), sent alone with the question *"These are the zones and spacing
rules the front panel will be arranged to. What is your verdict?"* It drew the five zones over the panel outline at
26 HP, the least front gap for every pair of classes with each source, every other rule with its figure and source, the
criteria author's eight estimates no source prints (E1-E8, among them a 20 mm straight 1/4 in plug body and a 16 mm
fingertip), the parts measured by their drilled holes alone under G354, and the author's six questions (Q1-Q6). **The
approval did not answer Q1-Q6 one by one**; the criteria stand as written, with those estimates, and each question stays
open to the owner rather than answered by this record.

**What the approval binds.** Every file that supplies an approved figure or turns one into geometry. A test
(`tests/stack/panel-approval.test.ts`) recomputes each sha256; a changed file sends the approval back through Task 4
Steps 4 and 5. Task 5 (the arrangement) may start, and may not change any of these.

| File | sha256 |
| --- | --- |
| drafted/h7-seed-stack/panel/panel-rules.json | aa547ca4de110aeb49ff17223b88c22c925eff8a68f1e5141f6242e711023b22 |
| drafted/h7-seed-stack/panel/panel-intent.json | c8481c61a6fd450cf837435fc8a85f265698e371e5d571e31ef2b6b0a0e33f0b |
| drafted/h7-seed-stack/panel/CRITERIA-NOTES.md | 4c1066e623af4bd67d987f294a79684216f9fbc93b2e9c9525f593317b61948c |
| circuits/h7-seed-stack/panel/case.ts | 268e95156ab99f65c86749d47783eaebc01169d69c047cc26f030b929c65d9b1 |
| circuits/h7-seed-stack/panel/inventory.ts | b36c373dcd41b74ee763a6277d184602c4a4ea68b902093849093d17721a340c |
| circuits/h7-seed-stack/panel/part-fronts.ts | bfee039386ba330bb2d5d3a09d7660eb34ca1a1ecc2f43cbe63c3fec9d144212 |
| circuits/h7-seed-stack/panel/geometry.ts | 1fdf196c9611e13649b5cc42175e7e9b585b528b8700311ac543ff3fa5ad08fd |
| tools/stack/panel-rules.ts | 5313bc08389133406a2bb4d3d34c884430d568faf833d2720b64772dad6fddd4 |
| tools/stack/panel-check.ts | bf2737bd067c13c285900f3a673b3d3937b1391798308218e3c6eccad691040a |
| docs/superpowers/plans/2026-12-16-h7-seed-stack-3-panel-execution/task-4-criteria-review.md | 9ff6af2ed48e5d58d774fc6e0a3d2a6802552b1ed5e21aafa3f5dbb7d00cbfba |
| docs/superpowers/plans/2026-12-16-h7-seed-stack-3-panel-execution/task-4-review-answers.md | 2a09f8713cf519174c1ecc41bebc7f6a20333a88d714ab566ff7d239e13c67e7 |
| drafted/h7-seed-stack/panel/renders/intent.png | a3e8a7ef21064e1c8bfcc106038c318598e72615d22d9f90bfb47a5b823c3cbc |

Beyond the plan's list: CRITERIA-NOTES.md (it holds the estimates and questions the picture showed), geometry.ts (the
checker's shapes and gaps) and the review answers (the review's findings are answered there and in CRITERIA-NOTES).

**Who wrote what.** The criteria (panel-rules.json, panel-intent.json, CRITERIA-NOTES.md): a criteria author agent that
writes no arrangement. The review: a second agent that wrote neither the criteria nor any code. The checker, the reader
and the renderer: the implementer, which chose no figure in them. The arrangement (Task 5) is written after this record.
