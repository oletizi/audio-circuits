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
import type { TemplateHole } from "./template.ts"
import { loadVendorManifest } from "./vendor.ts"

export type BoardSource = "generated" | "vendor" | "kicad"
export type ModelSource = "generated" | "vendor"
export type PanelSource = "generated" | "vendor" | "panel"

export interface PartSet {
  name: string
  board: Record<string, { model: string; source: BoardSource }>
  stacked: { name: string; model: string; source: ModelSource; on: string[] }[]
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
  const r = obj(JSON.parse(fs.readFileSync(file, "utf8")), file)
  const board: PartSet["board"] = {}
  for (const [ref, v] of Object.entries(obj(r["board"], `${file}: board`))) {
    const w = `${file}: board.${ref}`
    const e = obj(v, w)
    board[ref] = { model: text(e, "model", w), source: oneOf(text(e, "source", w), ["generated", "vendor", "kicad"], w) }
  }
  const stacked = arr(r["stacked"], `${file}: stacked`).map((v, i) => {
    const w = `${file}: stacked[${i}]`
    const e = obj(v, w)
    return {
      name: text(e, "name", w),
      model: text(e, "model", w),
      source: oneOf(text(e, "source", w), ["generated", "vendor"], w),
      on: arr(e["on"], `${w}.on`).map((x) => {
        if (typeof x !== "string") throw new Error(`${w}.on must hold strings`)
        return x
      }),
    }
  })
  const panel = arr(r["panel"], `${file}: panel`).map((v, i) => {
    const w = `${file}: panel[${i}]`
    const e = obj(v, w)
    const hole = e["hole"]
    if (typeof hole !== "number" || !Number.isInteger(hole)) throw new Error(`${w}: "hole" must be an integer template line number`)
    return { hole, role: text(e, "role", w), model: text(e, "model", w), source: oneOf(text(e, "source", w), ["generated", "vendor", "panel"], w) }
  })
  return { name: text(r, "name", file), board, stacked, panel, note: text(r, "note", file) }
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
    throw new Error(`${where}: "${model}" is the enclosure, not a part; the enclosure comes from enclosure.json`)
  }
  if (v.rejected !== undefined) {
    throw new Error(`${where}: vendor model "${model}" is rejected (${v.rejected}); use a generated model or another vendor model`)
  }
}

/** Load a part set and check it against the board's references and the drill template's holes; any mismatch throws. */
export function loadPartSet(file: string, boardRefs: readonly string[], holes: readonly TemplateHole[]): PartSet {
  const set = parse(file)
  for (const [ref, e] of Object.entries(set.board)) {
    if (!boardRefs.includes(ref)) throw new Error(`${file}: board reference "${ref}" is not on the board; fix the part set (board has ${boardRefs.length} references)`)
    resolveModel(e.model, e.source, `${file}: board.${ref}`)
  }
  for (const s of set.stacked) {
    for (const ref of s.on) {
      if (set.board[ref] === undefined) throw new Error(`${file}: stacked "${s.name}" sits on "${ref}", which is not a board entry of this set`)
    }
    resolveModel(s.model, s.source, `${file}: stacked ${s.name}`)
  }
  for (const p of set.panel) {
    if (!holes.some((h) => h.line === p.hole)) {
      throw new Error(`${file}: panel hole ${p.hole} (${p.role}) is not a line of the drill template; fix the part set`)
    }
    resolveModel(p.model, p.source, `${file}: panel hole ${p.hole}`)
  }
  return set
}
