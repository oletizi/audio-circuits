Task 2 report (recorded by the controller from the implementer's hand-back messages; the implementer did not write this file)

Status: DONE, make check outcome pending at hand-back.
Commit: 3468d083 "h7 Seed bench board: junction footprints for wired controls and jacks", pushed.

Files: circuits/h7-seed-bench/junction-footprints.ts (JUNCTION_SPECS, 8 specs; JunctionFootprintSpec; junctionFootprint; writeJunctionLibrary; JUNCTION_FOOTPRINTS; WIRE_22AWG_CONDUCTOR_MM = 0.762). It reads the installed PinHeader_1x0N pads at generation time, puts each pin name on F.SilkS 1.3 mm right of its pad, the Value on F.SilkS above the row, and throws if a drill falls under conductor + 0.2 mm. 8 generated Junction_*.kicad_mod in circuits/h7-seed-bench/footprints.pretty. tests/circuits/h7-seed-bench-junction-footprints.test.ts (the plan's seven tests plus a spec/name test). docs/h7-seed-bench/decisions.md: CR-BENCH-JUNCTION-FOOTPRINTS, CR-BENCH-WIRE-HOLE.

RED: "Cannot find module '../../circuits/h7-seed-bench/junction-footprints.ts'". GREEN: 8 pass. Typecheck clean.
Full suite (first run): 4908 pass, 18 fail; 2 new failures caused by the change, both fixed:
1. bench isolation failed: the new test imported tests/kicad/footprint-library.ts, which imports the prototype library; now resolves the KiCad dir with defaultFootprintDir(KICAD_CLI).
2. footprint-name sweep read the test string "h7_seed_bench:Junction_" as a footprint name; assertion rewritten.
After the fix, affected files re-run: 24 pass, 0 fail. Full suite not re-run after the fix.
Prototype dirs: git diff --quiet 62f46517 HEAD exit 0.
Wire source: Quabbin datasheet 7535 rev 03 (revised 3/9/05), 22 AWG 7/30 conductor .030 in = 0.762 mm; 1.0 mm drill clears by 0.238 mm.
Render: Junction_1x04 PNG at scratchpad/bench-t2/svg/j4.png: four pads in a column, pad 1 square; GND NODE VREF BTN beside the pads; Value text across the top, wider than the courtyard.
Concerns: the Value text in the footprint is wider than the courtyard; no 3D model reference (recorded in decisions.md).
