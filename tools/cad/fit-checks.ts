/**
 * Fit checks 1, 3, 4 and 5 (spec, "What it checks") and what every check shares; check 2 is in
 * fit-face.ts, 6-8 in fit-reach.ts and `measureFit` in fit-run.ts. Each row names the limit it
 * is held to (a datasheet datum, a published standard, the design's own statement, or an
 * owner-set value) and the published tolerances stacked against it; `judge` (fit.ts) gives the
 * verdict. A datum nobody publishes makes its row "not run", naming the datum, never a pass.
 * Rows carry the drill-template line they bear on, so the drill template can be confirmed or
 * changed hole by hole.
 *
 * The build state (owner, docs/known-gaps.md G352; ruling R19): the top controls are fixed to the
 * face first, so the board is located in the face's plane by the face parts in their face holes,
 * and the jacks, fitted after, float radially in the 12.5 holes: `fit.t` is the board's offset from the jack-centred pose that
 * best fits the face parts to their holes (fit-face.ts). The pots and toggles are raised off
 * the board until their mounting face bears on the face's inner surface (check 6), and their
 * pins must still pass through the board.
 *
 * Shared geometry, enclosure frame (place.ts): the face's inner surface is outer Z minus the
 * floor (the face is the casting's floor); a part's face-side seat is the pose applied to
 * KiCad's measured seating plane on the face side; lead protrusion is measured from the
 * board's stated thickness.
 */
import fs from "node:fs"
import type { Assembly } from "./assemble.ts"
import { boardThickness, footprintOf, readFootprints, readForkBoard, type BoardFootprint } from "./board.ts"
import { defaultEnclosureSpecPath, loadEnclosureSpec, placeHole, type EnclosureSpec } from "./enclosure.ts"
import { overlapRows, type FitMeasurement, type Geometry, type Limit } from "./fit.ts"
import { GENERATED } from "./generated.ts"
import { PANEL_PARTS, panelDatum } from "./panel-parts.ts"
import type { PartSet } from "./part-set.ts"
import { applyPose, jackOnBoard, modelOriginOnBoard, mul, placementFor } from "./place.ts"
import { parseTaydaTemplate, type TemplateHole } from "./template.ts"
import { loadVendorManifest } from "./vendor.ts"

export type Datum = number | { missing: string }

function datumList(model: string): { list: readonly { name: string; mm: number; cite: string }[]; where: string } {
  const g = GENERATED.find((m) => m.name === model)
  if (g !== undefined) return { list: g.datums, where: "tools/cad/generated-parts.ts" }
  const v = loadVendorManifest().find((m) => m.name === model)
  if (v !== undefined) return { list: v.datums, where: "cad/models/vendor.json" }
  throw new Error(`no generated or vendor model "${model}"`)
}

/** A board or stacked model's datum, or why it is absent (a fit check reads it and reports "not run" on absence). */
export function datumOf(model: string, name: string): Datum {
  const { list, where } = datumList(model)
  const d = list.find((x) => x.name === name)
  return d === undefined ? { missing: `${model} has no datum "${name}" (record it with its datasheet source in ${where})` } : d.mm
}

/** The cite of a datum the caller has already read; refuses an absent one rather than citing nothing. */
export function datumCite(model: string, name: string): string {
  const d = datumList(model).list.find((x) => x.name === name)
  if (d === undefined) throw new Error(`${model} has no datum "${name}" to cite`)
  return d.cite
}

export const JACK = "neutrik-nmj6hcd2"
export const ENCLOSURE_BODY = "enclosure-body"
/** Models whose leads are cut to length after soldering, which the model does not show: an LED's 27 mm leads are trimmed. */
export const LEADS_TRIMMED = new Set(["led-5mm-kingbright-wp7113id-standin", "led-3mm-kingbright-wp710a10id-standin"])

/** The board's offset from the jack-centred pose that best fits the face parts to their face holes (fit-face.ts). */
export interface FaceFit {
  readonly t: readonly [number, number]
  /** The worst fitted part's offset beyond its radial play, at nominal (negative: all within play). */
  readonly worst: number
  readonly parts: readonly string[]
  readonly method: string
}

export interface BaseCtx {
  readonly a: Assembly
  readonly set: PartSet
  readonly spec: EnclosureSpec
  readonly holes: readonly TemplateHole[]
  readonly fps: readonly BoardFootprint[]
  readonly boardThk: number
  readonly faceInnerZ: number
  readonly faceSeatZ: number
}

export interface Ctx extends BaseCtx {
  readonly fit: FaceFit
}

export function hole(c: BaseCtx, line: number): TemplateHole {
  const h = c.holes.find((x) => x.line === line)
  if (h === undefined) throw new Error(`the drill template has no line ${line}`)
  return h
}

export function r3(n: number): number {
  return Number(n.toFixed(3))
}

export interface FacePart {
  readonly ref: string
  readonly model: string
  readonly fp: BoardFootprint
  readonly line: number
  readonly missed: boolean
}

/** The face parts (pots, toggles, LEDs): every through-face board part, with its hole (or nearest hole when it missed). */
export function faceParts(c: BaseCtx): FacePart[] {
  const out = Object.entries(c.a.faceHoles).map(([ref, line]) => ({ ref, line, missed: false }))
  for (const m of c.a.missedHoles) out.push({ ref: m.ref, line: m.nearestHole, missed: true })
  return out.map((x) => {
    const e = c.set.board[x.ref]
    if (e === undefined) throw new Error(`${x.ref} has a face hole but no entry in part set ${c.set.name}`)
    return { ...x, model: e.model, fp: footprintOf(c.fps, x.ref) }
  })
}

/** A face part's axis in the enclosure's XY under the jack-centred pose (before the face-part fit). */
export function axisXY(c: BaseCtx, p: FacePart): [number, number] {
  const at = applyPose(c.a.pose, [...modelOriginOnBoard(p.fp, placementFor(p.model, p.fp.footprint, p.ref).transform), 0])
  return [at[0], at[1]]
}

export function panelAt(c: BaseCtx, line: number): { role: string; part: (typeof PANEL_PARTS)[number] } | undefined {
  const p = c.set.panel.find((x) => x.hole === line)
  const part = p === undefined ? undefined : PANEL_PARTS.find((x) => x.name === p.model)
  return p === undefined || part === undefined ? undefined : { role: p.role, part }
}

export function missingRow(base: Omit<FitMeasurement, "notRun">, d: Datum): FitMeasurement {
  return typeof d === "number" ? base : { ...base, notRun: d.missing }
}

/**
 * The bushing diameter a hole must pass, with where it comes from: the thread class's maximum
 * major diameter when one is recorded (a published thread standard, no further tolerance), else
 * the nominal with the thread's limits as a named tolerance (cad/tolerances.json; missing when
 * nobody publishes them, so the row cannot pass on it).
 */
export function bushing(model: string): { d: number; source: string; stack: string[] } | { missing: string } {
  const max = datumOf(model, "bushing_major_max")
  if (typeof max === "number") return { d: max, source: `bushing ${max}, the thread class's maximum major diameter (${datumCite(model, "bushing_major_max")})`, stack: [] }
  const nom = datumOf(model, "bushing_dia")
  if (typeof nom !== "number") return nom
  return { d: nom, source: `bushing ${nom} nominal (${datumCite(model, "bushing_dia")}); its thread limits are tolerance ${model}-bushing-thread`, stack: [`${model}-bushing-thread`] }
}

type Cover = { d: number; source: string } | { missing: string }
type Inner = { d: number; source: string; stack: string[] } | { missing: string }

/**
 * Check 3's upper bound on a hole: whatever clamps over it (washer, nut, ferrule head) must still
 * cover it with the part pushed to one side. The bushing can sit (drilled - bushing) / 2 off the
 * hole's centre, so the hole's far edge is (drilled - bushing / 2) from the bushing's axis, and the
 * cover's radius must exceed that. Either diameter absent: the row is not run, naming it.
 */
export function coverRow(subject: string, line: number, drilled: number, cover: Cover, inner: Inner): FitMeasurement {
  const base = { check: 3 as const, subject, unit: "mm" as const, hole: line }
  if ("missing" in cover) return { ...base, measured_mm: null, note: "an oversized hole is bounded by what clamps over it", notRun: cover.missing }
  if ("missing" in inner) return { ...base, measured_mm: null, note: "an oversized hole is bounded by what clamps over it", notRun: inner.missing }
  return {
    ...base,
    measured_mm: r3(cover.d / 2 - (drilled - inner.d / 2)),
    note: `cover margin: half of ${cover.source} minus the far edge of the ${drilled} hole from the axis of ${inner.source} pushed to one side (${r3(drilled - inner.d / 2)})`,
    limit: { kind: "at least", value_mm: 0, valueSource: `${cover.source} must cover the hole`, stack: ["tayda-drill-diameter", ...inner.stack] },
  }
}

/** The cover a face part's own hardware gives its hole: the washer's outer diameter, else the nut's across-flats (its narrowest). */
function clampCover(ref: string, model: string, line: number, drilled: number): FitMeasurement {
  const washer = datumOf(model, "washer_od")
  const flats = datumOf(model, "nut_across_flats")
  const cover: Cover = typeof washer === "number"
    ? { d: washer, source: `the washer Ø${washer} (${datumCite(model, "washer_od")})` }
    : typeof flats === "number"
      ? { d: flats, source: `the nut's ${flats} across flats (${datumCite(model, "nut_across_flats")})` }
      : { missing: `${model} records neither washer_od nor nut_across_flats, so what covers an oversized hole is not known` }
  // the smallest the bushing can be pushes it farthest off the hole's centre
  const min = datumOf(model, "bushing_major_min")
  const inner: Inner = typeof min === "number" ? { d: min, source: `the bushing at its thread class's minimum major diameter ${min} (${datumCite(model, "bushing_major_min")})`, stack: [] } : bushing(model)
  const what = typeof washer === "number" ? "washer" : "nut"
  return coverRow(`${ref} ${what} covers hole ${line}`, line, drilled, cover, inner)
}

/**
 * A face part whose maker draws a recommended panel hole (Alpha's "PCB MOUNTING HOLE DETAIL"):
 * reported against the drilled hole as a "no limit" finding, ruling R22. The drawing is a layout
 * paired with the tab hole, not a fit limit, and nothing on it says a larger hole does not fit;
 * the fit test is the bushing-clearance row (lower bound) and the cover row (upper bound). No
 * diameter is proposed from it.
 */
function makerHole(ref: string, model: string, line: number, drilled: number, coverSubject: string): FitMeasurement | null {
  const d = datumOf(model, "mounting_hole_dia")
  if (typeof d !== "number") return null
  return {
    check: 3,
    subject: `${ref} hole ${line} against the maker's recommended mounting hole`,
    measured_mm: r3(drilled - d),
    unit: "mm",
    hole: line,
    note: `FINDING, not a fit limit: the ${drilled} drilled minus the Ø${d} of ${datumCite(model, "mounting_hole_dia")}. The fit is tested by "${ref} bushing in hole ${line}" (the bushing passes) and "${coverSubject}" (the hardware covers the hole); no diameter is proposed from this row`,
    limit: null,
  }
}

/** Check 1: overlaps in the build state, and the overlap's template hole only when the other body is the drilled enclosure. */
export function check1(c: Ctx, g: Geometry): FitMeasurement[] {
  return overlapRows(g).map((r) => {
    const o = r.overlap
    if (o === undefined) return r
    const trimmed = [o.a, o.b].filter((n) => LEADS_TRIMMED.has(c.set.board[n]?.model ?? ""))
    const part = o.a === ENCLOSURE_BODY ? o.b : o.b === ENCLOSURE_BODY ? o.a : undefined
    const hole = part === undefined ? undefined : c.a.faceHoles[part]
    const state = "build state: the board at the face-part fit, the pots and toggles raised to the face (check 6)"
    const leads = trimmed.length > 0 ? `; ${trimmed.join(", ")} is modelled with its uncut leads (lead_len), and leads are trimmed after soldering, which the model does not show` : ""
    const approx = [o.a, o.b].flatMap((n) => {
      const g = GENERATED.find((m) => m.name === c.set.board[n]?.model)
      return g === undefined || g.approximate.length === 0 ? [] : [`${n}'s model approximates: ${g.approximate.join("; ")}`]
    })
    const note = `${r.note}, ${state}${leads}${approx.length > 0 ? `; ${approx.join("; ")}` : ""}`
    // two bodies both fixed to the board (a board part, a module on its sockets, the board itself)
    const onBoard = (n: string): boolean => n === "pcb" || c.set.board[n] !== undefined || c.set.stacked.some((s) => s.name === n)
    const board = onBoard(o.a) && onBoard(o.b) ? { boardFinding: `${o.a} and ${o.b} are both fixed to the board, placed by its pads; no hole's position or size moves either relative to the other` } : {}
    return { ...r, note, ...(hole === undefined ? {} : { hole }), ...board }
  })
}

/** Degrees between a jack's (horizontal) axis and its wall hole's axis (normal to the drafted wall). */
export function jackTilt(c: BaseCtx, ref: string): number {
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

export function check3(c: Ctx): FitMeasurement[] {
  const rows: FitMeasurement[] = []
  for (const p of faceParts(c)) {
    if (panelAt(c, p.line) !== undefined) continue
    const h = hole(c, p.line)
    const b = bushing(p.model)
    const base = { check: 3 as const, subject: `${p.ref} bushing in hole ${p.line}`, unit: "mm" as const, hole: p.line }
    if ("missing" in b) {
      rows.push({ ...base, measured_mm: null, note: "", notRun: b.missing })
      continue
    }
    rows.push({
      ...base,
      measured_mm: r3(h.dia - b.d),
      note: `diametral clearance: drilled ${h.dia} minus ${b.source}; Tayda adds no allowance unless the box is powder coated (then +0.4 on every diameter, drilled before coating)`,
      limit: { kind: "at least", value_mm: 0, valueSource: "the bushing must pass the hole", stack: ["tayda-drill-diameter", ...b.stack] },
    })
    const cover = clampCover(p.ref, p.model, p.line, h.dia)
    rows.push(cover)
    const stated = makerHole(p.ref, p.model, p.line, h.dia, cover.subject)
    if (stated !== null) rows.push(stated)
  }
  for (const f of c.a.pose.fits) {
    const h = hole(c, f.hole)
    const shank = datumOf(JACK, "ferrule_shank_dia")
    const cut = datumOf(JACK, "hole_dia_recommended")
    if (typeof cut !== "number") throw new Error(cut.missing)
    rows.push(missingRow({
      check: 3,
      subject: `${f.ref} ferrule in hole ${f.hole}`,
      measured_mm: typeof shank === "number" ? r3(h.dia - shank) : null,
      unit: "mm",
      hole: f.hole,
      note: `drilled ${h.dia}; Neutrik's rear panel cut-out is ${cut} (${datumCite(JACK, "hole_dia_recommended")}), so the template's hole is ${r3(h.dia - cut)} larger; whether the ferrule head still covers it needs the head diameter, which is not recorded`,
      limit: typeof shank === "number" ? { kind: "at least", value_mm: 0, valueSource: "ferrule shank must pass the hole", stack: ["tayda-drill-diameter"] } : null,
    }, shank))
    // the upper bound: the ferrule head must cover the hole
    const head = datumOf(JACK, "ferrule_head_dia")
    const inner = typeof shank === "number" ? { d: shank, source: `the ferrule shank ${shank} (${datumCite(JACK, "ferrule_shank_dia")})`, stack: [`iso2768m:${shank}`] } : shank
    rows.push(coverRow(`${f.ref} ferrule head covers hole ${f.hole}`, f.hole, h.dia, typeof head === "number" ? { d: head, source: `the ferrule head Ø${head} (${datumCite(JACK, "ferrule_head_dia")})` } : head, inner))
  }
  for (const p of c.set.panel) {
    const h = hole(c, p.hole)
    const part = PANEL_PARTS.find((x) => x.name === p.model)
    if (part === undefined) throw new Error(`panel hole ${p.hole}: ${p.model} is not a datum-only panel part; only those are checked here`)
    const need = part.datums.find((d) => d.name === "hole_needed" || d.name === "cutout_needed")
    const thread = part.datums.find((d) => d.name === "thread_dia")
    const base = { check: 3 as const, subject: `${p.role} in hole ${p.hole}`, unit: "mm" as const, hole: p.hole }
    if (need !== undefined) {
      // the shortfall against the part's own stated hole, "at most 0": a hole drilled to exactly the
      // stated size meets it (an "at least 0" clearance would fail it at exactly zero)
      rows.push({
        ...base,
        measured_mm: r3(need.mm - h.dia),
        note: `shortfall: the ${need.mm} the part needs minus the ${h.dia} drilled`,
        limit: { kind: "at most", value_mm: 0, valueSource: `${part.tayda} needs ${need.mm} (${need.cite})`, stack: ["tayda-drill-diameter"] },
        proposeDia: { mm: need.mm, cite: need.cite },
      })
      // the upper bound: the part states its hole with no upper tolerance, and nothing that would cover an oversized hole is recorded
      rows.push({
        ...base,
        subject: `${p.role} oversize in hole ${p.hole}`,
        measured_mm: r3(h.dia - need.mm),
        note: `excess: the ${h.dia} drilled minus the ${need.mm} the part states; an oversized hole is bounded by whatever clamps over it`,
        limit: { kind: "at most", value_mm: null, valueSource: "", valueMissing: `${part.tayda} states its hole as ${need.mm} with no upper tolerance, and the outer diameter of whatever clamps over the hole (flange, nut) is not recorded; missing: ${part.missing}`, stack: ["tayda-drill-diameter"] },
      })
    } else if (thread !== undefined) {
      rows.push({ ...base, measured_mm: r3(h.dia - thread.mm), note: `drilled ${h.dia} against a ${thread.mm} thread (no thread class is stated, so its major diameter takes ISO 2768-m)`, limit: { kind: "at least", value_mm: 0, valueSource: `${part.tayda} thread ${thread.mm} (${thread.cite}) must pass the hole`, stack: ["tayda-drill-diameter", `iso2768m:${thread.mm}`] } })
      rows.push({ ...base, subject: `${p.role} nut covers hole ${p.hole}`, measured_mm: null, note: "an oversized hole is bounded by the nut that clamps over it", notRun: `${part.tayda}: the nut's across-flats or the washer's outer diameter is not recorded; missing: ${part.missing}` })
    } else {
      rows.push({ ...base, measured_mm: null, note: "", notRun: `${part.tayda} states no hole, cut-out or thread diameter; missing: ${part.missing}` })
    }
  }
  return rows
}

/** Check 4's measure for a face part: thread beyond the face with its mounting face on the face's inner surface, and the limit it is held to. */
export function threadReach(c: BaseCtx, model: string): { measured: number; thread: number; limit: Limit } | { missing: string } {
  const t = datumOf(model, "thread_len")
  const nut = datumOf(model, "nut_thk")
  const washer = datumOf(model, "washer_thk")
  if (typeof t !== "number") return t
  if (typeof nut !== "number") return nut
  if (typeof washer !== "number") return washer
  return {
    measured: r3(t - c.spec.floor_mm),
    thread: t,
    limit: { kind: "at least", value_mm: r3(nut + washer), valueSource: `nut ${nut} (${datumCite(model, "nut_thk")}) plus washer ${washer} (${datumCite(model, "washer_thk")})`, stack: ["a5165-general-0.0", `iso2768m:${t}`, `iso2768m:${nut}`, `iso2768m:${washer}`] },
  }
}

export function check4(c: Ctx): FitMeasurement[] {
  const rows: FitMeasurement[] = []
  const wall = c.spec.floor_mm
  for (const p of faceParts(c)) {
    if (panelAt(c, p.line) !== undefined) continue
    const base = { check: 4 as const, subject: `${p.ref} thread beyond the face (hole ${p.line})`, unit: "mm" as const, hole: p.line }
    const r = threadReach(c, p.model)
    if ("missing" in r) {
      rows.push({ ...base, measured_mm: null, note: "", notRun: r.missing })
      continue
    }
    rows.push({
      ...base,
      measured_mm: r.measured,
      note: `thread length ${r.thread} minus the face's ${wall} wall (A-5165 M), with the mounting face on the face's inner surface (check 6); lengths, not thread diameters, so ISO 2768-m applies where the datasheet states no tolerance`,
      limit: r.limit,
    })
  }
  for (const p of c.set.panel) {
    const part = PANEL_PARTS.find((x) => x.name === p.model)
    if (part === undefined) continue
    const t = panelDatum(part, "thread_len")
    rows.push({ check: 4, subject: `${p.role} thread beyond the wall (hole ${p.hole})`, measured_mm: null, unit: "mm", hole: p.hole, note: "", notRun: typeof t === "number" ? `${part.tayda} has no nut thickness recorded; missing: ${part.missing}` : t.notRun })
  }
  return rows
}

/**
 * Check 5. Where each jack's body front sits against its side wall's inner face is reported as a
 * finding row with no limit: the top controls are fixed first (owner, G352) and locate the board,
 * the jacks go in after, and no change to the side hole takes the gap up, so a fail stamped on the
 * hole would condemn a hole no edit can cure. Neutrik's 11.4 cut-out (smaller than the 12.5 hole)
 * means the nose enters the hole, and the ferrule screws onto the nose wherever the board puts it.
 * Thread engagement is judged in that state, at the board's face-part fit.
 */
export function check5(c: Ctx): FitMeasurement[] {
  const rows: FitMeasurement[] = []
  const nose = datumOf(JACK, "body_front_stub_len")
  const shank = datumOf(JACK, "ferrule_shank_len")
  const thread = datumOf(JACK, "nose_thread_len")
  const washer = datumOf(JACK, "washer_thk")
  if (typeof nose !== "number") throw new Error(nose.missing)
  if (typeof washer !== "number") throw new Error(washer.missing)
  const cut = datumOf(JACK, "hole_dia_recommended")
  if (typeof cut !== "number") throw new Error(cut.missing)
  for (const f of c.a.pose.fits) {
    const out = placeHole(c.spec, hole(c, f.hole)).outward
    const gap = (f.residual[0] - c.fit.t[0]) * Math.sign(out[0])
    const tilt = jackTilt(c, f.ref)
    const wallAlong = c.spec.wall_mm / Math.cos((tilt * Math.PI) / 180)
    // cavity width (A-5165 G 62.6, one decimal) and wall (N 2.2), the jack footprints' spacing, the jack's front-face and nose lengths
    const stackAlong = ["a5165-general-0.0", "a5165-general-0.0", "pcbway-hole-position", "iso2768m:10.35", `iso2768m:${nose}`]
    rows.push({
      check: 5,
      subject: `${f.ref} body front to the wall's inner face, where the jack sits (hole ${f.hole})`,
      measured_mm: r3(gap),
      unit: "mm",
      hole: f.hole,
      note: `FINDING on where the jack sits, not on the hole: hole ${f.hole} is context only, and no change to hole ${f.hole} (its size or its position) takes this gap up, which is set by the cavity's width against the board's jack-to-jack span. The top controls are fixed to the face first and locate the board (owner, docs/known-gaps.md G352; design spec docs/superpowers/specs/2026-12-20-soundsketch-enclosure-3d-design.md, "How the board sits"), so the jacks go in where the board puts them. At the face-part fit (board offset X ${r3(c.fit.t[0])} from the jack-centred pose) the body front is ${r3(gap)} short of the inner face, and every jack is about as far short on the opposite wall at the same time; the nose (Neutrik's cut-out ${cut} is smaller than the ${hole(c, f.hole).dia} hole) enters the hole as the ferrule is screwed on`,
      limit: null,
    })
    const noseGap = gap - nose
    const engagement = typeof shank === "number" ? shank - wallAlong - noseGap : null
    const stackEng = [...stackAlong, ...(typeof shank === "number" ? [`iso2768m:${shank}`] : [])]
    rows.push(missingRow({
      check: 5,
      subject: `${f.ref} ferrule thread engagement on the nose, tensioned (hole ${f.hole})`,
      measured_mm: engagement === null ? null : r3(engagement),
      unit: "mm",
      hole: f.hole,
      note: `ferrule shank ${typeof shank === "number" ? shank : "?"} minus the wall along the axis ${r3(wallAlong)} (${c.spec.wall_mm} at ${r3(tilt)} deg) minus the nose tip's gap to the inner face ${r3(noseGap)} (body-front gap ${r3(gap)} minus the ${nose} nose), with the ferrule head on the wall's outer face; this is the centred tensioned state, and since the two opposite gaps sum to a constant, drawing the board toward one wall lowers the engagement on the other; if Neutrik's ${washer} plates (${datumCite(JACK, "washer_thk")}) sit under the head, engagement is that much less (where they sit is not recorded)`,
      limit: typeof thread === "number"
        ? { kind: "at least", value_mm: thread, valueSource: `nose thread length (${datumCite(JACK, "nose_thread_len")})`, stack: stackEng }
        : { kind: "at least", value_mm: null, valueSource: "", valueMissing: thread.missing, stack: stackEng },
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

/** What every check reads: the assembly, its part set, the enclosure, the template, the board. */
export function context(a: Assembly, set: PartSet): BaseCtx {
  const pcb = readForkBoard()
  const spec = loadEnclosureSpec(defaultEnclosureSpecPath())
  const holes = parseTaydaTemplate(fs.readFileSync(a.template, "utf8"))
  const faceSeatZ = applyPose(a.pose, [0, 0, a.seats[a.faceSide]])[2]
  return { a, set, spec, holes, fps: readFootprints(pcb), boardThk: boardThickness(pcb), faceInnerZ: spec.outer[2] - spec.floor_mm, faceSeatZ }
}
