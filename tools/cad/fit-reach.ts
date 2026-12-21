/**
 * Fit checks 6-8 (spec, "What it checks"): lead reach of the face parts, the DC jack's room
 * behind its wall, and the lid's clearance to the parts on the board's lid side. See
 * fit-checks.ts for the shared geometry and the verdict rules in fit.ts.
 */
import { toBoard } from "./board.ts"
import { placeHole } from "./enclosure.ts"
import { type FitMeasurement, type Geometry, type Limit, type Probe } from "./fit.ts"
import { datumCite, datumOf, ENCLOSURE_BODY, faceParts, hole, JACK, LEADS_TRIMMED, missingRow, panelAt, r3, type BaseCtx, type Ctx, type Datum, type FacePart } from "./fit-checks.ts"
import { PANEL_PARTS, panelDatum } from "./panel-parts.ts"
import { modelOriginOnBoard, mul, placementFor } from "./place.ts"

const LID = "enclosure-lid"
const ENCLOSURE = new Set(["enclosure-body", LID])

/** How far a face part stands off the board when seated, and which pins must reach through it. */
function seated(model: string): { height: Datum; heightNote: string; pins: Datum; pinsName: string } {
  const mf = datumOf(model, "mounting_face_height")
  if (typeof mf === "number") return { height: mf, heightNote: `mounting face ${mf} above the seat (${datumCite(model, "mounting_face_height")})`, pins: datumOf(model, "lead_len"), pinsName: "lead_len" }
  const body = datumOf(model, "body_height")
  const epoxy = datumOf(model, "epoxy_thk")
  if (typeof body === "number" && typeof epoxy === "number") return { height: body + epoxy, heightNote: `bushing shoulder ${r3(body + epoxy)} above the seat (epoxy ${epoxy} + body ${body})`, pins: datumOf(model, "lug_len"), pinsName: "lug_len" }
  const len = datumOf(model, "body_len")
  return { height: len, heightNote: `lens tip ${typeof len === "number" ? len : "?"} above the seat`, pins: datumOf(model, "lead_len"), pinsName: "lead_len" }
}

function axisHeightTol(): string {
  const h = datumOf(JACK, "axis_height")
  if (typeof h !== "number") throw new Error(h.missing)
  return `iso2768m:${h}`
}

/**
 * How far a pot or toggle rises off the board to bear on the face's inner surface (build state);
 * null for a part held some other way (an LED in a bezel) or with an unknown height.
 */
export function riseOf(c: BaseCtx, model: string): number | null {
  if (typeof datumOf(model, "mounting_face_height") !== "number" && typeof datumOf(model, "body_height") !== "number") return null
  const s = seated(model)
  return typeof s.height === "number" ? c.faceInnerZ - (c.faceSeatZ + s.height) : null
}

/**
 * The build state's moves for the geometric pass: every board-borne body by the face-part fit's
 * offset; the pots and toggles further up (enclosure +Z, toward the face) by their rise.
 */
export function buildMoves(c: BaseCtx & { fit: Ctx["fit"] }, bodies: readonly string[]): Record<string, [number, number, number]> {
  const rises = new Map(faceParts(c).map((p) => [p.ref, riseOf(c, p.model)]))
  const moves: Record<string, [number, number, number]> = {}
  for (const b of bodies) {
    if (ENCLOSURE.has(b)) continue
    const r = rises.get(b)
    moves[b] = [c.fit.t[0], c.fit.t[1], r !== undefined && r !== null && r > 0 ? r : 0]
  }
  return moves
}

/**
 * The distance pairs the jack clearance rows need: every jack against every face part except
 * those modelled with uncut leads (their lead overlaps are check 1's PROPOSED rows, and their
 * modelled leads are not the built part).
 */
export function jackPairs(c: BaseCtx): [string, string][] {
  const parts = faceParts(c).filter((p) => !LEADS_TRIMMED.has(p.model)).map((p) => p.ref)
  return c.a.pose.fits.flatMap((f) => parts.map((p): [string, string] => [f.ref, p]))
}

/** The limit a jack-to-face-part clearance is held to: above zero with the board height, casting, jack pin and the part's own height stacked against it. */
export function jackClearanceLimit(c: BaseCtx, model: string): Limit {
  const pin = datumOf(JACK, "pin_len_below")
  if (typeof pin !== "number") throw new Error(pin.missing)
  // the part's height is the one its rise is taken from (riseOf: seated()); absent, it is MISSING, not zero
  const h = seated(model).height
  return {
    kind: "at least",
    value_mm: 0,
    valueSource: "a clearance",
    stack: ["a5165-general-0.0", "a5165-general-0.0", "tayda-drill-position-side", axisHeightTol(), `pcbway-board-thickness:${c.boardThk}`, "pcbway-hole-position", `iso2768m:${pin}`, ...datumTol(h)],
    stackMissing: datumGap(h, `${model}'s seated height, which sets its rise to the face`),
  }
}

/** The ISO 2768-m tolerance of a datum that is present; nothing for an absent one (datumGap names it). */
function datumTol(d: Datum): string[] {
  return typeof d === "number" ? [`iso2768m:${r3(d)}`] : []
}

/** An absent datum as a MISSING stack contributor, saying what it would have contributed. */
function datumGap(d: Datum, what: string): string[] {
  return typeof d === "number" ? [] : [`the tolerance of ${what}: ${d.missing}`]
}

/** Check 1 clearance rows: each jack to its nearest face part in the build state (pots and toggles raised). */
export function jackClearance(c: Ctx, g: Geometry): FitMeasurement[] {
  const pin = datumOf(JACK, "pin_len_below")
  if (typeof pin !== "number") throw new Error(pin.missing)
  return c.a.pose.fits.map((f) => {
    const near = g.distances.filter((d) => d.a === f.ref && d.b !== LID).sort((x, y) => x.mm - y.mm)[0]
    if (near === undefined) throw new Error(`no jack-to-face-part distance was measured for ${f.ref}`)
    const model = c.set.board[near.b]?.model
    if (model === undefined) throw new Error(`${f.ref}'s nearest face part ${near.b} is not a board entry of part set ${c.set.name}`)
    const r = riseOf(c, model)
    return {
      check: 1 as const,
      subject: `${f.ref} to the nearest face part (${near.b}), build state`,
      measured_mm: r3(near.mm),
      unit: "mm" as const,
      note: `least distance between the solids in the build state: ${near.b} ${r === null ? "seated (its rise is not known)" : `raised ${r3(r)} off the board to the face (check 6)`}, the board at the face-part fit; the jack's pins run ${pin} below its seating plane (${datumCite(JACK, "pin_len_below")}), through the board toward the face-side parts`,
      limit: jackClearanceLimit(c, model),
    }
  })
}

export function check6(c: Ctx): FitMeasurement[] {
  const rows: FitMeasurement[] = []
  for (const p of faceParts(c)) {
    const s = seated(p.model)
    const top = typeof s.height === "number" ? c.faceSeatZ + s.height : null
    const rise = top === null ? null : c.faceInnerZ - top
    const protrusion = rise !== null && typeof s.pins === "number" ? s.pins - c.boardThk - rise : null
    const minimum = datumOf(p.model, "min_pin_protrusion")
    const stack = ["a5165-general-0.0", "a5165-general-0.0", "tayda-drill-position-side", axisHeightTol(), `pcbway-board-thickness:${c.boardThk}`, ...(typeof s.height === "number" ? [`iso2768m:${r3(s.height)}`] : []), ...(typeof s.pins === "number" ? [`iso2768m:${s.pins}`] : [])]
    const panel = panelAt(c, p.line)
    const base: Omit<FitMeasurement, "notRun"> = {
      check: 6,
      subject: `${p.ref} pins through the board with the part on the face (hole ${p.line})`,
      measured_mm: protrusion === null ? null : r3(protrusion),
      unit: "mm",
      hole: p.line,
      note: `seated on the board (face-side seat Z ${r3(c.faceSeatZ)}), its ${s.heightNote} is ${rise === null ? "?" : r3(rise)} below the face's inner surface (Z ${r3(c.faceInnerZ)}); raised by that much, its ${s.pinsName} ${typeof s.pins === "number" ? s.pins : "?"} passes the ${c.boardThk} board by the measured amount${rise !== null && rise < 0 ? "; NEGATIVE: seated, the part already reaches into the face" : ""}`,
      limit: typeof minimum === "number"
        ? { kind: "at least", value_mm: minimum, valueSource: datumCite(p.model, "min_pin_protrusion"), stack }
        : { kind: "at least", value_mm: null, valueSource: "", valueMissing: `${minimum.missing}; a standard's minimum (for example IPC J-STD-001) would also settle it if the owner adopts one`, stack },
    }
    const absent = [s.height, s.pins].find((d) => typeof d !== "number")
    if (panel !== undefined) {
      rows.push({ ...base, notRun: `hole ${p.line} holds ${panel.part.tayda} (${panel.role}); where it holds the LED is not known, so how far the LED must rise is not known; missing: ${panel.part.missing}` })
    } else rows.push(absent === undefined ? base : missingRow(base, absent))
    if (s.pinsName === "lead_len" && typeof datumOf(p.model, "axis_to_terminal_row") === "number") rows.push(pinsToPads(c, p))
  }
  return rows
}

/**
 * Where a part seated by its pins under an owner decision (placement `onPads`, G353) puts its
 * face hole: the template hole carried by the displacement of the part's axis from the axis its
 * footprint draws, through the board's pose into face A's template frame. The template was laid
 * out on the footprint's axis, so the hole moves exactly as far as the axis does. null for a part
 * placed on its footprint's own axis.
 */
export function onPadsHole(c: BaseCtx, p: ReturnType<typeof faceParts>[number]): { x: number; y: number; cite: string } | null {
  const pl = placementFor(p.model, p.fp.footprint, p.ref)
  if (pl.onPads === undefined) return null
  assertOnPads(p)
  const at = modelOriginOnBoard(p.fp, pl.transform)
  const drawn = modelOriginOnBoard(p.fp, pl.onPads.footprintAxis)
  const v = mul(c.a.pose.rotation, [at[0] - drawn[0], at[1] - drawn[1], 0])
  const face = c.spec.sides["A"]
  const h = hole(c, p.line)
  const x = r3(h.x + v[0] * face.xAxis[0] + v[1] * face.xAxis[1] + v[2] * face.xAxis[2])
  const y = r3(h.y + v[0] * face.yAxis[0] + v[1] * face.yAxis[1] + v[2] * face.yAxis[2])
  return { x, y, cite: `owner decision ${pl.onPads.decision} (the pot seated by its pins on its pads, per its datasheet): hole ${p.line} carried with the shaft, ${r3(Math.hypot(v[0], v[1]))} from where the footprint draws it` }
}

/**
 * The hole position each part seated by its pins asks for, carried on the row that its shaft off
 * the template's hole fails: its bushing against the hole's wall (check 1). Nothing is proposed
 * where that row does not exist; the drill proposal moves a hole only through its re-run rules.
 */
export function proposeOnPads(c: BaseCtx, rows: readonly FitMeasurement[]): FitMeasurement[] {
  const parts = new Map(faceParts(c).map((p) => [p.ref, p]))
  return rows.map((r) => {
    const o = r.overlap
    if (r.check !== 1 || o === undefined) return r
    const ref = o.a === ENCLOSURE_BODY ? o.b : o.b === ENCLOSURE_BODY ? o.a : undefined
    const p = ref === undefined ? undefined : parts.get(ref)
    const at = p === undefined || p.missed ? null : onPadsHole(c, p)
    return at === null ? r : { ...r, proposeAt: at }
  })
}

/**
 * How a board body follows the board's height off the face: "raised" for a face part lifted to
 * the face's inner surface in the build state (its rise is face Z minus seat Z minus its height,
 * so it moves against the board when the board's height changes), "seated" for everything that
 * stays where the board puts it (the board, a module on its sockets, a jack, an LED in a bezel).
 */
function zRule(c: BaseCtx, name: string): "seated" | "raised" {
  if (name === "pcb" || c.set.stacked.some((s) => s.name === name)) return "seated"
  const e = c.set.board[name]
  if (e === undefined) throw new Error(`body "${name}" is neither the board, a stacked module nor a board entry of part set ${c.set.name}; say how it follows the board's height (tools/cad/fit-reach.ts zRule)`)
  return faceParts(c).some((p) => p.ref === name) && riseOf(c, e.model) !== null ? "raised" : "seated"
}

/**
 * Which drill lines a row between two board bodies bears on (owner, 2026-12-20: *"why would
 * moving the mounting holes for the pots have any effect on the pots' geometry on the board?"*).
 * In the board's plane every board body is placed by its pads, so no face hole moves one against
 * another. Along the face axis the side holes the jacks are fitted to set the board's height
 * (boardPose), and with it how far each raised part rises: so a row between a raised part and a
 * seated one bears on those side-hole lines, and on them only; a row between two bodies that
 * follow the height alike is a board finding, which no line's position or size can change.
 */
export function boardRows(c: BaseCtx, rows: readonly FitMeasurement[]): FitMeasurement[] {
  const side = [...new Set(c.a.pose.fits.map((f) => f.hole))].sort((a, b) => a - b)
  return rows.map((r) => {
    if (r.check !== 1) return r
    const jack = /^(\S+) to the nearest face part \((\S+)\)/.exec(r.subject)
    const pair = r.overlap !== undefined ? [r.overlap.a, r.overlap.b] : jack !== null ? [jack[1] ?? "", jack[2] ?? ""] : null
    if (pair === null || pair.some((n) => ENCLOSURE.has(n))) return r
    const [a, b] = pair.map((n) => zRule(c, n))
    if (a === b) return { ...r, boardFinding: `${pair.join(" and ")} both ${a === "raised" ? "rise to the face by the same rule" : "stay where the board puts them"}, and each is placed on the board by its pads; no hole's position or size moves either against the other` }
    return { ...r, holes: side, note: `${r.note}; bears on the side-hole lines ${side.join(", ")} only: they set the board's height off the face and so how far the raised part rises against the seated one; no face hole moves either against the other` }
  })
}

type PinPart = Pick<FacePart, "ref" | "model" | "fp">

/**
 * A pinned part's pins, `axis_to_terminal_row` from its axis (datasheet), against its footprint's
 * drilled pads as the part is placed (place.ts): the pad row's distance from the axis, the worst
 * pin's miss of its pad centre, and the smallest pad drill. Read from the footprint every run.
 */
export function pinMiss(p: PinPart): { row: number; len: number; miss: number; drill: number } {
  const row = datumOf(p.model, "axis_to_terminal_row")
  if (typeof row !== "number") throw new Error(`${p.model} has no datum "axis_to_terminal_row"`)
  const axis = modelOriginOnBoard(p.fp, placementFor(p.model, p.fp.footprint, p.ref).transform)
  const pads = p.fp.pads.flatMap((x) => {
    if (x.drill === undefined) return []
    const [bx, by] = toBoard(p.fp, x.x, x.y)
    return [{ xy: [bx, -by] as const, drill: x.drill }]
  })
  if (pads.length === 0) throw new Error(`${p.ref}: the footprint has no drilled pads to check the pins against`)
  const cx = pads.reduce((s, x) => s + x.xy[0], 0) / pads.length
  const cy = pads.reduce((s, x) => s + x.xy[1], 0) / pads.length
  const len = Math.hypot(cx - axis[0], cy - axis[1])
  const u = [(cx - axis[0]) / len, (cy - axis[1]) / len]
  const miss = Math.max(...pads.map((x) => Math.abs((x.xy[0] - axis[0]) * (u[0] ?? 0) + (x.xy[1] - axis[1]) * (u[1] ?? 0) - row)))
  return { row, len, miss, drill: Math.min(...pads.map((x) => x.drill)) }
}

/**
 * A part placed by its pins (`onPads`) must have them in its pads on the footprint as it stands:
 * the placement's offset is a number written in place.ts, so a footprint edited under the same
 * name would otherwise move its hole by a stale offset.
 */
export function assertOnPads(p: PinPart): void {
  const m = pinMiss(p)
  if (m.miss > 1e-6) throw new Error(`${p.ref}: placed by its pins (G353, tools/cad/place.ts), but on footprint ${p.fp.footprint} its pins are ${r3(m.miss)} off their pads (pad row ${r3(m.len)} from the axis, the datasheet's ${m.row}); the footprint's pads are not where the placement's offset assumes, so recompute the offset from them`)
}

/** The pot's pins against the footprint's pads (pinMiss). */
function pinsToPads(c: Ctx, p: FacePart): FitMeasurement {
  const { row, len, miss, drill } = pinMiss(p)
  return {
    check: 6,
    subject: `${p.ref} pins to pads`,
    measured_mm: r3(miss),
    unit: "mm",
    boardFinding: `${p.ref}'s pins against its own footprint's pads: the part and the board alone, which no hole changes`,
    note: `the pins are ${row} from the shaft (${datumCite(p.model, "axis_to_terminal_row")}); the pad row is ${r3(len)} from the shaft as the part is placed (tools/cad/place.ts), so each pin is ${r3(miss)} off its pad centre`,
    limit: { kind: "at most", value_mm: r3(drill / 2), valueSource: `pad drill radius (${drill} drill, fork board): a necessary condition, the pin's centre line inside its hole`, stack: ["pcbway-hole-position", "pcbway-hole-size-pth", `iso2768m:${row}`] },
  }
}

function dcJacks(c: Ctx): { line: number; role: string; part: (typeof PANEL_PARTS)[number] }[] {
  return c.set.panel.filter((p) => p.model.startsWith("dc-jack")).map((p) => {
    const at = panelAt(c, p.hole)
    if (at === undefined) throw new Error(`panel hole ${p.hole}: ${p.model} is not a datum-only panel part`)
    return { line: p.hole, ...at }
  })
}

/** The probes check 7 needs: a cylinder of the DC jack's cut-out, inward from its wall along the hole axis. */
export function probes(c: Ctx): Probe[] {
  return dcJacks(c).map((j) => {
    const h = placeHole(c.spec, hole(c, j.line))
    const cut = panelDatum(j.part, "cutout_needed")
    const radius = (typeof cut === "number" ? cut : h.dia) / 2
    const origin = h.origin.map((v, i) => v - (h.outward[i] ?? 0) * c.spec.wall_mm)
    return { name: `dc@${j.line}`, origin, dir: h.outward.map((v) => -v), radius, length: c.spec.outer[1], exclude: [...ENCLOSURE] }
  })
}

export function check7(c: Ctx, g: Geometry): FitMeasurement[] {
  return dcJacks(c).map((j) => {
    const probe = g.probes.find((p) => p.name === `dc@${j.line}`)
    if (probe === undefined) throw new Error(`no probe was measured for the DC jack at hole ${j.line}`)
    const first = probe.hits[0]
    const body = panelDatum(j.part, "body_len")
    const cut = panelDatum(j.part, "cutout_needed")
    return {
      check: 7 as const,
      subject: `${j.role}: free depth behind hole ${j.line}`,
      measured_mm: first === undefined ? r3(c.spec.outer[1]) : r3(first.depth),
      unit: "mm" as const,
      hole: j.line,
      note: `a cylinder of radius ${typeof cut === "number" ? cut / 2 : "the hole's"} from the wall's inner face along the hole axis meets ${first === undefined ? "nothing" : `${first.body} first`}${probe.hits.length > 1 ? ` (then ${probe.hits.slice(1, 4).map((h) => `${h.body} ${r3(h.depth)}`).join(", ")})` : ""}; the jack's body and lugs must fit in that depth, and lugs wider than the cut-out are not covered by this probe`,
      limit: typeof body === "number"
        ? { kind: "at least", value_mm: body, valueSource: `${j.part.tayda} body length`, stack: ["tayda-drill-position-side", "a5165-general-0", "pcbway-outline"] }
        : { kind: "at least", value_mm: null, valueSource: "", valueMissing: body.notRun, stack: ["tayda-drill-position-side", "a5165-general-0", "pcbway-outline"] },
    }
  })
}

/** The distance pairs check 8 needs: every non-enclosure body to the lid. */
export function lidPairs(g: { bodies: readonly string[] }): [string, string][] {
  return g.bodies.filter((b) => !ENCLOSURE.has(b)).map((b) => [b, LID])
}

export function check8(c: Ctx, g: Geometry): FitMeasurement[] {
  const lid = g.distances.filter((d) => d.b === LID)
  const base = ["a5165-general-0.0", "a5165-general-0", "tayda-drill-position-side", axisHeightTol(), `pcbway-board-thickness:${c.boardThk}`]
  const rows: FitMeasurement[] = []
  const stackedNames = new Set(c.set.stacked.map((s) => s.name))
  for (const s of c.set.stacked) {
    const d = lid.find((x) => x.a === s.name)
    if (d === undefined) throw new Error(`no lid distance was measured for ${s.name}`)
    const socketRef = s.on[0]
    const socket = socketRef === undefined ? undefined : c.set.board[socketRef]?.model
    if (socket === undefined) throw new Error(`stacked ${s.name} names no socket that is a board entry of part set ${c.set.name}`)
    const ins = datumOf(socket, "insulator_height")
    const pins = datumOf(s.model, "pin_len_below")
    rows.push({
      check: 8,
      subject: `${s.name} to the lid's inner face`,
      measured_mm: r3(d.mm),
      unit: "mm",
      note: `least distance between the solids; the module's header strip is not modelled (its thickness is not stated), so it may sit higher off its sockets than modelled, i.e. nearer the lid`,
      limit: {
        kind: "at least",
        value_mm: 0,
        valueSource: "a clearance",
        stack: [...base, ...datumTol(ins), ...datumTol(pins)],
        stackMissing: [...datumGap(ins, `${socketRef}'s insulator height`), ...datumGap(pins, `${s.name}'s pin length below its body`)],
      },
    })
  }
  // the nearest other body, and every other body that touches or enters the lid (distance 0): none
  // is dropped, except a body modelled with uncut leads, which is listed in a note: its lead
  // overlaps with the lid are check 1's PROPOSED rows (R20) and its modelled leads are not the built part
  const uncut = lid.filter((x) => LEADS_TRIMMED.has(c.set.board[x.a]?.model ?? ""))
  const others = lid.filter((x) => !stackedNames.has(x.a) && !uncut.includes(x)).sort((x, y) => x.mm - y.mm)
  const nearest = others[0]
  for (const d of others.filter((x) => x === nearest || x.mm === 0)) {
    const trimmed = uncut.length > 0 ? `; not counted here: ${uncut.map((u) => `${u.a} (${r3(u.mm)}, uncut leads, trimmed at assembly)`).join(", ")}` : ""
    rows.push({
      check: 8,
      subject: `${d === nearest ? "nearest other body" : "other body"} (${d.a}) to the lid's inner face`,
      measured_mm: r3(d.mm),
      unit: "mm",
      note: `least distance between the solids in the build state${d.mm === 0 ? "; 0: it touches or enters the lid (check 1 lists the overlap)" : ""}${trimmed}`,
      limit: { kind: "at least", value_mm: 0, valueSource: "a clearance", stack: base },
    })
  }
  return rows
}
