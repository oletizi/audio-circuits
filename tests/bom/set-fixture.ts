/**
 * Fakes for tests/bom/run-set.test.ts and the CLI's `bom` verb test of a set: member
 * boards built from N identical 100k resistors (and, optionally, bare test pads), each
 * with its own bom.json, under a set directory holding `bom-set.json`. Everything is in
 * memory (tests/bom/run-fixture.ts's `memoryFs`); nothing is read from disk.
 */
import path from "node:path"
import { net, type Component, type Network } from "../../lib/model/types.ts"
import type { BomDeps } from "../../tools/bom/run.ts"
import { deriveNeeds } from "../../tools/bom/needs.ts"
import { boardCircuitFrom } from "../../tools/perfboard/board-circuit.ts"
import { DEMO_CONDITIONS, declarationIn, fittingResistor, RESISTOR_FOOTPRINT, type MemoryFs } from "./run-fixture.ts"

export const SET_ROOT = "/repo/boards"

/** One member board: how many 100k resistors, and how many bare test pads. */
export interface MemberShape {
  readonly resistors: number
  readonly pads?: number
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

function moduleOf(shape: MemberShape): Readonly<Record<string, unknown>> {
  return {
    demo: () => networkOf(shape),
    DESIGNATORS: designatorsOf(shape),
    PIN_NUMBERS: {},
    bomConditions: () => DEMO_CONDITIONS,
  }
}

/** The line key every fixture resistor derives (they are all the same 100k part). */
export function resistorKey(): string {
  const shape = { resistors: 1 }
  const [line] = deriveNeeds(boardCircuitFrom(networkOf(shape), designatorsOf(shape), {}), 9, new Map([["r1", 0.001]]))
  if (line === undefined) throw new Error("set fixture derived no line")
  return line.key
}

export function memberDir(name: string): string {
  return path.join(SET_ROOT, name)
}

export const CATALOG = new Map([[fittingResistor().id, fittingResistor()]])

/** Deps for a set whose members are `shapes`, keyed by board name. */
export function setDeps(fs: MemoryFs, shapes: Readonly<Record<string, MemberShape>>): BomDeps {
  const shapeAt = (dir: string): MemberShape => {
    const shape = shapes[path.basename(dir)]
    if (shape === undefined) throw new Error(`set fixture: no shape for ${dir}`)
    return shape
  }
  return {
    fs,
    loadDeclaration: (file) => declarationIn(path.dirname(file)),
    importModule: async (declaration) => moduleOf(shapeAt(declaration.dir)),
    dissipation: async (network) => new Map(network.components.map((component) => [component.id, 0.001])),
    loadCatalog: () => CATALOG,
    today: () => "2026-09-30",
    repoRoot: "/repo",
  }
}

export const PURCHASING = {
  mode: "prototype", shrinkage: 0.1, stockQuantity: 100, maxStockUnitPrice: 0.15, maxStockOverage: 0.5,
} as const

export function setJson(boards: readonly string[], sets = 1): string {
  return JSON.stringify({ boards: boards.map((name) => `../${name}`), sets, purchasing: PURCHASING })
}

/** A member's files: its perfboard.json (contents unread - `loadDeclaration` is injected)
 * and its bom.json choosing the resistor line unless `bom` says otherwise. */
export function memberFiles(name: string, bom?: Record<string, unknown>): Record<string, string> {
  const dir = memberDir(name)
  const json = bom ?? { lines: { [resistorKey()]: fittingResistor().id } }
  return {
    [path.join(dir, "perfboard.json")]: "{}",
    [path.join(dir, "bom.json")]: JSON.stringify({ purchasing: PURCHASING, extras: [], ...json }),
  }
}
