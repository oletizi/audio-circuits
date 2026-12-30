/**
 * THE ERC ERRORS A h7-seed-stack-seed PAGE'S VERIFICATION EXCUSES - the stack's seed board's own declared table (h7 Seed
 * stack plan 2, Task 3, step 0; amended by Task 4 once the root's ERC had run, ruling R1), copied from the bench's
 * (`drafted/h7-seed-bench/h7-seed-bench/repair/tools/erc-allowances.ts`); `draughting/pages/erc-allowances.ts` says what
 * an entry is and how it is matched. An entry needs its own ruling, cited in it; each excused violation is repeated at
 * the end of `verify.sh`'s output so a pass that rests on one is never silent.
 *
 * NO PIN ALLOWANCE. The board's pages carry only passive pins (J1, J2, TP14, TP15, J38, J39), and no page's ERC under its
 * one-block root reported an error on a pin.
 *
 * SIX ROOT LABEL ALLOWANCES (Task 4), ruling CR-STACK-ROOT-BUS-PASS-THROUGH-ERC (`docs/h7-seed-stack/decisions.md`; the
 * cause is CR-PEDAL-ROOT-MIDI-PIN4-ERC's). `kicad-cli sch erc` on the assembled root reported `label_dangling` on `/` for
 * exactly these six stub labels and no other error. Each net is bound to the bus block's port alone on this board and has
 * two header pins on the bus page; it reaches this board only to pass through its header, because every board carries
 * all 61 bus nets (plan 2 decision 1). Each entry's `source` names the net's header pins and, in brackets, the other
 * stack boards with a part (not their header) on it, read from `drawnBoardNetwork` for each board.
 *
 * DATA ONLY.
 */
import type { ErcAllowance } from "../../../../../draughting/pages/erc-allowances.ts"

const RULING = "CR-STACK-ROOT-BUS-PASS-THROUGH-ERC"
const WHY = "bound to the bus block alone on this board, two header pins on the bus page (plan 2 decision 1: every board carries every bus net); " +
  "ruling CR-STACK-ROOT-BUS-PASS-THROUGH-ERC in docs/h7-seed-stack/decisions.md (cause: CR-PEDAL-ROOT-MIDI-PIN4-ERC)"

export const ERC_ALLOWANCES: readonly ErcAllowance[] = [
  { ruling: RULING, sheet: "/", type: "label_dangling", label: "3V3_PU", net: "3V3_PU", source: `3V3_PU: J39.27, J39.28 (power, controls); ${WHY}` },
  { ruling: RULING, sheet: "/", type: "label_dangling", label: "VA_PROTO", net: "VA_PROTO", source: `VA_PROTO: J38.2, J38.6 (power, audio_in, audio_out); ${WHY}` },
  { ruling: RULING, sheet: "/", type: "label_dangling", label: "V_COIL", net: "V_COIL", source: `V_COIL: J39.29, J39.30 (power, bypass); ${WHY}` },
  { ruling: RULING, sheet: "/", type: "label_dangling", label: "V_LED", net: "V_LED", source: `V_LED: J39.23, J39.24 (power, controls); ${WHY}` },
  { ruling: RULING, sheet: "/", type: "label_dangling", label: "V_MIDI", net: "V_MIDI", source: `V_MIDI: J39.25, J39.26 (power, io); ${WHY}` },
  { ruling: RULING, sheet: "/", type: "label_dangling", label: "power_VIN_JACK", net: "power_VIN_JACK", source: `power_VIN_JACK: J39.33, J39.34 (power, controls); ${WHY}` },
]
