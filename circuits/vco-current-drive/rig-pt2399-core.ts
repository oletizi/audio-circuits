/**
 * THE RIG: the CMOS chaos LFO, the VCO current drive and the PT2399 core board, composed into one
 * network. It exists to check two bindings and one sharing, and adds no component of its own.
 *
 *   LFO `cv_out`    and drive `cv_in`     land on one net, `CV`.
 *   drive `vco_drive` and core `vco`      land on one net, `VCO` (the core's U1 pin 6).
 *   one `+5V` and one `GND` reach all three blocks, not three private copies.
 *
 * ALL THREE ARE INCLUDED FLAT. `include()` refuses a network that already contains blocks, so the LFO
 * cannot be nested inside the drive: it would lose the inner boundary, and is refused rather than
 * flattened. Each block is therefore included directly into the rig.
 *
 * `CV` AND `VCO` ARE DELIBERATELY NOT PORTS. They are the two bindings this rig exists to check, and
 * both are internal: nothing off the rig drives or reads them. Declaring either a port would let a
 * caller bind it to something else and so stop the rig checking what it checks. The four ports are
 * the rail, the ground, and the core's audio `input` and `output`, which pass through.
 *
 * NOTHING IS GLOBAL. Every port of every block is bound explicitly, so a block left unbound is a
 * construction error naming the port, and no `lfo_GND` or `drive_VCC` exists in the result.
 */
import { circuit } from "../../lib/model/index.ts"
import type { Network } from "../../lib/model/index.ts"
import { cmosChaosLfo } from "../cmos-chaos-lfo/cmos-chaos-lfo.ts"
import { pt2399Core } from "../pt2399-core/pt2399-core.ts"
import { vcoCurrentDrive } from "./vco-current-drive.ts"

export const LFO_PREFIX = "lfo"
export const DRIVE_PREFIX = "drive"
export const CORE_PREFIX = "core"

/** The rig's own nets: the rail, ground, the two audio nets, and the two internal bindings. */
const RAIL = "+5V"
const GROUND = "GND"
const CV = "CV"
const VCO = "VCO"
const INPUT = "INPUT"
const OUTPUT = "OUTPUT"

export function rigPt2399Core(): Network {
  return circuit()
    .include(LFO_PREFIX, cmosChaosLfo(), { cv_out: CV, vcc: RAIL, gnd: GROUND })
    .include(DRIVE_PREFIX, vcoCurrentDrive(), { cv_in: CV, vco_drive: VCO, vcc: RAIL, gnd: GROUND })
    .include(CORE_PREFIX, pt2399Core(), { vcc: RAIL, gnd: GROUND, vco: VCO, input: INPUT, output: OUTPUT })
    .port("vcc", RAIL)
    .port("gnd", GROUND)
    .port("input", INPUT)
    .port("output", OUTPUT)
    .done()
}
