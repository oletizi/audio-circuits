/**
 * The geometric pass over an assembly STEP (tools/cad/py/fit_check.py): overlaps, distances,
 * probes and segment distances, measured once per PASS. A pass is one state of the build (the
 * bodies it moves, and by how much), so a control can be measured seated on the board and at
 * each mounting height its pins allow without reading the STEP again.
 */
import fs from "node:fs"
import path from "node:path"
import { runCadJson } from "./env.ts"

export interface Probe {
  readonly name: string
  readonly origin: readonly number[]
  readonly dir: readonly number[]
  readonly radius: number
  readonly length: number
  readonly exclude: readonly string[]
}

/** A line segment every body's least distance to is measured (a screw axis through the cavity). */
export interface Segment {
  readonly name: string
  readonly origin: readonly number[]
  readonly dir: readonly number[]
  readonly length: number
  readonly exclude: readonly string[]
}

export interface Pass {
  readonly name: string
  /** Bodies translated (enclosure frame, mm) before anything is measured. */
  readonly moves: Readonly<Record<string, readonly number[]>>
  /** When given, only pairs with at least one body here are checked for overlap. */
  readonly only?: readonly string[]
  readonly distances?: readonly (readonly [string, string])[]
  readonly probes?: readonly Probe[]
  readonly segments?: readonly Segment[]
}

export type Box = readonly [number, number, number, number, number, number]
export type P3 = readonly [number, number, number]

export interface Geometry {
  readonly name: string
  readonly bodies: string[]
  readonly shellOnly: string[]
  /** `box`: the common solid's [xmin, ymin, zmin, xmax, ymax, zmax], enclosure frame. */
  readonly overlaps: { a: string; b: string; volume: number; box: Box }[]
  /** `p1`, `p2`: the nearest point on a and on b. */
  readonly distances: { a: string; b: string; mm: number; p1: P3; p2: P3 }[]
  readonly probes: { name: string; hits: { body: string; depth: number }[] }[]
  readonly segments: { name: string; hits: { body: string; mm: number }[] }[]
}

function isRecord(v: unknown): v is Record<string, unknown> {
  return typeof v === "object" && v !== null && !Array.isArray(v)
}

function bad(what: string): never {
  throw new Error(`fit_check.py printed ${what}: the script and tools/cad/fit-geometry.ts disagree`)
}

const str = (v: unknown): string => (typeof v === "string" ? v : bad("a non-string name"))
const num = (v: unknown): number => (typeof v === "number" ? v : bad("a non-number measurement"))
const rec = (v: unknown): Record<string, unknown> => (isRecord(v) ? v : bad("a malformed entry"))
const arr = (v: unknown): unknown[] => (Array.isArray(v) ? v : bad("a non-list where a list belongs"))

function p3(v: unknown): P3 {
  const a = arr(v).map(num)
  if (a.length !== 3) bad("a point that is not three numbers")
  return [a[0] ?? 0, a[1] ?? 0, a[2] ?? 0]
}

function box6(v: unknown): Box {
  const a = arr(v).map(num)
  if (a.length !== 6) bad("a box that is not six numbers")
  return [a[0] ?? 0, a[1] ?? 0, a[2] ?? 0, a[3] ?? 0, a[4] ?? 0, a[5] ?? 0]
}

function parsePass(v: unknown): Geometry {
  const r = rec(v)
  return {
    name: str(r["name"]),
    bodies: arr(r["bodies"]).map(str),
    shellOnly: arr(r["shell_only"]).map(str),
    overlaps: arr(r["overlaps"]).map((o) => ({ a: str(rec(o)["a"]), b: str(rec(o)["b"]), volume: num(rec(o)["volume"]), box: box6(rec(o)["box"]) })),
    distances: arr(r["distances"]).map((d) => ({ a: str(rec(d)["a"]), b: str(rec(d)["b"]), mm: num(rec(d)["mm"]), p1: p3(rec(d)["p1"]), p2: p3(rec(d)["p2"]) })),
    probes: arr(r["probes"]).map((p) => ({ name: str(rec(p)["name"]), hits: arr(rec(p)["hits"]).map((h) => ({ body: str(rec(h)["body"]), depth: num(rec(h)["depth"]) })) })),
    segments: arr(r["segments"]).map((s) => ({ name: str(rec(s)["name"]), hits: arr(rec(s)["hits"]).map((h) => ({ body: str(rec(h)["body"]), mm: num(rec(h)["mm"]) })) })),
  }
}

/** Every pass measured on one read of the STEP; the results come back in the passes' order. */
export function measurePasses(step: string, passes: readonly Pass[], scratch: string): Geometry[] {
  if (passes.length === 0) throw new Error("measurePasses needs at least one pass: a geometric pass that measures nothing is not a measurement")
  fs.mkdirSync(scratch, { recursive: true })
  const file = path.join(scratch, "fit-job.json")
  fs.writeFileSync(file, JSON.stringify({ step, passes }))
  const r = runCadJson("fit_check.py", ["measure", file])
  const out = arr(rec(r)["passes"]).map(parsePass)
  if (out.length !== passes.length || out.some((g, i) => g.name !== passes[i]?.name)) bad("a different list of passes from the one asked for")
  return out
}

/** One pass (no bodies moved unless `moves` says so). */
export function measureGeometry(step: string, job: Omit<Pass, "name" | "moves"> & { moves?: Pass["moves"] }, scratch: string): Geometry {
  const g = measurePasses(step, [{ name: "only", moves: job.moves ?? {}, ...job }], scratch)[0]
  if (g === undefined) throw new Error("measurePasses returned no pass")
  return g
}

/**
 * Every body the assembly was built with must be in the measured geometry: a body the pass did not
 * load has no collision rows, and a collision row missing from a re-run is read as cleared, so a
 * missing body would pass as a fix.
 */
export function requireBodies(expected: readonly string[], g: Pick<Geometry, "bodies">): void {
  const missing = expected.filter((n) => !g.bodies.includes(n))
  if (missing.length > 0) throw new Error(`the geometry pass did not load ${missing.join(", ")}: its collision rows would be missing, not measured; check the assembly STEP's named components (tools/cad/py/xcaf.py)`)
}
