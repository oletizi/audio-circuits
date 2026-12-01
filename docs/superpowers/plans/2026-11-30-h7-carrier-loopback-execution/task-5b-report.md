Task 5b report: the carrier's root, ruling 12, and the project binding

Renders (open these first; both are the committed files)

1. Root: /Users/orion/work/audio-circuits-work/digital-pedal-platform/drafted/h7-platform/h7-carrier/h7-carrier.svg
2. Carrier page (re-repaired): /Users/orion/work/audio-circuits-work/digital-pedal-platform/drafted/h7-platform/h7-carrier/carrier.svg

Both are UNREVIEWED. Nothing below judges a drawing; every line is an observation or a measurement.

Status: DONE

Commits (all pushed to origin/feature/digital-pedal-platform)

- f605914e: carried minors from the 5a review.
  - The flat page's REPLAY.md and replay.sh now carry a header: historical record, not runnable, and why.
  - "stops at its first step" is corrected in RECORD.md and in REPLAY.md.
  - codec and sai_iso are now "after codec_sup's" and "after codec's".
- 7b8d0322: ruling 12 in the model.
  - cutOneBlock() ports only CUT_ONE_PORTS: GND, 3V3_D, VIN_IN, CODEC_DOUT, CODEC_DIN, CODEC_LRCK and CODEC_BCK.
  - The readers of the 33 names are moved (below).
- 73eae345: the carrier page, re-repaired the 5a way and replayed from the flat page.
  - sha256 3d9dae2c... -> ad8e151c0b34fa818802fea7285e2f92dfbe72a21f66033dbcfb4c296b4af695.
- 7b4d26ca: the root, its .kicad_pro, the root section of RECORD.md, the replay's root step, perfboard.json,
  the h7-carrier.net fixture, and all three Task 5 todos restored as real tests.
- 92173741: the flat sheet is deleted under ruling 11.
  - Its .svg and .kicad_pro went too. Its .kicad_prl was gitignored and untracked, and was removed from disk.
  - RECORD.md and docs/schematic/verdicts.md:550 now name the last commit that holds it:
    7b4d26caebec5b15577b2122ce17be6edd694513. The sha256 is c9355a88....
  - The verdicts line was amended within the line; nothing was renumbered.
- 8bc0590f: RECORD.md says which page the carrier section's older measurement table describes.

Readers of the 33 unprefixed names on h7Carrier(), measured before changing anything

| reader | what it read | where it moved |
| --- | --- | --- |
| tests/circuits/h7-carrier.test.ts checkInterface | socket pad nets on h7Carrier() | cutOneBlock(), sockets "j_mod_a"/"j_mod_b" |
| tests/circuits/h7-carrier-loopback.test.ts interfaceMismatches | the same | see below |
| circuits/h7-platform/rail-budget.ts railDraw / dummyResistorBehind | rail VREF_A by net name | see below |
| h7-carrier.test.ts sense-cap test | USB_VBUS_SENSE | id("USB_VBUS_SENSE"), the existing prefix helper in that file |
| h7-carrier.test.ts ports test | listed VIN_MOD as a port | now asserts exactly the seven |
| loopback test population control | "EXP_I2C_SCL" | kept as is (below) |

- interfaceMismatches in the loopback test:
  - the pad check is on cutOneBlock();
  - the four SAI crossings stay on the composed carrier, where those nets are ports;
  - the swap control still fails it through the sai_iso side.
- rail-budget.ts:
  - RAIL_NETS maps 3V3_D to "3V3_D" and VREF_A to cutOne("VREF_A"), reusing the file's own prefix helper;
  - railDraw now refuses a rail with nothing on its net, so a misnamed rail cannot sum to 0.
- The ports test also asserts:
  - each port is bound by another block or is a root PWR_FLAG home;
  - a new test asserts five sample contract nets are private, named carrier_<NET>.
- The population control (codec FMT linked to "EXP_I2C_SCL"):
  - It is kept, with a comment: a codec-block part can reach cut one's private I2C net only through a port
    of that name, which is the net the control joins.
  - pedal/population.ts is not changed.
- Not affected: vbus-sense.ts (it reads by component id only), carrier-rulings.ts, pedal-rulings.ts and the
  rulings test (they use cutOneBlock()), sheet-model.ts, and the port verifier (17 PASS).
- No check lost what it tests.

The carrier page, re-repaired (ruling 12)

The same chain from the flat page (git 2edf28c8) produced:
- 01-strip.json, pins.json, 02-wire.json and 02-wire.nets.json byte-identical to Task 5a's;
- ports.json with 7 ports;
- 04-hierarchical-labels.json converting 7 labels.

How the labels came out:
- 02-wire.py still draws one local label per band row and VIN_IN.
- Its check now requires a label on every port and lets a band row's label name a private net.
- So the 33 private nets keep one LOCAL label each, with the contract name at the same point.
- No part, wire or junction moved.
- make draw's carrier intent and draft are unchanged (cca3d491..., intent.json byte-identical).

| measure | Task 5a page 3d9dae2c... | this page ad8e151c... |
| --- | --- | --- |
| labels | 40, all hierarchical | 40: 7 hierarchical, 33 local |
| ports with label on wrong net | 0 of 40 | 0 of 7 |
| model compare | 0/0/0/0 | 0/0/0/0 (31 components, 52 nets) |
| ERC sheet alone | 42 errors, 2 warnings | 9 errors (pin_not_connected 7, power_pin_not_driven 2: U1 GND/VCC), 2 warnings |
| ERC one-block root /carrier/ | 0, 0 | 0, 0 |
| ERC one-block root / | 37 label_dangling | 4 label_dangling (the four SAI stubs), 2 warnings |
| crossings, T, junctions (orphans), wires, corners | 63, 0, 45 (0), 208 / 6035.04 mm, 40 | unchanged |

verify.sh on the carrier page exits 0.

The root (sha256 2363b45b044eaaebac19ad9e5d079dfa95dc4d6d078b5d5b005fe02a253980fd)

How it was assembled, as the pedal's is:
- blank (89f82f89...), then the ops (6 sheets, 51 west-edge sheet pins);
- root-flags: 3 flags.
  - 3V3_D sits on carrier's top stub and VIN_IN on carrier's bottom stub.
  - GND has no stub at an edge's end, so its flag stands on its own label in the slot above codec_5v's top pin
    (CR-PEDAL-ROOT-FLAG-EDGE-SLOT).
- references #FLG01 to #FLG03; 51 pin names justified;
- .kicad_pro f8455b60df6f63e4dbe2ee678979d13da30b9198c36dc3239546eb4e2b626aae, with no exclusion.

verify-root.sh drafted/h7-platform/h7-carrier exits 0:
- root export against h7Carrier(): 0/0/0/0, 88 components each once, 87 nets, 312 members; no annotation warning;
- PWR_FLAGs: 3, one per flagged net, each at its home; 3 `#` references, none repeated;
- cross-page drivers: 8 of 8 on their net with the real driver. That includes the passive-pin entries
  PF_TRIP (R43.1), VINL (R44.2) and VINR (R48.2), each net carrying all its model pins.
- ERC:
  - 0 errors on `/` and on each of the six block sheets;
  - 0 excluded, and no allowance;
  - 2 warnings, both lib_symbol_mismatch on `/`: U2 USBLC6-2SC6 (the flat page's) and Q5 AO3400A (the pedal codec_sup page's).
- measures:
  - 0 crossings, 0 T-meetings, 0 junctions;
  - 51 wires totalling 259.08 mm, 0 corners;
  - 52 local labels on 22 nets;
  - symbols 3 (all flags).
- it fits US Letter, with 6 of 6 sheet symbols on the paper;
- drawn text: no overlapping body text; two sheet names (loopback, codec_sup) cross their box edge;
- page numbers: / 1; carrier 2; codec_5v 17; codec_sup 26; codec 39; sai_iso 70; loopback 93.

Under ruling 5 the same assembly had 84 sheet pins and 33 label_dangling errors on `/`.

Binding

- boards/h7-carrier/perfboard.json: sch is the root. tests/fixtures/h7-carrier.net is the root's kicad-cli
  export, written by make netlist-agrees.
- Three todos are restored as tests:
  - h7-carrier.test.ts registers registerDraftedProjectTests: pin and value disagreements [], footprints
    "none", every component footprintless;
  - drafted-kicad-round-trip.test.ts lists h7-carrier in PROJECTS;
  - draw-pages.test.ts drafts every block against the declared root export, with no NO INDEPENDENT NETLIST block.
- 0 todos remain.

replay.sh, run into a new empty directory after the last change: exit 0. Step 0 ran make draw as committed,
with no NO INDEPENDENT NETLIST block. The last lines:

  after carrier 01 to 05, carrier.kicad_sch: ad8e151c0b34fa818802fea7285e2f92dfbe72a21f66033dbcfb4c296b4af695
  after codec_5v 01 to 05, codec_5v.kicad_sch: ad4f5107e1448f25e1a1826a1361c322a28b6bc9b3e00532b0ee39bfe3c58642
  (codec_sup 9f988701..., codec 1c17ed16..., sai_iso ffc83185..., copied and checked)
  after loopback 01 to 05, loopback.kicad_sch: 488b4acd2fe35ed5b42ce9db40aa222de6dfe62d058d0a557fec5dc8a4661de3
  after root, blank to pin justify, h7-carrier.kicad_sch: 2363b45b044eaaebac19ad9e5d079dfa95dc4d6d078b5d5b005fe02a253980fd
  the replayed h7-carrier.kicad_sch is byte-identical to the committed root
  after kicad-pro.ts, h7-carrier.kicad_pro: f8455b60df6f63e4dbe2ee678979d13da30b9198c36dc3239546eb4e2b626aae
  the replayed h7-carrier.kicad_pro is byte-identical to the committed one
  every block sheet is unchanged by the root's assembly
  replay.sh: every sha256 reached

Gates

- bun run typecheck: clean.
- bun test: 3463 pass, 1 fail, 0 todo (3464 tests, 328 files). The one failure is the known
  temp-scratch.test.ts flagging schgen-trial/comparator-controls.test.ts (1 unnamed site).
- make -C boards/h7-carrier check: exit 0 (28 pass). h7-pedal: exit 0 (43 pass). h7-module: exit 0 (28 pass).
- Top-level `make check` exits 1 on three stripboard boards: pt2399-core ("delay_ic" has no parts-list
  rule in tools/bom/needs.ts), transistor-preamp-lab and transistor-preamp-loop. These commits touch no file
  those boards use. Earlier tasks ran the per-board targets.
- Port verifier: 17 PASS.
- verify-root.sh exits 0 for h7-pedal, h7-module and h7-carrier.
- git diff 57b6fb78..HEAD touches no file under drafted/h7-platform/h7-pedal, drafted/h7-platform/h7-module,
  circuits/h7-platform/pedal*, module-board.ts or draughting/.
- No commit carries AI attribution.

Concerns

1. The 33 carrier-only nets keep a LOCAL label on the carrier page, one per net, with the contract name.
   This is how the flat page had them. Ruling 12 said to drop the hierarchical labels; it did not say
   whether to keep a local name. The owner may want them otherwise.
2. The loopback test's population control still joins a net literally named EXP_I2C_SCL. On the carrier that
   net is now carrier_EXP_I2C_SCL. The comment says why the control stands: only a port of that name could
   reach it from the codec block.
3. Top-level make check fails on three stripboard boards, for reasons outside this work (above).
4. The re-repaired carrier page and the root both need sending to the owner. The carrier page's earlier
   sha256 3d9dae2c... was never reviewed.

Fix round 1 (FIX_BASE 8bc0590f; review task-5b-review.md)

Status: DONE. Commit e92d7ebe, pushed. No drafted page changed.

Important 1 (the population check reads literal nets): ADDRESSED, under controller ruling 13

Verified first. On h7Carrier() the nets EXP_I2C_SCL, EXP_I2C_SDA and VREF_A are absent; the carrier_*
names are present. The probe script is at
/private/tmp/claude-501/-Users-orion-work-audio-circuits-work-digital-pedal-platform/c729a991-f777-4832-b741-bdd4bc3b0883/scratchpad/probe-nets.ts.

The change:
- checkDefaultPopulation(n, nets) and populationFindings(n, variants, nets) take a required
  PopulationNets ({ i2cBus, forbiddenPullUpRails }) with no default.
- They throw, naming each net, when a given net is on no pin of the network.
- PEDAL_POPULATION_NETS (EXP_I2C_SCL, EXP_I2C_SDA, VREF_A) is exported from pedal/population.ts.
- CARRIER_POPULATION_NETS (carrier_EXP_I2C_SCL, carrier_EXP_I2C_SDA, carrier_VREF_A) is exported from
  carrier-board.ts.
- BUTTON_PULLUP_RAIL "3V3_D" stays a constant: 3V3_D is a cut-one port, so the carrier keeps the name.

How the pedal's tests pass names:
- The board passes PEDAL_POPULATION_NETS.
- Each lone-block test names only the nets that block holds. This was measured:
  - the codec block holds none of the three;
  - the controls blocks hold VREF_A and no bus;
  - the injected SCL control holds EXP_I2C_SCL.
- Every result is unchanged.
- A new control: the pedal's names on the lone codec block throw.

The carrier control (tests/circuits/h7-carrier-loopback.test.ts) now joins codec_CODEC_FMT to
carrier_EXP_I2C_SCL.
- Before the fix (population.ts at 8bc0590f, control repointed): exit 1. The test is "control: the pedal's
  three not-fitted positions, applied to the carrier, each return a finding", and the diff is
  `- [StringContaining "test_only_scl_link"]  + []`. Result: 0 pass, 1 fail.
- After the fix: exit 0, 2 pass, 0 fail (with "the default population holds on the carrier").
- The comment is corrected: include() does not restrict which parent net a port binds to, so the check
  must see the carrier's real net.

Two more carrier controls:
- A button node pulled up to carrier_VREF_A is a finding. The carrier has no control position, so that
  rule has nothing of its own to read; the control shows it reads the real net.
- The pedal's names on the carrier are refused by name.

Minor 1 (swap control; interfaceMismatches ignored its argument): ADDRESSED
- The pad half is now padMismatches(network). It runs checkInterface on cut one as the given network holds
  it, using the file's existing unprefixedBlock (no fourth prefix helper).
- The swap control asserts padMismatches(swapped) is [] while interfaceMismatches(swapped) reports the two
  sai_iso pins.
- New control: pad 16 of carrier_j_mod_a moved to GND in the composed carrier is reported by both.

Minor 2 (no test for railDraw's refusal): ADDRESSED
- New test in h7-carrier.test.ts: every part on carrier_VREF_A is removed and railDraw(..., "VREF_A") throws
  "no component of the network is on carrier_VREF_A".

Minor 3 (no negative control for checkInterface on cutOneBlock()): ADDRESSED
- New test in h7-carrier.test.ts: j_mod_a pad 16 moved to GND on cutOneBlock() gives exactly one mismatch,
  naming RESERVED_16.

Minor 4 (local labels, owner question): no action, as the review says.

Gates
- typecheck: clean.
- bun test: 3469 pass, 1 fail, 0 todo (3470 tests). The failure is the known temp-scratch one flagging
  comparator-controls.
- make -C boards/h7-carrier check: exit 0 (30 pass). h7-pedal: exit 0 (43 pass). h7-module: exit 0 (28 pass).
- Port verifier: 17 PASS.
- The pedal's replay.sh, run into a new directory: "replay.sh: every sha256 reached".
- No AI attribution in the commit.
