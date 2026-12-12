/**
 * The CMOS chaos LFO's drawing inputs: what copperhead needs that the circuit
 * model does not hold.
 *
 * ONE GROUP: copperhead draws a net as wire only when every endpoint is in one
 * group, and this circuit is one functional block. The caption is the only free
 * text copperhead places.
 *
 * Everything else in the intent - refs, symbols, values, pins - is derived from
 * cmos-chaos-lfo.ts by tools/draught/intent-from-network.ts.
 */
import { intentFromNetwork } from "../../tools/draught/intent-from-network.ts"
import type { CopperheadIntent, DrawingInputs } from "../../tools/draught/intent-from-network.ts"
import { DESIGNATORS, cmosChaosLfo } from "./cmos-chaos-lfo.ts"
import { PIN_NUMBERS } from "./parts.ts"

export const LFO_DRAWING: DrawingInputs = {
  group: "CMOS chaos LFO",
  netKinds: { GND: "ground", VCC: "power" },
}

/** The copperhead intent `make draw` drafts this circuit from. */
export function drawingIntent(): CopperheadIntent {
  return intentFromNetwork(cmosChaosLfo(), DESIGNATORS, PIN_NUMBERS, LFO_DRAWING)
}
