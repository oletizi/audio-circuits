/**
 * THE BOX VIEW OF A BOARD (plan 2 Task 8): the board in the box frame, seen from above, with the box's inside plan,
 * its lid-screw bosses and corner allowances, the panel's outline, cut-outs and holes, every keep-out, the outlines of
 * what is mounted over the board (the h7 Seed prototype's Daisy Seed), every mechanical volume with its z range
 * labelled, and every footprint's courtyard on its own face.
 *
 * Everything drawn is read, nothing positional is typed in: the outline, cut-outs, holes, board-only footprints and
 * keep-outs from the board's fixed geometry (`./geometry-source.ts`); the box, outlines and volumes from its layout
 * data (`./layout-data.ts`, which leaves out the Seed's USB plug volumes by the owner's G325, so they are not drawn);
 * the courtyards from the board itself with KiCad's pcbnew (`./footprint-courtyards.py`). The board frame is the box
 * frame for the h7 Seed prototype's main board (`circuits/h7-seed-prototype/layout/board-geometry.ts`), so no
 * transform is applied; the hung boards are drawn where they sit on the panel, outside the box.
 *
 * The volumes are numbered on the drawing and named, with their z range, in the key beside it: several share one plan
 * (the Seed's body and its underside), so a label on each polygon would sit on top of another.
 *
 * THE BENCH VIEW (h7 Seed bench board plan, Task 6): a board under the bench profile has no box, so its view is the
 * board in its own frame, seen from above - the outline, cut-outs and holes, the keep-outs, the outlines of what is
 * mounted over it (its Seed), every volume and every courtyard - with no box, bosses or corner allowances, since there
 * are none. The plan is the board outline's extent plus the margin.
 *
 * This is a drawing for the owner to look at. Nothing here judges it.
 */
import fs from "node:fs"
import path from "node:path"
import { spawnSync } from "node:child_process"
import { defaultKicadPython } from "../../lib/kicad/install.ts"
import type { PcbBoardConfig } from "./board-config.ts"
import type { GeometryPoint } from "./board-geometry.ts"
import { loadBoardGeometry } from "./geometry-source.ts"
import { loadLayoutData, type LayoutBox } from "./layout-data.ts"

const COURTYARDS = path.join(import.meta.dir, "footprint-courtyards.py")
const SCALE = 9
const MARGIN = 12
const KEY_WIDTH = 520

interface Courtyard {
  readonly side: "F" | "B"
  readonly rings: readonly (readonly (readonly [number, number])[])[]
}

const isRecord = (v: unknown): v is Readonly<Record<string, unknown>> => typeof v === "object" && v !== null && !Array.isArray(v)

function courtyards(board: string): ReadonlyMap<string, Courtyard> {
  const python = defaultKicadPython()
  const run = spawnSync(python, [COURTYARDS, board], { encoding: "utf8", maxBuffer: 1 << 28 })
  if (run.error !== undefined || run.status !== 0) throw new Error(`${python} ${COURTYARDS} ${board} failed: ${run.error?.message ?? run.stderr}`)
  const raw: unknown = JSON.parse(run.stdout)
  if (!isRecord(raw)) throw new Error(`${COURTYARDS} printed no object`)
  const out = new Map<string, Courtyard>()
  for (const [ref, v] of Object.entries(raw)) {
    if (!isRecord(v) || (v["side"] !== "F" && v["side"] !== "B") || !Array.isArray(v["rings"])) throw new Error(`${COURTYARDS}: ${ref} is malformed`)
    const rings = v["rings"].map((ring: unknown) => {
      if (!Array.isArray(ring)) throw new Error(`${COURTYARDS}: ${ref} has a ring that is not a list`)
      return ring.map((p: unknown): readonly [number, number] => {
        if (!Array.isArray(p) || typeof p[0] !== "number" || typeof p[1] !== "number") throw new Error(`${COURTYARDS}: ${ref} has a malformed point`)
        return [p[0], p[1]]
      })
    })
    out.set(ref, { side: v["side"], rings })
  }
  return out
}

const esc = (s: string): string => s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;")
const r2 = (v: number): string => (Math.round(v * 100) / 100).toString()

/** Which mechanical view a board gets: its layout data's profile, `box` or `bench`. */
export async function viewKind(config: PcbBoardConfig): Promise<"box" | "bench"> {
  return (await loadLayoutData(config)).bench !== undefined ? "bench" : "box"
}

/** Writes `<stem>.svg` and `<stem>.png` (the box view, or the bench view for a bench board); returns both paths. */
export async function writeBoxView(config: PcbBoardConfig, board: string, stem: string): Promise<readonly string[]> {
  const geometry = await loadBoardGeometry(config)
  const data = await loadLayoutData(config)
  const yards = courtyards(board)
  const box: LayoutBox | undefined = data.box
  const xs = geometry.outline.map((p) => p.x)
  const ys = geometry.outline.map((p) => p.y)
  if (box === undefined && xs.length === 0) throw new Error(`${config.geometry ?? "geometry"}: a bench board's view is framed by its outline, and the outline has no points`)
  const inside = box !== undefined ? box.inside : { xMin: Math.min(...xs), xMax: Math.max(...xs), yMin: Math.min(...ys), yMax: Math.max(...ys) }
  const x0 = inside.xMin - MARGIN
  const y0 = inside.yMin - MARGIN
  const extentY = Math.max(inside.yMax, ...ys) + MARGIN
  const width = Math.round((inside.xMax + MARGIN - x0) * SCALE) + KEY_WIDTH
  const height = Math.round((extentY - y0) * SCALE)
  const X = (x: number): string => r2((x - x0) * SCALE)
  const Y = (y: number): string => r2((y - y0) * SCALE)
  const pts = (ring: readonly GeometryPoint[]): string => ring.map((p) => `${X(p.x)},${Y(p.y)}`).join(" ")
  const planWidth = Math.round((inside.xMax + MARGIN - x0) * SCALE)
  // The plan is clipped to the box and its margin: parts parked off the board are not in the box, and their courtyards
  // would otherwise run under the key.
  const out: string[] = [
    `<rect width="${width}" height="${height}" fill="#ffffff"/>`,
    `<defs><clipPath id="plan"><rect x="0" y="0" width="${planWidth}" height="${height}"/></clipPath></defs>`,
    `<g clip-path="url(#plan)">`,
  ]
  const text = (x: number, y: number, s: string, size = 12, fill = "#1b1b1b"): void => {
    out.push(`<text x="${r2(x)}" y="${r2(y)}" font-size="${size}" fill="${fill}">${esc(s)}</text>`)
  }

  if (box !== undefined) {
    out.push(`<rect x="${X(inside.xMin)}" y="${Y(inside.yMin)}" width="${r2((inside.xMax - inside.xMin) * SCALE)}" height="${r2((inside.yMax - inside.yMin) * SCALE)}" fill="none" stroke="#1b1b1b" stroke-width="2"/>`)
    for (const c of box.cornerAllowances) {
      out.push(`<rect x="${X(c.xMin)}" y="${Y(c.yMin)}" width="${r2((c.xMax - c.xMin) * SCALE)}" height="${r2((c.yMax - c.yMin) * SCALE)}" fill="none" stroke="#1b1b1b" stroke-dasharray="4 3"/>`)
    }
    for (const b of box.bosses) out.push(`<circle cx="${X(b.x)}" cy="${Y(b.y)}" r="${r2(1.5 * SCALE)}" fill="none" stroke="#1b1b1b"/>`)
  }

  out.push(`<polygon points="${pts(geometry.outline)}" fill="#f3efe2" stroke="#6b5b2e" stroke-width="2"/>`)
  for (const c of geometry.cutouts) out.push(`<polygon points="${pts(c.polygon)}" fill="#ffffff" stroke="#6b5b2e" stroke-width="1.5"/>`)

  for (const [ref, yard] of yards) {
    const colour = yard.side === "F" ? "#2e7d32" : "#6a1b9a"
    for (const ring of yard.rings) {
      out.push(`<polygon points="${ring.map(([x, y]) => `${X(x)},${Y(y)}`).join(" ")}" fill="none" stroke="${colour}" stroke-width="1"${yard.side === "B" ? ' stroke-dasharray="3 2"' : ""}><title>${esc(ref)}</title></polygon>`)
    }
  }

  for (const k of geometry.keepouts) out.push(`<polygon points="${pts(k.polygon)}" fill="#c62828" fill-opacity="0.18" stroke="#c62828" stroke-width="1.2"/>`)
  for (const h of geometry.holes) out.push(`<circle cx="${X(h.x)}" cy="${Y(h.y)}" r="${r2((h.diameter / 2) * SCALE)}" fill="#ffffff" stroke="#1b1b1b" stroke-width="1.5"/>`)
  for (const f of geometry.boardOnlyFootprints) {
    out.push(`<path d="M${X(f.x - 1)},${Y(f.y)} L${X(f.x + 1)},${Y(f.y)} M${X(f.x)},${Y(f.y - 1)} L${X(f.x)},${Y(f.y + 1)}" stroke="#1b1b1b" stroke-width="1.5"/>`)
    text((f.x - x0) * SCALE + 6, (f.y - y0) * SCALE - 6, f.ref, 10)
  }
  for (const o of data.outlines) out.push(`<polygon points="${pts(o.polygon)}" fill="none" stroke="#1565c0" stroke-width="3"/>`)

  data.volumes.forEach((v, i) => {
    out.push(`<polygon points="${pts(v.polygon)}" fill="none" stroke="#ef6c00" stroke-width="1.6" stroke-dasharray="6 3"/>`)
    const first = v.polygon[0]
    if (first === undefined) throw new Error(`volume ${v.name} has no points`)
    const cx = (first.x - x0) * SCALE + 4 + 14 * (i % 3)
    const cy = (first.y - y0) * SCALE + 14 + 14 * Math.floor(i / 3)
    out.push(`<circle cx="${r2(cx)}" cy="${r2(cy - 4)}" r="7" fill="#ef6c00"/>`)
    out.push(`<text x="${r2(cx)}" y="${r2(cy)}" font-size="10" font-weight="700" text-anchor="middle" fill="#ffffff">${i + 1}</text>`)
  })

  out.push("</g>")
  const kx = planWidth + 16
  let ky = 28
  const line = (s: string, size = 13, fill = "#1b1b1b"): void => {
    text(kx, ky, s, size, fill)
    ky += size + 7
  }
  if (box !== undefined) {
    line(`${path.basename(board)} in the box frame, seen from above`, 14)
    line("box inside plan, bosses and corner allowances: black")
    line("panel outline and cut-outs: brown; holes: white circles; drilled holes: crosses")
  } else {
    line(`${path.basename(board)} in its own frame, seen from above`, 14)
    line("bench profile: no enclosure, so no box is drawn (G333)")
    line("board outline and cut-outs: brown; holes: white circles; drilled holes: crosses")
  }
  line("courtyards: green top face, purple dashed underside")
  line("keep-outs: red; Daisy Seed outline: blue", 13)
  line(`volumes, orange dashed, z from the ${box !== undefined ? "main " : ""}board's top face:`, 13, "#ef6c00")
  data.volumes.forEach((v, i) => line(`${i + 1}  ${v.name}: z ${v.zMin.toFixed(2)} .. ${v.zMax.toFixed(2)} mm`, 12))
  line("keep-outs:", 11)
  for (const k of geometry.keepouts) line(`  ${k.name}`, 11)
  line(`the plan is cut off ${MARGIN} mm outside the ${box !== undefined ? "box" : "board outline"}; anything further out (parked parts) is not shown`, 11)

  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${width}" height="${Math.max(height, ky + 20)}" viewBox="0 0 ${width} ${Math.max(height, ky + 20)}" font-family="Helvetica, Arial, sans-serif">\n${out.join("\n")}\n</svg>\n`
  fs.mkdirSync(path.dirname(stem), { recursive: true })
  fs.writeFileSync(`${stem}.svg`, svg)
  fs.rmSync(`${stem}.png`, { force: true })
  const png = spawnSync("rsvg-convert", ["-o", `${stem}.png`, `${stem}.svg`], { encoding: "utf8" })
  if (png.error !== undefined || png.status !== 0) {
    throw new Error(`rsvg-convert did not render ${stem}.png (${png.error?.message ?? png.stderr}); install librsvg (brew install librsvg). The PNG is not left stale silently.`)
  }
  return [`${stem}.svg`, `${stem}.png`]
}
