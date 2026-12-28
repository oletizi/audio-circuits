/**
 * Fakes for tests/bom/run-set.test.ts, tests/bom/select.test.ts and the CLI's `bom` and `select`
 * verb tests of a set: member boards built from N identical 100k resistors (and, optionally, bare
 * test pads), each with its own bom.json and its requirements' review record, under a set directory
 * holding `bom-set.json`. Everything is in memory (tests/bom/run-fixture.ts's `memoryFs`); nothing
 * is read from disk. Every price is invented for the tests.
 */
import path from "node:path"
import { net, type Component, type Network } from "../../lib/model/types.ts"
import type { BomDeps } from "../../tools/bom/run.ts"
import type { BoardRequirements } from "../../tools/bom/requirements.ts"
import {
  DEMO_CONDITIONS, declarationIn, fittingResistor, LIVE_CHECK, RESISTOR_FOOTPRINT, reviewFiles, rulePick, setFilesIn, type MemoryFs,
} from "./run-fixture.ts"

export const SET_ROOT = "/repo/boards"

/** One member board: how many 100k resistors, and how many bare test pads. */
export interface MemberShape {
  readonly resistors: number
  readonly pads?: number
  /** How many of the resistors (the last ones) take the supply role instead of control. */
  readonly supply?: number
}

function resistor(index: number): Component {
  return {
    id: `r${index}`, kind: "resistor", parameters: { ohms: 100_000 },
    part: { footprint: RESISTOR_FOOTPRINT }, pins: {},
    units: [{ name: "MAIN", pins: { a: net("IN"), b: net("GND") } }],
  }
}

function pad(index: number): Component {
  return {
    id: `tp${index}`, kind: "connector", parameters: {},
    part: { footprint: "TestPoint:TestPoint_THTPad_D2.0mm_Drill1.0mm" }, pins: {},
    units: [{ name: "MAIN", pins: { "1": net("IN") } }],
  }
}

function range(count: number): readonly number[] {
  return Array.from({ length: count }, (_, index) => index + 1)
}

function networkOf(shape: MemberShape): Network {
  return {
    blocks: [],
    components: [...range(shape.resistors).map(resistor), ...range(shape.pads ?? 0).map(pad)],
    ports: { input: "IN", ground: "GND" },
  }
}

function designatorsOf(shape: MemberShape): Record<string, string> {
  return Object.fromEntries([
    ...range(shape.resistors).map((index) => [`r${index}`, `R${index}`]),
    ...range(shape.pads ?? 0).map((index) => [`tp${index}`, `TP${index}`]),
  ])
}

function requirementsOf(shape: MemberShape): BoardRequirements {
  return {
    positions: Object.fromEntries(range(shape.resistors).map((index) => [`r${index}`, {
      kind: "role", role: index > shape.resistors - (shape.supply ?? 0) ? "supply" : "control", constraints: [], why: "test fixture",
    }])),
    couplings: [],
    operating: { ambientC: { min: 0, max: 40 }, statement: "test fixture" },
  }
}

function moduleOf(shape: MemberShape): Readonly<Record<string, unknown>> {
  return {
    demo: () => networkOf(shape),
    DESIGNATORS: designatorsOf(shape),
    PIN_NUMBERS: {},
    bomConditions: () => DEMO_CONDITIONS,
    bomRequirements: () => requirementsOf(shape),
  }
}

/** The line key every fixture resistor derives (they are all the same 100k part, role control). */
export function resistorKey(role = "control"): string {
  return `resistor 100K ${RESISTOR_FOOTPRINT.split(":")[1] ?? ""} [${role}]`
}

export function memberDir(name: string): string {
  return path.join(SET_ROOT, name)
}

export const CATALOG = new Map([[fittingResistor().id, fittingResistor()]])

/**
 * Deps for a set whose members are `shapes`, keyed by board name. A member's requirements depend on
 * its shape, so its review record is computed here: `fs` is read through, with each member's
 * requirements-review.json and the verdict file it names supplied when `fs` does not hold them.
 * Writes go to `fs` itself, so a test still sees every one.
 */
export function setDeps(fs: MemoryFs, shapes: Readonly<Record<string, MemberShape>>): BomDeps {
  const shapeAt = (dir: string): MemberShape => {
    const shape = shapes[path.basename(dir)]
    if (shape === undefined) throw new Error(`set fixture: no shape for ${dir}`)
    return shape
  }
  const reviews = new Map<string, string>()
  for (const [name, shape] of Object.entries(shapes)) {
    for (const [file, text] of Object.entries(reviewFiles(memberDir(name), requirementsOf(shape)))) reviews.set(file, text)
  }
  const reviewed = {
    ...fs,
    exists: (file: string) => fs.exists(file) || reviews.has(file),
    readText: (file: string) => (fs.exists(file) ? fs.readText(file) : reviews.get(file) ?? fs.readText(file)),
  }
  return {
    fs: reviewed,
    loadDeclaration: (file) => declarationIn(path.dirname(file)),
    importModule: async (declaration) => moduleOf(shapeAt(declaration.dir)),
    dissipation: async (network) => new Map(network.components.map((component) => [component.id, 0.001])),
    loadCatalog: () => CATALOG,
    today: () => "2026-09-30",
    repoRoot: "/repo",
    discoverSets: () => setFilesIn(fs),
  }
}

export const PURCHASING = {
  mode: "prototype", shrinkage: 0.1, stockQuantity: 100, maxStockUnitPrice: 0.15, maxStockOverage: 0.5,
} as const

/** A bom-set.json naming `boards`; with `live`, it records a live check, as select writes it. */
export function setJson(boards: readonly string[], sets = 1, live = true): string {
  return JSON.stringify({
    boards: boards.map((name) => `../${name}`), sets, purchasing: PURCHASING, ...(live ? { liveCheck: LIVE_CHECK } : {}),
  })
}

/** A member's files: its perfboard.json (contents unread - `loadDeclaration` is injected)
 * and its bom.json choosing the resistor line unless `bom` says otherwise. */
export function memberFiles(name: string, bom?: Record<string, unknown>): Record<string, string> {
  const dir = memberDir(name)
  const json = bom ?? { lines: { [resistorKey()]: rulePick(fittingResistor().id) } }
  return {
    [path.join(dir, "perfboard.json")]: "{}",
    [path.join(dir, "bom.json")]: JSON.stringify({ purchasing: PURCHASING, extras: [], ...json }),
  }
}
