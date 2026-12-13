/**
 * Junction footprints of the h7 Seed bench board (plan Task 2; CR-BENCH-JUNCTION-FOOTPRINTS, CR-BENCH-WIRE-HOLE,
 * CR-BENCH-PIN-NAMES). Each footprint's pads are the installed PinHeader_1x0N_P2.54mm_Vertical's, read from disk here.
 */
import { describe, expect, test } from "bun:test"
import fs from "node:fs"
import os from "node:os"
import path from "node:path"
import {
  JUNCTION_FOOTPRINTS,
  JUNCTION_SPECS,
  WIRE_22AWG_CONDUCTOR_MM,
  junctionFootprint,
  writeJunctionLibrary,
} from "../../circuits/h7-seed-bench/junction-footprints.ts"
import { H7_SEED_BENCH_LIBRARY, PROJECT_FOOTPRINT_LIBRARIES } from "../../circuits/h7-seed-bench/footprint-library.ts"
import { isThroughHole } from "../../lib/kicad/footprint-pads.ts"
import { child, children, parseSexpr } from "../../lib/kicad/sexpr.ts"
import type { SNode } from "../../lib/kicad/sexpr.ts"
import { RULE_MINIMUMS } from "../../tools/pcb/fab-standard.ts"
import { defaultFootprintDir } from "../../lib/kicad/install.ts"
import { KICAD_CLI } from "../../lib/kicad/netlist.ts"

const FOOTPRINT_LIBRARY_ROOT = process.env["KICAD_FOOTPRINTS"] ?? defaultFootprintDir(KICAD_CLI)

const HEADER_DIR = path.join(FOOTPRINT_LIBRARY_ROOT, "Connector_PinHeader_2.54mm.pretty")

interface PadFigures {
  readonly number: string
  readonly shape: string
  readonly at: readonly string[]
  readonly size: readonly string[]
  readonly drill: readonly string[]
  readonly layers: readonly string[]
}

function need(node: SNode, name: string): SNode {
  const found = child(node, name)
  if (found === undefined) throw new Error(`form (${node.name}) has no (${name}) child`)
  return found
}

function padsOf(text: string): readonly PadFigures[] {
  return children(parseSexpr(text), "pad").map((pad) => ({
    number: pad.atoms[0] ?? "",
    shape: pad.atoms[2] ?? "",
    at: need(pad, "at").atoms,
    size: need(pad, "size").atoms,
    drill: need(pad, "drill").atoms,
    layers: need(pad, "layers").atoms,
  }))
}

function headerPads(count: number): readonly PadFigures[] {
  const file = path.join(HEADER_DIR, `PinHeader_1x0${count}_P2.54mm_Vertical.kicad_mod`)
  if (!fs.existsSync(file)) throw new Error(`installed footprint ${file} is missing; verify the name on disk`)
  return padsOf(fs.readFileSync(file, "utf8"))
}

describe("junction footprints", () => {
  test("there is one spec per pin list of CR-BENCH-PIN-NAMES", () => {
    expect(JUNCTION_SPECS.map((spec) => spec.pins.join(" "))).toEqual([
      "GND NODE VREF BTN",
      "T S",
      "T S TN",
      "T R S RN",
      "T R S",
      "T R",
      "SW GND",
      "+9V GND",
    ])
    expect(JUNCTION_SPECS.map((spec) => spec.name)).toContain("Junction_1x02_P2.54mm_+9V-GND".replace("+9V", "9V"))
    expect(Object.keys(JUNCTION_FOOTPRINTS).length).toBe(8)
  })

  test("each junction's pads equal PinHeader_1x0N_P2.54mm_Vertical's on disk, pad number aside", () => {
    for (const spec of JUNCTION_SPECS) {
      const ours = padsOf(junctionFootprint(spec))
      const theirs = headerPads(spec.pins.length)
      expect(ours.length).toBe(theirs.length)
      ours.forEach((pad, index) => {
        expect({ ...pad, number: "" }).toEqual({ ...theirs[index], number: "" })
      })
    }
  })

  test("pad numbers are the pin names, in order", () => {
    for (const spec of JUNCTION_SPECS) {
      expect(padsOf(junctionFootprint(spec)).map((pad) => pad.number)).toEqual([...spec.pins])
    }
  })

  test("each pin name is on F.SilkS beside its pad, and the Value field is on F.SilkS", () => {
    for (const spec of JUNCTION_SPECS) {
      const root = parseSexpr(junctionFootprint(spec))
      const pads = padsOf(junctionFootprint(spec))
      const texts = children(root, "fp_text").filter((text) => text.atoms[0] === "user")
      spec.pins.forEach((pin, index) => {
        const padY = Number(pads[index]?.at[1])
        const match = texts.find((text) => text.atoms[1] === pin)
        if (match === undefined) throw new Error(`${spec.name}: no text for pin ${pin}`)
        expect(need(match, "layer").atoms[0]).toBe("F.SilkS")
        const at = need(match, "at").atoms
        expect(Number(at[1])).toBe(padY)
        expect(Number(at[0])).toBeGreaterThan(0.85)
      })
      const value = children(root, "property").find((property) => property.atoms[0] === "Value")
      if (value === undefined) throw new Error(`${spec.name}: no Value property`)
      expect(need(value, "layer").atoms[0]).toBe("F.SilkS")
      expect(Number(need(value, "at").atoms[1])).toBeLessThan(Number(pads[0]?.at[1]) - 0.85)
    }
  })

  test("the drill exceeds the 22 AWG conductor by at least 0.2 mm", () => {
    expect(WIRE_22AWG_CONDUCTOR_MM).toBe(0.762)
    for (const spec of JUNCTION_SPECS) {
      for (const pad of padsOf(junctionFootprint(spec))) {
        expect(Number(pad.drill[0]) - WIRE_22AWG_CONDUCTOR_MM).toBeGreaterThanOrEqual(0.2)
      }
    }
  })

  test("silkscreen text height and stroke meet the fab standard's minimums", () => {
    const minHeight = RULE_MINIMUMS["min_text_height"]
    const minThickness = RULE_MINIMUMS["min_text_thickness"]
    if (minHeight === undefined || minThickness === undefined) throw new Error("fab standard lost its text minimums")
    for (const spec of JUNCTION_SPECS) {
      const root = parseSexpr(junctionFootprint(spec))
      const silkTexts = [
        ...children(root, "fp_text").filter((text) => need(text, "layer").atoms[0] === "F.SilkS"),
        ...children(root, "property").filter((p) => child(p, "layer")?.atoms[0] === "F.SilkS" && child(p, "hide") === undefined),
      ]
      expect(silkTexts.length).toBeGreaterThan(spec.pins.length)
      for (const text of silkTexts) {
        const font = need(need(text, "effects"), "font")
        const size = need(font, "size").atoms
        expect(Number(size[0])).toBeGreaterThanOrEqual(minHeight)
        expect(Number(size[1])).toBeGreaterThanOrEqual(minHeight)
        expect(Number(need(font, "thickness").atoms[0])).toBeGreaterThanOrEqual(minThickness)
      }
    }
  })

  test("the committed library equals a regeneration, byte for byte", () => {
    const dir = fs.mkdtempSync(path.join(os.tmpdir(), "junction-lib-"))
    writeJunctionLibrary(dir)
    for (const spec of JUNCTION_SPECS) {
      const committed = fs.readFileSync(path.join(H7_SEED_BENCH_LIBRARY, `${spec.name}.kicad_mod`), "utf8")
      const fresh = fs.readFileSync(path.join(dir, `${spec.name}.kicad_mod`), "utf8")
      expect(committed).toBe(fresh)
    }
    fs.rmSync(dir, { recursive: true })
  })

  test("isThroughHole holds for every junction footprint", () => {
    for (const fpid of Object.values(JUNCTION_FOOTPRINTS)) {
      expect(fpid.split(":")[0]).toBe("h7_seed_bench")
      expect(isThroughHole(fpid, FOOTPRINT_LIBRARY_ROOT, PROJECT_FOOTPRINT_LIBRARIES)).toBe(true)
    }
  })
})
