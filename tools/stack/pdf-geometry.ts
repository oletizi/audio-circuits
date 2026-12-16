/**
 * A PDF's vector geometry and text, in millimetres on the page with y down (plan 3 Task 6): paths read through
 * `pdftocairo -svg`, text boxes through `pdftotext -bbox`. A closed path of four cubic curves is a circle, its centre the
 * mean of its four on-curve points and its diameter the mean of the two spans; every straight piece is a segment; any
 * other curve is kept as an arc by its end points. Glyphs are not geometry and are not read as paths.
 */
import { execFileSync } from "node:child_process"
import type { Point } from "../../circuits/h7-seed-stack/panel/geometry.ts"

export const MM_PER_PT = 25.4 / 72

export interface PdfText {
  readonly text: string
  readonly minX: number
  readonly minY: number
  readonly maxX: number
  readonly maxY: number
}

export interface PdfGeometry {
  readonly page: { readonly width: number; readonly height: number }
  readonly circles: ReadonlyArray<{ readonly c: Point; readonly d: number }>
  readonly segments: ReadonlyArray<{ readonly a: Point; readonly b: Point }>
  readonly arcs: ReadonlyArray<{ readonly a: Point; readonly b: Point }>
  readonly texts: readonly PdfText[]
}

const num = (s: string | undefined): number => {
  const v = Number(s)
  if (!Number.isFinite(v)) throw new Error(`pdf-geometry: "${s}" is not a number in the SVG`)
  return v
}

export function pathsFromSvg(svg: string): Omit<PdfGeometry, "texts"> {
  const head = /<svg[^>]*width="([\d.]+)pt" height="([\d.]+)pt"/.exec(svg)
  if (head === null) throw new Error("pdf-geometry: the SVG states no page size in pt")
  const page = { width: num(head[1]) * MM_PER_PT, height: num(head[2]) * MM_PER_PT }
  const defsEnd = svg.indexOf("</defs>")
  const body = defsEnd < 0 ? svg : svg.slice(defsEnd)
  const circles: Array<{ c: Point; d: number }> = []
  const segments: Array<{ a: Point; b: Point }> = []
  const arcs: Array<{ a: Point; b: Point }> = []
  for (const m of body.matchAll(/<path\b([^>]*)\/?>/g)) {
    const attrs = m[1] ?? ""
    const d = /\sd="([^"]*)"/.exec(attrs)?.[1]
    if (d === undefined) continue
    const t = /transform="matrix\(([^)]*)\)"/.exec(attrs)?.[1]?.split(/[ ,]+/).map(num) ?? [1, 0, 0, 1, 0, 0]
    const [a = 1, b = 0, c = 0, dd = 1, e = 0, f = 0] = t
    const map = (x: number, y: number): Point => ({ x: (a * x + c * y + e) * MM_PER_PT, y: (b * x + dd * y + f) * MM_PER_PT })
    const tokens = d.match(/[MLCZmlcz]|-?[\d.]+(?:e-?\d+)?/g) ?? []
    const cmds: Array<{ op: string; pts: Point[] }> = []
    let i = 0
    while (i < tokens.length) {
      const op = tokens[i++] ?? ""
      const count = op === "M" || op === "L" ? 1 : op === "C" ? 3 : 0
      if (!/^[MLCZ]$/.test(op)) throw new Error(`pdf-geometry: unexpected path command "${op}"`)
      const pts: Point[] = []
      for (let k = 0; k < count; k++) pts.push(map(num(tokens[i++]), num(tokens[i++])))
      cmds.push({ op, pts })
    }
    const curves = cmds.filter((x) => x.op === "C")
    const first = cmds[0]?.pts[0]
    const last = curves[curves.length - 1]?.pts[2]
    if (cmds.length >= 5 && cmds[0]?.op === "M" && curves.length === 4 && cmds.every((x) => x.op === "M" || x.op === "C" || x.op === "Z") && first !== undefined && last !== undefined && Math.hypot(first.x - last.x, first.y - last.y) < 1e-3) {
      const on = [first, curves[0]?.pts[2], curves[1]?.pts[2], curves[2]?.pts[2]].filter((p): p is Point => p !== undefined)
      const cx = on.reduce((s, p) => s + p.x, 0) / 4
      const cy = on.reduce((s, p) => s + p.y, 0) / 4
      const span = (p: Point | undefined, q: Point | undefined): number => (p === undefined || q === undefined ? 0 : Math.hypot(p.x - q.x, p.y - q.y))
      circles.push({ c: { x: cx, y: cy }, d: (span(on[0], on[2]) + span(on[1], on[3])) / 2 })
      continue
    }
    let at: Point | undefined
    let start: Point | undefined
    for (const x of cmds) {
      if (x.op === "M") at = start = x.pts[0]
      else if (x.op === "L" && at !== undefined && x.pts[0] !== undefined) {
        segments.push({ a: at, b: x.pts[0] })
        at = x.pts[0]
      } else if (x.op === "C" && at !== undefined && x.pts[2] !== undefined) {
        arcs.push({ a: at, b: x.pts[2] })
        at = x.pts[2]
      } else if (x.op === "Z" && at !== undefined && start !== undefined && Math.hypot(at.x - start.x, at.y - start.y) > 1e-6) {
        segments.push({ a: at, b: start })
        at = start
      }
    }
  }
  return { page, circles, segments, arcs }
}

/** Words grouped into texts: words on one baseline closer than `gap` mm are one text. */
export function textsFromBbox(xml: string, gap = 2.0): PdfText[] {
  const words = [...xml.matchAll(/<word xMin="([\d.]+)" yMin="([\d.]+)" xMax="([\d.]+)" yMax="([\d.]+)">([^<]*)<\/word>/g)].map((m) => ({
    text: (m[5] ?? "").replace(/&amp;/g, "&").replace(/&lt;/g, "<").replace(/&gt;/g, ">").replace(/&quot;/g, '"').replace(/&apos;/g, "'"),
    minX: num(m[1]) * MM_PER_PT, minY: num(m[2]) * MM_PER_PT, maxX: num(m[3]) * MM_PER_PT, maxY: num(m[4]) * MM_PER_PT,
  }))
  const out: PdfText[] = []
  for (const w of words) {
    const prev = out[out.length - 1]
    const sameLine = prev !== undefined && Math.abs((prev.minY + prev.maxY) / 2 - (w.minY + w.maxY) / 2) < 0.3 && w.minX - prev.maxX < gap && w.minX >= prev.minX
    if (prev !== undefined && sameLine) out[out.length - 1] = { text: `${prev.text} ${w.text}`, minX: prev.minX, minY: Math.min(prev.minY, w.minY), maxX: w.maxX, maxY: Math.max(prev.maxY, w.maxY) }
    else out.push(w)
  }
  return out
}

export function readPdf(pdf: string): PdfGeometry {
  const svg = execFileSync("pdftocairo", ["-svg", pdf, "-"], { encoding: "utf8", maxBuffer: 1 << 28 })
  const xml = execFileSync("pdftotext", ["-bbox", pdf, "-"], { encoding: "utf8", maxBuffer: 1 << 28 })
  return { ...pathsFromSvg(svg), texts: textsFromBbox(xml) }
}
