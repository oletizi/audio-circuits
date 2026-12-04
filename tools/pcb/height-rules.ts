/**
 * THE DATA THE HEIGHT AND VOLUME CHECKS JUDGE BY (plan 2 Task 9), read from a board's layout data
 * (`./layout-data.ts`: its `heights` and its `box`), checked field by field. Nothing here is a figure: every number is
 * the board's own data, and a field that is missing or of the wrong type refuses by name rather than defaulting.
 *
 * `heights` carries:
 * - `partHeights`: footprint to `{ above, below, source }` - the body above the face it sits on (downward for an
 *   underside part), and how far its leads reach past the other face after trimming;
 * - `openHeights`: footprint to the reason its height is not on record. `heightFor` refuses these (R38);
 * - `leadTrim`: the trim bounds (`general`, `underPotBody`, `socketTail`);
 * - `potBodies`: footprints whose body is suspended above the board, with the body's plan circle in the footprint's own
 *   coordinates, how far above the top face it starts, and the margin a part under it must keep (R27);
 * - `throughPanel`: footprints that pass through the top panel by design, each with its source;
 * - `seed`: the module plugged into the board - the volume that is its body and how far its bottom-side parts reach
 *   toward our board - or `null` on a board that carries none (explicitly null, never absent);
 * - `leadOverBodyExemptions`: owner decisions that a lead of one footprint over the body plan of another, on the other
 *   face, is not a collision, each with the decision and the owner's words, applied by name (R38).
 */
import type { GeometryPoint } from "./board-geometry.ts"
import type { LayoutBox } from "./layout-data.ts"
import type { PlanRect } from "./plan-geometry.ts"

export interface PartHeight {
  readonly above: number
  readonly below: number
  readonly source: string
}

export interface Sourced {
  readonly value: number
  readonly source: string
}

export interface PotBody {
  readonly footprint: string
  /** The body's plan circle centre, in the footprint's own coordinates. */
  readonly centre: GeometryPoint
  readonly diameter: number
  /** Where the body starts above the top face. */
  readonly zBottom: number
  /** What a part under the body keeps below `zBottom`. */
  readonly margin: number
  readonly source: string
}

export interface LeadOverBodyExemption {
  readonly decision: string
  readonly words: string
  readonly leadFootprint: string
  readonly bodyFootprint: string
  readonly source: string
}

export interface HeightRules {
  readonly partHeights: Readonly<Record<string, PartHeight>>
  readonly openHeights: Readonly<Record<string, string>>
  readonly leadTrim: { readonly general: Sourced; readonly underPotBody: Sourced; readonly socketTail: Sourced }
  readonly potBodies: readonly PotBody[]
  readonly throughPanel: readonly { readonly footprint: string; readonly source: string }[]
  readonly seed: { readonly bodyVolume: string; readonly bottomSideDepth: number; readonly source: string } | null
  readonly leadOverBodyExemptions: readonly LeadOverBodyExemption[]
}

/** The box faces the checks measure against, in the z frame of the board's box (z 0 at the top face, up positive). */
export interface BoxRules {
  readonly inside: PlanRect
  readonly panelZ: number
  readonly undersideZ: number
  readonly lipTopZ: number
  readonly rimZ: number
  readonly backPlateZ: number
  readonly lipBandWidth: number
  readonly tolerance: number
}

const isRecord = (v: unknown): v is Readonly<Record<string, unknown>> => typeof v === "object" && v !== null && !Array.isArray(v)

function rec(v: unknown, what: string): Readonly<Record<string, unknown>> {
  if (!isRecord(v)) throw new Error(`${what} is missing or not an object; the height checks read it and it is not defaulted`)
  return v
}

function num(v: unknown, what: string): number {
  if (typeof v !== "number" || !Number.isFinite(v)) throw new Error(`${what} is not a finite number (got ${JSON.stringify(v)}); it is not defaulted`)
  return v
}

function str(v: unknown, what: string): string {
  if (typeof v !== "string") throw new Error(`${what} is not a string`)
  return v
}

function list(v: unknown, what: string): readonly unknown[] {
  if (!Array.isArray(v)) throw new Error(`${what} is not an array (an empty list is written as [], never left out)`)
  return v
}

const sourced = (v: unknown, what: string): Sourced => {
  const r = rec(v, what)
  return { value: num(r["value"], `${what}.value`), source: str(r["source"], `${what}.source`) }
}

/** A board's `heights` layout data, checked. */
export function heightRules(raw: unknown, where: string): HeightRules {
  const r = rec(raw, where)
  const partHeights = Object.fromEntries(Object.entries(rec(r["partHeights"], `${where}.partHeights`)).map(([fp, h]) => {
    const w = `${where}.partHeights["${fp}"]`
    const hr = rec(h, w)
    return [fp, { above: num(hr["above"], `${w}.above`), below: num(hr["below"], `${w}.below`), source: str(hr["source"], `${w}.source`) }]
  }))
  const openHeights = Object.fromEntries(Object.entries(rec(r["openHeights"], `${where}.openHeights`)).map(([fp, why]) => [fp, str(why, `${where}.openHeights["${fp}"]`)]))
  const trim = rec(r["leadTrim"], `${where}.leadTrim`)
  const potBodies = list(r["potBodies"], `${where}.potBodies`).map((p, i): PotBody => {
    const w = `${where}.potBodies[${i}]`
    const pr = rec(p, w)
    const c = rec(pr["centre"], `${w}.centre`)
    return {
      footprint: str(pr["footprint"], `${w}.footprint`),
      centre: { x: num(c["x"], `${w}.centre.x`), y: num(c["y"], `${w}.centre.y`) },
      diameter: num(pr["diameter"], `${w}.diameter`),
      zBottom: num(pr["zBottom"], `${w}.zBottom`),
      margin: num(pr["margin"], `${w}.margin`),
      source: str(pr["source"], `${w}.source`),
    }
  })
  const throughPanel = list(r["throughPanel"], `${where}.throughPanel`).map((t, i) => {
    const tr = rec(t, `${where}.throughPanel[${i}]`)
    return { footprint: str(tr["footprint"], `${where}.throughPanel[${i}].footprint`), source: str(tr["source"], `${where}.throughPanel[${i}].source`) }
  })
  if (!("seed" in r)) throw new Error(`${where}.seed is missing: a board with no module says "seed": null, so a forgotten module is never read as none`)
  const seedRaw = r["seed"]
  const seed = seedRaw === null ? null : (() => {
    const s = rec(seedRaw, `${where}.seed`)
    return { bodyVolume: str(s["bodyVolume"], `${where}.seed.bodyVolume`), bottomSideDepth: num(s["bottomSideDepth"], `${where}.seed.bottomSideDepth`), source: str(s["source"], `${where}.seed.source`) }
  })()
  const leadOverBodyExemptions = list(r["leadOverBodyExemptions"], `${where}.leadOverBodyExemptions`).map((e, i): LeadOverBodyExemption => {
    const w = `${where}.leadOverBodyExemptions[${i}]`
    const er = rec(e, w)
    return {
      decision: str(er["decision"], `${w}.decision`), words: str(er["words"], `${w}.words`),
      leadFootprint: str(er["leadFootprint"], `${w}.leadFootprint`), bodyFootprint: str(er["bodyFootprint"], `${w}.bodyFootprint`),
      source: str(er["source"], `${w}.source`),
    }
  })
  return {
    partHeights, openHeights,
    leadTrim: { general: sourced(trim["general"], `${where}.leadTrim.general`), underPotBody: sourced(trim["underPotBody"], `${where}.leadTrim.underPotBody`), socketTail: sourced(trim["socketTail"], `${where}.leadTrim.socketTail`) },
    potBodies, throughPanel, seed, leadOverBodyExemptions,
  }
}

/** The box's faces, from the layout data's `box` (its `inside` plan and its `data`, shaped as the box module writes it). */
export function boxRules(box: LayoutBox, where: string): BoxRules {
  const data = rec(box.data, `${where}.data`)
  const z = rec(data["z"], `${where}.data.z`)
  const face = (key: string): number => num(rec(z[key], `${where}.data.z.${key}`)["value"], `${where}.data.z.${key}.value`)
  return {
    inside: box.inside,
    panelZ: face("panelInnerFace"),
    undersideZ: face("underside"),
    lipTopZ: face("lipTop"),
    rimZ: face("rim"),
    backPlateZ: face("backPlateCentreFace"),
    lipBandWidth: num(rec(data["lipBandWidth"], `${where}.data.lipBandWidth`)["value"], `${where}.data.lipBandWidth.value`),
    tolerance: num(rec(data["tolerance"], `${where}.data.tolerance`)["value"], `${where}.data.tolerance.value`),
  }
}

/** The footprint's height, or a refusal: an open height and an absent one both throw, with "height not on record". */
export function heightFor(rules: HeightRules, footprint: string): PartHeight {
  const open = rules.openHeights[footprint]
  if (open !== undefined) throw new Error(`height not on record: ${footprint} is open (${open}); a guessed height makes a height check pass on nothing`)
  const h = rules.partHeights[footprint]
  if (h === undefined) throw new Error(`height not on record: ${footprint} has no entry in partHeights or openHeights; a part the board carries is never assumed to fit`)
  return h
}

/** The body's z span: from the face up for a top part, from the underside down for a bottom one. */
export function bodySpan(side: "top" | "bottom", height: PartHeight, box: BoxRules): { readonly zMin: number; readonly zMax: number } {
  return side === "top" ? { zMin: 0, zMax: height.above } : { zMin: box.undersideZ - height.above, zMax: box.undersideZ }
}
