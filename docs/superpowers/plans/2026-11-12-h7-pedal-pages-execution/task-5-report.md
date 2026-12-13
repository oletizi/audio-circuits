Task 5 report: the pedal's blocks and board skeleton

Status: DONE (see Checks for the full-suite result).

Commits (branch feature/digital-pedal-platform, pushed):
- 00ce273 h7 pedal: the board skeleton, the interface block and CR-PEDAL-BLOCKS/NETS

What was built

- circuits/h7-platform/pedal/build.ts: CR-PEDAL-BLOCKS as data (PEDAL_BLOCKS, 19 entries, each with prefix, group and function; PEDAL_GROUPS = power, digital and controls, analog, interface), PEDAL_PIN_NUMBERS (empty: the sockets' pins are already symbol pin numbers; later tasks add kinds), and a re-export of the module's component helpers (block, part, resistor, capacitor, inductor, pushButton, Pins) so pedal blocks are written in the same words.
- circuits/h7-platform/pedal/nets.ts: SHARED_NETS, one entry per shared net in inventory section 1.2, each with its source (contract pin read from module-interface.json, a document path:line plus the text the line writes, or CR-PEDAL-NETS) and the blocks that carry it, so Tasks 6, 8 and 10 can test "reaches these blocks and no others". contractNet(name) refuses a name the contract does not give. sharedNet(net) refuses an unlisted net.
- circuits/h7-platform/socket-pads.ts (new, shared): builds the 40 pads from the contract (signal pins on their contract net, reservedCompatibility pins NC, anything else refused). module/interface.ts now uses it instead of its own loop, so the module's headers and the pedal's sockets cannot drift. Same network out; the module tests (h7-module, h7-module-blocks) pass and verify-root.sh on the module passes.
- circuits/h7-platform/pedal/interface.ts: J_MOD_A and J_MOD_B as MODULE_SOCKET (Mill-Max 801-43-020-10-012000, parts.md:158, R-61), ports = every contract net.
- circuits/h7-platform/pedal-board.ts: h7Pedal(), BLOCKS (interface only), PAGE_GROUPS ({ interface: "Module sockets" }), DESIGNATORS (interface_j_mod_a J1, interface_j_mod_b J2, as on the module and carrier), PIN_NUMBERS, drawingPages(), PROJECT_SYMBOL_LIBRARY re-export (draughting/pages/board.ts requires it), and SOCKET_ONLY_NETS (see below). A BLOCKS entry outside PEDAL_BLOCKS throws at load.
- boards/h7-pedal/perfboard.json (kind pcb, circuit ../../circuits/h7-platform/pedal-board.ts, export h7Pedal; no sch/netlist yet) and the one-line Makefile.
- tests/circuits/h7-pedal.test.ts (the board's make check test, 25 tests) and tests/circuits/h7-pedal-provenance.ts (the provenance check later groups re-run).

Socket-only nets (a design point the brief did not name)

On the skeleton every contract net except GND reaches only its socket pad, and validateNetwork refuses a one-pin net that is not a port. So the skeleton could not validate without a decision. SOCKET_ONLY_NETS lists the contract nets nothing on the pedal loads yet; h7Pedal() declares each as a port of the board (the net does leave the board, on to the module). The five spares stay there for good ("SPARE1-SPARE5: ... no pedal-board load", architecture.md:181). The other 31 are grouped by the task that will load them; that task must remove them. Tests: the root ports equal the list exactly, each listed net has exactly one pin; every unlisted contract signal has two or more. A forgotten removal fails the test; a premature one fails validation. Recorded in CR-PEDAL-NETS ("Socket-only nets").

Rulings written (docs/h7-platform/decisions.md, before "What this document does not carry")

- CR-PEDAL-BLOCKS: the 19 blocks by group; why the by-function cut (spec line 267; chk:149; analog.md:142); controls split 3+3; Q_PFG/Q_PFR/Q_PEN/Q_VDIS placements; not settled: which block draws each CR-PEDAL-TEST-PADS pad (the inventory had them under interface as unruled; the interface block here holds the two sockets only). Costs if wrong stated.
- CR-PEDAL-NETS: every section 1.2 "name not given" net:
  - VIN_MSW: D_MIN cathode / Q_MSW source (power.md:53, :147); entry, modsw.
  - IN_FOLLOW_L, IN_FOLLOW_R: U_IN follower outputs into C_AC + (analog.md:124; chk:158); in_fe, adc_drv.
  - BCK_CODEC, LRCK_CODEC, DOUT_CODEC: codec side after the 33 ohm, into U_ISO_M (analog.md:486; chk:106); DIN_CODEC: U_ISO_C output into codec pin 12 (chk:106); codec, sai_iso.
  - VOUTL+, VOUTL-, VOUTR+, VOUTR-: section 1.2 gives the pin names; the document writes U+2212, the nets use ASCII hyphen-minus. Cost if wrong: _P/_N suffixes if KiCad or copperhead refuses +/- in a label.
  - Task 3's names kept, not renamed: VIN_FB, IN_RF_L/R, POSn_NODE, POSn_BTN, FSWn_SW, MIDI_PIN4/5 (all block-private, so not in SHARED_NETS).
  - Two narrowings of section 1.2's block lists, recorded: 5V_A is not a codec_sup port (it reaches 5V_A_CODEC only through R_5VA); EXP_I2C_SCL/SDA are not codec ports (the links are not fitted and not modelled, CR-PEDAL-POPULATION). XO_OUT (omitted from section 1.2, a port in section 1.3 B6) is listed by its document name, analog.md:383.
  - Socket-only nets, as above.
- Both labelled "Controller ruling (the owner may override)", with Costs if wrong, Set by, Carried in. The test checks each label, each block prefix and each ruled net name in the entry body. Byte count of decisions.md after the edit: 0 control bytes, 0 CR.

Interface, pin by pin

- 36 contract signal pins bound, each pad on the net named exactly the contract signal (pins 1-15, 20-40; GND on both pad 20s, J_MOD_A 20 and J_MOD_B 20 = contract pins 20 and 40).
- 4 reserved pins NC: contract pins 16-19 (J_MOD_A pads 16-19).
- checkInterface(h7Pedal(), "pedal", ...) reports no mismatches. Controls: pin 17 given GND fails ("reserved pin must be nc on a pedal"); pin 8 on LED1 fails ("expected net RELAY_EN"). protectionUnchecked is not asserted here (the protection parts land in later groups; Review Focus 3's full test is Task 10's).

Provenance check

provenanceProblems(component): the source must cite at least one path:line (.md/.ts/.json) or ruling id (CR-*, RR-n, R-n, O-n, Dn); every path:line must resolve (bare name under docs/h7-platform/, else from repo root; line exists and is not blank); every ruling id must be a "### <id>" heading in decisions.md. Controls in the test: empty provenance fails; absent provenance fails; parts.md:99999 and CR-PEDAL-NO-SUCH-RULING each fail; a sourced probe passes. Both sockets pass.

TDD evidence

- RED 1 (tests written, nothing implemented): bun test tests/circuits/h7-pedal.test.ts -> "Cannot find module '../../circuits/h7-platform/pedal/build.ts'", 0 pass, 1 fail.
- RED 2 (code implemented, rulings not yet in decisions.md): 23 pass, 2 fail: "CR-PEDAL-BLOCKS: 19 blocks ..." and "every ruled net is named in CR-PEDAL-NETS ...", both on 'decisions.md must have exactly one "### CR-PEDAL-..."'.
- GREEN: 25 pass, 0 fail, 400 expect() calls.

Checks

- make -C boards/h7-pedal check: netlist-agrees prints the no-schematic NOTICE (no sch/netlist declared yet; it says so loudly), pcb-circuit "built and validated, 2 components", pcb-test 25 pass 0 fail.
- bun run typecheck: clean.
- Port verify.sh (PEDALS_REPO=/Users/orion/work/pedals-work/digital-pedal-platform): 17 PASS.
- draughting/pages/verify-root.sh drafted/h7-platform/h7-module: "every check passed", exit 0. No file under drafted/ changed. Carrier page sha256 c9355a88d72d589edccc457b3648e0141baf9f5cceb231adb94c3af69061d8f8 unchanged.
- h7-module, h7-module-blocks, h7-pedal-rulings, h7-interface-check tests: 155 pass, 0 fail.
- Full bun test (run once, after the commit): 3251 pass, 1 fail, 3252 tests across 295 files. The one failure is the pre-existing tests/stripboard/temp-scratch.test.ts flagging "schgen-trial/comparator-controls.test.ts: 1 unnamed site(s)".

Concerns

- SOCKET_ONLY_NETS is a decision the brief did not foresee; it is how the skeleton validates. Each of Tasks 6, 8 and 10 must remove the nets its blocks load (the list is grouped by task with a comment). Task 10's Review Focus 3 test should also confirm the final list is exactly the five spares.
- I touched module code (module/interface.ts now calls the shared socket-pads.ts). Network output is identical (module tests and verify-root pass, no drafted file changed), but it is outside the brief's file list; the reason is to avoid a second copy of the pad loop.
- The VOUT net spelling with + and - is untested against copperhead and KiCad labels until Task 9/11 draws the codec and out pages; the cost is recorded.
- Test pads (CR-PEDAL-TEST-PADS) have no block yet; CR-PEDAL-BLOCKS leaves each pad to the task building its net. If the controller wants them on the interface page, that is an amendment.
- The inventory's section 1.2 block lists are carried into SHARED_NETS as claims; two were narrowed (5V_A, EXP_I2C). Others were taken as written and are untested until each group lands.
- No data sheet was fetched in this task.
- Pre-existing failures not mine: make check at boards/pt2399-core (not run here); tests/stripboard/temp-scratch.test.ts.
