/**
 * EVERY NOT-FITTED PART KEEPS ITS FOOTPRINT, ITS NETS AND ITS RESERVED SPACE (plan 2 Task 9, Review Focus 4).
 *
 * THE PARTS (`keptRefs`): every part not fitted in seed-default, and every part of every alternative in the population
 * manifest - on the h7 Seed prototype the pot and the button at each control position, and the button's pull-up - as
 * the review on issue 36 asked. Each one:
 * - is on the board, and the model check (`./board-model-check.ts`) finds nothing against it: its identity, its
 *   footprint, its pads, the net on every numbered pad, and its NC pads;
 * - has every netted pad joined by copper to every other pad of that net on its board (KiCad's own connectivity,
 *   `./board-bodies.ts`); on a panel, a net's pads on another board are that board's business (the cross-board lead);
 * - has its reserved body space - its courtyard on its own face - free of unrelated parts. For an alternative the
 *   reserved space is the union of its options' bodies, and only the options of that one alternative may overlap
 *   each other (MC §4.2 puts the button inside the pot body on purpose).
 *
 * THE MECHANISM, and why it covers every build: the alternatives sit on separate axes and do not overlap each other, so
 * checking each option's body against every unrelated part covers every pot/button combination without enumerating
 * the 64. The manifest itself is held to that shape: a part in two options of one alternative (the pull-up written into
 * the pot option too) or in two alternatives is fitted with either, and is refused; a part dropped from its option is
 * an unrelated, always-fitted part, and its body over the other option's is refused as space taken. A build's choice
 * that names no option of its alternative is refused.
 *
 * `bun tools/pcb/kept-parts-check.ts <board-dir> [<board.kicad_pcb>]`
 */
import path from "node:path"
import { bodiesByRef, readBoardBodies, type BoardBody } from "./board-bodies.ts"
import type { GeometryPoint } from "./board-geometry.ts"
import { boardAgainstModel } from "./board-model-check.ts"
import { loadPcbBoardConfig } from "./board-config.ts"
import { modelFindingsAsItems } from "./drc-model.ts"
import { otherOption } from "./height-pairs.ts"
import type { ModelBoardInputs } from "./model-source.ts"
import { onBoundary, ringsOverlap, strictlyInside } from "./plan-geometry.ts"

export interface Alternative {
  readonly id: string
  readonly options: Readonly<Record<string, readonly string[]>>
}

/** The population manifest as the check reads it: model ids, by configuration. */
export interface Population {
  readonly notFitted: Readonly<Record<string, readonly string[]>>
  readonly alternatives: readonly Alternative[]
  readonly choices: Readonly<Record<string, Readonly<Record<string, string>>>>
}

/** The configuration whose not-fitted parts are kept (the plan: "every part not fitted in seed-default"). */
export const KEPT_CONFIGURATION = "seed-default"

const isRecord = (v: unknown): v is Readonly<Record<string, unknown>> => typeof v === "object" && v !== null && !Array.isArray(v)

function ids(v: unknown, what: string): readonly string[] {
  if (!Array.isArray(v) || !v.every((x) => typeof x === "string")) throw new Error(`${what} is not an array of model ids`)
  return v
}

function rec(v: unknown, what: string): Readonly<Record<string, unknown>> {
  if (!isRecord(v)) throw new Error(`${what} is not an object`)
  return v
}

/** The manifest, checked field by field. */
export function population(raw: unknown, where: string): Population {
  const r = rec(raw, where)
  const notFitted = Object.fromEntries(Object.entries(rec(r["notFitted"], `${where}.notFitted`)).map(([k, v]) => [k, ids(v, `${where}.notFitted.${k}`)]))
  const alternatives = r["alternatives"]
  if (!Array.isArray(alternatives)) throw new Error(`${where}.alternatives is not an array`)
  return {
    notFitted,
    alternatives: alternatives.map((a: unknown, i): Alternative => {
      const ar = rec(a, `${where}.alternatives[${i}]`)
      const id = ar["id"]
      if (typeof id !== "string") throw new Error(`${where}.alternatives[${i}].id is not a string`)
      const options = Object.fromEntries(Object.entries(rec(ar["options"], `${where}.alternatives[${i}].options`)).map(([k, v]) => [k, ids(v, `${where}.alternatives[${i}].options.${k}`)]))
      return { id, options }
    }),
    choices: Object.fromEntries(Object.entries(rec(r["choices"], `${where}.choices`)).map(([config, c]) => [
      config,
      Object.fromEntries(Object.entries(rec(c, `${where}.choices.${config}`)).map(([alt, opt]) => {
        if (typeof opt !== "string") throw new Error(`${where}.choices.${config}.${alt} is not an option name`)
        return [alt, opt]
      })),
    ])),
  }
}

/** The designators the check covers: seed-default's not-fitted parts and every alternative's parts. */
export function keptRefs(manifest: Population, designators: Readonly<Record<string, string>>): readonly string[] {
  const notFitted = manifest.notFitted[KEPT_CONFIGURATION]
  if (notFitted === undefined) throw new Error(`the population manifest has no "${KEPT_CONFIGURATION}" not-fitted list; the kept parts are read from it and it is not defaulted`)
  const all = [...notFitted, ...manifest.alternatives.flatMap((a) => Object.values(a.options).flat())]
  return [...new Set(all.map((id) => {
    const ref = designators[id]
    if (ref === undefined) throw new Error(`the population manifest names ${id}, which the model's designators do not; a kept part must be found on the board by its designator`)
    return ref
  }))]
}

function manifestFindings(manifest: Population): string[] {
  const out: string[] = []
  const owner = new Map<string, string>()
  for (const alt of manifest.alternatives) {
    const seen = new Map<string, string[]>()
    for (const [option, members] of Object.entries(alt.options)) for (const id of members) seen.set(id, [...(seen.get(id) ?? []), option])
    for (const [id, options] of seen) {
      if (options.length > 1) out.push(`${alt.id}: ${id} is in more than one option (${options.join(", ")}), so it is fitted with either; a part belongs to one option of its alternative`)
      const other = owner.get(id)
      if (other !== undefined && other !== alt.id) out.push(`${id} is in two alternatives, ${other} and ${alt.id}; a part belongs to one`)
      owner.set(id, alt.id)
    }
  }
  for (const [config, choices] of Object.entries(manifest.choices)) {
    for (const [altId, option] of Object.entries(choices)) {
      const alt = manifest.alternatives.find((a) => a.id === altId)
      if (alt === undefined) out.push(`${config}: a choice for ${altId}, which is no alternative of the manifest`)
      else if (alt.options[option] === undefined) out.push(`${config}: ${altId} chooses "${option}", which is not one of its options (${Object.keys(alt.options).join(", ")})`)
    }
  }
  return out
}

const OFF_PANEL = "(on no board of the panel)"

function boardOf(body: BoardBody, boards: readonly { readonly name: string; readonly outline: readonly GeometryPoint[] }[] | undefined): string {
  if (boards === undefined) return "board"
  const found = boards.find((b) => strictlyInside(body, b.outline) || onBoundary(body, b.outline))
  return found === undefined ? OFF_PANEL : found.name
}

function routingFindings(refs: readonly string[], bodies: readonly BoardBody[], byRef: ReadonlyMap<string, BoardBody>, boards: Parameters<typeof boardOf>[1]): string[] {
  const out: string[] = []
  const padsOn = new Map<string, { readonly label: string; readonly island: number; readonly board: string }[]>()
  for (const b of bodies) {
    const board = boardOf(b, boards)
    for (const p of b.pads) if (p.net !== "") padsOn.set(p.net, [...(padsOn.get(p.net) ?? []), { label: `${b.ref}.${p.number}`, island: p.island, board }])
  }
  for (const ref of refs) {
    const body = byRef.get(ref)
    if (body === undefined) continue
    const board = boardOf(body, boards)
    if (board === OFF_PANEL) {
      out.push(`${ref}: at (${body.x}, ${body.y}), on no board of the panel, so its pads cannot be routed where the part will be fitted`)
      continue
    }
    for (const pad of body.pads) {
      if (pad.net === "") continue
      const others = (padsOn.get(pad.net) ?? []).filter((o) => o.board === board && o.label !== `${ref}.${pad.number}`)
      const apart = others.filter((o) => o.island !== pad.island)
      if (apart.length > 0) {
        out.push(`${ref} pad ${pad.number} at (${pad.x}, ${pad.y}) (net ${pad.net}): not joined by copper to ${apart.length} of the net's ${others.length} other pad(s) on its board (${apart.slice(0, 4).map((o) => o.label).join(", ")}${apart.length > 4 ? ", ..." : ""})`)
      }
    }
  }
  return out
}

/**
 * The reserved space: a kept part's courtyard on its face, which only a part of ANOTHER option of its own alternative
 * may enter (review M1: two parts of one option are fitted together, so they are held apart like any two parts).
 */
function spaceFindings(refs: readonly string[], bodies: readonly BoardBody[], byRef: ReadonlyMap<string, BoardBody>, related: readonly (readonly (readonly string[])[])[]): string[] {
  const out: string[] = []
  for (const ref of refs) {
    const body = byRef.get(ref)
    if (body === undefined) continue
    if (body.courtyard.length === 0) {
      out.push(`${ref}: no courtyard on its face, so its reserved space cannot be held`)
      continue
    }
    for (const other of bodies) {
      if (other.ref === ref || otherOption(related, ref, other.ref) || other.side !== body.side || !ringsOverlap(body.courtyard, other.courtyard)) continue
      out.push(`${ref}: its reserved space (its courtyard on the ${body.side} face) is entered by ${other.ref}, which is not in another option of its alternative`)
    }
  }
  return out
}

export interface KeptPartsOptions {
  /** The panel's boards, so a net's pads on another board are not asked to be joined across the gap. */
  readonly boards?: readonly { readonly name: string; readonly outline: readonly GeometryPoint[] }[]
}

/** Every way a kept part is not kept; empty when each keeps its footprint, its nets and its reserved space. */
export function notFittedKept(boardPath: string, refs: readonly string[], model: ModelBoardInputs, manifest: Population, options: KeptPartsOptions = {}): string[] {
  const out = manifestFindings(manifest)
  const outside = refs.filter((r) => !model.refs.includes(r))
  for (const ref of outside) out.push(`${ref}: not among the model's parts for this board, so its footprint and nets cannot be checked`)
  const check = boardAgainstModel(boardPath, model.network, model.designators, model.refs, model.context)
  const mine = (ref: string): boolean => refs.includes(ref)
  const scoped = {
    ...check,
    missingParts: check.missingParts.filter(mine),
    extraParts: [],
    footprintMismatches: check.footprintMismatches.filter((m) => mine(m.ref)),
    missingPads: check.missingPads.filter((p) => mine(p.ref)),
    extraPads: check.extraPads.filter((p) => mine(p.ref)),
    padNetMismatches: check.padNetMismatches.filter((p) => mine(p.ref)),
    ncConnected: check.ncConnected.filter((p) => mine(p.ref)),
    exemptPadsNetted: check.exemptPadsNetted.filter((p) => mine(p.ref)),
  }
  out.push(...modelFindingsAsItems(scoped).map((i) => i.description))
  const bodies = readBoardBodies(boardPath)
  const byRef = bodiesByRef(bodies, boardPath)
  const related = manifest.alternatives.map((alt) => Object.values(alt.options).map((ids) => ids.flatMap((id) => {
    const ref = model.designators[id]
    return ref === undefined ? [] : [ref]
  })))
  out.push(...routingFindings(refs, bodies, byRef, options.boards))
  out.push(...spaceFindings(refs, bodies, byRef, related))
  return out
}

if (import.meta.main) {
  const { layoutCheckInputs } = await import("./layout-check-inputs.ts")
  const [dir, boardArg] = process.argv.slice(2)
  if (dir === undefined) {
    console.error("usage: bun tools/pcb/kept-parts-check.ts <board-dir> [<board.kicad_pcb>]")
    process.exit(2)
  }
  const config = loadPcbBoardConfig(path.resolve(dir))
  const inputs = await layoutCheckInputs(config)
  const board = boardArg ?? path.join(config.dir, `${config.basename}.kicad_pcb`)
  const refs = keptRefs(inputs.population, inputs.model.designators)
  const findings = notFittedKept(board, refs, inputs.model, inputs.population, inputs.crossBoard !== undefined ? { boards: inputs.crossBoard } : {})
  for (const f of findings) console.log(`  ${f}`)
  console.log(findings.length === 0 ? `${refs.length} kept part(s): each keeps its footprint, its nets and its reserved space` : `${findings.length} finding(s) over ${refs.length} kept part(s)`)
  process.exit(findings.length === 0 ? 0 : 1)
}
