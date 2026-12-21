/**
 * The SoundSketch assembly STEP: the board posed on its four jack axes (the build state, with
 * the top controls fixed first, is that pose moved by the face-part fit), the face parts through
 * their holes, the Daisy Seed on its sockets, inside
 * the drilled enclosure. Bodies are named `<ref>`, `<role>@hole<n>`, the stacked module's
 * name, `pcb`, `enclosure-body` and `enclosure-lid`, so Onshape lists them by name.
 *
 * Steps: models go on a render-only copy of the fork's board (apply-models.ts) and
 * `kicad-cli pcb export step` places them; a first, partial export measures where KiCad seats
 * models on each side; the jack axes give the board's assembled pose (place.ts; the build state
 * the checks measure moves it by the face-part fit, fit-run.ts); the face parts take their
 * side from their hole; a second export carries every model; tools/cad/py/assemble.py moves it
 * all into the enclosure frame and writes the STEP.
 *
 * `bun tools/cad/assemble.ts <part-set.json> [--reading <wall_origin reading>]` writes
 * build/soundsketch-enclosure/<set>/soundsketch-125B.step.
 */
import fs from "node:fs"
import path from "node:path"
import { spawnSync } from "node:child_process"
import { defaultKicadCli, defaultModelDir } from "../../lib/kicad/install.ts"
import { applyModels, type Applied } from "./apply-models.ts"
import { footprintOf, forkCommit, readFootprints, readForkBoard, type BoardFootprint, type Layer } from "./board.ts"
import { buildEnclosure, defaultEnclosureSpecPath, loadEnclosureSpec } from "./enclosure.ts"
import { repoRoot, runCadJson } from "./env.ts"
import { GENERATED, generatedStepPath } from "./generated.ts"
import { loadPartSet, type PartSet } from "./part-set.ts"
import { PANEL_PARTS } from "./panel-parts.ts"
import { boardPose, facePlacement, jackOnBoard, placementFor, stackedPose, type BoardPose, type MissedHole } from "./place.ts"
import { parseTaydaTemplate } from "./template.ts"
import { loadVendorManifest } from "./vendor.ts"

export const TEMPLATE = "docs/soundsketch/drill/tayda-125B-soundsketch.txt"
const JACK = "neutrik-nmj6hcd2"

export interface Body {
  readonly name: string
  readonly ref: string | null
  readonly bbox: readonly number[]
}

export interface Assembly {
  readonly step: string
  readonly bodies: Body[]
  readonly unmodelled: string[]
  readonly layerOverrides: readonly string[]
  readonly forkCommit: string
  readonly faceSide: Layer
  readonly seats: Readonly<Record<Layer, number>>
  readonly pose: BoardPose
  /** Reference -> the face hole (template line) its axis passes through. */
  readonly faceHoles: Readonly<Record<string, number>>
  /** Through-face parts whose axis falls in no face hole: listed with the nearest hole, still turned to the face side. */
  readonly missedHoles: readonly MissedHole[]
  readonly reading: string
  /** Absolute path of the drill template the enclosure was drilled to. */
  readonly template: string
}

export interface AssembleOptions {
  /** A wall_origin reading of the enclosure spec; default the spec's chosen one. */
  readonly reading?: string
  /** Absolute path of a drill template in Tayda's format; default the upstream template, TEMPLATE. */
  readonly template?: string
}

function isRecord(v: unknown): v is Record<string, unknown> {
  return typeof v === "object" && v !== null && !Array.isArray(v)
}

function kicadExport(pcb: string, out: string, filter: readonly string[] | null): void {
  const cli = defaultKicadCli()
  if (!fs.existsSync(cli)) throw new Error(`kicad-cli is not at ${cli}: install KiCad or set KICAD_CLI. The board's models are placed by KiCad itself.`)
  const args = ["pcb", "export", "step", "-f", "-o", out, ...(filter === null ? [] : ["--no-board-body", "--component-filter", filter.join(",")]), pcb]
  const r = spawnSync(cli, args, { encoding: "utf8" })
  if (r.status !== 0 || !fs.existsSync(out)) throw new Error(`kicad-cli ${args.join(" ")} failed: ${(r.stderr || r.stdout).trim().slice(-600)}`)
  const missing = (r.stdout + r.stderr).split("\n").filter((l) => l.startsWith("Could not add 3D model"))
  if (missing.length > 0) throw new Error(`kicad-cli could not load models the render copy names: ${missing.join("; ")}`)
}

function writeCopy(dir: string, applied: Applied): string {
  fs.mkdirSync(dir, { recursive: true })
  const pcb = path.join(dir, "Soundsketch.kicad_pcb")
  fs.writeFileSync(pcb, applied.text)
  return pcb
}

function jobFile(dir: string, name: string, job: unknown): string {
  const f = path.join(dir, name)
  fs.writeFileSync(f, JSON.stringify(job))
  return f
}

/** Where KiCad seats models on each side, measured from an export of the jacks and the face-side parts. */
function measureSeats(dir: string, applied: Applied, refs: readonly { ref: string; layer: Layer }[]): Record<Layer, number> {
  const pcb = writeCopy(path.join(dir, "probe"), applied)
  const out = path.join(dir, "probe", "probe.step")
  kicadExport(pcb, out, refs.map((r) => r.ref))
  const parts = refs.map((r) => {
    const t = applied.transforms[r.ref]
    if (t === undefined) throw new Error(`${r.ref} has no placed model to measure a seat from`)
    return { ref: r.ref, layer: r.layer, step: t.step, offset: t.transform.offset, rotate: t.transform.rotate }
  })
  const raw = runCadJson("assemble.py", ["seats", jobFile(path.join(dir, "probe"), "seats.json", { board: out, parts })])
  const seats = isRecord(raw) ? raw["seats"] : undefined
  if (!Array.isArray(seats)) throw new Error("assemble.py seats printed no seats: the script and tools/cad/assemble.ts disagree")
  const by: Record<Layer, number[]> = { F: [], B: [] }
  for (const s of seats) {
    if (!isRecord(s) || typeof s["z"] !== "number" || (s["layer"] !== "F" && s["layer"] !== "B")) throw new Error("assemble.py seats printed a malformed seat")
    by[s["layer"]].push(s["z"])
  }
  const one = (l: Layer): number => {
    const zs = by[l]
    if (zs.length === 0) throw new Error(`no part on ${l}.Cu to measure KiCad's ${l} seating plane from`)
    if (Math.max(...zs) - Math.min(...zs) > 1e-4) throw new Error(`KiCad seats ${l}.Cu models at different heights (${zs.join(", ")}); the seating plane is not one plane`)
    return zs[0] ?? NaN
  }
  return { F: one("F"), B: one("B") }
}

function datum(model: string, name: string): number {
  const v = loadVendorManifest().find((m) => m.name === model)
  const d = (v?.datums ?? GENERATED.find((g) => g.name === model)?.datums ?? []).find((x) => x.name === name)
  if (d === undefined) throw new Error(`model "${model}" has no datum "${name}"; record it with its source`)
  return d.mm
}

/** The pots: every part whose model has a `mounting_face_height` datum. */
function potsOf(set: PartSet, fps: readonly BoardFootprint[]): BoardFootprint[] {
  const pots = Object.entries(set.board).filter(([, e]) => e.source === "generated" && GENERATED.find((g) => g.name === e.model)?.datums.some((d) => d.name === "mounting_face_height"))
  if (pots.length === 0) throw new Error(`part set "${set.name}" has no pot (no model with a mounting_face_height datum): the face side is the side the pots are on`)
  return pots.map(([ref]) => footprintOf(fps, ref))
}

/** The side its pots are on. */
function faceSideOf(pots: readonly BoardFootprint[]): Layer {
  const layers = new Set(pots.map((p) => p.layer))
  if (layers.size !== 1) throw new Error(`the pots are on both sides of the board (${pots.map((p) => p.ref).join(", ")}); the face side is ambiguous`)
  return pots[0]?.layer === "F" ? "F" : "B"
}

export function assemble(set: PartSet, out: string, opts: AssembleOptions = {}): Assembly {
  const commit = forkCommit()
  const pcbText = readForkBoard()
  const fps = readFootprints(pcbText)
  const spec = loadEnclosureSpec(defaultEnclosureSpecPath())
  const reading = opts.reading ?? spec.wall_origin.chosen
  const template = opts.template ?? path.join(repoRoot(), TEMPLATE)
  const holes = parseTaydaTemplate(fs.readFileSync(template, "utf8"))
  const modelDir = defaultModelDir(defaultKicadCli())
  const pots = potsOf(set, fps)
  const faceSide = faceSideOf(pots)
  const work = path.join(out, "work")
  fs.mkdirSync(work, { recursive: true })

  const jacks = Object.entries(set.board).filter(([, e]) => e.model === JACK).map(([ref]) => footprintOf(fps, ref))
  const seats = measureSeats(work, applyModels(pcbText, set, { modelDir, flips: {} }), [...jacks, ...pots].map((f) => ({ ref: f.ref, layer: f.layer })))

  const frontX = datum(JACK, "front_face_from_pin_centre")
  const jackHoles = holes.filter((h) => h.side === "C" || h.side === "E")
  const pose = boardPose(spec, jackHoles, jacks.map((fp) => jackOnBoard(fp, frontX, seats, datum(JACK, "axis_height"))), faceSide, reading)

  const faceParts = Object.entries(set.board)
    .filter(([, e]) => e.source !== "kicad")
    .map(([ref, e]) => ({ fp: footprintOf(fps, ref), placement: placementFor(e.model, footprintOf(fps, ref).footprint, ref) }))
  const { faceHoles, missedHoles, layerOverrides } = facePlacement(spec, holes, pose, faceParts, faceSide)
  const flips: Record<string, number> = Object.fromEntries(layerOverrides.map((ref) => [ref, seats.F - seats.B]))

  const applied = applyModels(pcbText, set, { modelDir, flips })
  const pcb = writeCopy(path.join(out, "render"), applied)
  const boardStep = path.join(work, "board.step")
  kicadExport(pcb, boardStep, null)
  const enclosure = buildEnclosure(spec, holes, path.join(work, "enclosure"), reading)

  const stacked = set.stacked.map((s) => {
    const sockets = s.on.map((r) => footprintOf(fps, r))
    const socketModel = set.board[s.on[0] ?? ""]?.model
    if (socketModel === undefined) throw new Error(`stacked ${s.name} sits on no board entry`)
    const g = GENERATED.find((m) => m.name === s.model)
    if (s.source !== "generated" || g === undefined) throw new Error(`stacked ${s.name}: only a generated model can be stacked here (got ${s.source} "${s.model}")`)
    const pose = stackedPose(sockets, socketModel, s.model, { fp: footprintOf(fps, s.plus_y_at.ref), pad: s.plus_y_at.pad }, seats)
    return { name: s.name, step: generatedStepPath(g), rotation: pose.rotation, offset: pose.offset }
  })

  const unmodelled = [...applied.unmodelled]
  for (const p of set.panel) {
    const name = `${p.role}@hole${p.hole}`
    const part = PANEL_PARTS.find((x) => x.name === p.model)
    if (p.source === "panel" && part !== undefined) unmodelled.push(`${name}: ${part.tayda} has no solid (model null); missing ${part.missing}`)
    else throw new Error(`${name}: placing a ${p.source} panel model is not implemented; only datum-only panel parts are listed`)
  }

  const step = path.join(out, "soundsketch-125B.step")
  const job = { board: boardStep, pose: { rotation: pose.rotation, offset: pose.offset }, stacked, enclosure: [{ name: "enclosure-body", step: enclosure.body }, { name: "enclosure-lid", step: enclosure.lid }], out: step }
  const raw = runCadJson("assemble.py", ["build", jobFile(work, "build.json", job)])
  const list = isRecord(raw) ? raw["bodies"] : undefined
  if (!Array.isArray(list)) throw new Error("assemble.py build printed no bodies: the script and tools/cad/assemble.ts disagree")
  const refs = new Set(fps.map((f) => f.ref))
  const bodies: Body[] = list.map((b) => {
    if (!isRecord(b) || typeof b["name"] !== "string" || !Array.isArray(b["bbox"])) throw new Error("assemble.py build printed a malformed body")
    const name = b["name"]
    return { name, ref: refs.has(name) ? name : null, bbox: b["bbox"].map(Number) }
  })
  const placed = new Set(bodies.map((b) => b.name))
  const lost = Object.keys(applied.transforms).filter((r) => !placed.has(r))
  if (lost.length > 0) throw new Error(`the assembly lost bodies the render copy names: ${lost.join(", ")}`)
  if (forkCommit() !== commit) throw new Error("the SoundSketch fork moved while the assembly was built")
  return { step, bodies, unmodelled, layerOverrides, forkCommit: commit, faceSide, seats, pose, faceHoles, missedHoles, reading, template }
}

/** The top-level body names of an assembly STEP, read back from the file. */
export function stepBodyNames(step: string): string[] {
  const raw = runCadJson("assemble.py", ["names", step])
  const names = isRecord(raw) ? raw["names"] : undefined
  if (!Array.isArray(names) || !names.every((n) => typeof n === "string")) throw new Error("assemble.py names printed no names: the script and tools/cad/assemble.ts disagree")
  return names.map(String)
}

function main(argv: readonly string[]): void {
  const file = argv[0]
  if (file === undefined) throw new Error("usage: bun tools/cad/assemble.ts <part-set.json> [--reading <name>]")
  const i = argv.indexOf("--reading")
  const reading = i >= 0 ? argv[i + 1] : undefined
  const fps = readFootprints(readForkBoard())
  const holes = parseTaydaTemplate(fs.readFileSync(path.join(repoRoot(), TEMPLATE), "utf8"))
  const set = loadPartSet(file, fps.map((f) => f.ref), holes)
  const a = assemble(set, path.join(repoRoot(), "build", "soundsketch-enclosure", set.name), reading === undefined ? {} : { reading })
  console.log(JSON.stringify({ ...a, bodies: a.bodies.map((b) => b.name) }, null, 2))
  for (const m of a.missedHoles) {
    console.log(`MISSED HOLE: ${m.ref} goes through the face but its axis is in no face hole; nearest is template line ${m.nearestHole}, ${m.distanceMm.toFixed(3)} mm away`)
  }
}

if (import.meta.main) main(process.argv.slice(2))
