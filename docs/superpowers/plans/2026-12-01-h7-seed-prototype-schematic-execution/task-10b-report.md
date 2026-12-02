Task 10b report: KiCad symbols for every part

Status: DONE (with the concerns below). drawingPages() returns one page per block and lowers all 13 without refusal.

Commits (branch feature/digital-pedal-platform, pushed)
- See the final summary line for the SHA: "h7 Seed prototype: KiCad symbols for every part" (one commit: tests, fixture,
  tables, parts, board, decisions together; RED was recorded before the implementation, see TDD).

Symbols assigned, by category (all names read from /Applications/KiCad/KiCad.app/Contents/SharedSupport/symbols)
- Own stock symbol:
  - MCP6002-I/P -> Amplifier_Operational:MCP6002-xP
  - R-78E3.3-0.5 -> Converter_DCDC:R-78E3.3-0.5
  - G6K-2P-Y-DC3 -> Relay:G6K-2 (the h7-pedal's relay symbol; same terminals 1-8 as G6K-2F-Y per K106-E1-11 p. 6)
  - 1N4148-TAP -> Diode:1N4148; 1N5819RLG -> Diode:1N5819; BAT43-TAP -> Diode:BAT43
  - H11L1M -> Isolator:H11L1 (its Datasheet field is onsemi H11L3M/D, the document the part was chosen from)
- Stand-ins with the same pin numbers (ruled in CR-SEED-SYMBOLS):
  - TLC2272ACP -> Amplifier_Operational:TLC272 (no TLC2272 installed)
  - SN74HC125N -> 74xx:74LS125 (no 74HC125 installed; 74xx has 74LS125, 74AHCT125, 74LVC125)
  - LM2940CT-12/NOPB -> Regulator_Linear:L7812 (no LM2940 installed)
  - TN0702N3-G -> Transistor_FET:Q_NMOS_SGD; LP0701N3-G -> Transistor_FET:Q_PMOS_SGD
  - 1N5242B -> Device:D_Zener (no 1N52xx in Diode; the h7-pedal's BZT52C12 uses the same generic)
- Connectors: PJ-057AH -> Connector:Barrel_Jack_Switch; SJ1-3523N -> Connector_Audio:AudioJack3;
  TSW-103 -> Connector_Generic:Conn_01x03; TSW-107 -> Conn_01x07; TSW-102-D (USB links) -> Conn_02x02_Odd_Even
- Passives: every resistor (MFR-25 via metalFilmResistor, VR25 10M/22M, ZOR 0R links) Device:R; ceramics, C0G,
  the 2 kV disc and the bipolar UES1H100MPM Device:C; aluminium ECA-1VM100, UPJ1V101MPD, UPJ1V220MDD
  Device:C_Polarized; PT6KV trimmers Device:R_Potentiometer_Trim
- Switches: B3F-1000 -> Switch:SW_Push
- Unchanged: parts kept from the full design (LED, NMJ6HCD2, TC-6610, RV16AF-41, Seed sockets, USB-C, footswitch
  header) and the whole codec path (h7-pedal parts). No circuits/h7-platform/ file was touched.

Pin maps and their sources (circuits/h7-seed-prototype/symbol-pin-tables.ts, cited per part; decisions.md CR-SEED-SYMBOLS)
- Duals (DUAL_OPAMP_PINS, parts.ts): A out 1, in- 2, in+ 3; B in+ 5, in- 6, out 7; package v- 4, v+ 8.
  TI SLOS190H p. 3-4 Pin Functions (P package); Microchip DS20001733L p. 11 Table 3-1 (PDIP). Symbol units read on
  disk: 1-3 unit 1, 5-7 unit 2, 4/8 unit 3 (named V-/V+; inputs named -/+).
- SN74HC125N: TI SCLS104F p. 3 Pin Functions: gate k OE/A/Y at 1-2-3, 4-5-6, 10-9-8, 13-12-11; GND 7, VCC 14.
  74LS125 symbol units 1-4 are the gates in that order, unit 5 GND 7/VCC 14; pin 1 is drawn as the inverted input
  at the gate's foot (read on disk).
- H11L1M: H11L3M/D Rev. 4 p. 1: 1 ANODE, 2 CATHODE, 3 unnamed (symbol type no_connect; model NC), 4 VO, 5 GND, 6 VCC.
- LM2940CT-12: SNVS769J p. 3 NDE: 1 IN, 2 GND, 3 OUT (tab pin 4 GND not on the 3-pad footprint). L7812 names IN/GND/OUT.
- R-78E3.3-0.5: RECOM R-78E-0.5 REV. 9/2025 p. I-3 Pin Connections: 1 +Vin, 2 GND, 3 +Vout; symbol names IN/GND/OUT.
- TN0702 / LP0701: DSFP-TN0702 C080813 p. 1 and p. 5; DS20005447A p. 6 Table 3-1: 1 S, 2 G, 3 D; symbols name S/G/D.
- G6K-2P-Y: K106-E1-11 p. 6, terminals 1-8 (roles per bypass-relay.md:97).
- PJ-057AH: data sheet p. 2 SCHEMATIC, 1 centre, 2 sleeve, 3 switch = Barrel_Jack_Switch's 1 (top bar), 2 (sleeve),
  3 (switch arrow), read on disk (CR-SEED-DC-JACK had already read this).
- SJ1-3523N: AudioJack3 numbers its pins T, R, S; the footprint names its pads T, R, S; data sheet SJ1-352XN p. 2 numbers
  terminals 1 sleeve, 2 tip, 3 ring, which neither symbol nor footprint uses. Board PIN_NUMBERS.connector gets
  T->T, R->R, S->S (MIDI_JACK_PIN_NUMBERS in parts.ts).
- Diodes: model cathode -> 1, anode -> 2 (PEDAL_PIN_NUMBERS.diode); every diode symbol used names 1 K, 2 A (asserted).
- Polarised caps: Device:C_Polarized pin 1 is +; every use has the model's `a` on the positive node (bulks rail->GND,
  C_VMID, C_VBO, C_VA_OUT, C_DC "+ toward the op-amp").
- Trimmers: POTENTIOMETER_PIN_NUMBERS (ccw 1, wiper 2, cw 3; CR-PEDAL-KINDS); R_Potentiometer_Trim's pin 2 is its side pin.

Model-shape changes
- None. The SN74HC125N stays one `ic` unit with pins 1-14. drawingPagesFromNetwork writes REF.<number> endpoints and
  never names a unit; copperhead's instance expansion (draughting/copperhead/src/kicad/draft/engine.ts, "instance
  expansion (multi-unit parts, #218)") places one instance per symbol unit with a referenced pin of its own. Every one
  of U_MIDIDRV's 14 pins is on a net or a no-connect, so all 5 units are placed, with gates 2-4 tied as the model ties
  them. So io.ts, pin38.ts and panel-io-figures.ts are unchanged.
- board.ts: PIN_NUMBERS is now the pedal's with T/R/S added to `connector` (typed PinNumbers).

The connectivity-unchanged test and how it can fail
- tests/fixtures/h7-seed-prototype-connectivity.json: the board's nets as sorted sets of `<component id>.<pin key>`
  (pin key `<unit>/<pin>` on a multi-unit part), net names dropped, plus the sorted no-connect pins. Captured at
  60840b49 (HEAD before this change) by computing `connectivity(h7SeedPrototype())` (tests/circuits/h7-seed-prototype-connectivity.ts)
  before any part was edited: 189 nets, 793 pin memberships, 31 no-connects.
- Why id.pin and not REF.PIN: at 60840b49 the duals had no symbolPins, so no REF.<number> netlist of the board could be
  computed there. The id.pin form catches any model pin moving to another net or to/from NC. A wrong symbol pin map does
  not change it; that is the data sheet table test's job.
- It fails if any pin moves: the negative control moves io_u_exp unit B's in- onto its in+ net and asserts the
  comparison is no longer equal.

Tests
- New tests/circuits/h7-seed-prototype-symbols.test.ts (18 tests): connectivity vs fixture; negative control; every
  part has a symbol that resolves (installed or h7-platform project library); drawingPages() lowers every block and
  every drawn endpoint (nets, no-connects, port pins) is a pin number of its part's symbol; per-MPN data sheet table
  (11 parts: model pin -> number via pinNumberFor, the symbol unit holding it, the symbol's pin name where it has one,
  and every model pin covered); diode K/A; every unit of every multi-unit symbol on every page has a referenced pin;
  the MIDI jack's T/R/S on the io page.
- tests/circuits/h7-seed-prototype.test.ts: `test.failing("drawingPages() returns one page per block")` is now `test`;
  its comment names Task 10b. The stand-in-symbol test is deleted (no part left for a stand-in; supersede means delete);
  unused imports dropped.

TDD
- RED: the symbols test file written first, run before any part edit: 2 pass (fixture equality, negative control),
  16 fail, each "component ... has no part.symbol".
- GREEN: after the assignments, 18 pass, 0 fail. Board test + symbols + symbol-names sweep: 58 pass, 0 fail.

Full-suite result
- bun run typecheck: clean.
- bun test (full): 3895 pass, 1 fail; the only failure is the pre-existing tests/stripboard/temp-scratch.test.ts
  (schgen-trial/comparator-controls.test.ts: 1 unnamed site). Commit 069a90b6, pushed.
- verify.sh: 17 PASS.
- tests/circuits/drafted-kicad-round-trip.test.ts: 18 pass, 0 fail.
- make -C boards/h7-seed-prototype check: 30 pass, 0 fail.

Files
- /Users/orion/work/audio-circuits-work/digital-pedal-platform/circuits/h7-seed-prototype/parts.ts (311 lines; no split needed)
- /Users/orion/work/audio-circuits-work/digital-pedal-platform/circuits/h7-seed-prototype/symbol-pin-tables.ts (new)
- /Users/orion/work/audio-circuits-work/digital-pedal-platform/circuits/h7-seed-prototype/board.ts
- /Users/orion/work/audio-circuits-work/digital-pedal-platform/tests/circuits/h7-seed-prototype-symbols.test.ts (new)
- /Users/orion/work/audio-circuits-work/digital-pedal-platform/tests/circuits/h7-seed-prototype-connectivity.ts (new)
- /Users/orion/work/audio-circuits-work/digital-pedal-platform/tests/fixtures/h7-seed-prototype-connectivity.json (new)
- /Users/orion/work/audio-circuits-work/digital-pedal-platform/tests/circuits/h7-seed-prototype.test.ts
- /Users/orion/work/audio-circuits-work/digital-pedal-platform/docs/h7-seed-prototype/decisions.md (CR-SEED-SYMBOLS; "Open: symbols" marked settled; Task 4 intro line pointer)

Concerns
1. The HC125 single-unit-model-on-multi-unit-symbol path is reasoned from copperhead's source and asserted at the
   intent level (every unit referenced); it has not been drawn, since `make draw` is Task 11's. If copperhead places
   it differently, the fix is the model's shape in blocks/io.ts (units per gate plus a power unit, as SN74LVC3G34 is).
2. Stand-in symbols draw a different part's body (L7812 reads as a 78xx, 74LS125 as an LS part, TLC272 as a TLC272);
   the value field carries the MPN on each (checked: e.g. U2 Regulator_Linear:L7812 = LM2940CT-12/NOPB).
3. The data sheet tables were transcribed by the same agent that assigned the symbols. They cite page and table and
   were read from the fetched PDFs (TLC2272, MCP6002, SN74HC125, LM2940, R-78E, H11L, SJ1); TN0702, LP0701, G6K and
   PJ-057AH rows rest on earlier tasks' cited readings, not re-fetched here.
4. The Barrel_Jack_Switch draws pad 3 (switch) on no net; the model carries it as NC, so it is a no-connect flag.
5. The KiCad symbol files carry no pin names for most of these parts ("~"), so for them the check is number and unit,
   not name.

What Task 11 needs
- `make -C boards/h7-seed-prototype draw` should now find every symbol. Project library: PROJECT_SYMBOL_LIBRARY (the
  h7-platform one) for the codec-path parts; every other symbol is stock.
- Look at U18 (SN74HC125N, io page): five units, gates 2-4 with OE on V_MIDI, A on GND, Y no-connect.
- Duals draw as three units each (A, B, supply). The MCP6002's unit B is a follower of GND driving nothing; the
  TLC2272 U_VMID's unit B likewise.
- PAGE_NOTES (io, seed) still to be written in the repair pass; register the board in the drafted round-trip and add the
  sch/netlist pair to perfboard.json once the root exists (unchanged from Task 10's list).
