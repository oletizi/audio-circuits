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

export interface WallReading {
  readonly name: string
  readonly z_mm: number
  readonly basis: string
}

/**
 * The height (enclosure Z) of the centre of the wall panels B, C, D and E. Tayda's net does
 * not state it, so it is an owner decision with two readings; `status` stays "assumed"
 * until the owner confirms one.
 */
export interface WallOrigin {
  readonly status: "assumed" | "confirmed"
  readonly readings: readonly WallReading[]
  readonly chosen: string
  readonly cite: string
}

export interface EnclosureSpec {
  readonly name: string
  readonly outer: Vec3
  readonly wall_mm: number
  readonly lid_mm: number
  readonly floor_mm: number
  readonly draft_deg: number
  readonly wall_origin: WallOrigin
  /** Tayda's production drilling tolerance, mm. */
  readonly drill_tolerance_mm: { readonly face: number; readonly side: number }
  /** The datasheet's general tolerance block (Task 9's casting tolerance). */
  readonly tolerance: { readonly general_mm: Record<string, number>; readonly angle_deg: number; readonly unspecified_radius_mm: number }
  /** What the datasheet does not give or the model leaves out; never defaulted. */
  readonly not_modelled: readonly string[]
  /** Drawn geometry the datasheet gives no dimension for, built as drawn and awaiting the owner's confirmation. */
  readonly not_dimensioned: readonly string[]
  readonly sides: Record<Side, SideFrame>
  readonly cite: Record<string, string>
  /** The lid's screw pitch [along the length, across the width], mm: where the body's screw bosses stand (not modelled). */
  readonly lidScrewPitch: readonly [number, number]
}

function lidScrewPitch(v: unknown, file: string): readonly [number, number] {
  const screws = isRecord(v) ? v["screws"] : undefined
  const pitch = isRecord(screws) ? screws["pitch_mm"] : undefined
  if (!Array.isArray(pitch) || pitch.length !== 2 || !pitch.every((x) => typeof x === "number" && x > 0)) {
    throw new Error(`${file}: lid.screws.pitch_mm must be [along the length, across the width] in mm; the screw bosses it locates are reported as not checked, which needs to know where they stand`)
  }
  return [pitch[0], pitch[1]]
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

function wallOrigin(v: unknown, file: string): WallOrigin {
  if (!isRecord(v)) {
    throw new Error(`${file}: "wall_origin" is missing. Tayda's net does not say where a wall panel's centre sits in the box, so the spec must name the readings and which one is chosen; it is not defaulted.`)
  }
  const status = v["status"]
  if (status !== "assumed" && status !== "confirmed") throw new Error(`${file}: wall_origin.status must be "assumed" or "confirmed"`)
  const raw = v["readings"]
  if (!Array.isArray(raw) || raw.length === 0) throw new Error(`${file}: wall_origin.readings must list the readings`)
  const readings = raw.map((r: unknown, i): WallReading => {
    if (!isRecord(r) || typeof r["name"] !== "string" || typeof r["basis"] !== "string") {
      throw new Error(`${file}: wall_origin.readings[${i}] needs a name, z_mm and basis`)
    }
    return { name: r["name"], z_mm: field(r, "z_mm", `${file}: wall_origin.readings[${i}]`), basis: r["basis"] }
  })
  const chosen = v["chosen"]
  const cite = v["cite"]
  if (typeof chosen !== "string" || !readings.some((r) => r.name === chosen)) {
    throw new Error(`${file}: wall_origin.chosen must name one of ${readings.map((r) => r.name).join(", ")}`)
  }
  if (typeof cite !== "string" || cite.trim() === "") throw new Error(`${file}: wall_origin.cite must say why the readings are what they are`)
  return { status, readings, chosen, cite }
}

function drillTolerance(v: unknown, file: string): EnclosureSpec["drill_tolerance_mm"] {
  if (!isRecord(v)) throw new Error(`${file}: "drill_tolerance_mm" is missing: Tayda states one for the face and one for the sides; it is not defaulted`)
  return { face: field(v, "face", `${file}: drill_tolerance_mm`), side: field(v, "side", `${file}: drill_tolerance_mm`) }
}

function generalTolerance(v: unknown, file: string): EnclosureSpec["tolerance"] {
  if (!isRecord(v) || !isRecord(v["general_mm"])) throw new Error(`${file}: "tolerance" (the datasheet's general tolerance block) is missing; it is not defaulted`)
  const general: Record<string, number> = {}
  for (const k of Object.keys(v["general_mm"])) general[k] = field(v["general_mm"], k, `${file}: tolerance.general_mm`)
  return { general_mm: general, angle_deg: field(v, "angle_deg", `${file}: tolerance`), unspecified_radius_mm: field(v, "unspecified_radius_mm", `${file}: tolerance`) }
}

function notModelled(v: unknown, file: string): string[] {
  if (!Array.isArray(v) || !v.every((x) => typeof x === "string")) throw new Error(`${file}: "not_modelled" and "not_dimensioned" must list what the model leaves out, as strings`)
  return v.map(String)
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
    draft_deg: field(r, "draft_deg", file),
    wall_origin: wallOrigin(r["wall_origin"], file),
    drill_tolerance_mm: drillTolerance(r["drill_tolerance_mm"], file),
    tolerance: generalTolerance(r["tolerance"], file),
    not_modelled: notModelled(r["not_modelled"], file),
    not_dimensioned: notModelled(r["not_dimensioned"], file),
    sides: {
      A: frame(sides["A"], "sides.A"),
      B: frame(sides["B"], "sides.B"),
      C: frame(sides["C"], "sides.C"),
      D: frame(sides["D"], "sides.D"),
      E: frame(sides["E"], "sides.E"),
    },
    cite: cites,
    lidScrewPitch: lidScrewPitch(r["lid"], file),
  }
  const chosenZ = wallOriginZ(spec)
  for (const side of ["B", "C", "D", "E"] as const) {
    if (spec.sides[side].origin[2] !== chosenZ) {
      throw new Error(`${file}: sides.${side}.origin z (${spec.sides[side].origin[2]}) is not the chosen wall_origin reading (${chosenZ}); keep them equal`)
    }
  }
  for (const key of ["outer", "sides", "wall_mm", "floor_mm", "lid_mm", "draft_deg", "tolerance", "drill_tolerance_mm"]) {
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

/** The Z of the wall panels' centre under a named reading (default: the spec's chosen one). */
export function wallOriginZ(spec: EnclosureSpec, reading: string = spec.wall_origin.chosen): number {
  const r = spec.wall_origin.readings.find((x) => x.name === reading)
  if (r === undefined) {
    throw new Error(`wall_origin has no reading "${reading}"; the spec's readings are ${spec.wall_origin.readings.map((x) => x.name).join(", ")}`)
  }
  return r.z_mm
}

/**
 * Where a template hole lands. The frames' axes and outward directions come from Tayda's
 * net; the height of a wall panel's centre (z of the B, C, D, E origins) does NOT: it is
 * `spec.wall_origin`, an assumption the owner has not confirmed, so it is taken from the
 * named reading rather than from the frame's stored origin. Side A is unaffected.
 */
export function placeHole(spec: EnclosureSpec, h: TemplateHole, reading?: string): PlacedHole {
  const f = spec.sides[h.side]
  const base: Vec3 = h.side === "A" ? f.origin : [f.origin[0], f.origin[1], wallOriginZ(spec, reading)]
  const origin: Vec3 = [
    base[0] + h.x * f.xAxis[0] + h.y * f.yAxis[0],
    base[1] + h.x * f.xAxis[1] + h.y * f.yAxis[1],
    base[2] + h.x * f.xAxis[2] + h.y * f.yAxis[2],
  ]
  return { line: h.line, side: h.side, dia: h.dia, origin, outward: f.outward }
}

function writeJson(dir: string, name: string, value: unknown): string {
  const file = path.join(dir, name)
  fs.writeFileSync(file, JSON.stringify(value))
  return file
}

/** Build the body (drilled) and lid into `out`, as STEP files. */
export function buildEnclosure(spec: EnclosureSpec, holes: readonly TemplateHole[], out: string, reading?: string): { body: string; lid: string } {
  fs.mkdirSync(out, { recursive: true })
  const specFile = writeJson(out, "spec.json", spec)
  const holesFile = writeJson(out, "holes.json", holes.map((h) => placeHole(spec, h, reading)))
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
