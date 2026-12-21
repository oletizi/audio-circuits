/**
 * Fit checks 6-8 (spec, "What it checks"): the LEDs' lead reach and the pots' pins to their pads
 * (the pots' and toggles' mounting heights are fit-modes.ts), the DC jack's room behind its wall,
 * and the lid's clearance to the parts on the board's lid side; the LEDs' clearance to the jacks;
 * which drill lines a row between two board bodies bears on. Every row here is measured with every
 * part seated on the board (owner, docs/known-gaps.md G355). See fit-checks.ts for the shared
 * geometry and the verdict rules in fit.ts. Rows whose value moves with the board's height carry
 * the jacks' radial float as a missing contributor (fit-height.ts).
 */
import { toBoard } from "./board.ts"
import { placeHole } from "./enclosure.ts"
import type { FitMeasurement } from "./fit.ts"
import type { Geometry, Probe } from "./fit-geometry.ts"
import { heightStack } from "./fit-height.ts"
import { datumCite, datumOf, ENCLOSURE_BODY, faceParts, hole, JACK, LEADS_TRIMMED, missingRow, panelAt, r3, type BaseCtx, type Ctx, type Datum, type FacePart } from "./fit-checks.ts"
import { PANEL_PARTS, panelDatum } from "./panel-parts.ts"
import { modelOriginOnBoard, mul, placementFor } from "./place.ts"

const LID = "enclosure-lid"
const ENCLOSURE = new Set(["enclosure-body", LID])

function axisHeightTol(): string {
  const h = datumOf(JACK, "axis_height")
  if (typeof h !== "number") throw new Error(h.missing)
  return `iso2768m:${h}`
}

/** An absent datum as a MISSING stack contributor, saying what it would have contributed. */
function datumGap(d: Datum, what: string): string[] {
  return typeof d === "number" ? [] : [`the tolerance of ${what}: ${d.missing}`]
}

/** The ISO 2768-m tolerance of a datum that is present; nothing for an absent one (datumGap names it). */
function datumTol(d: Datum): string[] {
  return typeof d === "number" ? [`iso2768m:${r3(d)}`] : []
}

/**
 * Check 1 rows for the LEDs, which sit seated on the board in their bezels: each LED to the nearest
 * jack it does not touch, seated. An LED whose modelled leads enter a jack has that overlap as its
 * own check-1 row, and the room under the jack's body over its pads as a row (fit-board.ts); the
 * modelled leads are uncut, which is not the built part, and is said so.
 */
export function ledJackClearance(c: Ctx, g: Geometry): FitMeasurement[] {
  const pin = datumOf(JACK, "pin_len_below")
  if (typeof pin !== "number") throw new Error(pin.missing)
  const leds = faceParts(c).filter((p) => panelAt(c, p.line) !== undefined)
  const jacks = new Set(c.a.pose.fits.map((f) => f.ref))
  return leds.flatMap((p) => {
    const touching = new Set(g.overlaps.flatMap((o) => (o.a === p.ref ? [o.b] : o.b === p.ref ? [o.a] : [])))
    const near = g.distances.filter((d) => d.b === p.ref && jacks.has(d.a) && !touching.has(d.a)).sort((x, y) => x.mm - y.mm)[0]
    if (near === undefined) return []
    const len = datumOf(p.model, "body_len")
    return [{
      check: 1 as const,
      subject: `${p.ref} to the nearest jack it does not touch (${near.a}), seated`,
      measured_mm: r3(near.mm),
      unit: "mm" as const,
      note: `least distance between the solids, both seated on the board; ${p.ref} is modelled with its uncut leads (lead_len), which run past the board${touching.size > 0 ? `; it touches ${[...touching].join(", ")}, which its own check-1 rows report` : ""}`,
      limit: { kind: "at least" as const, value_mm: 0, valueSource: "a clearance", stack: [`pcbway-board-thickness:${c.boardThk}`, "pcbway-hole-position", `iso2768m:${pin}`, ...datumTol(len)], stackMissing: datumGap(len, `${p.ref}'s body length`) },
      boardFinding: `${p.ref} and ${near.a} are both placed on the board by their pads; no hole's position or size moves either against the other`,
    }]
  })
}

/** Check 6 for an LED held in a bezel (where the bezel holds it is not known), and each pot's pins against its pads. The pots' and toggles' mounting heights are fit-modes.ts. */
export function check6(c: Ctx): FitMeasurement[] {
  const rows: FitMeasurement[] = []
  for (const p of faceParts(c)) {
    const panel = panelAt(c, p.line)
    if (panel !== undefined) {
      rows.push({ check: 6, subject: `${p.ref} pins through the board in its bezel (hole ${p.line})`, measured_mm: null, unit: "mm", hole: p.line, note: `seated on the board (face-side seat Z ${r3(c.faceSeatZ)})`, notRun: `hole ${p.line} holds ${panel.part.tayda} (${panel.role}); where it holds the LED is not known, so how far the LED must rise is not known; missing: ${panel.part.missing}` })
    }
    if (panel === undefined && typeof datumOf(p.model, "axis_to_terminal_row") === "number") rows.push(pinsToPads(c, p))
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
 * Which drill lines a row between two board bodies bears on (owner, 2026-12-20: *"why would
 * moving the mounting holes for the pots have any effect on the pots' geometry on the board?"*).
 * Every base row is measured with every part seated on the board (G355: nothing is lifted to meet
 * the face), and each is placed on the board by its pads, so no hole's position or size moves one
 * against another: a check-1 row between two board bodies is a board finding. The controls' rows
 * at a lifted height are mode rows (fit-modes.ts), judged under their control's mounting row.
 */
export function boardRows(c: BaseCtx, rows: readonly FitMeasurement[]): FitMeasurement[] {
  return rows.map((r) => {
    if (r.check !== 1 || r.mode !== undefined || r.overlap === undefined) return r
    const pair = [r.overlap.a, r.overlap.b]
    if (pair.some((n) => ENCLOSURE.has(n))) return r
    for (const n of pair) {
      if (n !== "pcb" && c.set.board[n] === undefined && !c.set.stacked.some((s) => s.name === n)) throw new Error(`body "${n}" is neither the board, a stacked module nor a board entry of part set ${c.set.name}; say how it sits on the board (tools/cad/fit-reach.ts boardRows)`)
    }
    return { ...r, boardFinding: `${pair.join(" and ")} both sit on the board, each placed by its pads; no hole's position or size moves either against the other` }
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
        ? { kind: "at least", value_mm: body, valueSource: `${j.part.tayda} body length`, stack: ["tayda-drill-position-side", "a5165-general-0", "pcbway-outline"], stackMissing: heightStack(c, "inner", "lid").missing }
        : { kind: "at least", value_mm: null, valueSource: "", valueMissing: body.notRun, stack: ["tayda-drill-position-side", "a5165-general-0", "pcbway-outline"], stackMissing: heightStack(c, "inner", "lid").missing },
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
        stackMissing: [...datumGap(ins, `${socketRef}'s insulator height`), ...datumGap(pins, `${s.name}'s pin length below its body`), ...heightStack(c, "inner", "lid").missing],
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
      note: `least distance between the solids, every part seated on the board${d.mm === 0 ? "; 0: it touches or enters the lid (check 1 lists the overlap)" : ""}${trimmed}`,
      limit: { kind: "at least", value_mm: 0, valueSource: "a clearance", stack: base, stackMissing: heightStack(c, "inner", "lid").missing },
    })
  }
  return rows
}
