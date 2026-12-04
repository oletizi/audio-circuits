/**
 * Draws the draft placement intent of the h7 Seed prototype's main board as one page for the owner (plan 2 Task 7):
 * the panel's outline, the anchored and owner-placed parts' courtyards, the derived keep-outs, the mechanical volumes
 * and the intent's zones, the top face and the underside side by side, both seen from above (rear wall at the top).
 *
 *     bun docs/h7-seed-prototype/intent-render/intent.ts
 *
 * writes drafted/h7-seed-prototype/h7-seed-prototype/renders/intent.svg and intent.png.
 *
 * Sources, nothing positional typed in: the zones, keep-outs and locks from resolving the committed
 * floorplan-intent.json against the committed board (tools/pcb/resolved-intent.ts, tools/pcb/panel-intent.ts, into a
 * temporary file); the outlines from layout/panel.ts and layout/outline.ts; the courtyards from the board with pcbnew
 * (./courtyards.py); the Seed's volumes and the USB plug's turns from layout/owner-placement.ts; the footswitch collars
 * from layout/clearances.ts. A missing figure throws, naming it.
 */
import { spawnSync } from "node:child_process"
import fs from "node:fs"
import os from "node:os"
import path from "node:path"
import { BOX } from "../../../circuits/h7-seed-prototype/layout/box.ts"
import { FIXED_VOLUMES } from "../../../circuits/h7-seed-prototype/layout/clearances.ts"
import { OWNER_SEED_VOLUMES, OWNER_USB_PLUG_OPTIONS } from "../../../circuits/h7-seed-prototype/layout/owner-placement.ts"
import { PANEL_OUTLINE, PANEL_SLOTS } from "../../../circuits/h7-seed-prototype/layout/panel.ts"
import { defaultKicadPython } from "../../../lib/kicad/install.ts"
import { loadPanelSelection } from "../../../tools/pcb/panel-intent.ts"
import { resolveToFile } from "../../../tools/pcb/resolved-intent.ts"
import { INK, Page, writeAndRender, type Pt, type Style } from "../pot-legs-at-seed/svg.ts"

const REPO = path.resolve(import.meta.dir, "../../..")
const DIR = path.join(REPO, "drafted/h7-seed-prototype/h7-seed-prototype")
const BOARD = path.join(DIR, "h7-seed-prototype.kicad_pcb")
const INTENT = path.join(DIR, "floorplan-intent.json")
const RULES = path.join(DIR, "placement-rules.json")

const need = <T>(v: T | undefined, what: string): T => {
  if (v === undefined) throw new Error(`intent-render/intent.ts: ${what} is missing; the drawing does not default it`)
  return v
}

// ---------------------------------------------------------------- data
interface Zoned { readonly name: string; readonly side: "F" | "B"; readonly zone: readonly [number, number, number, number]; readonly count: number; readonly exclusive: boolean }
interface Unzoned { readonly name: string; readonly side: string; readonly count: number }
interface Keepout { readonly name: string; readonly circle: readonly [number, number, number] }

const boardText = fs.readFileSync(BOARD, "utf8")
const intentJson: unknown = JSON.parse(fs.readFileSync(INTENT, "utf8"))
const panel = need(await loadPanelSelection(BOARD, intentJson, INTENT, boardText), "the intent's panel board")
const tmp = path.join(fs.mkdtempSync(path.join(os.tmpdir(), "intent-render-")), "resolved-intent.json")
resolveToFile(BOARD, INTENT, tmp, RULES, panel)
const resolved: unknown = JSON.parse(fs.readFileSync(tmp, "utf8"))
if (typeof resolved !== "object" || resolved === null || !("blocks" in resolved) || !("keepouts" in resolved) || !("must_lock" in resolved)) {
  throw new Error("the resolved intent carries no blocks, keepouts or must_lock")
}
const rawBlocks: unknown = resolved.blocks
const rawKeepouts: unknown = resolved.keepouts
const rawLocks: unknown = resolved.must_lock
if (!Array.isArray(rawBlocks) || !Array.isArray(rawKeepouts) || !Array.isArray(rawLocks)) throw new Error("the resolved intent's blocks, keepouts or must_lock is not an array")
const four = (v: unknown, what: string): readonly [number, number, number, number] => {
  if (!Array.isArray(v) || v.length !== 4 || !v.every((n) => typeof n === "number")) throw new Error(`${what} is not four numbers`)
  return [Number(v[0]), Number(v[1]), Number(v[2]), Number(v[3])]
}
const zoned: Zoned[] = []
const unzoned: Unzoned[] = []
for (const b of rawBlocks) {
  if (typeof b !== "object" || b === null || !("name" in b) || typeof b.name !== "string" || !("refs" in b) || !Array.isArray(b.refs)) throw new Error("a block with no name or refs")
  const side = "side" in b && (b.side === "F" || b.side === "B") ? b.side : undefined
  if ("zone" in b) {
    zoned.push({ name: b.name, side: need(side, `${b.name}'s side`), zone: four(b.zone, `${b.name}'s zone`), count: b.refs.length, exclusive: "exclusive" in b && b.exclusive === true })
  } else {
    unzoned.push({ name: b.name, side: side ?? "either", count: b.refs.length })
  }
}
const keepouts: Keepout[] = rawKeepouts.map((k: unknown) => {
  if (typeof k !== "object" || k === null || !("name" in k) || typeof k.name !== "string" || !("circle" in k)) throw new Error("a keep-out with no name or circle")
  const c = k.circle
  if (!Array.isArray(c) || c.length !== 3) throw new Error(`keep-out ${k.name}'s circle is not [x, y, r]`)
  return { name: k.name, circle: [Number(c[0]), Number(c[1]), Number(c[2])] }
})
const locked = rawLocks.map(String)

interface Courtyard { readonly side: "F" | "B"; readonly rings: readonly Pt[][] }
function courtyards(refs: readonly string[]): ReadonlyMap<string, Courtyard> {
  const run = spawnSync(defaultKicadPython(), ["-I", path.join(import.meta.dir, "courtyards.py"), BOARD, ...refs], { encoding: "utf8" })
  if (run.status !== 0) throw new Error(`courtyards.py exited ${String(run.status)}: ${run.stderr}`)
  const parsed: unknown = JSON.parse(run.stdout)
  if (typeof parsed !== "object" || parsed === null) throw new Error("courtyards.py did not print an object")
  const out = new Map<string, Courtyard>()
  for (const [ref, v] of Object.entries(parsed)) {
    if (typeof v !== "object" || v === null || !("side" in v) || !("rings" in v) || (v.side !== "F" && v.side !== "B") || !Array.isArray(v.rings)) throw new Error(`courtyards.py: ${ref} malformed`)
    const rings = v.rings.map((r: unknown): Pt[] => {
      if (!Array.isArray(r)) throw new Error(`courtyards.py: ${ref} ring malformed`)
      return r.map((p: unknown): Pt => (Array.isArray(p) ? [Number(p[0]), Number(p[1])] : [NaN, NaN]))
    })
    out.set(ref, { side: v.side, rings })
  }
  return out
}
const fixedRefs = [...locked.filter((r) => !r.startsWith("MH")), "J1", "J2"]
const CRT = courtyards(fixedRefs)

// ---------------------------------------------------------------- page
const S = 6.6
const M = 40
const TOP = 96
const VIEW_W = 113 * S
const GAP = 70
const pg = new Page(M * 2 + VIEW_W * 2 + GAP, 1150)
const views: readonly { readonly face: "F" | "B"; readonly ox: number; readonly title: string }[] = [
  { face: "F", ox: M, title: "TOP FACE, seen from above" },
  { face: "B", ox: M + VIEW_W + GAP, title: "UNDERSIDE, seen from above (through the board)" },
]
const COLOURS: Readonly<Record<string, string>> = {
  audio_in: "#2a6fdb", audio_out: "#2c9a4b", power: "#d98200", codec_path: "#8e44ad", underside_tall: "#c0392b", seed: "#0b6e75",
}
const ANCHOR: Style = { stroke: "#4d4d4d", width: 1.1, fill: "#8c8c8c", opacity: 0.3 }
const OWNER: Style = { stroke: "#0b6e75", width: 1.6, fill: "#0b6e75", opacity: 0.25 }

for (const v of views) {
  const X = (x: number): number => v.ox + x * S
  const Y = (y: number): number => TOP + y * S
  const P = (pts: readonly { x: number; y: number }[]): Pt[] => pts.map((p) => [X(p.x), Y(p.y)])
  pg.text(v.ox, TOP - 40, v.title, { size: 17, weight: 700 })
  // the box's inside at the top panel, for scale
  pg.rect(X(0), Y(0), X(BOX.insideX.value), Y(BOX.insideY.value), { stroke: "#b0b0b0", width: 1, dash: "6 4" })
  pg.text(X(BOX.insideX.value), Y(0) - 6, "box inside walls", { size: 11, anchor: "end", fill: "#808080" })
  // zones of this face
  for (const z of zoned.filter((q) => q.side === v.face)) {
    const c = need(COLOURS[z.name], `a colour for zone ${z.name}`)
    pg.rect(X(z.zone[0]), Y(z.zone[1]), X(z.zone[2]), Y(z.zone[3]), { stroke: c, width: 2.4, fill: c, opacity: z.exclusive ? 0.08 : 0.13 })
    if (z.exclusive) pg.rect(X(z.zone[0]), Y(z.zone[1]), X(z.zone[2]), Y(z.zone[3]), { fill: "url(#hatch)", opacity: 0.35 })
  }
  // the panel's outline and slots
  pg.poly(P(PANEL_OUTLINE), { stroke: INK, width: 2.2 })
  for (const s of PANEL_SLOTS) pg.poly(P(s.polygon), { stroke: INK, width: 1.4, fill: "#ffffff" })
  // volumes
  if (v.face === "F") {
    for (const vol of FIXED_VOLUMES) pg.poly(P(vol.polygon), { stroke: "#d98200", width: 1.4, dash: "5 3" })
  } else {
    for (const vol of OWNER_SEED_VOLUMES) pg.poly(P(vol.polygon), { stroke: "#0b6e75", width: 1.5, dash: "5 3" })
    for (const [turn, vols] of Object.entries(OWNER_USB_PLUG_OPTIONS)) {
      for (const vol of vols ?? []) pg.poly(P(vol.polygon), { stroke: "#b8442a", width: 1.3, dash: turn === "-z" ? "2 2" : "8 4" })
    }
  }
  // courtyards of the fixed parts on this face
  for (const ref of fixedRefs) {
    const c = need(CRT.get(ref), `${ref}'s courtyard`)
    if (c.side !== v.face) continue
    for (const ring of c.rings) pg.poly(ring.map(([x, y]) => [X(x), Y(y)]), ref === "J1" || ref === "J2" ? OWNER : ANCHOR)
  }
  // keep-outs (both faces)
  for (const k of keepouts) pg.circle(X(k.circle[0]), Y(k.circle[1]), k.circle[2] * S, { stroke: "#a31515", width: 1.6, fill: "url(#hatch)" })
  // labels: zones, then fixed parts
  for (const z of zoned.filter((q) => q.side === v.face)) {
    const c = need(COLOURS[z.name], `a colour for zone ${z.name}`)
    pg.text(X(z.zone[0]) + 6, Y(z.zone[1]) + 18, `${z.name} (${z.count})${z.exclusive ? " EXCLUSIVE" : ""}`, { size: 14, weight: 700, fill: c })
  }
  for (const ref of fixedRefs) {
    const c = need(CRT.get(ref), `${ref}'s courtyard`)
    if (c.side !== v.face) continue
    const pts = c.rings.flat()
    const cx = (Math.min(...pts.map((p) => p[0])) + Math.max(...pts.map((p) => p[0]))) / 2
    const cy = (Math.min(...pts.map((p) => p[1])) + Math.max(...pts.map((p) => p[1]))) / 2
    pg.text(X(cx), Y(cy) + 4, ref, { size: 11, anchor: "middle", fill: ref === "J1" || ref === "J2" ? "#0b6e75" : "#333333" })
  }
  for (const k of keepouts) {
    pg.text(X(k.circle[0]), Y(k.circle[1]) + 4, k.name.includes("axis") ? "axis" : "MH", { size: 10, anchor: "middle", fill: "#a31515" })
  }
  pg.text(X(1.5), Y(85.66) + 18, "main board", { size: 12, fill: "#333333" })
  pg.text(X(13.5), Y(102.26) + 16, "FSW1 hung board", { size: 11, fill: "#333333" })
  pg.text(X(75.16), Y(102.26) + 16, "FSW2 hung board", { size: 11, fill: "#333333" })
}

// ---------------------------------------------------------------- legend
const L = TOP + 112 * S
const legend: readonly { readonly s: Style; readonly text: string; readonly dash?: boolean }[] = [
  { s: ANCHOR, text: "anchored part's courtyard (layout B; locked)" },
  { s: OWNER, text: "J1, J2: the Seed's sockets as the owner placed them (not locked)" },
  { s: { stroke: "#a31515", width: 1.6, fill: "url(#hatch)" }, text: "keep-out derived from the board geometry: footswitch-axis hole, standoff hole with its washer (both faces)" },
  { s: { stroke: "#0b6e75", width: 1.5, dash: "5 3" }, text: "underside: the Seed's volumes at the owner's pose (body, underside, debug cable connector)" },
  { s: { stroke: "#b8442a", width: 1.3, dash: "8 4" }, text: "underside: the USB-C right-angle plug, cable turned -y or +y (head and cable run); short dashes: turned -z (head, strain relief)" },
  { s: { stroke: "#d98200", width: 1.4, dash: "5 3" }, text: "top face: footswitch collar, parts under it no taller than 2.61" },
]
legend.forEach((e, i) => {
  const y = L + i * 24
  pg.rect(M, y - 12, M + 34, y + 4, e.s)
  pg.text(M + 44, y, e.text, { size: 13 })
})
const notes = [
  `Zones are the intent's blocks resolved against the main board's outline (x 1.50..111.16, y 0.60..85.66); the count is the block's parts. A zone on one face may overlap a zone on the other.`,
  `No zone (placed by connectivity): ${unzoned.filter((u) => u.name !== "enclosure_anchors").map((u) => `${u.name} (${u.count}, ${u.side === "F" ? "top face" : u.side})`).join(", ")}.`,
  `Locked by must_lock (derived): ${locked.length} parts. Two hung boards: rules and fab floor only; J13 and J15 are not placed. Every part: 2 mm courtyard to courtyard (G315).`,
]
notes.forEach((t, i) => pg.text(M, L + legend.length * 24 + 16 + i * 22, t, { size: 13 }))

const out = path.join(DIR, "renders", "intent")
writeAndRender(pg, out)
