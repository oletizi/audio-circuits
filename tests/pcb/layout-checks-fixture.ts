/**
 * BOARDS AND DATA FOR THE PLAN 2 TASK 9 LAYOUT CHECKS' TESTS.
 *
 * - pt2399-core's ROUTED fixture (`../fixtures/pcb/pt2399-core-routed/`, its sha256 pinned here) staged in scratch
 *   beside the circuit's project, rules, schematic and library, so pcbnew can move a part and kicad-cli can run DRC on
 *   it; with pt2399-core's model as the model check reads it, and the test layout data in
 *   `../fixtures/pcb/layout-checks/pt2399-layout-data.json` (test figures, not measurements: that directory's NOTES).
 * - the h7 Seed prototype's committed board, copied to scratch before any part on it is moved; the committed file is
 *   only ever read.
 *
 * `movePart` moves one footprint through KiCad's own pcbnew (`placeAnchors`, which also locks it): a test never
 * edits a board's bytes by hand.
 */
import { createHash } from "node:crypto"
import fs from "node:fs"
import path from "node:path"
import { DESIGNATORS, PIN_NUMBERS, pt2399Core } from "../../circuits/pt2399-core/pt2399-core.ts"
import { MECHANICAL_PADS } from "../../lib/kicad/footprint-pads.ts"
import { defaultFootprintDir } from "../../lib/kicad/install.ts"
import { KICAD_CLI } from "../../lib/kicad/netlist.ts"
import type { LayoutVolume } from "../../tools/pcb/layout-data.ts"
import { layoutData, type LayoutData } from "../../tools/pcb/layout-data.ts"
import type { ModelBoardInputs } from "../../tools/pcb/model-source.ts"
import { placeAnchors } from "../../tools/pcb/place-anchors.ts"

const REPO = path.resolve(import.meta.dir, "../..")
const CIRCUIT = path.join(REPO, "circuits/pt2399-core")

export const ROUTED_BOARD = path.join(REPO, "tests/fixtures/pcb/pt2399-core-routed/pt2399-core.kicad_pcb")
export const ROUTED_SHA256 = "f02d925d3f79d0e2c0d87b4ec4c33252d87a07d3f01ae2ef05d3dd7432ce8646"
export const PT_LAYOUT_DATA = path.join(REPO, "tests/fixtures/pcb/layout-checks/pt2399-layout-data.json")

export const H7_DIR = path.join(REPO, "drafted/h7-seed-prototype/h7-seed-prototype")
export const H7_BOARD = path.join(H7_DIR, "h7-seed-prototype.kicad_pcb")

export const sha256Of = (file: string): string => createHash("sha256").update(fs.readFileSync(file)).digest("hex")

/** The routed fixture as `<dir>/pt2399-core.kicad_pcb`, beside the circuit's project, rules, schematic and library. */
export function stageRouted(dir: string): string {
  fs.mkdirSync(dir, { recursive: true })
  for (const file of ["pt2399-core.kicad_pro", "pt2399-core.kicad_dru", "pt2399-core.kicad_sch"]) {
    fs.copyFileSync(path.join(CIRCUIT, file), path.join(dir, file))
  }
  fs.writeFileSync(path.join(dir, "fp-lib-table"), fs.readFileSync(path.join(CIRCUIT, "fp-lib-table"), "utf8").split("${KIPRJMOD}").join(CIRCUIT))
  const board = path.join(dir, "pt2399-core.kicad_pcb")
  fs.copyFileSync(ROUTED_BOARD, board)
  return board
}

/** The h7 committed board copied to `<dir>`; only the copy is ever moved. */
export function stageH7(dir: string): string {
  fs.mkdirSync(dir, { recursive: true })
  const board = path.join(dir, "h7-seed-prototype.kicad_pcb")
  fs.copyFileSync(H7_BOARD, board)
  return board
}

/** One footprint moved, turned or flipped by pcbnew (and locked, which `placeAnchors` always does). */
export function movePart(board: string, ref: string, x: number, y: number, rotation: 0 | 90 | 180 | 270, side: "top" | "bottom"): void {
  placeAnchors(board, [{ ref, x, y, rotation, side }])
}

/** pt2399-core's model as the model check reads it: every part of the circuit is on this one board. */
export function ptModel(designators: Readonly<Record<string, string>> = DESIGNATORS): ModelBoardInputs {
  return {
    network: pt2399Core(),
    designators,
    refs: Object.values(designators),
    context: {
      pinNumbers: PIN_NUMBERS,
      projectLibraries: { "pt2399-core": path.join(CIRCUIT, "pt2399-core.pretty") },
      footprintDir: defaultFootprintDir(KICAD_CLI),
      mechanicalPads: MECHANICAL_PADS,
      boardOnlyFootprints: { "MountingHole_3.2mm_M3_Washer7.0mm": "a drilled hole on the pt2399-core fixture: board hardware, no symbol" },
    },
  }
}

/** The test layout data, read fresh on every call so a test may change its copy. */
export function ptLayoutData(volumes: readonly LayoutVolume[] = []): LayoutData {
  const raw: unknown = JSON.parse(fs.readFileSync(PT_LAYOUT_DATA, "utf8"))
  if (typeof raw !== "object" || raw === null) throw new Error(`${PT_LAYOUT_DATA} is not an object`)
  const box: unknown = Reflect.get(raw, "box")
  if (typeof box !== "object" || box === null) throw new Error(`${PT_LAYOUT_DATA} has no box`)
  return layoutData(
    {
      volumes,
      outlines: [],
      box: { inside: Reflect.get(box, "inside"), bosses: [], cornerAllowances: [], data: Reflect.get(box, "data") },
      heights: Reflect.get(raw, "heights"),
      population: Reflect.get(raw, "population"),
    },
    PT_LAYOUT_DATA,
  )
}

/** A test volume: an axis-aligned plan rectangle between two heights. */
export function testVolume(name: string, xMin: number, xMax: number, yMin: number, yMax: number, zMin: number, zMax: number, permits: readonly string[] = []): LayoutVolume {
  return {
    name,
    polygon: [{ x: xMin, y: yMin }, { x: xMax, y: yMin }, { x: xMax, y: yMax }, { x: xMin, y: yMax }, { x: xMin, y: yMin }],
    zMin, zMax, permits, source: "test volume",
  }
}
