### Task 9: The bench's intent, rules and policy, reviewed and owner-approved

**Files:**
- Create in `drafted/h7-seed-bench/h7-seed-bench/`: `floorplan-intent.json`, `placement-rules.json`, `placement-policy.json`, `route-fab-floor.txt`, `APPROVAL.md`, `renders/intent.png`.

**Who:** one agent drafts, a fresh agent reviews, and the owner approves. Neither of the first two is the Task 10 agent.

**Requirements on the draft** (the reviewer checks each):
- **Placement:** G332's industry-standard practice. Parts sit near the circuit they serve; decoupling within the engine's distance of each IC; the 2 mm finger spacing (G315).
- **Junction groups** are in edge zones near the circuit each serves, with their silkscreen readable from the board's front edge. Input and expression junctions are by the input stages; outputs by the output stages; MIDI by the MIDI parts; `9V` by the power entry; controls and footswitches by their series parts.
- **J19** (USB-C) is in an edge zone with its mouth at the edge (spec ruling 4).
- **Every fitted part** is on the top face. The codec path's blocks declare their side with a reason, by room (spec ruling 6).
- **Test pads** sit beside the stage they serve; the four ground loops are spread one per quadrant.
- **The envelope** is 108 mm on the side parallel to the Eurorack panel and at most 406.4 mm deep (G335, G336), declared in the intent with its reason (CR-BENCH-OUTLINE-SEARCH reads it). The intent says which board edge faces the panel.
- **The policy** states its own pass/fail predicate, and the fab floor is PCBWay's standard as the prototype's.
- **Copied flags.** The prototype's `--no-fix-drc-settings` flags (G327) are copied only if the reviewer and owner take them for this board.
- **Reasons:** every zone, rule and severity carries a one-line reason.

- [ ] **Step 1:** Draft. Run `make -C drafted/h7-seed-bench/h7-seed-bench pcb-resolve` and `pcb-grade` on the anchored, unplaced board. Expected: the grader runs and reports.
- [ ] **Step 2:** Independent review, written to the workspace; the drafter fixes; the reviewer re-reviews to no open finding.
- [ ] **Step 3:** Render outline, holes, the locked Seed pair with its three volumes, and the intent zones as `renders/intent.png`. This is the owner's first sight of the Seed pose (spec ruling 7). Send it alone with only: *"These are the zones the placer will work to on the bench board, with the Seed where it will sit. What is your verdict?"* Record the owner's words verbatim in `APPROVAL.md` with each file's sha256 (`tools/pcb/approval-record.ts` reads it). If the owner moves the Seed, Task 8's `seedPose` changes and this step repeats.
- [ ] **Step 4:** Full checks. Commit "h7 Seed bench board: intent, rules and policy, reviewed and owner-approved" and push.

