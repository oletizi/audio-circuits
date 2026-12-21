G355 fix brief: make the SoundSketch enclosure model show the assembly as it can be built

Repository: /Users/orion/work/audio-circuits-work/guitar-ml, branch feature/guitar-ml, BASE 5cf5985a.
Stay on this branch. Commit and push each coherent step.

READ FIRST, in full, they are your requirements:
1. docs/known-gaps.md entries G351, G352, G353, G354 and G355 (G355 is the binding directive for this task; every quote in it is the owner's).
2. .superpowers/sdd/2026-12-20-soundsketch-enclosure-3d/g355-audit-report.md (an independent audit at 036c34c1: items W1-W4, U1-U6, and the CLEAN list). Its W1 "seated" analysis predates the owner's later statements in G355 about pin shoulders and nuts; where they disagree, G355 wins.
3. docs/superpowers/specs/2026-12-20-soundsketch-enclosure-3d-design.md and docs/cad.md.

The owner's purpose, verbatim: "The purpose of building a 3d model is to find errors or inconsistencies in the mating between the assembled board and the enclosure. I don't want sneaky workarounds to make it fit--I want to find out when there's a problem so we can fix it."

WHAT TO BUILD

A. Board height. Unchanged: the jacks in their side holes set the board's height (boardPose). Add the jacks' radial float in their 12.5 holes (ferrule shank / nose diameter not known) as a missing contributor (Limit.stackMissing or the tool's equivalent) on every row whose value depends on board height, so such a row can never pass while that contributor is unknown (audit U1).

B. Face-control height is a RANGE, not a chosen value (replaces the fixed rise of check 6 / riseOf / zRule / buildMoves). For each board-borne face control (POT1-6, SW1-3):
   - lowest: seated. Pots: the 2.0 lug's shoulder (Alpha's seating plane, 10.7 below the mounting face) on the board's face-side surface. Toggles: body on the board.
   - highest: the least of (a) mounting face on the face's inner surface, and (b) the height at which the narrow pin tip still passes the board by the minimum protrusion. Pots: tip 5 beyond the shoulder (Alpha p.3). Toggles: their straight PCB pins give no lift beyond what their own datums show; compute it, do not assume zero. A missing minimum protrusion datum makes the bound "not run", never defaulted.

C. Two mounting modes, each checked on its own (G355, owner's words):
   - "body on the face": the part is lifted within its range until its mounting face bears on the face's inner surface; one washer and nut on top. Needs: the face is reachable within the range; pin tip through the board at that height at least the minimum (not run if missing); thread above the face's outer surface at least outer washer + nut; no collision at that height.
   - "two nuts": the part at a height in its range with a nut below the face and a washer and nut on top. Needs: gap (mounting face to face inner surface) at least the lower nut's thickness (add a lower washer only if a source says one is used; state what you assumed); thread above the face at least outer washer + nut; no collision at that height. Check at the seated height and at whatever other heights in the range the mode allows; report the range of heights at which the mode fits, if any.
   - Nut and washer datums come from the part's sources already in tools/cad/generated-parts.ts (Alpha nut 1.8 / washer 0.4 from the -10 drawing, Dailywell nut and washer). Whether a part ships with one nut or two is NOT stated by any source we hold: state that in the report as missing; do not assume a second nut exists or not.
   - Every height-dependent row stacks the contributors that set the height: Tayda side-hole position, jack axis height, board thickness, the part's seated-height tolerance, casting (audit W1 lists them), plus the jack float (A).
   - Per control the report states which modes fit, at which heights, with margins; a control for which no mode fits is a FAIL, holding its face line (and, where the cause is board height, the side lines 15-18) as the rules for board rows already do. Do not pick a mode for the owner.
   - Collisions on the board (jack pins J5/J9 into POT1/POT3 cases, etc.) are evaluated over each mode's heights: a collision at seated height is a real fail for the two-nuts mode at that height, not hidden by assuming the lift. Classify board-to-board rows honestly per the existing zRule logic, updated for ranges.

D. Audit items, each fixed or made visible:
   - W2 LED leads: the allowance must not cover the LED leads entering J2/J4 bodies. Model or measure the leads as built (protrusion past the board is not known: say so) and report the lead/pad region under the jack bodies as a counted row; remove the LEDs' exclusion from jack clearance pairs.
   - W3 wall clearance: a clearance row from every board-borne body and the board outline to the enclosure body (nearest point), limit at least 0, with face drilling, PCBWay outline, casting and part tolerances stacked.
   - W4 jack body to its wall: a row body-front to inner wall, limit at most 0 (the rear-mount ferrule must clamp the wall), tolerances stacked; it FAILS as measured. Remove the word "tensioned" where the jack does not bear on the wall. Correct the G352-derived "not a premise that fails" wording in code and report (those were the recorder's words, not the owner's).
   - U2 screw bosses: they are not modelled; the report must say so and list as NOT CHECKED the bodies within reach of the lid-screw positions (cite the spec's values; do not invent a boss size).
   - U3 unmodelled panel parts (footswitches, LED bezels, DC jack): "not run" collision rows naming what is missing, never silence.
   - U4, U5, U6: state each in the report as an assumption with its source (U4: R22 is an agent ruling the owner has not endorsed).
   - The spec's stale "Knobs are in the model" line: correct per G354.

E. Outputs. The build-state STEP, its one-solid simple twin and the renders/contact sheet are written for BOTH the original template and the proposed template, under clearly named paths; each control is shown at the height of a mode that fits (body on the face if it fits, else two nuts), or seated with the report saying no mode fits. The report names which file shows which drilling and which heights.

F. Drill decisions: keep R21 and the whole-re-run rule. Re-run `make soundsketch-enclosure PARTS=digikey PUBLISH=1`. Report how the counts and the template lines changed and why.

RULES (binding)
- Refuse, never default: a missing datum or tolerance makes a row "not run" naming it. No fallbacks or mock data outside tests.
- No fit workarounds (G355): no pose, allowance, rise, offset or substitution that makes a part fit that would not when assembled.
- You may not author acceptance criteria for your own artifact beyond what the owner and sources state: limits come from datasheets, published standards, or owner decisions.
- Tests beside the code (bun test), `bun run typecheck` clean, files 300-500 lines at most (split if needed), relative imports with .ts.
- Commit messages: plain, NO Claude/AI attribution of any kind (no Co-Authored-By, no session links, no "Generated with").
- Never use sed for writes; never put a # character inside a Bash heredoc or multi-line quoted argument (use the Write tool and git commit -F); prefer script files over complex one-liners; nohup for anything over 10 minutes; do not write auto-memory files; do not spawn subagents.
- Do not edit docs/known-gaps.md.
- Never name the private pedals repository or its paths.
- EVALUATING-DRAWINGS.md: never call any render better/best/good/clean/readable/legible; do not evaluate renders.
- Never type a control-character escape into a tool parameter.

REPORT
Use the Write tool to write your report to
/Users/orion/work/audio-circuits-work/guitar-ml/.superpowers/sdd/2026-12-20-soundsketch-enclosure-3d/g355-fix-report.md
covering: commits; what changed per item (A-F, W/U); per-control mode results with margins; old vs new counts; drill-template line changes; anything you could not do and why; any rule you had to interpret. Reply with only status (DONE / DONE_WITH_CONCERNS / BLOCKED), commits, a one-line test summary, and concerns.
