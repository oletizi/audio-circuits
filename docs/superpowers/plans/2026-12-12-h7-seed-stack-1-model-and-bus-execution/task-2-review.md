Task 2 review: panel-mount substitutions (1c0c1c88..1dd97ba8, both commits 8d7f222d and 1dd97ba8)

### Spec Compliance

- ✅ Spec compliant. Every brief item has its hunk:
  - `circuits/h7-seed-stack/panel-parts.ts` exports `PanelSubstitution`, `PANEL_SUBSTITUTIONS`, `ALREADY_PANEL_MOUNT` and `applySubstitutions` (diff lines 543-749).
  - `stack.ts` applies the table (diff 793).
  - `decisions.md` has one entry per substitution and per kept part (diff 811-968).
  - The test file carries all five named tests (diff 1019-1135), plus a missing-pad refusal (diff 1133).
- The fix round meets both rulings:
  - Concern 2: the PJ-064A is replaced by the PJ-011A, and its footprint file is deleted. The diff stat shows only the PJ-011A `.kicad_mod`.
  - Concern 3: the SMT USB4115 is replaced by a Neutrik bulkhead on a fly-lead into the bench's through-hole USB4085 (`PANEL_FEEDTHROUGHS`, diff 691-713). A test holds that part unchanged and through-hole (diff 1047-1062). Every substitution footprint must also be through-hole (diff 1092), which makes goal 5 a check that can fail.
- Deviations from the interface, each justified by the brief's own tests:
  - `PanelSubstitution.pads` (diff 555): without it, "has a pad for every pin the part uses" has nothing to check.
  - `substitutionsFor` (diff 755) and `PANEL_FEEDTHROUGHS`: the second is required by the concern-3 ruling.
- ⚠️ Cannot verify from the diff: whether later tasks need the pot's footprint on the stack model. `ALREADY_PANEL_MOUNT[0].footprint` (diff 653) is a record only. The bench `CONTROL_POT` carries no footprint (`circuits/h7-seed-bench/parts.ts:160`), so the stack's pots have none either. The controller should confirm that the controls-board task reads it from this list rather than expecting it on the component.

Named-risk checks (outside the diff, once each)

- Footprint names on disk. Checked with `ls` against the KiCad 10 library and the project libraries:
  - `LED_THT:LED_D5.0mm`: present.
  - `Connector_USB:USB_C_Receptacle_GCT_USB4085`: present.
  - `h7_seed_prototype:Potentiometer_Bourns_PTV09A-6_Single_Vertical`: present in `circuits/h7-seed-prototype/footprints.pretty/`.
  - The 4 `h7_seed_stack:` names: present in `circuits/h7-seed-stack/footprints.pretty/`.
  - Symbol `Connector_Audio:AudioJack3_SwitchTR`: its pin numbers are R, RN, S, T, TN, which matches the pad-map keys and confirms it has no SN pin, as concern 5 says.
- Pad maps against the cited pages. I fetched each document fresh and rendered the cited page:
  - PJ-011A (Same Sky, 08/10/2026, rev 1.09, p. 2):
    - The schematic gives 1 centre pin, 3 switch, 2 sleeve spring. The material table makes terminal 2 the t=0.2 C5210 spring. The map 1-1, 2-2, 3-3 agrees with the bench PJ-057AH numbering (`parts.ts:162`).
    - Footprint geometry is from the "Bottom View" layout, measured at 500 dpi about the outline's centre:
      - slot 1 sits about +4.5 and spans 0 to -4.0;
      - slot 3 sits about -1.52 and +1.25;
      - slot 2 sits about +1.88 and +3.40.
    - After the x mirror this is exactly the pads in diff 97-113. Slot sizes 1.30x4.00, 1.30x4.00 and 1.10x4.00 agree.
    - p. 1 gives 24 Vdc / 5.0 A, and the PJ-057AH sheet gives the same, as `differsFromPedal` claims.
  - Amphenol catalogue (CAT-AUDIO.pdf):
    - p. 134 schematic for the ACJS-MV-5 column: 1 sleeve, 3 tip, 2 tip normal, 4 ring, 5 ring normal. The ACJS-MV35-3 column has 1, 3, 4. Both maps (diff 591, 621) agree.
    - p. 135 "PCB FOOTPRINT - CONNECTOR SIDE OF PCB", ACJS-MV box, at 600 dpi: 4 (0.56, -6.38), 3 (-6.38, 0.56), 5 (6.38, -2.40), 2 (-2.40, 6.38), 1 (4.67, 4.67). Holes are 2.0 for 1, 3, 4 and 1.0 for 2, 5. This agrees with `AMPHENOL_MV_PADS` (diff 393-399).
  - NKK MB2000 catalogue:
    - C75 (pdf p. 4): MB2011 is 2 COM, 2-3 normal, 2-1 down. The map model 1 to 2 and 2 to 1 (diff 576) is right, and terminal 3 is left unused.
    - C77 (pdf p. 6): code 03 single pole, 3/2/1 in line at 4.7, 1.8 dia. This agrees with diff 325-342.
    - C78 (pdf p. 7): terminal 2 is on the body centre line and the body is 7.9 x 13.0. This agrees with the origin choice.
  - Neutrik NAUSBC-5G: fetched. It has no pad map, so only the citation was checked (see Minor 3).

### Strengths

- The fix settled the DC polarity question by choosing a part whose single data-sheet page agrees four ways, instead of arguing the contradictory one. The superseded PJ-064A and USB4115 are deleted, not left as stubs (diff 872-875, 920).
- Footprints are generated from one cited source (`footprints.ts`), and a test holds the committed `.kicad_mod` bytes equal to what it draws (diff 1110-1116). This is regenerate-and-compare by content, as CLAUDE.md asks.
- `applySubstitutions` refuses every negative case the brief names, plus duplicates and missing pads. Each refusal says where to fix it and why it is not defaulted (diff 715-749). All three negative controls are tested (diff 1119-1135).
- The 64-fit canonical equality runs through `h7SeedStack`, so the missing-pad refusal is exercised for every fit, not only the two sampled ones.
- The coverage test can fail. It derives the set of bench panel parts from `OFF_BOARD` plus the panel-block lamps and the USB-C, then requires exact equality with the three lists, without duplicates (diff 1019-1045).
- The bulkhead's undocumented CC carriage is stated as NOT STATED, with a measurement that settles it (diff 706-711). It is not assumed.

### Issues

#### Critical (Must Fix)

None.

#### Important (Should Fix)

None.

#### Minor (Nice to Have)

1. `circuits/h7-seed-stack/footprints.ts:437-441` (diff 437) and the PJ-011A `descr` both say "Origin on the jack axis". p. 2's front view dimensions the Ø6.00 plug opening and Ø2.0 pin 2.00±0.15 off the centre of the housing and flange. The bottom-view layout, and so this origin, is centred on the housing, which is the M13 thread axis. That is the right origin for drilling the panel. Still, "jack axis" can be read as the plug's axis, which is 2 mm away.
   - Fix: say "thread axis", and record the 2.00 plug offset in the decisions entry. It matters for panel legends and knob or plug clearance, not for the hole.
2. Cited hashes and dates that will not reproduce:
   - `docs/h7-seed-stack/decisions.md` (diff 855) gives the PJ-011A sha256 as 4df83963...2a6c. A fresh fetch today of the same rev 1.09, dated 08/10/2026, hashes f81e4dfd...7577: the bytes differ and the content is the same, so the server regenerates the file.
   - The Neutrik "dated 13.12.2026" (diff 696, 900) is the per-page "All rights reserved / <date>" stamp. A fresh fetch today shows the same 13.12.2026, a day after the review date, so it is a generation stamp and identifies no revision.
   - Fix: say the hash is of the copy fetched for this task, and cite the Neutrik document by its 2D-drawing number or page text rather than by the stamp.
3. `circuits/h7-seed-stack/panel-parts.ts:752` (diff 752) hard-codes `BUTTON_FIT_MPN = "TC-6610-17-100G"`. That restates the bench part's MPN, which already exists as `TC_6610` in `circuits/h7-platform/pedal-parts.ts` (imported by `h7-seed-bench/parts.ts:27`). If the bench's button fit changes, `substitutionsFor` silently keeps the old name. The fault would then surface as an "MPN not in the network" refusal, so it is loud.
   - Fix: import the MPN from the bench part.
4. `circuits/h7-seed-stack/footprints.ts:493-494` (diff 493-494) builds `half` as `number[]` and then uses `?? 0` to satisfy indexing: a fallback in shape, though never taken. `stroke.replace("0.1", ...)` (diff 483) patches a string template. Both are harmless at present.
   - Fix: a typed tuple and a `stroke(width)` function remove both.
5. `ALREADY_PANEL_MOUNT` entries are checked only for a non-empty `source` and `mount` and a footprint with pads (diff 1038-1041, 1107). Nothing ties `a.footprint` to the model, which is the ⚠️ above. Recording it is enough for this task.
6. TDD evidence for the table tests shows RED only as a module-load failure, as the report itself says honestly. Assertion-level RED exists only for the footprint tests. The tests are not weakened by this: each can fail, as the checks above show.

### Assessment

**Task quality:** Approved

**Reasoning:**
- Every pad map and every footprint coordinate checked against the cited data-sheet page agrees.
- Every footprint name resolves on disk.
- The fix round meets both controller rulings and deletes the superseded parts.
- What remains are wording and citation points, plus one hard-coded MPN.
