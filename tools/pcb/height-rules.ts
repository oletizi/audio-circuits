/**
 * THE DATA THE HEIGHT AND VOLUME CHECKS JUDGE BY (plan 2 Task 9), read from a board's layout data
 * (`./layout-data.ts`: its `heights` and its `box`), checked field by field. Nothing here is a figure: every number is
 * the board's own data, and a field that is missing or of the wrong type refuses by name rather than defaulting.
 *
 * `heights` carries:
 * - `partHeights`: footprint to `{ above, below, source }` - the body above the face it sits on (downward for an
 *   underside part), and how far its leads reach past the other face after trimming;
 * - `openHeights`: footprint to the reason its height is not on record. `heightFor` refuses these (R38);
 * - `leadTrim`: the trim bounds (`general`, `socketTail`);
 * - `potBodies`: footprints whose body plan is judged in z against what lies under it, each with the plan as a
 *   rectangle in the footprint's own coordinates and how far above its face the body starts (the room under it is
 *   that, net of the box's tolerance, R39). A body that sits on the board starts at 0: any part or lead tail inside its
 *   plan is a collision (the PTV09A-6, CR-SEED-BOARD-DEPTH);
 * - `throughPanel`: footprints that pass through or seat on the top panel by design, each with its cited source (R39),
 *   or with `open`, the reason the fit is not settled, which the check reports as open (R38);
 * - `openFits`: footprints whose fit in their room is an open owner question, each with the question: the check still
 *   judges the part, and a finding that does not fit names the question, so the remedy is not taken by default;
 * - `referenceFit`: the parts (by footprint AND reference) a cited source allows to rest on the owner's reference fit
 *   over the lip band, judged nominally there and net everywhere else (R43);
 * - `bodyBlocks`: for a footprint whose body is not a solid over its whole courtyard, the blocks it is, each a local
 *   rectangle and how far off the board face it starts, so a lead over it is judged in z (M4);
 * - `hungBoards`: boards of the panel that hang below the main board, each with its panel outline, the translation from
 *   the box's plan to the panel's, its top face's z (or `{ open }`, the reason it is not on record) and its thickness
 *   (R42);
 * - `seed`: the module plugged into the board - the volume that is its body and how far its bottom-side parts reach
 *   toward our board - or `null` on a board that carries none (explicitly null, never absent). `side` says which face
 *   of the board it is on: the bench profile requires it; the box profile knows only the underside, so there it is
 *   absent or "bottom";
 * - `leadOverBodyExemptions`: owner decisions that a lead of one footprint over the body of another, on the other
 *   face, is not a collision, each with the decision and the owner's words, applied by name (R38).
 *
 * THE MECHANICAL PROFILE (`MechanicalProfile`, h7 Seed bench board plan Task 6): what the board's z frame is, and whether
 * an enclosure is judged. Every profile has a frame (`FrameRules`: the underside's z and the tolerance every room is
 * net of); the box profile adds the enclosure (`EnclosureRules`: the panel, the lip, the rim, the back plate), read
 * from the layout data's `box`; the bench profile has none, and its layout data's `bench` gives the frame, with a
 * stacked board's `faceLimits` where it has them (`./face-limits.ts`). Under the
 * bench profile `throughPanel`, `openFits`, `referenceFit` and `hungBoards` are enclosure notions, so they must be
 * empty or the heights refuse (`requireProfileHeights`): a bench board that carried one would have a judgement in its
 * data that no check makes.
 */
import type { GeometryPoint } from "./board-geometry.ts"
import type { BenchFrame, FaceLimits, LayoutBox, LayoutData } from "./layout-data.ts"
import { onBoundary, strictlyInside, type PlanRect } from "./plan-geometry.ts"

export interface PartHeight {
  readonly above: number
  readonly below: number
  readonly source: string
}

export interface Sourced {
  readonly value: number
  readonly source: string
}

/** A figure the layout data states as not on record; `open` is the reason, and the check refuses with it (R38). */
export interface OpenFigure {
  readonly open: string
}

export interface PotBody {
  readonly footprint: string
  /** The body's plan, a rectangle in the footprint's own coordinates. */
  readonly plan: { readonly xMin: number; readonly xMax: number; readonly yMin: number; readonly yMax: number }
  /** Where the body starts above the face it is on; 0 for a body that sits on the board. */
  readonly zBottom: number
  readonly source: string
}

export interface BodyBlock {
  readonly xMin: number
  readonly xMax: number
  readonly yMin: number
  readonly yMax: number
  /** How far off the board face the block starts. */
  readonly offFace: number
  readonly source: string
}

/** A board that hangs below the main board: its parts are judged in its own z frame and in the box's plan. */
export interface HungBoardFrame {
  readonly name: string
  /** Its outline in the panel's frame. */
  readonly outline: readonly GeometryPoint[]
  /** Panel = box + (dx, dy). */
  readonly dx: number
  readonly dy: number
  readonly zTop: number | OpenFigure
  readonly thickness: number
  readonly source: string
}

/** Where a part's board is: the translation from the board file's plan to the box's, and the z of its two faces. */
export interface PartFrame {
  readonly board: string
  readonly dx: number
  readonly dy: number
  readonly zTop: number
  readonly zUnderside: number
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
  readonly leadTrim: { readonly general: Sourced; readonly socketTail: Sourced }
  readonly potBodies: readonly PotBody[]
  readonly throughPanel: readonly { readonly footprint: string; readonly source: string; readonly open?: string }[]
  readonly openFits: readonly { readonly footprint: string; readonly open: string }[]
  readonly referenceFit: readonly { readonly footprint: string; readonly refs: readonly string[]; readonly source: string }[]
  readonly bodyBlocks: readonly { readonly footprint: string; readonly blocks: readonly BodyBlock[] }[]
  readonly hungBoards: readonly HungBoardFrame[]
  readonly seed: SeedRecord | null
  readonly leadOverBodyExemptions: readonly LeadOverBodyExemption[]
}

export interface SeedRecord {
  readonly bodyVolume: string
  readonly bottomSideDepth: number
  readonly source: string
  /** The face the Seed is plugged into: required under the bench profile, absent or "bottom" under the box. */
  readonly side?: "top" | "bottom"
}

/** The board's own z frame (z 0 at its top face, up positive): where its underside is, and the tolerance every room is net of. */
export interface FrameRules {
  readonly undersideZ: number
  readonly tolerance: number
}

/** The box faces the checks measure against, in the z frame of the board's box. */
export interface EnclosureRules {
  readonly inside: PlanRect
  readonly panelZ: number
  readonly lipTopZ: number
  readonly rimZ: number
  readonly backPlateZ: number
  readonly lipBandWidth: number
}

export type MechanicalProfile =
  | { readonly kind: "box"; readonly frame: FrameRules; readonly enclosure: EnclosureRules }
  | { readonly kind: "bench"; readonly frame: FrameRules; readonly fittedFace: "top"; readonly faceLimits: FaceLimits | undefined }

export type BoxProfile = Extract<MechanicalProfile, { readonly kind: "box" }>
export type BenchProfile = Extract<MechanicalProfile, { readonly kind: "bench" }>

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

/** A number, or `{ open: reason }`: a figure the data says is not on record. Anything else refuses. */
function numOrOpen(v: unknown, what: string): number | OpenFigure {
  if (isRecord(v) && "open" in v) return { open: str(v["open"], `${what}.open`) }
  return num(v, what)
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
    const c = rec(pr["plan"], `${w}.plan`)
    const plan = { xMin: num(c["xMin"], `${w}.plan.xMin`), xMax: num(c["xMax"], `${w}.plan.xMax`), yMin: num(c["yMin"], `${w}.plan.yMin`), yMax: num(c["yMax"], `${w}.plan.yMax`) }
    if (!(plan.xMin < plan.xMax && plan.yMin < plan.yMax)) throw new Error(`${w}.plan is empty (${JSON.stringify(plan)}); a body with no area is not a body`)
    const zBottom = num(pr["zBottom"], `${w}.zBottom`)
    if (zBottom < 0) throw new Error(`${w}.zBottom is ${zBottom}: a body starts at or above the face it is on`)
    return { footprint: str(pr["footprint"], `${w}.footprint`), plan, zBottom, source: str(pr["source"], `${w}.source`) }
  })
  const throughPanel = list(r["throughPanel"], `${where}.throughPanel`).map((t, i) => {
    const w = `${where}.throughPanel[${i}]`
    const tr = rec(t, w)
    const base = { footprint: str(tr["footprint"], `${w}.footprint`), source: str(tr["source"], `${w}.source`) }
    return "open" in tr ? { ...base, open: str(tr["open"], `${w}.open`) } : base
  })
  const openFits = list(r["openFits"], `${where}.openFits`).map((t, i) => {
    const w = `${where}.openFits[${i}]`
    const tr = rec(t, w)
    return { footprint: str(tr["footprint"], `${w}.footprint`), open: str(tr["open"], `${w}.open`) }
  })
  const referenceFit = list(r["referenceFit"], `${where}.referenceFit`).map((t, i) => {
    const w = `${where}.referenceFit[${i}]`
    const tr = rec(t, w)
    const refs = list(tr["refs"], `${w}.refs`).map((x, k) => str(x, `${w}.refs[${k}]`))
    return { footprint: str(tr["footprint"], `${w}.footprint`), refs, source: str(tr["source"], `${w}.source`) }
  })
  const bodyBlocks = list(r["bodyBlocks"], `${where}.bodyBlocks`).map((b, i) => {
    const w = `${where}.bodyBlocks[${i}]`
    const br = rec(b, w)
    return {
      footprint: str(br["footprint"], `${w}.footprint`),
      blocks: list(br["blocks"], `${w}.blocks`).map((k, j): BodyBlock => {
        const kw = `${w}.blocks[${j}]`
        const kr = rec(k, kw)
        return {
          xMin: num(kr["xMin"], `${kw}.xMin`), xMax: num(kr["xMax"], `${kw}.xMax`), yMin: num(kr["yMin"], `${kw}.yMin`), yMax: num(kr["yMax"], `${kw}.yMax`),
          offFace: num(kr["offFace"], `${kw}.offFace`), source: str(kr["source"], `${kw}.source`),
        }
      }),
    }
  })
  const hungBoards = list(r["hungBoards"], `${where}.hungBoards`).map((h, i): HungBoardFrame => {
    const w = `${where}.hungBoards[${i}]`
    const hr = rec(h, w)
    return {
      name: str(hr["name"], `${w}.name`),
      outline: list(hr["outline"], `${w}.outline`).map((p, k) => {
        const pr = rec(p, `${w}.outline[${k}]`)
        return { x: num(pr["x"], `${w}.outline[${k}].x`), y: num(pr["y"], `${w}.outline[${k}].y`) }
      }),
      dx: num(hr["dx"], `${w}.dx`), dy: num(hr["dy"], `${w}.dy`),
      zTop: numOrOpen(hr["zTop"], `${w}.zTop`), thickness: num(hr["thickness"], `${w}.thickness`), source: str(hr["source"], `${w}.source`),
    }
  })
  if (!("seed" in r)) throw new Error(`${where}.seed is missing: a board with no module says "seed": null, so a forgotten module is never read as none`)
  const seedRaw = r["seed"]
  const seed = seedRaw === null ? null : (() => {
    const s = rec(seedRaw, `${where}.seed`)
    const base = { bodyVolume: str(s["bodyVolume"], `${where}.seed.bodyVolume`), bottomSideDepth: num(s["bottomSideDepth"], `${where}.seed.bottomSideDepth`), source: str(s["source"], `${where}.seed.source`) }
    if (!("side" in s)) return base
    const side = s["side"]
    if (side !== "top" && side !== "bottom") throw new Error(`${where}.seed.side is ${JSON.stringify(side)}; a Seed is on the "top" or "bottom" face of the board`)
    return { ...base, side }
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
    leadTrim: { general: sourced(trim["general"], `${where}.leadTrim.general`), socketTail: sourced(trim["socketTail"], `${where}.leadTrim.socketTail`) },
    potBodies, throughPanel, openFits, referenceFit, bodyBlocks, hungBoards, seed, leadOverBodyExemptions,
  }
}

/** The main board's frame: its plan is the profile's (the box's, or the bench board's own), its top face at z 0. */
export const mainFrame = (profile: { readonly frame: FrameRules }): PartFrame => ({ board: "main", dx: 0, dy: 0, zTop: 0, zUnderside: profile.frame.undersideZ })

/** A frame whose z is not on record: a part in it is refused with `open`, never judged at a guessed height. */
export interface OpenFrame {
  readonly board: string
  /** Panel = box + (dx, dy): the plan is known; only the z is not. */
  readonly dx: number
  readonly dy: number
  readonly open: string
}

export const isOpen = (v: number | OpenFigure): v is OpenFigure => typeof v !== "number"

/** A hung board's frame, from its layout data; an open frame when its z is open. */
export const hungFrame = (h: HungBoardFrame): PartFrame | OpenFrame =>
  isOpen(h.zTop) ? { board: h.name, dx: h.dx, dy: h.dy, open: h.zTop.open } : { board: h.name, dx: h.dx, dy: h.dy, zTop: h.zTop, zUnderside: h.zTop - h.thickness }

/** A point of the board file's plan, in the box's plan. */
export const toBoxPlan = (p: GeometryPoint, frame: { readonly dx: number; readonly dy: number }): GeometryPoint => ({ x: p.x - frame.dx, y: p.y - frame.dy })

const within = (p: GeometryPoint, ring: readonly GeometryPoint[]): boolean => strictlyInside(p, ring) || onBoundary(p, ring)

/**
 * The frame of the board a part at `origin` is on: a hung board whose outline holds it, else the main board when it is
 * on the main board's outline (or the board is a single board, `mainBoard` absent). `undefined` when it is on no board
 * the layout data describes (a parked part): such a part is `unchecked`, never judged in a frame it is not in. A hung
 * board whose z is open gives an `OpenFrame`: its parts are `open`.
 */
export function frameOf(origin: GeometryPoint, rules: HeightRules, profile: { readonly frame: FrameRules }, mainBoard: readonly GeometryPoint[] | undefined): PartFrame | OpenFrame | undefined {
  const hung = rules.hungBoards.find((h) => within(origin, h.outline))
  if (hung !== undefined) return hungFrame(hung)
  if (mainBoard === undefined || within(origin, mainBoard)) return mainFrame(profile)
  return undefined
}

/**
 * The box profile, from the layout data's `box` (its `inside` plan and its `data`, shaped as the box module writes it).
 * `box` arrives possibly undefined because `LayoutData["box"]` is undefined on a bench board; that refuses, since a
 * bench board has no box to read and none is invented for it.
 */
export function boxRules(box: LayoutBox | undefined, where: string): BoxProfile {
  if (box === undefined) throw new Error(`${where}: the layout data carries no box (it is a bench board's, CR-BENCH-PROFILE-SHAPE), so there are no box faces to read; read its profile with profileRules`)
  const data = rec(box.data, `${where}.data`)
  const z = rec(data["z"], `${where}.data.z`)
  const face = (key: string): number => num(rec(z[key], `${where}.data.z.${key}`)["value"], `${where}.data.z.${key}.value`)
  return {
    kind: "box",
    frame: { undersideZ: face("underside"), tolerance: num(rec(data["tolerance"], `${where}.data.tolerance`)["value"], `${where}.data.tolerance.value`) },
    enclosure: {
      inside: box.inside,
      panelZ: face("panelInnerFace"),
      lipTopZ: face("lipTop"),
      rimZ: face("rim"),
      backPlateZ: face("backPlateCentreFace"),
      lipBandWidth: num(rec(data["lipBandWidth"], `${where}.data.lipBandWidth`)["value"], `${where}.data.lipBandWidth.value`),
    },
  }
}

/** The bench profile, from the layout data's `bench` frame: the underside one thickness below the top face. */
export const benchRules = (bench: BenchFrame): BenchProfile => ({
  kind: "bench", frame: { undersideZ: -bench.thickness, tolerance: bench.tolerance }, fittedFace: bench.fittedFace, faceLimits: bench.faceLimits,
})

/** The board's mechanical profile, told by its layout data's shape (CR-BENCH-PROFILE-SHAPE). */
export function profileRules(data: LayoutData, where: string): MechanicalProfile {
  return data.bench !== undefined ? benchRules(data.bench) : boxRules(data.box, `${where} box`)
}

/** The keys of `heights` that are enclosure notions: each must be empty under the bench profile. */
const ENCLOSURE_KEYS = ["throughPanel", "openFits", "referenceFit", "hungBoards"] as const

/**
 * Refuses heights the profile cannot judge. Under the bench profile: an enclosure notion that is not empty (it would be
 * a judgement in the data that no check makes), and a Seed record that does not say which face it is on (the two faces
 * are judged differently, and neither is assumed). Under the box profile: a Seed on the top face, which the box's checks
 * do not know how to judge.
 */
export function requireProfileHeights(rules: HeightRules, profile: MechanicalProfile, where: string): void {
  if (profile.kind === "box") {
    if (rules.seed?.side === "top") throw new Error(`${where}.seed.side is "top": the box profile judges a Seed on the underside only (against the back plate), so a top-side Seed would go unjudged`)
    return
  }
  for (const key of ENCLOSURE_KEYS) {
    if (rules[key].length > 0) {
      throw new Error(`${where}.${key} has ${rules[key].length} entr${rules[key].length === 1 ? "y" : "ies"}: ${key} is an enclosure notion under the bench profile, which judges no enclosure (G333), so an entry would be a judgement in the data that no check makes. Remove it, or give the board a box.`)
    }
  }
  if (rules.seed !== null && rules.seed.side === undefined) {
    throw new Error(`${where}.seed.side is missing: under the bench profile a Seed is on the "top" or "bottom" face, each judged differently, and the face is not defaulted`)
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

/** The body's z span on its board: from the top face up for a top part, from the underside down for a bottom one. */
export function bodySpan(side: "top" | "bottom", height: PartHeight, frame: PartFrame): { readonly zMin: number; readonly zMax: number } {
  return side === "top" ? { zMin: frame.zTop, zMax: frame.zTop + height.above } : { zMin: frame.zUnderside - height.above, zMax: frame.zUnderside }
}
