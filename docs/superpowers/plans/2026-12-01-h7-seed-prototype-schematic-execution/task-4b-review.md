### Spec Compliance

- ✅ Footprint files in `circuits/h7-seed-prototype/footprints.pretty/`, nickname `h7_seed_prototype`, fpids `h7_seed_prototype:<Name>` (parts.ts:430, :435).
- ✅ Every pad is through-hole: thru_hole pins and np_thru_hole pegs/holes in both .kicad_mod files. No smd pads.
- ✅ Each descr cites the document, its date or revision, the page and the figures (PJ-057AH .kicad_mod line 6; RV16AF-41 .kicad_mod line 6). The pot catalog prints no number or revision, and the descr and decisions.md say so instead of making one up.
- ✅ PJ-057AH figures match the drawing. I re-fetched https://www.cuidevices.com/product/resource/pj-057ah.pdf myself (p. 3 revision history: 1.06, 09/12/2024) and rendered p. 2, "Recommended PCB Layout Top View":
  - From the front face: pin 2 at 7.50, pin 1 at 13.75, peg Ø2.10 +0.10/-0.00 at 3.00, pin 3 at 10.75 and 4.80 off the axis, slots "3-(3.0x0.8)".
  - In the footprint, pad 1 is at (0,0) and pad 2 at (-6.25,0); 13.75 - 7.50 = 6.25. The peg is at -10.75 (13.75 - 3.00) and pad 3 at (-3.0, +4.8) (13.75 - 10.75).
  - Pin 3 is on the +y side. That is below the axis on the drawing's top view, as drawn. Front view: pin 3 is to the viewer's right, which agrees.
  - Slot directions are as drawn: pins 1 and 2 long across the axis (drill oval 0.8 x 3), pin 3 long along it (drill oval 3 x 0.8).
  - Fab outline is 14.3 x 9.00, centred on the pin axis, matching the front view.
- ✅ RV16AF-41 figures match the drawing. I re-fetched https://static.rapidonline.com/pdf/571098_v1.pdf (same sha256 as the implementer's copy) and rendered p. 3 at 450 dpi, row RV16AF-41, PCB MOUNTING HOLE DETAIL:
  - Drawing: "3-Ø1.2 +0.2/-0" at 5 / 5 pitch; pin row 16 from the axis; Ø7.5 +0.2/-0 on the axis; Ø3 +0.2/-0 7.8 to the LEFT of the axis on the axis's horizontal line.
  - Footprint: pads at (0,0), (5,0), (10,0) with drill 1.2; Ø7.5 at (5,-16); Ø3 at (-2.8,-16). All agree.
  - No mirroring is needed. The hole detail puts the Ø3 on the left, as the front view does (the anti-rotation tab 7.8 left of the axis). Both are seen from the shaft end, which is the side of a board behind the pot that the pot sits on, i.e. F side.
- ✅ Pad numbers agree with the rest of the design:
  - Jack: 1 centre, 2 sleeve, 3 switch, from the data sheet's SCHEMATIC. The full design's `DC_JACK` (`circuits/h7-platform/pedal-rulings.ts:51-55`) uses `Connector:Barrel_Jack` with pins `{"1": GND (centre), "2": VIN (sleeve)}`, and `Connector:Barrel_Jack_Switch` on disk numbers 1, 2, 3.
  - Pot: 1-2-3 matches `POTENTIOMETER_PIN_NUMBERS` (`pedal-parts.ts:177`, ccw 1, wiper 2, cw 3). ⚠️ The pot's order is inferred from the CIRCUIT diagram, because the hole detail numbers no hole. The implementer says so in the descr, in decisions.md and in report concern 2, and asks for a fitted-part check.
- ✅ The resolver (`lib/kicad/footprint-pads.ts:649-680`):
  - A nickname in the map resolves only from the map; any other only from the root.
  - Map plus installed throws "both".
  - A missing project dir or footprint throws naming it.
  - The old two-argument calls compile unchanged, because the third parameter is optional (`population.ts:342` still uses the two-argument form).
  - Tests cover all of these (`tests/kicad/footprint-pads.test.ts:960-1003` in the diff).
- ✅ The sweep: arm 2 now collects literals whose library is a project nickname (`footprint-sweep.ts`, the `Object.hasOwn` line). `resolveFootprintOnDisk` resolves from the project dir only and throws on a nickname in both places. The tests build negative controls in code: a mistyped footprint returns no-such-footprint and a mistyped nickname returns no-such-library (`footprint-names.test.ts`, the two new tests).
- ✅ parts.ts: CONTROL_POT and DC_JACK are in THT_PARTS and out of OPEN_PART_CHOICES. decisions.md: CR-SEED-POT and CR-SEED-DC-JACK are labelled "Controller ruling (the owner may override)", and the OPEN entries are removed.
- ✅ KiCad loads both files. I ran `kicad-cli fp upgrade --force` on a scratch copy once: exit 0. Re-saved pad positions, sizes and drills are identical to the committed ones (the pot's two NPTH pads came out in a different order only).
- ⚠️ Not re-run, as instructed: typecheck, the test suite and verify.sh. The implementer reports clean typecheck, one known failure, and 17 PASS.

### Strengths

- Every figure I checked against the drawings agrees, including the parts that are easy to get wrong: which side of the axis the jack's pin 3 sits on, which way the slots run, and which side the pot's Ø3 hole is on.
- The record is honest. It says the pot catalog has no document number or revision, that the pin order is inferred, and which copper and courtyard choices were not on the drawing.
- The resolver has no search order, which is what the brief asked for. The "both" refusal fires before any existence check, so it cannot be hidden by a missing directory.
- Report concern 3 (population.ts not passed the project map) fails loudly rather than giving a false pass, and is flagged for Task 10.

### Issues

**Critical:** none.

**Important:**

1. **The pot footprint carries two panel holes into the board, and the repository already says the board does not need them.** In `Potentiometer_Alpha_RV16AF-41_Vertical.kicad_mod`, the np_thru_hole pads are Ø7.5 at (5,-16) and Ø3 at (-2.8,-16).
   - The RV16AF-41 side view, which I read at 450 dpi, shows the leads leaving the body and bending BACKWARD, running 10.7 + 5 behind the mounting face. So the board sits behind the 9.1-deep body and nothing on the pot passes through it at the axis.
   - The Ø7.5 hole matches the M7 bushing and the Ø3 hole matches the tab 7.8 off the axis (front view). Both seat on the panel.
   - The full design built on this same drawing already records that arrangement: `docs/h7-platform/mechanical-and-controls.md:50` (the board 10.7 below the panel, the mounting face on the panel) and `:298` (the button's 6 x 6 land centred on the pot axis, inside the pot body).
   - As committed, the Ø7.5 NPTH cuts `SW_PUSH_6mm`'s pads at every control position. That breaks the spec's both-footprints-per-position decision for any consumer that places the footprint as it stands.
   - The implementer saw this and wrote it down (CR-SEED-POT, report concern 1), but handed it to "Plan 2 or the owner". The project's own rule is to check whether the repository already answers a question before passing it to the owner, and here it does.
   - **Fix:** a controller ruling, recorded in CR-SEED-POT, that the two holes are panel holes, citing the side view and mechanical-and-controls.md:50 and :298. Then remove the two NPTH pads (the footprint's pad count becomes 3, and the test at `footprint-pads.test.ts`, `tht: 5`, changes to match). Or rule explicitly to keep them and say how the button land coexists with them. Either way, decide it before Task 10 or any layout consumes the footprint.
   - Every figure in the file still agrees with the drawing. The issue is the ruling, not the transcription.

**Minor:**

1. A mistyped *nickname* written as a bare literal (not `footprint: "..."`) is not collected by sweep arm 2, because the sweep only collects literals whose library is installed or a project nickname. This was already true for installed libraries. Arm 1 still catches it in a declaration, and the test checks the nickname case only through `resolveFootprintOnDisk`, not through the sweep.
2. Shared test tooling (`tests/kicad/footprint-library.ts`, `footprint-sweep.ts`) imports one circuit's `PROJECT_FOOTPRINT_LIBRARIES` and uses it as the default. A second project library will need a repo-level registry rather than another circuit-specific import.
3. `projectLibraries[library]` in `footprintFilePath` is a plain record lookup. A nickname such as `constructor` would hit `Object.prototype`. The sweep uses `Object.hasOwn`, so this file should too for consistency. Unlikely to occur in practice.
4. The jack pdf's sha256 differs from the implementer's download (a6de... vs b4ea...). The content cited (rev 1.06, 09/12/2024, p. 2 figures) is identical, so it is probably a re-generated file. Noted only because the record cites no hash.

### Assessment

**Task quality: Needs fixes.**

The transcription is accurate. Every pad pitch, drill, row spacing and peg position I checked against both re-fetched drawings agrees. The resolver and the sweep do what the brief asked, and KiCad loads both files.

One item blocks approval: the Ø7.5 and Ø3 holes in the pot footprint. The drawing's side view and the full design's mechanical document both show these are panel holes, and left in, the Ø7.5 hole cuts the button land the spec requires at every control position. The implementer recorded the conflict but passed it on instead of resolving it from evidence the repository already holds. It needs a controller ruling, and a change to the footprint and its pad-count test if the ruling removes the holes, before anything consumes `CONTROL_POT`.
