/**
 * The rig composes three circuits, each tested alone, and this is the first place they meet. The
 * tests here are about the BINDINGS: which pins share which net, and which names do not exist.
 * Nothing here says the three circuits work together electrically.
 *
 * Nets are read by scanning every pin of every component, never through the rig's own constants, so
 * a rig that bound the wrong port fails here instead of agreeing with itself.
 */
import { test, expect } from "bun:test"
import { circuit, prefixedName } from "../../lib/model/index.ts"
import type { Component, Network } from "../../lib/model/types.ts"
import { cmosChaosLfo } from "../../circuits/cmos-chaos-lfo/cmos-chaos-lfo.ts"
import { pt2399Core } from "../../circuits/pt2399-core/pt2399-core.ts"
import { vcoCurrentDrive } from "../../circuits/vco-current-drive/vco-current-drive.ts"
import {
  CORE_PREFIX, DRIVE_PREFIX, LFO_PREFIX, rigPt2399Core,
} from "../../circuits/vco-current-drive/rig-pt2399-core.ts"

/** Every pin on `net`, as "id:unit:pin" (package pins as "id::pin"), sorted. */
function pinsOnNet(network: Network, net: string): readonly string[] {
  const found: string[] = []
  for (const c of network.components) {
    for (const [pin, conn] of Object.entries(c.pins)) {
      if (conn.kind === "net" && conn.net === net) found.push(`${c.id}::${pin}`)
    }
    for (const u of c.units) {
      for (const [pin, conn] of Object.entries(u.pins)) {
        if (conn.kind === "net" && conn.net === net) found.push(`${c.id}:${u.name}:${pin}`)
      }
    }
  }
  return found.sort()
}

function allNets(network: Network): ReadonlySet<string> {
  const nets = new Set<string>()
  for (const c of network.components) {
    for (const conn of [...Object.values(c.pins), ...c.units.flatMap(u => Object.values(u.pins))]) {
      if (conn.kind === "net") nets.add(conn.net)
    }
  }
  return nets
}

function blockOwning(rig: Network, c: Component): string {
  const owners = rig.blocks.filter(b => b.componentIds.includes(c.id))
  if (owners.length !== 1) throw new Error(`component "${c.id}" is in ${owners.length} blocks, not one`)
  return owners[0].prefix
}

test("the rig composes three blocks flat", () => {
  expect(rigPt2399Core().blocks.map((b) => b.prefix)).toEqual(["lfo", "drive", "core"])
})

test("cv_out and cv_in land on one net", () => {
  const rig = rigPt2399Core()
  const lfoSwitch = prefixedName(LFO_PREFIX, "shape_select")
  const depthPot = prefixedName(DRIVE_PREFIX, "depth_pot")
  // SW2's common is pin "2" and RV5's cw is the end the control voltage drives.
  const cv = rig.components.find(c => c.id === lfoSwitch)?.units[0]?.pins["2"]
  expect(cv?.kind).toBe("net")
  if (cv?.kind !== "net") return
  expect(pinsOnNet(rig, cv.net)).toEqual([`${depthPot}:MAIN:cw`, `${lfoSwitch}:MAIN:2`].sort())
  // The pot's cw sits on that same net, read from the pot rather than assumed from the list above.
  const potCw = rig.components.find(c => c.id === depthPot)?.units[0]?.pins.cw
  expect(potCw).toEqual(cv)
})

test("vco_drive and the core's vco land on one net", () => {
  const rig = rigPt2399Core()
  const d2 = prefixedName(DRIVE_PREFIX, "collector_blocking_diode")
  const r10 = prefixedName(DRIVE_PREFIX, "fixed_delay_resistor")
  const u1 = prefixedName(CORE_PREFIX, "delay_ic")
  const pin6 = rig.components.find(c => c.id === u1)?.units[0]?.pins["6"]
  expect(pin6?.kind).toBe("net")
  if (pin6?.kind !== "net") return
  // Three pins bind the drive to the core (D2's anode, R10's a, U1 pin 6), and a fourth belongs on
  // the net by the core's own design: J1 pin 3, the header that brings pin 6 out to the drive. The
  // rig does not remove what the core already had, so the exact set is these four.
  const j1 = prefixedName(CORE_PREFIX, "power_signal_header")
  expect(pinsOnNet(rig, pin6.net)).toEqual(
    [`${d2}:MAIN:anode`, `${r10}:MAIN:a`, `${u1}:MAIN:6`, `${j1}:MAIN:3`].sort(),
  )
})

test("every port of all five is bound, and input and output pass through", () => {
  expect(Object.keys(rigPt2399Core().ports).sort()).toEqual(["gnd", "input", "output", "vcc"])
})

test("leaving a core port unbound fails by name", () => {
  expect(() =>
    circuit().include("core", pt2399Core(), { vcc: "+5V", gnd: "GND", vco: "VCO", output: "OUTPUT" }),
  ).toThrow('port "input" of the included network is not bound')
})

test("nesting the LFO inside the drive is refused", () => {
  const nested = circuit()
    .include("lfo", cmosChaosLfo(), { cv_out: "CV_IN", vcc: "VCC", gnd: "GND" })
    .port("cv_in", "CV_IN")
    .port("vcc", "VCC")
    .port("gnd", "GND")
    .done()
  expect(() =>
    circuit().include("drive", nested, { cv_in: "CV", vcc: "+5V", gnd: "GND" }),
  ).toThrow(/the included network itself includes blocks \(lfo\).*flattening would lose the inner boundary/)
  // Control: the unnested drive is accepted with its own four ports bound.
  expect(() =>
    circuit().include("drive", vcoCurrentDrive(), { cv_in: "CV", vco_drive: "VCO", vcc: "+5V", gnd: "GND" }),
  ).not.toThrow()
})

test("one rail and one ground reach all three blocks", () => {
  const rig = rigPt2399Core()
  const nets = allNets(rig)
  for (const absent of [
    "lfo_GND", "lfo_VCC", "lfo_CV_OUT", "drive_GND", "drive_VCC", "drive_CV_IN", "drive_VCO_DRIVE",
    "core_GND", "core_+5V", "core_VCO", "core_INPUT", "core_OUTPUT",
  ]) {
    expect(nets.has(absent)).toBe(false)
  }
  for (const shared of ["+5V", "GND"]) {
    const owners = new Set(
      rig.components
        .filter(c => pinsOnNet(rig, shared).some(p => p.startsWith(`${c.id}:`)))
        .map(c => blockOwning(rig, c)),
    )
    expect([...owners].sort()).toEqual(["core", "drive", "lfo"])
  }
  expect(rig.ports.vcc).toBe("+5V")
  expect(rig.ports.gnd).toBe("GND")
})

test("the rig adds no component of its own", () => {
  const rig = rigPt2399Core()
  const parts = [
    [LFO_PREFIX, cmosChaosLfo()],
    [DRIVE_PREFIX, vcoCurrentDrive()],
    [CORE_PREFIX, pt2399Core()],
  ] as const
  // Each block holds exactly the ids of its source circuit, prefixed: a part added to the rig, or
  // dropped on inclusion, changes one of these lists.
  for (const [prefix, source] of parts) {
    const block = rig.blocks.find(b => b.prefix === prefix)
    expect(block?.componentIds.slice().sort()).toEqual(source.components.map(c => prefixedName(prefix, c.id)).sort())
  }
  // And every component of the rig is in exactly one block (blockOwning throws otherwise).
  for (const c of rig.components) blockOwning(rig, c)
  expect(rig.components.length).toBeGreaterThan(0)
  expect(rig.components.length).toBe(parts.reduce((n, [, s]) => n + s.components.length, 0))
})
