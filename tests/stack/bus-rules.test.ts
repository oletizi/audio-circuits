/** The generic bus pinout rules (plan 1 Task 5), on a small hand-built pinout: one compliant, then one control per rule. */
import { describe, expect, test } from "bun:test"
import { busRuleViolations, neighbourPins } from "../../tools/stack/bus-rules.ts"
import type { BusHeader, BusLineClass, BusPin } from "../../tools/stack/bus-rules.ts"
import type { CrossingNet } from "../../tools/stack/crossing-nets.ts"

const header: BusHeader = {
  rows: 2, parts: [{ columns: 6, facingEnd: null, audio: false }], mpn: "TEST-2x6", amps_per_pin: 3, source: "test fixture",
}

/**
 * Columns as [odd pin, even pin]:
 *   1: AUD, GND   2: VCC, SW   3: VCC, spare   4: GND, GND   5: USB_DP, USB_DM   6: GND, GND
 * The USB pair is across a column with a ground column on each side: ground, signal, signal, ground.
 */
const COMPLIANT: ReadonlyArray<readonly [string | null, string | null]> = [
  ["AUD", "GND"],
  ["VCC", "SW"],
  ["VCC", null],
  ["GND", "GND"],
  ["USB_DP", "USB_DM"],
  ["GND", "GND"],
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
  busRuleViolations({ header, pins: pinsOf(COMPLIANT), classes, crossing, railAmps, audioSupplies: new Set(), switchedSupplies: new Set(), audioDirection: { AUD: "input" }, ...over })

describe("busRuleViolations", () => {
  test("a compliant pinout has no violations", () => {
    expect(run()).toEqual([])
  })

  test("an audio pin with no ground beside it", () => {
    expect(run({ pins: withPins({ 2: null }) })).toContain('audio pin 1 ("AUD") has no ground pin beside it')
  })

  test("an audio pin beside a relay drive", () => {
    const pins = withPins({ 3: "RELAY", 6: "VCC" })
    expect(run({ pins, crossing: crossingOf("GND", "AUD", "SW", "VCC", "USB_DP", "USB_DM", "RELAY") })).toEqual([
      'audio pin 1 ("AUD") is beside switching pin 3 ("RELAY")',
    ])
  })

  test("option A: an audio pin without ground across the row is refused, naming what is there", () => {
    const why = "the owner's G360 option A gives each audio signal its own ground across the row"
    expect(run({ pins: withPins({ 2: "VCC", 5: null }) })).toContain(`audio pin 1 ("AUD") has "VCC" across the row at pin 2, not ground; ${why}`)
  })

  test("option A: an audio input beside an audio output along its row is refused", () => {
    const out = run({
      pins: withPins({ 3: "OUT", 4: "GND", 5: null, 6: "VCC" }),
      classes: { ...classes, OUT: "audio" },
      crossing: [...crossing, ...crossingOf("OUT")],
      audioDirection: { AUD: "input", OUT: "output" },
    })
    expect(out).toContain(
      'audio input pin 1 ("AUD") is beside audio output pin 3 ("OUT") along its row; the owner\'s G360 option A never puts an input beside an output, where coupling would feed an output back into an input',
    )
  })

  test("an audio net with no direction refuses rather than escaping the input-beside-output check", () => {
    expect(run({ audioDirection: {} })).toEqual([
      'audio net "AUD" has no direction in audioDirection; say whether it is an input, an output or a bias where the bus file states the directions. Not defaulted: a net with no direction would escape the input-beside-output check',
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
    const violations = run({ pins: withPins({ 7: null, 8: null, 11: null, 12: null }) })
    expect(violations).toContain('ground net "GND" is on 1 pin (2); it needs at least 2')
  })

  test("a crossing net missing from the bus", () => {
    expect(run({ crossing: [...crossing, ...crossingOf("EXTRA")] })).toEqual(['crossing net "EXTRA" is not on the bus'])
  })

  test("a net on the bus that crosses nothing", () => {
    expect(run({ pins: withPins({ 6: "LOCAL" }) })).toEqual(['pin 6 carries "LOCAL", which crosses no boards'])
  })

  test("a net on the bus with no class", () => {
    const { SW: _sw, ...unclassed } = classes
    expect(run({ classes: unclassed })).toEqual(['pin 4 carries "SW", which has no class'])
  })

  test("a pin numbered twice", () => {
    const pins = pinsOf(COMPLIANT).map((p) => (p.pin === 9 ? { pin: 3, net: null } : p))
    const violations = run({ pins })
    expect(violations).toContain("pin 3 is numbered twice")
    expect(violations).toContain("pin 9 is missing from the pinout; a spare is listed with net null")
  })

  test("a pin outside the header", () => {
    expect(run({ pins: [...pinsOf(COMPLIANT), { pin: 13, net: null }] })).toEqual([
      "pin 13 is outside the header's pins 1 to 12",
    ])
  })

  test("a USB pair split", () => {
    const violations = run({ pins: withPins({ 6: "USB_DM", 10: "SW" }) })
    expect(violations).toContain('USB pair "USB_DP" / "USB_DM" is not on neighbouring pins')
  })

  test("a USB data pin with no ground beside it", () => {
    const violations = run({ pins: withPins({ 8: null, 12: null }) })
    expect(violations).toContain('USB data pin 10 ("USB_DM") has no ground pin beside it')
  })

  test("negative control: a supply or a switching line beside a USB pair is refused (ground, signal, signal, ground)", () => {
    const why = "which is neither its partner nor ground; the owner's G360 puts a ground on both sides of each USB pair (ground, signal, signal, ground)"
    expect(run({ pins: withPins({ 7: "VCC", 5: null }) })).toContain(`USB data pin 9 ("USB_DP") is beside pin 7 ("VCC"), ${why}`)
    expect(run({ pins: withPins({ 8: "SW", 4: null }) })).toContain(`USB data pin 10 ("USB_DM") is beside pin 8 ("SW"), ${why}`)
    expect(run({ pins: withPins({ 8: null }) })).toContain(`USB data pin 10 ("USB_DM") is beside pin 8 (reserved), ${why}`)
  })

  test("negative control: a USB pair in its part's last column is refused, the part's end is not a ground", () => {
    const short: BusHeader = { ...header, parts: [{ columns: 5, facingEnd: null, audio: false }] }
    const out = run({ header: short, pins: pinsOf(COMPLIANT.slice(0, 5)) })
    expect(out).toContain(
      "USB data pin 9 (\"USB_DP\") is in part 1's last column, with no pin beyond it; the owner's G360 puts a ground on both sides of each USB pair, and the part's end is not a ground. Give the pair a ground column on that side",
    )
    expect(out.some((m) => m.startsWith('USB data pin 10 ("USB_DM") is in part 1\'s last column'))).toBe(true)
  })

  test("a USB data net whose partner is not on the bus", () => {
    const pins = withPins({ 10: "SW", 4: null })
    const violations = run({ pins, crossing: crossingOf("GND", "AUD", "SW", "VCC", "USB_DP") })
    expect(violations).toContain('USB data net "USB_DP" has no partner "USB_DM" on the bus')
  })
})

/**
 * Two parts (G360). Part 1 is audio, its column 3 facing part 2; part 2 is digital, its column 1 facing part 1:
 *   part 1 (pins 1-6):  1: AUD, GND   2: GND, AUD   3: VA, VA
 *   part 2 (pins 7-12): 1: LOCAL, GND   2: VCC, VCC   3: SW, null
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
  ["LOCAL", "GND"], ["VCC", "VCC"], ["SW", null],
]
const splitClasses: Record<string, BusLineClass> = { ...classes, VA: "supply" }
let switchedSupplies: ReadonlySet<string> = new Set()
const splitRun = (pins: readonly BusPin[] = pinsOf(SPLIT)) =>
  busRuleViolations({
    header: SPLIT_HEADER, pins, classes: splitClasses, crossing: crossingOf("GND", "AUD", "SW", "VCC", "VA", "LOCAL"),
    railAmps: { GND: 1, VCC: 1, VA: 1 }, audioSupplies: new Set(["VA"]), switchedSupplies, audioDirection: { AUD: "input" },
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

  test("a part with no facing end is not ordered", () => {
    const loose: BusHeader = { ...SPLIT_HEADER, parts: SPLIT_HEADER.parts.map((p) => ({ ...p, facingEnd: null })) }
    const out = busRuleViolations({
      header: loose, pins: splitWith({ 7: "SW", 11: "LOCAL" }), classes: splitClasses,
      crossing: crossingOf("GND", "AUD", "SW", "VCC", "VA", "LOCAL"), railAmps: { GND: 1, VCC: 1, VA: 1 }, audioSupplies: new Set(["VA"]),
      switchedSupplies: new Set(), audioDirection: { AUD: "input" },
    })
    expect(out).toEqual([])
  })
})
