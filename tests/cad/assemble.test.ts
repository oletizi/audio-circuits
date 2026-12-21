import { describe, expect, test } from "bun:test"
import { spawnSync } from "node:child_process"
import fs from "node:fs"
import path from "node:path"
import { defaultKicadCli, defaultModelDir } from "../../lib/kicad/install.ts"
import { applyModels } from "../../tools/cad/apply-models.ts"
import { assemble, stepBodyNames, TEMPLATE } from "../../tools/cad/assemble.ts"
import { forkDir, readFootprints, readForkBoard } from "../../tools/cad/board.ts"
import { defaultEnclosureSpecPath, loadEnclosureSpec, placeHole } from "../../tools/cad/enclosure.ts"
import { repoRoot } from "../../tools/cad/env.ts"
import { loadPartSet, type PartSet } from "../../tools/cad/part-set.ts"
import { applyPose, modelOriginOnBoard, PLACEMENTS } from "../../tools/cad/place.ts"
import { parseTaydaTemplate } from "../../tools/cad/template.ts"
import { loadVendorManifest } from "../../tools/cad/vendor.ts"
import { tmpDir } from "./fixtures.ts"

const T = 600_000

function modelDir(): string {
  const cli = defaultKicadCli()
  if (!fs.existsSync(cli)) throw new Error(`kicad-cli is not at ${cli}: install KiCad (these tests need its 3D-model library)`)
  return defaultModelDir(cli)
}

function fp(ref: string, name: string, layer: string, model: string | null): string {
  const m = model === null ? "" : `\n\t\t(model "${model}"\n\t\t\t(offset (xyz 0 0 0))\n\t\t\t(scale (xyz 1 1 1))\n\t\t\t(rotate (xyz 0 0 0))\n\t\t)`
  return `\t(footprint "${name}"\n\t\t(layer "${layer}")\n\t\t(at 10 20 90)\n\t\t(property "Reference" "${ref}" (at 0 0 0) (layer "F.SilkS"))${m}\n\t)`
}

const PCB = [
  "(kicad_pcb (version 20240108)",
  fp("R1", "Resistor_SMD:R_0805_2012Metric", "F.Cu", "${KICAD6_3DMODEL_DIR}/Resistor_SMD.3dshapes/R_0805_2012Metric.wrl"),
  fp("C1", "Capacitor_SMD:C_0805_2012Metric", "F.Cu", null),
  fp("U9", "Package_SO:SOIC-8", "F.Cu", "${KICAD6_3DMODEL_DIR}/Package_SO.3dshapes/No_Such_Package.wrl"),
  fp("FS1", "Connector_PinHeader_2.54mm:PinHeader_1x02_P2.54mm_Vertical", "B.Cu", "${KICAD6_3DMODEL_DIR}/Connector_PinHeader_2.54mm.3dshapes/PinHeader_1x02_P2.54mm_Vertical.wrl"),
  fp("SW1", "CustomFootprints:SW_Toggle_SPDT_lugs", "F.Cu", "${KICAD_USER_3DMOD}/Toggle_SW_Blue_R0.step"),
  ")",
].join("\n")

const SET: PartSet = {
  name: "synthetic",
  note: "test",
  decisions: [],
  board: {
    R1: { model: "kicad-library", source: "kicad" },
    C1: { model: "kicad-library", source: "kicad" },
    U9: { model: "kicad-library", source: "kicad" },
    SW1: { model: "dailywell-1ms3t2b1m1", source: "generated" },
  },
  none: [{ ref: "FS1", reason: "wire pad" }],
  stacked: [],
  panel: [],
}

describe("applyModels: a render-only copy with the part set's models", () => {
  test("reports a footprint with no model, and one whose model is not on disk, as unmodelled", () => {
    const a = applyModels(PCB, SET, { modelDir: modelDir(), flips: {} })
    expect(a.unmodelled.map((u) => u.split(":")[0])).toEqual(["C1", "U9"])
    expect(a.unmodelled[0]).toMatch(/has no 3D model/)
    expect(a.unmodelled[1]).toMatch(/No_Such_Package\.step is not in/)
  })

  test("resolves KiCad's library model to its STEP on disk, drops a wire pad's model, and replaces the toggle's", () => {
    const dir = modelDir()
    const a = applyModels(PCB, SET, { modelDir: dir, flips: {} })
    expect(a.text).toContain(`(model "${path.join(dir, "Resistor_SMD.3dshapes", "R_0805_2012Metric.step")}"`)
    expect(a.text).not.toContain("PinHeader_1x02_P2.54mm_Vertical.wrl")
    expect(a.text).not.toContain("Toggle_SW_Blue_R0.step")
    expect(a.text).toContain("dailywell-1ms3t2b1m1.step")
    expect(a.text).not.toContain("${")
  })

  test("a flipped part is turned over about X and moved down by the seat-to-seat distance", () => {
    const a = applyModels(PCB, SET, { modelDir: modelDir(), flips: { SW1: 1.6862 } })
    expect(a.transforms["SW1"]?.transform).toEqual({ offset: [0, 0, -1.6862], rotate: [180, 0, 0], scale: [1, 1, 1] })
    expect(a.text).toContain("(rotate (xyz 180 0 0))")
  })

  test("refuses a footprint the part set does not account for", () => {
    const { R1: _, ...rest } = SET.board
    expect(() => applyModels(PCB, { ...SET, board: rest }, { modelDir: modelDir(), flips: {} })).toThrow(/R1 is on the board but not in part set/)
  })
})

function forkStatus(): string {
  const r = spawnSync("git", ["-C", forkDir(), "status", "--porcelain"], { encoding: "utf8" })
  if (r.status !== 0) throw new Error(`cannot read the fork's status: ${r.stderr}; run 'make soundsketch'`)
  return r.stdout
}

describe("assemble: the Digi-Key set in the drilled 125B", () => {
  const holes = parseTaydaTemplate(fs.readFileSync(path.join(repoRoot(), TEMPLATE), "utf8"))
  const fps = readFootprints(readForkBoard())
  const set = loadPartSet(path.join(repoRoot(), "docs/soundsketch/enclosure/parts-digikey.json"), fps.map((f) => f.ref), holes)
  let cached: ReturnType<typeof assemble> | undefined
  const run = (): ReturnType<typeof assemble> => {
    if (cached === undefined) {
      expect(forkStatus()).toBe("")
      cached = assemble(set, tmpDir("assemble-"))
      expect(forkStatus()).toBe("")
    }
    return cached
  }

  test("writes a STEP whose bodies, read back from the file, include every POT, SW and J, the board, the Seed and the enclosure", () => {
    const a = run()
    const names = stepBodyNames(a.step)
    expect(names).toEqual(a.bodies.map((b) => b.name))
    const wanted = fps.map((f) => f.ref).filter((r) => /^(POT|SW|J)\d+$/.test(r))
    expect(wanted.length).toBe(15)
    for (const r of wanted) expect(names).toContain(r)
    for (const n of ["pcb", "daisy-seed", "enclosure-body", "enclosure-lid"]) expect(names).toContain(n)
    expect(a.forkCommit).toMatch(/^[0-9a-f]{40}$/)
  }, T)

  test("every board footprint is a body, a wire pad, or listed unmodelled; the three panel roles are unmodelled with their reason", () => {
    const a = run()
    const names = new Set(a.bodies.map((b) => b.name))
    const unmodelled = new Set(a.unmodelled.map((u) => u.split(":")[0]))
    for (const f of fps) {
      expect(names.has(f.ref) || set.none.some((n) => n.ref === f.ref) || unmodelled.has(f.ref)).toBe(true)
    }
    for (const p of set.panel) {
      const u = a.unmodelled.find((x) => x.startsWith(`${p.role}@hole${p.hole}:`))
      expect(u).toMatch(/no solid/)
    }
    expect(new Set(set.panel.map((p) => p.role.split(" ")[0]))).toEqual(new Set(["footswitch", "LED1", "LED2", "DC"]))
  }, T)

  test("the toggles are turned to the face side and listed; the face parts find their holes", () => {
    const a = run()
    expect(a.faceSide).toBe("B")
    expect([...a.layerOverrides].sort()).toEqual(["SW1", "SW2", "SW3"])
    for (const r of ["POT1", "POT2", "POT3", "POT4", "POT5", "POT6", "SW1", "SW2", "SW3", "LED1", "LED2"]) expect(a.faceHoles[r]).toBeDefined()
    expect(a.faceHoles["LED1"]).toBe(9)
    expect(a.faceHoles["LED2"]).toBe(10)
    expect(a.missedHoles).toEqual([])
  }, T)

  test("each pot's shaft is on its face hole's axis and points out through the face; each toggle's bushing faces the face", () => {
    const a = run()
    const spec = loadEnclosureSpec(defaultEnclosureSpecPath())
    for (const ref of ["POT1", "POT2", "POT3", "POT4", "POT5", "POT6"]) {
      const b = a.bodies.find((x) => x.name === ref)?.bbox
      const h = holes.find((x) => x.line === a.faceHoles[ref])
      if (b === undefined || h === undefined) throw new Error(`${ref} not placed`)
      // the pot is symmetric across its shaft in X; in Y its frame reaches 8.5 past the shaft on
      // one side and its pins 16.25 on the other (toward -Y or +Y with the footprint's rotation)
      // KiCad's placement agrees with the pose applied to the footprint's shaft (place.ts math)
      const f = fps.find((x) => x.ref === ref)!
      const o = applyPose(a.pose, [...modelOriginOnBoard(f, PLACEMENTS["alpha-rv16af41-15r1"]!.transform), 0])
      expect(Math.abs((b[0]! + b[3]!) / 2 - o[0])).toBeLessThan(0.01)
      expect(Math.min(Math.abs(b[4]! - 8.5 - o[1]), Math.abs(b[1]! + 8.5 - o[1]))).toBeLessThan(0.01)
      expect(b[4]! - b[1]!).toBeCloseTo(8.5 + 16.25, 2)
      // and the shaft is inside its hole (the offset itself is for the fit checks to judge)
      const c = placeHole(spec, h).origin
      expect(Math.hypot(o[0] - c[0], o[1] - c[1])).toBeLessThanOrEqual(h.dia / 2)
      expect(b[5]!).toBeGreaterThan(spec.outer[2])
    }
    for (const ref of ["SW1", "SW2", "SW3"]) {
      const b = a.bodies.find((x) => x.name === ref)?.bbox
      expect(b?.[5]).toBeGreaterThan(spec.outer[2])
    }
  }, T)

  test("the jacks hang the board: J4/J5 on side C, J2/J9 on side E, each with its residual, the board's F face axis_height above the jack axes", () => {
    const a = run()
    const side = Object.fromEntries(a.pose.fits.map((f) => [f.ref, f.side]))
    expect(side).toEqual({ J4: "C", J5: "C", J2: "E", J9: "E" })
    const spec = loadEnclosureSpec(defaultEnclosureSpecPath())
    const axisZ = placeHole(spec, holes.find((h) => h.side === "C")!).origin[2]
    const axis = loadVendorManifest().find((m) => m.name === "neutrik-nmj6hcd2")?.datums.find((d) => d.name === "axis_height")?.mm
    if (axis === undefined) throw new Error("neutrik-nmj6hcd2 has no axis_height datum in cad/models/vendor.json")
    expect(a.pose.offset[2] - a.seats.F).toBeCloseTo(axisZ + axis, 6)
    for (const f of a.pose.fits) for (const r of f.residual) expect(Number.isFinite(r)).toBe(true)
  }, T)
})
