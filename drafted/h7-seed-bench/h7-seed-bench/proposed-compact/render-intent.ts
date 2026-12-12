/**
 * Draws the PROPOSED compact revision of the h7 Seed bench board's placement intent (G344; h7 Seed bench plan Task 10)
 * as one page for the owner. A copy of docs/h7-seed-bench/intent-render/intent.ts, the tool that drew the approved
 * renders/intent.png, changed only where this says:
 * - it reads the PROPOSED floorplan-intent.json and placement-rules.json beside this file, and the committed board one
 *   level up (read only, for its courtyards), and writes intent.svg and intent.png into the directory named on the
 *   command line, never into renders/ and never over an approved file. It wrote them beside this file until the owner
 *   approved those bytes (G345); since then the directory is required and this one is refused;
 * - the first panel is drawn at the first 5 mm step at or above the proposal's first fit (zone-fit.ts firstFitDepth),
 *   not at OUTLINE_SIZE (180, the approved fallback, when the page was drawn; since the promotion OUTLINE_SIZE is the
 *   provisional 165, the same first step, and this page still does not read it);
 * - the labels and legend say what the proposal changes, and the five west-edge wire pad groups are drawn at the
 *   proposed rotation 0, running along the panel edge (WEST_GROUPS).
 *
 *     bun drafted/h7-seed-bench/h7-seed-bench/proposed-compact/render-intent.ts <output-dir>
 *
 * Sources, nothing positional typed in: the zones from resolving the proposed floorplan-intent.json against each
 * outline (tools/pcb/resolve-intent-zones.ts); the holes from placement-rules.json's corner rule
 * (tools/pcb/mounting-hardware.ts); the Seed, its sockets and volumes from the bench layout (seed-pose.ts, seed.ts,
 * volumes.ts). The labels are this file's plain-word names for the blocks. A missing figure throws, naming it.
 */
import { spawnSync } from "node:child_process"
import fs from "node:fs"
import path from "node:path"
import { DEPTH_STEP_MM, EURORACK_MAX_DEPTH_MM, EURORACK_PANEL_SIDE_MM } from "../../../../circuits/h7-seed-bench/layout/outline-size.ts"
import { seedPose } from "../../../../circuits/h7-seed-bench/layout/seed-pose.ts"
import { benchSocketPoses, socketPad } from "../../../../circuits/h7-seed-bench/layout/seed.ts"
import { benchSeedOutline } from "../../../../circuits/h7-seed-bench/layout/volumes.ts"
import { benchLayoutData } from "../../../../circuits/h7-seed-bench/layout/layout-data.ts"
import { J19_MOUTH, usbReceptaclePose } from "../../../../circuits/h7-seed-bench/layout/usb-receptacle.ts"
import { mountingHoleRule, mountingHoles } from "../../../../tools/pcb/mounting-hardware.ts"
import { resolveIntentZones } from "../../../../tools/pcb/resolve-intent-zones.ts"
import { readBoardBodies } from "../../../../tools/pcb/board-bodies.ts"
import { firstFitDepth, withRequiredRotations } from "../../../../circuits/h7-seed-bench/layout/zone-fit.ts"
import { partGapMm } from "../../../../circuits/h7-seed-bench/layout/part-gap.ts"

/** The proposal's own directory: its criteria are read from here and its picture written here. */
const HERE = import.meta.dir
/**
 * Where the page is written: the one argument, required. Not this directory: intent.svg and intent.png here are the
 * bytes the owner approved (G345; APPROVAL.md lists their sha256s), and a redraw is compared against them, never
 * written over them.
 */
const OUT_DIR = ((): string => {
  const [dir, ...rest] = process.argv.slice(2)
  if (dir === undefined || rest.length > 0) {
    throw new Error("usage: bun drafted/h7-seed-bench/h7-seed-bench/proposed-compact/render-intent.ts <output-dir>. The output directory is required: the page beside this file is the owner-approved one (G345) and is not rewritten.")
  }
  const out = path.resolve(dir)
  if (out === HERE) throw new Error(`render-intent: ${out} holds the owner-approved intent.svg and intent.png (G345, APPROVAL.md); write the redraw elsewhere and compare it by sha256`)
  if (!fs.existsSync(out)) throw new Error(`render-intent: the output directory ${out} does not exist; create it first`)
  return out
})()
/** The approved board directory, read only: the committed board's courtyards. */
const BOARD_DIR = path.resolve(HERE, "..")
const INTENT: unknown = JSON.parse(fs.readFileSync(path.join(HERE, "floorplan-intent.json"), "utf8"))
const RULES: unknown = JSON.parse(fs.readFileSync(path.join(HERE, "placement-rules.json"), "utf8"))
const RULE = mountingHoleRule(RULES, "proposed-compact/placement-rules.json")
const H = EURORACK_PANEL_SIDE_MM
/** The approved part gap (placement-rules.json separation.part_to_part; 0 under G341), which the proposal keeps. */
const GAP = partGapMm(RULES, "proposed-compact/placement-rules.json")
/** The first depth the proposal's zones meet their necessary conditions, computed as the zone-fit test computes it (R18). */
const BODIES = readBoardBodies(path.join(BOARD_DIR, "h7-seed-bench.kicad_pcb"))
// each junction's run at the rotation the proposal's rules require of it (G345); zone-fit refuses a junction without one
const FIRST_FIT = firstFitDepth(INTENT, withRequiredRotations(BODIES, RULES, "proposed-compact/placement-rules.json"), GAP).depth

/**
 * The five west-edge wire pad groups at the proposed rotation 0, each as its courtyard and its pads, read from the
 * committed board, where they stand unplaced at rotation 0 (refused otherwise, since the offsets below are taken as they
 * stand). Their positions along the edge are the placer's; the page sets each zone's groups end to end (the 0 mm part
 * gap), centred on the zone's span of the west edge, at the 0.5 mm setback, and says so in its legend.
 */
interface WestGroup { readonly ref: string; readonly w: number; readonly h: number; readonly pads: readonly { readonly x: number; readonly y: number }[] }
const WEST_GROUPS: readonly (readonly [string, readonly string[]])[] = [["input_path", ["J23", "J24"]], ["centre_west", ["J35"]], ["output_path", ["J25", "J26"]]]
function westGroup(ref: string): WestGroup {
  const b = BODIES.find((q) => q.ref === ref)
  if (b === undefined) throw new Error(`render-intent: ${ref} is not on the committed board`)
  if (b.rotation !== 0) throw new Error(`render-intent: ${ref} is at rotation ${b.rotation} on the committed board; its pads are drawn from rotation 0, so it is refused rather than turned here`)
  const ring = b.courtyard[0]
  if (ring === undefined) throw new Error(`render-intent: ${ref} has no courtyard`)
  const x0 = Math.min(...ring.map((p) => p.x))
  const y0 = Math.min(...ring.map((p) => p.y))
  return { ref, w: Math.max(...ring.map((p) => p.x)) - x0, h: Math.max(...ring.map((p) => p.y)) - y0, pads: b.pads.map((p) => ({ x: p.x - x0, y: p.y - y0 })) }
}
/** The setback the page draws the groups at: edge_connectors' overhang 0 keeps a courtyard at least the board's 0.5 edge clearance in. */
const WEST_SETBACK_MM = 0.5
/** The size search's first candidate on this proposal: the first 5 mm step at or above the first fit. */
const FIRST_STEP = Math.ceil(FIRST_FIT / DEPTH_STEP_MM) * DEPTH_STEP_MM

/** Plain-word names for each zone, and the colour it is drawn in. */
const LABELS: Readonly<Record<string, { readonly lines: readonly string[]; readonly colour: string }>> = {
  input_path: { lines: ["INPUT STAGES", "and input bypass relay", "wire pads IN L, IN R along the panel edge"], colour: "#2a6fdb" },
  output_path: { lines: ["OUTPUT STAGES", "and output bypass relay", "wire pads OUT L, OUT R along the panel edge"], colour: "#2c9a4b" },
  controls_north: { lines: ["CONTROLS 1-3, FOOTSWITCH 1, LED 1", "wire pads on the top edge"], colour: "#b8860b" },
  controls_south: { lines: ["CONTROLS 4-6, FOOTSWITCH 2, LED 2", "wire pads on the bottom edge"], colour: "#b8860b" },
  power: { lines: ["POWER SUPPLIES", "9V wire pads on the rear edge", "rail test pads"], colour: "#d35400" },
  rear_io: { lines: ["MIDI AND USB", "USB-C socket on the rear edge", "MIDI wire pads on the bottom edge"], colour: "#8e44ad" },
  centre_west: { lines: ["EXPRESSION, wire pads EXP along the panel edge;", "relay driver"], colour: "#16a085" },
  seed_side: { lines: ["SEED TEST PADS,", "HW_REV, spare header"], colour: "#0b6e75" },
  seed: { lines: ["DAISY SEED - nothing else under it"], colour: "#0b6e75" },
}

interface Zoned { readonly name: string; readonly side: string; readonly zone: readonly [number, number, number, number] }
function zonesAt(w: number): readonly Zoned[] {
  const resolved = resolveIntentZones(INTENT, { x0: 0, y0: 0, x1: w, y1: H }, "floorplan-intent.json")
  const blocks = resolved["blocks"]
  if (!Array.isArray(blocks)) throw new Error("intent-render: the resolved intent has no blocks")
  return blocks.flatMap((b: unknown): Zoned[] => {
    if (typeof b !== "object" || b === null || !("name" in b) || !("side" in b) || typeof b.name !== "string" || typeof b.side !== "string") {
      throw new Error("intent-render: every block of this intent carries a name and a side; one does not")
    }
    // J19's anchor block carries no zone (its courtyard stands past the outline); it is drawn as the anchor below
    if (!("zone" in b)) {
      if (b.name !== "usb_receptacle") throw new Error(`intent-render: block ${b.name} has no zone, and only usb_receptacle is meant to`)
      return []
    }
    if (!Array.isArray(b.zone)) throw new Error(`intent-render: zone ${b.name} is not a list`)
    const z = b.zone.map(Number)
    const [a, c, d, e] = z
    if (a === undefined || c === undefined || d === undefined || e === undefined) throw new Error(`intent-render: zone ${b.name} is not four numbers`)
    return [{ name: b.name, side: b.side, zone: [a, c, d, e] }]
  })
}

/** Pixels per mm: the provisional board drawn larger so its narrow zones' labels fit; the deepest board smaller. */
const S_PROVISIONAL = 16
const S_DEEPEST = 9
const MARGIN_L = 70
const MARGIN_R = 60
const out: string[] = []
const esc = (s: string): string => s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;")
const f = (v: number): string => (Math.round(v * 100) / 100).toString()
const text = (x: number, y: number, s: string, size: number, opts: { fill?: string; weight?: number; anchor?: string; rotate?: number } = {}): void => {
  const rot = opts.rotate !== undefined ? ` transform="rotate(${opts.rotate} ${f(x)} ${f(y)})"` : ""
  out.push(`<text x="${f(x)}" y="${f(y)}" font-size="${size}" fill="${opts.fill ?? "#1b1b1b"}" font-weight="${opts.weight ?? 400}" text-anchor="${opts.anchor ?? "start"}"${rot}>${esc(s)}</text>`)
}

/** One panel: the board `w` deep, its top-left corner at page (ox, oy). Returns the panel's height in px. */
function panel(w: number, S: number, ox: number, oy: number, title: string, note: string): number {
  const X = (x: number): number => ox + x * S
  const Y = (y: number): number => oy + y * S
  text(ox, oy - 52, title, 30, { weight: 700 })
  text(ox, oy - 20, note, 20, { fill: "#444444" })
  out.push(`<rect x="${f(X(0))}" y="${f(Y(0))}" width="${f(w * S)}" height="${f(H * S)}" fill="#f6f1e1" stroke="#6b5b2e" stroke-width="4"/>`)
  const zones = zonesAt(w)
  for (const z of zones.filter((q) => q.side === "F")) {
    const l = LABELS[z.name]
    if (l === undefined) throw new Error(`intent-render: no plain-word label for zone ${z.name}`)
    out.push(`<rect x="${f(X(z.zone[0]))}" y="${f(Y(z.zone[1]))}" width="${f((z.zone[2] - z.zone[0]) * S)}" height="${f((z.zone[3] - z.zone[1]) * S)}" fill="${l.colour}" fill-opacity="${z.name === "seed" ? 0.22 : 0.13}" stroke="${l.colour}" stroke-width="3"/>`)
  }
  for (const z of zones.filter((q) => q.side === "B")) {
    const l = LABELS[z.name]
    if (l === undefined) throw new Error(`intent-render: no plain-word label for zone ${z.name}`)
    out.push(`<rect x="${f(X(z.zone[0]))}" y="${f(Y(z.zone[1]))}" width="${f((z.zone[2] - z.zone[0]) * S)}" height="${f((z.zone[3] - z.zone[1]) * S)}" fill="none" stroke="${l.colour}" stroke-width="4" stroke-dasharray="18 10"/>`)
    text(X(z.zone[0]) + 10, Y(z.zone[3]) - 12, l.lines[0] ?? "", 17, { fill: l.colour, weight: 700 })
  }
  // the Seed, its sockets' courtyards and its volumes
  const j1 = seedPose(w, H)
  const pair = benchSocketPoses(j1)
  for (const pose of [pair.J1, pair.J2]) {
    const a = socketPad(pose, 1)
    const b = socketPad(pose, 20)
    const [x0, x1, y0, y1] = [Math.min(a.x, b.x) - 1.77, Math.max(a.x, b.x) + 1.77, Math.min(a.y, b.y) - 1.77, Math.max(a.y, b.y) + 1.77]
    out.push(`<rect x="${f(X(x0))}" y="${f(Y(y0))}" width="${f((x1 - x0) * S)}" height="${f((y1 - y0) * S)}" fill="#0b6e75" fill-opacity="0.35" stroke="#0b6e75" stroke-width="2"/>`)
  }
  const pts = (ring: readonly { x: number; y: number }[]): string => ring.map((p) => `${f(X(p.x))},${f(Y(p.y))}`).join(" ")
  out.push(`<polygon points="${pts(benchSeedOutline(j1).polygon)}" fill="none" stroke="#1565c0" stroke-width="4"/>`)
  const vols = benchLayoutData(j1).volumes
  vols.forEach((v) => {
    out.push(`<polygon points="${pts(v.polygon)}" fill="#ef6c00" fill-opacity="0.08" stroke="#ef6c00" stroke-width="3" stroke-dasharray="10 6"/>`)
  })
  // J19, the USB-C receptacle (a locked anchor at rotation 90): its courtyard, local (x, y) at (ox + y, oy - x)
  const u = usbReceptaclePose(j1)
  const c = J19_MOUTH.courtyard
  out.push(`<rect x="${f(X(u.x + c.yMin))}" y="${f(Y(u.y - c.xMax))}" width="${f((c.yMax - c.yMin) * S)}" height="${f((c.xMax - c.xMin) * S)}" fill="#8e44ad" fill-opacity="0.35" stroke="#8e44ad" stroke-width="2"/>`)
  text(X(u.x + c.yMin) - 6, Y(u.y - c.xMax) + 16, "USB-C socket J19", 15, { fill: "#8e44ad", weight: 700, anchor: "end" })
  const j19plug = vols.find((v) => v.name.startsWith("J19"))
  if (j19plug === undefined) throw new Error("intent-render: J19's plug volume is missing")
  text(X(w) + 8, Y(Math.max(...j19plug.polygon.map((p) => p.y))) + 20, "J19's USB plug (past the edge)", 16, { fill: "#ef6c00", weight: 700 })
  const plug = vols.find((v) => v.name.startsWith("USB-C plug"))
  const debug = vols.find((v) => v.name.startsWith("debug"))
  if (plug === undefined || debug === undefined) throw new Error("intent-render: the Seed's USB plug or debug volume is missing")
  const py = Math.min(...plug.polygon.map((p) => p.y))
  text(X(w) + 8, Y(py) - 10, "Seed's USB plug (past the edge)", 16, { fill: "#ef6c00", weight: 700 })
  const dx = Math.min(...debug.polygon.map((p) => p.x))
  const dy = Math.max(...debug.polygon.map((p) => p.y))
  text(X(dx), Y(dy) + 20, "debug cable", 15, { fill: "#ef6c00", weight: 700 })
  // the five west-edge wire pad groups at rotation 0 (WEST_GROUPS): courtyard, pads, ref
  for (const [zoneName, refs] of WEST_GROUPS) {
    const z = zones.find((q) => q.name === zoneName)
    if (z === undefined) throw new Error(`render-intent: zone ${zoneName} is missing`)
    const groups = refs.map(westGroup)
    const run = groups.reduce((s, g) => s + g.h, 0)
    let gy = (z.zone[1] + z.zone[3]) / 2 - run / 2
    for (const g of groups) {
      out.push(`<rect x="${f(X(WEST_SETBACK_MM))}" y="${f(Y(gy))}" width="${f(g.w * S)}" height="${f(g.h * S)}" fill="#1b1b1b" fill-opacity="0.15" stroke="#1b1b1b" stroke-width="2"/>`)
      for (const p of g.pads) out.push(`<circle cx="${f(X(WEST_SETBACK_MM + p.x))}" cy="${f(Y(gy + p.y))}" r="${f(0.85 * S)}" fill="#b08d2e" stroke="#1b1b1b" stroke-width="1"/>`)
      text(X(WEST_SETBACK_MM + g.w) + 4, Y(gy + g.h / 2) + 5, g.ref, Math.max(12, S), { weight: 700 })
      gy += g.h
    }
  }
  // holes and washer keep-outs
  for (const h of mountingHoles({ x0: 0, y0: 0, x1: w, y1: H }, RULE)) {
    out.push(`<circle cx="${f(X(h.x))}" cy="${f(Y(h.y))}" r="${f((RULE.envelopeDiameterMm / 2) * S)}" fill="#c62828" fill-opacity="0.18" stroke="#c62828" stroke-width="2"/>`)
    out.push(`<circle cx="${f(X(h.x))}" cy="${f(Y(h.y))}" r="${f((RULE.holeDiameterMm / 2) * S)}" fill="#ffffff" stroke="#1b1b1b" stroke-width="2"/>`)
  }
  // zone labels last, so nothing draws over them
  for (const z of zones.filter((q) => q.side === "F")) {
    const l = LABELS[z.name]
    if (l === undefined) throw new Error(`intent-render: no plain-word label for zone ${z.name}`)
    // a zone holding west wire pad groups starts its label east of them and their ref text, so no group sits on a label
    const held = WEST_GROUPS.find(([n]) => n === z.name)
    const indent = held === undefined ? 0 : (WEST_SETBACK_MM + Math.max(...held[1].map((r) => westGroup(r).w))) * S + 4 + 3 * 0.6 * Math.max(12, S) + 12
    const lx = X(z.zone[0]) + 8 + indent
    // the font shrinks until the zone's longest line fits its width (Helvetica averages about 0.56 em per character)
    const width = (z.zone[2] - z.zone[0]) * S - 16 - indent
    const longest = Math.max(...l.lines.map((s) => s.length))
    const fitted = width / (0.56 * longest)
    if (fitted < 14) {
      // too narrow to label across without running into its neighbour: the label turns to run up the zone, inside it
      const tall = (z.zone[3] - z.zone[1]) * S - 16
      const rsize = Math.min(18, tall / (0.56 * longest))
      l.lines.forEach((line, i) =>
        text(lx + rsize + i * (rsize + 5), Y(z.zone[3]) - 8, line, rsize, { fill: l.colour, weight: i === 0 ? 700 : 400, rotate: -90 }))
      continue
    }
    const size = Math.min(24, fitted)
    const top = z.name === "seed" ? Y(z.zone[3]) - 10 - (l.lines.length - 1) * (size + 5) : Y(z.zone[1]) + (z.zone[1] === 0 ? 11 * S : 30)
    l.lines.forEach((line, i) => text(lx, top + i * (size + 5), line, size, { fill: z.name === "seed" ? "#08454a" : l.colour, weight: i === 0 ? 700 : 400 }))
  }
  // edges
  text(X(0) - 18, Y(H / 2), "PANEL (FRONT) EDGE", 20, { anchor: "middle", weight: 700, rotate: -90 })
  text(X(w) + 30, Y(H / 2) + 120, "REAR EDGE", 18, { anchor: "middle", weight: 700, rotate: 90 })
  text(X(0), Y(H) + 34, `${w} mm deep behind the panel x ${H} mm along it`, 20, { weight: 700 })
  return H * S + 120
}

const BIG = EURORACK_MAX_DEPTH_MM
const pageW = MARGIN_L + BIG * S_DEEPEST + MARGIN_R + 380
let y = 120
panel(FIRST_STEP, S_PROVISIONAL, MARGIN_L, y, `PROPOSED compact revision (G344): the bench board at ${FIRST_STEP} x ${H} mm, seen from above`, `${FIRST_STEP} is the first 5 mm step at or above ${FIRST_FIT.toFixed(1)} mm, the first depth at which every zone meets its necessary conditions at the approved part gap, ${GAP} mm (computed from the parts; necessary, not a guarantee they fit). The approved 180 x 108 layout stays as the fallback.`)
y += H * S_PROVISIONAL + 240
panel(BIG, S_DEEPEST, MARGIN_L, y, `The same proposed zones on the deepest board allowed, ${BIG} x ${H} mm (G336)`, "Not a prediction of the depth: it shows how the zones stretch. The columns grow in proportion; the Seed and the 30 mm beside it stay fixed.")
y += H * S_DEEPEST + 110
const legend: readonly (readonly [string, string])[] = [
  ["#0b6e75", "Seed socket strips J1, J2 (locked); blue outline: the Daisy Seed plugged in"],
  ["#ef6c00", "dashed orange: the Seed's three volumes - its body, the USB plug's space, the debug cable's connector - and J19's USB plug's space"],
  ["#8e44ad", "USB-C socket J19 (locked, mouth facing the rear edge)"],
  ["#c62828", "red: the four mounting holes' washer keep-outs (7.0 mm)"],
  ["#f6f1e1", "filled areas: zones, all on the top face, where every part goes; the plain area in the Seed's row, west of the Seed's test pads, is in no zone"],
  ["#1b1b1b", "grey with gold pads: the five panel-edge wire pad groups J23 J24 J35 J25 J26 at the proposed rotation 0, courtyard and pads, 0.5 mm in from the edge; where along the edge is the placer's, drawn here centred in each zone"],
  ["#ffffff", "Wire pads sit on the edge named in their zone, each group's row of pads running along that edge; four ground loops, one in each corner zone"],
]
legend.forEach(([c, s], i) => {
  out.push(`<rect x="${MARGIN_L}" y="${y + i * 34 - 18}" width="26" height="22" fill="${c}" fill-opacity="0.35" stroke="${c}" stroke-width="2"/>`)
  text(MARGIN_L + 40, y + i * 34, s, 20)
})
const pageH = y + legend.length * 34 + 40
const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${Math.round(pageW)}" height="${Math.round(pageH)}" viewBox="0 0 ${Math.round(pageW)} ${Math.round(pageH)}" font-family="Helvetica, Arial, sans-serif">\n<rect width="100%" height="100%" fill="#ffffff"/>\n${out.join("\n")}\n</svg>\n`
const stem = path.join(OUT_DIR, "intent")
fs.writeFileSync(`${stem}.svg`, svg)
fs.rmSync(`${stem}.png`, { force: true })
const png = spawnSync("rsvg-convert", ["-o", `${stem}.png`, `${stem}.svg`], { encoding: "utf8" })
if (png.error !== undefined || png.status !== 0) throw new Error(`rsvg-convert did not render ${stem}.png: ${png.error?.message ?? png.stderr}`)
console.log(`wrote ${stem}.svg and ${stem}.png (${Math.round(pageW)} x ${Math.round(pageH)} px)`)
