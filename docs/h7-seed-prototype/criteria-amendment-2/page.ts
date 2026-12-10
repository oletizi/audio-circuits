/**
 * The page for ./criteria-amendment-2.ts, on ../pot-legs-at-seed/svg.ts's `Page`. Every label goes through `label`
 * (or `callout`), which records its approximate box; `overlaps` lists every pair of boxes that meet, and the generator
 * prints the list (the brief's label check).
 */
import type { Rect } from "../../../circuits/h7-seed-prototype/layout/pose.ts"
import { INK, Page, type TextOpt } from "../pot-legs-at-seed/svg.ts"

export const pg = new Page(2560, 4540)
export { INK }

/** Colours: old is faint grey and dashed throughout; each new thing has one solid colour. */
export const C: Readonly<Record<"ghost" | "ghostFill" | "pot" | "pad" | "button" | "seed" | "tall" | "codec" | "over" | "board" | "hung", string>> = {
  ghost: "#a6a6a6",
  ghostFill: "#efefef",
  pot: "#6a3d9a",
  pad: "#b07a1a",
  button: "#a8772a",
  seed: "#2f7d3a",
  tall: "#c25a00",
  codec: "#1f6f8b",
  over: "#c62828",
  board: "#7fae7f",
  hung: "#3b5775",
}

const boxes: { s: string; r: Rect }[] = []
const widthOf = (s: string, size: number): number => s.length * size * 0.55

export function label(x: number, y: number, s: string, o: TextOpt = {}): void {
  const size = o.size ?? 13
  const w = widthOf(s, size)
  const x0 = o.anchor === "end" ? x - w : o.anchor === "middle" ? x - w / 2 : x
  boxes.push({ s, r: { xMin: x0, xMax: x0 + w, yMin: y - size * 0.8, yMax: y + size * 0.22 } })
  pg.text(x, y, s, o)
}

/** A label with a leader to (px, py); the leader leaves the label's box at its nearest point. */
export function callout(lx: number, ly: number, px: number, py: number, s: string, o: TextOpt = {}, colour = "#444444"): void {
  const size = o.size ?? 13
  const w = widthOf(s, size)
  const x0 = (o.anchor === "end" ? lx - w : o.anchor === "middle" ? lx - w / 2 : lx) - 3
  pg.line(Math.min(Math.max(px, x0), x0 + w + 6), Math.min(Math.max(py, ly - size - 1), ly + 4), px, py, { stroke: colour, width: 1 })
  pg.circle(px, py, 2.4, { fill: colour })
  label(lx, ly, s, o)
}

/** Every pair of recorded label boxes that meet. */
export function overlaps(): readonly string[] {
  const out: string[] = []
  for (let i = 0; i < boxes.length; i++) {
    for (let j = i + 1; j < boxes.length; j++) {
      const a = boxes[i]
      const b = boxes[j]
      if (a === undefined || b === undefined) continue
      if (a.r.xMin < b.r.xMax && b.r.xMin < a.r.xMax && a.r.yMin < b.r.yMax && b.r.yMin < a.r.yMax) out.push(`"${a.s}" and "${b.s}"`)
    }
  }
  return out
}
export const labelCount = (): number => boxes.length
/** Labels whose box runs past the page edge. */
export function offPage(): readonly string[] {
  return boxes.filter((b) => b.r.xMin < 0 || b.r.xMax > pg.width || b.r.yMin < 0 || b.r.yMax > pg.height).map((b) => `"${b.s}"`)
}
