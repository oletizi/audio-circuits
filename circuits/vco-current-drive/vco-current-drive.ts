/**
 * The VCO current drive: an op-amp scaler feeding an emitter-sensed current sink that pulls current
 * out of a PT2399's pin 6 to modulate its delay time, with a MOSFET that shunts the control node while
 * the supply comes up so the chip's auto-reset window passes with no current demanded of it. A bench
 * experiment, off-board, on the core board's 5 V rail.
 *
 * SOURCE. Every component, value, net and designator is transcribed from the parts table in
 * docs/superpowers/specs/2026-12-09-off-board-experiments-design.md (circuit 2), carried into
 * docs/superpowers/plans/2026-12-10-bench-experiment-circuits.md Task 4. Nothing here was reasoned
 * from what a current sink usually looks like.
 *
 * WHAT IS NOT HERE. No board, no BOM, no SPICE, no footprint for the panel parts. Whether the pin-6
 * voltage budget closes is `budget.ts`'s job and whether the hold outlasts the reset is `hold.ts`'s,
 * both analysis against transcribed figures and not a measurement of a chip.
 *
 * THE LOOP. Stage A, U2A, is a unity follower over a passive three-resistor summer (R6 from the DEPTH
 * wiper, R7 from the CENTRE wiper, R11 to ground), so CTRL is a clamped, buffered control voltage.
 * Stage B, U2B, compares CTRL with SENSE, the voltage across the emitter resistance (R9 plus RV7),
 * and drives Q1's base through R8, so the sink current is CTRL over that resistance. D2 stands between
 * pin 6 and Q1's collector. R10 is the fixed current that sets the delay with the sink off.
 */
import { circuit, net } from "../../lib/model/index.ts"
import type { Network } from "../../lib/model/index.ts"
import {
  ELECTROLYTIC, NON_POLARIZED_CAP, OPAMP_DUAL, RESISTOR,
  diode, nfet2N7000, npn2N3904, panelPotDivider, panelPotRheostat,
} from "./parts.ts"

/** The summing node: three resistors, U2A's non-inverting input, and Q2's drain. */
export const SUMMING_NET = "SUM"
/** Q1's emitter, U2B's inverting input, and R9. */
export const SENSE_NET = "SENSE"

/** Id to the spec's reference designator. The only place the two vocabularies meet. */
export const DESIGNATORS: Readonly<Record<string, string>> = {
  control_opamp: "U2",
  depth_pot: "RV5", depth_summing_resistor: "R6",
  centre_pot: "RV6", centre_summing_resistor: "R7",
  control_clamp_resistor: "R11",
  base_stopper: "R8",
  collector_blocking_diode: "D2",
  sense_floor_resistor: "R9", range_pot: "RV7",
  fixed_delay_resistor: "R10",
  loop_compensation_cap: "C8",
  sink_transistor: "Q1",
  supply_bypass: "C9", supply_bulk: "C10",
  startup_hold_fet: "Q2", startup_hold_cap: "C11", startup_hold_resistor: "R13",
  startup_hold_clamp_diode: "D1",
}

/**
 * Refuses a network whose D2 is absent or reversed.
 *
 * D2's anode must be on the `vco_drive` port's net (pin 6) and its cathode on Q1's collector. Without
 * it, or the wrong way round, Q1's collector would reach pin 6 directly or its base-collector junction
 * would conduct into pin 6. Not defaulted, because there is no safe value to fall back to:
 * docs/pt2399-core/DATASHEET.md records pin 6's programming method as NOT STATED and states no
 * maximum current for it, so nothing bounds what the pin may be asked to take.
 */
export function assertBlockingDiode(network: Network): void {
  const refuse = (what: string): Error => new Error(
    `assertBlockingDiode: ${what}. docs/pt2399-core/DATASHEET.md records pin 6's programming method as NOT STATED `
    + "and states no maximum current for it, so there is no safe value to default to: nothing else in the "
    + "network may stand in for the blocking diode. Restore D2 (collector_blocking_diode) anode on VCO_DRIVE, "
    + "cathode on Q1's collector, in circuits/vco-current-drive/vco-current-drive.ts.",
  )
  const d2 = network.components.find(c => c.id === "collector_blocking_diode")
  if (d2 === undefined) throw refuse('no component "collector_blocking_diode"')
  const q1 = network.components.find(c => c.id === "sink_transistor")
  if (q1 === undefined) throw refuse('no component "sink_transistor" to block')
  const pin = (c: typeof d2, name: string): string | undefined => {
    const conn = c.units[0]?.pins[name]
    return conn?.kind === "net" ? conn.net : undefined
  }
  const drive = network.ports.vco_drive
  if (drive === undefined) throw refuse('no "vco_drive" port, so there is no pin-6 net to block')
  const collector = pin(q1, "collector")
  if (pin(d2, "anode") !== drive || pin(d2, "cathode") !== collector || collector === drive) {
    throw refuse(
      `D2 is anode ${pin(d2, "anode") ?? "unconnected"}, cathode ${pin(d2, "cathode") ?? "unconnected"}, `
      + `where the anode must be on ${drive} and the cathode on Q1's collector (${collector ?? "unconnected"})`,
    )
  }
}

export function vcoCurrentDrive(): Network {
  const b = circuit()

  // U2. Section A is the follower: out strapped to in-. Section B is the sink's error amplifier.
  b.add({
    id: "control_opamp", kind: "opamp", parameters: {}, part: OPAMP_DUAL,
    pins: { "v+": net("VCC"), "v-": net("GND") },
    units: [
      { name: "A", pins: { "in+": net(SUMMING_NET), "in-": net("CTRL"), out: net("CTRL") } },
      { name: "B", pins: { "in+": net("CTRL"), "in-": net(SENSE_NET), out: net("DRIVE") } },
    ],
  })

  // The summer: DEPTH scales the CV, CENTRE sets the resting current from VCC, R11 clamps the sum.
  b.add(panelPotDivider("depth_pot", "100K", "GND", "DEPTH_W", "CV_IN"))
  b.resistor("depth_summing_resistor", "100K", { a: "DEPTH_W", b: SUMMING_NET }, RESISTOR)
  b.add(panelPotDivider("centre_pot", "100K", "GND", "CENTRE_W", "VCC"))
  b.resistor("centre_summing_resistor", "100K", { a: "CENTRE_W", b: SUMMING_NET }, RESISTOR)
  b.resistor("control_clamp_resistor", "10K", { a: SUMMING_NET, b: "GND" }, RESISTOR)

  // The sink: Q1's emitter on SENSE, its base through R8, its collector reaching pin 6 only through D2.
  b.resistor("base_stopper", "10K", { a: "DRIVE", b: "Q1_BASE" }, RESISTOR)
  b.add(npn2N3904("sink_transistor", "Q1_BASE", "Q1_COLLECTOR", SENSE_NET))
  b.add(diode("collector_blocking_diode", "VCO_DRIVE", "Q1_COLLECTOR"))
  b.capacitor("loop_compensation_cap", "100pF", { a: "DRIVE", b: SENSE_NET }, NON_POLARIZED_CAP)

  // R9 is in the CURRENT path, not the control path, so a collector-emitter short in Q1 still leaves
  // it in series with pin 6. The model has no tolerance field, so nothing on this part says so, but R9
  // is the one part specified at 1 %, because it alone enforces the PT2399's note 5 resistance floor.
  // The figure is TOLERANCE.resistor1pct in datasheet.ts, and what holds it is Task 5's floor test
  // (tests/circuits/vco-current-drive-budget.test.ts, "the floor clears note 5 at R9's worst case
  // with RANGE at zero"), which fails if the figure moves.
  b.resistor("sense_floor_resistor", "1K2", { a: SENSE_NET, b: "RANGE" }, RESISTOR)
  b.add(panelPotRheostat("range_pot", "20K", "GND", "RANGE"))
  b.resistor("fixed_delay_resistor", "47K", { a: "VCO_DRIVE", b: "GND" }, RESISTOR)

  b.capacitor("supply_bypass", "100nF", { a: "VCC", b: "GND" }, NON_POLARIZED_CAP)
  b.capacitor("supply_bulk", "10uF", { a: "VCC", b: "GND" }, ELECTROLYTIC)

  // The startup hold. The rail's step couples through C11 onto Q2's gate, so Q2 pulls SUM to ground
  // until R13 bleeds the gate back down, and the sink demands nothing through the chip's reset. C11 is non-polarized and that is load-bearing: its
  // gate side is driven below ground on power-down, D1 clamps it, and a polarized part there would be
  // reverse-biased every time.
  b.add(nfet2N7000("startup_hold_fet", "HOLD_GATE", SUMMING_NET, "GND"))
  b.capacitor("startup_hold_cap", "2.2uF", { a: "VCC", b: "HOLD_GATE" }, NON_POLARIZED_CAP)
  b.resistor("startup_hold_resistor", "1M", { a: "HOLD_GATE", b: "GND" }, RESISTOR)
  b.add(diode("startup_hold_clamp_diode", "GND", "HOLD_GATE"))

  b.port("cv_in", "CV_IN").port("vco_drive", "VCO_DRIVE").port("vcc", "VCC").port("gnd", "GND")

  const network = b.done()
  assertBlockingDiode(network)
  return network
}
