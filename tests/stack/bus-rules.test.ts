/** The generic bus pinout rules (plan 1 Task 5), on a small hand-built pinout: one compliant, then one control per rule. */
import { describe, expect, test } from "bun:test"
import { busRuleViolations, netsBesideAudio } from "../../tools/stack/bus-rules.ts"
import type { BusHeader, BusLineClass, BusPin } from "../../tools/stack/bus-rules.ts"
import type { CrossingNet } from "../../tools/stack/crossing-nets.ts"

const header: BusHeader = { rows: 2, columns: 5, mpn: "TEST-2x5", amps_per_pin: 3, source: "test fixture" }

/**
 * Columns as [odd pin, even pin]:
 *   1: AUD, GND   2: VCC, GND   3: VCC, USB_DP   4: SW, USB_DM   5: spare, GND
 */
const COMPLIANT: ReadonlyArray<readonly [string | null, string | null]> = [
  ["AUD", "GND"],
  ["VCC", "GND"],
  ["VCC", "USB_DP"],
  ["SW", "USB_DM"],
  [null, "GND"],
]

function pinsOf(columns: ReadonlyArray<readonly [string | null, string | null]>): BusPin[] {
  return columns.flatMap(([odd, even], i) => [
    { pin: 2 * i + 1, net: odd },
    { pin: 2 * i + 2, net: even },
  ])
}

/** The compliant pinout with `changes` (pin number to net) applied. */
function withPins(changes: Readonly<Record<number, string | null>>): BusPin[] {
  return pinsOf(COMPLIANT).map((p) => (p.pin in changes ? { pin: p.pin, net: changes[p.pin] ?? null } : p))
}

const classes: Record<string, BusLineClass> = {
  GND: "ground",
  AUD: "audio",
  SW: "switching",
  RELAY: "switching",
  VCC: "supply",
  USB_DP: "switching",
  USB_DM: "switching",
  LOCAL: "slow",
}

const crossingOf = (...nets: string[]): CrossingNet[] => nets.map((n) => ({ net: n, boards: ["a", "b"] }))
const crossing = crossingOf("GND", "AUD", "SW", "VCC", "USB_DP", "USB_DM")
const railAmps: Record<string, number> = { GND: 1, VCC: 1 }

const run = (over: Partial<Parameters<typeof busRuleViolations>[0]> = {}) =>
  busRuleViolations({ header, pins: pinsOf(COMPLIANT), classes, crossing, railAmps, ...over })

describe("busRuleViolations", () => {
  test("a compliant pinout has no violations", () => {
    expect(run()).toEqual([])
  })

  test("an audio pin with no ground beside it", () => {
    expect(run({ pins: withPins({ 2: null }) })).toEqual(['audio pin 1 ("AUD") has no ground pin beside it'])
  })

  test("an audio pin beside a relay drive", () => {
    const pins = withPins({ 3: "RELAY", 9: "VCC" })
    expect(run({ pins, crossing: crossingOf("GND", "AUD", "SW", "VCC", "USB_DP", "USB_DM", "RELAY") })).toEqual([
      'audio pin 1 ("AUD") is beside switching pin 3 ("RELAY")',
    ])
  })

  test("a supply rail on one pin", () => {
    expect(run({ pins: withPins({ 3: null }) })).toEqual(['supply net "VCC" is on 1 pin (5); it needs at least 2'])
  })

  test("a supply rail on fewer pins than its current needs", () => {
    expect(run({ railAmps: { GND: 1, VCC: 7 } })).toEqual(['supply net "VCC" is on 2 pins (3, 5); it needs at least 3'])
  })

  test("a supply net with no stated current refuses rather than defaulting", () => {
    expect(run({ railAmps: { GND: 1 } })).toEqual([
      'supply net "VCC" has no current in railAmps: state its current where the bus file reads its rail currents; not defaulted, because a rail sized for a guessed current is sized for nothing',
    ])
  })

  test("GND on one pin", () => {
    const violations = run({ pins: withPins({ 4: null, 10: null }) })
    expect(violations).toContain('ground net "GND" is on 1 pin (2); it needs at least 2')
  })

  test("a crossing net missing from the bus", () => {
    expect(run({ crossing: [...crossing, ...crossingOf("EXTRA")] })).toEqual(['crossing net "EXTRA" is not on the bus'])
  })

  test("a net on the bus that crosses nothing", () => {
    expect(run({ pins: withPins({ 9: "LOCAL" }) })).toEqual(['pin 9 carries "LOCAL", which crosses no boards'])
  })

  test("a net on the bus with no class", () => {
    const { SW: _sw, ...unclassed } = classes
    expect(run({ classes: unclassed })).toEqual(['pin 7 carries "SW", which has no class'])
  })

  test("a pin numbered twice", () => {
    const pins = pinsOf(COMPLIANT).map((p) => (p.pin === 9 ? { pin: 3, net: null } : p))
    const violations = run({ pins })
    expect(violations).toContain("pin 3 is numbered twice")
    expect(violations).toContain("pin 9 is missing from the pinout; a spare is listed with net null")
  })

  test("a pin outside the header", () => {
    expect(run({ pins: [...pinsOf(COMPLIANT), { pin: 11, net: null }] })).toEqual([
      "pin 11 is outside the header's pins 1 to 10",
    ])
  })

  test("a USB pair split", () => {
    const violations = run({ pins: withPins({ 7: "USB_DM", 8: "SW" }) })
    expect(violations).toContain('USB pair "USB_DP" / "USB_DM" is not on neighbouring pins')
  })

  test("a USB data pin with no ground beside it", () => {
    const violations = run({ pins: withPins({ 10: null }) })
    expect(violations).toEqual(['USB data pin 8 ("USB_DM") has no ground pin beside it'])
  })

  test("a USB data net whose partner is not on the bus", () => {
    const pins = withPins({ 8: "SW" })
    const violations = run({ pins, crossing: crossingOf("GND", "AUD", "SW", "VCC", "USB_DP") })
    expect(violations).toContain('USB data net "USB_DP" has no partner "USB_DM" on the bus')
  })
})

describe("netsBesideAudio", () => {
  const check = (nets: string[], pins: readonly BusPin[] = pinsOf(COMPLIANT)) =>
    netsBesideAudio({ header, pins, classes, nets: new Set(nets) })
  test("a named net away from every audio pin passes", () => {
    expect(check(["SW"])).toEqual([])
  })
  test("negative control: a named net on the pin beside an audio pin is reported, naming both pins", () => {
    // VCC is on pin 3 beside audio pin 1 in the fixture, so naming it must fail.
    const out = check(["VCC"])
    expect(out.length).toBeGreaterThan(0)
    expect(out[0]).toContain('pin 3 ("VCC")')
    expect(out[0]).toContain('audio pin 1 ("AUD")')
  })
})
