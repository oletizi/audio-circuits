/**
 * Fit checks 1-5 (spec, "What it checks") measured on an assembled part set; 6-8 are in
 * fit-reach.ts and `measureFit` in fit-run.ts. Each row
 * names the limit it is held to (a datasheet datum or an owner-set value) and the published
 * tolerances stacked against it; `judge` (fit.ts) gives the verdict. A datum nobody publishes
 * makes its row "not run", naming the datum, never a pass. Rows carry the drill-template line
 * they bear on, so the drill template can be confirmed or changed hole by hole.
 *
 * Shared geometry, enclosure frame (place.ts): the face's inner surface is outer Z minus the
 * floor (the face is the casting's floor); a part's face-side seat is the pose applied to
 * KiCad's measured seating plane on the face side; lead protrusion is measured from the
 * board's stated thickness. Lead-reach and bushing-reach checks for the pots and toggles take
 * the build notes' order: the part is raised off the board until its mounting face bears on
 * the face's inner surface, and its pins must still pass through the board.
 */
import fs from "node:fs"
import path from "node:path"
import { TEMPLATE, type Assembly } from "./assemble.ts"
import { boardThickness, footprintOf, readFootprints, readForkBoard, type BoardFootprint } from "./board.ts"
import { defaultEnclosureSpecPath, loadEnclosureSpec, placeHole, type EnclosureSpec } from "./enclosure.ts"
import { repoRoot } from "./env.ts"
import { overlapRows, type FitMeasurement, type Geometry, type Limit } from "./fit.ts"
import { GENERATED } from "./generated.ts"
import { PANEL_PARTS, panelDatum } from "./panel-parts.ts"
import type { PartSet } from "./part-set.ts"
import { applyPose, jackOnBoard, modelOriginOnBoard, mul, placementFor } from "./place.ts"
import { parseTaydaTemplate, type TemplateHole } from "./template.ts"
import { loadVendorManifest } from "./vendor.ts"

type Datum = number | { missing: string }

/** A board or stacked model's datum, or why it is absent (a fit check reads it and reports "not run" on absence). */
function datumOf(model: string, name: string): Datum {
  const g = GENERATED.find((m) => m.name === model)
  const v = g === undefined ? loadVendorManifest().find((m) => m.name === model) : undefined
  const list = g?.datums ?? v?.datums
  if (list === undefined) throw new Error(`no generated or vendor model "${model}"`)
  const d = list.find((x) => x.name === name)
  return d === undefined ? { missing: `${model} has no datum "${name}" (record it with its datasheet source in ${g === undefined ? "cad/models/vendor.json" : "tools/cad/generated-parts.ts"})` } : d.mm
}

function datumCite(model: string, name: string): string {
  const list = GENERATED.find((m) => m.name === model)?.datums ?? loadVendorManifest().find((m) => m.name === model)?.datums ?? []
  return list.find((x) => x.name === name)?.cite ?? ""
}

const JACK = "neutrik-nmj6hcd2"
/** Models whose leads are cut to length after soldering, which the model does not show: an LED's 27 mm leads are trimmed. */
const LEADS_TRIMMED = new Set(["led-5mm-kingbright-wp7113id-standin", "led-3mm-kingbright-wp710a10id-standin"])
/** The board hangs from the side-wall jack holes, so their drilling moves every board-borne part. */
const POSITION_STACK = ["tayda-drill-position-face", "tayda-drill-position-side", "a5165-general-0", "pcbway-hole-position"]

interface Ctx {
  readonly a: Assembly
  readonly set: PartSet
  readonly spec: EnclosureSpec
  readonly holes: readonly TemplateHole[]
  readonly fps: readonly BoardFootprint[]
  readonly boardThk: number
  readonly faceInnerZ: number
  readonly faceSeatZ: number
}

function hole(c: Ctx, line: number): TemplateHole {
  const h = c.holes.find((x) => x.line === line)
  if (h === undefined) throw new Error(`the drill template has no line ${line}`)
  return h
}

function r3(n: number): number {
  return Number(n.toFixed(3))
}

/** The face parts (pots, toggles, LEDs): every through-face board part, with its hole (or nearest hole when it missed). */
function faceParts(c: Ctx): { ref: string; model: string; fp: BoardFootprint; line: number; missed: boolean }[] {
  const out = Object.entries(c.a.faceHoles).map(([ref, line]) => ({ ref, line, missed: false }))
  for (const m of c.a.missedHoles) out.push({ ref: m.ref, line: m.nearestHole, missed: true })
  return out.map((x) => {
    const e = c.set.board[x.ref]
    if (e === undefined) throw new Error(`${x.ref} has a face hole but no entry in part set ${c.set.name}`)
    return { ...x, model: e.model, fp: footprintOf(c.fps, x.ref) }
  })
}

function panelAt(c: Ctx, line: number): { role: string; part: (typeof PANEL_PARTS)[number] } | undefined {
  const p = c.set.panel.find((x) => x.hole === line)
  const part = p === undefined ? undefined : PANEL_PARTS.find((x) => x.name === p.model)
  return p === undefined || part === undefined ? undefined : { role: p.role, part }
}

function missingRow(base: Omit<FitMeasurement, "notRun">, d: Datum): FitMeasurement {
  return typeof d === "number" ? base : { ...base, notRun: d.missing }
}

function check1(c: Ctx, g: Geometry): FitMeasurement[] {
  return overlapRows(g).map((r) => {
    const o = r.overlap
    if (o === undefined) return r
    const trimmed = [o.a, o.b].filter((n) => LEADS_TRIMMED.has(c.set.board[n]?.model ?? ""))
    const hole = [o.a, o.b].map((n) => c.a.faceHoles[n]).find((x) => x !== undefined)
    const note = trimmed.length > 0 ? `${r.note}; ${trimmed.join(", ")} is modelled with its uncut leads (lead_len), and leads are trimmed after soldering, which the model does not show` : r.note
    return { ...r, note, ...(hole === undefined ? {} : { hole }) }
  })
}

function check2(c: Ctx): FitMeasurement[] {
  const rows: FitMeasurement[] = []
  for (const p of faceParts(c)) {
    const h = hole(c, p.line)
    const at = applyPose(c.a.pose, [...modelOriginOnBoard(p.fp, placementFor(p.model, p.fp.footprint, p.ref).transform), 0])
    const o = placeHole(c.spec, h).origin
    const dx = at[0] - o[0]
    const dy = at[1] - o[1]
    const panel = panelAt(c, p.line)
    const bushing = datumOf(p.model, "bushing_dia")
    const base: Omit<FitMeasurement, "notRun"> = {
      check: 2,
      subject: `${p.ref} axis to hole ${p.line} centre`,
      measured_mm: r3(Math.hypot(dx, dy)),
      unit: "mm",
      hole: p.line,
      note: `dX ${r3(dx)}, dY ${r3(dy)} (enclosure frame)${p.missed ? "; the axis is in NO face hole (missed hole)" : ""}; the board hangs from the side-wall jack holes, so their drilling tolerance is in the stack; the part's own play in its board holes before soldering is not credited`,
      limit: typeof bushing === "number" ? { kind: "at most", value_mm: r3(h.dia / 2 - bushing / 2), valueSource: `radial play: hole ${h.dia} (template line ${p.line}) minus bushing ${bushing} (${datumCite(p.model, "bushing_dia")}), halved`, stack: POSITION_STACK } : null,
    }
    if (panel !== undefined) rows.push({ ...base, limit: null, notRun: `hole ${p.line} holds ${panel.part.tayda} (${panel.role}), whose barrel diameter is not known; missing: ${panel.part.missing}` })
    else rows.push(missingRow(base, bushing))
  }
  for (const f of c.a.pose.fits) {
    const h = hole(c, f.hole)
    const tilt = jackTilt(c, f.ref)
    const lateral = c.spec.wall_mm * Math.tan((tilt * Math.PI) / 180)
    const shank = datumOf(JACK, "ferrule_shank_dia")
    const limit: Limit = typeof shank === "number"
      ? { kind: "at most", value_mm: r3(h.dia / 2 - shank / 2), valueSource: `radial play: hole ${h.dia} minus ferrule shank ${shank}, halved`, stack: ["tayda-drill-position-side", "a5165-general-0", "pcbway-hole-position"] }
      : { kind: "at most", value_mm: null, valueSource: "", valueMissing: shank.missing, stack: ["tayda-drill-position-side", "a5165-general-0", "pcbway-hole-position"] }
    rows.push({
      check: 2,
      subject: `${f.ref} axis to hole ${f.hole} (side ${f.side})`,
      measured_mm: r3(Math.hypot(f.residual[1], f.residual[2]) + lateral),
      unit: "mm",
      hole: f.hole,
      note: `jack fit residual across the axis ${r3(Math.hypot(f.residual[1], f.residual[2]))} plus ${r3(lateral)}: the jack axis is horizontal and the hole axis is tilted ${r3(tilt)} deg by the wall draft, so across the ${c.spec.wall_mm} wall the two axes part by wall x tan(tilt)`,
      limit,
    })
  }
  return rows
}

/** Degrees between a jack's (horizontal) axis and its wall hole's axis (normal to the drafted wall). */
function jackTilt(c: Ctx, ref: string): number {
  const f = c.a.pose.fits.find((x) => x.ref === ref)
  if (f === undefined) throw new Error(`${ref} is not a jack the pose was fitted to`)
  const frontX = datumOf(JACK, "front_face_from_pin_centre")
  const axisH = datumOf(JACK, "axis_height")
  if (typeof frontX !== "number" || typeof axisH !== "number") throw new Error("the jack placement datums are missing from cad/models/vendor.json")
  const dir = mul(c.a.pose.rotation, jackOnBoard(footprintOf(c.fps, ref), frontX, c.a.seats, axisH).dir)
  const out = placeHole(c.spec, hole(c, f.hole)).outward
  const cos = Math.abs(dir[0] * out[0] + dir[1] * out[1] + dir[2] * out[2])
  return (Math.acos(Math.min(1, cos)) * 180) / Math.PI
}

function check3(c: Ctx): FitMeasurement[] {
  const rows: FitMeasurement[] = []
  for (const p of faceParts(c)) {
    if (panelAt(c, p.line) !== undefined) continue
    const h = hole(c, p.line)
    const b = datumOf(p.model, "bushing_dia")
    rows.push(missingRow({
      check: 3,
      subject: `${p.ref} bushing in hole ${p.line}`,
      measured_mm: typeof b === "number" ? r3(h.dia - b) : null,
      unit: "mm",
      hole: p.line,
      note: `diametral clearance: drilled ${h.dia} minus bushing ${typeof b === "number" ? b : "?"}; Tayda adds no allowance unless the box is powder coated (then +0.4 on every diameter, drilled before coating)`,
      limit: typeof b === "number" ? { kind: "at least", value_mm: 0, valueSource: `bushing ${b} (${datumCite(p.model, "bushing_dia")}) must pass the hole`, stack: ["tayda-drill-diameter", `iso2768m:${b}`] } : null,
    }, b))
  }
  for (const f of c.a.pose.fits) {
    const h = hole(c, f.hole)
    const shank = datumOf(JACK, "ferrule_shank_dia")
    const cut = datumOf(JACK, "hole_dia_recommended")
    rows.push(missingRow({
      check: 3,
      subject: `${f.ref} ferrule in hole ${f.hole}`,
      measured_mm: typeof shank === "number" ? r3(h.dia - shank) : null,
      unit: "mm",
      hole: f.hole,
      note: `drilled ${h.dia}; Neutrik's rear panel cut-out is ${typeof cut === "number" ? cut : "?"} (${datumCite(JACK, "hole_dia_recommended")}), so the template's hole is ${typeof cut === "number" ? r3(h.dia - cut) : "?"} larger; whether the ferrule head still covers it needs the head diameter, which is not recorded`,
      limit: typeof shank === "number" ? { kind: "at least", value_mm: 0, valueSource: "ferrule shank must pass the hole", stack: ["tayda-drill-diameter"] } : null,
    }, shank))
  }
  for (const p of c.set.panel) {
    const h = hole(c, p.hole)
    const part = PANEL_PARTS.find((x) => x.name === p.model)
    if (part === undefined) throw new Error(`panel hole ${p.hole}: ${p.model} is not a datum-only panel part; only those are checked here`)
    const needName = part.datums.find((d) => d.name === "hole_needed" || d.name === "cutout_needed")
    const thread = panelDatum(part, "thread_dia")
    const base = { check: 3 as const, subject: `${p.role} in hole ${p.hole}`, unit: "mm" as const, hole: p.hole }
    if (needName !== undefined) {
      rows.push({ ...base, measured_mm: r3(h.dia - needName.mm), note: `drilled ${h.dia} against the ${needName.mm} the part needs`, limit: { kind: "at least", value_mm: 0, valueSource: `${part.tayda} needs ${needName.mm} (${needName.cite})`, stack: ["tayda-drill-diameter"] } })
    } else if (typeof thread === "number") {
      rows.push({ ...base, measured_mm: r3(h.dia - thread), note: `drilled ${h.dia} against a ${thread} thread`, limit: { kind: "at least", value_mm: 0, valueSource: `${part.tayda} thread ${thread} (${part.datums.find((d) => d.name === "thread_dia")?.cite ?? ""}) must pass the hole`, stack: ["tayda-drill-diameter", `iso2768m:${thread}`] } })
    } else {
      rows.push({ ...base, measured_mm: null, note: "", notRun: `${part.tayda} states no hole, cut-out or thread diameter; missing: ${part.missing}` })
    }
  }
  return rows
}

function check4(c: Ctx): FitMeasurement[] {
  const rows: FitMeasurement[] = []
  const wall = c.spec.floor_mm
  for (const p of faceParts(c)) {
    if (panelAt(c, p.line) !== undefined) continue
    const t = datumOf(p.model, "thread_len")
    const nut = datumOf(p.model, "nut_thk")
    const washer = datumOf(p.model, "washer_thk")
    const absent = [t, nut, washer].find((d) => typeof d !== "number")
    const base: Omit<FitMeasurement, "notRun"> = {
      check: 4,
      subject: `${p.ref} thread beyond the face (hole ${p.line})`,
      measured_mm: typeof t === "number" ? r3(t - wall) : null,
      unit: "mm",
      hole: p.line,
      note: `thread ${typeof t === "number" ? t : "?"} minus the face's ${wall} wall (A-5165 M), with the mounting face on the face's inner surface (check 6)`,
      limit: typeof nut === "number" && typeof washer === "number" && typeof t === "number"
        ? { kind: "at least", value_mm: r3(nut + washer), valueSource: `nut ${nut} (${datumCite(p.model, "nut_thk")}) plus washer ${washer} (${datumCite(p.model, "washer_thk")})`, stack: ["a5165-general-0.0", `iso2768m:${t}`, `iso2768m:${nut}`, `iso2768m:${washer}`] }
        : null,
    }
    rows.push(absent === undefined ? base : missingRow(base, absent))
  }
  for (const p of c.set.panel) {
    const part = PANEL_PARTS.find((x) => x.name === p.model)
    if (part === undefined) continue
    const t = panelDatum(part, "thread_len")
    rows.push({ check: 4, subject: `${p.role} thread beyond the wall (hole ${p.hole})`, measured_mm: null, unit: "mm", hole: p.hole, note: "", notRun: typeof t === "number" ? `${part.tayda} has no nut thickness recorded; missing: ${part.missing}` : t.notRun })
  }
  return rows
}

function check5(c: Ctx): FitMeasurement[] {
  const rows: FitMeasurement[] = []
  const nose = datumOf(JACK, "body_front_stub_len")
  const shank = datumOf(JACK, "ferrule_shank_len")
  const thread = datumOf(JACK, "nose_thread_len")
  const washer = datumOf(JACK, "washer_thk")
  for (const f of c.a.pose.fits) {
    const out = placeHole(c.spec, hole(c, f.hole)).outward
    const gap = f.residual[0] * Math.sign(out[0])
    const tilt = jackTilt(c, f.ref)
    const wallAlong = c.spec.wall_mm / Math.cos((tilt * Math.PI) / 180)
    const stackAlong = ["a5165-general-0", "a5165-general-0.0", "pcbway-hole-position", "iso2768m:10.35", "iso2768m:3"]
    const floats = `along the jack axes the board is located only by the ferrule threads: in the centred (least-squares) fit every jack's body front is about this far short of its wall on both sides at once, so tightening one side can draw the board toward that wall and away from the other; whether the nose enters the hole (letting the body front reach the wall) needs the nose diameter, which is not recorded`
    if (typeof nose !== "number") throw new Error(nose.missing)
    const noseGap = gap - nose
    rows.push({
      check: 5,
      subject: `${f.ref} nose tip to the wall's inner face (hole ${f.hole})`,
      measured_mm: r3(noseGap),
      unit: "mm",
      hole: f.hole,
      note: `body front ${r3(gap)} short of the inner face, minus the ${nose} nose (${datumCite(JACK, "body_front_stub_len")}); ${floats}`,
      limit: { kind: "at least", value_mm: 0, valueSource: "the nose must not hit the wall", stack: stackAlong },
    })
    const engagement = typeof shank === "number" ? shank - wallAlong - noseGap : null
    rows.push(missingRow({
      check: 5,
      subject: `${f.ref} ferrule thread engagement on the nose (hole ${f.hole})`,
      measured_mm: engagement === null ? null : r3(engagement),
      unit: "mm",
      hole: f.hole,
      note: `ferrule shank ${typeof shank === "number" ? shank : "?"} minus the wall along the axis ${r3(wallAlong)} (${c.spec.wall_mm} at ${r3(tilt)} deg) minus the nose-tip gap ${r3(noseGap)}, with the ferrule head on the wall's outer face; if Neutrik's ${typeof washer === "number" ? washer : "?"} plates (${datumCite(JACK, "washer_thk")}) sit under the head, engagement is that much less (where they sit is not recorded)`,
      limit: typeof thread === "number"
        ? { kind: "at least", value_mm: thread, valueSource: "nose thread length", stack: [...stackAlong, `iso2768m:${typeof shank === "number" ? shank : 0}`] }
        : { kind: "at least", value_mm: null, valueSource: "", valueMissing: thread.missing, stack: [...stackAlong, `iso2768m:${typeof shank === "number" ? shank : 0}`] },
    }, shank))
    rows.push({
      check: 5,
      subject: `${f.ref} jack axis to hole ${f.hole} axis`,
      measured_mm: r3(tilt),
      unit: "deg",
      hole: f.hole,
      note: `the jack axis is horizontal (the board is level) and the hole is drilled normal to the wall, which the draft tilts; its lateral effect, wall x tan(angle), is in check 2`,
      limit: null,
    })
  }
  return rows
}

export { check1, check2, check3, check4, check5, datumOf, datumCite, faceParts, panelAt, hole, r3, missingRow }
export type { Ctx, Datum }

/** What every check reads: the assembly, its part set, the enclosure, the template, the board. */
export function context(a: Assembly, set: PartSet): Ctx {
  const pcb = readForkBoard()
  const spec = loadEnclosureSpec(defaultEnclosureSpecPath())
  const holes = parseTaydaTemplate(fs.readFileSync(path.join(repoRoot(), TEMPLATE), "utf8"))
  const faceSeatZ = applyPose(a.pose, [0, 0, a.seats[a.faceSide]])[2]
  return { a, set, spec, holes, fps: readFootprints(pcb), boardThk: boardThickness(pcb), faceInnerZ: spec.outer[2] - spec.floor_mm, faceSeatZ }
}
