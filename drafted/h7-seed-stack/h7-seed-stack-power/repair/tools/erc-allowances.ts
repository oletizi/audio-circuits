/**
 * THE ERC ERRORS A h7-seed-stack-power PAGE'S VERIFICATION EXCUSES - the stack's power board's own declared table (h7 Seed
 * stack plan 2, Task 5), copied from the bench's (`drafted/h7-seed-bench/h7-seed-bench/repair/tools/erc-allowances.ts`);
 * `draughting/pages/erc-allowances.ts` says what an entry is and how it is matched. An entry needs its own ruling, cited
 * in it; each excused violation is repeated at the end of `verify.sh`'s output so a pass that rests on one is never silent.
 *
 * NO PIN ALLOWANCE: none was needed on the bench's power page, whose parts and wiring this board's power page keeps less
 * J22, and the bus page carries only the header's passive pins.
 *
 * ONE ROOT LABEL ALLOWANCE, ruling CR-STACK-ROOT-BUS-PASS-THROUGH-ERC (`docs/h7-seed-stack/decisions.md`; the cause is
 * CR-PEDAL-ROOT-MIDI-PIN4-ERC's). VREF_A is bound to the bus block's port alone on this board and has two header pins on
 * the bus page, so kicad-cli reports its root stub label as `label_dangling`; it reaches this board only to pass through
 * its header, because every board carries all 61 bus nets (plan 2 decision 1). It is the only such net here: every other
 * bus net with two or more header pins (3V3_PU, VIN_MOD, V_COIL, V_LED, V_MIDI, power_VIN_JACK, VA_PROTO, VMID_PROTO,
 * GND) is also a port of the power block, so its root label meets the power sheet's pin. Declared before the root's ERC
 * ran, from the model (`passThroughBusNets(h7SeedStackPower())` in `tests/circuits/h7-seed-stack-allowances.ts`). The
 * entry's `source` names the net's header pins and, in brackets, the other stack boards with a part (not their header)
 * on it, as the audio_in board's entry names them.
 *
 * DATA ONLY.
 */
import type { ErcAllowance } from "../../../../../draughting/pages/erc-allowances.ts"

const RULING = "CR-STACK-ROOT-BUS-PASS-THROUGH-ERC"
const WHY = "bound to the bus block alone on this board, two header pins on the bus page (plan 2 decision 1: every board carries every bus net); " +
  "ruling CR-STACK-ROOT-BUS-PASS-THROUGH-ERC in docs/h7-seed-stack/decisions.md (cause: CR-PEDAL-ROOT-MIDI-PIN4-ERC)"

export const ERC_ALLOWANCES: readonly ErcAllowance[] = [
  { ruling: RULING, sheet: "/", type: "label_dangling", label: "VREF_A", net: "VREF_A", source: `VREF_A: J38.8, J38.12 (controls, io, seed); ${WHY}` },
]
