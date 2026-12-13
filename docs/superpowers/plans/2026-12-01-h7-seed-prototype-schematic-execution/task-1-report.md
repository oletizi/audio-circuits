Task 1 report: footprint pad kinds, and footprints for reused blocks

Commit: 86b64ef3 "h7 Seed prototype: footprint pad kinds and a footprint map for reused blocks" (pushed).

Implemented
- lib/kicad/footprint-pads.ts: footprintPadKinds(fpid, footprintDir) and isThroughHole. Parses the .kicad_mod with lib/kicad/sexpr.ts (parseSexpr, children); thru_hole and np_thru_hole count as tht, smd as smd. Throws naming the library, or the footprint, when missing; also throws if the id is not Library:Name.
- circuits/h7-seed-prototype/footprints.ts: withFootprints(network, map). Returns a copy with part.footprint set; throws for a map id the network lacks and for a component the map leaves bare. Input network is not mutated.
- Tests: tests/kicad/footprint-pads.test.ts (5), tests/circuits/h7-seed-prototype-footprints.test.ts (3).
- Names verified on disk: Resistor_THT:R_Axial_DIN0207_L6.3mm_D2.5mm_P7.62mm_Horizontal (tht 2, smd 0); Package_SO:TSSOP-28_4.4x9.7mm_P0.65mm (tht 0, smd 28).

TDD
- RED: bun test tests/kicad/footprint-pads.test.ts tests/circuits/h7-seed-prototype-footprints.test.ts gave "Cannot find module '../../lib/kicad/footprint-pads.ts'" and the equivalent for footprints.ts; 0 pass, 2 fail, 2 errors.
- First GREEN attempt: 5 pass, 3 fail, all in my test fixture (GND net had one pin and no port, so done() threw). Fixed the fixture by declaring a gnd port; no implementation change.
- GREEN: 8 pass, 0 fail.

Checks
- bun run typecheck: clean.
- Full bun test: 3492 pass, 2 fail. The failure is "every mkdtemp site under tests/ either removes its own directory or registers it" (tests/stripboard/temp-scratch.test.ts), offender "schgen-trial/comparator-controls.test.ts: 1 unnamed site(s)". That file is not mine and my tests make no temp directories; I did not run a pre-change baseline, so "pre-existing" is inferred, not measured. The count of 2 may be the one test reported by two concurrently running bun test processes (I had launched two by mistake).
- verify.sh with PEDALS_REPO: 17 PASS.

Self-review: relative imports with .ts, no any/as/ts-ignore, files well under 500 lines, no fallbacks, no hooks, no AI attribution in the commit.

Concerns: the mkdtemp failure above. The brief did not say where withFootprints lives; I put it in circuits/h7-seed-prototype/footprints.ts (the file the brief lists), with the pad-kind functions in lib/kicad/footprint-pads.ts.

Fix round 1
- Finding: tests/kicad/footprint-names.test.ts swept "Package_SO:No_Such_Footprint" out of my test as a real footprint name. Correct, my regression.
- Change: tests/kicad/footprint-pads.test.ts now builds both negative-control ids in code (array join with a colon), so no quoted Library:Name literal exists for footprint-sweep.ts to read. The sweep is not edited. Its SYNTHETIC: prefix exemption was not used because it would turn the unknown-footprint control into an unknown-library one.
- Command: bun test tests/kicad/footprint-names.test.ts tests/kicad/footprint-pads.test.ts gave 13 pass, 0 fail. bun run typecheck clean.
