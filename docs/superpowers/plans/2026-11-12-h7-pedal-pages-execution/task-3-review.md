Task 3 review: the pedal's open choices, ruled (385bae2..3c944ce, including fix round 1)

### Spec Compliance

- ✅ Spec compliant. Every ruling the brief lists has a `CR-PEDAL-*` entry in decisions.md and a constant carrying its id. The 17 constants are: DC_JACK, FB_IN_POSITION, CHASSIS_BOND_PAD, LOGIC_DECOUPLING, TEST_PADS, HW_REV_STRAP, CONTROL_POSITION, FOOTSWITCH_CONNECTION, LED_SWITCH, PEDAL_USB_C, PEDAL_USB_SWITCH, VBUS_SENSE_CAP, VBUS_CAP_IDS, I2C_EXPANSION, PCM3060_VALUES, MIDI and POPULATION. The open-items rows are annotated, every quantity row stays open, and the spec note is added.
- ⚠️ Cannot verify from the diff: whether Task 8's default-population check exempts exactly `VARIANT_PART_IDS`. That is a later task's code. The controller should hold Task 8 to `pedal-population.ts` VARIANT_PART_IDS.

### Strengths

- Values adopted from elsewhere are read, not retyped. `carrierValue` (pedal-rulings.ts, diff 190-204) reads them from `h7Carrier()` and throws a refusal that teaches. HW_REV reads `ID_STRAP`. The test compares both with their sources (test diff 996-1005).
- The citations I checked on disk say what the rulings claim, with the exceptions listed under Minor:
  - chk:88, 92, 93, 98, 99, 103, 104 and 105 give exactly PCM3060_VALUES.
  - chk:117 says "centre pin GND, sleeve +V".
  - analog:63 says "v1's 10 kΩ pull-down R_RST_PD stays not fitted", and analog:411 gives "1.83 V to 2.30 V, straddling VIH". R-53 (decisions:1246) also says "R_RST_PD stays not fitted".
  - mech:298 says "carries the pot footprint and the button footprint" and calls the fit "a KiCad 10 design variant … fitted or Do Not Populate".
  - mech:298 ("the button's pull-up R_PUn") and mech:300 ("R_PUn 10.0 kΩ to 3V3_D with a button") both put R_PUn in the button fit only.
  - power:417 gives R_PUn, R_BTNn and R_POSn as ruled.
  - arch:257 gives "12.0 kΩ over 20.0 kΩ".
  - power:460 and decisions:1002 (R-26) say RA leads to "MIDI pin 4" and "pin 5" goes through RC.
  - decisions:613 (OWN-04) says "The header stays unpopulated".
- CR-PEDAL-FB-IN rests on sources, not memory. I read the pinned pedals file at 5b926d0. `h7-platform/circuit/analysis/hotPlug.ts` says verbatim "a series inductance and resistance (cable plus any ferrite), and one or two Schottky branches". v1 POWER.md:198-202 and :878 show C_SCH ahead of FB_IN.
- The ruling states the consequence of moving C_SCH ahead of the diodes, where it sees −18 V on a reversed plug, and checks it against power:498's 50 V rating. That move is a real departure from v1. On v1, C_SCH sat on VIN_SCH, after D_REV (chk:120, v1 POWER.md:198-200).
- The variant class (fix round) is sound on the merits:
  - It is consistent with O-18 (an owner decision, decisions:221): "each fitted per effect with either a pot or a tactile button".
  - The ids are generated, with no hand list to drift.
  - The test asserts that no variant id is a not-fitted id, and that no always-fitted id is a variant id (test diff 1032-1044).
- The nocode fix (risk 6) is a real fix. `git diff e9428e7 7e5bd39 -- decisions.md` shows a single change, from "`Component`, `PartSpec`" to "the model's component and part records". verify-nocode.sh is untouched: it was last changed in 430c14a, and the stat for this range does not list it. Its regex `PartSpec` is intact.

### Checks run, one per named risk

1. Citations, spot-checked on disk with `sed -n`. I checked CONTROL-NODE (mech:298, mech:300, arch:230, power:417, analog:364), PCM3060 (chk:86-105), VBUS-SENSE-CAP (oi:78, parts:177, arch:257), R_RST_PD (analog:63, analog:411, R-53), FB-IN (power:25-29, :47, :295, :498, parts:58, parts:82, and the pinned hotPlug.ts, POWER.md and vin-mod.md), MIDI (power:460, decisions:613, decisions:1002, chk:217, arch:341, oi:62, oi:73), plus chk:245 and decisions:133, 241, 652, 876, 885, 1366, 1376 and 1499 (each the entry the ruling names). Findings are under Minor.
2. Population completeness. I swept docs/h7-platform for DNP, "Do Not Populate", unfitted, optional, "0 Ω position" and omit, terms beyond the implementer's search.
   - Every pedal hit is classified or is a fitted part: PESD15VL1BA (OWN-03, in parts.md §7, covered); R_5VA/PWR-15 (fitted, chk:138); C_VBUS (now fitted); FB_IN (fitted).
   - The class-2 claim for j_midi is true. The header is electricallyInert, and its four nets (3V3_D, MIDI_UART_TX/RX on contract pins 14/15, GND) exist on the board without it.
3. Owner decisions. I checked O-18, OWN-03, D2, D4 (withdrawn; consistent with class 1), D15, D18, D20, D21, D22, O-9 and PW-NOTVS. None is contradicted. OWN-04 and OWN-05 are labelled controller rulings (decisions:611, :621), so the DC jack carrying no MPN does not outrank an owner decision. HOT-PLUG-PEAK, VBUS-HOTPLUG, DC-JACK-FIT and TEST-PAD-SPLIT all stay open (word-diff of open-items.md).
4. Labels. All 17 entries carry "Label: Controller ruling (the owner may override)" and a "Costs if wrong:" line (decisions diff 440-648), and the test enforces both (test diff 938-949).
5. Tests can fail.
   - `entry()` throws unless exactly one `### <id>` heading exists (test diff 899-908).
   - A variant id among the not-fitted ids fails at test diff 1040.
   - Every exported ruling constant of both files is in RULED (I counted: 15 + MIDI + POPULATION).
6. The verify.sh fix. See Strengths.

### Issues

#### Critical (Must Fix)
None.

#### Important (Should Fix)
None.

#### Minor (Nice to Have)

- **decisions.md CR-PEDAL-MIDI (diff 601) and pedal-population.ts:152 (diff 152) cite "spec, lines 347–348" / "spec:347-348" for MIDI-IN-RECEIVER-STOCK. That citation went stale inside this task.**
  - 7e5bd39 inserted the 6-line plan-time note at spec:148, so the bullet is now at spec:353-354.
  - spec:347-348 now reads "**Module:** MODULE-INTERNAL-PIN-MAP …".
  - The open-items shift was caught and noted; this one was not.
  - Fix: repoint both to 353-354. Better, cite by item name, since the test does not read spec citations.
- **decisions.md CR-PEDAL-FB-IN (diff 459) cites hotPlug.ts "lines 2–3", but the quoted text is on lines 3–4 of the pinned file.** Line 1 is `/**`.
- **pedal-population.ts:30 (diff 29-30) still says "falls in one of two classes:" and then lists three.** The fix round's third bullet was added without updating the lead-in.
- **The arch:230 quote elides a material qualifier, in CR-PEDAL-CONTROL-NODE (diff 527) and CR-PEDAL-POPULATION (diff 640).**
  - The quote "with a pot and a button both fitted … at most 3.5 mA" drops "(which the overlapping footprints prevent)", and mech:298 says "a pot and a button cannot both be fitted".
  - The ruling does not claim the union is buildable, so no false fact results. But "the union is the circuit arch:230 already bounds" reads as if the union were a supported build.
  - Fix: quote the parenthesis.
- **The citation test (test diff 946) checks only that a cited line is non-blank, so a line shift that lands on other text still passes.** The content checks at 960, 965, 1008, 1019, 1027 and 1042-1043 cover the load-bearing lines. Other citations, such as decisions:133/241 and OI:144, are unchecked for content.
- **The CA-033 "optional ferrites" (oi:62) are not named as an undrawn or not-fitted position in CR-PEDAL-POPULATION's list.** They are covered by CR-PEDAL-MIDI and the MIDI-OUT-CONNECTOR row, so this is a cross-reference gap only.
- **The fix round's test was written after the constant, with no RED run (report line 124).** This is a process note, not a code defect.
- **Process: e9428e7 was pushed with verify.sh nocode failing.** It was fixed in the next commit and is already reported.

### Assessment

**Task quality:** Approved

**Reasoning:** Every ruling I checked agrees with its cited lines on disk, and none outranks an owner decision or closes a quantity row. The variant class, the class-1 and class-2 lists and the nocode fix hold up. What remains is citation hygiene: a spec line reference staled by the task's own insertion, an off-by-one in an external line range, and a stale "two classes" comment.
