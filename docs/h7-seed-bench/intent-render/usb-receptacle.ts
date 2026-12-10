/**
 * A close view of the bench board's rear (east) edge for the owner (h7 Seed bench board plan, Task 9 fix round 2,
 * controller ruling R19): the Daisy Seed with its socket strips and its three volumes, J19 (the board's own USB-C
 * socket, a locked anchor under R19) with its plug's volume, the board edge and the nearby mounting hole, labelled in
 * plain words. It is the picture the controller sends with the question about J19's anchoring.
 *
 *     bun docs/h7-seed-bench/intent-render/usb-receptacle.ts
 *
 * writes drafted/h7-seed-bench/h7-seed-bench/renders/usb-receptacle.svg and .png (rsvg-convert). Nothing positional is
 * typed in: the outline size (OUTLINE_SIZE), the Seed's pose and volumes (seed-pose.ts, layout-data.ts), J19's pose and
 * courtyard (usb-receptacle.ts) and the hole rule (placement-rules.json) are read. Nothing here judges the drawing.
 */
import { spawnSync } from "node:child_process"
import fs from "node:fs"
import path from "node:path"
import { benchLayoutData } from "../../../circuits/h7-seed-bench/layout/layout-data.ts"
import { OUTLINE_SIZE } from "../../../circuits/h7-seed-bench/layout/outline-size.ts"
import { seedPose } from "../../../circuits/h7-seed-bench/layout/seed-pose.ts"
import { benchSocketPoses, socketPad } from "../../../circuits/h7-seed-bench/layout/seed.ts"
import { J19_MOUTH, usbMouth, usbReceptaclePose } from "../../../circuits/h7-seed-bench/layout/usb-receptacle.ts"
import { benchSeedOutline } from "../../../circuits/h7-seed-bench/layout/volumes.ts"
import { mountingHoleRule, mountingHoles } from "../../../tools/pcb/mounting-hardware.ts"

const DIR = path.resolve(import.meta.dir, "../../../drafted/h7-seed-bench/h7-seed-bench")
const RULE = mountingHoleRule(JSON.parse(fs.readFileSync(path.join(DIR, "placement-rules.json"), "utf8")), "placement-rules.json")
const W = OUTLINE_SIZE.width
const H = OUTLINE_SIZE.height
/** The view: from 60 mm inside the rear edge to 42 mm past it, the whole height. */
const VX0 = W - 60
const VX1 = W + 42
const VY0 = -4
const VY1 = H + 4
const S = 30
const M = 40
const TOP = 130
const X = (x: number): number => M + (x - VX0) * S
const Y = (y: number): number => TOP + (y - VY0) * S
const f = (v: number): string => (Math.round(v * 100) / 100).toString()
const esc = (s: string): string => s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;")
const out: string[] = []
const text = (x: number, y: number, s: string, size: number, fill = "#1b1b1b", weight = 400, anchor = "start"): void => {
  out.push(`<text x="${f(x)}" y="${f(y)}" font-size="${size}" fill="${fill}" font-weight="${weight}" text-anchor="${anchor}">${esc(s)}</text>`)
}
const rect = (x0: number, y0: number, x1: number, y1: number, style: string): void => {
  out.push(`<rect x="${f(X(Math.min(x0, x1)))}" y="${f(Y(Math.min(y0, y1)))}" width="${f(Math.abs(x1 - x0) * S)}" height="${f(Math.abs(y1 - y0) * S)}" ${style}/>`)
}
const poly = (pts: readonly { x: number; y: number }[], style: string): void => {
  out.push(`<polygon points="${pts.map((p) => `${f(X(p.x))},${f(Y(p.y))}`).join(" ")}" ${style}/>`)
}

// the board, up to its rear edge
rect(VX0, 0, W, H, 'fill="#f6f1e1"')
for (const y of [0, H]) out.push(`<line x1="${f(X(VX0))}" y1="${f(Y(y))}" x2="${f(X(W))}" y2="${f(Y(y))}" stroke="#6b5b2e" stroke-width="5"/>`)
out.push(`<line x1="${f(X(W))}" y1="${f(Y(VY0))}" x2="${f(X(W))}" y2="${f(Y(VY1))}" stroke="#6b5b2e" stroke-width="6"/>`)
text(X(W) + 10, Y(2), "REAR EDGE OF THE BOARD", 26, "#6b5b2e", 700)
text(X(VX0) + 10, Y(2), "the board continues to the left, to its front (panel) edge", 22, "#6b5b2e")

// the Seed: its plan, its socket strips, its volumes
const j1 = seedPose(W, H)
const pair = benchSocketPoses(j1)
for (const pose of [pair.J1, pair.J2]) {
  const a = socketPad(pose, 1)
  const b = socketPad(pose, 20)
  rect(Math.min(a.x, b.x) - 1.77, Math.min(a.y, b.y) - 1.77, Math.max(a.x, b.x) + 1.77, Math.max(a.y, b.y) + 1.77, 'fill="#0b6e75" fill-opacity="0.35" stroke="#0b6e75" stroke-width="2"')
}
poly(benchSeedOutline(j1).polygon, 'fill="none" stroke="#1565c0" stroke-width="5"')
const volumes = benchLayoutData(j1).volumes
for (const v of volumes) poly(v.polygon, 'fill="#ef6c00" fill-opacity="0.10" stroke="#ef6c00" stroke-width="3" stroke-dasharray="14 8"')
const ext = (name: string): { x0: number; x1: number; y0: number; y1: number } => {
  const v = volumes.find((q) => q.name === name)
  if (v === undefined) throw new Error(`usb-receptacle render: no volume "${name}"`)
  const xs = v.polygon.map((p) => p.x)
  const ys = v.polygon.map((p) => p.y)
  return { x0: Math.min(...xs), x1: Math.max(...xs), y0: Math.min(...ys), y1: Math.max(...ys) }
}
const seedPlug = ext("USB-C plug (straight)")
const j19Plug = ext("J19 USB-C plug (straight)")
const debug = ext("debug cable connector")
const seedX0 = Math.min(...benchSeedOutline(j1).polygon.map((p) => p.x))
text(X(seedX0) + 16, Y(54) - 8, "DAISY SEED, plugged into its two socket strips", 24, "#1565c0", 700)
text(X(seedX0) + 16, Y(54) + 22, "(its own USB socket is at its rear end, at the board edge)", 20, "#1565c0")
text(X(debug.x0), Y(debug.y1) + 26, "space for the Seed's debug cable plug", 20, "#ef6c00", 700)
text(X(seedPlug.x0) + 12, Y(seedPlug.y0) + 32, "space for a USB-C plug", 22, "#ef6c00", 700)
text(X(seedPlug.x0) + 12, Y(seedPlug.y0) + 60, "in the Seed's own socket", 22, "#ef6c00")

// J19: its courtyard (local (x, y) at origin + (y, -x) at rotation 90), its mouth line, its plug
const u = usbReceptaclePose(j1)
const c = J19_MOUTH.courtyard
rect(u.x + c.yMin, u.y - c.xMax, u.x + c.yMax, u.y - c.xMin, 'fill="#8e44ad" fill-opacity="0.40" stroke="#8e44ad" stroke-width="3"')
const mouth = usbMouth(j1)
out.push(`<line x1="${f(X(mouth.x))}" y1="${f(Y(u.y - c.xMax))}" x2="${f(X(mouth.x))}" y2="${f(Y(u.y - c.xMin))}" stroke="#4a148c" stroke-width="4"/>`)
text(X(u.x + c.yMin) - 12, Y(mouth.y) - 8, "J19: THE BOARD'S OWN USB-C SOCKET", 24, "#6a1b9a", 700, "end")
text(X(u.x + c.yMin) - 12, Y(mouth.y) + 22, "fixed in place, its opening at the rear edge, facing out", 20, "#6a1b9a", 400, "end")
text(X(j19Plug.x0) + 6 * S, Y(j19Plug.y1) - 40, "space for a USB-C plug", 22, "#ef6c00", 700)
text(X(j19Plug.x0) + 6 * S, Y(j19Plug.y1) - 12, "in J19", 22, "#ef6c00")

// the two plugs' centres, 17 mm apart
const cx = W + 38
const seedCentre = (seedPlug.y0 + seedPlug.y1) / 2
const j19Centre = (j19Plug.y0 + j19Plug.y1) / 2
out.push(`<line x1="${f(X(cx))}" y1="${f(Y(seedCentre))}" x2="${f(X(cx))}" y2="${f(Y(j19Centre))}" stroke="#1b1b1b" stroke-width="2"/>`)
for (const y of [seedCentre, j19Centre]) out.push(`<line x1="${f(X(cx - 1))}" y1="${f(Y(y))}" x2="${f(X(cx + 1))}" y2="${f(Y(y))}" stroke="#1b1b1b" stroke-width="2"/>`)
text(X(cx) - 10, Y((seedCentre + j19Centre) / 2) + 8, `${(j19Centre - seedCentre).toFixed(1)} mm between the two plugs' centres`, 20, "#1b1b1b", 700, "end")

// the nearby mounting hole and its washer
for (const h of mountingHoles({ x0: 0, y0: 0, x1: W, y1: H }, RULE)) {
  if (h.x < VX0) continue
  out.push(`<circle cx="${f(X(h.x))}" cy="${f(Y(h.y))}" r="${f((RULE.envelopeDiameterMm / 2) * S)}" fill="#c62828" fill-opacity="0.18" stroke="#c62828" stroke-width="2"/>`)
  out.push(`<circle cx="${f(X(h.x))}" cy="${f(Y(h.y))}" r="${f((RULE.holeDiameterMm / 2) * S)}" fill="#ffffff" stroke="#1b1b1b" stroke-width="2"/>`)
  text(X(h.x) - (RULE.envelopeDiameterMm / 2) * S - 10, Y(h.y) + 8, "mounting hole and its washer", 20, "#c62828", 700, "end")
}

const width = Math.round(M * 2 + (VX1 - VX0) * S)
const legendY = Math.round(Y(VY1) + 50)
text(M, 50, `The rear edge of the bench board (${W} x ${H} mm), seen from above`, 34, "#1b1b1b", 700)
text(M, 92, "Filled purple: J19's outline. Dashed orange: room kept clear for plugs and cables. Blue: the Daisy Seed. Teal: its socket strips.", 22, "#444444")
text(M, legendY, "The dashed plug spaces are the largest straight USB-C plug the USB Type-C specification allows; nothing else may stand in them.", 22, "#444444")
const height = legendY + 40
const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${width}" height="${height}" viewBox="0 0 ${width} ${height}" font-family="Helvetica, Arial, sans-serif">\n<rect width="100%" height="100%" fill="#ffffff"/>\n<clipPath id="v"><rect x="0" y="${TOP}" width="${width}" height="${f(Y(VY1) - TOP)}"/></clipPath>\n<g clip-path="url(#v)">\n${out.slice(0, -3).join("\n")}\n</g>\n${out.slice(-3).join("\n")}\n</svg>\n`
const stem = path.join(DIR, "renders", "usb-receptacle")
fs.writeFileSync(`${stem}.svg`, svg)
fs.rmSync(`${stem}.png`, { force: true })
const png = spawnSync("rsvg-convert", ["-o", `${stem}.png`, `${stem}.svg`], { encoding: "utf8" })
if (png.error !== undefined || png.status !== 0) throw new Error(`rsvg-convert did not render ${stem}.png: ${png.error?.message ?? png.stderr}`)
console.log(`wrote ${stem}.svg and ${stem}.png (${width} x ${height} px)`)
