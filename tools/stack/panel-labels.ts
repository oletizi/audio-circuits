/**
 * Where the panel drawing's labels and legends go (plan 3 Task 6): each next to the opening or part it names, so that it
 * is nearer that one than any other (the template test checks the same rule on the exported PDF), clear of every opening,
 * of every other text, and wholly inside or wholly outside the panel's outline. A text that finds no such place is
 * refused, never dropped or overlapped.
 */
import type { Point } from "../../circuits/h7-seed-stack/panel/geometry.ts"

/** KiCad's stroke font: a character's advance is about 0.85 of the text size; a bound used for layout only. */
export const CHAR_WIDTH = 0.85

export interface Rect {
  readonly minX: number
  readonly minY: number
  readonly maxX: number
  readonly maxY: number
}

export interface Site {
  readonly id: string
  readonly c: Point
  /** The radius a text is kept outside of, and measured to: an opening's (the larger at a fit pair), or a part's front reach for a legend. */
  readonly r: number
  readonly labels: ReadonlyArray<{ readonly layer: "LABELS" | "LEGENDS" | "POT_FIT" | "BUTTON_FIT"; readonly text: string }>
}

export type TextBox = Rect

export interface PlaceOptions {
  readonly size: number
  readonly printable: Rect
  readonly panelRect: Rect
  /** Hold each text nearer its own site than any other in the list it is placed among. */
  readonly nearest: boolean
  /** More sites whose disks a text must stay clear of. */
  readonly avoid?: readonly Site[]
}

const DIRECTIONS: readonly Point[] = [
  { x: 0, y: 1 }, { x: 0, y: -1 }, { x: 1, y: 0 }, { x: -1, y: 0 },
  { x: Math.SQRT1_2, y: Math.SQRT1_2 }, { x: -Math.SQRT1_2, y: Math.SQRT1_2 }, { x: Math.SQRT1_2, y: -Math.SQRT1_2 }, { x: -Math.SQRT1_2, y: -Math.SQRT1_2 },
]
const GAPS = [0.6, 1.5, 3, 5]
const CLEAR = 0.4

/** The distance from a point to a site, measured to its edge. */
export const distanceToSite = (p: Point, s: { readonly c: Point; readonly r: number }): number => Math.hypot(p.x - s.c.x, p.y - s.c.y) - s.r

const overlaps = (a: Rect, b: Rect, gap: number): boolean => a.minX < b.maxX + gap && b.minX < a.maxX + gap && a.minY < b.maxY + gap && b.minY < a.maxY + gap
const within = (a: Rect, b: Rect): boolean => a.minX >= b.minX && a.maxX <= b.maxX && a.minY >= b.minY && a.maxY <= b.maxY
const disjoint = (a: Rect, b: Rect): boolean => !overlaps(a, b, 0)
function hitsDisk(r: Rect, s: Site): boolean {
  const x = Math.max(r.minX, Math.min(s.c.x, r.maxX))
  const y = Math.max(r.minY, Math.min(s.c.y, r.maxY))
  return Math.hypot(x - s.c.x, y - s.c.y) < s.r + CLEAR
}
const r3 = (v: number): number => Math.round(v * 1000) / 1000

export function placeText(site: Site, among: readonly Site[], placed: TextBox[], o: PlaceOptions) {
  return site.labels.map((label) => {
    const w = label.text.length * o.size * CHAR_WIDTH
    const h = o.size
    for (const gap of GAPS) {
      for (const d of DIRECTIONS) {
        const c = { x: r3(site.c.x + d.x * (site.r + gap) + d.x * (w / 2)), y: r3(site.c.y + d.y * (site.r + gap) + d.y * (h / 2)) }
        const box = { minX: c.x - w / 2, maxX: c.x + w / 2, minY: c.y - h / 2, maxY: c.y + h / 2 }
        if (!within(box, o.printable)) continue
        if (!within(box, o.panelRect) && !disjoint(box, o.panelRect)) continue
        if ([...among, ...(o.avoid ?? [])].some((s) => hitsDisk(box, s))) continue
        if (placed.some((p) => overlaps(p, box, CLEAR))) continue
        if (o.nearest) {
          const own = distanceToSite(c, site)
          if (among.some((s) => s.id !== site.id && distanceToSite(c, s) < own + 0.5)) continue
        }
        placed.push(box)
        return { kind: "text" as const, layer: label.layer, at: c, text: label.text, size: o.size, angle: 0 }
      }
    }
    if (process.env["PANEL_LABELS_DEBUG"] !== undefined) debug(site, label.text, w, h, among, placed, o)
    throw new Error(`panel-labels: no place for "${label.text}" beside ${site.id}: every candidate overlaps an opening or another text, leaves the page, straddles the outline or is nearer another opening`)
  })
}

function debug(site: Site, text: string, w: number, h: number, among: readonly Site[], placed: readonly TextBox[], o: PlaceOptions): void {
  for (const gap of GAPS.slice(0, 2)) for (const d of DIRECTIONS) {
    const c = { x: site.c.x + d.x * (site.r + gap) + d.x * (w / 2), y: site.c.y + d.y * (site.r + gap) + d.y * (h / 2) }
    const box = { minX: c.x - w / 2, maxX: c.x + w / 2, minY: c.y - h / 2, maxY: c.y + h / 2 }
    const why = [
      within(box, o.printable) ? "" : "page",
      within(box, o.panelRect) || disjoint(box, o.panelRect) ? "" : "straddles",
      [...among, ...(o.avoid ?? [])].filter((s) => hitsDisk(box, s)).map((s) => `disk ${s.id}`).join(","),
      placed.some((p) => overlaps(p, box, CLEAR)) ? "text" : "",
      among.filter((s) => s.id !== site.id && distanceToSite(c, s) < distanceToSite(c, site) + 0.5).map((s) => `nearer ${s.id}`).join(","),
    ].filter((x) => x !== "")
    console.error(text, gap, d.x.toFixed(2), d.y.toFixed(2), why.join(" "))
  }
}
