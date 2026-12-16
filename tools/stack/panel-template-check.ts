/**
 * The checks the drilling template and the DXF are held to (plan 3 Task 6 Step 1). What each must show is derived here
 * from the arrangement, the inventory, the part fronts and the case, never from the drawing generator, and each export is
 * measured from its own vectors: the PDF through `pdf-geometry.ts`, the DXF through `dxf-geometry.ts`. Each check returns
 * the list of what is wrong; empty is a pass.
 */
import type { ArrangedCentre } from "../../circuits/h7-seed-stack/panel/arrangement.ts"
import { PANEL_CASE } from "../../circuits/h7-seed-stack/panel/case.ts"
import { rotate } from "../../circuits/h7-seed-stack/panel/geometry.ts"
import type { Point } from "../../circuits/h7-seed-stack/panel/geometry.ts"
import type { PanelPosition } from "../../circuits/h7-seed-stack/panel/inventory.ts"
import { drillFor } from "../../circuits/h7-seed-stack/panel/part-fronts.ts"
import type { PartFront } from "../../circuits/h7-seed-stack/panel/part-fronts.ts"
import type { DxfEntity } from "./dxf-geometry.ts"
import { MM_PER_PT } from "./pdf-geometry.ts"
import type { PdfGeometry } from "./pdf-geometry.ts"

export type OpeningLayer = "Edge.Cuts" | "POT_FIT" | "BUTTON_FIT"

export interface ExpectedOpening {
  readonly position: string
  readonly at: Point
  readonly d: number
  readonly layer: OpeningLayer
}

export interface Expected {
  readonly hp: number
  readonly width: number
  readonly height: number
  readonly openings: readonly ExpectedOpening[]
  readonly slots: ReadonlyArray<{ readonly at: Point; readonly width: number; readonly length: number }>
  readonly legends: readonly string[]
  readonly printableMargin: number
}

export function expectedPanel(
  arrangement: { readonly hp: number; readonly positions: readonly ArrangedCentre[] },
  inventory: readonly PanelPosition[],
  fronts: Readonly<Record<string, PartFront>>,
  legends: Readonly<Record<string, string>>,
  printableMargin: number,
): Expected {
  const openings: ExpectedOpening[] = []
  for (const p of arrangement.positions) {
    const pos = inventory.find((q) => q.id === p.id)
    if (pos === undefined) throw new Error(`panel-template-check: ${p.id} is not in the inventory`)
    const fits = pos.kind === "fixed" ? [{ layer: "Edge.Cuts" as const, mpn: pos.item.mpn }] : [{ layer: "POT_FIT" as const, mpn: pos.fits.pot.mpn }, { layer: "BUTTON_FIT" as const, mpn: pos.fits.button.mpn }]
    for (const f of fits) {
      const part = fronts[f.mpn]
      if (part === undefined) throw new Error(`panel-template-check: no part front for ${f.mpn}`)
      for (const o of part.openings) {
        const off = rotate(o.at, p.rotation)
        openings.push({ position: p.id, at: { x: p.centre.x + off.x, y: p.centre.y + off.y }, d: drillFor(o), layer: f.layer })
      }
    }
  }
  return {
    hp: arrangement.hp,
    width: PANEL_CASE.widthForHp(arrangement.hp),
    height: PANEL_CASE.height.value,
    openings,
    slots: PANEL_CASE.mountingSlots(arrangement.hp).map((s) => ({ at: s.centre, width: s.width, length: s.length })),
    legends: arrangement.positions.flatMap((p) => (legends[p.id] === undefined ? [] : [legends[p.id] ?? ""])),
    printableMargin,
  }
}

const dist = (a: Point, b: Point): number => Math.hypot(a.x - b.x, a.y - b.y)
const len = (s: { a: Point; b: Point }): number => dist(s.a, s.b)
const f3 = (v: number): string => v.toFixed(3)
export const BAR_TOLERANCE_MM = 0.1 * MM_PER_PT

/** Where the panel's top-left corner is on the page: from the outline's two edges of the panel's width and its two of its height. */
export function outlineOrigin(g: PdfGeometry, e: Expected): Point | string {
  const horiz = g.segments.filter((s) => Math.abs(s.a.y - s.b.y) < 1e-3 && Math.abs(len(s) - e.width) < 0.05)
  const vert = g.segments.filter((s) => Math.abs(s.a.x - s.b.x) < 1e-3 && Math.abs(len(s) - e.height) < 0.05)
  if (horiz.length !== 2 || vert.length !== 2) return `the outline is not a ${f3(e.width)} x ${f3(e.height)} rectangle: ${horiz.length} edges of its width, ${vert.length} of its height`
  return { x: Math.min(...vert.map((s) => s.a.x)), y: Math.min(...horiz.map((s) => s.a.y)) }
}

/** A bar's tick-to-tick length: the two extreme ticks crossing a bar line of about `nominal`. */
export function barLength(g: PdfGeometry, nominal: number, vertical: boolean): number | string {
  const lines = g.segments.filter((s) => (vertical ? Math.abs(s.a.x - s.b.x) < 1e-3 : Math.abs(s.a.y - s.b.y) < 1e-3) && Math.abs(len(s) - nominal) < 1.0)
  if (lines.length !== 1) return `${lines.length} ${vertical ? "vertical" : "horizontal"} bar lines of about ${nominal} mm, not 1`
  const bar = lines[0]
  if (bar === undefined) return "no bar"
  const along = (p: Point): number => (vertical ? p.y : p.x)
  const across = (p: Point): number => (vertical ? p.x : p.y)
  const ticks = g.segments.filter((s) => {
    const perpendicular = vertical ? Math.abs(s.a.y - s.b.y) < 1e-3 : Math.abs(s.a.x - s.b.x) < 1e-3
    const mid = { x: (s.a.x + s.b.x) / 2, y: (s.a.y + s.b.y) / 2 }
    const lo = Math.min(along(bar.a), along(bar.b)) - 2
    const hi = Math.max(along(bar.a), along(bar.b)) + 2
    return perpendicular && len(s) > 1 && len(s) < 5 && Math.abs(across(mid) - across(bar.a)) < 0.05 && along(mid) >= lo && along(mid) <= hi
  })
  if (ticks.length < 2) return `the ${nominal} mm bar has ${ticks.length} ticks`
  const at = ticks.map((s) => along(s.a))
  return Math.max(...at) - Math.min(...at)
}

const LABEL = /^(POT |BTN )?(\d+\.\d)( CUT| SLOT)?$/

export function checkTemplatePdf(g: PdfGeometry, e: Expected): string[] {
  const errors: string[] = []
  if (Math.abs(g.page.width - 215.9) > 0.1 || Math.abs(g.page.height - 279.4) > 0.1) errors.push(`the page is ${f3(g.page.width)} x ${f3(g.page.height)}, not US Letter portrait`)
  const o = outlineOrigin(g, e)
  if (typeof o === "string") return [...errors, o]
  const page = (p: Point): Point => ({ x: o.x + p.x, y: o.y + p.y })

  for (const [nominal, vertical, name] of [[100, false, "horizontal 100 mm"], [100, true, "vertical 100 mm"], [101.6, false, "4 in"]] as const) {
    const l = barLength(g, nominal, vertical)
    if (typeof l === "string") errors.push(`${name} bar: ${l}`)
    else if (Math.abs(l - nominal) > BAR_TOLERANCE_MM) errors.push(`${name} bar measures ${f3(l / MM_PER_PT)} pt tick to tick, not ${f3(nominal / MM_PER_PT)} +/- 0.1`)
  }

  const unmatched = [...g.circles]
  for (const x of e.openings) {
    const want = page(x.at)
    const k = unmatched.findIndex((c) => dist(c.c, want) <= 0.05 && Math.abs(c.d - x.d) <= 0.05)
    if (k < 0) errors.push(`${x.position} (${x.layer}): no circle of ${x.d} at (${f3(x.at.x)}, ${f3(x.at.y)}) on the panel`)
    else unmatched.splice(k, 1)
  }
  for (const c of unmatched) errors.push(`a circle of ${f3(c.d)} at page (${f3(c.c.x)}, ${f3(c.c.y)}) is no expected opening`)

  for (const s of e.slots) {
    const c = page(s.at)
    const straight = s.length - s.width
    const edges = g.segments.filter((q) => Math.abs(q.a.y - q.b.y) < 1e-3 && Math.abs(len(q) - straight) < 0.05 && Math.abs((q.a.x + q.b.x) / 2 - c.x) < 0.05 && Math.abs(Math.abs(q.a.y - c.y) - s.width / 2) < 0.05)
    if (edges.length !== 2) errors.push(`the slot at (${s.at.x}, ${s.at.y}) has ${edges.length} straight edges where 2 are drawn`)
  }

  const m = e.printableMargin
  const out = (p: Point): boolean => p.x < m - 1e-6 || p.x > g.page.width - m + 1e-6 || p.y < m - 1e-6 || p.y > g.page.height - m + 1e-6
  const pts = [
    ...g.segments.flatMap((s) => [s.a, s.b]),
    ...g.arcs.flatMap((s) => [s.a, s.b]),
    ...g.circles.flatMap((c) => [{ x: c.c.x - c.d / 2, y: c.c.y - c.d / 2 }, { x: c.c.x + c.d / 2, y: c.c.y + c.d / 2 }]),
    ...g.texts.flatMap((t) => [{ x: t.minX, y: t.minY }, { x: t.maxX, y: t.maxY }]),
  ]
  const outside = pts.filter(out).length
  if (outside > 0) errors.push(`${outside} point(s) of the drawing lie outside the printable rectangle (${m} mm margin)`)

  // Labels: each nearest the opening it names, stating its figure; each opening named once per fit.
  const sites = new Map<string, { c: Point; r: number; figures: Map<string, number> }>()
  for (const x of e.openings) {
    const c = page(x.at)
    const key = `${f3(c.x)},${f3(c.y)}`
    const s = sites.get(key) ?? { c, r: 0, figures: new Map<string, number>() }
    s.r = Math.max(s.r, x.d / 2)
    s.figures.set(x.layer === "POT_FIT" ? "POT " : x.layer === "BUTTON_FIT" ? "BTN " : "", x.d)
    sites.set(key, s)
  }
  for (const s of e.slots) sites.set(`slot ${s.at.x},${s.at.y}`, { c: page(s.at), r: s.length / 2, figures: new Map([["", s.width]]) })
  const named = new Map<string, Set<string>>()
  for (const t of g.texts) {
    const mm = LABEL.exec(t.text)
    if (mm === null) continue
    const c = { x: (t.minX + t.maxX) / 2, y: (t.minY + t.maxY) / 2 }
    let best: [string, { c: Point; r: number; figures: Map<string, number> }] | undefined
    for (const entry of sites) if (best === undefined || dist(c, entry[1].c) - entry[1].r < dist(c, best[1].c) - best[1].r) best = entry
    if (best === undefined) continue
    const fit = mm[1] ?? ""
    const figure = best[1].figures.get(fit)
    if (figure === undefined || Math.abs(figure - Number(mm[2])) > 1e-9) errors.push(`label "${t.text}" is nearest the opening at ${best[0]}, which it does not name`)
    named.set(best[0], new Set([...(named.get(best[0]) ?? []), fit]))
  }
  for (const [key, s] of sites) for (const fit of s.figures.keys()) if (!(named.get(key)?.has(fit) ?? false)) errors.push(`the opening at ${key} has no ${fit.trim() || "diameter"} label nearest it`)

  const all = g.texts.map((t) => t.text).join(" ").replace(/\s+/g, " ")
  for (const phrase of ["Print at Actual Size / 100%", "recommended panel cut-out where one is printed", "thread major diameter plus 0.5 mm", "rounded up to the next 0.5 mm"]) {
    if (!all.includes(phrase)) errors.push(`the note does not say "${phrase}"`)
  }
  for (const l of e.legends) if (!g.texts.some((t) => t.text === l)) errors.push(`no legend "${l}"`)
  return errors
}

/** The DXF: every cut on Edge.Cuts, each alternative on its own fit layer, text strokes only on the text layers. */
export function checkDxf(entities: readonly DxfEntity[], e: Expected, origin: Point): string[] {
  const errors: string[] = []
  const page = (p: Point): Point => ({ x: origin.x + p.x, y: origin.y + p.y })
  const allowed: Readonly<Record<string, readonly string[]>> = {
    "Edge.Cuts": ["LINE", "ARC", "CIRCLE"], POT_FIT: ["CIRCLE", "LINE"], BUTTON_FIT: ["CIRCLE", "LINE"], LEGENDS: ["LINE"], LABELS: ["LINE"], MARKS: ["LINE"], SCALE: ["LINE"], NOTES: ["LINE"],
  }
  for (const x of entities) {
    const type = x.kind === "OTHER" ? x.type : x.kind
    if (!(allowed[x.layer] ?? []).includes(type)) errors.push(`a ${type} on layer ${x.layer} is no entity the drawing has`)
  }
  for (const layer of Object.keys(allowed)) if (!entities.some((x) => x.layer === layer)) errors.push(`layer ${layer} is empty`)
  for (const layer of ["Edge.Cuts", "POT_FIT", "BUTTON_FIT"] as const) {
    const circles = entities.filter((x): x is Extract<DxfEntity, { kind: "CIRCLE" }> => x.kind === "CIRCLE" && x.layer === layer)
    const want = e.openings.filter((x) => x.layer === layer)
    if (circles.length !== want.length) errors.push(`${layer} has ${circles.length} circles where ${want.length} openings are`)
    for (const x of want) if (!circles.some((c) => dist(c.c, page(x.at)) <= 0.01 && Math.abs(2 * c.r - x.d) <= 0.01)) errors.push(`${x.position}: no ${x.d} circle on ${layer} at its place`)
  }
  const edgeLines = entities.filter((x): x is Extract<DxfEntity, { kind: "LINE" }> => x.kind === "LINE" && x.layer === "Edge.Cuts")
  const corners = [page({ x: 0, y: 0 }), page({ x: e.width, y: 0 }), page({ x: e.width, y: e.height }), page({ x: 0, y: e.height })]
  corners.forEach((c, i) => {
    const d = corners[(i + 1) % 4] ?? c
    if (!edgeLines.some((l) => (dist(l.a, c) <= 0.01 && dist(l.b, d) <= 0.01) || (dist(l.a, d) <= 0.01 && dist(l.b, c) <= 0.01))) errors.push(`the outline's edge ${i + 1} is not on Edge.Cuts`)
  })
  const arcs = entities.filter((x): x is Extract<DxfEntity, { kind: "ARC" }> => x.kind === "ARC" && x.layer === "Edge.Cuts")
  for (const s of e.slots) {
    const half = (s.length - s.width) / 2
    for (const dx of [-half, half]) {
      const c = page({ x: s.at.x + dx, y: s.at.y })
      if (!arcs.some((a) => dist(a.c, c) <= 0.01 && Math.abs(a.r - s.width / 2) <= 0.01)) errors.push(`the slot at (${s.at.x}, ${s.at.y}) has no end arc at ${dx > 0 ? "right" : "left"}`)
    }
  }
  if (edgeLines.length !== 4 + 2 * e.slots.length) errors.push(`Edge.Cuts has ${edgeLines.length} lines where the outline and the slots have ${4 + 2 * e.slots.length}`)
  return errors
}

/** The geometry two PDFs share, rounded to 0.01 mm, so a committed PDF can be compared with a fresh export by content. */
export function pdfFingerprint(g: PdfGeometry): string {
  const r = (v: number): string => v.toFixed(2)
  const p = (q: Point): string => `${r(q.x)},${r(q.y)}`
  return [
    ...g.circles.map((c) => `C ${p(c.c)} ${r(c.d)}`).sort(),
    ...g.segments.map((s) => `S ${[p(s.a), p(s.b)].sort().join(" ")}`).sort(),
    ...g.texts.map((t) => `T ${t.text} ${r(t.minX)},${r(t.minY)}`).sort(),
  ].join("\n")
}
