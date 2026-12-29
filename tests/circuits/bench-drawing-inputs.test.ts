/**
 * The drawing inputs of the two off-board bench circuits, checked in a cheap test run so that a
 * missing symbol, a missing designator or a renamed rail fails here rather than inside
 * `intentFromNetwork` at draft time, after every electrical test has passed.
 *
 * The partition test rebuilds the expected nets WITHOUT `intentFromNetwork`: it walks the
 * `Network`'s components and pins itself and numbers the pins from `part.symbolPins` and
 * `PIN_NUMBERS` directly. Routing the expectation through the code under test would compare a
 * value with itself.
 */
import { readdirSync } from "node:fs"
import { expect, test } from "bun:test"
import type { Component, Network } from "../../lib/model/types.ts"
import { drawingIntent as lfoDrawingIntent, LFO_DRAWING } from "../../circuits/cmos-chaos-lfo/cmos-chaos-lfo.drawing.ts"
import { DESIGNATORS as LFO_DESIGNATORS, cmosChaosLfo } from "../../circuits/cmos-chaos-lfo/cmos-chaos-lfo.ts"
import { PIN_NUMBERS as LFO_PIN_NUMBERS } from "../../circuits/cmos-chaos-lfo/parts.ts"
import { drawingIntent as driveDrawingIntent, DRIVE_DRAWING } from "../../circuits/vco-current-drive/vco-current-drive.drawing.ts"
import { DESIGNATORS as DRIVE_DESIGNATORS, vcoCurrentDrive } from "../../circuits/vco-current-drive/vco-current-drive.ts"
import { PIN_NUMBERS as DRIVE_PIN_NUMBERS } from "../../circuits/vco-current-drive/parts.ts"
import * as rig from "../../circuits/vco-current-drive/rig-pt2399-core.ts"

type PinNumbers = Readonly<Record<string, Readonly<Record<string, string>>>>

interface Case {
  readonly name: string
  readonly network: Network
  readonly designators: Readonly<Record<string, string>>
  readonly pinNumbers: PinNumbers
  readonly intent: ReturnType<typeof lfoDrawingIntent>
  readonly inputs: { readonly netKinds: Readonly<Record<string, string>> }
}

const CASES: readonly Case[] = [
  { name: "cmos-chaos-lfo", network: cmosChaosLfo(), designators: LFO_DESIGNATORS, pinNumbers: LFO_PIN_NUMBERS, intent: lfoDrawingIntent(), inputs: LFO_DRAWING },
  { name: "vco-current-drive", network: vcoCurrentDrive(), designators: DRIVE_DESIGNATORS, pinNumbers: DRIVE_PIN_NUMBERS, intent: driveDrawingIntent(), inputs: DRIVE_DRAWING },
]

/** Duplicated on purpose from the platform's `pinNumberFor`: importing it would couple this test to the code under test. One pin's number, read straight from the part's symbolPins or the PIN_NUMBERS table. */
function pinNumber(component: Component, unit: string | undefined, pin: string, pinNumbers: PinNumbers): string {
  const symbolPins = component.part?.symbolPins
  // A part with symbolPins numbers every pin through it; otherwise the kind's table, and a switch's
  // pins are already the symbol's own numbers.
  const found =
    symbolPins !== undefined
      ? symbolPins[unit ?? "package"]?.[pin]
      : (pinNumbers[component.kind]?.[pin] ?? (/^\d+$/.test(pin) ? pin : undefined))
  if (found === undefined) throw new Error(`test: no number for ${component.id} ${unit ?? "package"}/${pin}`)
  return found
}

/** Each net as a sorted list of REF.PIN members, rebuilt from the Network alone; plus the declared NCs. */
function modelPartition(c: Case): { nets: Map<string, string[]>; nc: string[] } {
  const nets = new Map<string, string[]>()
  const nc: string[] = []
  for (const component of c.network.components) {
    const ref = c.designators[component.id]
    if (ref === undefined) throw new Error(`test: no designator for ${component.id}`)
    const groups: { unit: string | undefined; pins: Component["pins"] }[] = [
      { unit: undefined, pins: component.pins },
      ...component.units.map((u) => ({ unit: u.name, pins: u.pins })),
    ]
    for (const g of groups) {
      for (const [pin, conn] of Object.entries(g.pins)) {
        const member = `${ref}.${pinNumber(component, g.unit, pin, c.pinNumbers)}`
        if (conn.kind === "nc") nc.push(member)
        else nets.set(conn.net, [...(nets.get(conn.net) ?? []), member])
      }
    }
  }
  return { nets, nc }
}

test("every component of both circuits has a symbol and a designator", () => {
  for (const c of CASES) {
    const seen = new Map<string, string>()
    for (const component of c.network.components) {
      expect(component.part?.symbol, `${c.name}: ${component.id} has no part.symbol`).toBeDefined()
      const ref = c.designators[component.id]
      expect(ref, `${c.name}: ${component.id} has no DESIGNATORS entry`).toBeDefined()
      if (ref === undefined) continue
      expect(seen.get(ref), `${c.name}: ${component.id} and ${seen.get(ref)} share ${ref}`).toBeUndefined()
      seen.set(ref, component.id)
    }
    // And no designator names a component the model lacks.
    const ids = new Set(c.network.components.map((x) => x.id))
    for (const id of Object.keys(c.designators)) {
      expect(ids.has(id), `${c.name}: DESIGNATORS maps "${id}", which is not a component`).toBe(true)
    }
  }
})

// WHAT THIS DOES NOT CATCH: both sides derive pin numbers from the same tables (`part.symbolPins`
// and `PIN_NUMBERS`), so a WRONG number moves a pin identically on both and cancels. What catches
// that is the netlist comparison against a committed drawn page, which for these two circuits
// cannot exist until their pages are drafted and committed - until then their pin numbers are
// unverified against a real symbol. `tests/circuits/drafted-kicad-round-trip.test.ts` is the live
// example, and `tests/circuits/sheet-pin-numbers.ts:23-27` states the principle: a wrong number
// moves a pin to a net the drawing does not put it on, and `compareSheetToModel`'s
// `netMembership` reports the pair.
test("each intent's net partition is identical to the model's, as sets of REF.PIN sets", () => {
  for (const c of CASES) {
    const expected = new Set([...modelPartition(c).nets.values()].map((m) => [...m].sort().join(" ")))
    const actual = new Set(c.intent.nets.map((n) => [...n.pins].sort().join(" ")))
    expect(expected.size).toBeGreaterThan(5)
    expect([...actual].sort(), c.name).toEqual([...expected].sort())
    // Net names carry through too, not only the grouping.
    expect(c.intent.nets.map((n) => n.name).sort()).toEqual([...modelPartition(c).nets.keys()].sort())
    // Every part of the model is a part of the intent, under its designator.
    expect(c.intent.parts.map((p) => p.ref).sort()).toEqual(c.network.components.map((x) => c.designators[x.id]).sort())
  }
})

test("every no-connect in the intent is a pin the model declares NC", () => {
  for (const c of CASES) {
    expect([...c.intent.noConnect].sort(), c.name).toEqual(modelPartition(c).nc.sort())
  }
  // The LFO's three unused 40106 outputs (D, E, F: pins 8, 10, 12) and nothing else; the drive has none.
  const lfo = CASES[0]
  const drive = CASES[1]
  if (lfo === undefined || drive === undefined) throw new Error("test: cases missing")
  expect(lfo.intent.noConnect.length).toBe(3)
  // The literal numbers, read from the KiCad symbol on disk and NOT from PIN_NUMBERS or
  // part.symbolPins, so a wrong entry in those tables is caught for these three pins. Source:
  // kicad-symbols 9.0.3 4xxx.kicad_sym, symbol "40106": the output pins of units 4, 5 and 6 (the
  // unused inverters D, E, F) are numbered 8, 10 and 12.
  const hex = lfo.designators["hex_schmitt"]
  if (hex === undefined) throw new Error("test: hex_schmitt has no designator")
  expect([...lfo.intent.noConnect].sort()).toEqual([`${hex}.10`, `${hex}.12`, `${hex}.8`])
  expect(drive.intent.noConnect).toEqual([])
})

test("the declared net kinds exist in each circuit", () => {
  for (const c of CASES) {
    const names = new Set(c.intent.nets.map((n) => n.name))
    expect(Object.keys(c.inputs.netKinds).sort()).toEqual(["GND", "VCC"])
    for (const name of Object.keys(c.inputs.netKinds)) {
      expect(names.has(name), `${c.name}: net ${name}`).toBe(true)
    }
    expect(c.intent.nets.find((n) => n.name === "GND")?.kind).toBe("ground")
    expect(c.intent.nets.find((n) => n.name === "VCC")?.kind).toBe("power")
  }
})

test("the rig has no drawing inputs, deliberately", () => {
  // No rig page: the two circuit pages plus the core's existing page are what he wires from, and
  // a third page of the same parts would be a fourth place for values to drift. The scan asserts
  // that the two circuit directories hold exactly these two drawing files; a drawing file in some
  // other circuit's directory is not looked for.
  const circuitsDir = new URL("../../circuits/", import.meta.url)
  const found = readdirSync(circuitsDir, { withFileTypes: true })
    .filter((e) => e.isDirectory())
    .flatMap((e) => readdirSync(new URL(`${e.name}/`, circuitsDir)).filter((f) => f.endsWith(".drawing.ts")).map((f) => `${e.name}/${f}`))
  const own = ["cmos-chaos-lfo/cmos-chaos-lfo.drawing.ts", "vco-current-drive/vco-current-drive.drawing.ts"]
  expect(found.filter((f) => f.startsWith("cmos-chaos-lfo/") || f.startsWith("vco-current-drive/")).sort()).toEqual(own)
  expect(Object.keys(rig).filter((k) => k === "drawingIntent" || k.endsWith("_DRAWING"))).toEqual([])
})
