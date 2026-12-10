/**
 * The carrier's codec 5 V (h7 carrier loopback plan, Task 4; CR-CARRIER-BLOCKS `codec_5v`): the
 * pedal's TPS7A4901 circuit, built by the pedal's own `ldo5v` (`../pedal/ldo-vmid.ts`), fed from VIN_IN
 * ahead of F1 and straight onto 5V_A_CODEC with no R_5VA, and a test pad on 5V_A_CODEC
 * (CR-CARRIER-CODEC-SUPPLY, `CARRIER_CODEC_SUPPLY` in `../carrier-rulings.ts`).
 *
 * `ldo5v`'s provenance strings are the pedal's and name VIN_A and 5V_A, so each component here keeps
 * that source and adds the carrier ruling that puts it on VIN_IN and 5V_A_CODEC. The pedal's output is
 * unchanged (`tests/fixtures/h7-pedal-ldo-vmid-block.json`).
 *
 * PF_TRIP is here too (CR-CARRIER-PF-TRIP, as amended): the carrier has no power-fail supervisor, so
 * `codec_sup`'s PF_TRIP is held low by the pedal's R_PFTPD, the same component `../pedal/pf.ts` fits
 * (100 kOhm to GND; bypass-relay.md:186, parts.md:74), read from that block rather than retyped, with
 * a probe test pad on it. Q_PFR is off by default; a probe driving the pad high asserts the codec reset.
 *
 * THE PORTS: VIN_IN, 5V_A_CODEC, PF_TRIP and GND, each named by the root net it binds to. LDO_FB and
 * LDO_NR are private.
 */
import type { Component, Network } from "../../../lib/model/index.ts"
import { TEST_POINT } from "../parts.ts"
import { CARRIER_CODEC_SUPPLY, CARRIER_PF_TRIP_NET } from "../carrier-rulings.ts"
import { block, part } from "../pedal/build.ts"
import { ldo5v } from "../pedal/ldo-vmid.ts"
import { pfBlock } from "../pedal/pf.ts"

/** The block's `include()` prefix: the second of CR-CARRIER-BLOCKS (`CARRIER_BLOCKS`). */
export const CODEC_5V_PREFIX = "codec_5v"

const GND = "GND"
const SUPPLY = CARRIER_CODEC_SUPPLY.ruling
const PF = CARRIER_PF_TRIP_NET.ruling

/** The component with the carrier's ruling added to its source; a component with no source is refused. */
function cited(c: Component, addition: string): Component {
  const source = c.provenance?.source
  if (source === undefined || source.length === 0) {
    throw new Error(
      `"${c.id}" came from the pedal with no provenance source, so the carrier cannot say where it is from ` +
        "(circuits/h7-platform/pedal/). Every component cites its source; not defaulted, because an empty source reads as a sourced one.",
    )
  }
  return { ...c, provenance: { ...c.provenance, source: `${source}; ${addition}` } }
}

/** The pedal's R_PFTPD, as `pfBlock` fits it, refused unless it is still the pull-down the ruling names. */
function pedalPfTripPullDown(): Component {
  const id = CARRIER_PF_TRIP_NET.pullDown.pedalPart
  const found = pfBlock().components.find((c) => c.id === id)
  const nets = found?.units[0] === undefined ? [] : Object.values(found.units[0].pins).map((p) => (p.kind === "net" ? p.net : "NC"))
  const ohms = found !== undefined && found.kind === "resistor" && "ohms" in found.parameters ? found.parameters.ohms : undefined
  if (found === undefined || ohms !== CARRIER_PF_TRIP_NET.pullDown.ohms || [...nets].sort().join(",") !== ["GND", "PF_TRIP"].join(",")) {
    throw new Error(
      `the pedal's "${id}" (circuits/h7-platform/pedal/pf.ts) is not a ${CARRIER_PF_TRIP_NET.pullDown.ohms} ohm resistor from ` +
        `PF_TRIP to GND, which ${PF} (carrier-rulings.ts, CARRIER_PF_TRIP_NET) takes it to be. Re-rule the carrier's pull-down; ` +
        "not defaulted, because the ruling adopts the pedal's part and a changed part is a different ruling.",
    )
  }
  return found
}

export function codec5vBlock(): Network {
  const s = CARRIER_CODEC_SUPPLY
  const onCarrier = `on the carrier IN and EN on ${s.inputNet} (ahead of F1) and OUT on ${s.outputNet}, no R_5VA: ${SUPPLY}`
  return block([
    ...ldo5v(s.inputNet, s.outputNet).map((c) => cited(c, onCarrier)),
    part("tp_5v_a_codec", "connector", { "1": s.testPadNet }, TEST_POINT, `${SUPPLY} (a test pad on ${s.testPadNet})`),
    cited(pedalPfTripPullDown(), `on the carrier the only driver of PF_TRIP, holding Q_PFR off: ${PF}`),
    part("tp_pf_trip", "connector", { "1": CARRIER_PF_TRIP_NET.net }, CARRIER_PF_TRIP_NET.testPad,
      `${PF} (a probe test pad on PF_TRIP: driven high, it asserts the codec reset)`),
  ], [s.inputNet, s.outputNet, CARRIER_PF_TRIP_NET.net, GND])
}
