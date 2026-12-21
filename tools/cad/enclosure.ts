/**
 * The drilled enclosure: a spec (cad/enclosures/*.json), the Tayda template's holes
 * mapped through each side's frame into enclosure coordinates, and the CadQuery build.
 *
 * Enclosure coordinates: X the short axis, Y the long axis, Z up. A side's frame says where
 * that side's (x, y) lands: `origin` is the panel centre, `xAxis` and `yAxis` are the
 * directions of its +x and +y, `outward` the way a drill goes in. The frames come from
 * Tayda's Box Tool layout (cited in the spec), never from the geometry.
 */
import fs from "node:fs"
import path from "node:path"
import { repoRoot, runCadJson } from "./env.ts"
import type { Vec3 } from "./geometry.ts"
import type { Side, TemplateHole } from "./template.ts"

export interface SideFrame {
  readonly origin: Vec3
  readonly xAxis: Vec3
  readonly yAxis: Vec3
  readonly outward: Vec3
}

export interface EnclosureSpec {
  readonly name: string
  readonly outer: Vec3
  readonly wall_mm: number
  readonly lid_mm: number
  readonly floor_mm: number
  readonly inner_radius_mm: number
  readonly outer_radius_mm: number
  readonly draft_deg: number
  readonly sides: Record<Side, SideFrame>
  readonly cite: Record<string, string>
}

function isRecord(v: unknown): v is Record<string, unknown> {
  return typeof v === "object" && v !== null && !Array.isArray(v)
}

function vec3(v: unknown, where: string): Vec3 {
  if (!Array.isArray(v) || v.length !== 3 || !v.every((n) => typeof n === "number")) {
    throw new Error(`${where} must be three numbers; fix it in the enclosure spec`)
  }
  return [Number(v[0]), Number(v[1]), Number(v[2])]
}

function field(r: Record<string, unknown>, key: string, where: string): number {
  const v = r[key]
  if (typeof v !== "number" || !Number.isFinite(v)) {
    throw new Error(`${where}: "${key}" must be a number. It is not defaulted: state it in the spec with its source in "cite".`)
  }
  return v
}

function frame(v: unknown, where: string): SideFrame {
  if (!isRecord(v)) throw new Error(`${where} must be an object`)
  return {
    origin: vec3(v["origin"], `${where}.origin`),
    xAxis: vec3(v["xAxis"], `${where}.xAxis`),
    yAxis: vec3(v["yAxis"], `${where}.yAxis`),
    outward: vec3(v["outward"], `${where}.outward`),
  }
}

export function loadEnclosureSpec(file: string): EnclosureSpec {
  const r: unknown = JSON.parse(fs.readFileSync(file, "utf8"))
  if (!isRecord(r)) throw new Error(`${file} must be an object`)
  const sides = r["sides"]
  const cite = r["cite"]
  if (!isRecord(sides) || !isRecord(cite)) throw new Error(`${file}: "sides" and "cite" must be objects`)
  const cites: Record<string, string> = {}
  for (const [k, v] of Object.entries(cite)) {
    if (typeof v !== "string" || v.trim() === "") throw new Error(`${file}: cite.${k} must be a non-empty string`)
    cites[k] = v
  }
  const name = r["name"]
  if (typeof name !== "string") throw new Error(`${file}: "name" must be a string`)
  const spec: EnclosureSpec = {
    name,
    outer: vec3(r["outer"], `${file}: outer`),
    wall_mm: field(r, "wall_mm", file),
    lid_mm: field(r, "lid_mm", file),
    floor_mm: field(r, "floor_mm", file),
    inner_radius_mm: field(r, "inner_radius_mm", file),
    outer_radius_mm: field(r, "outer_radius_mm", file),
    draft_deg: field(r, "draft_deg", file),
    sides: {
      A: frame(sides["A"], "sides.A"),
      B: frame(sides["B"], "sides.B"),
      C: frame(sides["C"], "sides.C"),
      D: frame(sides["D"], "sides.D"),
      E: frame(sides["E"], "sides.E"),
    },
    cite: cites,
  }
  for (const key of ["outer", "sides", "wall_mm", "floor_mm", "lid_mm", "inner_radius_mm", "outer_radius_mm", "draft_deg"]) {
    if (cites[key] === undefined) throw new Error(`${file}: cite.${key} is missing; every dimension names its public source`)
  }
  return spec
}

export function defaultEnclosureSpecPath(): string {
  return path.join(repoRoot(), "cad", "enclosures", "tayda-125B.json")
}

export interface PlacedHole {
  readonly line: number
  readonly side: Side
  readonly dia: number
  /** The hole centre on the panel's outer face, in enclosure coordinates. */
  readonly origin: Vec3
  readonly outward: Vec3
}

export function placeHole(spec: EnclosureSpec, h: TemplateHole): PlacedHole {
  const f = spec.sides[h.side]
  const origin: Vec3 = [
    f.origin[0] + h.x * f.xAxis[0] + h.y * f.yAxis[0],
    f.origin[1] + h.x * f.xAxis[1] + h.y * f.yAxis[1],
    f.origin[2] + h.x * f.xAxis[2] + h.y * f.yAxis[2],
  ]
  return { line: h.line, side: h.side, dia: h.dia, origin, outward: f.outward }
}

function writeJson(dir: string, name: string, value: unknown): string {
  const file = path.join(dir, name)
  fs.writeFileSync(file, JSON.stringify(value))
  return file
}

/** Build the body (drilled) and lid into `out`, as STEP files. */
export function buildEnclosure(spec: EnclosureSpec, holes: readonly TemplateHole[], out: string): { body: string; lid: string } {
  fs.mkdirSync(out, { recursive: true })
  const specFile = writeJson(out, "spec.json", spec)
  const holesFile = writeJson(out, "holes.json", holes.map((h) => placeHole(spec, h)))
  const r = runCadJson("enclosure.py", ["build", specFile, holesFile, out])
  if (!isRecord(r) || typeof r["body"] !== "string" || typeof r["lid"] !== "string") {
    throw new Error("enclosure.py build did not print {body, lid}: the script and tools/cad/enclosure.ts disagree")
  }
  return { body: r["body"], lid: r["lid"] }
}

export interface Ray {
  readonly origin: Vec3
  readonly dir: Vec3
  readonly length: number
}

/** The length of material each ray meets in a body STEP. */
export function materialAlong(bodyStep: string, rays: readonly Ray[], scratch: string): number[] {
  const raysFile = writeJson(scratch, "rays.json", rays)
  const r = runCadJson("enclosure.py", ["probe", bodyStep, raysFile])
  const lengths = isRecord(r) ? r["lengths"] : undefined
  if (!Array.isArray(lengths) || !lengths.every((n) => typeof n === "number") || lengths.length !== rays.length) {
    throw new Error("enclosure.py probe did not print one length per ray: the script and tools/cad/enclosure.ts disagree")
  }
  return lengths.map(Number)
}

export interface BoxMeasure {
  readonly outer: Vec3
  readonly wall: { readonly x: number; readonly z: number }
  readonly floor: number
  readonly draft_deg: number
  readonly inner_floor: readonly [number, number]
  readonly depth: number
  readonly inner_radius: number
  readonly outer_radius: number
}

/** An open-topped die-cast box measured from its STEP (tools/cad/py/box_measure.py). */
export function measureBox(step: string): BoxMeasure {
  const r = runCadJson("box_measure.py", [step])
  if (!isRecord(r) || !isRecord(r["wall"]) || !Array.isArray(r["inner_floor"])) {
    throw new Error("box_measure.py printed an unexpected record: the script and tools/cad/enclosure.ts disagree")
  }
  const w = r["wall"]
  return {
    outer: vec3(r["outer"], "box_measure outer"),
    wall: { x: field(w, "x", "box_measure wall"), z: field(w, "z", "box_measure wall") },
    floor: field(r, "floor", "box_measure"),
    draft_deg: field(r, "draft_deg", "box_measure"),
    inner_floor: [Number(r["inner_floor"][0]), Number(r["inner_floor"][1])],
    depth: field(r, "depth", "box_measure"),
    inner_radius: field(r, "inner_radius", "box_measure"),
    outer_radius: field(r, "outer_radius", "box_measure"),
  }
}
