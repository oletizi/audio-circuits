/**
 * Renders of an assembly STEP on one labelled contact sheet: the face from above, each end,
 * each long side, and a cut along the length. The views are named in the enclosure frame
 * (tools/cad/enclosure.ts: X short axis, Y long axis, Z from the lid to the face) and in Tayda's
 * side letters (A face, B and D the ends, C and E the long sides). The renders are drawings for
 * the owner to look at; nothing here judges them.
 *
 * `renderSheet(step, outDir, title, subtitle)` writes `<outDir>/views/*.png` (py/render_views.py,
 * VTK off screen) and `<outDir>/contact-sheet.png` (py/contact_sheet.py).
 */
import fs from "node:fs"
import path from "node:path"
import { runCadJson } from "./env.ts"

interface View {
  readonly name: string
  readonly label: string
  readonly eye: readonly [number, number, number]
  readonly up: readonly [number, number, number]
  readonly clip: { origin: readonly number[]; normal: readonly number[] } | null
  readonly enclosure_opacity: number
}

/** The enclosure drawn see-through in the outside views, so the parts inside show. */
const SEE_THROUGH = 0.3

export const VIEWS: readonly View[] = [
  { name: "face-A", label: "face (side A), from above", eye: [0, 0, 1], up: [0, 1, 0], clip: null, enclosure_opacity: SEE_THROUGH },
  { name: "end-B", label: "end B (DC jack end), from +Y", eye: [0, 1, 0], up: [0, 0, 1], clip: null, enclosure_opacity: SEE_THROUGH },
  { name: "end-D", label: "end D, from -Y", eye: [0, -1, 0], up: [0, 0, 1], clip: null, enclosure_opacity: SEE_THROUGH },
  { name: "side-C", label: "side C, from -X", eye: [-1, 0, 0], up: [0, 0, 1], clip: null, enclosure_opacity: SEE_THROUGH },
  { name: "side-E", label: "side E, from +X", eye: [1, 0, 0], up: [0, 0, 1], clip: null, enclosure_opacity: SEE_THROUGH },
  { name: "cut-length", label: "cut along the length at X = 0, from +X", eye: [1, 0, 0], up: [0, 0, 1], clip: { origin: [0, 0, 0], normal: [-1, 0, 0] }, enclosure_opacity: 1 },
]

function isRecord(v: unknown): v is Record<string, unknown> {
  return typeof v === "object" && v !== null && !Array.isArray(v)
}

export function renderSheet(step: string, outDir: string, title: string, subtitle: string): { sheet: string; images: string[] } {
  const viewDir = path.join(outDir, "views")
  fs.mkdirSync(viewDir, { recursive: true })
  const job = path.join(viewDir, "render-job.json")
  fs.writeFileSync(job, JSON.stringify({ step, out_dir: viewDir, size: [1200, 900], views: VIEWS }))
  const raw = runCadJson("render_views.py", [job])
  const images = isRecord(raw) ? raw["images"] : undefined
  if (!Array.isArray(images)) throw new Error("render_views.py printed no images; the script and tools/cad/render.ts disagree")
  const list = images.map((i) => {
    if (!isRecord(i) || typeof i["file"] !== "string" || typeof i["label"] !== "string") throw new Error("render_views.py printed a malformed image entry")
    if (!fs.existsSync(i["file"])) throw new Error(`render_views.py reported ${i["file"]}, which is not on disk`)
    return { file: i["file"], label: i["label"] }
  })
  const sheet = path.join(outDir, "contact-sheet.png")
  const sheetJob = path.join(viewDir, "sheet-job.json")
  fs.writeFileSync(sheetJob, JSON.stringify({ title, subtitle, columns: 3, cell: [600, 450], out: sheet, images: list }))
  runCadJson("contact_sheet.py", [sheetJob])
  if (!fs.existsSync(sheet)) throw new Error(`contact_sheet.py did not write ${sheet}`)
  return { sheet, images: list.map((i) => i.file) }
}
