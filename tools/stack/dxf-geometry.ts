/**
 * A DXF's entities by layer (plan 3 Task 6), read from its ENTITIES section, and the frame transform to the page:
 * kicad-cli writes DXF in millimetres with y up from the page's top edge (a page point (x, y) is written (x, -y)), so
 * `toPage` negates y. Every entity kind found is kept, so an unexpected one is visible rather than skipped.
 */
import fs from "node:fs"
import type { Point } from "../../circuits/h7-seed-stack/panel/geometry.ts"

export type DxfEntity =
  | { readonly kind: "LINE"; readonly layer: string; readonly a: Point; readonly b: Point }
  | { readonly kind: "CIRCLE"; readonly layer: string; readonly c: Point; readonly r: number }
  | { readonly kind: "ARC"; readonly layer: string; readonly c: Point; readonly r: number; readonly start: number; readonly end: number }
  | { readonly kind: "OTHER"; readonly layer: string; readonly type: string }

/** DXF (y up) to the page frame (y down); its own inverse. */
export const toPage = (p: Point): Point => ({ x: p.x, y: -p.y })

export function parseDxf(text: string): DxfEntity[] {
  const lines = text.split(/\r?\n/)
  const pairs: Array<[number, string]> = []
  for (let i = 0; i + 1 < lines.length; i += 2) pairs.push([Number((lines[i] ?? "").trim()), (lines[i + 1] ?? "").trim()])
  const start = pairs.findIndex(([c, v], k) => c === 2 && v === "ENTITIES" && pairs[k - 1]?.[1] === "SECTION")
  if (start < 0) throw new Error("dxf-geometry: no ENTITIES section")
  const out: DxfEntity[] = []
  let k = start + 1
  while (k < pairs.length) {
    const [code, value] = pairs[k] ?? [0, ""]
    if (code === 0 && value === "ENDSEC") break
    if (code !== 0) {
      k++
      continue
    }
    const fields = new Map<number, string>()
    k++
    while (k < pairs.length && pairs[k]?.[0] !== 0) {
      const [c, v] = pairs[k] ?? [0, ""]
      if (!fields.has(c)) fields.set(c, v)
      k++
    }
    const f = (c: number): number => {
      const v = Number(fields.get(c))
      if (!Number.isFinite(v)) throw new Error(`dxf-geometry: ${value} has no number in group ${c}`)
      return v
    }
    const layer = fields.get(8) ?? ""
    if (value === "LINE") out.push({ kind: "LINE", layer, a: toPage({ x: f(10), y: f(20) }), b: toPage({ x: f(11), y: f(21) }) })
    else if (value === "CIRCLE") out.push({ kind: "CIRCLE", layer, c: toPage({ x: f(10), y: f(20) }), r: f(40) })
    else if (value === "ARC") out.push({ kind: "ARC", layer, c: toPage({ x: f(10), y: f(20) }), r: f(40), start: f(50), end: f(51) })
    else out.push({ kind: "OTHER", layer, type: value })
  }
  return out
}

export const readDxf = (file: string): DxfEntity[] => parseDxf(fs.readFileSync(file, "utf8"))
