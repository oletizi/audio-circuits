// Task 5 round 8: the zone-fit test's pack() for one zone at a time, on its usable rect (computed by the caller with the
// test's usable(): half the gap where it meets another zone, the 0.5 board edge). Input: JSON list of
// {board, u:[x0,y0,x1,y1], refs, obstacles, holes}; output: JSON list of unplaced refs.
import fs from "node:fs"
type B = { x0: number; y0: number; x1: number; y1: number }
const GAP = 2.0, STEP = 0.25
const cy: Record<string, Record<string, number[]>> = JSON.parse(fs.readFileSync(`${import.meta.dir}/cy.json`, "utf8"))
const toB = (a: number[]): B => ({ x0: a[0]!, y0: a[1]!, x1: a[2]!, y1: a[3]! })
const jobs: { board: string; u: number[]; refs: string[]; obstacles: number[][]; holes: number[][] }[] = JSON.parse(fs.readFileSync(process.argv[2]!, "utf8"))
const near = (a: B, c: B) => a.x0 < c.x1 + GAP && c.x0 < a.x1 + GAP && a.y0 < c.y1 + GAP && c.y0 < a.y1 + GAP
console.log(JSON.stringify(jobs.map((j) => {
  const u = toB(j.u), obstacles = j.obstacles.map(toB), holes = j.holes.map((h) => ({ x: h[0]!, y: h[1]!, r: h[2]! }))
  const placed: B[] = [], missed: string[] = []
  const clear = (r: B) => !placed.some((p) => near(r, p)) && !obstacles.some((q) => near(r, q)) &&
    holes.every((h) => Math.hypot(Math.min(Math.max(h.x, r.x0), r.x1) - h.x, Math.min(Math.max(h.y, r.y0), r.y1) - h.y) >= h.r + GAP)
  const ps = j.refs.map((ref) => { const c = cy[j.board]![ref]; if (!c) throw new Error(`no courtyard ${j.board} ${ref}`); const b = toB(c); return { ref, wh: [b.x1 - b.x0, b.y1 - b.y0] as const } }).sort((p, q) => q.wh[0] * q.wh[1] - p.wh[0] * p.wh[1])
  for (const { ref, wh } of ps) {
    let done = false
    for (const [w, h] of [wh, [wh[1], wh[0]] as const]) {
      for (let y = u.y0; !done && y + h <= u.y1 + 1e-9; y += STEP) for (let x = u.x0; x + w <= u.x1 + 1e-9; x += STEP) {
        const r = { x0: x, y0: y, x1: x + w, y1: y + h }; if (clear(r)) { placed.push(r); done = true; break } }
      if (done) break
    }
    if (!done) missed.push(ref)
  }
  return missed
})))
