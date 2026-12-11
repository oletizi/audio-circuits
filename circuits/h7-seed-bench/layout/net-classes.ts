/**
 * The h7 Seed bench board's nets in the `Power` net class, which the fab standard routes at 0.5 mm against
 * `Default`'s 0.3 mm (`tools/pcb/fab-standard.ts`). The board's `.kicad_pro` names, as `netclass_patterns`, exactly
 * these nets by the names the board carries (`drafted/h7-seed-bench/h7-seed-bench/repair/tools/board-settings.ts`
 * writes them); tests/circuits/h7-seed-bench-board.test.ts holds the patterns equal to this list and measures the
 * assignment through `pcbnew`.
 *
 * THE RULE is the box version's CR-SEED-POWER-NETCLASS (its controller ruling R12, the owner may override): a net is in
 * Power when it carries a supply or load current of tens of mA or more - ground, the DC input, regulator inputs and
 * outputs, link rails and the relay coil path. The list is its `layout/net-classes.ts` at the fork point 62f46517,
 * transcribed: the bench's circuit is the fork's, every one of these nets is in the bench model under the same name
 * (the 9 V junction's +9V pad is on power_VIN_JACK, where the DC jack's +V was), and the bench adds no net that
 * carries supply current (the junctions and test pads sit on existing nets).
 *
 * AFTER THE OWNER'S G343 (CR-BENCH-G343), which took the board codec's path off the bench:
 * - 5V_A, 5V_A_CODEC and 3V3_CODEC, the codec path's supplies, are gone from the model and from this list;
 * - VIN_9V is the power block's own net, power_VIN_9V, since its port no longer crosses a block boundary (ruling R37e);
 * - 3V3_D, the Seed's 3.3 V digital output (pin 38), is taken out of Power by the rule above: its stated reason was
 *   supplying the SAI isolator's module side, which is gone, and on the bench it now reaches only its test pad (TP14),
 *   so it carries no supply current. It routes at the Default width.
 */
export const POWER_NETS: readonly string[] = [
  "GND",
  // power entry: the 9V junction's +9V before the two Schottkys, and each branch after them
  "power_VIN_JACK",
  "VIN_MOD",
  "power_VIN_9V",
  // the R-78E3.3 output and the 0 ohm link rails carrying load current
  "power_3V3_PROTO",
  "V_COIL",
  "V_LED",
  "V_MIDI",
  // the LM2940-12 output
  "VA_PROTO",
  // the relay coil path: both coils' low side to Q1, and the flyback returns
  "bypass_RELAY_DRV",
  "bypass_SUP_IN",
  "bypass_SUP_OUT",
]
