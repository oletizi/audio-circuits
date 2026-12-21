/**
 * The SoundSketch board as KiCad wrote it: each footprint's reference, library name, side,
 * position, pads and `(model ...)` entries, with the text offsets `apply-models.ts` needs
 * to rewrite a render-only copy. The fork's file is only ever read.
 *
 * Footprint-local coordinates here are the ones in the file. For a footprint on B.Cu,
 * KiCad stores it already flipped, i.e. with local Y mirrored relative to its library
 * frame (FS1's pin 2 is stored at y -2.54; the library PinHeader_1x02 has it at +2.54),
 * and a model transform is read in the LIBRARY frame and flipped with it. `libraryToStored`
 * is that mirror.
 */
import fs from "node:fs"
import path from "node:path"
import { spawnSync } from "node:child_process"
import { parse, type SList } from "../../lib/kicad/sexpr.ts"
import { repoRoot } from "./env.ts"
import type { Vec3 } from "./geometry.ts"

export type Layer = "F" | "B"

export interface ModelEntry {
  readonly file: string
  readonly offset: Vec3
  readonly rotate: Vec3
  /** KiCad's model scale; [1, 1, 1] when the file omits it (KiCad's own default for the field). */
  readonly scale: Vec3
  /** Text offsets of the whole `(model ...)` list. */
  readonly start: number
  readonly end: number
}

export interface BoardPad {
  readonly number: string
  readonly x: number
  readonly y: number
  /** Through-hole pads: the drill diameter (an oval drill's narrower width). Absent on SMD pads. */
  readonly drill?: number
}

export interface BoardFootprint {
  readonly ref: string
  readonly footprint: string
  readonly layer: Layer
  /** Position in board coordinates (KiCad: mm, Y down) and rotation in degrees. */
  readonly x: number
  readonly y: number
  readonly angle: number
  readonly pads: readonly BoardPad[]
  readonly models: readonly ModelEntry[]
  /** Text offsets of the whole `(footprint ...)` list. */
  readonly start: number
  readonly end: number
}

export function forkDir(): string {
  return path.join(repoRoot(), ".tools", "soundsketch")
}

export function boardPcbPath(): string {
  return path.join(forkDir(), "hardware", "pcb", "Soundsketch.kicad_pcb")
}

/** The fork's board text; refuses when the fork is not fetched. */
export function readForkBoard(): string {
  const file = boardPcbPath()
  if (!fs.existsSync(file)) {
    throw new Error(`${file} is missing: run 'make soundsketch' to fetch the SoundSketch fork. The board is the input, so nothing is placed without it.`)
  }
  return fs.readFileSync(file, "utf8")
}

function git(args: readonly string[]): string {
  const r = spawnSync("git", ["-C", forkDir(), ...args], { encoding: "utf8" })
  if (r.status !== 0) throw new Error(`git -C ${forkDir()} ${args.join(" ")} failed: ${r.stderr.trim()}; run 'make soundsketch'`)
  return r.stdout.trim()
}

/** The fork commit the board was read at; refuses a fork with local changes, which no commit describes. */
export function forkCommit(): string {
  const dirty = git(["status", "--porcelain"])
  if (dirty !== "") throw new Error(`the SoundSketch fork at ${forkDir()} has local changes (${dirty.split("\n")[0]} ...): its commit would not describe the board placed. Restore it ('git -C ${forkDir()} checkout .') or run 'make soundsketch'.`)
  return git(["rev-parse", "HEAD"])
}

function sub(l: SList, head: string): SList | undefined {
  return l.lists.find((x) => x.head === head)
}

function num(v: string | undefined, where: string): number {
  const n = Number(v)
  if (v === undefined || !Number.isFinite(n)) throw new Error(`${where}: expected a number, got ${String(v)}`)
  return n
}

function xyz(model: SList, head: string, where: string): Vec3 {
  const x = sub(model, head)?.lists.find((l) => l.head === "xyz")
  if (x === undefined) return head === "scale" ? [1, 1, 1] : [0, 0, 0]
  return [num(x.atoms[1]?.value, where), num(x.atoms[2]?.value, where), num(x.atoms[3]?.value, where)]
}

/** A pad's drill: `(drill d)` gives d; `(drill oval w h)` gives the narrower of w and h (what a lead must pass). */
function drillOf(d: SList | undefined, where: string): number | undefined {
  if (d === undefined) return undefined
  const values = d.atoms.slice(1).map((a) => a.value).filter((v) => v !== "oval")
  if (values.length === 0) return undefined
  return Math.min(...values.map((v) => num(v, where)))
}

function footprint(l: SList): BoardFootprint {
  const name = l.atoms[1]?.value ?? "?"
  const ref = l.lists.find((p) => p.head === "property" && p.atoms[1]?.value === "Reference")?.atoms[2]?.value
  if (ref === undefined) throw new Error(`footprint ${name} at offset ${l.start} has no Reference property`)
  const layerName = sub(l, "layer")?.atoms[1]?.value
  if (layerName !== "F.Cu" && layerName !== "B.Cu") throw new Error(`${ref}: footprint layer "${String(layerName)}" is neither F.Cu nor B.Cu`)
  const at = sub(l, "at")
  const pads = l.lists.filter((p) => p.head === "pad").map((p) => {
    const pa = sub(p, "at")
    const drill = drillOf(sub(p, "drill"), `${ref} pad drill`)
    return { number: p.atoms[1]?.value ?? "", x: num(pa?.atoms[1]?.value, `${ref} pad`), y: num(pa?.atoms[2]?.value, `${ref} pad`), ...(drill === undefined ? {} : { drill }) }
  })
  const models = l.lists.filter((m) => m.head === "model").map((m) => ({
    file: m.atoms[1]?.value ?? "",
    offset: xyz(m, "offset", `${ref} model offset`),
    rotate: xyz(m, "rotate", `${ref} model rotate`),
    scale: xyz(m, "scale", `${ref} model scale`),
    start: m.start,
    end: m.end,
  }))
  return {
    ref,
    footprint: name,
    layer: layerName === "F.Cu" ? "F" : "B",
    x: num(at?.atoms[1]?.value, `${ref} at`),
    y: num(at?.atoms[2]?.value, `${ref} at`),
    angle: at?.atoms[3] === undefined ? 0 : num(at.atoms[3].value, `${ref} at`),
    pads,
    models,
    start: l.start,
    end: l.end,
  }
}

export function readFootprints(pcbText: string): BoardFootprint[] {
  const root = parse(pcbText)
  if (root.head !== "kicad_pcb") throw new Error("not a KiCad board: the document is not a (kicad_pcb ...) list")
  return root.lists.filter((l) => l.head === "footprint").map(footprint)
}

/** The board's stated thickness, `(general (thickness t))`, mm; refuses a board that does not state it. */
export function boardThickness(pcbText: string): number {
  const root = parse(pcbText)
  const t = sub(root, "general")?.lists.find((l) => l.head === "thickness")?.atoms[1]?.value
  if (t === undefined) throw new Error("the board file states no (general (thickness ...)); the board thickness is not defaulted")
  return num(t, "board thickness")
}

/** A point in the footprint's STORED local frame, in board coordinates (KiCad: Y down; angle counter-clockwise on screen). */
export function toBoard(fp: BoardFootprint, sx: number, sy: number): [number, number] {
  const a = (fp.angle * Math.PI) / 180
  return [fp.x + sx * Math.cos(a) + sy * Math.sin(a), fp.y - sx * Math.sin(a) + sy * Math.cos(a)]
}

/** A point given in the footprint's library frame, in its stored frame (B.Cu footprints are stored with Y mirrored). */
export function libraryToStored(layer: Layer, x: number, y: number): [number, number] {
  return layer === "B" ? [x, -y] : [x, y]
}

/** A footprint by reference; refuses an absent one. */
export function footprintOf(fps: readonly BoardFootprint[], ref: string): BoardFootprint {
  const fp = fps.find((f) => f.ref === ref)
  if (fp === undefined) throw new Error(`the board has no footprint ${ref}`)
  return fp
}
