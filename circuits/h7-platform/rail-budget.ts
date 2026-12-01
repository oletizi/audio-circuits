/**
 * The carrier's worst-case draw on the module's two output rails, per supported state.
 *
 * LIMITS. 3V3_D: 25 mA continuous, all loads together (docs/h7-platform/power.md:395, section 5.4).
 * VREF_A: 10 mA continuous (architecture.md:227). They bound the carrier's AGGREGATE draw, so
 * `railDraw` sums every component with a pin on the rail and REFUSES any that has no entry in
 * `RAIL_LOADS`, naming it: a load added to a rail without a stated current must not be left out
 * of the sum (plan review focus 6).
 *
 * RESISTOR CURRENTS are computed from the resistor's value READ FROM THE NETWORK, at -1 % and the
 * rails' 3.513 V maximum (power.md:378: the module buck's 3.274-3.513 V range; VREF_A is the same
 * 3V3 through the module's VDDA ferrite, architecture.md:227). No resistor value is copied here.
 *
 * Each entry takes the network as well as the state, because the value it reads lives there.
 * Every combination of the three state flags is supported (controller ruling CR-CARRIER-DUMMY-LOADS).
 *
 * IDS are the composed carrier's (`carrier-board.ts`): cut one's parts carry the `carrier_` block
 * prefix since the loopback plan's Task 3, so every key below is `cutOne(<id in carrier/cut-one.ts>)`.
 *
 * A RAIL IS NAMED BY ITS CONTRACT SIGNAL, and found on the composed carrier by `RAIL_NETS`: 3V3_D is a
 * port of cut one (sai_iso binds it) and keeps its name; VREF_A reaches no other block, so since the
 * loopback plan's controller ruling 12 it is private to cut one and `include()` names it
 * `carrier_VREF_A`.
 */
import { prefixedName } from "../../lib/model/index.ts"
import type { Component, Network } from "../../lib/model/index.ts"
import { isResistor } from "../../tools/bom/rail-bound.ts"
import { CUT_ONE_PREFIX } from "./carrier/cut-one.ts"
import { carrierBlockPrefix } from "./carrier-rulings.ts"

/** A cut-one part's id in the composed carrier. */
const cutOne = (id: string): string => prefixedName(CUT_ONE_PREFIX, id)
/** A part of the pedal's `sai_iso` block, as the carrier includes it (CR-CARRIER-BLOCKS). */
const saiIso = (id: string): string => prefixedName(carrierBlockPrefix("sai_iso"), id)

/** power.md:402: the pedal's declared 3V3_D load for the module-side SAI buffer, U_ISO_M, 2.15 mA. */
const SAI_ISOLATION_MODULE_SIDE_A = 2.15e-3

export type Rail = "3V3_D" | "VREF_A"

/** Each rail's net on the composed carrier (see the module doc). */
export const RAIL_NETS: Readonly<Record<Rail, string>> = { "3V3_D": "3V3_D", VREF_A: cutOne("VREF_A") }

export interface CarrierState {
  /** The 3V3_D dummy-load jumper is fitted. */
  readonly dummy3v3d: boolean
  /** The VREF_A dummy-load jumper is fitted. */
  readonly dummyVrefA: boolean
  /** Firmware holds USB_EN_N (OE) low, closing the USB isolation switch. */
  readonly usbEnabled: boolean
}

export interface RailLoad {
  /** Where the figure comes from. */
  readonly source: string
  /** Worst-case current in amps drawn from the rail by this component. */
  readonly amps: (state: CarrierState, network: Network) => number
}

/** power.md:378: the module buck's output maximum, 3.513 V. */
export const RAIL_MAX_V = 3.513
/** 1 % resistors at their low end. */
const RESISTOR_LOW = 0.99

/** TI SCDS220M p. 5, section 5.5 (VCC 3.6 V): I_CC max 30 uA, switch on or off, control inputs at VCC or GND. */
const TS3USB221_ICC_A = 30e-6
/** Same table: Delta-I_CC max 20 uA per control input at 1.8 V (VCC 3.6 V), allowed for both S and OE. */
const TS3USB221_DELTA_ICC_A = 20e-6
const TS3USB221_CONTROL_INPUTS = 2
/** Same table: I_IN, control inputs, +/-1 uA, the OE input current drawn through the pull-up. */
const TS3USB221_IIN_A = 1e-6

function connectionsOf(c: Component): [string, string][] {
  const out: [string, string][] = []
  for (const pins of [c.pins, ...c.units.map((u) => u.pins)]) {
    for (const [pin, conn] of Object.entries(pins)) if (conn.kind === "net") out.push([pin, conn.net])
  }
  return out
}

function component(network: Network, id: string): Component {
  const found = network.components.find((c) => c.id === id)
  if (found === undefined) throw new Error(`rail budget: component "${id}" is not in the network`)
  return found
}

function ohms(c: Component): number {
  if (!isResistor(c)) {
    throw new Error(`rail budget: "${c.id}" is kind "${c.kind}", not a resistor, so its current cannot be computed from a resistance`)
  }
  return c.parameters.ohms
}

/** Worst-case current through a 1 % resistor across the full rail maximum. */
export function worstResistorAmps(resistorOhms: number): number {
  return RAIL_MAX_V / (resistorOhms * RESISTOR_LOW)
}

/**
 * The dummy resistor behind a jumper: the one resistor on the jumper's far net, whose other pin
 * is on GND. Refuses anything else, because a dummy load of any other shape is not what the
 * worst-case formula describes.
 */
export function dummyResistorBehind(network: Network, jumperId: string, rail: Rail): Component {
  const railNet = RAIL_NETS[rail]
  const far = connectionsOf(component(network, jumperId)).filter(([, n]) => n !== railNet).map(([, n]) => n)
  const farNet = far[0]
  if (far.length !== 1 || farNet === undefined) {
    throw new Error(`rail budget: jumper "${jumperId}" must have exactly one pin off ${railNet} (rail ${rail}), found ${far.length}`)
  }
  const loads = network.components.filter((c) => c.id !== jumperId && connectionsOf(c).some(([, n]) => n === farNet))
  const only = loads[0]
  if (loads.length !== 1 || only === undefined) {
    throw new Error(`rail budget: net "${farNet}" behind jumper "${jumperId}" must hold exactly one resistor, found ${loads.map((c) => c.id).join(", ") || "none"}`)
  }
  const nets = connectionsOf(only).map(([, n]) => n).sort()
  if (only.kind !== "resistor" || nets.join(",") !== [farNet, "GND"].sort().join(",")) {
    throw new Error(`rail budget: "${only.id}" behind jumper "${jumperId}" must be a resistor from ${farNet} to GND`)
  }
  return only
}

const ZERO = (why: string): RailLoad => ({ source: why, amps: () => 0 })
const SOURCE = ZERO("the module socket: the rail's source, not a load")
const BREAKOUT = ZERO("a breakout header pin: no DC path on the carrier (it carries whatever a user clips on, which is outside this budget)")
const TEST_POINT = ZERO("a probe test point: no DC path")

function dummy(jumperId: string, rail: Rail, fitted: (s: CarrierState) => boolean): RailLoad {
  return {
    source: `the dummy load behind ${jumperId}: ${RAIL_MAX_V} V / (R x 0.99), R read from the network, when fitted (ruling CR-CARRIER-DUMMY-LOADS)`,
    amps: (s, n) => (fitted(s) ? worstResistorAmps(ohms(dummyResistorBehind(n, jumperId, rail))) : 0),
  }
}

export const RAIL_LOADS: Readonly<Record<Rail, Readonly<Record<string, RailLoad>>>> = {
  "3V3_D": {
    [cutOne("j_mod_b")]: SOURCE,
    [cutOne("brk_b")]: BREAKOUT,
    [cutOne("tp_3v3d")]: TEST_POINT,
    [cutOne("c_usbsw")]: ZERO("decoupling capacitor: no DC path"),
    [cutOne("u_usbsw")]: {
      source: "TS3USB221 I_CC 30 uA + Delta-I_CC 20 uA x 2 control inputs + I_IN 1 uA (SCDS220M p. 5, section 5.5), in every state: the switch is powered whenever 3V3_D is up",
      amps: () => TS3USB221_ICC_A + TS3USB221_DELTA_ICC_A * TS3USB221_CONTROL_INPUTS + TS3USB221_IIN_A,
    },
    [cutOne("r_usben")]: {
      source: `R_USBEN with OE held at 0 V when USB is enabled: ${RAIL_MAX_V} V / (R x 0.99), R read from the network (R-14: 0.35 mA); 0 otherwise, OE then sitting at 3V3_D`,
      amps: (s, n) => (s.usbEnabled ? worstResistorAmps(ohms(component(n, cutOne("r_usben")))) : 0),
    },
    [cutOne("j_dummy_3v3d")]: dummy(cutOne("j_dummy_3v3d"), "3V3_D", (s) => s.dummy3v3d),
    // The pedal's sai_iso, included (loopback plan Task 4): U_ISO_M is powered from 3V3_D (architecture.md:255).
    [saiIso("u_iso_m")]: {
      source: "power.md:402 (sai-isolation-module-side, 2.15 mA: the module-side SAI buffer, the pedal's declared 3V3_D load for it), in every state",
      amps: () => SAI_ISOLATION_MODULE_SIDE_A,
    },
    [saiIso("c_iso_m")]: ZERO("U_ISO_M's decoupling capacitor: no DC path"),
  },
  VREF_A: {
    [cutOne("j_mod_b")]: SOURCE,
    [cutOne("brk_b")]: BREAKOUT,
    [cutOne("tp_vref_a")]: TEST_POINT,
    [cutOne("j_dummy_vref_a")]: dummy(cutOne("j_dummy_vref_a"), "VREF_A", (s) => s.dummyVrefA),
  },
}

/** The carrier's worst-case draw on `rail` in `state`, in amps. Refuses an unbudgeted load. */
export function railDraw(network: Network, rail: Rail, state: CarrierState): number {
  const table = RAIL_LOADS[rail]
  const railNet = RAIL_NETS[rail]
  if (!network.components.some((c) => connectionsOf(c).some(([, n]) => n === railNet))) {
    throw new Error(`rail budget: no component of the network is on ${railNet}, rail ${rail}'s net (RAIL_NETS); a rail with nothing on it is a misnamed rail, not a zero draw`)
  }
  let total = 0
  for (const c of network.components) {
    if (!connectionsOf(c).some(([, n]) => n === railNet)) continue
    const entry = table[c.id]
    if (entry === undefined) {
      throw new Error(
        `rail budget: component "${c.id}" has a pin on ${railNet} but no RAIL_LOADS["${rail}"] entry. ` +
          "Every part on the rail must state its worst-case current (0 with a reason, if it draws none); " +
          "leaving it out would understate the aggregate the contract limit bounds.",
      )
    }
    total += entry.amps(state, network)
  }
  return total
}
