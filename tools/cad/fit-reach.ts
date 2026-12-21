/**
 * Fit checks 6-8 (spec, "What it checks"): lead reach of the face parts, the DC jack's room
 * behind its wall, and the lid's clearance to the parts on the board's lid side. See
 * fit-checks.ts for the shared geometry and the verdict rules in fit.ts.
 */
import { toBoard } from "./board.ts"
import { placeHole } from "./enclosure.ts"
import { type FitMeasurement, type Geometry, type Probe } from "./fit.ts"
import { datumCite, datumOf, faceParts, hole, missingRow, panelAt, r3, type Ctx, type Datum } from "./fit-checks.ts"
import { PANEL_PARTS, panelDatum } from "./panel-parts.ts"
import { modelOriginOnBoard, placementFor } from "./place.ts"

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
  const h = datumOf("neutrik-nmj6hcd2", "axis_height")
  if (typeof h !== "number") throw new Error(h.missing)
  return `iso2768m:${h}`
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

/** Finding F1: the pot's pins, axis_to_terminal_row from the shaft (datasheet), against the footprint's pads. */
function pinsToPads(c: Ctx, p: ReturnType<typeof faceParts>[number]): FitMeasurement {
  const row = datumOf(p.model, "axis_to_terminal_row")
  if (typeof row !== "number") throw new Error(row.missing)
  const axis = modelOriginOnBoard(p.fp, placementFor(p.model, p.fp.footprint, p.ref).transform)
  const pads = p.fp.pads.filter((x) => x.drill !== undefined).map((x) => {
    const [bx, by] = toBoard(p.fp, x.x, x.y)
    return { n: x.number, xy: [bx, -by] as const, drill: x.drill ?? NaN }
  })
  if (pads.length === 0) throw new Error(`${p.ref}: the footprint has no drilled pads to check the pins against`)
  const cx = pads.reduce((s, x) => s + x.xy[0], 0) / pads.length
  const cy = pads.reduce((s, x) => s + x.xy[1], 0) / pads.length
  const len = Math.hypot(cx - axis[0], cy - axis[1])
  const u = [(cx - axis[0]) / len, (cy - axis[1]) / len]
  const misses = pads.map((x) => Math.abs((x.xy[0] - axis[0]) * (u[0] ?? 0) + (x.xy[1] - axis[1]) * (u[1] ?? 0) - row))
  const miss = Math.max(...misses)
  const drill = Math.min(...pads.map((x) => x.drill))
  return {
    check: 6,
    subject: `${p.ref} pins to pads (finding F1)`,
    measured_mm: r3(miss),
    unit: "mm",
    hole: p.line,
    note: `the pins are ${row} from the shaft (${datumCite(p.model, "axis_to_terminal_row")}); the footprint's pad row is ${r3(len)} from the shaft, so with the shaft on its hole each pin is ${r3(miss)} off its pad centre`,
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
    const socket = c.set.board[s.on[0] ?? ""]?.model ?? ""
    const ins = datumOf(socket, "insulator_height")
    const pins = datumOf(s.model, "pin_len_below")
    rows.push({
      check: 8,
      subject: `${s.name} to the lid's inner face`,
      measured_mm: r3(d.mm),
      unit: "mm",
      note: `least distance between the solids; the module's header strip is not modelled (its thickness is not stated), so it may sit higher off its sockets than modelled, i.e. nearer the lid`,
      limit: { kind: "at least", value_mm: 0, valueSource: "a clearance", stack: [...base, ...(typeof ins === "number" ? [`iso2768m:${ins}`] : []), ...(typeof pins === "number" ? [`iso2768m:${pins}`] : [])] },
    })
  }
  const others = lid.filter((x) => !stackedNames.has(x.a)).sort((x, y) => x.mm - y.mm)
  const touching = others.filter((x) => x.mm === 0).map((x) => x.a)
  const nearest = others.find((x) => x.mm > 0)
  if (nearest !== undefined) {
    rows.push({
      check: 8,
      subject: `nearest other body (${nearest.a}) to the lid's inner face`,
      measured_mm: r3(nearest.mm),
      unit: "mm",
      note: touching.length > 0 ? `${touching.join(", ")} touch or enter the lid (check 1 lists the overlaps); this is the nearest body that does not` : "least distance between the solids",
      limit: { kind: "at least", value_mm: 0, valueSource: "a clearance", stack: base },
    })
  }
  return rows
}
