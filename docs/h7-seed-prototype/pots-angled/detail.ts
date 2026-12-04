/**
 * Every figure at one chosen configuration (angles for RV7, RV9, RV10; front-row move d; Seed move s), for the page and
 * the report: each unary and pair margin under a limit, the base, the Seed's largest move, the pot leads against J2's
 * socket body (MC:279 "at least 1 clear", reported, not ruled), and each pot's own passing window at 1 degree with the
 * other two held.
 */
import { CLEARANCE, SOCKET_BODY } from "../seed-vs-hung-boards/measure.ts"
import { copperGap, rectGap } from "../front-row-moved/geom.ts"
import { MAIN_PADS, type Pad } from "../front-row-moved/measure.ts"
import { SOCK, placePad } from "./geometry.ts"
import { base, context, least, pair, unary, type M } from "./margins.ts"
import { SWEPT, type Combo, type Swept } from "./sweep.ts"

const angleOf = (c: Combo, ref: string): number | undefined => (ref === "RV7" ? c.RV7 : ref === "RV9" ? c.RV9 : ref === "RV10" ? c.RV10 : undefined)
export const padsFor = (c: Combo, d: number, s: number): readonly Pad[] => MAIN_PADS.map((p) => placePad(p, d, s, angleOf(c, p.ref)))

/** Every margin at the configuration, least first. */
export function margins(c: Combo, d: number, s: number): readonly M[] {
  const ctx = context(d, s, SWEPT)
  const out: M[] = [...base(ctx)]
  for (const r of SWEPT) out.push(...unary(r, c[r], ctx))
  out.push(...pair("RV7", c.RV7, "RV10", c.RV10, ctx), ...pair("RV9", c.RV9, "RV10", c.RV10, ctx), ...pair("RV7", c.RV7, "RV9", c.RV9, ctx))
  return out.sort((a, b) => a.value - b.value)
}
/** The largest Seed move (0.001 steps from `from`, up to 10) with every socket pad CLEARANCE from every pad, and its pair. */
export function seedRoom(c: Combo, d: number, from: number): { readonly s: number; readonly pair: string } {
  const others = padsFor(c, d, 0).filter((p) => !SOCK.has(p.ref))
  const near = (a: Pad): readonly Pad[] => others.filter((b) => Math.max(b.copper.box.xMin - a.copper.box.xMax, a.copper.box.xMin - b.copper.box.xMax) < CLEARANCE)
  const socks = MAIN_PADS.filter((p) => SOCK.has(p.ref))
  const cand = socks.map((p) => ({ p, n: near(placePad(p, d, 0, undefined)) }))
  for (let i = 0; from + i * 0.001 <= 10; i++) {
    const s = Math.round((from + i * 0.001) * 1e6) / 1e6
    for (const { p, n } of cand) {
      const a = placePad(p, d, s, undefined)
      for (const b of n) if (rectGap(a.copper.box, b.copper.box) < CLEARANCE && copperGap(a.copper, b.copper) < CLEARANCE) return { s: Math.round((s - 0.001) * 1000) / 1000, pair: `${a.ref} pad ${a.pad} / ${b.ref} pad ${b.pad}` }
    }
  }
  return { s: 10, pair: "none up to 10" }
}
/** Pot leads (pad copper and the Ø1.2 drill) against the shifted J1/J2 socket bodies, within 3. */
export function underSockets(c: Combo, d: number, s: number): readonly { readonly what: string; readonly copper: number; readonly lead: number }[] {
  const out: { what: string; copper: number; lead: number }[] = []
  for (const p of padsFor(c, d, s).filter((q) => q.ref.startsWith("RV"))) for (const r of ["J1", "J2"] as const) {
    const b = { ...SOCKET_BODY[r], yMin: SOCKET_BODY[r].yMin - s, yMax: SOCKET_BODY[r].yMax - s }
    const cg = rectGap(p.copper.box, b)
    if (cg < 3) out.push({ what: `${p.ref} pin ${p.pad} to ${r}'s socket body`, copper: cg, lead: Math.hypot(Math.max(b.xMin - p.at.x, 0, p.at.x - b.xMax), Math.max(b.yMin - p.at.y, 0, p.at.y - b.yMax)) - 0.6 })
  }
  return out.sort((a, b) => a.copper - b.copper)
}
/** One pot's angles (1 degree, +-span about `c`) that pass with the other two held. */
export function window(c: Combo, ref: Swept, d: number, s: number, span: number): readonly number[] {
  const ctx = context(d, s, SWEPT)
  const others = SWEPT.filter((r) => r !== ref)
  const ok: number[] = []
  for (let k = -span; k <= span; k++) {
    const a = (c[ref] + k + 360) % 360
    const ms: M[] = [...unary(ref, a, ctx)]
    for (const o of others) ms.push(...pair(ref, a, o, c[o], ctx))
    if (least(ms).value >= 0) ok.push(a)
  }
  return ok
}
