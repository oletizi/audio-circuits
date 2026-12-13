/**
 * THE ERC ERRORS A h7-seed-stack-controls PAGE'S VERIFICATION EXCUSES - the stack's controls board's own declared table
 * (h7 Seed stack plan 2, Task 8, written before any page of the board was verified), copied from the bench's
 * (`drafted/h7-seed-bench/h7-seed-bench/repair/tools/erc-allowances.ts`); `draughting/pages/erc-allowances.ts` says what
 * an entry is and how it is matched. An entry needs its own ruling, cited in it; each excused violation is repeated at
 * the end of `verify.sh`'s output so a pass that rests on one is never silent.
 *
 * NO PIN ALLOWANCE: the bench's table is empty. On this board's pages no input pin lacks a driver on its own page
 * (`cross-page-drivers.ts`: Q3's and Q4's gates share their nets with passive resistor pins), no pin is a power input
 * (`pwr-flag-homes.ts`), and every unused pin carries a no-connect marker from the model's NC pins (each MB2011's pin 3,
 * plan 2 decision 11; J3 pin 3, J4-J7's and J16's unused R, RN and TN, J18's S, J19's SBU1 and SBU2). The bus page carries
 * only the header's passive pins.
 *
 * FOUR ROOT LABEL ALLOWANCES, ruling CR-STACK-ROOT-BUS-PASS-THROUGH-ERC (`docs/h7-seed-stack/decisions.md`; the cause is
 * CR-PEDAL-ROOT-MIDI-PIN4-ERC's). Each net is bound to the bus block's port alone on this board and has two header pins on
 * the bus page, so kicad-cli reports its root stub label as `label_dangling`; it reaches this board only to pass through
 * its header, because every board carries all 61 bus nets (plan 2 decision 1). Every other bus net with two or more
 * header pins (GND, VREF_A, 3V3_PU, V_LED, power_VIN_JACK) is also a port of the panel or connectors block, so its root
 * label meets that sheet's pin. Declared before the root's ERC ran, from the model (`passThroughBusNets(h7SeedStackControls())`
 * in `tests/circuits/h7-seed-stack-allowances.ts`). Each entry's `source` names the net's header pins and, in brackets,
 * the other stack boards with a part (not their header) on it, as the other boards' tables name them.
 *
 * DATA ONLY.
 */
import type { ErcAllowance } from "../../../../../draughting/pages/erc-allowances.ts"

const RULING = "CR-STACK-ROOT-BUS-PASS-THROUGH-ERC"
const WHY = "bound to the bus block alone on this board, two header pins on the bus page (plan 2 decision 1: every board carries every bus net); " +
  "ruling CR-STACK-ROOT-BUS-PASS-THROUGH-ERC in docs/h7-seed-stack/decisions.md (cause: CR-PEDAL-ROOT-MIDI-PIN4-ERC)"

export const ERC_ALLOWANCES: readonly ErcAllowance[] = [
  { ruling: RULING, sheet: "/", type: "label_dangling", label: "VA_PROTO", net: "VA_PROTO", source: `VA_PROTO: J38.2, J38.6 (power, audio_in, audio_out); ${WHY}` },
  { ruling: RULING, sheet: "/", type: "label_dangling", label: "VIN_MOD", net: "VIN_MOD", source: `VIN_MOD: J39.31, J39.32 (power, seed); ${WHY}` },
  { ruling: RULING, sheet: "/", type: "label_dangling", label: "V_COIL", net: "V_COIL", source: `V_COIL: J39.29, J39.30 (power, bypass); ${WHY}` },
  { ruling: RULING, sheet: "/", type: "label_dangling", label: "V_MIDI", net: "V_MIDI", source: `V_MIDI: J39.25, J39.26 (power, io); ${WHY}` },
]
