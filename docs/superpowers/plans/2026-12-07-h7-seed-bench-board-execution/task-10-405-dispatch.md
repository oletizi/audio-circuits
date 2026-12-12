Diagnosis: why the bench board fails at the largest size (h7 Seed bench board plan, Task 10) - read this first.

CONTEXT. The outline search (owner decision G340, docs/known-gaps.md) runs the largest candidate first: 405 x 108 mm, seeds
1-4. All four failed, so what fails is not for want of room. The engine carries three committed patches (strap floor R29,
edge margin R31, oracle via floor R32). At 405 every part was seated (0 unseated) and heights, volumes, routed-survey,
engine-drc, isolated-copper, pour, faces, orientations and anchors pass. What still fails, in every seed:

- placement grade / policy, 40-42 errors: decap_distance 31-32 ("C.. is N mm from U.., the IC it decouples (limit
  10.00mm)"), zone_containment 8-9, edge_connector 1, zone_exclusive 0-1; legality budget figures oob_count 3 /
  5.192 mm (the 3 anchors J1, J2, J19 - check).
- routing: drc-routed 41-63 errors with 21-25 unconnected items; engine-connected fails; kept-parts 54-98 findings
  (e.g. "U8 pad 2 ... not joined by copper"); model-parity-drc the same report.
- schematic-parity "refused": 199 parity findings, each excused by model parity (parity-excused.txt).

Evidence: drafted/h7-seed-bench/h7-seed-bench/size-search/405x108/runs/<seed>/ - run.json, logs/ (place-seed.log,
placement-grade.log, final-grade.log, route.log, engine-check-connected.log, kept-parts.txt, parity-excused.txt),
final/, placement/. The scratchpad script
/private/tmp/claude-501/-Users-orion-work-audio-circuits-work-digital-pedal-platform/c729a991-f777-4832-b741-bdd4bc3b0883/scratchpad/edge-patch/summary.py
summarises a run dir (python3 -I summary.py <run dir>); measure.py there measures J19/J22-J37 courtyard-to-edge with
KiCad's python (/Applications/KiCad/KiCad.app/Contents/Frameworks/Python.framework/Versions/Current/bin/python3).
Earlier diagnoses of the same kind, for method: .superpowers/sdd/2026-12-07-h7-seed-bench-board/task-10-edge-report.md.

Approved criteria (read only): drafted/h7-seed-bench/h7-seed-bench/floorplan-intent.json, placement-rules.json,
placement-policy.json, route-fab-floor.txt, h7-seed-bench.kicad_dru, APPROVAL.md. The engine is under .tools/krt
(py_placer/, py_router/); tools/pcb/run-layout.ts and run-stage.ts build its argv; tools/pcb/run-checks.ts runs the checks.

QUESTIONS, each answered with evidence (file:line, measured figures from the run files; say what you measured and what
you inferred):
1. decap_distance: which capacitors, which ICs, how far, the same set every seed? Does the placer know the decap rule
   (does it try to seat a decoupling cap near its IC, and with what limit), and why does it miss at 405 mm with room to
   spare - zone assignment (the intent puts the cap and its IC in different zones?), the rule naming the wrong IC or pad,
   a fixed IC far from its zone, or the placer's objective? State each as "criterion A (file, value) vs mechanism B
   (file:line, value)" where it is a conflict.
2. zone_containment and zone_exclusive: which parts, which zones, why at 405 mm.
3. edge_connector 1: which part, measured distance, why.
4. Routing: why 21-25 connections stay unrouted on a board this roomy. Which nets (the same every seed?), and what the
   route log says for them (unroutable, blocked by what, a pad the router cannot reach, a net class or width rule, a
   pin under the Seed). Is kept-parts a separate failure or the same unrouted nets seen per pad?
5. schematic-parity "refused": is this check able to pass on this board at all (199 excused findings), or is it
   structurally refused for every run? If structural, what would make it pass and which file that touches.
6. For each failure: structural (would fail at any size) or size-dependent; and the list of options that would resolve
   it, each with exactly which file it changes - an approved criteria file (goes back to the owner), the engine (a
   committed patch), or this repository's tooling. Recommend nothing that edits a criterion; say which options touch no
   criterion.

DO NOT: edit, commit or push anything; start any layout or size search; edit the approved criteria, docs/known-gaps.md
or the box version (circuits/h7-seed-prototype, drafted/h7-seed-prototype, boards/h7-seed-prototype,
docs/h7-seed-prototype; NEVER touch drafted/h7-seed-prototype/h7-seed-prototype/h7-seed-prototype.kicad_pro). Do not
modify .tools/krt (run any python that imports engine modules with -B). Scratch experiments go in a directory you
create under the scratchpad path above; at most one placer or router process at a time. The .tools/krt git remote URL
contains a credential: never print, log or quote it (no `git remote -v` there).

CONSTRAINTS: No `#` inside Bash heredocs or multi-line quoted arguments (write files with the Write tool); no sed writes;
prefer script files over long one-liners. Never type a control-character escape into a tool parameter. No memory files.
Do not spawn subagents. Use they/them for the owner. Verify every claim against the files.

REPORT: Write the full report with the Write tool to
.superpowers/sdd/2026-12-07-h7-seed-bench-board/task-10-405-report.md and return only: for each failure, one line
"structural / size-dependent" with the cause, and the list of options with the files each touches.
