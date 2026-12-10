Task 10 report: the board, its manifest, and its drawing pages

Status: DONE_WITH_CONCERNS. One requirement could not be met within this task: `drawingPages()` throws, because 190 of the
board's 299 parts have no KiCad symbol. No task in the plan assigns them. Everything else in the brief and the controller's
carries is done and tested. The symbols need a controller decision (see Concerns 1).

Commits (pushed, branch feature/digital-pedal-platform)
- d7ce48db: h7 Seed prototype: codec path as six includable blocks; population reads project footprints
- ff358db1: h7 Seed prototype: the board, its manifest, and its drawing pages

What was built
- circuits/h7-seed-prototype/board.ts (114 lines)
  - `h7SeedPrototype()`: 13 blocks, each included once, in this order:
    power, seed, bypass, audio_in, audio_out, codec, codec_sup, sai_iso, adc_drv, supply, diff, panel, io.
  - 299 components.
  - Every port is bound to the root net of its own name, except adc_drv's IN_FOLLOW_L/R. Those are bound to CODEC_IN_L/R, as Task 6 binds them.
  - The codec path is six pages, not one. include() refuses a nested network ("Include the inner blocks directly in the
    parent instead"), so the board includes `codecPathParts()` directly, under Task 6's prefixes, so the ids are Task 6's.
  - `SOCKET_ONLY_NETS = ["USB_EN_N"]` is a root port. Its only member is socket A pad 11.
  - Exports:
    - `PIN_NUMBERS` (the pedal's), `PAGE_GROUPS` (one caption per block; codec-path captions say "board codec build only"), `drawingPages()`;
    - `DESIGNATORS`, re-exported from designators.ts;
    - `PROJECT_SYMBOL_LIBRARY`, the h7-platform library, which the reused pedal parts need;
    - `BOARD_SOCKETS` (seed_j_seed_a/b);
    - `PAGE_NOTES`: io gets all four `USB_NOTES`, including the cross-shunt hazard and pin 11; seed gets the pin 11 line;
    - `NOTES`: each note once, for Task 12.
- circuits/h7-seed-prototype/designators.ts (95 lines)
  - J1/J2 are the Seed sockets, then numbering runs in block order. Letters: J connectors, jacks and headers; K relays; Q MOSFETs; U ICs, op-amps and regulators;
    SW switches; D diodes and LEDs; RV pots and trimmers; R; C.
  - Generated once by a scratch script, then committed as literal data. It is not regenerated.
- circuits/h7-seed-prototype/manifest.ts (242 lines): MANIFEST, BOARD_CONTROL_FITS, withControlFits, CONTROL_FIT_COMBINATIONS (64),
  CODEC_PATH_IDS, SELECTORS, AUDIO_PATHS.
- boards/h7-seed-prototype/Makefile (copied from h7-pedal) and perfboard.json: `{"kind":"pcb","circuit":"../../circuits/h7-seed-prototype/board.ts","export":"h7SeedPrototype"}`.
  `make -C boards/h7-seed-prototype check` passes: the build validates with 299 components, then the board test runs.
- tests/circuits/h7-seed-prototype.test.ts (31 tests, 1 of them `test.failing`).
- Changes to shared code:
  - blocks/codec-path.ts: adds `codecPathParts()`; PF_TRIP is now tied by renaming the net, see the rulings.
  - population.ts: `populationFindings` takes an optional `projectLibraries` argument (default `{}`, as `isThroughHole` defaults it) and passes it to the through-hole check.
- docs/h7-seed-prototype/decisions.md: new section "The board (plan Task 10)" with CR-SEED-BOARD, which carries every ruling below and the CR-SEED-PF-TRIP amendment.

The manifest as declared
- seed-default:
  - notFitted = CODEC_PATH_IDS: every component of codec, codec_sup, sai_iso, adc_drv, supply and diff, the SG-210STF (codec_sup_u_xo) included;
  - every selector (audio_in_sel_in_l/r, audio_out_sel_out_l/r) on `seed`;
  - usbLinks "off".
- board-codec: notFitted = []; every selector on `codec`; usbLinks "off".
- No oscillator alternative (CR-SEED-OSCILLATOR fix round 1).
- alternatives: the six `pos<n>_fit` from panel.ts CONTROL_FITS, with ids prefixed `panel_`.
- `MANIFEST.choices` names none of the six, because the fit is per effect with no default (pedal-population.ts:13).
  - So `populationFindings(MANIFEST)` throws naming pos1_fit, and a test asserts that.
  - `withControlFits(MANIFEST, fits)` makes a build's manifest. The test sweeps all 64 combinations in both configurations.
- usbLinks: "off" needs no pin pairs, because the network as modelled has each link pin on its own net. The test asserts that the four
  usb_links pins are on four distinct nets in the fitted Seed default. "fitted" still throws in fittedNetwork. Not implemented.

The audio paths as declared (waypoint chains, relays energised)
- Each relay is crossed as two waypoints from `RELAY_CONTACTS["coils on"]`: COM then NO on k_byp_in, NO then COM on k_byp_out. Pole A is L, pole B is R.
- seed (4 paths):
  - Input: jack T -> k_byp_in COM/NO -> r_rf, c_in, r_div_top -> u_in in+/out -> (selector centre joined to pin 1) -> r_lin -> u_lvl in-/out -> r_s -> c_seed -> socket A pad 16/17.
  - Output: socket A pad 18/19 -> c_so -> r_olin -> u_olvl in-/out -> (pin 1 joined to the centre) -> c_oin -> u_ocom in+/out -> r_s -> c_dc -> k_byp_out NO/COM -> jack T.
- codec (6 paths):
  - Input, L and R: as above up to u_in out -> adc_drv c_ac -> r_in -> u_adc in-/out -> r_o -> PCM3060 VINL 25 / VINR 26.
  - Output, per channel, one path per leg; each joins the common output tail above:
    - VOUT+ (20 for L, 18 for R) -> c_ap -> r_d1 -> u_out in-/out;
    - VOUT- (19 for L, 17 for R) -> c_am -> r_d2 -> u_out in+/out.
- digital (6 paths):
  - DOUT 3, LRCK 4, BCK 5: codec pin -> codec r_* 33 ohm -> u_iso_m gate 1/2/3 A->Y -> r_iso_* 470 ohm -> socket B pad 12/14/15 (pins 32/34/35).
  - DIN: socket B pad 13 (pin 33) -> u_iso_c 2->4 -> codec pin 12.
  - Clock: u_xo pin 3 -> codec pin 6, and u_xo pin 3 -> codec pin 9.
- drivers (7):
  - per channel: audio_in_u_in out, audio_out_u_olvl out and diff_u_out out;
  - codec_sup_u_xo pin 3.
  The input selectors' outer pins carry no driver: pin 1 feeds R_LIN and pin 3 feeds C_AC. Only their centre can be listed.

Tests (tests/circuits/h7-seed-prototype.test.ts)
- The board:
  - 13 blocks in order, each component in exactly one block;
  - the port bindings, with the IN_FOLLOW exception;
  - Q_PFR's gate is on GND, and there is no PF_TRIP port;
  - `checkInterface(h7SeedPrototype(), "prototype", sockets).mismatches` is empty;
  - socket-only nets;
  - every component has a footprint;
  - designators are complete and unique, and each letter matches its part.
- Manifest:
  - the bare MANIFEST throws on pos1_fit;
  - the codec-path ids, the selectors, and "Seed default leaves the USB data links off";
  - the 64-combination sweep is empty in both configurations, with PROJECT_FOOTPRINT_LIBRARIES;
  - without the project library, the check throws naming h7_seed_prototype.
- Negative controls, each reported:
  - pos1 pot with panel_r_pu1 still fitted (both options fitted);
  - board-codec with the SG-210STF not fitted (the clock path is broken: "not fitted in board-codec");
  - seed-default fitting codec_r_dout (not through-hole);
  - PCM3060 pin 25 rewired (the codec in L path is broken);
  - an output selector joined to both sides (two outputs on one net, u_olvl.A.out and diff_u_out.A.out).
- Drivers:
  - complete: every op-amp output on any selector pin's net is listed;
  - each output selector's pin 1 and pin 3 nets each carry a listed driver, and each input selector's centre does;
  - control: with diff_u_out dropped from the list, the codec side of sel_out_l has no listed driver.
- Paths:
  - every relay step is a coils-on COM-NO pair, exactly two per audio path;
  - control: a step routed COM->NC is refused;
  - the Seed paths end at pins 16-19, and the SAI paths at 32-35.
- Per configuration:
  - VA_PROTO has 5 op-amp packages in seed-default (= VA_ALLOCATION.opampPackages) and 6 in board-codec, the sixth being diff_u_out;
  - pin38Findings is empty for the fitted Seed default. In board-codec the only pin-38 loads are sai_iso_u_iso_m and sai_iso_c_iso_m.
- Pages:
  - one caption per block;
  - page notes;
  - with test-only stand-in symbols, every block lowers to its page (13);
  - the declaration loads, and the module exports drawingPages and PROJECT_SYMBOL_LIBRARY but no drawingIntent;
  - `test.failing("drawingPages() returns one page per block")`.

TDD
- I sketched board.ts and manifest.ts before the test file. That breaks the TDD order, and I am saying so.
  - RED was recorded by running the new test file in a detached worktree at HEAD (26e31cbf).
  - Result: "Cannot find module '../../circuits/h7-seed-prototype/board.ts'", 0 pass, 1 fail.
  - The behavioural REDs came on the first real run:
    - 10 failures: CONTROL_FITS ids were unprefixed ("names component rv_pos1, which the network does not hold");
    - 1 failure: the usb_links id lacked the `io_` prefix.
  - Both were fixed in manifest.ts and the test.
- GREEN: 31 pass, 0 fail (645 ms). `make -C boards/h7-seed-prototype check` passes.
- Each negative control asserts the text of its specific finding. That makes it a check that could fail, not just a non-empty list.

Full-suite result
- `bun run typecheck`: clean.
- verify.sh: 17 PASS.
- `bun test`, full suite:
  - First run: 3877 pass, 2 fail.
    - One was the pre-existing tests/stripboard/temp-scratch.test.ts failure (schgen-trial/comparator-controls.test.ts).
    - The other I caused: tests/kicad/symbol-names.test.ts swept the stand-in symbol name "Test:StandIn" out of my
      test and could not find it installed.
  - Fixed: the stand-in is now Device:R, an installed name. symbol-names plus the board test give 41 pass, 0 fail.
  - The only failure left is the pre-existing one.
- tests/circuits/drafted-kicad-round-trip.test.ts: 18 pass, 0 fail. No committed h7 page was touched.

Rulings made here (CR-SEED-BOARD in decisions.md)
- Codec path included as six blocks; adc_drv IN_FOLLOW -> CODEC_IN; USB_EN_N a root port.
- CR-SEED-PF-TRIP amended:
  - The tie moved inside the block. withPfTripOnGround renames codec_sup's PF_TRIP net to GND and drops the port.
  - Why: binding both the PF_TRIP and GND ports to GND makes drawingPagesFromNetwork refuse "two ports on one parent net". The carrier hit the same thing and gave PF_TRIP its own net.
  - The connectivity is identical, and Task 6's 13 tests pass unchanged.
- Control fits are swept, not fixed; the bare MANIFEST refuses.
- Each codec-output leg is its own path; there are two clock paths; DIN runs in its driven direction.
- Declaration without `sch`/`netlist`. This departs from the controller's carry ("sch":...): `sch` and `netlist` must be declared as a pair, and a declared `sch` that does
  not exist makes `make check` fail. The h7-pedal's declaration also had no `sch` until Task 11b drew it. Task 11 adds the pair:
  drafted/h7-seed-prototype/h7-seed-prototype/<root>.kicad_sch and tests/fixtures/h7-seed-prototype.net.
- Test file named tests/circuits/h7-seed-prototype.test.ts, not -board.test.ts, because make/board.mk's pcb `check` runs
  tests/circuits/<board>.test.ts.

What Task 11 needs to know to draw
- `make -C boards/h7-seed-prototype draw` will find the board, and resolveDrawingPages picks up `drawingPages`.
  `drawingPages()` throws today, at power_j_dc: "has no part.symbol". Before drawing, someone must assign:
  - a KiCad symbol for each of about 60 distinct part specs (190 components), verified on disk and pin for pin against its data sheet.
    - Generic: Device:R / C / C_Polarized / D / D_Schottky / D_Zener, R_Potentiometer_Trim, Conn_01x03 / 02x02 / 01x07, SW_Push.
    - Not generic: TLC2272ACP, MCP6002, G6K-2P-Y relay, TN0702 / LP0701 TO-92 (pin order S/G/D per CR-SEED-RELAY-DRIVER-PINS), LM2940CT-12,
      R-78E3.3, SN74HC125N, H11L1M, PJ-057AH, SJ1-3523N.
  - `symbolPins` for the TLC2272 and MCP6002 duals. They are multi-unit, and PIN_NUMBERS.opamp numbers only a single op-amp.
  - pin numbers for the SJ1-3523N's T/R/S. PIN_NUMBERS.connector has no T/R/S, and letters are refused as pin numbers.
  - A structural question for the SN74HC125N: the model has u_mididrv as one `ic` unit with pins 1-14. A stock 74HC125 symbol is
    multi-unit, so one side or the other has to give.
- Once symbols are set, the stand-in test shows all 13 blocks lower, with ports and captions, and no double-bound parent nets.
- Page notes to write in the repair pass: PAGE_NOTES.io (4 lines) and PAGE_NOTES.seed (the pin 11 line). Bind them with a test like
  tests/circuits/h7-pedal-codec-note.test.ts.
- Register the board in drafted-kicad-round-trip and add the sch/netlist pair to perfboard.json once the root exists.

Concerns
1. Symbols are not assigned (see above). The drawingPages requirement is marked not delivered with test.failing. Assigning them
   is a pin-for-pin data-sheet task of about 15 non-generic parts, plus a model-shape question for the SN74HC125. I judged that
   outside this task's remit and did not attempt it. Controller: rule whether this is Task 10b or part of Task 11.
2. Pin 38 in the board-codec build. Task 6's reused `sai_iso` puts U_ISO_M (SN74LVC3G34) and C_ISO_M on 3V3_D (Seed pin 38),
   as the full design does. CR-SEED-IO says "Nothing on this board is on Seed pin 38". That is true only for the Seed default.
   The test pins the board-codec pin-38 loads to exactly those two parts. Whether a logic buffer's supply may sit on the unrated pin 38
   (contract S-2) is left to the controller, and recorded in CR-SEED-BOARD.
3. `populationFindings` gained an optional parameter that defaults to `{}`, mirroring `isThroughHole`. An unknown library
   nickname still throws, so the default is not silent. The test exercises both with and without the libraries.
4. Designators were generated once by a scratch script and committed as data. The test holds them complete, unique and
   letter-correct. Adding a part later means adding a designator by hand.

Files
- /Users/orion/work/audio-circuits-work/digital-pedal-platform/circuits/h7-seed-prototype/board.ts
- /Users/orion/work/audio-circuits-work/digital-pedal-platform/circuits/h7-seed-prototype/manifest.ts
- /Users/orion/work/audio-circuits-work/digital-pedal-platform/circuits/h7-seed-prototype/designators.ts
- /Users/orion/work/audio-circuits-work/digital-pedal-platform/circuits/h7-seed-prototype/blocks/codec-path.ts
- /Users/orion/work/audio-circuits-work/digital-pedal-platform/circuits/h7-seed-prototype/population.ts
- /Users/orion/work/audio-circuits-work/digital-pedal-platform/boards/h7-seed-prototype/Makefile
- /Users/orion/work/audio-circuits-work/digital-pedal-platform/boards/h7-seed-prototype/perfboard.json
- /Users/orion/work/audio-circuits-work/digital-pedal-platform/tests/circuits/h7-seed-prototype.test.ts
- /Users/orion/work/audio-circuits-work/digital-pedal-platform/docs/h7-seed-prototype/decisions.md
