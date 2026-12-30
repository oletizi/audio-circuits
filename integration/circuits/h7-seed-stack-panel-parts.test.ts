/**
 * The h7 Seed stack's panel-mount substitutions (plan 1 Task 2; CR-STACK-PANEL-PARTS in docs/h7-seed-stack/decisions.md):
 * the bench's panel parts, several of them right-angle parts for a board at right angles to the panel, replaced by parts
 * that fix to the panel by a nut with their legs in a board parallel to it. Form changes; the circuit does not.
 */
import { describe, expect, test } from "bun:test"
import { createHash } from "node:crypto"
import fs from "node:fs"
import path from "node:path"
import { footprintPads, isThroughHole } from "../../lib/kicad/footprint-pads.ts"
import { defaultFootprintDir, defaultKicadCli } from "../../lib/kicad/install.ts"
import type { Component, Network } from "../../lib/model/index.ts"
import { CONTROL_FIT_COMBINATIONS, type ControlFits } from "../../circuits/h7-seed-bench/manifest.ts"
import { OFF_BOARD } from "../../circuits/h7-seed-bench/off-board.ts"
import { benchRig } from "../../circuits/h7-seed-bench/rig.ts"
import { H7_SEED_STACK_LIBRARY, PROJECT_FOOTPRINT_LIBRARIES as STACK_LIBRARIES } from "../../circuits/h7-seed-stack/footprint-library.ts"
import { COPIED_FOOTPRINTS, STACK_FOOTPRINTS, footprintText } from "../../circuits/h7-seed-stack/footprints.ts"
import { PROJECT_FOOTPRINT_LIBRARIES as BENCH_LIBRARIES } from "../../circuits/h7-seed-bench/footprint-library.ts"
import { ALREADY_PANEL_MOUNT, PANEL_FEEDTHROUGHS, PANEL_SUBSTITUTIONS, applyKeptForms, applySubstitutions } from "../../circuits/h7-seed-stack/panel-parts.ts"
import { h7SeedStack } from "../../circuits/h7-seed-stack/stack.ts"
import { compareStackToBench } from "../../tests/circuits/h7-seed-stack-equivalence.ts"

const DIR = defaultFootprintDir(defaultKicadCli())
/** The libraries a stack footprint may resolve from: KiCad's, the stack's and the bench's. Not the paused box version's. */
const STACK_RESOLVABLE = { ...STACK_LIBRARIES, ...BENCH_LIBRARIES }
const ALL_POTS: ControlFits = ["pot", "pot", "pot", "pot", "pot", "pot"]
const ALL_BUTTONS: ControlFits = ["button", "button", "button", "button", "button", "button"]

function mpnOf(c: Component): string {
  const mpn = c.part?.mpn
  if (mpn === undefined) throw new Error(`${c.id} has no MPN`)
  return mpn
}

/** The pins of `c` that are on a net: the pins the part uses. */
function usedPins(c: Component): string[] {
  return [c.pins, ...c.units.map((u) => u.pins)].flatMap((pins) => Object.entries(pins).filter(([, conn]) => conn.kind === "net").map(([pin]) => pin))
}

function panelBlockIds(network: Network): ReadonlySet<string> {
  return new Set(network.blocks.filter((b) => b.prefix === "panel").flatMap((b) => b.componentIds))
}

describe("the stack's panel parts", () => {
  test("every panel part of the bench rig is covered or named as already panel-mount", () => {
    const bench = new Set<string>()
    for (const item of OFF_BOARD) for (const fit of Object.values(item.fits)) bench.add(mpnOf(fit.component))
    // The parts on the board a person reaches through the panel: the panel block's lamps and the panel USB-C socket.
    const rig = benchRig(ALL_POTS)
    const panel = panelBlockIds(rig)
    for (const c of rig.components) {
      const symbol = c.part?.symbol ?? ""
      // The USB-C symbol's library and name are tested apart: the footprint-name sweep would read the joined prefix as a name.
      const usbC = symbol.split(":")[0] === "Connector" && (symbol.split(":")[1] ?? "").startsWith("USB_C_Receptacle")
      if ((panel.has(c.id) && symbol === "Device:LED") || usbC) bench.add(mpnOf(c))
    }
    const covered = [
      ...PANEL_SUBSTITUTIONS.map((s) => s.benchMpn),
      ...ALREADY_PANEL_MOUNT.map((a) => a.mpn),
      ...PANEL_FEEDTHROUGHS.map((f) => f.benchMpn),
    ]
    expect(new Set(covered).size).toBe(covered.length)
    expect([...covered].sort()).toEqual([...bench].sort())
    for (const a of ALREADY_PANEL_MOUNT) {
      expect(a.source).not.toBe("")
      expect(a.mount).not.toBe("")
    }
    for (const f of PANEL_FEEDTHROUGHS) {
      for (const text of [f.mpn, f.source, f.differsFromPedal, f.wiring]) expect(text.trim()).not.toBe("")
    }
  })

  test("a feedthrough's board part stays on the board unchanged, through-hole, its footprint on disk", () => {
    for (const fits of [ALL_POTS, ALL_BUTTONS]) {
      const bench = benchRig(fits)
      const stack = h7SeedStack(fits)
      for (const f of PANEL_FEEDTHROUGHS) {
        const parts = bench.components.filter((c) => c.part?.mpn === f.benchMpn)
        expect(parts.length).toBeGreaterThan(0)
        for (const c of parts) {
          expect(stack.components.find((x) => x.id === c.id)?.part).toEqual(c.part)
          const fp = c.part?.footprint
          if (fp === undefined) throw new Error(`${c.id} has no footprint`)
          expect(isThroughHole(fp, DIR, STACK_RESOLVABLE)).toBe(true)
        }
      }
    }
  })

  test("a substitution changes form, not the circuit, for every fit (but for the named NC pins, STACK_REPRESENTATION_CHANGES)", () => {
    for (const fits of CONTROL_FIT_COMBINATIONS) expect(compareStackToBench(fits, h7SeedStack(fits)).differences).toEqual([])
  })

  test("the stack carries each substitute, and no bench part it replaces, in both fits", () => {
    const replaced = new Set(PANEL_SUBSTITUTIONS.map((s) => s.benchMpn))
    for (const fits of [ALL_POTS, ALL_BUTTONS]) {
      const stack = h7SeedStack(fits)
      for (const c of stack.components) expect(replaced.has(c.part?.mpn ?? "")).toBe(false)
      const bench = benchRig(fits)
      for (const s of PANEL_SUBSTITUTIONS) {
        const ids = bench.components.filter((c) => c.part?.mpn === s.benchMpn).map((c) => c.id)
        for (const id of ids) {
          const c = stack.components.find((x) => x.id === id)
          expect(c?.part?.mpn).toBe(s.mpn)
          expect(c?.part?.footprint).toBe(s.footprint)
          expect(c?.part?.symbol).toBe(s.symbol)
        }
      }
    }
  })

  test("every substitution's footprint resolves on disk and has a pad for every pin the part uses", () => {
    for (const s of PANEL_SUBSTITUTIONS) {
      // Hand-building (spec goal 5): every panel part's footprint is through-hole, no SMT pad.
      expect({ footprint: s.footprint, throughHole: isThroughHole(s.footprint, DIR, STACK_RESOLVABLE) }).toEqual({ footprint: s.footprint, throughHole: true })
      const pads = new Set(footprintPads(s.footprint, DIR, STACK_RESOLVABLE).map((p) => p.number))
      for (const pad of Object.values(s.pads)) expect(pads.has(pad)).toBe(true)
      let seen = 0
      for (const fits of [ALL_POTS, ALL_BUTTONS]) {
        for (const c of benchRig(fits).components.filter((x) => x.part?.mpn === s.benchMpn)) {
          seen += 1
          for (const pin of usedPins(c)) {
            expect({ part: c.id, pin, pad: s.pads[pin] ?? null }).toEqual({ part: c.id, pin, pad: expect.any(String) })
            expect(pads.has(s.pads[pin] ?? "")).toBe(true)
          }
        }
      }
      expect(seen).toBeGreaterThan(0)
    }
    for (const a of ALREADY_PANEL_MOUNT) expect(footprintPads(a.footprint, DIR, STACK_RESOLVABLE).length).toBeGreaterThan(0)
  })

  test("the committed project footprints are the ones footprints.ts draws, and the copies are the bytes recorded", () => {
    const files = fs.readdirSync(H7_SEED_STACK_LIBRARY).filter((f) => f.endsWith(".kicad_mod")).sort()
    expect(files).toEqual([...STACK_FOOTPRINTS, ...COPIED_FOOTPRINTS].map((f) => `${f.name}.kicad_mod`).sort())
    for (const f of STACK_FOOTPRINTS) {
      expect(fs.readFileSync(path.join(H7_SEED_STACK_LIBRARY, `${f.name}.kicad_mod`), "utf8")).toBe(footprintText(f))
    }
    for (const f of COPIED_FOOTPRINTS) {
      const bytes = fs.readFileSync(path.join(H7_SEED_STACK_LIBRARY, `${f.name}.kicad_mod`))
      expect(createHash("sha256").update(bytes).digest("hex")).toBe(f.sha256)
    }
  })

  test("every component of the stack has a footprint that resolves on disk, for every fit, from no box-version library", () => {
    const pads = new Map<string, number>()
    for (const fits of CONTROL_FIT_COMBINATIONS) {
      const missing: string[] = []
      for (const c of h7SeedStack(fits).components) {
        const fp = c.part?.footprint
        if (fp === undefined) {
          missing.push(c.id)
          continue
        }
        expect(fp.startsWith("h7_seed_prototype:")).toBe(false)
        if (!pads.has(fp)) pads.set(fp, footprintPads(fp, DIR, STACK_RESOLVABLE).length)
        expect(pads.get(fp)).toBeGreaterThan(0)
      }
      expect(missing).toEqual([])
    }
  })

  test("a kept panel part carries its recorded footprint and pads in the stack, a pad for every pin it uses", () => {
    for (const fits of [ALL_POTS, ALL_BUTTONS]) {
      for (const a of ALREADY_PANEL_MOUNT) {
        const fpPads = new Set(footprintPads(a.footprint, DIR, STACK_RESOLVABLE).map((p) => p.number))
        for (const c of h7SeedStack(fits).components.filter((x) => x.part?.mpn === a.mpn)) {
          expect(c.part?.footprint).toBe(a.footprint)
          expect(c.part?.pads).toEqual(a.pads)
          for (const pin of usedPins(c)) expect(fpPads.has(a.pads[pin] ?? "")).toBe(true)
        }
      }
    }
  })
})

describe("applySubstitutions refuses", () => {
  const network = benchRig(ALL_POTS)
  const first = PANEL_SUBSTITUTIONS[0]
  if (first === undefined) throw new Error("PANEL_SUBSTITUTIONS is empty")

  test("a substitution with an empty differsFromPedal or source refuses", () => {
    expect(() => applySubstitutions(network, [{ ...first, differsFromPedal: "" }])).toThrow(/differsFromPedal/)
    expect(() => applySubstitutions(network, [{ ...first, source: "" }])).toThrow(/source/)
  })

  test("a substitution naming an MPN not in the network refuses", () => {
    expect(() => applySubstitutions(network, [{ ...first, benchMpn: "NOT-A-BENCH-PART" }])).toThrow(/NOT-A-BENCH-PART/)
  })

  test("a kept part with no evidence, not in the network, or missing a pad refuses", () => {
    const lamp = ALREADY_PANEL_MOUNT.find((a) => a.footprint.startsWith("LED_THT:"))
    if (lamp === undefined) throw new Error("no lamp in ALREADY_PANEL_MOUNT")
    expect(() => applyKeptForms(network, [{ ...lamp, source: "" }])).toThrow(/source/)
    expect(() => applyKeptForms(network, [{ ...lamp, mpn: "NOT-A-BENCH-PART" }])).toThrow(/NOT-A-BENCH-PART/)
    expect(() => applyKeptForms(network, [{ ...lamp, pads: { anode: "2" } }])).toThrow(/cathode/)
  })

  test("a dropped pin that is on a net refuses: only an NC pin may be dropped (STACK_REPRESENTATION_CHANGES)", () => {
    const jack = network.components.find((c) => c.part?.mpn === first.benchMpn)
    const unit = jack?.units[0]
    if (jack === undefined || unit === undefined || unit.pins["SN"] === undefined) throw new Error(`no ${first.benchMpn} with an SN pin in its first unit`)
    const onNet = { ...jack, units: [{ ...unit, pins: { ...unit.pins, SN: { kind: "net", net: "GND" } as const } }, ...jack.units.slice(1)] }
    const copy = { ...network, components: network.components.map((c) => (c.id === jack.id ? onNet : c)) }
    expect(() => applySubstitutions(copy, [first])).toThrow(/only an NC pin may be dropped/)
  })

  test("a substitution with no pad for a pin the part uses refuses", () => {
    expect(() => applySubstitutions(network, [{ ...first, pads: {} }])).toThrow(/pad/)
  })
})
