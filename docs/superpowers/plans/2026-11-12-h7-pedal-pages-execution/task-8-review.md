Task 8 review: da25117..6b7c378 (the digital and controls group)

I reviewed the diff in four passes because it is large: (1) the board, parts, build and the block sources; (2) population.ts, sai-iso.ts and usb.ts; (3) decisions.md and open-items.md, read at HEAD because their lines are too long for the diff file; (4) the tests and value-notation. I did not re-run any tests. Every source line cited below was read on disk in docs/h7-platform/.

### Spec Compliance

- ✅ Spec compliant. All nine blocks are modelled, one file per block, and are in `pedal-board.ts:84-92`.
  - Each block's test covers its parts, values and ports.
  - The PCM3060's straps and decoupling are checked against CR-PEDAL-PCM3060-VALUES and chk:88-105 (`tests/circuits/h7-pedal-codec.test.ts`, the third test).
  - `checkDefaultPopulation` has the brief's three assertions and the three required controls (`tests/circuits/h7-pedal-population.test.ts`, the "control:" tests).
  - The SAI directions and resistors are checked against oi:45 (`h7-pedal-sai-iso.test.ts`, the last test).
  - HW_REV is checked against HW_REV_STRAP.
  - The USB block is compared part by part with the carrier.
  - INTERFACE-PARTS-TO-MODEL is narrowed (oi:45).
  - No placeholder is modelled. The MIDI IN receiver, the MIDI OUT connector and the I2C connector are named in `midi-i2c.ts:14-22` with their open rows.
- ⚠️ Cannot verify from the diff:
  - **The recorded check results.** I did not re-run them: verify.sh 17 PASS, the carrier page's sha256, the module's verify-root, and the full `bun test`. The report records them (report lines 348-358).
  - **The drawing of U_ISO_M's `power` unit, for Task 9 to check.** The `power` unit has to reach KiCad unit 4 of `h7-platform:SN74LVC3G34DCT`. The intent is built by pin number (`tools/draught/intent-from-network.ts:112-121`), so the netlist is right whatever the units are called. Whether copperhead places unit 4 is something Task 9 has to look at. The Object.entries order happens to put "power" last, after "1", "2" and "3".
  - **CR-PEDAL-DIGITAL-READINGS is still a draft.** The implementer wrote it (decisions.md:2213, "for the controller to adopt or strike"). It is not a ruling until the controller adopts it.

### Strengths

- **Transcription is accurate and checked against the text.** Each PartExpectation quotes text that its cited line has to contain. I read the cited lines and found no part, value or connection that a line does not support.
- **The model's ids are tied to the population lists** (`controls.ts:577-590`). The controls block throws when VARIANT_POSITIONS changes shape, so the exempt ids cannot drift away from the ids in the model.
- **The usb block is pinned to the carrier on electrical identity**: kind, parameters, part and the net on every pin (`h7-pedal-usb.test.ts`, the `identity` function and the third test). This is stronger than the brief asked for.
- **The sai_iso direction test reads pin types from the data-sheet pin tables** (PEDAL_PIN_TABLES). It does not assume from the pin names which side is the input.
- **Refusals name what is missing and why.** See `build.ts:288-296`, `sai-iso.ts:1104-1113`, `midi-i2c.ts:849-860` and `usb.ts:1183-1185`.
- **The value-notation widening has a test on each side**: 10M formats and 1.05e7 refuses (`tests/kicad/value-notation.test.ts`). It is sourced to chk:196, "10 MΩ to GND".

### Focused checks run (one per named risk)

**(1) Transcription.** I checked more than forty components, each value and the net on every pin, against the lines read on disk.

| Block | Components | Checked against | Result |
| --- | --- | --- | --- |
| codec | U_CODEC (all 28 pins), R_MODE 220k, R_FMT 4.7k, R_DEMP 4.7k, six decoupling caps, R_BCK, R_LRCK, R_DOUT | chk:87-110; analog:370 and :486 | Match |
| codec_sup | U_CVDD, D_CVCL, R_CBLD, U_XO, U_CRST, R_CRST, Q_PFR | analog:63, :374, :387, :401 and :407; parts:97-104 | Match |
| sai_iso | U_ISO_M (inputs on the *_CODEC nets, outputs ISO_* to 470 ohm to CODEC_*, VCC 3V3_D); U_ISO_C (A = CODEC_DIN, Y = DIN_CODEC, VCC 3V3_CODEC); the four 47k to GND | arch:255-256; oi:45 | Match |
| usb | J_USB, R_CC1/2, R_SHLD, C_SHLD, U_ESD, C_VBUS, U_USBSW, R_USBEN, the divider, C_VBUS_SENSE | chk:207-214; arch:257-258 | Match. The test pins it identical to the carrier. |
| midi_i2c | U_MIDIDRV, R_TXPU 18.0k, Q_MIDI with source on 3V3_P, R_MGP 160, RA (four 130), RC 10, J_MIDI, the two 2.40k pull-ups | power:460 (R-26), power:413; parts:138-144; chk:217 | Match, MPNs included |
| expr_ref | U_REFBLK, Q_REFEN, R_ENG, R_CE, D_RCLAMP, R_REF, C_RING, the tip chain, R_DET and R_DET_PD, HW_REV | analog:307-314, :331, :335, :339-340, :347, :351; chk:196, :201 | Match |
| fsw_led and controls | — | power:415, :417, :458; chk:183, :187; analog:364; mech:300 | Match |

**(2) checkDefaultPopulation** (`population.ts`, diff lines 883-1057):
- **The three assertions are the brief's**:
  - MODE meets exactly the 220k, whose other end is pin 8's net (lines 986-995).
  - DEMP has the 4.7k pull-down and no resistor to pin 7's net (lines 997-1006).
  - Neither pin 1 nor pin 2 is joined to, or sits on, EXP_I2C_SCL or EXP_I2C_SDA (lines 1008-1019).
- **The I2C rule matches on the board as well as on the block alone.** Its literal net names are the board's: `contractNet` returns its argument unchanged (`pedal/nets.ts:47-56`).
- **Each of the three controls fails without its check.** Each expects exactly one finding that names its test-only part. Deleting a rule leaves `[]`, and the assertion fails.
- **The exemption is exactly VARIANT_PART_IDS**:
  - `checkDefaultPopulation` passes VARIANT_PART_IDS and nothing else (line 1056).
  - The "less sw_btn4" control leaves exactly that one finding.
  - The control with a pot and a button outside the list is rejected.
- **The both-fits rule (concern 1) is sourced.**
  - arch:230: a button fit "pulls up to 3V3_D", and "a pot and a button both fitted (which the overlapping footprints prevent)".
  - mech:298: "a pot and a button cannot both be fitted".
  - The rule's signature (a pot's wiper net that also carries a switch, or a resistor to 3V3_D) is that union.
- **The both-fits rule can pass a wrong fit.** Minor 2 below has the detail.

**(3) The class-1 NOT_FITTED_PARTS are absent, structurally as well as by id.**
- CODEC_MODE carries only r_mode and the codec.
- CODEC_DEMP carries only r_demp and the codec.
- CODEC_FMT carries only r_fmt and the codec.
- No part touches EXP_I2C_* except the two pull-ups in midi_i2c.
- CODEC_RST_N carries u_crst, r_crst (to 3V3_CODEC), q_pfr and codec pin 15, and has no resistor to GND.
- `CODEC10_SHEET_NOTE` exists, verbatim from chk:105 (`circuits/h7-platform/pedal-population.ts:109-110`). `codec.ts:481-485` points to it for Task 9's page note.

**(4) CR-PEDAL-DIGITAL-READINGS** (decisions.md:2190-2214, read at HEAD):
- **No bullet contradicts a source.** Each of these reads a point the sources leave open:
  - EN tied to IN, and pin 4 open, both from SBVS386E Table 5-1 as fetched;
  - Q_PFR's source on GND;
  - the decoupling capacitors' ends;
  - U_ISO_M's gate order;
  - the `power` unit;
  - the U_ISO_C bias, from arch:256's "static low";
  - the jack's TN and SN;
  - the order of the EXPR_DETECT 100k;
  - the PESD orientation;
  - the follower and its filter order;
  - the LED pull-down, from R-13's formula;
  - the USB names;
  - the page for the 3V3_D pad;
  - the MIDI ports.
- **One bullet cites the wrong line** (Minor 3).
- **The label and costs.** The entry carries the label once, and one "Costs if wrong" line with a clause per bullet. The `power` unit bullet and the U_EXP follower bullet have no cost clause (Minor 4).
- **No bullet is an invention.**

**(5) The shared changes:**
- **SN74LVC3G34 `power` key.** `lib/kicad/unit-pins.ts:108` checks `symbolPins.package` against `Object.keys(component.pins)`. An `ic` has no package pins, so `package: {GND, VCC}` would have been refused as "not pins of the package" (lines 52-60). The change is therefore necessary. Nothing else reads SN74LVC3G34. It appears only in pedal-parts, the pin tables, sai-iso and the pedal tests, so neither the module nor the carrier is touched.
- **value-notation.** The change only admits a value that used to be refused, which is exactly 10M. Every existing board formatted 10M or above as an error, so no committed page's value text can change, and the module and carrier round trips are unaffected. The only value that needs it is the expr_ref r_tip_pd, 10M (chk:196, analog:335).

**(6) UNDRAWN_CONNECTOR_NETS**:
- **It is consistent with the plan.** The plan says the connector is "left undrawn, the page says so", at plan lines 158 and 373, and CR-PEDAL-MIDI says the same.
- **Task 9 has an ERC risk on these two nets. I did not test it, and neither did the implementer.**
  - MIDI_PIN5 is a net of one pin, RC.1, plus the block's hierarchical label.
  - On midi_i2c's one-block root, and on the pedal root in Task 11, each of the two nets becomes a sheet pin that goes nowhere.
  - The SPARE nets are not a precedent. They are root ports too, but each reaches an interface socket pad on the root, so nothing is left dangling.
  - Task 9 should expect a dangling sheet-pin or dangling-label finding, and possibly a single-pin-label warning on MIDI_PIN5.
  - That finding has to be cleared or ruled. It must not be suppressed silently.
  - The page also needs a text note naming MIDI-OUT-CONNECTOR, the CA-033 ferrites and MIDI-IN-RECEIVER-STOCK. Plan line 292 puts that note in the page's RECORD.md section.

**(7) The expression jack's TN and SN (concern 6)**:
- **No modelled net depends on the Neutrik contact map.** TN and SN are both NC.
- **What depends on it is EXP_RN** (to R_DET, to EXPR_DETECT), together with the R-RN contact closed with no plug.
  - The contact behaviour is a source fact (analog:340).
  - The letter names are the installed symbol's, and the docs use the same letters elsewhere: chk:151, "R, RN and SN open", and chk:168, "TN, R, RN and SN open".
- **No document in docs/h7-platform states which physical contact each letter is.** The question is a symbol and footprint one (does the symbol's RN pad sit on the real ring-normal leaf?), so it binds at layout, not in this model. It is still unverified and should be recorded as open (Minor 5).

**(8) Net lists, sizes and typing**:
- **SOCKET_ONLY_NETS** is down to SPARE1-5 and RELAY_EN (`pedal-board.ts:111-120`).
- **AWAITING_NETS** no longer has 5V_A_CODEC. It now holds VIN* and VOUT*, which wait for Task 10 (lines 130-135). The existing test checks that each waits on a block not yet built.
- **The new SHARED_NETS tests** assert the 3V3_D, VREF_A, 3V3_CODEC, 5V_A_CODEC and PF_TRIP lists. The existing test checks over the whole board that each shared net reaches exactly its listed built blocks.
- **File sizes**: the largest changed file is `lib/kicad/value-notation.ts`, 341 lines and pre-existing. `pedal-board.ts` is 194 and `population.ts` 169.
- **Typing**: no `any`, no type-assertion `as`, no ts-ignore in the added lines. The only `as` is `as const`, which is not a type assertion.

### Issues

#### Critical (Must Fix)

None.

#### Important (Should Fix)

1. **A network with no codec passes the population check silently** (`circuits/h7-platform/pedal/population.ts:975`, `if (codec === undefined) return []`).
   - With no PCM3060 by MPN, the codec assertions are skipped without a word, and `checkDefaultPopulation` reports a pass.
   - This is the failure CLAUDE.md names: "A skipped check must never look like a passing one".
   - The check exists to guard issue 33 P1 on the board, and the only two callers, the board and the codec block, both contain the codec.
   - **Fix:** return a finding when there are zero codecs, as there already is for more than one (line 973).

#### Minor (Nice to Have)

1. **No structural rule for R_RST_PD** (`population.ts:1023-1028`).
   - The class-1 entry `codec_rst_pulldown` is caught only by id.
   - A pull-down from CODEC_RST_N to GND under any other id (r_rst_pd, for example) would pass.
   - The model does not carry one today: I checked by hand.
   - **Fix:** add the rule "CODEC_RST_N meets no resistor to GND", with a control.

2. **The both-fits exemption is not paired by position, and the rule ignores a pull-up to VREF_A** (`population.ts:1039`).
   - Exemption is per id, not per position. rv_pos1 on POS4_NODE beside sw_btn4 would be exempt.
   - baseId strips any block prefix, so an `r_pu1` in any block is exempt.
   - arch:230's other half, a button fit pulling up "never to VREF_A", is not checked. The controls block test does pin r_puN to 3V3_D.
   - **Fix:** exempt only pairs from the same VARIANT_POSITIONS entry.

3. **A ruling cites the wrong line** (decisions.md:2203, CR-PEDAL-DIGITAL-READINGS, the 33 ohm bullet).
   - It says BCK1/BCK2 and LRCK1/LRCK2 "are joined at the codec ... (schematic-checklist.md line 106)". Line 106 does not say joined.
   - architecture.md:213 does: "BCK1/BCK2 tied and LRCK1/LRCK2 tied".
   - The same holds for u_codec's provenance (`codec.ts:521-523`) and the expectation that cites "decisions.md:2203" for the join.
   - Only where the join sits relative to the 33 ohm is a reading.
   - **Fix:** cite arch:213.

4. **Two bullets have no cost** (decisions.md:2212). The "Costs if wrong" line has no clause for the `power` unit bullet (2201) or the U_EXP follower bullet (2207).

5. **The Neutrik contact map is left unrecorded** (decisions.md:2204).
   - The ruling says only "no document uses them".
   - Under the global constraints, what depends on an unfetched data sheet stays open and says so. Here that is RN's physical identity, which feeds EXPR_DETECT.
   - **Fix:** add a clause saying that Neutrik's data sheet was not fetched, and what that leaves open.

6. **`withMpn` is copied four times** (`codec-sup.ts:421`, `expr-ref.ts:664`, `fsw-led.ts:748`, `midi-i2c.ts:833`). The same one-line helper is in each file. It belongs in `pedal/build.ts` beside the other helpers.

7. **codec.ts takes its VDD net name from the IFMD constant** (`codec.ts:498`, `const VDD = PCM3060_VALUES.ifmd`). It works because IFMD goes to VDD. But the VDD net's name now depends on what a strap ruling says pin 27 is tied to.

8. **The report misnames U_XO's part.** It says U_XO is "X1G0041710019, drawn with the SG-5032CAN stand-in" (report line 54). The code uses `SG_210STF`, and I cannot see in the diff which stand-in symbol is used. The report needs correcting. The code does not.

### Assessment

**Task quality:** Needs fixes.

**Reasoning:** The transcription holds against every line I checked, and the not-fitted options are absent both by id and in structure. The population check implements the brief's three assertions with controls that really fail without them. One fix is needed before the check can be trusted as a gate: it passes silently when no codec is present (Important 1). The Minor items are a mis-cited line, missing cost clauses, and some tightening of the check.
