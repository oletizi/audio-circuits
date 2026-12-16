/**
 * The h7 Seed stack panel's arranger (plan 3 Task 5, decision 7): a deterministic program, not a search loop. It reads only
 * the owner-approved inputs (refused if any differs from APPROVAL.md), places each zone's positions in the intent's order
 * on the rules' grid, and holds every candidate to `checkPanel`. Widths are tried from the intent's starting width up to
 * the approved maximum; the first width with no finding is the outcome, and each narrower width carries its named refusal.
 * If none places, the outcome is "none-found" with every width tried: no rule is relaxed.
 *
 * HOW A ZONE IS FILLED (controller rulings, recorded in docs/h7-seed-stack/decisions.md, "Panel arrangement"):
 * - every item at rotation 0, the footprint's own orientation;
 * - along a line (a row zone's x, a grid zone's columns and rows), the items' front envelopes are spread with equal free
 *   space between them and at both ends of the zone; in a grid zone whose spacing must be even, every column (and row)
 *   takes the widest item's size so the pitch is one figure;
 * - across a line (a row zone's y), the row sits at the middle of the band where every item's front stays in the zone and
 *   its body and footprint stay inside the rail aperture;
 * - every centre is snapped to the grid, a pitch before its centres so even stays even.
 *
 *   bun tools/stack/panel-arrange.ts           prints the outcome
 *   bun tools/stack/panel-arrange.ts --write   also writes circuits/h7-seed-stack/panel/arrangement.ts
 */
import fs from "node:fs"
import path from "node:path"
import { PROJECT_FOOTPRINT_LIBRARIES } from "../../circuits/h7-seed-stack/footprint-library.ts"
import { PANEL_CASE } from "../../circuits/h7-seed-stack/panel/case.ts"
import { axisToFootprintPose, extent, placeShape, rotate } from "../../circuits/h7-seed-stack/panel/geometry.ts"
import type { PlacedShape, Point } from "../../circuits/h7-seed-stack/panel/geometry.ts"
import { PANEL_INVENTORY } from "../../circuits/h7-seed-stack/panel/inventory.ts"
import type { PanelItem, PanelPosition } from "../../circuits/h7-seed-stack/panel/inventory.ts"
import { PANEL_PART_FRONTS, drillFor } from "../../circuits/h7-seed-stack/panel/part-fronts.ts"
import type { PartFront } from "../../circuits/h7-seed-stack/panel/part-fronts.ts"
import { footprintFilePath } from "../../lib/kicad/footprint-pads.ts"
import { defaultFootprintDir, defaultKicadCli } from "../../lib/kicad/install.ts"
import { requireApprovedInputs } from "./panel-approval.ts"
import { checkPanel, footprintCourtyards, zoneRect } from "./panel-check.ts"
import type { Arrangement, ArrangedPosition, Courtyards, PanelFinding } from "./panel-check.ts"
import { loadIntent, loadRules } from "./panel-rules.ts"
import type { PanelIntent, PanelRules, PanelZone } from "./panel-rules.ts"

type Case = typeof PANEL_CASE

export interface Refusal {
  readonly hp: number
  readonly rule: string
  readonly zone?: string
  readonly positions: readonly string[]
  readonly detail: string
  /** How many findings the width had in all; the first is named. */
  readonly findings: number
}

export type ArrangeOutcome =
  | { readonly kind: "placed"; readonly hp: number; readonly arrangement: Arrangement; readonly refusedBelow: readonly Refusal[]; readonly notices: readonly string[] }
  | { readonly kind: "none-found"; readonly tried: readonly Refusal[] }

export interface ArrangeInputs {
  readonly rules: PanelRules
  readonly intent: PanelIntent
  readonly inventory: readonly PanelPosition[]
  readonly fronts: Readonly<Record<string, PartFront>>
  readonly panelCase: Case
  readonly courtyards: Courtyards
}

interface Box {
  readonly minX: number
  readonly maxX: number
  readonly minY: number
  readonly maxY: number
}

const union = (boxes: readonly Box[]): Box => ({
  minX: Math.min(...boxes.map((b) => b.minX)),
  maxX: Math.max(...boxes.map((b) => b.maxX)),
  minY: Math.min(...boxes.map((b) => b.minY)),
  maxY: Math.max(...boxes.map((b) => b.maxY)),
})

/** An item's front and back extents about its centre at rotation 0, over both fits at a control position. */
function itemBoxes(p: PanelPosition, inp: ArrangeInputs): { readonly front: Box; readonly back: Box } {
  const items: PanelItem[] = p.kind === "fixed" ? [p.item] : Object.values(p.fits)
  const origin = { x: 0, y: 0 }
  const fronts: PlacedShape[] = []
  const backs: PlacedShape[] = []
  for (const item of items) {
    const part = inp.fronts[item.mpn]
    if (part === undefined) throw new Error(`panel-arrange: no part front for ${item.mpn}`)
    fronts.push(...part.openings.map((o) => placeShape({ kind: "circle", at: o.at, d: drillFor(o) }, origin, 0)), ...part.front.map((f) => placeShape(f.shape, origin, 0)))
    backs.push(...part.back.map((f) => placeShape(f.shape, origin, 0)))
    if (item.kind === "direct" && part.axis !== undefined) {
      const poly = inp.courtyards[item.footprint]
      if (poly === undefined) throw new Error(`panel-arrange: no courtyard for ${item.footprint}`)
      const pose = axisToFootprintPose(part.axis.at, origin, 0)
      backs.push({ kind: "polygon", points: poly.map((q) => ({ x: pose.at.x + rotate(q, 0).x, y: pose.at.y + rotate(q, 0).y })) })
    }
  }
  return { front: union(fronts.map(extent)), back: union(backs.map(extent)) }
}

const snap = (v: number, grid: number): number => Math.round(v / grid) * grid

/** A centre snapped to the grid, moved one step inward when the snap would carry its extents [lo, hi] out of [a, b]. */
function snapInside(c: number, lo: number, hi: number, a: number, b: number, grid: number): number {
  let v = snap(c, grid)
  if (v + lo < a - 1e-9) v += grid
  if (v + hi > b + 1e-9) v -= grid
  return v
}
const tidy = (v: number): number => Math.round(v * 1e6) / 1e6

/** Centres along one axis for items of extents [lo_i, hi_i] about their centres, spread with equal free space in [a, b]. */
function spread(lo: readonly number[], hi: readonly number[], a: number, b: number, grid: number, even: boolean): number[] | string {
  const n = lo.length
  if (even) {
    const size = Math.max(...hi.map((h, i) => h - (lo[i] ?? 0)))
    const free = b - a - n * size
    if (free < 0) return `the zone is ${tidy(b - a)} long and its ${n} items need ${tidy(n * size)} at an even pitch`
    const pitch = snap(size + free / (n + 1), grid)
    const first = snap(a + (b - a - (n - 1) * pitch) / 2, grid)
    // Each item's centre sits so that its own extents are centred on its slot.
    return lo.map((l, i) => tidy(first + i * pitch - (l + (hi[i] ?? 0)) / 2))
  }
  const sizes = hi.map((h, i) => h - (lo[i] ?? 0))
  const free = b - a - sizes.reduce((s, v) => s + v, 0)
  if (free < 0) return `the zone is ${tidy(b - a)} long and its ${n} items need ${tidy(sizes.reduce((s, v) => s + v, 0))}`
  const gap = free / (n + 1)
  const out: number[] = []
  let edge = a
  for (let i = 0; i < n; i++) {
    edge += gap
    const l = lo[i] ?? 0
    const h = hi[i] ?? 0
    const c = snapInside(edge - l, l, h, a, b, grid)
    if (c + l < a - 1e-9 || c + h > b + 1e-9) return `item ${i + 1} fits the zone's ${tidy(b - a)} by ${tidy(free)}, and no point on the ${grid} grid keeps it inside`
    out.push(tidy(c))
    edge += sizes[i] ?? 0
  }
  return out
}

/** The band a row's centre line may take: every item's front in the zone, every body and footprint in the aperture. */
function band(boxes: ReadonlyArray<{ front: Box; back: Box }>, rect: Box, apTop: number, apBottom: number): readonly [number, number] {
  const lo = Math.max(...boxes.map((b) => Math.max(rect.minY - b.front.minY, apTop - b.back.minY)))
  const hi = Math.min(...boxes.map((b) => Math.min(rect.maxY - b.front.maxY, apBottom - b.back.maxY)))
  return [lo, hi]
}

function fillZone(zone: PanelZone, width: number, inp: ArrangeInputs): Map<string, Point> | string {
  const { rules, panelCase } = inp
  const grid = rules.grid.value
  const rect = zoneRect(zone, width, rules)
  const height = panelCase.height.value
  const apTop = (height - panelCase.railAperture.value) / 2 + rules.apertureMargin.value
  const apBottom = (height + panelCase.railAperture.value) / 2 - rules.apertureMargin.value
  const positions = zone.positions.map((id) => {
    const p = inp.inventory.find((q) => q.id === id)
    if (p === undefined) throw new Error(`panel-arrange: zone ${zone.id} names ${id}, which is not in the inventory`)
    return { id, boxes: itemBoxes(p, inp) }
  })
  const columns = zone.layout === "row" ? positions.length : (zone.columns ?? positions.length)
  const rows: Array<typeof positions> = []
  positions.forEach((p, k) => {
    const r = Math.floor(k / columns)
    rows[r] = [...(rows[r] ?? []), p]
  })
  const even = zone.layout === "grid" && zone.even === true
  const out = new Map<string, Point>()

  // Columns: x from the items in each column (a row zone is one row of n columns).
  const colLo: number[] = []
  const colHi: number[] = []
  for (let c = 0; c < columns; c++) {
    const inCol = rows.flatMap((r) => (r[c] === undefined ? [] : [r[c].boxes.front]))
    colLo.push(Math.min(...inCol.map((b) => b.minX)))
    colHi.push(Math.max(...inCol.map((b) => b.maxX)))
  }
  const xs = spread(colLo, colHi, rect.minX, rect.maxX, grid, even)
  if (typeof xs === "string") return `zone ${zone.id} across: ${xs}`

  if (rows.length === 1) {
    const row = rows[0] ?? []
    const [lo, hi] = band(row.map((p) => p.boxes), rect, apTop, apBottom)
    if (lo > hi + 1e-9) return `zone ${zone.id}: no height keeps every front in the zone and every body inside the rail aperture (${tidy(lo)} > ${tidy(hi)})`
    let y = snap((lo + hi) / 2, grid)
    if (y < lo - 1e-9) y += grid
    if (y > hi + 1e-9) y -= grid
    row.forEach((p, c) => out.set(p.id, { x: xs[c] ?? 0, y: tidy(y) }))
    return out
  }
  // Rows: y from the items in each row, within the band every row's items allow.
  const rowLo = rows.map((r) => Math.min(...r.map((p) => p.boxes.front.minY)))
  const rowHi = rows.map((r) => Math.max(...r.map((p) => p.boxes.front.maxY)))
  const [lo, hi] = band(positions.map((p) => p.boxes), { ...rect, minY: rect.minY, maxY: rect.maxY }, apTop, apBottom)
  // The rows spread over the zone's height, narrowed to where the first row's top and the last row's bottom may go.
  const top = Math.max(rect.minY, lo + Math.min(...rowLo))
  const bottom = Math.min(rect.maxY, hi + Math.max(...rowHi))
  const ys = spread(rowLo, rowHi, top, bottom, grid, even)
  if (typeof ys === "string") return `zone ${zone.id} down: ${ys}`
  rows.forEach((r, ri) => r.forEach((p, c) => out.set(p.id, { x: xs[c] ?? 0, y: ys[ri] ?? 0 })))
  return out
}

function refusalOf(hp: number, findings: readonly PanelFinding[], intent: PanelIntent): Refusal {
  const [f] = findings
  if (f === undefined) throw new Error("panel-arrange: a refusal needs a finding")
  const zone = intent.zones.find((z) => f.positions.some((p) => z.positions.includes(p)))?.id
  return { hp, rule: f.rule, positions: f.positions, detail: f.detail, findings: findings.length, ...(zone === undefined ? {} : { zone }) }
}

/** One width: the arrangement, or the refusal that stopped it. */
export function arrangeAt(hp: number, inp: ArrangeInputs): { readonly arrangement: Arrangement; readonly findings: readonly PanelFinding[]; readonly notices: readonly string[] } | Refusal {
  const width = inp.panelCase.widthForHp(hp)
  const centres = new Map<string, Point>()
  for (const zone of inp.intent.zones) {
    const filled = fillZone(zone, width, inp)
    if (typeof filled === "string") return { hp, rule: "zone-capacity", zone: zone.id, positions: zone.positions, detail: filled, findings: 1 }
    for (const [id, c] of filled) centres.set(id, c)
  }
  const positions: Record<string, ArrangedPosition> = {}
  for (const p of inp.inventory) {
    const at = centres.get(p.id)
    if (at === undefined) return { hp, rule: "zone", positions: [p.id], detail: `${p.id} is in no zone of the intent`, findings: 1 }
    positions[p.id] = p.kind === "fixed" ? { kind: "fixed", place: { at, rotation: 0 } } : { kind: "fits", fits: { pot: { at, rotation: 0 }, button: { at, rotation: 0 } } }
  }
  const arrangement: Arrangement = { widthHp: hp, positions }
  const report = checkPanel(arrangement, inp.rules, inp.intent, inp.inventory, inp.fronts, inp.panelCase, inp.courtyards)
  return { arrangement, findings: report.findings, notices: report.notices }
}

/** Decision 6: every width from the intent's start to the approved maximum, narrowest first; no width past it. */
export function arrange(inp: ArrangeInputs): ArrangeOutcome {
  const tried: Refusal[] = []
  for (let hp = inp.intent.widthHpStart.value; hp <= inp.rules.maxWidthHp.value; hp++) {
    const r = arrangeAt(hp, inp)
    if ("rule" in r) {
      tried.push(r)
      continue
    }
    if (r.findings.length > 0) {
      tried.push(refusalOf(hp, r.findings, inp.intent))
      continue
    }
    return { kind: "placed", hp, arrangement: r.arrangement, refusedBelow: tried, notices: r.notices }
  }
  return { kind: "none-found", tried }
}

/** The approved inputs, read from disk after the approval check. */
export function approvedInputs(): ArrangeInputs {
  requireApprovedInputs()
  const dir = defaultFootprintDir(defaultKicadCli())
  return {
    rules: loadRules(),
    intent: loadIntent(),
    inventory: PANEL_INVENTORY,
    fronts: PANEL_PART_FRONTS,
    panelCase: PANEL_CASE,
    courtyards: footprintCourtyards(PANEL_INVENTORY, (fpid) => footprintFilePath(fpid, dir, PROJECT_FOOTPRINT_LIBRARIES)),
  }
}

export const ARRANGEMENT_PATH = path.resolve(import.meta.dir, "../../circuits/h7-seed-stack/panel/arrangement.ts")

/**
 * Each feedthrough's cable constraint for plan 4: the panel gives the socket a pose, and the board part it plugs into gets
 * none from the panel, only a reach. The lead leaves the socket's body at its stated depth behind the panel face, on the
 * socket's axis, and its plug must reach the board part within the lead's stated length. No saved source states the lead's
 * bend radius, so the constraint names that as plan 4's to establish rather than assuming one.
 */
function cableText(outcome: Extract<ArrangeOutcome, { kind: "placed" }>, inventory: readonly PanelPosition[]): string[] {
  const out: string[] = []
  for (const p of inventory) {
    if (p.kind !== "fixed" || p.item.kind !== "feedthrough") continue
    const a = outcome.arrangement.positions[p.id]
    if (a === undefined || a.kind !== "fixed") throw new Error(`panel-arrange: feedthrough ${p.id} is not placed`)
    const depth = PANEL_PART_FRONTS[p.item.mpn]?.depthBehind
    if (depth === undefined) throw new Error(`panel-arrange: the feedthrough ${p.item.mpn} has no stated depth behind the panel, so its lead's start is unknown`)
    out.push(
      "/**",
      ` * The cable constraint plan 4 must meet for ${p.id} (${p.item.mpn}): its lead leaves the socket's body ${depth.value} mm behind`,
      ` * the panel face on the socket's axis (${depth.source}), and its plug must reach ${p.item.boardRef} (${p.item.boardMpn})`,
      ` * within ${p.item.leadLength.value} mm of lead (${p.item.leadLength.source}). No saved source states the lead's bend radius:`,
      " * plan 4 sources one, or refuses, before it accepts a pose for the board part.",
      " */",
      `export const ${p.id.toUpperCase()}_CABLE = {`,
      `  position: ${JSON.stringify(p.id)},`,
      `  socket: ${JSON.stringify(p.item.mpn)},`,
      `  boardRef: ${JSON.stringify(p.item.boardRef)},`,
      `  axis: { x: ${a.place.at.x}, y: ${a.place.at.y} },`,
      `  leadStartBehindPanel: ${depth.value},`,
      `  leadLength: ${p.item.leadLength.value},`,
      "  bendRadius: undefined,",
      "} as const",
      "",
    )
  }
  return out
}

/** The text of arrangement.ts for an outcome that placed. */
export function arrangementText(outcome: Extract<ArrangeOutcome, { kind: "placed" }>, inventory: readonly PanelPosition[]): string {
  const rows = inventory.map((p) => {
    const a = outcome.arrangement.positions[p.id]
    if (a === undefined) throw new Error(`panel-arrange: ${p.id} is not placed`)
    const place = a.kind === "fixed" ? a.place : a.fits.pot
    return `  { id: ${JSON.stringify(p.id)}, centre: { x: ${place.at.x}, y: ${place.at.y} }, rotation: ${place.rotation} },`
  })
  return [
    "/**",
    " * GENERATED by `bun tools/stack/panel-arrange.ts --write` (plan 3 Task 5) from the owner-approved criteria",
    " * (drafted/h7-seed-stack/panel/APPROVAL.md). Do not edit: a test compares this file with the arranger's output.",
    " *",
    " * The panel frame: origin at the panel's top-left corner seen from the front, x right, y down, mm. Each position's",
    " * centre is the drilled axis; at a control position both fits share it. `panel/geometry.ts` states the transform to a",
    " * footprint pose on the controls board (`axisToFootprintPose`, same handedness when the board's front faces the panel).",
    ` * ${outcome.hp} HP is the narrowest width this arranger placed, not the narrowest possible.`,
    " */",
    "import type { Point } from \"./geometry.ts\"",
    "",
    "export interface ArrangedCentre {",
    "  readonly id: string",
    "  readonly centre: Point",
    "  readonly rotation: number",
    "}",
    "",
    "export const PANEL_ARRANGEMENT: { readonly hp: number; readonly positions: readonly ArrangedCentre[] } = {",
    `  hp: ${outcome.hp},`,
    "  positions: [",
    ...rows.map((r) => `  ${r}`),
    "  ],",
    "}",
    "",
    ...cableText(outcome, inventory),
  ].join("\n")
}

if (import.meta.main) {
  const inp = approvedInputs()
  const outcome = arrange(inp)
  const tried = outcome.kind === "placed" ? outcome.refusedBelow : outcome.tried
  for (const r of tried) console.log(`${r.hp} HP refused: ${r.rule}${r.zone === undefined ? "" : ` in ${r.zone}`} (${r.positions.join(", ")}): ${r.detail}; ${r.findings} finding(s)`)
  if (outcome.kind === "none-found") {
    console.log(`none found: every width from ${inp.intent.widthHpStart.value} to ${inp.rules.maxWidthHp.value} HP refused`)
    process.exitCode = 1
  } else {
    console.log(`placed at ${outcome.hp} HP`)
    for (const n of outcome.notices) console.log(`notice: ${n}`)
    if (process.argv.includes("--write")) fs.writeFileSync(ARRANGEMENT_PATH, arrangementText(outcome, inp.inventory))
  }
}
