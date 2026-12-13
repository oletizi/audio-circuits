/** The h7 Seed stack's bus file held to the bus rules (plan 1 Task 5), for every control fit, with review issue 41's controls. */
import { describe, expect, test } from "bun:test"
import { CONTROL_FIT_COMBINATIONS } from "../../circuits/h7-seed-bench/manifest.ts"
import { rail3v3Budget } from "../../circuits/h7-seed-bench/supplies.ts"
import { BUS_HEADER, BUS_PINS, NET_CLASSES, RAIL_AMPS, BUS_HEADER_PARTS, SWITCHED_CURRENT_SUPPLIES } from "../../circuits/h7-seed-stack/bus.ts"
import { boardOf } from "../../circuits/h7-seed-stack/ownership.ts"
import { h7SeedStack } from "../../circuits/h7-seed-stack/stack.ts"
import { busRuleViolations, neighbourPins, netsBesideAudio, usbPartner } from "../../tools/stack/bus-rules.ts"
import type { BusPin } from "../../tools/stack/bus-rules.ts"
import { crossingNets } from "../../tools/stack/crossing-nets.ts"

const crossingFor = (k: number) => crossingNets(h7SeedStack(CONTROL_FIT_COMBINATIONS[k]), boardOf)
const crossing0 = crossingFor(0)
const violations = (pins: readonly BusPin[], k = 0) =>
  busRuleViolations({ header: BUS_HEADER, pins, classes: NET_CLASSES, crossing: k === 0 ? crossing0 : crossingFor(k), railAmps: RAIL_AMPS })
const without = (net: string): BusPin[] => BUS_PINS.map((p) => (p.net === net ? { pin: p.pin, net: null } : p))
const total = BUS_HEADER.rows * BUS_HEADER.columns
/** Plan 1 Task 5: "the smallest column count that satisfies the rules with at least four reserved spares". */
const MIN_SPARES = 4

describe("the h7 Seed stack bus", () => {
  test("the bus file breaks no rule, for every control fit's crossing set", () => {
    for (let k = 0; k < CONTROL_FIT_COMBINATIONS.length; k++) expect(violations(BUS_PINS, k)).toEqual([])
  })

  test("review issue 41's controls: removing a raw audio, a raw power or a USB connector net is caught", () => {
    for (const net of ["bypass_IN_TIP_L", "power_VIN_JACK", "io_USB_C_DP"]) {
      expect(BUS_PINS.some((p) => p.net === net)).toBe(true)
      expect(violations(without(net))).toContain(`crossing net "${net}" is not on the bus`)
    }
  })

  test("the reserved spares meet the plan's minimum", () => {
    expect(BUS_PINS.filter((p) => p.net === null).length).toBeGreaterThanOrEqual(MIN_SPARES)
  })

  test("the USB rule finds both data pairs by its naming convention", () => {
    const usb = crossing0.map((c) => c.net).filter((n) => usbPartner(n) !== null).sort()
    expect(usb).toEqual(["USB_DM", "USB_DP", "io_USB_C_DM", "io_USB_C_DP"])
  })

  test("the column count is the least the rules allow with the plan's minimum of spares", () => {
    const nets = crossing0.map((c) => c.net)
    const cls = (n: string) => NET_CLASSES[n]
    const pinsNeeded = (n: string) => Math.max(2, Math.ceil((RAIL_AMPS[n] ?? Infinity) / BUS_HEADER.amps_per_pin))
    const supplyPins = nets.filter((n) => cls(n) === "supply").reduce((s, n) => s + pinsNeeded(n), 0)
    const singlePins = nets.filter((n) => cls(n) !== "supply" && cls(n) !== "ground").length
    // A ground pin has at most three neighbours, and each audio pin and each USB data pin needs one of them.
    const needingGround = nets.filter((n) => cls(n) === "audio" || usbPartner(n) !== null).length
    const groundPins = nets
      .filter((n) => cls(n) === "ground")
      .reduce((s, n) => s + Math.max(pinsNeeded(n), Math.ceil(needingGround / 3)), 0)
    const leastPins = supplyPins + singlePins + groundPins + MIN_SPARES
    expect(BUS_HEADER.columns).toBe(Math.ceil(leastPins / 2))
  })

  test("every audio and USB data pin finds its ground within one header part, not across the gap between parts", () => {
    const partOf = (pin: number): number => {
      const column = Math.ceil(pin / 2)
      let first = 1
      for (let i = 0; i < BUS_HEADER_PARTS.length; i++) {
        const part = BUS_HEADER_PARTS[i]
        if (part === undefined) break
        if (column < first + part.columns) return i
        first += part.columns
      }
      throw new Error(`pin ${pin} is beyond every header part`)
    }
    expect(BUS_HEADER_PARTS.reduce((s, p) => s + p.columns, 0)).toBe(BUS_HEADER.columns)
    const netAt = new Map(BUS_PINS.map((p) => [p.pin, p.net]))
    for (const p of BUS_PINS) {
      if (p.net === null || (NET_CLASSES[p.net] !== "audio" && usbPartner(p.net) === null)) continue
      const grounds = neighbourPins(p.pin, total).filter((m) => {
        const n = netAt.get(m)
        return n !== undefined && n !== null && NET_CLASSES[n] === "ground" && partOf(m) === partOf(p.pin)
      })
      expect({ pin: p.pin, grounds: grounds.length > 0 }).toEqual({ pin: p.pin, grounds: true })
    }
  })

  test("the 3V3 branches' currents are every 3V3 rail load, each counted once", () => {
    const branches = ["V_COIL", "V_LED", "V_MIDI", "3V3_PU"].reduce((s, n) => s + (RAIL_AMPS[n] ?? NaN), 0)
    expect(branches).toBeCloseTo(rail3v3Budget().faultedA, 12)
  })

  test("no switched-current supply is header-adjacent to an audio pin, and a swap onto one is caught", () => {
    const check = (pins: readonly BusPin[]) =>
      netsBesideAudio({ header: BUS_HEADER, pins, classes: NET_CLASSES, nets: SWITCHED_CURRENT_SUPPLIES })
    for (const net of SWITCHED_CURRENT_SUPPLIES) expect(BUS_PINS.some((p) => p.net === net)).toBe(true)
    expect(check(BUS_PINS)).toEqual([])
    // Negative control: V_COIL on pin 2, beside audio pin 1 (bypass_IN_TIP_L).
    const swapped = BUS_PINS.map((p) => (p.pin === 2 ? { pin: 2, net: "V_COIL" } : p))
    expect(check(swapped).length).toBeGreaterThan(0)
  })
})
