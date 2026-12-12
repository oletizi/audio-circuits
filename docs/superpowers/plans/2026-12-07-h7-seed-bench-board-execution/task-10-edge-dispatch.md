Diagnosis: findings that do not change with board size (h7 Seed bench board plan, Task 10) - read this first.

CONTEXT. The size search (tools/pcb/size-search-cli.ts, running detached as pid 36342 - DO NOT stop it, do not touch
its directories except to read) runs the layout at each candidate outline 150x108, 155x108, ... 405x108, four seeds each.
All eight runs so far (150x108 and 155x108, seeds 1-4) fail. Most failure figures shrink with size (zone_containment 76 ->
55, decap_distance varies), but two do not, in every one of the eight runs:

- 16 policy findings `edge_connector`: "J22 .. J37 is an edge part seated 2.00mm from the nearest edge with no overhang
  (seat tolerance 1.50mm) -- the mating face cannot reach the edge". Always exactly 2.00 mm, all 16 junction groups.
- 2 `legality` findings: "parts leaving the board outline: 38.000 exceeds the declared budget 3.000" and "total off-board
  overhang (mm): 2641.717 exceeds the declared budget 5.300" (the 38 and 2641.7 vary a little by run).

Evidence: drafted/h7-seed-bench/h7-seed-bench/size-search/<size>/runs/<seed>/ - run.json, logs/ (place-seed.log,
placement-grade.log, final-grade.log), final/policy-grade/grade.log, final/grade/findings.json, placement/.
The scratchpad script /private/tmp/claude-501/-Users-orion-work-audio-circuits-work-digital-pedal-platform/c729a991-f777-4832-b741-bdd4bc3b0883/scratchpad/trend.py
tabulates them (python3 -I trend.py drafted/h7-seed-bench/h7-seed-bench/size-search).

Approved criteria (read only): drafted/h7-seed-bench/h7-seed-bench/floorplan-intent.json (edge_connectors: courtyard
between 0.5 and 1.5 mm from the named edge), placement-rules.json (edge_zones, separation.part_to_part 2 mm, G315),
placement-policy.json (place.required --clearance 2.0; --board-edge-clearance forbidden; the grade's legality budgets).
The placer is the pinned engine under .tools/krt (py_placer/place_seed.py and what it calls); tools/pcb/run-layout.ts and
run-stage.ts build its argv (build/krt/invocations.json records it).

QUESTIONS, answered with evidence (file:line, measured figures from the run files, a scratch experiment if needed):
1. Why are J22-J37 always at exactly 2.00 mm from the edge? Is it the placer's --clearance 2.0 (G315) applied as a
   courtyard-to-board-edge gap, contradicting the intent's 0.5-1.5 mm band? Or something else (edge clearance knob, the
   seat computation, the grade measuring something other than the courtyard)? Measure a junction's courtyard-to-edge
   distance on a placed board yourself with pcbnew, and say what the grade measures.
2. Which 38 parts leave the outline, by how much, and why? Are they placed off-board by the seeder (parts it could not
   fit, left parked), and does that count fall with size? Is it the same set of parts every run?
3. For each: would a larger board ever clear it (yes/no, with the reason)? If not, which file/flag/rule is in conflict,
   stated as "criterion A (file, value) vs mechanism B (file:line, value)". The box version (boards/h7-seed-prototype,
   drafted/h7-seed-prototype) ran the same placer with edge connectors: read (only) how its runs fared on edge_connector
   and whether its policy differed, and say what is different on the bench.
4. List the options that would resolve each structural conflict, and for each, exactly which approved file it changes
   (an approved file changed goes back to the owner) or which non-criteria code it changes. Recommend nothing that edits a
   criterion; you may say which options touch no criterion.

DO NOT: edit, commit or push anything in the repository; stop or restart the search; edit the approved criteria
(floorplan-intent.json, placement-rules.json, placement-policy.json, route-fab-floor.txt, h7-seed-bench.kicad_dru,
APPROVAL.md), docs/known-gaps.md, or the box version (circuits/h7-seed-prototype, drafted/h7-seed-prototype,
boards/h7-seed-prototype, docs/h7-seed-prototype; NEVER touch drafted/h7-seed-prototype/h7-seed-prototype/h7-seed-prototype.kicad_pro).
Scratch experiments go in a directory you create under the scratchpad path above. Do not run more than one placer at a
time (four search seeds already use the CPU). The .tools/krt git remote URL contains a credential: never print, log or
quote it (do not run git remote -v there).

CONSTRAINTS: No `#` inside Bash heredocs or multi-line quoted arguments (write files with the Write tool); no sed writes;
prefer script files over long one-liners. Never type a control-character escape into a tool parameter. No memory files.
Do not spawn subagents. Use they/them for the owner. Verify every claim you report against the files; say which you
measured and which you inferred.

REPORT: Write the full report with the Write tool to
.superpowers/sdd/2026-12-07-h7-seed-bench-board/task-10-edge-report.md and return only: for each of the two findings,
one line "structural / size-dependent" with the cause, and the list of options with the files each touches.
