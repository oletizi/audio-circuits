/**
 * SVG primitives for pot-legs-at-seed.ts and usb-plug-at-seed.ts. A `Page` collects elements and writes the file;
 * PNG rendering is `render`, which refuses loudly if rsvg-convert is missing rather than leaving a stale PNG.
 */
import { spawnSync } from "node:child_process"
import fs from "node:fs"

export interface Style { stroke?: string; width?: number; fill?: string; opacity?: number; dash?: string }
export interface TextOpt { size?: number; weight?: number; anchor?: "start" | "middle" | "end"; fill?: string; italic?: boolean; halo?: boolean }
export type Pt = readonly [number, number]

export const INK = "#1b1b1b"
const esc = (s: string): string => s.replace(/&/g, "&amp;").replace(/</g, "&lt;")
const n = (v: number): string => (Math.round(v * 100) / 100).toString()
const st = (s: Style): string =>
  `stroke="${s.stroke ?? "none"}" stroke-width="${s.width ?? 1}" fill="${s.fill ?? "none"}"` +
  (s.opacity === undefined ? "" : ` fill-opacity="${s.opacity}"`) + (s.dash === undefined ? "" : ` stroke-dasharray="${s.dash}"`)

export class Page {
  private readonly out: string[] = []
  constructor(readonly width: number, readonly height: number) {
    this.add(`<rect width="${width}" height="${height}" fill="#ffffff"/>`)
  }
  add(s: string): void { this.out.push(s) }
  line(x1: number, y1: number, x2: number, y2: number, s: Style): void { this.add(`<line x1="${n(x1)}" y1="${n(y1)}" x2="${n(x2)}" y2="${n(y2)}" ${st(s)}/>`) }
  rect(x1: number, y1: number, x2: number, y2: number, s: Style): void {
    this.add(`<rect x="${n(Math.min(x1, x2))}" y="${n(Math.min(y1, y2))}" width="${n(Math.abs(x2 - x1))}" height="${n(Math.abs(y2 - y1))}" ${st(s)}/>`)
  }
  circle(cx: number, cy: number, r: number, s: Style): void { this.add(`<circle cx="${n(cx)}" cy="${n(cy)}" r="${n(r)}" ${st(s)}/>`) }
  poly(pts: readonly Pt[], s: Style): void { this.add(`<path d="M${pts.map(([x, y]) => `${n(x)},${n(y)}`).join(" L")} Z" ${st(s)}/>`) }
  text(x: number, y: number, s: string, o: TextOpt = {}): void {
    const halo = o.halo === false ? "" : ' stroke="#ffffff" stroke-width="3.5" paint-order="stroke" stroke-linejoin="round"'
    this.add(`<text x="${n(x)}" y="${n(y)}" font-size="${o.size ?? 13}" font-weight="${o.weight ?? 400}" text-anchor="${o.anchor ?? "start"}" fill="${o.fill ?? INK}"${o.italic === true ? ' font-style="italic"' : ""}${halo}>${esc(s)}</text>`)
  }
  /** A label with a leader to a point; the leader leaves the label's approximate box at its nearest point. */
  callout(lx: number, ly: number, px: number, py: number, s: string, o: TextOpt = {}): void {
    const size = o.size ?? 13
    const w = s.length * size * 0.54
    const x0 = (o.anchor === "end" ? lx - w : o.anchor === "middle" ? lx - w / 2 : lx) - 4
    const sx = Math.min(Math.max(px, x0), x0 + w + 8)
    const sy = Math.min(Math.max(py, ly - size - 2), ly + 5)
    this.line(sx, sy, px, py, { stroke: "#444444", width: 1 })
    this.circle(px, py, 2.2, { fill: "#444444" })
    this.text(lx, ly, s, o)
  }
  /** A dimension line with arrowheads between two points, its label at `lx, ly`. */
  dim(x1: number, y1: number, x2: number, y2: number, label: string, lx: number, ly: number, o: TextOpt = {}): void {
    this.add(`<line x1="${n(x1)}" y1="${n(y1)}" x2="${n(x2)}" y2="${n(y2)}" stroke="${o.fill ?? INK}" stroke-width="1.3" marker-start="url(#arr)" marker-end="url(#arr)"/>`)
    this.text(lx, ly, label, { size: 13, weight: 700, ...o })
  }
  /** A numbered marker: a ring at the spot and a numbered disc beside it, joined by a leader. */
  marker(px: number, py: number, r: number, k: number, dx: number, dy: number, colour: string): void {
    this.circle(px, py, r, { stroke: colour, width: 2.4 })
    const [mx, my] = [px + dx, py + dy]
    const len = Math.hypot(dx, dy)
    this.line(px + (dx / len) * r, py + (dy / len) * r, mx - (dx / len) * 11, my - (dy / len) * 11, { stroke: colour, width: 1.6 })
    this.circle(mx, my, 11, { fill: colour })
    this.add(`<text x="${n(mx)}" y="${n(my + 5)}" font-size="14" font-weight="700" text-anchor="middle" fill="#ffffff">${k}</text>`)
  }
  svg(): string {
    const defs =
      "<defs>" +
      '<marker id="arr" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="8" markerHeight="8" orient="auto-start-reverse"><path d="M0,0 L10,5 L0,10 z" fill="#1b1b1b"/></marker>' +
      '<pattern id="hatch" width="9" height="9" patternUnits="userSpaceOnUse" patternTransform="rotate(45)"><rect width="9" height="9" fill="#ffffff" fill-opacity="0.55"/><line x1="0" y1="0" x2="0" y2="9" stroke="#8a1c1c" stroke-width="2.2"/></pattern>' +
      "</defs>"
    return `<svg xmlns="http://www.w3.org/2000/svg" width="${this.width}" height="${this.height}" viewBox="0 0 ${this.width} ${this.height}" font-family="Helvetica, Arial, sans-serif">${defs}${this.out.join("\n")}</svg>\n`
  }
}

/** Writes `<stem>.svg` and renders `<stem>.png` at twice the size with rsvg-convert. */
export function writeAndRender(page: Page, stem: string): void {
  fs.writeFileSync(`${stem}.svg`, page.svg())
  const run = spawnSync("rsvg-convert", ["-z", "2", "-o", `${stem}.png`, `${stem}.svg`], { encoding: "utf8" })
  if (run.error !== undefined || run.status !== 0) {
    throw new Error(`rsvg-convert did not render ${stem}.png (${run.error?.message ?? run.stderr}); install librsvg (brew install librsvg). The PNG is not left stale silently.`)
  }
  console.log(`wrote ${stem}.svg and ${stem}.png`)
}
