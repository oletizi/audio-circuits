/**
 * Does a footprint's 3D model agree with the footprint?
 *
 * Every through-hole pad needs a model pin within PIN_MM and every model pin a pad;
 * and the model's seat (its lowest horizontal face at least 3 mm wide in X and in Y)
 * sits at the expected height: 0 unless `cad/models/expectations.json` says otherwise
 * for that footprint (a part held above the board on long legs, or on standoff feet).
 *
 * PIN_MM, SEAT_TOLERANCE_MM and the clustering distances are measurement
 * resolutions of this check, not acceptance limits for any part: they say how closely
 * a model's pin must sit on a pad for the model to be recognised as that footprint's,
 * and are stated here so a reader can change them knowingly.
 */
import fs from "node:fs"
import path from "node:path"
import { parse, type SList } from "../../lib/kicad/sexpr.ts"
import { repoRoot } from "./env.ts"
import { runGeometry, type Geometry, type Transform, type Vec3 } from "./geometry.ts"

export interface Datum {
  readonly z_mm: number
  readonly what: string
}

export interface Expectation {
  readonly seat_mm: number
  readonly note: string
  /** Heights that matter to the enclosure (a pot's mounting face): a broad face must exist at each. */
  readonly datums: readonly Datum[]
}

export interface ModelCheck {
  readonly ok: boolean
  readonly failures: string[]
}

export const PIN_MM = 0.5
/** Pin-end clusters this close to a pad belong to its pin; a forked or bevelled end has several. */
const PIN_GROUP_MM = 2
export const SEAT_TOLERANCE_MM = 0.3
/** Narrow faces closer than this (in XY) belong to the same pin. */
const CLUSTER_MM = 1
/** Below this, a face is under the board: a pin, not a foot resting on it. */
const BELOW_MM = -0.1

export type PadType = "thru_hole" | "smd" | "connect" | "np_thru_hole"
const PAD_TYPES: readonly PadType[] = ["thru_hole", "smd", "connect", "np_thru_hole"]

export interface Pad {
  readonly number: string
  readonly x: number
  readonly y: number
  readonly type: PadType
  readonly w: number
  readonly h: number
  /** Rotation in degrees, in [0, 360). */
  readonly angle: number
}

export interface Footprint {
  readonly name: string
  readonly pads: readonly Pad[]
  /** The `(model ...)` entry, if the footprint has one. */
  readonly model?: { readonly file: string; readonly transform: Transform }
}

function numberAt(node: SList | undefined, index: number, what: string): number {
  const v = Number(node?.atoms[index]?.value)
  if (node === undefined || !Number.isFinite(v)) throw new Error(`${what}: expected a number at position ${index}`)
  return v
}

function triple(model: SList, head: string, fallback: Vec3, where: string): Vec3 {
  const sub = model.lists.find((l) => l.head === head)
  if (sub === undefined) return fallback
  const xyz = sub.lists.find((l) => l.head === "xyz")
  const at = (i: number): number => numberAt(xyz, i, `${where}: model ${head}`)
  return [at(1), at(2), at(3)]
}

export function readFootprint(file: string): Footprint {
  const root = parse(fs.readFileSync(file, "utf8"))
  const node = root.head === "footprint" || root.head === "module" ? root : root.lists.find((l) => l.head === "footprint")
  if (node === undefined) throw new Error(`${file} holds no footprint`)
  const name = node.atoms[1]?.value ?? path.basename(file, ".kicad_mod")
  const pads = node.lists
    .filter((l) => l.head === "pad")
    .map((p): Pad => {
      const number = p.atoms[1]?.value ?? ""
      const where = `${file}: pad ${number}`
      const at = p.lists.find((l) => l.head === "at")
      const size = p.lists.find((l) => l.head === "size")
      const type = PAD_TYPES.find((k) => k === p.atoms[2]?.value)
      if (type === undefined) throw new Error(`${where} has unknown type "${p.atoms[2]?.value ?? ""}"`)
      const a = at?.atoms[3] === undefined ? 0 : numberAt(at, 3, `${where} angle`)
      return {
        number, type,
        x: numberAt(at, 1, `${where} (at x y)`), y: numberAt(at, 2, `${where} (at x y)`),
        w: numberAt(size, 1, `${where} (size w h)`), h: numberAt(size, 2, `${where} (size w h)`),
        angle: ((a % 360) + 360) % 360,
      }
    })
  const m = node.lists.find((l) => l.head === "model")
  if (m === undefined) return { name, pads }
  const where = `${file}: model`
  return {
    name,
    pads,
    model: {
      file: m.atoms[1]?.value ?? "",
      transform: {
        offset: triple(m, "offset", [0, 0, 0], where),
        rotate: triple(m, "rotate", [0, 0, 0], where),
        scale: triple(m, "scale", [1, 1, 1], where),
      },
    },
  }
}

export interface PinEnd {
  readonly x: number
  readonly y: number
  readonly z: number
}

const r1 = (v: number): number => Math.round(v * 10) / 10

/**
 * The model's pins: narrow faces clustered by position, each at the cluster's centre and lowest point.
 * When anything goes below the board only those faces count (feet resting on the board are not pins);
 * otherwise the pins are drawn flush and the faces at the surface are used.
 */
export function pinEnds(g: Geometry): PinEnd[] {
  const below = g.narrowFaces.filter((f) => f.z < BELOW_MM)
  const pool = below.length > 0 ? below : g.narrowFaces
  const clusters: PinEnd[][] = []
  for (const f of pool) {
    const near = clusters.filter((c) => c.some((m) => Math.hypot(m.x - f.x, m.y - f.y) <= CLUSTER_MM))
    const merged = near.flat()
    merged.push(f)
    for (const c of near) clusters.splice(clusters.indexOf(c), 1)
    clusters.push(merged)
  }
  return clusters
    .map((c) => ({
      x: c.reduce((s, m) => s + m.x, 0) / c.length,
      y: c.reduce((s, m) => s + m.y, 0) / c.length,
      z: Math.min(...c.map((m) => m.z)),
    }))
    .sort((a, b) => a.y - b.y || a.x - b.x)
}

/** A pad's copper extent in X and Y: its size, swapped at 90 and 270 degrees. Other angles are refused. */
function padExtent(p: Pad): { readonly w: number; readonly h: number } {
  const a = p.angle % 180
  if (a === 0) return { w: p.w, h: p.h }
  if (a === 90) return { w: p.h, h: p.w }
  throw new Error(`pad ${p.number} is rotated ${p.angle} degrees; check-model handles SMD pads at multiples of 90 only, and does not guess a rotated box`)
}

/** An SMD terminal: a pin end drawn flush (not below the board) inside an SMD pad's copper. */
function onSmdPad(e: PinEnd, smd: readonly Pad[]): boolean {
  return e.z >= BELOW_MM && smd.some((p) => {
    const { w, h } = padExtent(p)
    return Math.abs(e.x - p.x) <= w / 2 && Math.abs(e.y - p.y) <= h / 2
  })
}

/** Compare a footprint's pads and an already-measured model; the pure half of `checkModel`. */
export function compareModel(fp: Footprint, g: Geometry, expect?: Expectation): ModelCheck {
  const failures: string[] = []
  const tht = fp.pads.filter((p) => p.type === "thru_hole")
  // Only true SMD pads take a flush terminal: not a mounting hole (np_thru_hole) or an edge connector (connect).
  const smd = fp.pads.filter((p) => p.type === "smd")
  const ends = pinEnds(g)
  if (tht.length > 0 && ends.length === 0) {
    failures.push(`the model has no pins at or below the board, but the footprint has ${tht.length} through-hole pads`)
  } else {
    for (const pad of tht) {
      const near = ends.filter((t) => Math.hypot(t.x - pad.x, t.y - pad.y) <= PIN_GROUP_MM)
      const offset = near.length > 0
        ? Math.hypot(near.reduce((s, t) => s + t.x, 0) / near.length - pad.x, near.reduce((s, t) => s + t.y, 0) / near.length - pad.y)
        : Math.min(...ends.map((t) => Math.hypot(t.x - pad.x, t.y - pad.y)))
      if (offset > PIN_MM) failures.push(`pad ${pad.number} has no pin within ${PIN_MM} mm (nearest ${r1(offset).toFixed(1)} mm)`)
    }
    for (const e of ends) {
      if (!tht.some((pad) => Math.hypot(e.x - pad.x, e.y - pad.y) <= PIN_GROUP_MM) && !onSmdPad(e, smd)) {
        failures.push(`model pin at (${r1(e.x).toFixed(1)}, ${r1(e.y).toFixed(1)}) has no pad`)
      }
    }
  }
  const seat = g.levels.find((l) => l.broadFaces > 0)
  const want = expect?.seat_mm ?? 0
  if (seat === undefined) {
    failures.push("the model has no broad horizontal face to seat on")
  } else if (Math.abs(seat.z - want) > SEAT_TOLERANCE_MM) {
    failures.push(`seats at ${r1(seat.z).toFixed(1)} mm; expected ${want.toFixed(1)} mm (+/-${SEAT_TOLERANCE_MM}); if the part is meant to sit there, state it in cad/models/expectations.json`)
  }
  for (const d of expect?.datums ?? []) {
    if (!g.levels.some((l) => l.broadFaces > 0 && Math.abs(l.z - d.z_mm) <= SEAT_TOLERANCE_MM)) {
      failures.push(`no broad face at ${d.z_mm} mm (${d.what})`)
    }
  }
  return { ok: failures.length === 0, failures }
}

export function checkModel(footprintPath: string, modelPath: string, t: Transform, expect?: Expectation): ModelCheck {
  return compareModel(readFootprint(footprintPath), runGeometry(modelPath, t), expect)
}

export type Expectations = Readonly<Record<string, Expectation>>

export function expectationsPath(): string {
  return path.join(repoRoot(), "cad", "models", "expectations.json")
}

export function loadExpectations(file: string = expectationsPath()): Expectations {
  const raw: unknown = JSON.parse(fs.readFileSync(file, "utf8"))
  if (typeof raw !== "object" || raw === null) throw new Error(`${file} is not a JSON object keyed by footprint name`)
  const out: Record<string, Expectation> = {}
  for (const [name, v] of Object.entries(raw)) {
    const ok = typeof v === "object" && v !== null && typeof v.seat_mm === "number" && typeof v.note === "string" &&
      Array.isArray(v.datums) && v.datums.every((d: unknown) => typeof d === "object" && d !== null && "z_mm" in d && "what" in d && typeof d.z_mm === "number" && typeof d.what === "string")
    if (!ok) throw new Error(`${file}: "${name}" must be { seat_mm: number, note: string, datums: { z_mm, what }[] }`)
    out[name] = v
  }
  return out
}

/** Check every footprint in a `.pretty` directory against the model its own `(model ...)` entry names. */
export function checkLibrary(dir: string, expectations: Expectations = loadExpectations()): Map<string, ModelCheck> {
  const results = new Map<string, ModelCheck>()
  for (const f of fs.readdirSync(dir).filter((n) => n.endsWith(".kicad_mod")).sort()) {
    const file = path.join(dir, f)
    const fp = readFootprint(file)
    if (fp.model === undefined) {
      results.set(fp.name, { ok: false, failures: [`${file} names no 3D model`] })
    } else if (fp.model.file.includes("${")) {
      results.set(fp.name, { ok: false, failures: [`model path "${fp.model.file}" uses a variable; check-model resolves absolute paths and paths relative to the library directory only, so it cannot open it`] })
    } else {
      results.set(fp.name, compareModel(fp, runGeometry(path.resolve(dir, fp.model.file), fp.model.transform), expectations[fp.name]))
    }
  }
  return results
}
