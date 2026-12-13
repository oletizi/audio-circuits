/**
 * Draws one page for the owner: the Daisy Seed turned to eight orientations with its two sockets, each in a small
 * plan SEEN FROM BELOW (back plate off; x mirrored so the left wall is on the right), the same view as
 * `../usb-c-access.png`. Each view shows the box, the main board's edge, the underside part bodies, the Seed, the
 * USB-C plug's space (hatched where clear, shaded where it meets a part body or wall in its z band) and our own
 * module's outline (dashed), rotated with the sockets.
 *
 * Every figure comes from `./study.ts`, which reads `circuits/h7-seed-prototype/layout/`; nothing is typed in.
 * Run: bun docs/h7-seed-prototype/seed-rotation/seed-rotation.ts   (writes seed-rotation.svg beside this file)
 */
import fs from "node:fs"
import path from "node:path"
import { BOX } from "../../../circuits/h7-seed-prototype/layout/box.ts"
import { MAIN_OUTLINE } from "../../../circuits/h7-seed-prototype/layout/outline.ts"
import type { Point } from "../../../circuits/h7-seed-prototype/layout/pose.ts"
import type { Poly } from "./geometry.ts"
import { ANGLES, OBSTACLES, orient, PLUG_HALF_WIDTH, PLUG_LENGTH, PLUG_VOLUME, POT_BODIES, SEED_CENTRE, type Orientation } from "./study.ts"

const fmt = (v: number): string => v.toFixed(2)
const num = (v: number): string => v.toFixed(1)
const esc = (t: string): string => t.replace(/&/g, "&amp;").replace(/</g, "&lt;")
const INK = "#1b1b1b"
const out: string[] = []
const add = (s: string): void => { out.push(s) }

function text(x: number, y: number, t: string, o: { anchor?: "start" | "middle" | "end"; size?: number; weight?: number; halo?: boolean; rotate?: number } = {}): void {
  const halo = o.halo === false ? "" : ' stroke="#ffffff" stroke-width="3" paint-order="stroke" stroke-linejoin="round"'
  const rot = o.rotate === undefined ? "" : ` transform="rotate(${o.rotate} ${num(x)} ${num(y)})"`
  add(`<text x="${num(x)}" y="${num(y)}" text-anchor="${o.anchor ?? "start"}" font-size="${o.size ?? 12}" font-weight="${o.weight ?? 400}" fill="${INK}"${halo}${rot}>${esc(t)}</text>`)
}

// ---------------------------------------------------------------- one view
const S = 3.4
const WALL = BOX.walls.value
const MARGIN = 7
const V = { xMin: -WALL - MARGIN, xMax: BOX.insideX.value + WALL + MARGIN, yMin: -WALL - MARGIN, yMax: BOX.insideY.value + WALL + MARGIN }
const VW = (V.xMax - V.xMin) * S
const VH = (V.yMax - V.yMin) * S

function drawView(o: Orientation, x0: number, y0: number, id: string): void {
  const PX = (x: number): number => x0 + (V.xMax - x) * S
  const PY = (y: number): number => y0 + (y - V.yMin) * S
  const pts = (p: Poly): string => p.map((q) => `${num(PX(q.x))},${num(PY(q.y))}`).join(" ")
  const poly = (p: Poly, fill: string, stroke: string, sw: number, dash = ""): void =>
    add(`<polygon points="${pts(p)}" fill="${fill}" stroke="${stroke}" stroke-width="${sw}"${dash ? ` stroke-dasharray="${dash}"` : ""}/>`)
  const rect = (xMin: number, xMax: number, yMin: number, yMax: number, fill: string): void =>
    poly([{ x: xMin, y: yMin }, { x: xMax, y: yMin }, { x: xMax, y: yMax }, { x: xMin, y: yMax }], fill, INK, 0.8)

  add(`<clipPath id="${id}"><rect x="${num(x0)}" y="${num(y0)}" width="${num(VW)}" height="${num(VH)}"/></clipPath>`)
  add(`<g clip-path="url(#${id})">`)
  add(`<rect x="${num(x0)}" y="${num(y0)}" width="${num(VW)}" height="${num(VH)}" fill="#ffffff"/>`)
  poly(MAIN_OUTLINE.slice(0, -1), "#e9edf2", "#3b5775", 1.2)
  const X = BOX.insideX.value
  const Y = BOX.insideY.value
  rect(-WALL, 0, -WALL, Y + WALL, "#b9b9b9")
  rect(X, X + WALL, -WALL, Y + WALL, "#b9b9b9")
  rect(-WALL, X + WALL, -WALL, 0, "#b9b9b9")
  rect(-WALL, X + WALL, Y, Y + WALL, "#b9b9b9")
  for (const b of POT_BODIES) add(`<circle cx="${num(PX(b.c.x))}" cy="${num(PY(b.c.y))}" r="${num(b.r * S)}" fill="none" stroke="#7d8fa3" stroke-width="0.8" stroke-dasharray="1.5 2.5"/>`)
  for (const s of OBSTACLES) {
    if (s.kind === "courtyard") poly(s.poly, "none", "#8a8a8a", 0.7, "4 2")
    else if (s.kind === "body") poly(s.poly, "#f4e3b8", INK, 0.8)
    else if (s.kind === "hung") poly(s.poly, "#e3d4ee", INK, 0.8)
  }
  poly(o.seed, "#cfe6d2", INK, 1.1)
  poly(o.usb, "#dcdcdc", INK, 1.0)
  for (const s of o.sockets) poly(s.poly, "#a9b4bf", INK, 0.8)
  poly(o.plug, "url(#hatch)", "#8a1c1c", 1.2)
  for (const p of o.plugShaded) poly(p, "#d62828", "#8a1c1c", 1.0)
  poly(o.module, "none", "#1f3f8f", 1.4, "7 4")
  add("</g>")
  add(`<rect x="${num(x0)}" y="${num(y0)}" width="${num(VW)}" height="${num(VH)}" fill="none" stroke="#999999" stroke-width="0.8"/>`)

  // part names: one per underside body and hung board, at the body's centre
  const named = new Set<string>()
  for (const s of OBSTACLES) {
    if ((s.kind !== "body" && s.kind !== "hung") || s.label.endsWith("rear tab") || named.has(s.ref)) continue
    named.add(s.ref)
    const c = s.poly.reduce((a: Point, q) => ({ x: a.x + q.x / s.poly.length, y: a.y + q.y / s.poly.length }), { x: 0, y: 0 })
    text(PX(c.x), PY(c.y) + 3, s.kind === "hung" ? s.ref.replace(" hung board", "") : s.ref, { anchor: "middle", size: 9 })
  }
  text(PX(SEED_CENTRE.x), PY(SEED_CENTRE.y) + 4, "Seed", { anchor: "middle", size: 11, weight: 700 })

  // wall names outside the frame: seen from below, the left wall is on the right
  const mid = (a: number, b: number): number => (a + b) / 2
  text(x0 + VW + 6, PY(mid(0, Y)), "left wall", { anchor: "middle", size: 10, rotate: 90, halo: false })
  text(x0 - 4, PY(mid(0, Y)), "right wall", { anchor: "middle", size: 10, rotate: -90, halo: false })
  text(x0 + VW / 2, y0 - 4, "rear wall", { anchor: "middle", size: 10, halo: false })
  text(x0 + VW / 2, y0 + VH + 12, "front wall", { anchor: "middle", size: 10, halo: false })

  // caption
  const cy = y0 + VH + 32
  text(x0, cy, `${o.angle}°: the USB-C mouth faces ${o.faces}`, { size: 13, weight: 700, halo: false })
  const corner = o.cornerFirst !== undefined && o.cornerFirst < o.free ? `; a corner boss allowance at ${fmt(o.cornerFirst)}` : ""
  text(x0, cy + 17, `Straight plug: ${fmt(o.free)} free, then the ${o.firstHit}${corner}`, { size: 12, halo: false })
  text(x0, cy + 33, `Full ${fmt(PLUG_LENGTH)} overmold fits: ${o.fullFits ? "yes" : "no"}.  Our module fits: ${o.moduleFits ? "yes" : "no"}`, { size: 12, halo: false })
}

// ---------------------------------------------------------------- page
const COLS = 4
const GX = 44
const GY = 100
const LEFT = 40
const TOP = 140
const W = LEFT * 2 + COLS * VW + (COLS - 1) * GX
const ROWS = Math.ceil(ANGLES.length / COLS)
const KEY_Y = TOP + ROWS * (VH + GY) + 10
const H = KEY_Y + 120

add(`<rect width="${num(W)}" height="${num(H)}" fill="#ffffff"/>`)
text(LEFT, 40, "Seed orientation and the USB-C plug, seen from below", { size: 24, weight: 700, halo: false })
text(LEFT, 64, `The Seed and its sockets J1, J2 are turned about the Seed's plan centre (${fmt(SEED_CENTRE.x)}, ${fmt(SEED_CENTRE.y)}). Angles count counter-clockwise as seen from above, which is clockwise in these views from below.`, { size: 13, halo: false })
text(LEFT, 82, `Plug space: ${fmt(PLUG_HALF_WIDTH * 2)} wide, ${fmt(PLUG_VOLUME.zMax - PLUG_VOLUME.zMin)} tall (z ${fmt(PLUG_VOLUME.zMin)} to ${fmt(PLUG_VOLUME.zMax)}), ${fmt(PLUG_LENGTH)} long from the socket mouth. "Free" is the straight length before the first part body or wall in that z band.`, { size: 13, halo: false })
text(LEFT, 100, "Every view: back plate off, looking up at the main board. Left and right are swapped: the left wall is on the right of each view. Panel parts do not move.", { size: 13, halo: false })

ANGLES.forEach((a, i) => {
  const c = i % COLS
  const r = Math.floor(i / COLS)
  drawView(orient(a), LEFT + c * (VW + GX), TOP + r * (VH + GY), `v${a}`)
})

const key: [string, string, string][] = [
  ["url(#hatch)", "#8a1c1c", "the USB-C plug's space, where it is clear"],
  ["#d62828", "#8a1c1c", "the part of the plug's space a part body or a wall already fills"],
  ["#cfe6d2", INK, "the Daisy Seed's board; grey: its USB-C socket and its sockets J1, J2"],
  ["none", "#1f3f8f", "our own module's outline, turned with the sockets (dashed)"],
  ["#f4e3b8", INK, "underside part bodies (jacks, DC jack, relays); dashed grey: their courtyards"],
  ["#e3d4ee", INK, "the hung footswitch boards"],
  ["none", "#7d8fa3", "pot bodies on the top face, behind the board (dotted)"],
  ["#b9b9b9", INK, "box walls; pale blue: the main board"],
]
text(LEFT, KEY_Y, "KEY", { size: 13, weight: 700, halo: false })
key.forEach(([fill, stroke, t], i) => {
  const kx = LEFT + Math.floor(i / 4) * 720
  const ky = KEY_Y + 14 + (i % 4) * 24
  const dash = stroke === "#1f3f8f" ? ' stroke-dasharray="7 4"' : stroke === "#7d8fa3" ? ' stroke-dasharray="1.5 2.5"' : ""
  add(`<rect x="${kx}" y="${ky}" width="34" height="16" fill="${fill}" stroke="${stroke}" stroke-width="1.3"${dash}/>`)
  text(kx + 44, ky + 13, t, { size: 12, halo: false })
})

const defs =
  "<defs>" +
  '<pattern id="hatch" width="6" height="6" patternUnits="userSpaceOnUse" patternTransform="rotate(45)"><rect width="6" height="6" fill="#ffffff" fill-opacity="0.55"/><line x1="0" y1="0" x2="0" y2="6" stroke="#8a1c1c" stroke-width="1.6"/></pattern>' +
  "</defs>"
const shadedOpacity = (t: string): string => t.replace(/fill="#d62828"/g, 'fill="#d62828" fill-opacity="0.45"')
const svg = shadedOpacity(`<svg xmlns="http://www.w3.org/2000/svg" width="${num(W)}" height="${num(H)}" viewBox="0 0 ${num(W)} ${num(H)}" font-family="Helvetica, Arial, sans-serif">${defs}${out.join("\n")}</svg>\n`)
const target = path.join(import.meta.dir, "seed-rotation.svg")
fs.writeFileSync(target, svg)
console.log(`wrote ${target}`)
