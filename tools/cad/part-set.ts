/**
 * A part set: which model stands for each board reference and each panel hole, so one
 * buildable option is assembled from a file. Adding a set is adding a JSON file.
 *
 * `board` keys are KiCad references; `panel` holes are the Tayda template's 1-based line
 * numbers (`TemplateHole.line`); `stacked` modules sit on other board parts (the Daisy
 * Seed on its sockets). `loadPartSet` resolves every model in its registry and refuses
 * anything unknown, a `rejected` vendor model, or the enclosure as a part.
 */
import fs from "node:fs"
import { GENERATED } from "./generated.ts"
import { PANEL_PARTS } from "./panel-parts.ts"
import { PLACEMENTS } from "./place.ts"
import type { TemplateHole } from "./template.ts"
import { loadVendorManifest } from "./vendor.ts"

/** "kicad": the part keeps KiCad's own library model, which is not in a registry here. */
export type BoardSource = "generated" | "vendor" | "kicad"
export type ModelSource = "generated" | "vendor"
export type PanelSource = "generated" | "vendor" | "panel"

/** An owner decision the set's build follows, with his words verbatim (docs/known-gaps.md holds the entry). */
export interface BuildDecision {
  id: string
  owner: string
  decides: string
}

export interface PartSet {
  name: string
  /** `build`: the owner decisions (ids in `decisions`) the part is fitted under, when its model is built to one or placed by one. */
  board: Record<string, { model: string; source: BoardSource; build?: string[] }>
  decisions: BuildDecision[]
  /** `plus_y_at`: the socket pad the model's +Y end sits over (its orientation), with the document that says so. */
  stacked: { name: string; model: string; source: ModelSource; on: string[]; plus_y_at: { ref: string; pad: string; cite: string } }[]
  /** Board references with nothing to place (wire pads, test points), each with the reason. */
  none: { ref: string; reason: string }[]
  panel: { hole: number; role: string; model: string; source: PanelSource }[]
  note: string
}

/** The vendor entry that is the enclosure itself and so never a part. */
const ENCLOSURE_MODEL = "hammond-1590n1"

function isRecord(v: unknown): v is Record<string, unknown> {
  return typeof v === "object" && v !== null && !Array.isArray(v)
}

function text(r: Record<string, unknown>, key: string, where: string): string {
  const v = r[key]
  if (typeof v !== "string" || v.trim() === "") throw new Error(`${where}: "${key}" must be a non-empty string; fix it in the part-set file`)
  return v
}

function oneOf<T extends string>(v: string, allowed: readonly T[], where: string): T {
  const hit = allowed.find((a) => a === v)
  if (hit === undefined) throw new Error(`${where}: source "${v}" must be one of ${allowed.join(", ")}`)
  return hit
}

function arr(v: unknown, where: string): unknown[] {
  if (!Array.isArray(v)) throw new Error(`${where} must be an array`)
  return v
}

function obj(v: unknown, where: string): Record<string, unknown> {
  if (!isRecord(v)) throw new Error(`${where} must be an object`)
  return v
}

function parse(file: string): PartSet {
  let raw: unknown
  try {
    raw = JSON.parse(fs.readFileSync(file, "utf8"))
  } catch (e) {
    throw new Error(`part set ${file} cannot be read as JSON: ${e instanceof Error ? e.message : String(e)}`)
  }
  const r = obj(raw, file)
  const board: PartSet["board"] = {}
  const seen = new Set<string>()
  const claim = (ref: string, where: string): void => {
    if (seen.has(ref)) throw new Error(`${where}: board reference "${ref}" is listed more than once in ${file}; each reference is accounted for exactly once`)
    seen.add(ref)
  }
  for (const [ref, v] of Object.entries(obj(r["board"], `${file}: board`))) {
    const w = `${file}: board.${ref}`
    const e = obj(v, w)
    claim(ref, w)
    const source = oneOf(text(e, "source", w), ["generated", "vendor"], w)
    const build = e["build"] === undefined ? undefined : arr(e["build"], `${w}.build (the owner decisions the part is fitted under, as a list of ids)`).map((x) => {
      if (typeof x !== "string") throw new Error(`${w}.build must hold decision ids`)
      return x
    })
    board[ref] = { model: text(e, "model", w), source, ...(build === undefined ? {} : { build }) }
  }
  const decisions = (r["decisions"] === undefined ? [] : arr(r["decisions"], `${file}: decisions`)).map((v, i) => {
    const w = `${file}: decisions[${i}]`
    const e = obj(v, w)
    return { id: text(e, "id", w), owner: text(e, "owner", w), decides: text(e, "decides", w) }
  })
  for (const ref of arr(r["kicad"], `${file}: kicad`)) {
    if (typeof ref !== "string") throw new Error(`${file}: kicad must hold reference strings`)
    claim(ref, `${file}: kicad`)
    board[ref] = { model: "kicad-library", source: "kicad" }
  }
  const none = arr(r["none"], `${file}: none`).map((v, i) => {
    const w = `${file}: none[${i}]`
    const e = obj(v, w)
    const ref = text(e, "ref", w)
    claim(ref, w)
    return { ref, reason: text(e, "reason", w) }
  })
  const stacked = arr(r["stacked"], `${file}: stacked`).map((v, i) => {
    const w = `${file}: stacked[${i}]`
    const e = obj(v, w)
    const at = obj(e["plus_y_at"], `${w}.plus_y_at (the socket pad the model's +Y end sits over; it is not defaulted, a module turned end for end still fits its sockets)`)
    return {
      plus_y_at: { ref: text(at, "ref", `${w}.plus_y_at`), pad: text(at, "pad", `${w}.plus_y_at`), cite: text(at, "cite", `${w}.plus_y_at`) },
      name: text(e, "name", w),
      model: text(e, "model", w),
      source: oneOf(text(e, "source", w), ["generated", "vendor"], w),
      on: arr(e["on"], `${w}.on`).map((x) => {
        if (typeof x !== "string") throw new Error(`${w}.on must hold strings`)
        return x
      }),
    }
  })
  const panel_holes = new Set<number>()
  const panel = arr(r["panel"], `${file}: panel`).map((v, i) => {
    const w = `${file}: panel[${i}]`
    const e = obj(v, w)
    const hole = e["hole"]
    if (typeof hole !== "number" || !Number.isInteger(hole)) throw new Error(`${w}: "hole" must be an integer template line number`)
    if (panel_holes.has(hole)) throw new Error(`${file}: panel hole ${hole} is listed more than once; one part per hole`)
    panel_holes.add(hole)
    return { hole, role: text(e, "role", w), model: text(e, "model", w), source: oneOf(text(e, "source", w), ["generated", "vendor", "panel"], w) }
  })
  return { name: text(r, "name", file), board, decisions, none, stacked, panel, note: text(r, "note", file) }
}

/**
 * A model built to an owner decision (`asBuilt` in generated-parts.ts), or placed on its pads by
 * one (`decision` on its placement in place.ts), is used only where the entry cites every such
 * decision and the set records each with his words; a citation the model and its placement do not
 * follow is refused too, so the record and the geometry cannot drift apart.
 */
function checkBuild(set: PartSet, file: string): void {
  for (const [ref, e] of Object.entries(set.board)) {
    const g = e.source === "generated" ? GENERATED.find((m) => m.name === e.model) : undefined
    const placed = e.source === "kicad" ? undefined : PLACEMENTS[e.model]
    const want = [
      ...(g?.asBuilt === undefined ? [] : [{ id: g.asBuilt.decision, what: `${e.model} is built to it (${g.asBuilt.change})` }]),
      ...(placed?.onPads === undefined ? [] : [{ id: placed.onPads.decision, what: `${e.model} is placed on its pads by it (tools/cad/place.ts)` }]),
    ]
    const cited = e.build ?? []
    for (const w of want) {
      if (!cited.includes(w.id)) throw new Error(`${file}: board.${ref} does not cite owner decision ${w.id}, but ${w.what}; add "${w.id}" to the entry's "build", and the decision to "decisions"`)
    }
    for (const id of cited) {
      if (!want.some((w) => w.id === id)) throw new Error(`${file}: board.${ref} cites build decision ${id}, but neither ${e.model} nor its placement follows it; remove it from "build" or use the model that does`)
      if (!set.decisions.some((d) => d.id === id)) throw new Error(`${file}: board.${ref} cites ${id}, which is not in the set's "decisions"; record it there with the owner's words (docs/known-gaps.md ${id})`)
    }
  }
}

function resolveModel(model: string, source: BoardSource | PanelSource, where: string): void {
  if (source === "kicad") return
  if (source === "generated") {
    if (!GENERATED.some((g) => g.name === model)) {
      throw new Error(`${where}: no generated model "${model}"; known: ${GENERATED.map((g) => g.name).join(", ")}. Add it to tools/cad/generated-parts.ts or fix the part set.`)
    }
    return
  }
  if (source === "panel") {
    if (!PANEL_PARTS.some((p) => p.name === model)) {
      throw new Error(`${where}: no panel part "${model}"; known: ${PANEL_PARTS.map((p) => p.name).join(", ")}. Add it to tools/cad/panel-parts.ts or fix the part set.`)
    }
    return
  }
  const vendor = loadVendorManifest()
  const v = vendor.find((m) => m.name === model)
  if (v === undefined) {
    throw new Error(`${where}: no vendor model "${model}"; known: ${vendor.map((m) => m.name).join(", ")}. Add it to cad/models/vendor.json or fix the part set.`)
  }
  if (model === ENCLOSURE_MODEL) {
    throw new Error(`${where}: "${model}" is the enclosure, not a part; the enclosure comes from cad/enclosures/tayda-125B.json`)
  }
  if (v.rejected !== undefined) {
    throw new Error(`${where}: vendor model "${model}" is rejected (${v.rejected}); use a generated model or another vendor model`)
  }
}

/** Load a part set and check it against the board's references and the drill template's holes; any mismatch throws. */
export function loadPartSet(file: string, boardRefs: readonly string[], holes: readonly TemplateHole[]): PartSet {
  const set = parse(file)
  for (const n of set.none) {
    if (!boardRefs.includes(n.ref)) throw new Error(`${file}: none reference "${n.ref}" is not on the board; fix the part set`)
  }
  const unaccounted = boardRefs.filter((ref) => set.board[ref] === undefined && !set.none.some((n) => n.ref === ref))
  if (unaccounted.length > 0) {
    throw new Error(`${file}: ${unaccounted.length} board references unaccounted for: ${unaccounted.join(", ")}. List each in board (with a model), kicad, or none (with a reason).`)
  }
  for (const [ref, e] of Object.entries(set.board)) {
    if (!boardRefs.includes(ref)) throw new Error(`${file}: board reference "${ref}" is not on the board; fix the part set (board has ${boardRefs.length} references)`)
    resolveModel(e.model, e.source, `${file}: board.${ref}`)
  }
  for (const s of set.stacked) {
    for (const ref of s.on) {
      if (set.board[ref] === undefined) throw new Error(`${file}: stacked "${s.name}" sits on "${ref}", which is not a board entry of this set`)
    }
    if (!s.on.includes(s.plus_y_at.ref)) throw new Error(`${file}: stacked "${s.name}" plus_y_at names ${s.plus_y_at.ref}, which is not one of its sockets (${s.on.join(", ")})`)
    resolveModel(s.model, s.source, `${file}: stacked ${s.name}`)
  }
  for (const p of set.panel) {
    if (!holes.some((h) => h.line === p.hole)) {
      throw new Error(`${file}: panel hole ${p.hole} (${p.role}) is not a line of the drill template; fix the part set`)
    }
    resolveModel(p.model, p.source, `${file}: panel hole ${p.hole}`)
  }
  checkBuild(set, file)
  return set
}
