Footprint facts and renders for an owner question (h7 Seed bench board plan, Task 10, controller ruling R30) - read first.

THE FINDING. KiCad DRC on the committed, unplaced bench board drafted/h7-seed-bench/h7-seed-bench/h7-seed-bench.kicad_pcb
reports 50 clearance and 32 annular_width errors (and 14 hole_to_hole warnings), ALL inside single footprints:
- J19, the USB-C receptacle: 28 clearance, 20 annular, 14 hole-to-hole;
- Q1, Q3, Q4, Q5, TO-92: 4 clearance and 3 annular each;
- U15, VSSOP-8: 6 clearance.
The pad gaps are about 0.22 mm against the board's 0.25 mm copper clearance; the rings are about 0.15 mm against the board's
0.2 mm minimum annular width. docs/standards/pcbway-fab-rules.md (read it) gives PCBWay's published figures (clearance 0.1 mm
standard tier; component-hole annular ring 0.254 mm, advanced normal process), the project's adopted floors (clearance
>= 0.15 mm) and the project values (clearance 0.25 mm). So no candidate layout can pass DRC until the owner decides. The
owner is not an electrical engineer.

YOUR JOB: establish the facts and make the drawings the owner will look at. You decide nothing and recommend nothing.
1. Measure, for each of the five parts: footprint name (as on the board), MPN and data sheet if the model or footprint
   cites one, which nets its too-close pads carry, the actual smallest pad gap and ring (from the footprint file, verified
   against the DRC report: run `kicad-cli pcb drc` with --severity-all --format json into your scratch dir), and whether the
   part's own data sheet's recommended land pattern allows larger rings or gaps.
2. Options, each verified on disk (KiCad's installed footprint libraries; a footprint name is checkable - never write one
   from memory): (i) an alternative footprint in the installed KiCad libraries for the same part with pads that meet the
   0.25 / 0.2 (and 0.254 component-ring) figures - e.g. a wide TO-92 variant - with its pin spacing and what changes on the
   bench (does the part still fit; does the model or a schematic page change, which would need a new owner verdict on that
   page); (ii) a DRC rule letting pads inside ONE part sit as close as a stated figure (the project's adopted floor 0.15 mm),
   with the exact .kicad_dru text it would take; (iii) for rings, what PCBWay's figures say about 0.15 mm component rings.
   State for each option exactly which approved file or page it changes. Do not apply any option.
3. Renders, for the owner's phone: one PNG per part (five, or group the four transistors into one), a close-up of the
   footprint's copper with the too-close gaps and thin rings marked and labelled in mm, plain words, readable on a phone,
   at most 8000 px on the long side. Use kicad-cli exports of the committed board (pcb export svg/png per layer, or
   footprint export) plus annotation in a script (magick is installed). Put them under
   docs/h7-seed-bench/footprint-question/ with the script that makes them. Also one overview PNG showing where the five
   parts are on the board.

DO NOT: edit any footprint, the model, a schematic page, net classes, the approved criteria (floorplan-intent.json,
placement-rules.json, placement-policy.json, route-fab-floor.txt, h7-seed-bench.kicad_dru, APPROVAL.md), docs/known-gaps.md,
or the box version (circuits/h7-seed-prototype, drafted/h7-seed-prototype, boards/h7-seed-prototype, docs/h7-seed-prototype;
NEVER touch drafted/h7-seed-prototype/h7-seed-prototype/h7-seed-prototype.kicad_pro). Another agent is patching the routing
engine under .tools/krt and tools/krt at the same time; do not touch those. Do not run the size search.

DRAWING RULES (EVALUATING-DRAWINGS.md binds; read its section 2): you do not judge your renders. Never call a drawing better,
best, good, clean, readable or legible. In your report, list the render paths FIRST, before anything else, then the facts.

CONSTRAINTS: Commit the renders, their script and a facts file (docs/h7-seed-bench/footprint-question/FACTS.md) and push,
with explicit paths (`git commit -F <msgfile> -- <paths>`); no git hooks, never --no-verify; no AI attribution in commits.
TypeScript if you write any: no any, no `as` casts, relative .ts imports, under 500 lines. No `#` inside Bash heredocs or
multi-line quoted arguments (write files with the Write tool); no sed writes; prefer script files. Never type a
control-character escape into a tool parameter. No memory files. Do not spawn subagents. Use they/them for the owner.

REPORT: Write the full report with the Write tool to
.superpowers/sdd/2026-12-07-h7-seed-bench-board/task-10-footprints-report.md (render paths first) and return only the render
paths, commits, and a five-line summary of the facts per part.
