/**
 * How far the Seed can move toward the rear wall, and the smallest front-row move d for a given Seed move, measured as
 * ../front-row-moved/measure.ts did (every J1/J2 pad at least CLEARANCE 0.25, RULE_MINIMUMS.min_clearance, from every
 * other pad, pad outlines from pcbnew).
 *
 * Method: each pad outline is convex (round, oval or rectangular pads), and the distance between two convex shapes is a
 * convex function of a translation along one line, so for each pad pair the moves at which the pair is under CLEARANCE
 * form one interval. It is found by a ternary search for the least gap, then bisection either side to 1e-4; the
 * figures are then floored to 0.001 so no reported move is past a limit.
 */
import { copperGap, rectGap } from "../front-row-moved/geom.ts"
import { CLEARANCE } from "../seed-vs-hung-boards/measure.ts"
import type { Pad } from "../front-row-moved/measure.ts"
import { MAIN_PADS } from "../front-row-moved/measure.ts"
import { SOCK, isFront, place, type Config } from "./place.ts"

const shiftY = (p: Pad, dy: number): Pad => ({ ...p, copper: { poly: p.copper.poly.map((q) => ({ x: q.x, y: q.y + dy })), box: { ...p.copper.box, yMin: p.copper.box.yMin + dy, yMax: p.copper.box.yMax + dy } } })
/** The interval of t in [lo, hi] at which `gap(t)` (convex) is under CLEARANCE, or undefined. */
function badInterval(gap: (t: number) => number, lo: number, hi: number): readonly [number, number] | undefined {
  let a = lo
  let b = hi
  for (let i = 0; i < 80; i++) {
    const m1 = a + (b - a) / 3
    const m2 = b - (b - a) / 3
    if (gap(m1) < gap(m2)) b = m2; else a = m1
  }
  const tMin = (a + b) / 2
  if (gap(tMin) >= CLEARANCE) return undefined
  const edge = (from: number, to: number): number => {
    let x = from
    let y = to
    if (gap(from) < CLEARANCE) return from
    for (let i = 0; i < 60; i++) { const m = (x + y) / 2; if (gap(m) < CLEARANCE) y = m; else x = m }
    return y
  }
  return [edge(lo, tMin), edge(hi, tMin)]
}
export interface Limit { readonly value: number; readonly pair: string }
const floor3 = (v: number): number => Math.floor(v * 1000 + 1e-9) / 1000

/** The largest Seed move toward the rear (0..10) with every socket pad CLEARANCE from every pad, and the pair that sets it. */
export function seedRoom(c: Config): Limit {
  const others = MAIN_PADS.filter((p) => !SOCK.has(p.ref)).map((p) => place(p, { ...c, s: 0 }))
  let best: Limit = { value: 10, pair: "none up to 10" }
  for (const a0 of MAIN_PADS.filter((p) => SOCK.has(p.ref))) {
    const a = place(a0, { ...c, s: 0 })
    for (const b of others) {
      if (Math.max(b.copper.box.xMin - a.copper.box.xMax, a.copper.box.xMin - b.copper.box.xMax) >= CLEARANCE) continue
      const lo = Math.max(0, a.copper.box.yMin - b.copper.box.yMax - CLEARANCE - 1)
      const hi = Math.min(10, a.copper.box.yMax - b.copper.box.yMin + CLEARANCE + 1)
      if (lo >= hi) continue
      const iv = badInterval((s) => copperGap(shiftY(a, -s).copper, b.copper), lo, hi)
      if (iv !== undefined && iv[0] < best.value) best = { value: iv[0], pair: `${a.ref} pad ${a.pad} / ${b.ref} pad ${b.pad}` }
    }
  }
  return { value: best.value === 10 ? 10 : floor3(best.value), pair: best.pair }
}

/** The smallest front-row move d in [0, dMax] keeping every socket pad CLEARANCE from every pad at Seed move c.s. */
export function smallestD(c: Config, dMax: number): Limit | undefined {
  const sockets = MAIN_PADS.filter((p) => SOCK.has(p.ref)).map((p) => place(p, c))
  for (const a of sockets) for (const b of MAIN_PADS.filter((p) => !SOCK.has(p.ref) && !isFront(p.ref)).map((p) => place(p, c))) {
    if (rectGap(a.copper.box, b.copper.box) < CLEARANCE && copperGap(a.copper, b.copper) < CLEARANCE) return undefined
  }
  const bad: { readonly iv: readonly [number, number]; readonly pair: string }[] = []
  for (const b0 of MAIN_PADS.filter((p) => isFront(p.ref))) {
    const b = place(b0, { ...c, d: 0 })
    for (const a of sockets) {
      if (Math.max(b.copper.box.xMin - a.copper.box.xMax, a.copper.box.xMin - b.copper.box.xMax) >= CLEARANCE) continue
      const iv = badInterval((d) => copperGap(a.copper, shiftY(b, -d).copper), 0, dMax)
      if (iv !== undefined) bad.push({ iv, pair: `${a.ref} pad ${a.pad} / ${b.ref} pad ${b.pad}` })
    }
  }
  let d = 0
  let pair = "none"
  for (let moved = true; moved;) {
    moved = false
    for (const x of bad) if (d >= x.iv[0] - 1e-9 && d <= x.iv[1]) { d = x.iv[1] + 1e-6; pair = x.pair; moved = true }
  }
  if (d > dMax) return undefined
  return { value: Math.ceil(d * 1000 - 1e-6) / 1000, pair }
}
