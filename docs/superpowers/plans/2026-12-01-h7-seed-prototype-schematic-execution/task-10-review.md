Task 10 review: the board, its manifest, and its drawing pages (26e31cbf..ff358db1)

### Spec Compliance

- ✅ `h7SeedPrototype()` includes all 13 blocks once, each port bound to the root net of its own name. The one exception is adc_drv IN_FOLLOW_x -> CODEC_IN_x, which is Task 6's binding (circuits/h7-seed-prototype/board.ts:230-276). The test pins both the binding and the exception (tests/circuits/h7-seed-prototype.test.ts:888-892).
- ✅ The codec path is six pages through `codecPathParts()` (blocks/codec-path.ts:158-169), because include() refuses nesting. The ids match Task 6's, and CODEC_PATH_IDS is checked against the board's block membership (test:936-943).
- ✅ DESIGNATORS, PIN_NUMBERS and PAGE_GROUPS follow the h7-pedal pattern, one caption per block. Designators are tested complete, unique and letter-matched (designators.ts; test:915-928, 1094-1096).
- ✅ (accepted under the ruling) `drawingPages()` is `drawingPagesFromNetwork(...)` (board.ts:294-296). It refuses because 190 parts have no symbol, and `test.failing` marks that (test:1134-1136). The stand-in test shows all 13 blocks lowering (test:1108-1117).
- ✅ MANIFEST:
  - seed-default sets every CODEC_PATH_IDS part not fitted, the SG-210STF included;
  - board-codec fits everything;
  - there is no oscillator alternative, per the controller;
  - selectors are on `seed` and `codec` respectively;
  - usbLinks is "off" in both (manifest.ts:458-464).
- ✅ The 64 control-fit combinations are swept. `populationFindings` loops both configurations inside one call, so every combination is checked in both. The bare MANIFEST throws on pos1_fit (manifest.ts:470-480; test:958-963, 932-934).
- ✅ AUDIO_PATHS, Seed side. I checked these waypoint by waypoint against audio-in.ts, audio-out.ts and bypass.ts.
  - Input: jack T (IN_TIP_x), then k_byp_in COM 3 -> NO 4 (FX_IN_L), then R_RF -> C_IN -> R_DIV_TOP -> U_IN in+/out (IN_COMMON). The selector merges that with SEL_SEED, then R_LIN -> U_LVL in-/out -> R_S -> C_SEED -> socket A pad 16/17.
  - Output: socket A pad 18/19 -> C_SO -> R_OLIN -> U_OLVL in-/out (SEL_OUT_SEED, merged with the centre) -> C_OIN -> U_OCOM in+/out -> R_S -> C_DC -> k_byp_out NO 4 -> COM 3 -> jack T.
  - Every series part is a waypoint. No path steps through a connector, and none names a selector pin. Each depends on the selector join.
- ✅ AUDIO_PATHS, codec side (manifest.ts:568-599), checked against adc-drv.ts:43-63, codec.ts:57-60 and the diff block (codec-path.ts:88):
  - input: ADC driver C_AC -> R_IN -> U_ADC in-/out -> R_O to VINL 25 / VINR 26;
  - output: one path per leg, VOUT+ 20/18 -> C_AP -> R_D1 -> in-, and VOUT- 19/17 -> C_AM -> R_D2 -> in+, then U_OUT out (CODEC_OUT, merged with the centre) into the common output tail.
- ✅ Digital paths (manifest.ts:606-631), checked against sai-iso.ts:35-63 and seed.ts:
  - DOUT 3, LRCK 4 and BCK 5 run through the codec's 33 ohm, U_ISO_M gate 1/2/3 A->Y and R_ISO 470 ohm to socket B pads 12/14/15, which are pins 32/34/35;
  - DIN runs from pad 13 (pin 33) through U_ISO_C 2->4 to codec pin 12;
  - the clock runs from U_XO pin 3 to SCKI1 6 and SCKI2 9.
- ✅ The relays are energised in every path. Each relay crossing is a coils-on COM-NO pair, exactly two per audio path. A control routed COM->NC is refused with an exact-string assertion (test:1039-1065). Bypass is never an audio path.
- ✅ Waypoint rule enforced (population.ts:pathFindings): one pin per waypoint; consecutive waypoints share a net or are two pins of one fitted component and unit; a step through a connector is refused.
- ⚠️ drivers: the list is complete, and the test asserts a driver on each OUTPUT selector's pin-1 and pin-3 nets (test:1018-1029). The controller asked for this on "each selector's pin-1 and pin-3 net". For the INPUT selectors the implementer asserts the centre instead. Their pin 1 feeds R_LIN and pin 3 feeds C_AC, so no driver exists there and the literal demand cannot be met truthfully (confirmed in audio-in.ts:104-112). The deviation is recorded in CR-SEED-BOARD. Acceptable, but the controller should know its instruction was narrowed.
- ✅ Negative controls, each asserting the text of its finding (test:971-1001):
  - pos1 pot with panel_r_pu1 fitted;
  - SG-210STF not fitted in board-codec, reported as a broken clock path (the controller's replacement for "both oscillators");
  - an SMD part fitted in seed-default;
  - VINL rewired;
  - both sides of an output selector joined.
- ✅ checkInterface("prototype") has no mismatches (test:900-902). USB links are off, and the test asserts four distinct link nets, so the check could fail (test:950-956).
- ✅ The project footprint library is passed to the through-hole check. A test shows the check throws without it (population.ts:684-713; test:965-967).
- ✅ Builder-visible notes are in PAGE_NOTES: the io page carries the cross-shunt hazard and pin 11, and the seed page carries the pin 11 line (board.ts:278-291; test:1098-1106).
- ✅ The Makefile is byte-identical to boards/h7-pedal/Makefile. perfboard.json without sch/netlist is sound:
  - h7-pedal's declaration at 00ce2734 had the same shape;
  - tools/perfboard/declaration.ts requires sch and netlist as a pair;
  - the test-file name is the one make/board.mk:119 `NETLIST_TEST` requires.
  Both departures are recorded in decisions.md CR-SEED-BOARD.
- ✅ Pin 38 in board-codec (U_ISO_M and C_ISO_M) is accepted by the ruling. The test pins it to exactly those two parts (test:1086-1090).
- ✅ d7ce48db is behaviour-preserving for Task 6:
  - codecPathBlock() is now built from codecPathParts();
  - PF_TRIP is renamed to GND inside codec_sup, with a guard that throws if codec-sup.ts's ports change;
  - tests/circuits/h7-seed-prototype-codec-path.test.ts is unchanged in this range and still asserts Q_PFR's gate on GND and no member on PF_TRIP (lines 142-145). It passes.
- ✅ No file under circuits/h7-platform/, drafted/ or tests/fixtures/ changed in 26e31cbf..ff358db1, so the committed pages' sha256 cannot have moved.

### Verification I ran (focused)
- `bun test` on h7-seed-prototype.test.ts, -codec-path.test.ts and -population.test.ts: 59 pass, 0 fail. `bun run typecheck`: clean.
- Series-part deletion, with a scratch script, on a mixed pot/button fit. The baseline had 0 findings; each change below was reported:
  - seed-default, not fitted: audio_in_r_lin_l, audio_out_c_oin_r, audio_in_c_seed_r, bypass_k_byp_out (all four paths' relay steps);
  - board-codec, not fitted: adc_drv_r_o_l, diff_r_d2_r (only the VOUTR- leg), sai_iso_r_iso_lrck, sai_iso_u_iso_c, codec_r_bck;
  - audio_out_r_s_l deleted from the network outright: reported as "not on the board" in the Seed path and both codec-out L legs;
  - R_RF_L's b pin moved onto FX_IN_L: "share no net" in both input paths;
  - pull-up named in the pot option: "both options fitted" in both configurations;
  - board-codec with the input selectors left on `seed`: the codec-in paths broken at u_in.out -> c_ac.a.

### Strengths
- The paths are a real signal-path proof, not connectivity:
  - every series part is a waypoint;
  - each path depends on the selector join of its configuration;
  - the relay contacts are named from RELAY_CONTACTS rather than retyped.
- The codec output is checked per leg, so losing either leg's coupling cap or resistor is caught.
- Every negative control asserts its specific finding text, not merely a non-empty list.
- Departures (test name, the missing sch/netlist pair, the input-selector driver narrowing, PF_TRIP moved into the block, pin 38) are recorded in decisions.md with reasons.
- withPfTripOnGround refuses loudly if codec-sup.ts changes shape, instead of guessing.

### Issues

Critical: none.

Important: none.

Minor:
1. The drivers "control" test (test:1031-1035) only shows that the pin-1/pin-3 assertion would fail without diff_u_out. Nothing runs the completeness loop (test:1007-1016) against a deficient list to show it can fail. It also covers only `opamp` outputs; any `ic` output on a selector net is out of its reach. None exists today.
2. The test.failing comment (test:1130) says "Task 10 report, NEEDS_CONTEXT". The report's status is DONE_WITH_CONCERNS, and the controller has moved the symbols to Task 10b. decisions.md "Open: symbols" also predates that ruling. Both should name Task 10b, so the next agent finds the owner of the work.
3. In the designator test the letter fallback is "J" for any unrecognised kind/id prefix (test:925). A future part of a new kind would be expected to be a J, not refused. A refusal would be the stronger form.
4. `populationFindings`'s new `projectLibraries = {}` default mirrors `isThroughHole`. It is not silent, because an unknown nickname throws, and the test covers it. Still, a required parameter would make every caller state its libraries.
5. Feedback parts (R_LF, RV_LVL, R_FA, R_FO) are off the waypoint chains by design (series-only), so leaving one unfitted is not reported. This is consistent with Ruling A and the brief. Noted only so nobody reads the path check as covering stage gain.

### Assessment

Task quality: Approved.

The population check meets the brief and the controller's additions:
- the paths follow the signal through every series part, and the energised relay contacts are the only relay steps;
- the deletion runs show that a single missing series part on any chain is reported;
- the 64-combination sweep runs in both configurations and carries controls that fail it;
- the shared-code changes in d7ce48db keep Task 6's assertions intact;
- the h7 models and pages are untouched.

drawingPages() and pin 38 are covered by the controller's rulings. The input-selector driver narrowing is physically forced and recorded. The minor items are tidy-ups, and none undermines the evidence.
