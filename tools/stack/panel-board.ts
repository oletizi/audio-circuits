/**
 * The h7 Seed stack panel as a KiCad board file (plan 3 Task 6, decisions 1-5, 8-10): a drawing, not a PCB. It is made from
 * the generated arrangement (`circuits/h7-seed-stack/panel/arrangement.ts`), the inventory, the part fronts and the case,
 * and is exported to the drilling template PDF and the reference DXF by `kicad-cli` (drafted/h7-seed-stack/panel/Makefile).
 *
 * LAYERS: every opening that is always cut (outline, mounting slots, fixed openings, the USB-C cut-out and its screw holes)
 * is a contour on Edge.Cuts. The alternatives at the six control positions are circles on POT_FIT and BUTTON_FIT, each with
 * its own label on its own layer, so they are never read as two cuts. Diameter labels of the fixed openings go on LABELS,
 * legends on LEGENDS, centre crosses on MARKS, the three bars on SCALE, the note on NOTES.
 *
 * THE PAGE: US Letter portrait. The layout is the one the approved criteria assume (panel-rules.json maxWidthHp, review
 * F7): the panel at the top with room for labels around it, then the 100 mm vertical bar at the left, the 100 mm and 4 in
 * bars stacked beside it, the note to their right. Anything that would leave the printable rectangle is refused, never
 * scaled.
 *
 *   bun tools/stack/panel-board.ts > drafted/h7-seed-stack/panel/h7-seed-stack-panel.kicad_pcb
 */
import { PANEL_ARRANGEMENT } from "../../circuits/h7-seed-stack/panel/arrangement.ts"
import type { ArrangedCentre } from "../../circuits/h7-seed-stack/panel/arrangement.ts"
import { PANEL_CASE } from "../../circuits/h7-seed-stack/panel/case.ts"
import { reachFromAxis, rotate } from "../../circuits/h7-seed-stack/panel/geometry.ts"
import type { Point } from "../../circuits/h7-seed-stack/panel/geometry.ts"
import { PANEL_INVENTORY } from "../../circuits/h7-seed-stack/panel/inventory.ts"
import type { PanelItem, PanelPosition } from "../../circuits/h7-seed-stack/panel/inventory.ts"
import { PANEL_PART_FRONTS, drillFor } from "../../circuits/h7-seed-stack/panel/part-fronts.ts"
import type { PartFront } from "../../circuits/h7-seed-stack/panel/part-fronts.ts"
import { loadRules } from "./panel-rules.ts"
import { CHAR_WIDTH, placeText } from "./panel-labels.ts"
import type { Site, TextBox } from "./panel-labels.ts"

export const PAGE = { width: 215.9, height: 279.4 } as const
export const DRAWING_LAYERS = ["Edge.Cuts", "POT_FIT", "BUTTON_FIT", "LEGENDS", "LABELS", "MARKS", "SCALE", "NOTES"] as const
export type DrawingLayer = (typeof DRAWING_LAYERS)[number]
/** KiCad's layer ids and canonical names for the named user layers (KiCad 9+: User.n is 48 + 2n). */
export const KICAD_LAYER: Readonly<Record<DrawingLayer, { readonly id: number; readonly name: string }>> = {
  "Edge.Cuts": { id: 25, name: "Edge.Cuts" },
  POT_FIT: { id: 50, name: "User.1" },
  BUTTON_FIT: { id: 52, name: "User.2" },
  LEGENDS: { id: 54, name: "User.3" },
  LABELS: { id: 56, name: "User.4" },
  MARKS: { id: 58, name: "User.5" },
  SCALE: { id: 60, name: "User.6" },
  NOTES: { id: 62, name: "User.7" },
}

export type DrawingItem =
  | { readonly kind: "circle"; readonly layer: DrawingLayer; readonly c: Point; readonly d: number }
  | { readonly kind: "line"; readonly layer: DrawingLayer; readonly a: Point; readonly b: Point }
  | { readonly kind: "arc"; readonly layer: DrawingLayer; readonly start: Point; readonly mid: Point; readonly end: Point }
  | { readonly kind: "text"; readonly layer: DrawingLayer; readonly at: Point; readonly text: string; readonly size: number; readonly angle: number; readonly left?: boolean }

export interface PanelDrawing {
  readonly hp: number
  /** The panel's top-left corner on the page, mm, y down. */
  readonly origin: Point
  readonly width: number
  readonly items: readonly DrawingItem[]
}

/** Decision 8's legends: short function names, a controller ruling the owner may change at the verdict. */
export const LEGENDS: Readonly<Record<string, string>> = {
  in_l: "IN L", in_r: "IN R", out_l: "OUT L", out_r: "OUT R", "9v": "9V", exp: "EXP", midi_in: "MIDI IN", midi_out: "MIDI OUT",
  usb: "USB", pos1: "1", pos2: "2", pos3: "3", pos4: "4", pos5: "5", pos6: "6", fsw1: "FSW 1", fsw2: "FSW 2",
}

const LABEL_SIZE = 1.5
const LEGEND_SIZE = 2.0
const NOTE_SIZE = 1.8
const TICK = 3.0
const CROSS = 1.0
export const INCH_BAR = 101.6
export const BAR = 100

const fmt = (v: number): string => v.toFixed(1)
const r6 = (v: number): number => Math.round(v * 1e6) / 1e6
const add = (a: Point, b: Point): Point => ({ x: r6(a.x + b.x), y: r6(a.y + b.y) })

function partOf(item: PanelItem, fronts: Readonly<Record<string, PartFront>>): PartFront {
  const p = fronts[item.mpn]
  if (p === undefined) throw new Error(`panel-board: no part front for ${item.mpn}`)
  return p
}

export interface DrawingInputs {
  readonly arrangement: { readonly hp: number; readonly positions: readonly ArrangedCentre[] }
  readonly inventory: readonly PanelPosition[]
  readonly fronts: Readonly<Record<string, PartFront>>
  readonly printableMargin: number
}

export function defaultDrawingInputs(): DrawingInputs {
  return { arrangement: PANEL_ARRANGEMENT, inventory: PANEL_INVENTORY, fronts: PANEL_PART_FRONTS, printableMargin: loadRules().printableMargin.value }
}

/** The whole drawing, in page millimetres, y down. */
export function panelDrawing(inp: DrawingInputs = defaultDrawingInputs()): PanelDrawing {
  const { arrangement, inventory, fronts, printableMargin: m } = inp
  const width = PANEL_CASE.widthForHp(arrangement.hp)
  const height = PANEL_CASE.height.value
  const origin: Point = { x: Math.round(((PAGE.width - width) / 2) * 2) / 2, y: m + 5 }
  const items: DrawingItem[] = []
  const sites: Site[] = []
  const at = (p: Point): Point => add(origin, p)

  // The outline.
  const corners = [at({ x: 0, y: 0 }), at({ x: width, y: 0 }), at({ x: width, y: height }), at({ x: 0, y: height })]
  corners.forEach((c, i) => items.push({ kind: "line", layer: "Edge.Cuts", a: c, b: corners[(i + 1) % 4] ?? c }))

  // The mounting slots: stadiums on Edge.Cuts.
  for (const s of PANEL_CASE.mountingSlots(arrangement.hp)) {
    const c = at(s.centre)
    const r = s.width / 2
    const half = (s.length - s.width) / 2
    items.push(
      { kind: "line", layer: "Edge.Cuts", a: add(c, { x: -half, y: -r }), b: add(c, { x: half, y: -r }) },
      { kind: "line", layer: "Edge.Cuts", a: add(c, { x: -half, y: r }), b: add(c, { x: half, y: r }) },
      { kind: "arc", layer: "Edge.Cuts", start: add(c, { x: half, y: -r }), mid: add(c, { x: half + r, y: 0 }), end: add(c, { x: half, y: r }) },
      { kind: "arc", layer: "Edge.Cuts", start: add(c, { x: -half, y: r }), mid: add(c, { x: -half - r, y: 0 }), end: add(c, { x: -half, y: -r }) },
    )
    sites.push({ id: `slot@${s.centre.x},${s.centre.y}`, c, r: s.length / 2, labels: [{ layer: "LABELS", text: `${fmt(s.width)} SLOT` }] })
  }

  // The openings, each position's own, and the crosses at their centres.
  const legendSites: Site[] = []
  for (const p of arrangement.positions) {
    const pos = inventory.find((q) => q.id === p.id)
    if (pos === undefined) throw new Error(`panel-board: the arrangement places ${p.id}, which is not in the inventory`)
    const centre = at(p.centre)
    const fits: Array<{ layer: "Edge.Cuts" | "POT_FIT" | "BUTTON_FIT"; item: PanelItem; tag: string }> =
      pos.kind === "fixed" ? [{ layer: "Edge.Cuts", item: pos.item, tag: "" }] : [{ layer: "POT_FIT", item: pos.fits.pot, tag: "POT " }, { layer: "BUTTON_FIT", item: pos.fits.button, tag: "BTN " }]
    const byCentre = new Map<string, Site>()
    let reach = 0
    for (const f of fits) {
      const part = partOf(f.item, fronts)
      const shapes = [...part.front.map((x) => x.shape), ...part.openings.map((o) => ({ kind: "circle" as const, at: o.at, d: drillFor(o) }))]
      reach = Math.max(reach, ...shapes.map((sh) => reachFromAxis(sh) / 2))
      for (const o of part.openings) {
        const d = drillFor(o)
        const c = add(centre, rotate(o.at, p.rotation))
        items.push({ kind: "circle", layer: f.layer, c, d })
        const key = `${c.x},${c.y}`
        const label = { layer: f.layer === "Edge.Cuts" ? ("LABELS" as const) : f.layer, text: `${f.tag}${fmt(d)}${o.kind === "cutout" && d >= 20 ? " CUT" : ""}` }
        const site = byCentre.get(key)
        if (site === undefined) byCentre.set(key, { id: `${p.id}:${o.name}`, c, r: d / 2, labels: [label] })
        else byCentre.set(key, { ...site, r: Math.max(site.r, d / 2), labels: [...site.labels, label] })
      }
    }
    for (const s of byCentre.values()) {
      sites.push(s)
      items.push({ kind: "line", layer: "MARKS", a: add(s.c, { x: -CROSS, y: 0 }), b: add(s.c, { x: CROSS, y: 0 }) }, { kind: "line", layer: "MARKS", a: add(s.c, { x: 0, y: -CROSS }), b: add(s.c, { x: 0, y: CROSS }) })
    }
    const legend = LEGENDS[p.id]
    if (legend !== undefined) legendSites.push({ id: p.id, c: centre, r: reach, labels: [{ layer: "LEGENDS", text: legend }] })
  }

  // Labels next to their openings, then legends outside each part's front, none overlapping (panel-labels.ts).
  const printable = { minX: m, minY: m, maxX: PAGE.width - m, maxY: PAGE.height - m }
  const panelRect = { minX: origin.x, minY: origin.y, maxX: origin.x + width, maxY: origin.y + height }
  const placed: TextBox[] = []
  for (const s of sites) for (const t of placeText(s, sites, placed, { size: LABEL_SIZE, printable, panelRect, nearest: true })) items.push(t)
  for (const s of legendSites) for (const t of placeText(s, legendSites, placed, { size: LEGEND_SIZE, printable, panelRect, nearest: true, avoid: sites })) items.push(t)

  // The lower block: bars and the note (panel-rules.json maxWidthHp's page layout).
  const top = origin.y + height + 10
  const vx = m + 10
  items.push(...bar({ x: vx, y: top }, { x: vx, y: top + BAR }, "SCALE"))
  items.push({ kind: "text", layer: "SCALE", at: { x: vx - 4.5, y: top + BAR / 2 }, text: "100 mm", size: LABEL_SIZE * 1.4, angle: 90 })
  const hx = m + 15
  items.push(...bar({ x: hx, y: top + 5 }, { x: hx + BAR, y: top + 5 }, "SCALE"))
  items.push({ kind: "text", layer: "SCALE", at: { x: hx + BAR / 2, y: top + 9 }, text: "100 mm", size: LABEL_SIZE * 1.4, angle: 0 })
  items.push(...bar({ x: hx, y: top + 16 }, { x: hx + INCH_BAR, y: top + 16 }, "SCALE"))
  items.push({ kind: "text", layer: "SCALE", at: { x: hx + INCH_BAR / 2, y: top + 20 }, text: "4 in (101.6 mm)", size: LABEL_SIZE * 1.4, angle: 0 })
  const measure = ["Measure all three bars with a rule before drilling: each must be", "exactly its length. If one is not, reprint at Actual Size / 100%."]
  measure.forEach((t, i) => items.push({ kind: "text", layer: "NOTES", at: { x: hx, y: top + 27 + i * NOTE_SIZE * 1.7 }, text: t, size: NOTE_SIZE, angle: 0, left: true }))
  const nx = hx + INCH_BAR + 3
  noteLines(arrangement.hp, width, PANEL_CASE.thickness.value, PAGE.width - m - nx).forEach((t, i) =>
    items.push({ kind: "text", layer: "NOTES", at: { x: nx, y: top + 1 + i * NOTE_SIZE * 1.7 }, text: t, size: NOTE_SIZE, angle: 0, left: true }),
  )

  const drawing = { hp: arrangement.hp, origin, width, items }
  const outside = itemsOutside(drawing, printable)
  if (outside.length > 0) throw new Error(`panel-board: ${outside.length} item(s) leave the printable rectangle (decision 5), first ${JSON.stringify(outside[0])}; the drawing is refused, never scaled`)
  return drawing
}

function bar(a: Point, b: Point, layer: DrawingLayer): DrawingItem[] {
  const vertical = a.x === b.x
  const t = (p: Point): DrawingItem => ({ kind: "line", layer, a: vertical ? { x: p.x - TICK / 2, y: p.y } : { x: p.x, y: p.y - TICK / 2 }, b: vertical ? { x: p.x + TICK / 2, y: p.y } : { x: p.x, y: p.y + TICK / 2 } })
  return [{ kind: "line", layer, a, b }, t(a), t(b)]
}

/** The note, wrapped to the column: what it is, how to print, decision 2's rule, the fits, the USB cut-out. */
export function noteLines(hp: number, width: number, thickness: number, column: number): string[] {
  const paras = [
    "H7 SEED STACK FRONT PANEL: DRILLING TEMPLATE",
    `${hp} HP, ${fmt(width)} x ${fmt(PANEL_CASE.height.value)} mm, ${fmt(thickness)} mm stock, seen from the front.`,
    "Print at Actual Size / 100%, not Fit to Page.",
    "Hole sizes in mm: the data sheet's recommended panel cut-out where one is printed; otherwise the bushing's thread major diameter plus 0.5 mm; in both cases rounded up to the next 0.5 mm.",
    "At 1-6 drill ONE circle: POT where a pot is fitted, BTN where a button is.",
    "USB: the 24.0 circle is cut out and filed to the line, not drilled; drill its two 3.5 screw holes.",
    "Slots: 3.2 wide, for the M3 rail screws. A cross marks each centre for the punch.",
    "The DXF of this panel is a reference drawing, not a cut file.",
  ]
  const perLine = Math.floor(column / (NOTE_SIZE * CHAR_WIDTH))
  return paras.flatMap((p, i) => [...wrap(p, perLine), ...(i < paras.length - 1 ? [""] : [])]).filter((l, i, all) => !(l === "" && all[i - 1] === ""))
}

function wrap(text: string, n: number): string[] {
  const out: string[] = []
  let line = ""
  for (const w of text.split(" ")) {
    if (line.length > 0 && line.length + 1 + w.length > n) {
      out.push(line)
      line = w
    } else line = line.length === 0 ? w : `${line} ${w}`
  }
  if (line.length > 0) out.push(line)
  return out
}

function itemsOutside(d: PanelDrawing, rect: { minX: number; minY: number; maxX: number; maxY: number }): DrawingItem[] {
  const inside = (p: Point): boolean => p.x >= rect.minX - 1e-9 && p.x <= rect.maxX + 1e-9 && p.y >= rect.minY - 1e-9 && p.y <= rect.maxY + 1e-9
  return d.items.filter((it) => {
    if (it.kind === "circle") return !inside({ x: it.c.x - it.d / 2, y: it.c.y - it.d / 2 }) || !inside({ x: it.c.x + it.d / 2, y: it.c.y + it.d / 2 })
    if (it.kind === "line") return !inside(it.a) || !inside(it.b)
    if (it.kind === "arc") return !inside(it.start) || !inside(it.mid) || !inside(it.end)
    const w = it.text.length * it.size * CHAR_WIDTH
    const [dx, dy] = it.angle === 90 ? [it.size / 2, w / 2] : [it.left === true ? 0 : w / 2, it.size / 2]
    const x0 = it.left === true ? it.at.x : it.at.x - dx
    const x1 = it.left === true ? it.at.x + w : it.at.x + dx
    return !inside({ x: x0, y: it.at.y - dy }) || !inside({ x: x1, y: it.at.y + dy })
  })
}

const q = (s: string): string => `"${s.replace(/\\/g, "\\\\").replace(/"/g, '\\"')}"`
const n = (v: number): string => String(r6(v))
const xy = (tag: string, p: Point): string => `(${tag} ${n(p.x)} ${n(p.y)})`
const STROKE = "(stroke (width 0.1) (type solid))"

/** The board file's text: deterministic, so it regenerates byte-identically. */
export function boardText(d: PanelDrawing): string {
  const layerOf = (l: DrawingLayer): string => q(KICAD_LAYER[l].name)
  const lines = [
    "(kicad_pcb",
    "\t(version 20241229)",
    '\t(generator "h7-seed-stack-panel")',
    '\t(generator_version "10.0")',
    `\t(general (thickness ${n(PANEL_CASE.thickness.value)}))`,
    '\t(paper "USLetter" portrait)',
    "\t(layers",
    '\t\t(0 "F.Cu" signal)',
    '\t\t(2 "B.Cu" signal)',
    ...DRAWING_LAYERS.map((l) => `\t\t(${KICAD_LAYER[l].id} ${q(KICAD_LAYER[l].name)} user${l === KICAD_LAYER[l].name ? "" : ` ${q(l)}`})`),
    "\t)",
    "\t(setup (pad_to_mask_clearance 0))",
    '\t(net 0 "")',
    ...d.items.map((it) => {
      if (it.kind === "circle") return `\t(gr_circle ${xy("center", it.c)} ${xy("end", { x: it.c.x + it.d / 2, y: it.c.y })} ${STROKE} (fill no) (layer ${layerOf(it.layer)}))`
      if (it.kind === "line") return `\t(gr_line ${xy("start", it.a)} ${xy("end", it.b)} ${STROKE} (layer ${layerOf(it.layer)}))`
      if (it.kind === "arc") return `\t(gr_arc ${xy("start", it.start)} ${xy("mid", it.mid)} ${xy("end", it.end)} ${STROKE} (layer ${layerOf(it.layer)}))`
      const just = it.left === true ? " (justify left)" : ""
      return `\t(gr_text ${q(it.text)} (at ${n(it.at.x)} ${n(it.at.y)} ${n(it.angle)}) (layer ${layerOf(it.layer)}) (effects (font (size ${n(it.size)} ${n(it.size)}) (thickness ${n(it.size * 0.12)}))${just}))`
    }),
    ")",
    "",
  ]
  return lines.join("\n")
}

if (import.meta.main) process.stdout.write(boardText(panelDrawing()))
