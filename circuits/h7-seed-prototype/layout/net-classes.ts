/**
 * The h7 Seed prototype's nets in the `Power` net class, which the fab standard routes at 0.5 mm against
 * `Default`'s 0.3 mm (`tools/pcb/fab-standard.ts`). Each board's `.kicad_pro` names, as `netclass_patterns`,
 * exactly those of these nets the board carries; integration/circuits/h7-seed-prototype-board.test.ts holds the
 * patterns equal to this list and measures the assignment through `pcbnew`.
 *
 * THE RULE is CR-SEED-POWER-NETCLASS in docs/h7-seed-prototype/decisions.md (controller ruling R12, the
 * owner may override): a net is in Power when it carries a supply or load current of tens of mA or more -
 * ground, the DC input, regulator inputs and outputs, link rails and the relay coil path. That entry lists
 * each net's reason and the candidates left out (VREF_A, io_VBUS, 3V3_PU, VMID_PROTO); this list is its copy
 * in code, and a change goes in both.
 */
export const POWER_NETS: readonly string[] = [
  "GND",
  // power entry (blocks/power.ts): the jack's +V before the two Schottkys, and each branch after them
  "power_VIN_JACK",
  "VIN_MOD",
  "VIN_9V",
  // the R-78E3.3 output and the 0 ohm link rails carrying load current (CR-SEED-3V3-RAILS)
  "power_3V3_PROTO",
  "V_COIL",
  "V_LED",
  "V_MIDI",
  // the LM2940-12 output (CR-SEED-VA-PROTO)
  "VA_PROTO",
  // the Seed's 3.3 V digital output, supplying the SAI isolator's module side
  "3V3_D",
  // the codec path's supplies (not fitted in seed-default; their copper is routed regardless)
  "5V_A",
  "5V_A_CODEC",
  "3V3_CODEC",
  // the relay coil path (blocks/bypass.ts): both coils' low side to Q1, and the flyback returns
  "bypass_RELAY_DRV",
  "bypass_SUP_IN",
  "bypass_SUP_OUT",
]
