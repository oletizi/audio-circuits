/**
 * The h7 Seed prototype's nets in the `Power` net class (plan 2, Task 5: "power nets in `Power`"), which
 * the fab standard routes at 0.5 mm against `Default`'s 0.3 mm (`tools/pcb/fab-standard.ts`). Each board's
 * `.kicad_pro` names, as `netclass_patterns`, exactly those of these nets the board carries;
 * tests/circuits/h7-seed-prototype-boards.test.ts measures the assignment through `pcbnew`.
 *
 * THE RULE THIS LIST FOLLOWS, so a reviewer can check it rather than trust it: a net is a power net when it
 * carries a supply's current - ground, the DC input and each regulator's input and output, and each 0 ohm
 * link's rail. A REFERENCE is not, however wide its fan-out: VMID_PROTO and VREF_A are bias references
 * buffered or loaded at microamps, and io_VBUS reaches only a sense divider. This list is the implementer's
 * reading of the brief and awaits a controller ruling (plan 2 Task 5 report); it is not an owner criterion.
 */
export const POWER_NETS: readonly string[] = [
  "GND",
  // power entry (blocks/power.ts): the jack's +V before the two Schottkys, and each branch after them
  "power_VIN_JACK",
  "VIN_MOD",
  "VIN_9V",
  // the R-78E3.3 output and its four 0 ohm links (CR-SEED-3V3-RAILS)
  "power_3V3_PROTO",
  "V_COIL",
  "V_LED",
  "V_MIDI",
  "3V3_PU",
  // the LM2940-12 output (CR-SEED-VA-PROTO)
  "VA_PROTO",
  // the Seed's 3.3 V digital output, supplying the SAI isolator's module side
  "3V3_D",
  // the codec path's supplies (not fitted in seed-default; their copper is routed regardless)
  "5V_A",
  "5V_A_CODEC",
  "3V3_CODEC",
]
