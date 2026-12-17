/** The generic bus pinout rules (plan 1 Task 5), on a small hand-built pinout: one compliant, then one control per rule. */
import { describe, expect, test } from "bun:test"
import { busRuleViolations, neighbourPins, netsBesideAudio } from "../../tools/stack/bus-rules.ts"
import type { BusHeader, BusLineClass, BusPin } from "../../tools/stack/bus-rules.ts"
import type { CrossingNet } from "../../tools/stack/crossing-nets.ts"

const header: BusHeader = {
  rows: 2, parts: [{ columns: 5, facingEnd: null, audio: false }], mpn: "TEST-2x5", amps_per_pin: 3, source: "test fixture",
}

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
  busRuleViolations({ header, pins: pinsOf(COMPLIANT), classes, crossing, railAmps, audioSupplies: new Set(), switchedSupplies: new Set(), ...over })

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

/**
 * Two parts (G360). Part 1 is audio, its column 3 facing part 2; part 2 is digital, its column 1 facing part 1:
 *   part 1 (pins 1-6):  1: AUD, GND   2: GND, AUD   3: VA, VA
 *   part 2 (pins 7-12): 1: LOCAL, GND   2: VCC, VCC   3: SW, GND
 */
const SPLIT_HEADER: BusHeader = {
  rows: 2,
  parts: [{ columns: 3, facingEnd: "last-column", audio: true }, { columns: 3, facingEnd: "first-column", audio: false }],
  mpn: "TEST-2x3 + TEST-2x3",
  amps_per_pin: 3,
  source: "test fixture",
}
const SPLIT: ReadonlyArray<readonly [string | null, string | null]> = [
  ["AUD", "GND"], ["GND", "AUD"], ["VA", "VA"],
  ["LOCAL", "GND"], ["VCC", "VCC"], ["SW", "GND"],
]
const splitClasses: Record<string, BusLineClass> = { ...classes, VA: "supply" }
let switchedSupplies: ReadonlySet<string> = new Set()
const splitRun = (pins: readonly BusPin[] = pinsOf(SPLIT)) =>
  busRuleViolations({
    header: SPLIT_HEADER, pins, classes: splitClasses, crossing: crossingOf("GND", "AUD", "SW", "VCC", "VA", "LOCAL"),
    railAmps: { GND: 1, VCC: 1, VA: 1 }, audioSupplies: new Set(["VA"]), switchedSupplies,
  })
const splitWith = (changes: Readonly<Record<number, string | null>>): BusPin[] =>
  pinsOf(SPLIT).map((p) => (p.pin in changes ? { pin: p.pin, net: changes[p.pin] ?? null } : p))

describe("a header of two parts (G360)", () => {
  test("a compliant split pinout has no violations", () => {
    expect(splitRun()).toEqual([])
  })

  test("the gap between parts is not adjacency", () => {
    expect(neighbourPins(5, SPLIT_HEADER)).toEqual([3, 6])
    expect(neighbourPins(7, SPLIT_HEADER)).toEqual([9, 8])
  })

  test("an audio pin whose only ground is across the gap has no ground beside it", () => {
    // Part 1's last column becomes AUD, GND would only be found at pin 8 on part 2.
    const out = splitRun(splitWith({ 5: "AUD", 6: "VA", 3: "VA", 4: "AUD", 2: "GND", 1: "AUD" }))
    expect(out).toContain('audio pin 5 ("AUD") has no ground pin beside it')
  })

  test("negative control: a switching net moved onto the audio part is refused, naming the net and why", () => {
    const out = splitRun(splitWith({ 11: "AUD", 1: "SW" }))
    expect(out).toContain(
      'pin 1 (part 1 pin 1, an audio part) carries "SW" (switching), which is not an audio net, an audio supply or ground; ' +
        "G360 keeps the audio socket to those so that nothing but audio and its references shares it with the audio lines. Move it to a part that is not audio",
    )
  })

  test("a slow net, a non-audio supply and a reserved spare on the audio part are each refused", () => {
    const out = splitRun(splitWith({ 5: "LOCAL", 7: "VA", 6: null, 12: "VA" }))
    expect(out.some((m) => m.startsWith('pin 5 (part 1 pin 5, an audio part) carries "LOCAL" (slow)'))).toBe(true)
    expect(out.some((m) => m.startsWith("pin 6 (part 1 pin 6, an audio part) is a reserved spare"))).toBe(true)
    const vcc = splitRun(splitWith({ 5: "VCC", 9: "VA" }))
    expect(vcc.some((m) => m.startsWith('pin 5 (part 1 pin 5, an audio part) carries "VCC" (supply)'))).toBe(true)
  })

  test("negative control: a switching net no farther from the facing end than a slow net is reported", () => {
    const out = splitRun(splitWith({ 7: "SW", 11: "LOCAL" }))
    expect(out).toContain(
      'switching or switched-current pin 7 ("SW") on part 2 is 0 columns from the end facing the other part (column 1), no farther than slow or ' +
        'supply pin 11 ("LOCAL") at 2; the owner\'s G360 puts the switching or switched-current pins at the far end of the rows, for the most separation between the parts\' signals',
    )
  })

  test("negative control: an audio signal no farther from the facing end than an audio supply is reported", () => {
    const out = splitRun(splitWith({ 5: "AUD", 4: "VA", 1: "VA", 6: "GND", 2: "AUD" }))
    expect(out.some((m) => m.startsWith('audio signal pin 5 ("AUD") on part 1 is 0 columns from the end facing the other part (column 3)'))).toBe(true)
  })

  test("negative control: a switched-current supply is ordered with the switching nets", () => {
    // VCC at part 2's column 2 is nearer the facing end than nothing else of its group; named switched, it must sit past LOCAL.
    switchedSupplies = new Set(["VCC"])
    try {
      expect(splitRun()).toEqual([])
      const out = splitRun(splitWith({ 7: "VCC", 9: "LOCAL" }))
      expect(out.some((m) => m.startsWith('switching or switched-current pin 7 ("VCC") on part 2 is 0 columns'))).toBe(true)
    } finally {
      switchedSupplies = new Set()
    }
  })

  test("negative control: a part carrying a supply with one ground of its own is refused", () => {
    const out = splitRun(splitWith({ 8: "LOCAL", 7: null }))
    expect(out).toContain(
      'part 2 has 1 ground pin and carries "VCC" (1 A); it needs at least 2 of its own, because the return of a rail on this part has no path through another part\'s socket',
    )
  })

  test("a part with no facing end is not ordered", () => {
    const loose: BusHeader = { ...SPLIT_HEADER, parts: SPLIT_HEADER.parts.map((p) => ({ ...p, facingEnd: null })) }
    const out = busRuleViolations({
      header: loose, pins: splitWith({ 7: "SW", 11: "LOCAL" }), classes: splitClasses,
      crossing: crossingOf("GND", "AUD", "SW", "VCC", "VA", "LOCAL"), railAmps: { GND: 1, VCC: 1, VA: 1 }, audioSupplies: new Set(["VA"]),
      switchedSupplies: new Set(),
    })
    expect(out).toEqual([])
  })
})
