Task 3 re-review 1 (f7d48d9f..dbe9f1ba)

1. Important (pad nets and wiring tables): ADDRESSED.
   - tests/circuits/h7-seed-bench-wiring.test.ts holds PAD_NETS (16 junctions, pad order, compared as JSON) and WIRING (every item's part id and pin-to-pad map). Neither derives from JUNCTIONS or OFF_BOARD data; they are literals.
   - Checked against spec ruling 3 (pot: GND to CCW, NODE to wiper, VREF to CW; button: NODE and BTN to the two contacts): matches.
   - Checked against the fork (seed-default-pot.json): panel_rv_pos1 ccw=GND, wiper=panel_POS1_NODE, cw=VREF_A; panel_sw_fsw1 1=panel_FSW1_SW, 2=GND; power_j_dc 1=GND, 2=power_VIN_JACK; bypass_j_in_r T=bypass_IN_TIP_R, TN=bypass_IN_TIP_L, S=GND; io_j_exp T=io_EXP_TIP_J, R=io_EXP_RING, RN=io_EXP_RN, S=GND; io_j_midi_in T=io_MIDI_IN_TIP, R=io_MIDI_IN_RING. All agree with the tables. Nets named in the tables for the other jacks exist in the fork.
   - Negative controls: IN L T/S swap with matching wiring swap is caught on pads and on wiring, and the same test asserts benchDifferences returns [] for it (demonstrates the gap). POS1 GND/VREF swap is caught likewise.
   - Ran the two named files: 12 pass, 0 fail.
2. Gap (kicad-cli loads the eight junction symbols): ADDRESSED. The new test runs `kicad-cli sym export svg` on the committed library, requires status 0 and empty stderr, one non-empty SVG per JUNCTION_SYMBOLS entry, exactly 8 files, and throws (not skips) if kicad-cli does not run. Passes.

New breakage in the fix diff: none Critical or Important.
- Minor: the kicad-cli test passes `${run.status} ${run.stderr}` trimmed against "0", so any harmless stderr warning from a future KiCad version fails it. Loud, not silent; acceptable.

Out-of-scope notes (minor):
- Report-listed Minor 1 and Minor 2 from the original review were deliberately not touched this round.
- Controls' button-fit wiring (panel_sw_btnN) is verified only against spec ruling 3, since the default fork snapshot is the pot fit; the button fit's fork snapshot was not opened.
