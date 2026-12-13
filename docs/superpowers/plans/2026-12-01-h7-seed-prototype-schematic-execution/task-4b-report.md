Task 4b report: project footprints for the RV16AF-41 pot and PJ-057AH DC jack

Status: DONE_WITH_CONCERNS (both drawings fetched, both footprints made; three concerns below for the controller)

Commit: 613a4ba8 "h7 Seed prototype: project footprints for the RV16AF-41 pot and PJ-057AH DC jack", pushed to feature/digital-pedal-platform. No AI attribution.

Drawings used

1. PJ-057AH. Same Sky (formerly CUI Devices) PJ-057AH data sheet, date 09/12/2024, revision 1.06 (p. 3 revision history: 1.06 "CUI Devices rebranded to Same Sky", 09/12/2024). URL https://www.cuidevices.com/product/resource/pj-057ah.pdf. Fetched with curl into its own scratch directory; text read with pdftotext, the vector drawing read by rendering p. 2 with pdftoppm (200 dpi, then a 400 dpi crop of the PCB layout).
   - p. 2 Recommended PCB Layout (Top View), measured from the front face along the peg axis: peg hole Ø2.10 +0.10/-0.00 at 3.00; pin 2 at 7.50; pin 1 at 13.75; pin 3 at 10.75 and 4.80 off the axis; "3-(3.0x0.8)" slots, pins 1 and 2 drawn long across the axis, pin 3 long along it (the drawn rectangles' aspect ratio is about 3.75, which is 3.0/0.8).
   - p. 2 side view: body 14.3±0.30 deep, peg Ø1.80±0.10; front view: body 9.00 wide, centred on the pin axis; terminals 2.40 wide; material table: terminal thickness 0.30-0.40.
   - p. 2 SCHEMATIC: 1 centre pin, 3 switch contact, 2 sleeve.
2. RV16AF-41. Taiwan Alpha Electronic Co., Ltd., "16mm Rotary Type, Metal Shaft Series" catalog, 6 pages, page 3, row RV16AF-41, PCB MOUNTING HOLE DETAIL plus the front and side views. URL https://static.rapidonline.com/pdf/571098_v1.pdf (Rapid Electronics' copy for their 571098, RV16AF-41-17K-B). The document prints NO document number and NO revision; its PDF metadata gives creation 2019-07-24. I cite that and say so rather than supply one. (A second candidate, https://cdn-blog.adafruit.com/uploads/2022/01/Taiwan-Alpha-16mm-pots-datasheet.pdf, downloaded as an image-only PDF; I did not use it.) Read by rendering p. 3 at 150 dpi, then 500 dpi crops.
   - PCB MOUNTING HOLE DETAIL: 3-Ø1.2 +0.2/-0 at 5, 5 pitch; pin row 16 from the shaft axis; Ø7.5 +0.2/-0 hole on the axis; Ø3 +0.2/-0 hole 7.8 from the axis on the same line, away from the pins.
   - Front view: body Ø17. Side view: body Ø16.5, depth 9.1, leads bent to run 10.7 + 5 back from the mounting face.
   - CIRCUIT diagram beside the detail: pins 1 2 3 left to right.

Footprints (circuits/h7-seed-prototype/footprints.pretty/, KiCad 10 format mirrored from the installed BarrelJack_CUI_PJ-063AH_Horizontal: version 20260206, generator_version "10.0", attr through_hole, the four properties, F.CrtYd at 0.05, F.Fab at 0.1, no silkscreen graphics). Each descr cites the document, date or revision, page and figures.

- h7_seed_prototype:BarrelJack_CUI_PJ-057AH_Horizontal. Origin on pad 1. Pad 1 rect (0,0), pad 2 oval (-6.25,0), both size 1.8 x 4.0, drill oval 0.8 x 3.0. Pad 3 oval (-3.0, 4.8), size 4.0 x 1.8, drill oval 3.0 x 0.8. NPTH Ø2.1 at (-10.75, 0). Fab: body rectangle x -13.75..0.55, y ±4.5. Courtyard x -14.25..1.4, y -5.0..6.2. Pad numbers match Connector:Barrel_Jack_Switch (1 centre, 2 sleeve, 3 switch, checked on disk) and Connector:Barrel_Jack's 1/2, which the full design's DC_JACK uses.
- h7_seed_prototype:Potentiometer_Alpha_RV16AF-41_Vertical. Origin on pad 1. Pads 1 (rect), 2, 3 at (0,0), (5,0), (10,0), 2.2 mm copper, drill 1.2. NPTH Ø7.5 at the axis (5,-16), NPTH Ø3 at (-2.8,-16). Fab: Ø17 circle at the axis. Courtyard x -4.8..14.0, y -25.0..1.6. Pad numbers match Device:R_Potentiometer's 1/2/3 and POTENTIOMETER_PIN_NUMBERS (ccw 1, wiper 2, cw 3).
- Not on either drawing, so chosen and stated in the descr and decisions.md: 0.5 mm copper ring around each hole, pad 1 square/rect, origin on pad 1, courtyard 0.5 mm outside body and pads. Drills are the drawings' nominal (lower) figures.
- Checked with kicad-cli: `kicad-cli fp export svg` plotted both, and `kicad-cli fp upgrade --force` on a scratch copy re-saved them with pad positions, sizes and drills unchanged (the only difference was the order KiCad wrote the two pot NPTH pads in).

Implementation

- lib/kicad/footprint-pads.ts: new exported type ProjectFootprintLibraries (nickname to .pretty dir) and footprintFilePath(fpid, footprintDir, projectLibraries = {}). footprintPadKinds and isThroughHole gain the same optional third parameter, so existing calls are unchanged. There is no search order: a nickname in the map resolves only from the map, any other only from the root, and a nickname in both throws ("... both installed ... and a project library ..."). A missing project directory or footprint throws naming it.
- circuits/h7-seed-prototype/footprint-library.ts (new): H7_SEED_PROTOTYPE_LIBRARY and PROJECT_FOOTPRINT_LIBRARIES = { h7_seed_prototype: <dir> }.
- tests/kicad/footprint-library.ts: resolveFootprintOnDisk(name, projectLibraries = PROJECT_FOOTPRINT_LIBRARIES) resolves a project nickname from its own directory only, throws on a nickname that is also installed, and throws (does not skip) when a mapped project directory is absent.
- tests/kicad/footprint-sweep.ts: arm 2 (any Library:Name literal) also collects literals whose library is a project nickname, so a mistyped project name in a call argument is swept and fails. The two existing exemptions (SYNTHETIC:, CONSTRUCTED_FOR_A_REFUSAL) are unchanged and not used.
- circuits/h7-seed-prototype/parts.ts: CONTROL_POT ({...RV16AF_41, footprint}) and DC_JACK ({ mpn: "PJ-057AH", footprint }) added to THT_PARTS (kinds potentiometer and connector, rulings CR-SEED-POT and CR-SEED-DC-JACK); both removed from OPEN_PART_CHOICES.
- docs/h7-seed-prototype/decisions.md: CR-SEED-OPEN-POT and CR-SEED-OPEN-DC-JACK replaced by CR-SEED-POT and CR-SEED-DC-JACK under Part choices, each labelled "Controller ruling (the owner may override)", with drawing, figures, where each came from, what was chosen beyond the drawing, and the layout concern below. CR-SEED-OPEN-ESD stays open.

Tests and TDD

- tests/kicad/footprint-pads.test.ts: 8 new cases (project map; pot 5 THT pads / 0 SMD; jack 4 THT / 0 SMD; resolution to the project file; project fpid without the map is an unknown library; unknown project footprint throws naming it; absent project directory throws naming it; a nickname in both places throws).
- tests/kicad/footprint-names.test.ts: 2 new tests (both project names swept and resolved; a mistyped project name is no-such-footprint and a mistyped nickname no-such-library, joined in code; an installed nickname in the project map throws).
- tests/circuits/h7-seed-prototype-parts.test.ts: THT check passes the project map; a new test that the pot and jack are in THT_PARTS on the project fpids with their rulings, not in OPEN_PART_CHOICES, and the OPEN headings gone from decisions.md.
- RED: footprint-pads.test.ts failed to load ("Cannot find module '../../circuits/h7-seed-prototype/footprint-library.ts'"); the two sweep tests failed (expected the project names in the sweep; the both-places resolve did not throw).
- GREEN: the three files, 84 pass, 0 fail.

Full checks (before the commit)

- bun run typecheck: clean.
- bun test: 3584 pass, 1 fail, 3585 tests across 334 files. The one failure is the known pre-existing tests/stripboard/temp-scratch.test.ts offender "schgen-trial/comparator-controls.test.ts: 1 unnamed site(s)"; my new mkdtemp site is named and removed and is not listed.
- verify.sh (PEDALS_REPO=/Users/orion/work/pedals-work/digital-pedal-platform): 17 PASS.

Files

- /Users/orion/work/audio-circuits-work/digital-pedal-platform/circuits/h7-seed-prototype/footprints.pretty/Potentiometer_Alpha_RV16AF-41_Vertical.kicad_mod (new)
- /Users/orion/work/audio-circuits-work/digital-pedal-platform/circuits/h7-seed-prototype/footprints.pretty/BarrelJack_CUI_PJ-057AH_Horizontal.kicad_mod (new)
- /Users/orion/work/audio-circuits-work/digital-pedal-platform/circuits/h7-seed-prototype/footprint-library.ts (new)
- /Users/orion/work/audio-circuits-work/digital-pedal-platform/lib/kicad/footprint-pads.ts
- /Users/orion/work/audio-circuits-work/digital-pedal-platform/circuits/h7-seed-prototype/parts.ts
- /Users/orion/work/audio-circuits-work/digital-pedal-platform/docs/h7-seed-prototype/decisions.md
- /Users/orion/work/audio-circuits-work/digital-pedal-platform/tests/kicad/footprint-pads.test.ts
- /Users/orion/work/audio-circuits-work/digital-pedal-platform/tests/kicad/footprint-names.test.ts
- /Users/orion/work/audio-circuits-work/digital-pedal-platform/tests/kicad/footprint-library.ts
- /Users/orion/work/audio-circuits-work/digital-pedal-platform/tests/kicad/footprint-sweep.ts
- /Users/orion/work/audio-circuits-work/digital-pedal-platform/tests/circuits/h7-seed-prototype-parts.test.ts
- Downloads (scratch, untracked): /private/tmp/claude-501/-Users-orion-work-audio-circuits-work-digital-pedal-platform/c729a991-f777-4832-b741-bdd4bc3b0883/scratchpad/dl-pj057ah/pj-057ah.pdf and /private/tmp/claude-501/-Users-orion-work-audio-circuits-work-digital-pedal-platform/c729a991-f777-4832-b741-bdd4bc3b0883/scratchpad/dl-rv16/571098_v1.pdf

Concerns

1. The RV16AF-41's Ø7.5 hole and the both-fits button land. The PCB MOUNTING HOLE DETAIL draws a Ø7.5 hole on the shaft axis (and a Ø3 hole 7.8 off it). The footprint carries both because the drawing does. But the spec puts the TC-6610 button land at every pot position, centred on that axis. SW_PUSH_6mm's pads sit 3.95 from that centre with 2 mm copper, and the hole reaches 3.75 (3.85 at +0.2), so the hole cuts the button's pads. Also, the side view and the full design (mechanical-and-controls.md:50, :251) put the board behind the pot body, 10.7 from the mounting face. There the two holes line up with the bushing and the anti-rotation tab, which seat on the panel, not the board, so the board may not need them. Plan 2 or the owner should rule whether to keep them. This is recorded in CR-SEED-POT.
2. Pot pin numbering is inferred. The hole detail numbers no hole. I numbered 1-2-3 left to right because the CIRCUIT diagram beside it draws them that way, and the detail is drawn from the same side as the front view (the Ø3 tab is on the left in both). A fitted part should confirm it (Plan 2 re-check). The pot drawing also carries no document number or revision.
3. population.ts not threaded. populationFindings and throughHoleFindings still call isThroughHole(fp, footprintDir) with no project map. Once the board model fits CONTROL_POT or DC_JACK, Task 10's through-hole check must pass PROJECT_FOOTPRINT_LIBRARIES through. Otherwise it throws "footprint library h7_seed_prototype not found", which is loud, not a false pass. population.ts was not in this task's file list, so I left it unchanged.

Fix round 1 (review: task-4b-review.md, one Important finding)

Commit: 14f6803d "h7 Seed prototype: RV16AF-41 footprint drops the panel holes (Task 4b fix round 1)", pushed.

Changes
- circuits/h7-seed-prototype/footprints.pretty/Potentiometer_Alpha_RV16AF-41_Vertical.kicad_mod: both np_thru_hole pads removed (the 7.5 hole on the axis and the 3 hole 7.8 from it). The courtyard's left edge moves from -4.8 to -4.0, because the 3 hole no longer sets it; the edge is now 0.5 outside the body circle. The descr still cites the detail and states that the 7.5 and 3 holes are not drawn and why: they are panel features for the bushing and the tab, and the side view bends the leads behind the body (controller ruling CR-SEED-POT).
- tests/kicad/footprint-pads.test.ts: the pot case now expects { tht: 3, smd: 0 } (was 5) and is renamed "three pins, all through-hole, and no panel holes".
- docs/h7-seed-prototype/decisions.md CR-SEED-POT: the "For the layout, recorded and not ruled here" hand-off is replaced by the controller ruling with its evidence: the catalog p. 3 side view, mechanical-and-controls.md:50 (board 10.7 below the panel) and :298 (button land on the pot axis), and the 3.75/3.85 against 3.95 pad overlap. The figures list now says the detail's two holes are not in the footprint.
- The concern 1 in the report above is resolved by this ruling. Concerns 2 (inferred pin order) and 3 (population.ts not passing the project map) still stand.

Covering tests and output
- Command: bun test tests/kicad/footprint-pads.test.ts tests/kicad/footprint-names.test.ts tests/circuits/h7-seed-prototype-parts.test.ts
  Output: 84 pass, 0 fail, Ran 84 tests across 3 files.
- Command: bun run typecheck. Output: tsc --noEmit, clean.
- kicad-cli fp export svg on footprints.pretty: both footprints plotted ("Done."). grep counts 0 np_thru_hole pads in the pot file.
