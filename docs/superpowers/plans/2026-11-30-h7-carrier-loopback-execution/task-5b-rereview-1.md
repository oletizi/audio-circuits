Task 5b re-review 1 (fix round 8bc0590f..e92d7ebe, ruling 13)

Ran: bun test over h7-carrier-loopback, h7-pedal-population, h7-carrier test files once: 72 pass, 0 fail. grep for callers of checkDefaultPopulation/populationFindings: only population.ts and the two test files (no other caller left on the old signature). No `as`/any added in the diff. Tree untouched.

Important 1 - ADDRESSED
- circuits/h7-platform/pedal/population.ts: PopulationNets is a required argument of checkDefaultPopulation/populationFindings, no default; the literal I2C_NETS and FORBIDDEN_PULLUP_RAIL constants are gone. requireNets throws naming each absent net (the "no pin of this network is on" error), called first in populationFindings.
- Carrier passes CARRIER_POPULATION_NETS (carrier-board.ts, built from CUT_ONE_PREFIX: carrier_EXP_I2C_SCL/SDA, carrier_VREF_A). The pedal passes PEDAL_POPULATION_NETS (unchanged names); h7Pedal() result unchanged (board test and the 12-finding / variant tests pass).
- tests/circuits/h7-carrier-loopback.test.ts control now joins codec_CODEC_FMT to carrier_EXP_I2C_SCL, the real net. The implementer reports it fails against 8bc0590f's population.ts (0 pass/1 fail with a [] finding); I did not re-run that, but the logic confirms it (old code looked for the literal name). It can fail now.
- New carrier controls: carrier_VREF_A pull-up on a switch node is a finding (the forbidden-rail rule reads the real net, answering the review's VREF_A point); the pedal's names on the carrier throw by name.
- Throw control also on the pedal side (pedal names on lone codec block).
- No fallback introduced.

Minor 1 (swap control no longer involves swapped) - ADDRESSED. padMismatches(network) runs checkInterface over cutOneBlock() with components replaced by unprefixedBlock(network, "cut_one") (existing helper, test file :72-81), so the pad half reads the network given. Swap control asserts padMismatches(swapped) is [] (genuinely about swapped); new control moves pad 16 of carrier_j_mod_a to GND in the composed carrier and both padMismatches and interfaceMismatches report it (passes, so the pad half is live on the composed network).

Minor 2 (railDraw refusal has no control) - ADDRESSED. h7-carrier.test.ts new test removes every part on carrier_VREF_A and expects the throw /no component of the network is on carrier_VREF_A/.

Minor 3 (no carrier-specific checkInterface control on cutOneBlock()) - ADDRESSED. h7-carrier.test.ts new control moves j_mod_a pad 16 to GND on cutOneBlock(): exactly one mismatch, containing RESERVED_16.

Minor 4 - no action needed, none taken.

New issues: none Important. Observations only:
- The lone-block pedal tests use CODEC_ALONE = { i2cBus: [], forbiddenPullUpRails: [] }, so on the lone codec block the I2C and VREF_A rules are stated as having no named net to read (documented in the test comment, measured per the report). That is the deliberate form of ruling 13 and the board-level test with PEDAL_POPULATION_NETS covers them; not a regression.
- BUTTON_PULLUP_RAIL "3V3_D" stays a literal; 3V3_D is a cut-one port so the name is unchanged on the carrier; not checked for presence by requireNets (it is not a name the rule needs to find to fire). Acceptable.
- Pedal behaviour: unchanged results; no pedal/module drafted pages touched.
