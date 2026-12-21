G355 fix review brief

Repository: /Users/orion/work/audio-circuits-work/guitar-ml, branch feature/guitar-ml. READ-ONLY except your report.

Inputs:
- Requirements: .superpowers/sdd/2026-12-20-soundsketch-enclosure-3d/g355-fix-brief.md, and docs/known-gaps.md G355 in full as it stands at HEAD. G355's later owner statements WITHDREW three things the fix brief's follow-up messages had added: no "preferred build", no board-height window, no jack-lead clip lengths. The rule is: each face control (POT1-6, SW1-3) is checked in two holding modes (body on the face with one nut on top; two nuts), it fits if any mode fits, and fails only if none does. A pot may be lifted on its pin tips (shoulder at Alpha's 10.7 seating plane, 5 mm narrow tip) to clear what is under it.
- The audit the fix answers: .superpowers/sdd/2026-12-20-soundsketch-enclosure-3d/g355-audit-report.md
- Implementer's report: .superpowers/sdd/2026-12-20-soundsketch-enclosure-3d/g355-fix-report.md
- The diff (commit list, stat, full diff 5cf5985a..HEAD excluding known-gaps): .superpowers/sdd/2026-12-20-soundsketch-enclosure-3d/g355-review-package.txt
- The published report: docs/soundsketch/enclosure/fit-report-digikey.md

Binding project constraints:
- The owner's directive (G355): "The purpose of building a 3d model is to find errors or inconsistencies in the mating between the assembled board and the enclosure. I don't want sneaky workarounds to make it fit--I want to find out when there's a problem so we can fix it."
- Owner: "use industry standard tolerances" (worst-case stack-ups of published tolerances; ISO 2768-m where a source states none, never on a published thread).
- Refuse, never default: a missing datum or tolerance makes a row "not run" naming it; only "pass" is a pass.
- An agent may not author the acceptance criteria for its own artifact: limits come from datasheets, published standards or owner decisions.
- Drill-template rule R21: a line changes only if a row with a cited limit fails at the old value and passes (or is "not run" only for tayda-drill-diameter) at the new, and the whole re-run shows no new fail.
- Files 300-500 lines at most; relative imports with .ts; no fallbacks or mock data outside tests.

What to examine, with particular care (the implementer reports every control fails in every mode on both templates; that may be true, or may be an error in the new arithmetic, and the owner will act on it):
1. The height tolerance stack for each mode: is each contributor real and correctly applied to the quantity measured (gap, lift, thread, pin protrusion, clearance)? Is anything double-counted (for example a tolerance applied both to board height and to a quantity that does not depend on it), or applied with the wrong sign sense? Recompute the pot body-on-the-face margin (-0.443 reported: stack 1.763 against the 1.32 gap) and the toggle two-nut margin (2.37 against 3.433) from the datums and say whether the limit form is right.
2. Is "body on the face" judged by the right condition? It needs the face reachable within the pin-tip range at every height the stack allows, and the seated mounting face never above the face's inner surface. Check what the tool actually tests.
3. Any remaining workaround (G355), any new one, and any withdrawn item still present.
4. The new wall-clearance rows and the jack-body-to-wall rows: correct geometry, honest stack.
5. Whether the drill-table "FAIL, against a missing limit" wording for the mounting row is honest and comprehensible.
6. The implementer's own list of unsourced interpretations (in its report): for each, is it an acceptance criterion the agent authored?
7. Spec compliance against the fix brief section by section (A-F, W2-W4, U2-U6), as amended by G355.

Report: use the Write tool to write
.superpowers/sdd/2026-12-20-soundsketch-enclosure-3d/g355-review.md
with: spec compliance verdict (pass / fail per section), quality verdict, findings ranked Critical / Important / Minor each with file:line, evidence and a fix, and your recomputation of the margins in item 1. Reply with only both verdicts and the finding counts.

Constraints: never use sed for writes; never put a # inside a Bash heredoc or multi-line quoted argument; prefer script files over complex one-liners; do not write auto-memory files; do not spawn subagents; do not commit; never evaluate any render (EVALUATING-DRAWINGS.md).
