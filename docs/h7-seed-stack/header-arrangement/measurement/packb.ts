// Round 8 scratch: batch port of integration/circuits/h7-seed-stack-zone-fit.test.ts's packing (usable, clear, pack;
// tooBig is not run: pack failing is the binding check). Input: a JSON list of specs; output: a JSON list of unplaced refs per zone.
import fs from "node:fs"
type B = { x0: number; y0: number; x1: number; y1: number }
type Z = { name: string; rect: B; refs: string[] }
type Spec = { board: string; W: number; D: number; obstacles: number[][]; holes: number[][]; zones: { name: string; rect: number[]; refs: string[] }[] }
const GAP = 2.0, EDGE = 0.5, STEP = 0.25
const cy: Record<string, Record<string, number[]>> = JSON.parse(fs.readFileSync("/tmp/claude-1000/s/287322337281/scratchpad/cy5.json", "utf8"))
const toB = (a: number[]): B => ({ x0: a[0]!, y0: a[1]!, x1: a[2]!, y1: a[3]! })
const specs: Spec[] = JSON.parse(fs.readFileSync(process.argv[2]!, "utf8"))
const out = specs.map((s) => {
  const parts = cy[s.board]!
  const o: B = { x0: 0, y0: 0, x1: s.W, y1: s.D }
  const obstacles = s.obstacles.map(toB)
  const holes = s.holes.map((h) => ({ x: h[0]!, y: h[1]!, r: h[2]! }))
  const zones: Z[] = s.zones.map((z) => ({ name: z.name, rect: toB(z.rect), refs: z.refs }))
  const usable = (z: Z): B => {
    const meets = (e: string) => zones.some((q) => q !== z && (
      e === "x0" ? Math.abs(q.rect.x1 - z.rect.x0) < 1e-6 && q.rect.y0 < z.rect.y1 && q.rect.y1 > z.rect.y0
        : e === "x1" ? Math.abs(q.rect.x0 - z.rect.x1) < 1e-6 && q.rect.y0 < z.rect.y1 && q.rect.y1 > z.rect.y0
          : e === "y0" ? Math.abs(q.rect.y1 - z.rect.y0) < 1e-6 && q.rect.x0 < z.rect.x1 && q.rect.x1 > z.rect.x0
            : Math.abs(q.rect.y0 - z.rect.y1) < 1e-6 && q.rect.x0 < z.rect.x1 && q.rect.x1 > z.rect.x0))
    const h = GAP / 2
    return { x0: Math.max(z.rect.x0 + (meets("x0") ? h : 0), o.x0 + EDGE), y0: Math.max(z.rect.y0 + (meets("y0") ? h : 0), o.y0 + EDGE),
      x1: Math.min(z.rect.x1 - (meets("x1") ? h : 0), o.x1 - EDGE), y1: Math.min(z.rect.y1 - (meets("y1") ? h : 0), o.y1 - EDGE) }
  }
  const near = (a: B, c: B) => a.x0 < c.x1 + GAP && c.x0 < a.x1 + GAP && a.y0 < c.y1 + GAP && c.y0 < a.y1 + GAP
  const res: Record<string, string[]> = {}
  for (const z of zones) {
    const u = usable(z); const placed: B[] = []; const missed: string[] = []
    const clear = (r: B) => !placed.some((p) => near(r, p)) && !obstacles.some((q) => near(r, q)) &&
      holes.every((h) => Math.hypot(Math.min(Math.max(h.x, r.x0), r.x1) - h.x, Math.min(Math.max(h.y, r.y0), r.y1) - h.y) >= h.r + GAP)
    const ps = z.refs.map((ref) => { const c = toB(parts[ref]!); return { ref, wh: [c.x1 - c.x0, c.y1 - c.y0] as const } }).sort((p, q) => q.wh[0] * q.wh[1] - p.wh[0] * p.wh[1])
    for (const { ref, wh } of ps) {
      let done = false
      for (const [w, h] of [wh, [wh[1], wh[0]] as const]) {
        for (let y = u.y0; !done && y + h <= u.y1 + 1e-9; y += STEP) for (let x = u.x0; x + w <= u.x1 + 1e-9; x += STEP) {
          const r = { x0: x, y0: y, x1: x + w, y1: y + h }; if (clear(r)) { placed.push(r); done = true; break } }
        if (done) break
      }
      if (!done) missed.push(ref)
    }
    res[z.name] = missed
  }
  return res
})
console.log(JSON.stringify(out))
