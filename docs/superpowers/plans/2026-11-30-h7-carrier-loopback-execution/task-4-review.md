Task 4 review (6669ef33..e15e0acc)

### Spec Compliance

- ✅ Spec compliant, with the controller's six rulings applied.
  - Files: codec-5v.ts, loopback.ts and the carrier-board.ts includes are present. The order follows CR-CARRIER-BLOCKS and is checked again at load time (carrier-board.ts:143-152). PF_TRIP is the only port bound by `parentNet` (carrier-board.ts:139-141). The DESIGNATORS extension is at carrier-board.ts:179-188. The NOT CARRIED comment is updated in carrier-board.ts:51-53 and cut-one.ts:328-330.
  - The included blocks are the pedal's own functions' output. `BLOCKS` holds `codecSupBlock`, `codecBlock` and `saiIsoBlock` themselves (carrier-board.ts:132-134), so nothing is copied. The test (h7-carrier-loopback.test.ts:707-716) strips the prefix, maps each parent net back to its port name, and strictly deep-equals the result against `build().components`. Its control changes `codec_r_fmt`, which exists (pedal/codec.ts:73), so the control can fail. If the id were wrong, the control's `toBe(false)` would fail instead.
  - VCOM's members are exactly U_CODEC pin 21, C_VCOM_HF and C_VCOM_BULK (test :718-720).
  - VINx: VINL's members are exactly U_CODEC pin 25, `r_series_l.b` and `r_shunt_l.a`, and VINR the same with pin 26 (:759-766). The direct-wire control adds a 0 Ω part from VOUTL+ to VINL. It is caught (:767-771), though through the helper rather than through the main exact-equality assertion. Both would catch it.
  - DAC legs: pins 17-20 are on four distinct nets, VOUTR-, VOUTR+, VOUTL- and VOUTL+, and none is GND (:773-779). Each unused leg reaches only its codec pin and its test pad (:781-786). That matches CR-CARRIER-UNUSED-DAC-LEG (open, one probe pad each).
  - Attenuator: each part's value and nets are checked against `LOOPBACK_ATTENUATOR` (:788-808). loopback.ts imports every value and does not retype any.
  - Default population: `checkDefaultPopulation(CARRIER)` returns `[]`. The three controls are the pedal's own (MODE 0 Ω to GND, DEMP 4.7 k pull-up, FMT link to EXP_I2C_SCL; compare h7-pedal-population.test.ts:42-54), re-prefixed to the carrier's private codec nets. Each must return exactly one finding naming it (:812-825).
  - Interface: `checkInterface(h7Carrier(), "carrier", {J_MOD_A, J_MOD_B})` and the extra SAI crossing check both return nothing (:832-842). See the Minor note on the control.
  - PF_TRIP, as amended: Q_PFR pin 1, the gate (pedal/codec-sup.ts:56), is on PF_TRIP. PF_TRIP's members are exactly R_PFTPD, TP_PF_TRIP and the gate. R_PFTPD is 100 kΩ to GND, read from `pfBlock` and refused if it differs (codec-5v.ts:287-300). The binding is asserted (:722-731), and the pages lower with `PF_TRIP=PF_TRIP` (:876-881).
  - Provenance: every component in the whole carrier passes, including cut one, and the empty-provenance control is there (:850-874).
  - CR-CARRIER-CODEC-SUPPLY: `ldo5v(VIN_IN, 5V_A_CODEC)`. VIN_IN contains `u_ldo.8` and does not contain `f_vin.2`, so the LDO is fed ahead of F1 (:735-748).
  - CR-CARRIER-DUMMY-LOADS: re-applied at 162 Ω. The fixture changes only in r_dummy_3v3d (ohms and its source string; fixture json:1381-1405).
  - The two cut-one flat-page tests are now named `test.todo` (drafted-kicad-round-trip.test.ts:597-601; draw-pages.test.ts:1351-1355 of the diff; h7-carrier.test.ts tail).
  - The AIO-11 departure is reworded within its line (decisions.md:2376).
- ⚠️ Cannot verify from the diff:
  - That `make -C boards/h7-carrier check`, `make -C boards/h7-pedal check`, the port verifier (17 PASS) and the pedal's verify-root.sh pass at e15e0acc. Only the report says so, and I did not re-run them.
  - Whether `drafted/h7-platform/h7-carrier/RECORD.md:42` ("R7 147R") is updated. It is deferred to Task 5 and the controller should carry it there.

Checks I ran:
- `git diff 6669ef33 HEAD -- docs/h7-platform/decisions.md | grep '^@@'` gives `-1400,11 +1400,11`, `-2376,7 +2376,7` and `-2421,11 +2421,11`. No line was added or removed; every edit stays inside existing lines.
- The commit messages for 6669ef33..HEAD contain no Co-Authored-By, Claude or Generated line.
- Every changed file is under 500 lines (largest: h7-carrier.test.ts at 341).
- The `as` hits in added lines are import renames, prose, and one `as const` (see Minor).
- `bun test` on h7-carrier-loopback, h7-carrier and h7-carrier-rulings: 66 pass, 1 todo, 0 fail.
- 162 Ω arithmetic:
  - 162 Ω: 3.513 / (162 × 0.99) = 21.904 mA. Adding 0.355, 0.071 and 2.15 gives 24.480 mA.
  - 158 Ω: 3.513 / 156.42 = 22.459 mA, which gives 25.035 mA, over the limit.
  - 158 and 162 are adjacent E96 values. Dissipation is 3.513² / 162 = 76.2 mW, and 76.9 mW at −1 %.
  - The test reproduces all of this and asserts that 158 Ω fails (h7-carrier.test.ts, "the 3V3_D dummy is the smallest E96 value...").
- U_ISO_M at 2.15 mA is the figure at power.md:402 ("sai-isolation-module-side | 2.15"). U_ISO_M is powered from 3V3_D (architecture.md:255, the DOUT/LRCK/BCK row).
- The SAI crossing pins in the interface test match pedal/sai-iso.ts:36,61 (u_iso_c pin 2 on CODEC_DIN).
- The replacement pin test uses `symbolProblems` (h7-module-checks.ts:64-93). It still refuses an `ic` with no data-sheet pin names (:88), so it is no weaker than the deleted inline check.
- I probed the loosened provenance pattern with a scratch script (results below).

### Strengths

- Every value, net and topology in loopback.ts and codec-5v.ts is imported from a ruling constant. R_PFTPD is read from the pedal's `pfBlock` and refused if it drifts, so it is not retyped.
- The included-blocks test compares the composed carrier against the pedal's live functions and inverts the port map. It is a real round trip, not a check that only looks at prefixes.
- The designator test checks kept-block membership rather than an id prefix. It names the `codec_5v_` / `codec_` ambiguity directly.
- The rail test pins both sides of the E96 step (158 fails, 162 passes) and asserts the exact worst case.
- The report is candid. It says the draw-pages todo goes beyond the allowance it was given, and that RECORD.md is stale.

### Issues

#### Critical (Must Fix)

None.

#### Important (Should Fix)

1. The loosened provenance pattern accepts any part-number-shaped token followed by a page. It cannot tell a data-sheet document number from an MPN. Pattern at tests/circuits/h7-pedal-provenance.ts:1267 of the diff (the `DATASHEET_PAGE` regex).
   - Probe run against the shipped `provenanceProblems`:
     - Accepted: "TL072 p. 3", "LM317 p. 2", "USB3 p. 2", "CODEC2 p. 9", "AB12 p. 1", and "from memory, like the TL072 p. 1 app note".
     - Refused: "slas533b p. 24" (lower case) and "10 uF X7R p. 4".
   - The ruling admitted "a data-sheet document number plus page". A part number is not a document number. The last accepted string is exactly the from-memory citation the transcription constraint forbids.
   - This check is shared with the pedal (h7-pedal.test.ts uses it), so the loosening applies to both boards. Today only cut one's `carrier_c_usbsw` needs it.
   - The four negative controls are real: each is refused by this pattern. None of them covers the part-number-plus-page class.
   - Fix: tighten the pattern to the document-number shape actually in use. Every TI number cited here is 4 letters, 3 digits and an optional revision letter (SCDS220M, SLAS533B, SBVS121E, SCES366L, SCES519O). Alternatively, require the vendor prefix ("TI ") or check against a small committed list of fetched documents. Then add "TL072 p. 3" and the "from memory" string as negative controls.

#### Minor (Nice to Have)

1. The interface swap control asserts only `interfaceMismatches(swapped).length > 0` (h7-carrier-loopback.test.ts:843-848). It should assert the exact two strings, "CODEC_DOUT does not carry sai_iso_r_iso_dout.b" and "CODEC_DIN does not carry sai_iso_u_iso_c.2", so that it fails for the reason it claims.
   - The control can fail genuinely. Renaming sai_iso's nets moves `r_iso_dout.b` and `u_iso_c.2`, and the hand-written crossing table catches it.
   - The implementer is right that `checkInterface` alone is blind to this: it reads only J_MOD_A and J_MOD_B, which are in cut one. So the brief's literal assertion ("checkInterface reports no mismatch") could never fail on this control. The controller should know that this part of the brief is satisfied only through the added check.
   - The crossing table's pin names are typed by hand (:833-836). They agree with pedal/sai-iso.ts:36,61.
2. VBIAS_x is checked only by count (`toHaveLength(4)`, :806), not by its members. The per-part net checks above it cover this indirectly.
3. `keptPedalDesignators` selects kept pedal ids by `startsWith(block + "_")` (carrier-board.ts:101-109). "codec_" also matches "codec_sup_". Both are kept today, and the exact-key designator test would catch any stray id. Still, filtering by `h7Pedal().blocks` membership, as the test does, would remove the ambiguity from production code.
4. `as const` at h7-carrier-loopback.test.ts:760. This is a const assertion, not a type cast, and the repo has three other uses. It is noted only because the constraint says "no `as`". Typing the tuple array explicitly would remove it.
5. The CR-CARRIER-BLOCKS "Decides" line still describes `codec_5v` as "the 5 V LDO and a test pad on 5V_A_CODEC". It omits the R_PFTPD and the PF_TRIP pad that the amended CR-CARRIER-PF-TRIP puts there. Its line was not touched, so it may be amended within the line.
6. The fixture change goes slightly past "that one value only": r_dummy_3v3d's provenance string changes too. It has to, since the fixture deep-equals provenance and the old string said "147 ohm". This is noted so the controller can confirm it is within the ruling.
7. The CR-CARRIER-DUMMY-LOADS "Decides" line keeps the superseded 147 Ω arithmetic and package wattage, followed by the re-applied sentence. That is acceptable as an amendment record, but a reader of the first half sees 147 Ω presented as current until the italic sentence.

### Assessment

**Task quality:** Needs fixes (Not approved)

**Reasoning:** The model, the includes, the loopback and their tests are sound, and each claim has a control that can fail. The PF_TRIP, dummy-load and AIO-11 rulings are applied within existing decisions.md lines. One defect blocks approval: the widened provenance check, which is shared with the pedal, now admits part-number-plus-page strings, including a from-memory citation. It needs a tighter pattern and a negative control for that class.
