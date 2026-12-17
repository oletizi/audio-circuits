/**
 * The h7 Seed stack's bus file held to the bus rules (plan 1 Task 5; G360's split by function), for every control fit,
 * with review issue 41's controls and negative controls for the audio-part and facing-end rules.
 */
import { describe, expect, test } from "bun:test"
import { CONTROL_FIT_COMBINATIONS } from "../../circuits/h7-seed-bench/manifest.ts"
import { rail3v3Budget } from "../../circuits/h7-seed-bench/supplies.ts"
import { AUDIO_SUPPLIES, BUS_HEADER, BUS_PINS, NET_CLASSES, RAIL_AMPS, BUS_HEADER_PARTS, SWITCHED_CURRENT_SUPPLIES } from "../../circuits/h7-seed-stack/bus.ts"
import { boardOf } from "../../circuits/h7-seed-stack/ownership.ts"
import { h7SeedStack } from "../../circuits/h7-seed-stack/stack.ts"
import { busRuleViolations, neighbourPins, pinPlace, usbPartner } from "../../tools/stack/bus-rules.ts"
import type { BusPin } from "../../tools/stack/bus-rules.ts"
import { crossingNets } from "../../tools/stack/crossing-nets.ts"

const crossingFor = (k: number) => crossingNets(h7SeedStack(CONTROL_FIT_COMBINATIONS[k]), boardOf)
const crossing0 = crossingFor(0)
const violations = (pins: readonly BusPin[], k = 0) =>
  busRuleViolations({
    header: BUS_HEADER, pins, classes: NET_CLASSES, crossing: k === 0 ? crossing0 : crossingFor(k), railAmps: RAIL_AMPS, audioSupplies: AUDIO_SUPPLIES,
    switchedSupplies: SWITCHED_CURRENT_SUPPLIES,
  })
const without = (net: string): BusPin[] => BUS_PINS.map((p) => (p.net === net ? { pin: p.pin, net: null } : p))
/** The pinout with the nets on bus pins `a` and `b` exchanged. */
const swap = (a: number, b: number): BusPin[] => {
  const na = BUS_PINS[a - 1].net
  const nb = BUS_PINS[b - 1].net
  return BUS_PINS.map((p) => (p.pin === a ? { pin: a, net: nb } : p.pin === b ? { pin: b, net: na } : p))
}
const pinOf = (net: string): number => {
  const p = BUS_PINS.find((x) => x.net === net)
  if (p === undefined) throw new Error(`test: "${net}" is on no bus pin`)
  return p.pin
}
const partOfPin = (pin: number): number => pinPlace(pin, BUS_HEADER)?.part ?? 0
const AUDIO_PART = BUS_HEADER_PARTS.findIndex((p) => p.role === "audio") + 1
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

  test("the reserved spares meet the plan's minimum, all on the digital part", () => {
    const spares = BUS_PINS.filter((p) => p.net === null)
    expect(spares.length).toBeGreaterThanOrEqual(MIN_SPARES)
    for (const p of spares) expect(BUS_HEADER_PARTS[partOfPin(p.pin) - 1]?.role).toBe("digital")
  })

  test("the audio part carries only audio nets, the audio supplies and ground; a switching net moved onto it is refused", () => {
    expect(AUDIO_PART).toBe(1)
    for (const p of BUS_PINS.filter((x) => partOfPin(x.pin) === AUDIO_PART)) {
      const net = p.net ?? "(reserved)"
      const cls = NET_CLASSES[net]
      expect({ net, ok: cls === "audio" || cls === "ground" || AUDIO_SUPPLIES.has(net) }).toEqual({ net, ok: true })
    }
    // Negative control: io_USB_C_DP exchanged with bypass_IN_TIP_L, which puts the receptacle's USB data on the audio part.
    const out = violations(swap(pinOf("bypass_IN_TIP_L"), pinOf("io_USB_C_DP")))
    expect(out).toContain(
      `pin 1 (part 1 pin 1, an audio part) carries "io_USB_C_DP" (switching), which is not an audio net, an audio supply or ground; ` +
        "G360 keeps the audio socket to those so that nothing but audio and its references shares it with the audio lines. Move it to a part that is not audio",
    )
    // V_COIL (switched current) onto audio pin 3, beside audio pin 1: refused by the audio-part rule, the check that
    // stands where netsBesideAudio did (see the note at the end of this file).
    const coil = violations(swap(3, pinOf("V_COIL")))
    expect(coil.some((m) => m.startsWith('pin 3 (part 1 pin 3, an audio part) carries "V_COIL" (supply)'))).toBe(true)
    // And a reserved spare on the audio part is refused too: its future net is unknown.
    const spare = violations(swap(pinOf("VA_PROTO"), BUS_PINS.length))
    expect(spare.some((m) => m.includes("is a reserved spare; a spare's future net is unknown"))).toBe(true)
  })

  test("the facing ends: audio signals and switching nets are at the far ends of their parts, and a swap toward the facing end is caught", () => {
    expect(BUS_HEADER_PARTS.map((p) => [p.role, p.facingEnd])).toEqual([["audio", "last-column"], ["digital", "first-column"]])
    const ordering = (pins: readonly BusPin[]) => violations(pins).filter((m) => m.includes("from the end facing the other part"))
    expect(ordering(BUS_PINS)).toEqual([])
    // Negative control, digital part: RELAY_EN exchanged with POS1, which puts a switching net in the column facing the audio socket.
    const digital = ordering(swap(pinOf("POS1"), pinOf("RELAY_EN")))
    expect(digital.some((m) => m.startsWith(`switching or switched-current pin ${pinOf("POS1")} ("RELAY_EN")`))).toBe(true)
    // Negative control, digital part: V_COIL (switched current) exchanged with VREF_A, into the column facing the audio socket.
    expect(BUS_HEADER_PARTS[1].facingEnd).toBe("first-column")
    expect(pinPlace(pinOf("VREF_A"), BUS_HEADER)).toEqual({ part: 2, pin: 1, column: 1 })
    const coil = ordering(swap(pinOf("VREF_A"), pinOf("V_COIL")))
    expect(coil.some((m) => m.startsWith(`switching or switched-current pin ${pinOf("VREF_A")} ("V_COIL")`))).toBe(true)
    // Negative control, audio part: bypass_IN_TIP_L exchanged with VA_PROTO, which puts an audio signal in the facing column.
    const audio = ordering(swap(pinOf("bypass_IN_TIP_L"), pinOf("VA_PROTO")))
    expect(audio.some((m) => m.startsWith(`audio signal pin ${pinOf("VA_PROTO")} ("bypass_IN_TIP_L")`))).toBe(true)
  })

  test("VREF_A is on the digital part, in the column facing the audio part, and not an audio supply", () => {
    expect(AUDIO_SUPPLIES.has("VREF_A")).toBe(false)
    for (const p of BUS_PINS.filter((x) => x.net === "VREF_A")) expect(pinPlace(p.pin, BUS_HEADER)?.column).toBe(1)
    expect(BUS_PINS.filter((x) => x.net === "VREF_A").map((p) => partOfPin(p.pin))).toEqual([2, 2])
  })

  test("each part has its own grounds for the rails it carries; a part stripped to one ground is refused", () => {
    for (const part of [1, 2]) {
      expect(BUS_PINS.filter((p) => partOfPin(p.pin) === part && p.net === "GND").length).toBeGreaterThanOrEqual(2)
    }
    // Negative control: the digital part's two grounds at column 17 become reserved, leaving it the one at column 9.
    const stripped = BUS_PINS.map((p) => (partOfPin(p.pin) === 2 && p.net === "GND" && pinPlace(p.pin, BUS_HEADER)?.column !== 9 ? { pin: p.pin, net: null } : p))
    expect(violations(stripped).some((m) => m.startsWith('part 2 has 1 ground pin and carries "power_VIN_JACK"'))).toBe(true)
  })

  test("the USB rule finds both data pairs by its naming convention", () => {
    const usb = crossing0.map((c) => c.net).filter((n) => usbPartner(n) !== null).sort()
    expect(usb).toEqual(["USB_DM", "USB_DP", "io_USB_C_DM", "io_USB_C_DP"])
  })

  test("each part's column count is the least the rules allow, with the plan's minimum of spares on the digital part", () => {
    const nets = crossing0.map((c) => c.net)
    const cls = (n: string) => NET_CLASSES[n]
    const pinsNeeded = (n: string) => Math.max(2, Math.ceil((RAIL_AMPS[n] ?? Infinity) / BUS_HEADER.amps_per_pin))
    const onAudio = (n: string) => cls(n) === "audio" || AUDIO_SUPPLIES.has(n)
    const supplyPins = (ns: string[]) => ns.filter((n) => cls(n) === "supply").reduce((s, n) => s + pinsNeeded(n), 0)
    const singlePins = (ns: string[]) => ns.filter((n) => cls(n) !== "supply" && cls(n) !== "ground").length
    // A ground pin has at most three neighbours on its own part, and each audio pin and each USB data pin needs one of them.
    const groundsFor = (count: number) => Math.ceil(count / 3)
    const audioNets = nets.filter(onAudio)
    const digitalNets = nets.filter((n) => !onAudio(n) && cls(n) !== "ground")
    const audioGrounds = groundsFor(audioNets.filter((n) => cls(n) === "audio").length)
    const digitalGrounds = groundsFor(digitalNets.filter((n) => usbPartner(n) !== null).length)
    const audioLeast = supplyPins(audioNets) + singlePins(audioNets) + audioGrounds
    const digitalLeast = supplyPins(digitalNets) + singlePins(digitalNets) + digitalGrounds + MIN_SPARES
    expect(audioGrounds + digitalGrounds).toBeGreaterThanOrEqual(pinsNeeded("GND"))
    expect(BUS_HEADER_PARTS.map((p): number => p.columns)).toEqual([Math.ceil(audioLeast / 2), Math.ceil(digitalLeast / 2)])
    for (const p of BUS_HEADER_PARTS) expect(p.columns).toBeLessThanOrEqual(36)
  })

  test("the gap between the parts is not adjacency: the parts' facing columns are not neighbours", () => {
    const lastOfFirst = 2 * BUS_HEADER_PARTS[0].columns
    for (const n of [lastOfFirst - 1, lastOfFirst]) for (const m of neighbourPins(n, BUS_HEADER)) expect(partOfPin(m)).toBe(1)
    for (const n of [lastOfFirst + 1, lastOfFirst + 2]) for (const m of neighbourPins(n, BUS_HEADER)) expect(partOfPin(m)).toBe(2)
  })

  test("every audio and USB data pin finds its ground on its own part", () => {
    const netAt = new Map(BUS_PINS.map((p) => [p.pin, p.net]))
    for (const p of BUS_PINS) {
      if (p.net === null || (NET_CLASSES[p.net] !== "audio" && usbPartner(p.net) === null)) continue
      const grounds = neighbourPins(p.pin, BUS_HEADER).filter((m) => {
        const n = netAt.get(m)
        return n !== undefined && n !== null && NET_CLASSES[n] === "ground" && partOfPin(m) === partOfPin(p.pin)
      })
      expect({ pin: p.pin, grounds: grounds.length > 0 }).toEqual({ pin: p.pin, grounds: true })
    }
  })

  test("the 3V3 branches' currents are every 3V3 rail load, each counted once", () => {
    const branches = ["V_COIL", "V_LED", "V_MIDI", "3V3_PU"].reduce((s, n) => s + (RAIL_AMPS[n] ?? NaN), 0)
    expect(branches).toBeCloseTo(rail3v3Budget().faultedA, 12)
  })

  // No netsBesideAudio check here. The pinout is split by function: no supply outside AUDIO_SUPPLIES may sit on the audio
  // part (the audio-part rule refuses it), and adjacency stops at the part, so a switched-current supply beside an audio
  // pin is refused by that rule first and netsBesideAudio could never be the only check to catch it. The switched-current
  // supplies are held instead by the ordering rule (switchedSupplies), whose V_COIL control is above.

})
