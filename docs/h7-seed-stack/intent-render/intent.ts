/**
 * Draws each h7 Seed stack module board's draft placement intent as one page for the owner (plan 4 Task 5 Step 3): the
 * outline, the bus header J38/J39 and the four standoff holes with their washer keep-outs (locked, plan 4 Task 4), on the
 * Seed board the Seed's locked sockets, its plan and its three volumes, and every zone of the board's intent with the
 * parts it holds. The shape is the bench's `docs/h7-seed-bench/intent-render/intent.ts`, read, not imported.
 *
 *     bun docs/h7-seed-stack/intent-render/intent.ts
 *
 * writes drafted/h7-seed-stack/h7-seed-stack-<board>/renders/intent.svg and intent.png for the six boards. The PNG is
 * headless Chrome's screenshot of the SVG at its own size (`google-chrome --headless=new`). The bench used rsvg-convert,
 * which this machine does not have; ImageMagick's own renderer was tried and draws no strokes or rotated text, so the
 * outlines and dashed volumes the legend names were missing. Labels are horizontal all the same.
 *
 * Sources, nothing positional typed in: the zones from resolving each committed floorplan-intent.json against the
 * outline (tools/pcb/resolve-intent-zones.ts); the outline, header and holes from the stack's geometry
 * (circuits/h7-seed-stack/layout/board-geometry.ts); the Seed from the bench's functions at the locked pose. A missing
 * figure throws, naming it.
 */
import { spawnSync } from "node:child_process"
import fs from "node:fs"
import os from "node:os"
import path from "node:path"
import { BOARD_GEOMETRY_SOURCE, MODULE_SIZES, SEED_J1 } from "../../../circuits/h7-seed-stack/layout/board-geometry.ts"
import { WASHER_KEEPOUT_DIAMETER } from "../../../circuits/h7-seed-stack/layout/anchors.ts"
import { LAID_OUT_BOARDS, type LaidOutBoard } from "../../../circuits/h7-seed-stack/layout/model-boards.ts"
import { benchSeedOutline, benchSeedVolumes } from "../../../circuits/h7-seed-bench/layout/volumes.ts"
import { benchSocketPoses, socketPad } from "../../../circuits/h7-seed-bench/layout/seed.ts"
import { placedCourtyards } from "../../../tools/pcb/board-outline.ts"
import { resolveIntentZones } from "../../../tools/pcb/resolve-intent-zones.ts"

const REPO = path.resolve(import.meta.dir, "../../..")
/** Each board's own outline (G358, G361: the boards are not one size). */
const sizeOf = (board: LaidOutBoard): { readonly W: number; readonly H: number } => ({ W: MODULE_SIZES[board].width, H: MODULE_SIZES[board].depth })

/** Plain words for each zone, and its colour. */
const LABELS: Readonly<Record<string, { readonly title: string; readonly colour: string }>> = {
  bus_header: { title: "BUS HEADER J38, J39 (locked)", colour: "#555555" },
  supply: { title: "SUPPLIES: 12 V regulator U2 (laid flat), its caps", colour: "#d35400" },
  vmid: { title: "VMID BUFFER U3 and its caps", colour: "#8e44ad" },
  ground_loop_nw: { title: "GROUND LOOP", colour: "#7f8c8d" },
  ground_loop_ne: { title: "GROUND LOOP", colour: "#7f8c8d" },
  rail_pads: { title: "RAIL TEST PADS", colour: "#c0392b" },
  ground_loop_sw: { title: "GROUND LOOP", colour: "#7f8c8d" },
  ground_loop_se: { title: "GROUND LOOP", colour: "#7f8c8d" },
  relay_in: { title: "INPUT RELAY K1", colour: "#2a6fdb" },
  relay_out: { title: "OUTPUT RELAY K2", colour: "#2c9a4b" },
  relay_driver: { title: "RELAY DRIVER", colour: "#b8860b" },
  input_filter: { title: "INPUT FILTERS (nearest the header pins)", colour: "#16a085" },
  input_stage: { title: "INPUT STAGE U4 and its caps", colour: "#2a6fdb" },
  level_stage: { title: "LEVEL STAGE and its caps", colour: "#2c9a4b" },
  seed_coupling: { title: "SEED COUPLING CAPS (nearest the header pins)", colour: "#16a085" },
  output_stage: { title: "OUTPUT STAGE and its caps", colour: "#2a6fdb" },
  midi_out_and_spare: { title: "MIDI OUT and spare pins", colour: "#8e44ad" },
  midi_in: { title: "MIDI IN (opto)", colour: "#c0392b" },
  midi_out: { title: "MIDI OUT", colour: "#8e44ad" },
  spare_header: { title: "SPARE PINS", colour: "#7f8c8d" },
  usb: { title: "USB data and shield", colour: "#d35400" },
  expression: { title: "EXPRESSION", colour: "#b8860b" },
  seed: { title: "DAISY SEED - nothing else under it", colour: "#0b6e75" },
  seed_side: { title: "SEED TEST PADS", colour: "#0b6e75" },
}

interface Zoned { readonly name: string; readonly side: string; readonly refs: readonly string[]; readonly zone: readonly [number, number, number, number] }

const dirOf = (board: LaidOutBoard): string => path.join(REPO, `drafted/h7-seed-stack/h7-seed-stack-${board.replace("_", "-")}`)

function zonesOf(board: LaidOutBoard): readonly Zoned[] {
  const file = path.join(dirOf(board), "floorplan-intent.json")
  const { W, H } = sizeOf(board)
  const resolved = resolveIntentZones(JSON.parse(fs.readFileSync(file, "utf8")), { x0: 0, y0: 0, x1: W, y1: H }, file)
  const blocks = resolved["blocks"]
  if (!Array.isArray(blocks)) throw new Error(`intent-render: ${file} resolves to no blocks`)
  return blocks.flatMap((b: unknown): Zoned[] => {
    if (typeof b !== "object" || b === null || !("name" in b) || typeof b.name !== "string" || !("side" in b) || typeof b.side !== "string") {
      throw new Error(`intent-render: a block of ${file} has no name or side`)
    }
    if (!("zone" in b)) return []
    const refs = "refs" in b && Array.isArray(b.refs) ? b.refs.map(String) : []
    if (!Array.isArray(b.zone)) throw new Error(`intent-render: zone ${b.name} of ${file} is not a list`)
    const [a, c, d, e] = b.zone.map(Number)
    if (a === undefined || c === undefined || d === undefined || e === undefined) throw new Error(`intent-render: zone ${b.name} of ${file} is not four numbers`)
    return [{ name: b.name, side: b.side, refs, zone: [a, c, d, e] }]
  })
}

const esc = (s: string): string => s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;")
const f = (v: number): string => (Math.round(v * 100) / 100).toString()

function page(board: LaidOutBoard): string {
  const S = 9
  const ox = 90
  const oy = 130
  const out: string[] = []
  const { W, H } = sizeOf(board)
  const X = (x: number): number => ox + x * S
  const Y = (y: number): number => oy + y * S
  const text = (x: number, y: number, s: string, size: number, o: { fill?: string; weight?: number; anchor?: string; rotate?: number } = {}): void => {
    const rot = o.rotate !== undefined ? ` transform="rotate(${o.rotate} ${f(x)} ${f(y)})"` : ""
    out.push(`<text x="${f(x)}" y="${f(y)}" font-size="${size}" fill="${o.fill ?? "#1b1b1b"}" font-weight="${o.weight ?? 400}" text-anchor="${o.anchor ?? "start"}"${rot}>${esc(s)}</text>`)
  }
  text(ox, 50, `h7 Seed stack, ${board.replace("_", " ")} board: placement zones, ${W} x ${H} mm`, 30, { weight: 700 })
  text(ox, 88, "Seen from the parts' face, which faces away from the panel: the panel's left is on the right here.", 20, { fill: "#444444" })
  out.push(`<rect x="${f(X(0))}" y="${f(Y(0))}" width="${f(W * S)}" height="${f(H * S)}" fill="#f6f1e1" stroke="#6b5b2e" stroke-width="4"/>`)
  const zones = zonesOf(board).filter((z) => z.name !== "bus_header")
  for (const z of zones) {
    const l = LABELS[z.name]
    if (l === undefined) throw new Error(`intent-render: no plain-word label for zone ${z.name}`)
    const dash = z.side === "B" ? ` stroke-dasharray="18 10" fill="none"` : ` fill="${l.colour}" fill-opacity="0.13"`
    out.push(`<rect x="${f(X(z.zone[0]))}" y="${f(Y(z.zone[1]))}" width="${f((z.zone[2] - z.zone[0]) * S)}" height="${f((z.zone[3] - z.zone[1]) * S)}"${dash} stroke="${l.colour}" stroke-width="3"/>`)
  }
  // the locked parts, from the committed board's own courtyards
  const pcb = path.join(dirOf(board), `h7-seed-stack-${board.replace("_", "-")}.kicad_pcb`)
  const geometry = BOARD_GEOMETRY_SOURCE[board]
  const courts = new Map(placedCourtyards(fs.readFileSync(pcb, "utf8"), pcb).map((c) => [c.ref, c.box]))
  for (const a of geometry.anchors) {
    const c = courts.get(a.ref)
    if (c === undefined) throw new Error(`intent-render: the locked ${a.ref} has no courtyard on ${pcb}`)
    const colour = a.ref.startsWith("J3") ? "#555555" : "#0b6e75"
    out.push(`<rect x="${f(X(c.x0))}" y="${f(Y(c.y0))}" width="${f((c.x1 - c.x0) * S)}" height="${f((c.y1 - c.y0) * S)}" fill="${colour}" fill-opacity="0.35" stroke="${colour}" stroke-width="2"/>`)
  }
  const j38 = courts.get("J38")
  if (j38 === undefined) throw new Error(`intent-render: J38 has no courtyard on ${pcb}`)
  // above the board's top edge, where both parts' column 1 is (G361: the parts run north to south)
  text(X(j38.x0), Y(0) - 10, "bus header J38 (audio) and J39 (digital), locked - each part's column 1 at this top end", 15, { fill: "#333333", weight: 700 })
  if (board === "seed") {
    const pts = (ring: readonly { x: number; y: number }[]): string => ring.map((p) => `${f(X(p.x))},${f(Y(p.y))}`).join(" ")
    out.push(`<polygon points="${pts(benchSeedOutline(SEED_J1).polygon)}" fill="none" stroke="#1565c0" stroke-width="4"/>`)
    for (const v of benchSeedVolumes(SEED_J1)) {
      out.push(`<polygon points="${pts(v.polygon)}" fill="#ef6c00" fill-opacity="0.08" stroke="#ef6c00" stroke-width="3" stroke-dasharray="10 6"/>`)
    }
    const pair = benchSocketPoses(SEED_J1)
    const usb = socketPad(pair.J1, 1)
    text(X(usb.x) - 40, Y(usb.y) + 34, "Seed's USB plug, lying over the board", 15, { fill: "#ef6c00", weight: 700, anchor: "end" })
  }
  for (const h of geometry.boardOnlyFootprints) {
    out.push(`<circle cx="${f(X(h.x))}" cy="${f(Y(h.y))}" r="${f((WASHER_KEEPOUT_DIAMETER / 2) * S)}" fill="#c62828" fill-opacity="0.18" stroke="#c62828" stroke-width="2"/>`)
    out.push(`<circle cx="${f(X(h.x))}" cy="${f(Y(h.y))}" r="${f(1.6 * S)}" fill="#ffffff" stroke="#1b1b1b" stroke-width="2"/>`)
  }
  // labels last: the zone's name, then its parts
  for (const z of zones) {
    const l = LABELS[z.name]
    if (l === undefined) throw new Error(`intent-render: no plain-word label for zone ${z.name}`)
    const width = (z.zone[2] - z.zone[0]) * S - 16
    const lines = [l.title, ...wrap(z.refs.join(" "), Math.max(8, Math.floor(width / (0.56 * 15))))]
    // a zone reaching up into the header strip is labelled below the header, so its text does not cross the header's
    const top = z.zone[1] < j38.y1 + 1 ? j38.y1 + 1 : z.zone[1]
    const tall = (z.zone[3] - top) * S
    const size = Math.min(20, width / (0.56 * Math.max(...lines.map((s) => s.length))), (tall - 10) / (lines.length * 1.3))
    lines.forEach((s, i) => text(X(z.zone[0]) + 8, Y(top) + 8 + size + i * size * 1.3, s, size, { fill: l.colour, weight: i === 0 ? 700 : 400 }))
  }
  text(X(W), Y(H) + 26, "this edge is under the panel's LEFT side", 17, { anchor: "end", weight: 700 })
  text(X(0), Y(H) + 50, "this edge is under the panel's RIGHT side", 17, { weight: 700 })
  const legendY = Y(H) + 94
  const legend: readonly (readonly [string, string])[] = [
    ["#555555", "grey: the bus header's two sockets, locked on every board"],
    ["#c62828", "red: the four standoff holes and their 7.0 mm washer keep-outs"],
    ...(board === "seed" ? [["#ef6c00", "dashed orange: the Seed's three volumes (its body, its USB plug, the debug cable); blue: the Seed's outline"] as const] : []),
    ["#f6f1e1", "coloured areas: the zones, all on the parts' face, each with the parts it holds"],
  ]
  legend.forEach(([c, s], i) => {
    out.push(`<rect x="${ox}" y="${legendY + i * 32 - 18}" width="26" height="22" fill="${c}" fill-opacity="0.35" stroke="${c}" stroke-width="2"/>`)
    text(ox + 40, legendY + i * 32, s, 19)
  })
  // the title and legend are wider than a narrow board, so the page is at least wide enough for them
  const pw = Math.max(Math.round(X(W) + 90), 1250)
  const ph = Math.round(legendY + legend.length * 32 + 20)
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${pw}" height="${ph}" viewBox="0 0 ${pw} ${ph}" font-family="Helvetica, Arial, sans-serif">\n<rect width="100%" height="100%" fill="#ffffff"/>\n${out.join("\n")}\n</svg>\n`
}

function wrap(s: string, n: number): string[] {
  const out: string[] = []
  let line = ""
  for (const w of s.split(" ")) {
    if (line.length > 0 && line.length + 1 + w.length > n) {
      out.push(line)
      line = w
    } else line = line.length === 0 ? w : `${line} ${w}`
  }
  if (line.length > 0) out.push(line)
  return out
}

const CHROME_PROFILE = fs.mkdtempSync(path.join(os.tmpdir(), "h7-stack-intent-chrome-"))
for (const board of LAID_OUT_BOARDS) {
  const stem = path.join(dirOf(board), "renders", "intent")
  fs.mkdirSync(path.dirname(stem), { recursive: true })
  fs.writeFileSync(`${stem}.svg`, page(board))
  fs.rmSync(`${stem}.png`, { force: true })
  const svg = fs.readFileSync(`${stem}.svg`, "utf8")
  const size = /width="(\d+)" height="(\d+)"/.exec(svg)
  if (size === null) throw new Error(`intent-render: ${stem}.svg states no width and height`)
  const png = spawnSync("google-chrome", [
    "--headless=new", "--disable-gpu", "--no-sandbox", "--hide-scrollbars", `--user-data-dir=${CHROME_PROFILE}`,
    `--window-size=${size[1]},${size[2]}`, `--screenshot=${stem}.png`, `file://${stem}.svg`,
  ], { encoding: "utf8", timeout: 60000 })
  if (png.error !== undefined || png.status !== 0 || !fs.existsSync(`${stem}.png`)) throw new Error(`google-chrome did not render ${stem}.png: ${png.error?.message ?? png.stderr}`)
  console.log(`wrote ${path.relative(REPO, stem)}.svg and .png`)
}
fs.rmSync(CHROME_PROFILE, { recursive: true, force: true })
