Task 4b re-review 1 (613a4ba8..14f6803d): ADDRESSED

- Both np_thru_hole pads are gone: circuits/h7-seed-prototype/footprints.pretty/Potentiometer_Alpha_RV16AF-41_Vertical.kicad_mod:98-130 now holds the Fab circle and pads 1-3 only.
- Pads unchanged: 1 rect (0,0), 2 circle (5,0), 3 circle (10,0), each 2.2 size, drill 1.2 (lines 109-128).
- Courtyard x -4..14, y -25..1.6 (lines 58-96). Body circle (5,-16) r 8.5 spans x -3.5..13.5, y -24.5..-7.5. Pads span x -1.1..11.1, y -1.1..1.1. All enclosed, 0.5 margin. The left edge moved from -4.8 to -4 to match, as the Ø3 hole is no longer there.
- tests/kicad/footprint-pads.test.ts:~48-52 expects tht 3, smd 0. Run once: 13 pass, 0 fail.
- docs/h7-seed-prototype/decisions.md CR-SEED-POT: the "Plan 2 or the owner" hand-off is replaced by a ruling that cites the catalog side view, mechanical-and-controls.md:50 and :298, and the button pad geometry (3.95 from the axis against a 3.85 hole reach).
- No new Critical or Important breakage in the fix diff.
- Minor: the ruling's evidence is the controller's reading of the side view and the platform doc. I did not re-open the catalog PDF.
