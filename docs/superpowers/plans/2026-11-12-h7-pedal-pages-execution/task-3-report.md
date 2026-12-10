Task 3 report: the pedal's open choices, ruled

Status: DONE_WITH_CONCERNS

Commits (pushed, branch feature/digital-pedal-platform)
- e9428e7 Pedal rulings: the open choices as constants, each with its decisions.md entry
- 7e5bd39 Open items and the spec note for the pedal rulings
  (e9428e7 alone failed verify.sh's nocode check: decisions.md named `PartSpec`. 7e5bd39 fixes it; at 7e5bd39 verify.sh is 17 PASS.)

Files
- circuits/h7-platform/pedal-rulings.ts (255 lines): DC_JACK, FB_IN_POSITION, CHASSIS_BOND_PAD, LOGIC_DECOUPLING, TEST_PADS, HW_REV_STRAP, CONTROL_POSITION + controlPositionNets(n), FOOTSWITCH_CONNECTION, LED_SWITCH, PEDAL_USB_C, PEDAL_USB_SWITCH, VBUS_SENSE_CAP, VBUS_CAP_IDS, I2C_EXPANSION, PCM3060_VALUES.
- circuits/h7-platform/pedal-population.ts (106 lines): NOT_FITTED_PARTS, NOT_FITTED_CONNECTORS, CODEC10_SHEET_NOTE, POPULATION, MIDI.
- tests/circuits/h7-pedal-rulings.test.ts (196 lines).
- docs/h7-platform/decisions.md: 17 new CR-PEDAL-* entries, after CR-PEDAL-SYMBOL-DIODES.
- docs/h7-platform/open-items.md: 4 rows annotated, conflict entry noted, 2 rows added.
- docs/superpowers/specs/2026-11-10-h7-platform-models-and-schematics-design.md: dated plan-time note under the board table.

Each constant carries `ruling` (its id) and `sources` (path:line, every one read by the test). Values adopted from elsewhere are read, not retyped: PEDAL_USB_SWITCH.decouplingFarads and VBUS_SENSE_CAP (capacitor and divider) come from h7Carrier() by component id; HW_REV_STRAP's values come from module-parts.ts ID_STRAP.

Rulings (each "Controller ruling (the owner may override)", with "Costs if wrong")
1. CR-PEDAL-DC-JACK: Connector:Barrel_Jack (on disk), no MPN; pin 1 centre = GND, pin 2 sleeve = VIN (PWR-01 chk:117, "centre pin GND, sleeve +V"); no switch contact, because no source uses one. Which pin is the centre comes from the symbol's graphics (the rounded centre contact is at pin 1's height), not a part drawing. Cost: two nets swap on one symbol if the chosen part numbers them the other way, caught at footprint choice. DC-JACK-FIT stays open (phase 4).
2. CR-PEDAL-FB-IN (#2, #3): FB_IN in series from VIN (the jack node, the sense point, power:25, :47) to a new node VIN_FB, which takes D_AIN's and D_MIN's anodes. C_SCH goes on VIN (the ferrite's input side, as on v1) and C_PROTHF on VIN_A beside C_PROT (v1's VIN_PROT). Why: the hot-plug analysis's ferrite (power:295, "an optional ferrite 0–3 µH") sits in one series path from the source to the diode pair; the pinned hotPlug.ts header says "a series inductance and resistance (cable plus any ferrite), and one or two Schottky branches". This position is the one the grid covers. It also keeps v1's ferrite on the path every load shares. C_SCH's 100 nF between cable and ferrite is not in the model (nor was it on v1); HOT-PLUG-PEAK stays open. Cost: one ferrite and two capacitors change nets on one page.
3. CR-PEDAL-CHASSIS-PAD: not a model part. It is pad geometry on GND, which is layout (power:533, lcf:71). Cost: one single-pin GND part.
4. CR-PEDAL-LOGIC-DECOUPLING (#5, #6, and U_MIDIDRV from #17): 100 nF from VCC to GND on U_ISO_M (3V3_D), U_ISO_C (3V3_CODEC) and U_MIDIDRV (3V3_D). Each value is read from its data sheet, fetched 2026-11-13 from ti.com: SCES366L (rev. Oct 2015) p. 10 §10; SCES519O (rev. Oct 2025) p. 15 §8.3; SCES296AG (rev. Oct 2025) p. 11 §8.3. Each says 0.1 µF for a single-supply device. The optional parallel 1 µF is not fitted. The 3V3_D 10 µF external limit (R-24) is left to the block models to sum. Cost: a value on three parts.
5. CR-PEDAL-TEST-PADS (#7): 14 TestPoints. Power pads: tp_vin (v1 "VIN before the Schottky"), tp_vin_a (VIN_PROT), tp_vin_mod (added for BU-25), tp_5v_a, tp_3v3_d (the audio board is tested first with a Seed, O-9), and tp_gnd. Audio pads: tp_in_l/r on IN_RF_L/R (the R_RF/C_RF node, a net name ruled here) and tp_out_l/r on FX_OUT_L/R, each with its own GND pad. Dropped: SWDIO/SWCLK/NRST (module, split §6.1), BOOT0/VDDA/VCAP (D15, module) and VIN_BUCK (a module net). Cost: test points only; the circuit is unchanged.
6. CR-PEDAL-HW-REV (#8): revision 1, 20.0 kΩ from VREF_A to HW_REV, 2.49 kΩ to GND, 100 nF. Same reasoning as CR-MODULE-ID-STRAP-VALUES; any row is as faithful (inventory 6.11). Cost: two values.
7. CR-PEDAL-CONTROL-NODE (#9): per position, POSn_NODE joins the wiper, R_PUn (10.0k from 3V3_D), button pin 1 and R_POSn (10.0k), which runs to POSn where C_POSn 100 nF goes to GND. Button pin 2 is POSn_BTN, and R_BTNn 1.00k takes it to GND (power:417 says "R_BTNn to GND"). The pot runs ccw GND to cw VREF_A (a choice). Both fits are drawn at every position: mech:298 says each position carries both footprints and the fit is a KiCad variant, and arch:230 bounds the union. Cost: names swap / control direction / Task 8 must treat these as variants.
8. CR-PEDAL-FOOTSWITCH (#10): HEADER_2 (Conn_01x02) per input. Pin 1 is the switch node FSWn_SW (the pull-up/100 nF node, ahead of R_FSW), pin 2 is GND (mech:398).
9. CR-PEDAL-LED-MOSFET (#11): AO3400A (parts:61; Q_BYP parts:123), gate 100 Ω (the value arch:266 used for the 60.8 kΩ margin), 10.0k pull-down (R-13).
10. CR-PEDAL-USB-C (#12): stock Connector:USB_C_Receptacle_USB2.0_16P, no MPN (G245).
11. CR-PEDAL-USBSW (#13): the carrier's rulings carry over: S to GND, port 2 not connected, 100 nF at VCC (value read from the carrier's c_usbsw). The role is the same (R-14, arch:258).
12. CR-PEDAL-VBUS-SENSE-CAP (#14): fitted, using the carrier's c_vbus_sense value. The pedal's divider is the carrier's (arch:257). The test compares both resistors and the capacitor with the carrier model, so vbusSenseAnalysis was not re-run. On 6.3: the divider is on the pedal and the carrier, so they owe the fix, as oi:78 says (analog:494's "module design" is not followed). VBUS-HOTPLUG stays open.
13. CR-PEDAL-VBUS-IDS (6.5): c_vbus (USB-04, the ESD pin 5) and c_vbus_sense (the sense node).
14. CR-PEDAL-MIDI (#15-#17, 6.4): OWN-04's not-fitted 1x4 header is modelled and drawn. R-26's U_MIDIDRV, R_TXPU, Q_MIDI, R_MGP, RA x4 and RC are drawn up to the nets MIDI_PIN4 and MIDI_PIN5 (names ruled here from "MIDI pin 4/5"). The loop's connector and the CA-033 ferrites are not drawn and not invented; the new open row is MIDI-OUT-CONNECTOR. The MIDI IN receiver is not drawn until MIDI-IN-RECEIVER-STOCK closes.
15. CR-PEDAL-I2C-EXPANSION (#17): no connector is drawn, because no source names one. New open row I2C-EXPANSION-CONNECTOR.
16. CR-PEDAL-PCM3060-VALUES (6.6): taken from chk:88-105. MODE 220k to DGND; IFMD to 3V3_CODEC; FMT 4.7k to VDD; DEMP 4.7k to DGND; VCC, VDD and VCOM each 100 nF + 10 µF. The 10 µF MPNs are not needed (G245).
17. CR-PEDAL-POPULATION (issue 33 P1). I searched docs/h7-platform for "not fitted|not-fitted|DNF|unpopulated|not populated" and checked all 36 hits.
   Class 1, left out of the model and off the page (NOT_FITTED_PARTS):
   - codec_mode_link (chk:98)
   - codec_demp_pullup (chk:104)
   - codec_scl_link and codec_sda_link (chk:105)
   - codec_rst_pulldown, v1's R_RST_PD (analog:63, :411; R-53). This is extra to the brief's list: the documents name the position, and it must never be fitted.
   Each entry gives its source line and what fitting it would do. The test checks that each cited line says "not fitted".
   Class 2, modelled and drawn with a note (NOT_FITTED_CONNECTORS): j_midi (chk:217; OWN-04). It joins no on-board nets because its pins have no internal connection (MIDI_HEADER electricallyInert), and each pin lands on a net the board already has.
   Hits that are not pedal positions, each with its reason in the entry: the Seed's AGND/DGND link (arch:377); module items (fw:144, p&m:258); parts.md §7 alternates (other MPNs for fitted positions, including the PESD15VL1BA); restatements of CODEC-10; and Not-in-force lines.
   CODEC10_SHEET_NOTE is quoted verbatim, and the test checks it against chk:105.

Open-items rows changed (every quantity row stays open)
- HOT-PLUG-PEAK (oi:56): the Item names the FB_IN ruling and says it does not close the row.
- VBUS-HOTPLUG (oi:78): the Evidence cell records that the pedal's capacitor is ruled fitted, with ids, and that the pedal and carrier owe the fix. The row stays open for the pedal.
- DC-JACK-FIT (oi:123): cites CR-PEDAL-DC-JACK and stays open.
- TEST-PAD-SPLIT (oi:124): Status says the pedal list is ruled but not yet in a phase-2 model, and the module half is unsettled. It stays open.
- Conflict entry, now at oi:145: a dated note for the pedal's list.
- New: MIDI-OUT-CONNECTOR and I2C-EXPANSION-CONNECTOR (both open, phase 2), after CHECKLIST-PARTS-PARAMETRICS. This shifts the conflicts section down by 2 lines. The inventory's oi:138-143 citations were read at 7ff9288 and were left as they are.
- Spec note: dated 2026-11-13, under the "three boards" table. It quotes chk lines 88-105 and leaves the row's text unchanged.

Rulings I could not make
- The connector carrying R-26's MIDI pin 4/5 loop and the CA-033 ferrites: no source names it. It is left undrawn and recorded in MIDI-OUT-CONNECTOR.
- The I2C expansion connector: no source names it. Recorded in I2C-EXPANSION-CONNECTOR.
- The MIDI IN receiver: left undrawn, as the brief says (Task 12).

Data sheet fetches (2026-11-13; into the scratchpad ds directory, nothing committed)
- https://www.ti.com/lit/ds/symlink/sn74lvc3g34.pdf: SCES366L, 25 pages, p. 10 §10
- https://www.ti.com/lit/ds/symlink/sn74lvc1g34.pdf: SCES519O, 54 pages, p. 15 §8.3
- https://www.ti.com/lit/ds/symlink/sn74lvc1g07.pdf: SCES296AG, 49 pages, p. 11 §8.3
All three were fetched from ti.com. The page numbers come from pdftotext per page.

TDD evidence
- RED: `bun test tests/circuits/h7-pedal-rulings.test.ts` gave 0 pass, 1 fail, 1 error ("Cannot find module '../../circuits/h7-platform/pedal-rulings.ts'").
- GREEN: 29 pass, 0 fail, 207 expect() calls. This held after the open-items edit (one citation moved from oi:142 to oi:144).
- What the test checks:
  - Each of the 17 constants carries its id, and that id is exactly one `### <id>` heading in decisions.md, whose body contains "Controller ruling (the owner may override)" and "Costs if wrong:".
  - Every path:line it cites exists and is not blank.
  - The symbols exist on disk.
  - The DC jack's polarity matches chk:117.
  - The carrier and module values are equal to the carrier's model and ID_STRAP.
  - Each not-fitted citation says "not fitted".
  - The CODEC-10 note is verbatim.
  - controlPositionNets refuses 0 and 7.

Checks
- bun run typecheck: clean.
- verify.sh (PEDALS_REPO set): 17 PASS at 7e5bd39. e9428e7 alone failed nocode.
- drafted/h7-platform/h7-module/repair/tools/verify-root.sh: "every check passed". No drafted file was touched, so the carrier and module page hashes are unchanged.
- Re-run after the docs commit: tests/circuits/h7-vdda-noise.test.ts (the only test reading open-items/spec), h7-pedal-rulings and h7-carrier: 64 pass, 0 fail.
- Full bun test: 3218 pass, 1 fail, 293 files. The one failure is the pre-existing temp-scratch test, flagging only schgen-trial/comparator-controls.test.ts. It was started before the docs commit; the docs-reading tests were re-run afterwards (above).

Concerns
1. CR-PEDAL-CONTROL-NODE draws both fits at every position. So the model is not literally one fitted build at the six positions. These are variant positions, which the brief's two classes do not cover. Task 8's checkDefaultPopulation has to allow for them. The controller may prefer to rule a default fit instead.
2. New net names ruled here, which no document gives: VIN_FB, IN_RF_L/R, POSn_NODE, POSn_BTN, FSWn_SW, MIDI_PIN4/5.
3. FB_IN: the "common path" reading rests on the pinned pedals hotPlug.ts header (not in this repository, cited by URL) and on v1's topology. power.md itself says only that the grid "covers 0–3 µH".
4. The DC jack centre-pin number is read from the symbol's graphics.
5. R_RST_PD was added to class 1 beyond the brief's list.
6. e9428e7 was pushed with verify.sh nocode failing; 7e5bd39 fixed it.
7. The inventory's oi:138-143 citations are now 2 lines stale (the file says its numbers were read at 7ff9288).


Fix round 1 (controller ruling on concerns 1 and 7)

Commit: 3c944ce Pedal population: variant positions as a third class (pushed).

1. Concern 1. CR-PEDAL-POPULATION now has three classes. The new third class is "variant positions":
   - Why both fits are drawn: the sources make the fit a per-build choice and name no default (mech:298, analog:364). So both alternatives are modelled and drawn, and the page note says exactly one fit is placed per position.
   - The bound that covers the union is cited: arch:230, with both fits fitted a press draws at most 3.5 mA.
   - Each of POS1 to POS6 lists its parts:
     - pot fit: rv_posn
     - button fit: sw_btnn and r_pun (mech:300, "with a button")
     - always fitted, not variant parts: r_btnn, r_posn, c_posn
   - Cost if wrong: if a source does name a default fit, the unfitted alternative belongs in class 1.
   - A default-population check exempts exactly the pot-fit and button-fit ids.
   - CR-PEDAL-CONTROL-NODE now points at the third class.
   - The amendment is dated in the entry.
   - Exported beside NOT_FITTED_PARTS in pedal-population.ts:
     - VARIANT_POSITIONS (position, potFit, buttonFit, alwaysFitted)
     - VARIANT_PART_IDS (18 ids)
     - POPULATION.variants, with POPULATION.sources extended to mech:298, mech:300 and arch:230
2. Concern 7. Dated notes ("oi:140-145 after Task 3 added two rows") were added beside the inventory's oi:138-143 citations at its lines 260, 316 and 470, and to the oi:142/oi:143 quotes in row 316 ("now oi:144/145"). The original numbers were not rewritten. Line 144 ("Why neither is picked") and line 145 ("Settled by phase 2") were checked on disk.
3. New test: "the six variant positions list each fit's parts, and share no id with the not-fitted parts". It checks:
   - POS1..POS6 and POS1's exact lists
   - 18 unique variant ids
   - no variant id among the not-fitted parts or connectors
   - no always-fitted id among the variant ids
   - that mech:298 says "design variant" and arch:230 says "both fitted"
   TDD note: this test was written after the constant, in the same edit, so no separate RED run was recorded.

Checks
- `bun test tests/circuits/h7-pedal-rulings.test.ts`: 30 pass, 0 fail, 252 expect() calls.
- `bun run typecheck`: clean.
- verify.sh (PEDALS_REPO set): 17 PASS, no FAIL.
- Byte check of decisions.md and the inventory: 0 NUL, 0 CR.

Concern 1 is resolved by the ruling. Concern 7 is resolved by the notes. Concerns 2 to 6 stand.
