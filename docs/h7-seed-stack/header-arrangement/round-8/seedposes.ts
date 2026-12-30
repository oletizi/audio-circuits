// Task 5 round 9 (S7): the least Seed board at each of the four Seed rotations, per socket spacing, with the longest
// straight run from J38's SEED_AUDIO pins to the Seed's audio pins. The search is round 8's (the arrangement
// measurement's seed8.ts, ../measurement/seed8.ts): J1 on a 0.5 grid, the sockets' courtyards 2.0 from the header's and
// the holes' courtyards, the three volumes clear of the header and the washers, the plug's far end within 1.0 of the
// board edge it points at, scored by whole-mm area at or above MIN_WIDTH x MIN_DEPTH; here the best is kept per rotation.
//     bun seedposes.ts <spacing> [<spacing> ...]
import { benchSeedVolumes } from "../../../../circuits/h7-seed-bench/layout/volumes.ts"
import { benchSeedPinPosition, benchSocketPoses, checkBenchSocketPair, socketPad } from "../../../../circuits/h7-seed-bench/layout/seed.ts"
type Bx = [number, number, number, number]
const P = 2.54
const bb = (pts: readonly { x: number; y: number }[]): Bx => [Math.min(...pts.map((p) => p.x)), Math.min(...pts.map((p) => p.y)), Math.max(...pts.map((p) => p.x)), Math.max(...pts.map((p) => p.y))]
const grow = (b: Bx, d: number): Bx => [b[0] - d, b[1] - d, b[2] + d, b[3] + d]
const hit = (a: Bx, b: Bx) => a[0] < b[2] && b[0] < a[2] && a[1] < b[3] && b[1] < a[3]
const circ = (b: Bx, x: number, y: number) => Math.hypot(Math.min(Math.max(x, b[0]), b[2]) - x, Math.min(Math.max(y, b[1]), b[3]) - y)
const shift = (b: Bx, dx: number, dy: number): Bx => [b[0] + dx, b[1] + dy, b[2] + dx, b[3] + dy]
// J38's SEED_AUDIO pins (bus.ts AUDIO_COLUMNS: columns 5-6 odd row, 7-8 even row) and the Seed's (bench manifest.ts SEED_IN_PAD / SEED_OUT_PAD)
const J38_AUDIO: readonly { net: string; x: number; y: number; seedPin: number }[] = [
  { net: "SEED_AUDIO_IN_L", x: 5.81, y: 3.27 + 4 * P, seedPin: 16 }, { net: "SEED_AUDIO_IN_R", x: 5.81, y: 3.27 + 5 * P, seedPin: 17 },
  { net: "SEED_AUDIO_OUT_L", x: 3.27, y: 3.27 + 6 * P, seedPin: 18 }, { net: "SEED_AUDIO_OUT_R", x: 3.27, y: 3.27 + 7 * P, seedPin: 19 },
]
for (const s of process.argv.slice(2).map(Number)) {
  const j39x = 5.81 + P * s
  const J38: Bx = [1.5, 1.5, 7.58, 3.27 + 13 * P + 1.77], J39: Bx = [j39x - 4.31, 1.5, j39x + 1.77, 3.27 + 31 * P + 1.77]
  const west = Math.ceil((J38[2] + 5.5) * 2) / 2, east = Math.floor((J39[0] - 5.5) * 2) / 2
  const holes = [[west, 14], [east, 14], [east, 40], [west, 40]]
  const W0 = J39[2] + 1.5, Dmin = Math.max(J39[3] + 1.5, 45)
  for (const rot of [0, 90, 180, 270] as const) {
    const j1 = { x: 0, y: 0, rotation: rot, side: "top" as const }
    const pair = benchSocketPoses(j1); checkBenchSocketPair(pair, "seedposes")
    const sockets: Bx[] = (["J1", "J2"] as const).map((r) => grow(bb(Array.from({ length: 20 }, (_, i) => socketPad(pair[r], i + 1))), 1.77))
    const vols = benchSeedVolumes(j1)
    const vb = (name: string): Bx => { const v = vols.find((q) => q.name.startsWith(name)); if (v === undefined) throw new Error(`no volume ${name}`); return bb(v.polygon) }
    const body = vb("Seed body"), plug = vb("USB-C plug"), debug = vb("debug")
    const far = plug[2] <= body[0] + 1e-6 ? "west" : plug[0] >= body[2] - 1e-6 ? "east" : plug[3] <= body[1] + 1e-6 ? "north" : "south"
    let best: Record<string, unknown> & { area: number } | null = null
    for (let x = -60; x <= 190; x += 0.5) for (let y = -60; y <= 170; y += 0.5) {
      const S = sockets.map((q) => shift(q, x, y)); const Pl = shift(plug, x, y), Bd = shift(body, x, y), Dg = shift(debug, x, y)
      if (S.some((q) => hit(grow(q, 2.0), J38) || hit(grow(q, 2.0), J39))) continue
      if ([Pl, Bd, Dg].some((v) => hit(v, J38) || hit(v, J39))) continue
      if (S.some((q) => holes.some((h) => circ(q, h[0]!, h[1]!) < 3.45 + 2.0))) continue
      if ([Pl, Bd, Dg].some((v) => holes.some((h) => circ(v, h[0]!, h[1]!) < 3.5))) continue
      const all = [...S.map((q) => grow(q, 0.5)), Pl, Bd, Dg]
      if (Math.min(...all.map((b) => b[0])) < 0 || Math.min(...all.map((b) => b[1])) < 0) continue
      const Wc = Math.ceil(Math.max(W0, ...all.map((b) => b[2])) - 1e-9), Dc = Math.ceil(Math.max(Dmin, ...all.map((b) => b[3])) - 1e-9)
      if (Wc > 129 || Dc > 106) continue
      const gap = far === "west" ? Pl[0] : far === "north" ? Pl[1] : far === "east" ? Wc - Pl[2] : Dc - Pl[3]
      if (gap > 1.0) continue
      const area = Wc * Dc
      if (best !== null && area >= (best.area as number)) continue
      const runs = J38_AUDIO.map((a) => { const p = benchSeedPinPosition({ x, y, rotation: rot, side: "top" }, a.seedPin); return Math.hypot(p.x - a.x, p.y - a.y) })
      best = { area, W: Wc, D: Dc, rot, j1: [x, y], plugEdge: far, longestAudioRun: Math.round(Math.max(...runs) * 100) / 100, plug: Pl.map((v) => Math.round(v * 100) / 100) }
    }
    console.log(JSON.stringify({ s, rot, best }))
  }
}
