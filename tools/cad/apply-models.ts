/**
 * The render-only copy of the board: the fork's text with every footprint's `(model ...)`
 * entries replaced by what the part set says. The fork's own file is never written; the
 * caller writes the returned text under build/.
 *
 *  - a `generated` or `vendor` part gets its model at the placement in tools/cad/place.ts;
 *    a part listed in `flips` sits on the other side of the board from its footprint (a
 *    toggle through the face): its model is turned over about X and moved down by the given
 *    seat-to-seat distance;
 *  - a `kicad` part keeps KiCad's library model, with `${KICAD<n>_3DMODEL_DIR}` resolved to
 *    `modelDir` and a `.wrl` swapped for the `.step` of the same name (KiCad's own
 *    `--subst-models` rule); a part whose model is absent or not on disk is `unmodelled`;
 *  - a `none` part (a wire pad) loses its model.
 */
import fs from "node:fs"
import path from "node:path"
import { GENERATED, generatedStepPath } from "./generated.ts"
import type { Transform, Vec3 } from "./geometry.ts"
import type { PartSet } from "./part-set.ts"
import { placementFor } from "./place.ts"
import { readFootprints } from "./board.ts"
import { vendorModelPath } from "./vendor.ts"

export interface ApplyOptions {
  /** KiCad's installed 3D-model library (lib/kicad/install.ts defaultModelDir). */
  readonly modelDir: string
  /** Reference -> board-frame distance between the F and B seating planes, for a part mounted on the side opposite its footprint. */
  readonly flips: Readonly<Record<string, number>>
}

export interface Applied {
  readonly text: string
  /** "<ref>: <reason>" for every footprint that gets no model. */
  readonly unmodelled: string[]
  /** Reference -> the transform its model was given (generated and vendor parts). */
  readonly transforms: Readonly<Record<string, { step: string; transform: Transform }>>
}

function fmt(v: Vec3): string {
  return v.map((n) => String(Number(n.toFixed(6)))).join(" ")
}

function modelText(file: string, t: Transform): string {
  return `\n\t\t(model ${JSON.stringify(file)}\n\t\t\t(offset (xyz ${fmt(t.offset)}))\n\t\t\t(scale (xyz ${fmt(t.scale)}))\n\t\t\t(rotate (xyz ${fmt(t.rotate)}))\n\t\t)`
}

/** The same placement, turned over about the board's mid-plane: rotate X 180 and move down by the seat-to-seat distance. */
export function flipped(t: Transform, seats: number, ref: string): Transform {
  if (t.rotate[0] !== 0 || t.rotate[1] !== 0) throw new Error(`${ref}: turning over a placement that already rotates about X or Y is not supported; its placement in tools/cad/place.ts must rotate about Z only`)
  return { scale: t.scale, rotate: [180, 0, neg(t.rotate[2])], offset: [t.offset[0], neg(t.offset[1]), neg(t.offset[2]) - seats] }
}

/** Negation that never writes "-0" into the board file. */
function neg(n: number): number {
  return n === 0 ? 0 : -n
}

function partStep(model: string, source: "generated" | "vendor"): string {
  if (source === "vendor") return vendorModelPath(model)
  const g = GENERATED.find((m) => m.name === model)
  if (g === undefined) throw new Error(`no generated model "${model}"`)
  return generatedStepPath(g)
}

/** A KiCad library model path resolved on disk, or the reason it is not. */
export function resolveKicadModel(file: string, modelDir: string): { path: string } | { missing: string } {
  const resolved = file.replace(/^\$\{KICAD\d*_3DMODEL_DIR\}/, modelDir)
  if (resolved.includes("${")) return { missing: `model path ${file} names a variable other than KICAD<n>_3DMODEL_DIR` }
  const step = resolved.replace(/\.wrl$/i, ".step")
  if (fs.existsSync(step)) return { path: step }
  if (fs.existsSync(resolved)) return { path: resolved }
  return { missing: `model ${path.basename(step)} is not in ${path.dirname(step)}` }
}

export function applyModels(pcbText: string, set: PartSet, opts: ApplyOptions): Applied {
  const edits: { start: number; end: number; text: string }[] = []
  const unmodelled: string[] = []
  const transforms: Record<string, { step: string; transform: Transform }> = {}
  for (const fp of readFootprints(pcbText)) {
    const entry = set.board[fp.ref]
    const isNone = set.none.some((n) => n.ref === fp.ref)
    if (entry === undefined && !isNone) {
      throw new Error(`${fp.ref} is on the board but not in part set "${set.name}"; load the set with loadPartSet, which holds it total over the board`)
    }
    for (const m of fp.models) edits.push({ start: m.start, end: m.end, text: "" })
    if (isNone || entry === undefined) continue
    const close = fp.end - 1
    if (entry.source === "kicad") {
      if (fp.models.length === 0) {
        unmodelled.push(`${fp.ref}: footprint ${fp.footprint} has no 3D model`)
        continue
      }
      const kept: string[] = []
      for (const m of fp.models) {
        const r = resolveKicadModel(m.file, opts.modelDir)
        if ("missing" in r) unmodelled.push(`${fp.ref}: ${r.missing}`)
        else kept.push(modelText(r.path, { offset: m.offset, rotate: m.rotate, scale: [1, 1, 1] }))
      }
      if (kept.length > 0) edits.push({ start: close, end: close, text: kept.join("") })
      continue
    }
    const placement = placementFor(entry.model, fp.footprint, fp.ref)
    const seats = opts.flips[fp.ref]
    const t = seats === undefined ? placement.transform : flipped(placement.transform, seats, fp.ref)
    const step = partStep(entry.model, entry.source)
    transforms[fp.ref] = { step, transform: t }
    edits.push({ start: close, end: close, text: modelText(step, t) })
  }
  for (const ref of Object.keys(opts.flips)) {
    if (transforms[ref] === undefined) throw new Error(`${ref} is to be turned over but has no generated or vendor model in set "${set.name}"`)
  }
  edits.sort((a, b) => b.start - a.start || b.end - a.end)
  let text = pcbText
  for (const e of edits) text = text.slice(0, e.start) + e.text + text.slice(e.end)
  return { text, unmodelled, transforms }
}
