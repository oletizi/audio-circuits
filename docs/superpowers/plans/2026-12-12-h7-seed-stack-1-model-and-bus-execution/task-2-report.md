Task 2 report: panel-mount substitutions

Status: DONE_WITH_CONCERNS

Commit: 8d7f222d "h7 Seed stack plan 1 Task 2: panel-mount substitutions" (pushed to feature/digital-pedal-platform).
Guard `git diff --quiet 1d87b315 HEAD -- circuits/h7-seed-bench drafted/h7-seed-bench circuits/h7-seed-prototype drafted/h7-seed-prototype` exited 0 before the commit.

Files

- circuits/h7-seed-stack/panel-parts.ts (new): PanelSubstitution, PANEL_SUBSTITUTIONS, AlreadyPanelMount, ALREADY_PANEL_MOUNT, applySubstitutions, substitutionsFor(fits)
- circuits/h7-seed-stack/footprints.ts (new): the four project footprints as cited figures, footprintText, writer (`bun circuits/h7-seed-stack/footprints.ts`)
- circuits/h7-seed-stack/footprint-library.ts (new): nickname h7_seed_stack
- circuits/h7-seed-stack/footprints.pretty/ (new): 4 .kicad_mod, generated; `kicad-cli fp export svg` loads all four
- circuits/h7-seed-stack/stack.ts: h7SeedStack = applySubstitutions(withoutJunctions(benchRig(fits)), substitutionsFor(fits))
- tests/circuits/h7-seed-stack-panel-parts.test.ts (new)
- tests/kicad/footprint-library.ts: h7_seed_stack added to the shared project-library registry (the repo-wide footprint-name sweep needs it)
- docs/h7-seed-stack/decisions.md: CR-STACK-PANEL-PARTS, one subsection per substitution and per kept part, plus the open items

Substitution table

| Bench MPN | Chosen MPN | Footprint | Symbol | Pins to pads | Data sheet and pages |
| --- | --- | --- | --- | --- | --- |
| NMJ6HCD2 (audio and expression jacks) | Amphenol ACJS-MV-5 | h7_seed_stack:Jack_6.35mm_Amphenol_ACJS-MV-5_Vertical (project) | Connector_Audio:AudioJack3_SwitchTR | S 1, TN 2, T 3, R 4, RN 5 | Amphenol Australia Entertainment Interconnect Catalogue (Jacks Technical Data Rev 7 - 04/2023, p. 137), p. 132 part and drawing, p. 133 cut-out 9.5, p. 134 schematic, p. 135 PCB footprint |
| PJ-057AH (DC) | Same Sky PJ-064A | h7_seed_stack:BarrelJack_SameSky_PJ-064A_Vertical (project) | Connector:Barrel_Jack_Switch | 1 1, 2 2, 3 3 | Same Sky PJ-064X, 09/12/2024 rev 1.05, p. 1 features and key, p. 2 drawing, PCB layout and schematic |
| SJ1-3523N (MIDI) | Amphenol ACJS-MV35-3 | h7_seed_stack:Jack_3.5mm_Amphenol_ACJS-MV35-3_Vertical (project) | Connector_Audio:AudioJack3 | S 1, T 3, R 4 | Same catalogue, p. 129 part, M6 x 0.5 nut, p. 133 cut-out, p. 134 schematic, p. 135 footprint |
| USB4085-GF-A (panel USB-C) | GCT USB4115-03-C | Connector_USB:USB_C_Receptacle_GCT_USB4115-03-C (KiCad, on disk) | Connector:USB_C_Receptacle_USB2.0_16P | one to one, A1/A4-A9/A12/B1/B4-B9/B12/SH | GCT drawing USB4115 rev B8 (17/12/25), p. 1 vertical SMT H 9.30, p. 2 pin table, layout, panel mating view |
| TC-6610-17-100G (control button fit) | NKK MB2011SS1G03 | h7_seed_stack:SW_NKK_MB2011_StraightPC (project) | Switch:SW_Push | 1 to 2 (COM), 2 to 1 (pressed) | NKK Series MB2000 catalogue (05/07/21), C74 ordering, C75 circuits, C76 S1 bushing, C77 03 terminals, C78 dimensions |
| B3F-1000 (footswitches) | NKK MB2011SS1G03 | same | Switch:SW_Push | same | same |

Kept (ALREADY_PANEL_MOUNT): PTV09A-6 B10K (Bourns PTV09 REV. 01/25 p. 3, rear mount with M9 x 0.75 bushing; the fetched copy has the same sha256 as the owner's, 411cdb6a...28558; footprint read from the box version's library h7_seed_prototype, not copied) and WP7113ID (Kingbright DSAF0012 V.14A p. 1, leads 27 min; LED_THT:LED_D5.0mm).

What each one differs from in the final pedal is in each entry's differsFromPedal and in decisions.md.

Interface deviation: PanelSubstitution has one more field than the brief, `pads` (model pin to footprint pad). Without it the test "has a pad for every pin the part uses" has nothing to check. AlreadyPanelMount is { mpn, footprint, source, mount }.

substitutionsFor(fits): the button-fit entry (TC-6610) is in the circuit only when some position takes the button fit. applySubstitutions refuses an MPN that is not in the network, so the table is narrowed by the fits, by that one named rule. The narrowing does not look at what the network contains.

Tests

- RED: the new test file failed at load (`Cannot find module .../h7-seed-stack/footprint-library.ts`). After the implementation and before the footprint files were generated, the two footprint tests failed (`footprint library "h7_seed_stack" not found`, `ENOENT ... footprints.pretty`). Honest note: I wrote panel-parts.ts before running the test a second time, so the table tests show RED only as the module-missing failure, not one assertion at a time.
- GREEN: tests/circuits/h7-seed-stack-panel-parts.test.ts and h7-seed-stack.test.ts, 12 pass, 0 fail (3027 expects). tests/kicad/ plus the stack tests: 328 pass, 0 fail. `bun run typecheck` clean.
- The footprint-name sweep first failed on my own test, which had the literal "Connector:USB_C" in it. The test now compares the library and the name separately.
- Full suite (`bun test --timeout 60000`): see the result line at the end of this report.

Concerns (DONE_WITH_CONCERNS)

1. The parts' depths behind the panel differ: jack body 24, button case 21.0 (adjustable on its 8.5 bushing), DC body 10.40 behind its flange, USB-C 9.30 tall with the panel at least 6.55 above the board, pot front face 8.4 (fixed), lamp leads up to 27. One board-to-panel distance cannot seat them all. This is recorded as open for the controls-board layout. A part may be re-chosen for depth there.
2. PJ-064A: the p. 2 schematic and the material table put the centre pin on terminal 1. The side view labels the axis terminal 2. The pin map follows the schematic. Check continuity before first power. If it is wrong, the 9 V input is reversed; the series Schottky blocks that.
3. USB-C: no through-hole vertical USB-C receptacle was found. The USB4115 has SMT tails at 0.5 mm pitch and no nut, and it is a USB 3.2 part. Its eight SuperSpeed pads are on no net, and the board check will name them. The owner should decide this one.
4. MB2011: terminal 3 (closed at rest) is on no net, so the board check will name its pad. I did not check orderability: distributor sites refused automated fetches, and Octopart lists the solder-lug variant as obsolete.
5. The ACJS-MV-5 symbol (AudioJack3_SwitchTR) has no SN pin, but the model part does. SN is on no net in every fit.
6. The Amphenol and NKK footprints were read from catalogue drawings as images. The Amphenol hole positions were cross-checked against the drawing's diagonal symmetry. I assumed "connector side of PCB" is KiCad's top view.
7. Some sources could not be fetched: Switchcraft (Incapsula block), Mouser and Digi-Key data sheet links (403 or HTML). No part was chosen from those makers. No dimension was written from memory.

Full-suite result: 5204 pass, 16 skip (the paused box checks), 0 fail; Ran 5220 tests across 475 files (`bun test --timeout 60000`, at 8d7f222d).

Fix round 1 (controller rulings on concerns 2 and 3)

Commit: 1dd97ba8 "h7 Seed stack Task 2 fix: DC jack settled, USB-C through a bulkhead" (pushed). The guard exited 0 (it runs inside the commit script, before the commit).

Concern 2, the DC jack centre pin: SETTLED by choosing another part.
- I looked for a document to settle the PJ-064A. Its data sheet (rev 1.05 p. 2), read again at 400 dpi, still contradicts itself: the schematic puts the centre pin on 1, and the side view labels the terminal on the axis, which carries the centre pin's tail, 2. Same Sky's "PCB Footprint" and "3D Model" links for it go to third-party CAD (SnapMagic, SamacSys embeds), not to a maker document. Nothing settled it, so it was dropped.
- New part: Same Sky PJ-011A, vertical, M13 x 1.0 threaded panel mount with nut, 2.0 mm centre pin, 24 V 5.0 A. Data sheet date 08/10/2026, rev 1.09, sha256 4df83963...2a6c. On p. 2, four independent things agree that 1 is the centre pin and 2 the sleeve spring:
  - the schematic;
  - the section view (the centre pin runs to the tab on the axis, the spring to the bottom flat tab);
  - the PCB layout's numbers on those two slots;
  - the material table (terminal 2 is the thin phosphor-bronze part, t 0.2).
- Footprint `h7_seed_stack:BarrelJack_SameSky_PJ-011A_Vertical`, drawn from the layout. The layout is a BOTTOM view, so x is mirrored into KiCad's top view. KiCad loads it (`kicad-cli fp export svg`, 4 of 4 plotted).
- The PJ-064A footprint file is deleted (supersede means delete).

Concern 3, USB-C: REPLACED by a bulkhead.
- The panel part is a Neutrik NAUSBC-5G-FL10: a D-shape USB-C socket screwed to the panel, with a 10 cm fly-lead ending in a USB-C plug.
- That plug goes into the bench's through-hole USB4085-GF-A, which stays on the controls board unchanged. The model is therefore unchanged: D+, D-, CC1, CC2 with their pull-downs, VBUS, shield and GND, as the bench has them. It is a form change: function kept (decision 4), hand-building kept (goal 5).
- Source: Neutrik NAUSBC-5G data sheet (13.12.2026) pp. 1-2, and 2D drawing 20006447 (flange 26 x 31, panel cut-out at least 24, two screw holes of at least 3.2 at 19 x 24, body 29.4 deep).
- The board part is not a substitution, so it is recorded in a new list, `PANEL_FEEDTHROUGHS` (benchMpn, mpn, source, differsFromPedal, wiring). The coverage test counts that list.
- CC and VBUS, as the ruling asks: the bulkhead's data sheet and drawing do NOT state how CC1, CC2 (VCONN), SBU or the shield are carried, nor whether the lead is e-marked. The circuit is not changed: the pull-downs stay on the board. decisions.md records the gap and the check that settles it: measure from the panel socket's A5 and B5 to ground in both orientations of the lead's plug, then plug a host in both ways.
- The USB4115-03-C entry is deleted. The script confirms its footprint is not through-hole (`USB4115-03-C through-hole: false`).

New tests:
- "a feedthrough's board part stays on the board unchanged, through-hole, its footprint on disk";
- every PANEL_SUBSTITUTIONS footprint must be through-hole (goal 5);
- the coverage test now includes PANEL_FEEDTHROUGHS.

Evidence:
- RED, after the edits and before regenerating the footprints: `bun test tests/circuits/h7-seed-stack-panel-parts.test.ts` gave 7 pass, 2 fail (`footprint "BarrelJack_SameSky_PJ-011A_Vertical" not found in library "h7_seed_stack"`, and the committed-footprints comparison).
- GREEN: `bun test tests/circuits/h7-seed-stack*.test.ts tests/kicad/` gave 329 pass, 0 fail, `Ran 329 tests across 23 files`. `bun run typecheck` is clean (`tsc --noEmit`, no output). The control-byte count over the changed files is 0.
- docs/h7-seed-stack/decisions.md: the DC and USB-C entries are rewritten; each names what it supersedes and why, and the depth paragraph is updated.

What remains open: concern 3's CC carriage through the Neutrik lead is undocumented by the maker, and is settled by the measurement above on the first board. Concerns 1 and 4-6 are as ruled (1 deferred to layout; 4-6 noted).

Review fix round 1 (task-2-review.md and the controller's three items)

Commit: fd223b0a "h7 Seed stack Task 2 fix round 1: kept parts get footprints" (pushed). The guard exited 0 (it runs inside the commit script, before the commit).

1. The pots now carry footprints.
- `AlreadyPanelMount` gains `pads`. New `applyKeptForms(network, kept)` gives each kept part its footprint and pads and leaves the MPN and symbol alone. It refuses an empty source or mount, an MPN not in the network, a duplicate, or a used pin with no pad. New `keptFor(fits)` drops the pot entry when no position takes the pot fit, the mirror of `substitutionsFor`.
- `h7SeedStack` = `applyKeptForms(applySubstitutions(withoutJunctions(benchRig(fits)), substitutionsFor(fits)), keptFor(fits))`.
- Pads: pot ccw 1, wiper 2, cw 3, from `POTENTIOMETER_PIN_NUMBERS` (imported). LED cathode 1, anode 2: KiCad's Device:LED, read on disk, is K 1, A 2, and LED_D5.0mm's square pad is 1.
- New tests:
  - "every component of the stack has a footprint that resolves on disk, for every fit, from no box-version library" (all 64 fits; no fpid may start with h7_seed_prototype; resolved against KiCad plus the stack's and the bench's libraries only);
  - "a kept panel part carries its recorded footprint and pads in the stack, a pad for every pin it uses";
  - negative controls on `applyKeptForms` (empty source, MPN not in the network, missing cathode pad).
- The test file no longer imports the box version's library.

2. The PTV09A-6 footprint is copied byte for byte.
- Copied to circuits/h7-seed-stack/footprints.pretty/Potentiometer_Bourns_PTV09A-6_Single_Vertical.kicad_mod. The source and the copy both hash 99e786f5c02f355c886402f35dec446973fb6b055f0cda8e84234443f14dc8ab (source as of 1b41307e). `COPIED_FOOTPRINTS` in footprints.ts records it, and the committed-footprints test now checks the copy's sha256 without reading the box library.
- The entry now points at h7_seed_stack:Potentiometer_Bourns_PTV09A-6_Single_Vertical.
- Threaded bushing and nut, cited from Bourns PTV09 REV. 01/25:
  - p. 3, PTV09A-6 "Horizontal/Rear Mount w/Metal Threaded Bushing", M9 x 0.75;
  - p. 3, Mounting Hardware: hex nut 11.0 across flats, 2.0 thick; washer 15.0 OD, 0.4 thick;
  - p. 1, Hardware: "One flat washer and one hex nut supplied with bushing version".
  The part is kept.
- Not done, and recorded in decisions.md for the controls-board task: `MECHANICAL_PADS` in lib/kicad/footprint-pads.ts excuses the lug slots "MP" only for the box version's fpid, and tests/kicad/footprint-pads.test.ts pins that table to exactly one entry. I added the stack fpid, saw the pin, and reverted rather than widen a pinned table outside this task's files. The board check will name the stack copy's MP pads until that entry is added.

3. Minor items.
- PJ-011A: the footprint descr and decisions.md now say the origin is the M13 thread axis (the housing's centre, where the panel hole is drilled). They record that p. 2's front view puts the plug opening and pin 2.00 +-0.15 off it, away from the housing's flat, read as (0, -2.00). The footprint file was regenerated (descr only).
- The button and pot MPNs are imported from the bench parts (`BUTTON_KEPT`, `CONTROL_POT` from circuits/h7-seed-bench/parts.ts), through `requireMpn`, which refuses a spec with no MPN. This covers both the TC-6610 substitution's benchMpn and `BUTTON_FIT_MPN`.
- Also from the review's minor 2: the PJ-011A hash is now stated to be of the copy fetched for this task, and the Neutrik citation no longer calls the page's generation stamp a date.
- Not addressed: the review's minor 4 (tuple and stroke helper in footprints.ts). It was not in the controller's list.

Evidence:
- RED, after the new tests and COPIED_FOOTPRINTS and before the panel-parts change: `bun test tests/circuits/h7-seed-stack-panel-parts.test.ts` gave 8 pass, 3 fail. The "every component ... has a footprint" failure listed exactly panel_rv_pos1 .. panel_rv_pos6 (Received + 8 lines); the other two failures were `footprint library "h7_seed_prototype" not found`.
- GREEN: `bun test tests/circuits/h7-seed-stack*.test.ts` gave 16 pass, 0 fail, `Ran 16 tests across 2 files`. `bun test tests/kicad/` gave 316 pass, 0 fail (the footprint-name sweep resolves the new h7_seed_stack name). `bun run typecheck` is clean (`tsc --noEmit`). The control-byte count is 0.
