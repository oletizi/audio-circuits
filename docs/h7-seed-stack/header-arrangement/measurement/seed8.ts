// Round 8 scratch: the least Seed board per header arrangement. Seed geometry from the bench's own functions.
import fs from "node:fs"
import { benchSeedVolumes } from "/home/orion/work/audio-circuits-work/digital-pedal-platform/circuits/h7-seed-bench/layout/volumes.ts"
import { benchSocketPoses, checkBenchSocketPair, socketPad } from "/home/orion/work/audio-circuits-work/digital-pedal-platform/circuits/h7-seed-bench/layout/seed.ts"
type Bx = [number, number, number, number]
const g = JSON.parse(fs.readFileSync(process.argv[2]!, "utf8"))
const WMAX = Number(process.argv[3]), DMAX = Number(process.argv[4])
const bb = (pts: readonly { x: number; y: number }[]): Bx => [Math.min(...pts.map((p) => p.x)), Math.min(...pts.map((p) => p.y)), Math.max(...pts.map((p) => p.x)), Math.max(...pts.map((p) => p.y))]
const grow = (b: Bx, d: number): Bx => [b[0] - d, b[1] - d, b[2] + d, b[3] + d]
const hit = (a: Bx, b: Bx) => a[0] < b[2] && b[0] < a[2] && a[1] < b[3] && b[1] < a[3]
const circ = (b: Bx, x: number, y: number) => Math.hypot(Math.min(Math.max(x, b[0]), b[2]) - x, Math.min(Math.max(y, b[1]), b[3]) - y)
const shift = (b: Bx, dx: number, dy: number): Bx => [b[0] + dx, b[1] + dy, b[2] + dx, b[3] + dy]
const header: Bx[] = g.obs
const holes: number[][] = g.holes
let best: { area: number; W: number; D: number; rot: number; x: number; y: number; plugEdge: string; plug: Bx; sockets: Bx[]; body: Bx; debug: Bx } | null = null
for (const rot of [0, 90, 180, 270] as const) {
  const j1 = { x: 0, y: 0, rotation: rot, side: "top" as const }
  const pair = benchSocketPoses(j1); checkBenchSocketPair(pair, "seed8")
  const sockets: Bx[] = (["J1", "J2"] as const).map((r) => grow(bb(Array.from({ length: 20 }, (_, i) => socketPad(pair[r], i + 1))), 1.77))
  const vols = benchSeedVolumes(j1)
  const vb = (name: string): Bx => bb(vols.find((v) => v.name.startsWith(name))!.polygon)
  const body = vb("Seed body"), plug = vb("USB-C plug"), debug = vb("debug")
  // which end of the plug is its far end: the side away from the body
  const far = plug[2] <= body[0] + 1e-6 ? "west" : plug[0] >= body[2] - 1e-6 ? "east" : plug[3] <= body[1] + 1e-6 ? "north" : "south"
  for (let x = -40; x <= WMAX + 40; x += 0.5) for (let y = -40; y <= DMAX + 40; y += 0.5) {
    const S = sockets.map((s) => shift(s, x, y)); const P = shift(plug, x, y), Bd = shift(body, x, y), Dg = shift(debug, x, y)
    if (S.some((s) => header.some((h) => hit(grow(s, 2.0), h as Bx)))) continue
    if ([P, Bd, Dg].some((v) => header.some((h) => hit(v, h as Bx)))) continue
    if (S.some((s) => holes.some((h) => circ(s, h[0]!, h[1]!) < h[2]! + 2.0))) continue
    if ([P, Bd, Dg].some((v) => holes.some((h) => circ(v, h[0]!, h[1]!) < 3.5))) continue
    const all = [...S.map((s) => grow(s, 0.5)), P, Bd, Dg]
    const x0 = Math.min(...all.map((b) => b[0])), y0 = Math.min(...all.map((b) => b[1]))
    if (x0 < 0 || y0 < 0) continue
    const W = Math.max(g.W0, ...all.map((b) => b[2])), D = Math.max(g.Dmin, ...all.map((b) => b[3]))
    const Wc = Math.ceil(W - 1e-9), Dc = Math.ceil(D - 1e-9)
    if (Wc > WMAX || Dc > DMAX) continue
    // reachable from an edge: the plug's far end within 1.0 of the board edge it points at
    const gap = far === "west" ? P[0] : far === "north" ? P[1] : far === "east" ? Wc - P[2] : Dc - P[3]
    if (gap > 1.0) continue
    const area = Wc * Dc
    if (best === null || area < best.area) best = { area, W: Wc, D: Dc, rot, x, y, plugEdge: far, plug: P, sockets: S, body: Bd, debug: Dg }
  }
}
console.log(g.name, JSON.stringify(best))
