/**
 * Each h7 Seed stack panel part's openings, its envelopes in front of and behind the panel, its thread and hardware, and
 * where its footprint puts the axis the hole is drilled on (plan 3 Task 3,
 * docs/superpowers/plans/2026-12-16-h7-seed-stack-3-panel.md).
 *
 * Every figure cites a source id from `docs/h7-seed-stack/panel/sources/README.md` with the page and the words read, or
 * says it is a controller ruling and why. Shapes are in the part's frame (`geometry.ts`): origin on the drilled axis, x
 * right, y down, seen from the front.
 *
 * A FIGURE NO SOURCE PRINTS IS NOT FILLED IN. It is listed in the part's `missing`, and `requireComplete` refuses the part
 * naming what is missing, so the panel checker (Task 4) refuses any arrangement that relies on it rather than placing the
 * part with a guessed figure. A figure the owner has said not to wait on is listed in `notModelled` instead, with his
 * decision, and leaves the part placeable: the ACJS-MV-5's nut (Amphenol prints none) and the MB2011's nuts and cap (NKK's
 * catalogue can no longer be fetched), both under G354, *"dont worry about nut sizes"*.
 *
 * WHAT IS NOT HERE: the plug a person pushes into a jack. A plug's body varies from plug to plug and no part data sheet
 * here prints one, so it is not part of a part's envelope; the clearance a plug needs belongs to the criteria (Task 4,
 * Step 1, which names "a plug's body" as a reason for a least gap). The PJ-011A's plug OPENING is here, because its data
 * sheet prints it 2.00 off the thread axis.
 */
import type { Cited } from "./case.ts"
import type { Point, Shape } from "./geometry.ts"

/** How a printed cut-out bounds the hole: the figure itself, at least it (">=") or more than it (">"). */
export type Bound = "exact" | "atLeast" | "moreThan"

export type Opening =
  /** A printed panel cut-out, centred at `at`. */
  | { readonly kind: "cutout"; readonly name: string; readonly at: Point; readonly d: Cited<number>; readonly bound: Bound }
  /** No cut-out is printed: the bushing's thread major diameter. */
  | { readonly kind: "thread"; readonly name: string; readonly at: Point; readonly major: Cited<number> }
  /** No cut-out and no thread: a lamp's lens, which passes through the hole (a controller ruling extends decision 2). */
  | { readonly kind: "lens"; readonly name: string; readonly at: Point; readonly d: Cited<number> }

/** One piece of a part's envelope. */
export interface Feature {
  readonly name: string
  readonly shape: Shape
  readonly source: string
}

/** A figure no source prints, named so the refusal can say what would settle it. */
export interface Missing {
  readonly what: string
  readonly why: string
}

/** Where the footprint puts the axis, and the cited layout that says so. */
export interface FootprintAxis {
  readonly footprint: string
  /** The axis in the footprint's own frame. */
  readonly at: Point
  readonly evidence: string
  /** Each pad's offset from the axis as the cited layout gives it; a test reads the file and compares. */
  readonly padsFromAxis: Readonly<Record<string, Point>>
  /** True where the footprint's F.Fab circles are drawn about the axis, so a test can hold every one to it. */
  readonly fabCirclesOnAxis: boolean
}

export interface PartFront {
  readonly mpn: string
  readonly openings: readonly Opening[]
  /** In front of the panel: nut, washer, knob, lens, flange, plug opening. */
  readonly front: readonly Feature[]
  /** Behind the panel, in plan: body, flange. */
  readonly back: readonly Feature[]
  /** Thread in front of the part's body face (the face that seats against the back of the panel). */
  readonly thread?: Cited<number>
  readonly nutThickness?: Cited<number>
  readonly washerThickness?: Cited<number>
  /** For a part with no footprint on the controls board, its depth behind the panel. */
  readonly depthBehind?: Cited<number>
  /** For a part whose legs go into the controls board. */
  readonly axis?: FootprintAxis
  readonly missing: readonly Missing[]
  /** Figures no source gives that the owner has said not to wait on: left out of the envelopes, and named here. */
  readonly notModelled: readonly Missing[]
}

const c = (value: number, source: string): Cited<number> => ({ value, source })
const ORIGIN: Point = { x: 0, y: 0 }

/** The ACJS-MV / MV35 p. 135 footprint, about the cut-out's centre line (`footprints.ts`, AMPHENOL_MV_PADS). */
const P135 = {
  S: { x: 4.67, y: 4.67 },
  TN: { x: -2.4, y: 6.38 },
  T: { x: -6.38, y: 0.56 },
  R: { x: 0.56, y: -6.38 },
  RN: { x: 6.38, y: -2.4 },
} as const
const P135_EVIDENCE =
  "amphenol-cat-audio p. 135: the PCB footprint is dimensioned about the panel cut-out's centre line, and " +
  "circuits/h7-seed-stack/footprints.ts draws it with that centre line on the origin"

const AMPHENOL_BODY: Feature = {
  name: "body, 16 square",
  shape: { kind: "rect", at: ORIGIN, w: 16, h: 16 },
  source: 'amphenol-cat-audio p. 132 (ACJS-MV) and p. 129 (ACJS-MV35): front view 16 [.630"] by 16',
}

export const PANEL_PART_FRONTS: Readonly<Record<string, PartFront>> = {
  "PJ-011A": {
    mpn: "PJ-011A",
    openings: [{ kind: "thread", name: "thread", at: ORIGIN, major: c(13, "samesky-pj-011a p. 2: thread M13*P1.0; no panel cut-out printed") }],
    front: [
      { name: "nut, 14.60 across the flats", shape: { kind: "hex", at: ORIGIN, acrossFlats: 14.6 }, source: "samesky-pj-011a p. 2: NUT 14.60, M13*P1.0" },
      {
        name: "plug opening, 6.00 across, 2.00 off the axis",
        shape: { kind: "circle", at: { x: 0, y: -2 }, d: 6 },
        source: "samesky-pj-011a p. 2 front view: opening 6.00 +-0.2, 2.00 +-0.15 off the housing centre, away from the housing's flat (CR-STACK-PANEL-PARTS reads it as (0, -2.00))",
      },
    ],
    back: [{ name: "flange, 15.80 across", shape: { kind: "circle", at: ORIGIN, d: 15.8 }, source: "samesky-pj-011a p. 2: flange 15.80 +-0.2 behind the thread" }],
    thread: c(9, "samesky-pj-011a p. 2: 9.00 +-0.2 of thread in front of the flange"),
    nutThickness: c(2.5, "samesky-pj-011a p. 2: NUT 2.50 thick"),
    axis: {
      footprint: "h7_seed_stack:BarrelJack_SameSky_PJ-011A_Vertical",
      at: ORIGIN,
      evidence:
        "samesky-pj-011a p. 2 Recommended PCB Layout (bottom view, mirrored to the top view in footprints.ts), dimensioned about the M13 thread axis",
      padsFromAxis: { "1": { x: -4.5, y: -2 }, "2": { x: -1.88, y: 3.4 }, "3": { x: 1.52, y: 1.25 } },
      fabCirclesOnAxis: true,
    },
    missing: [],
    notModelled: [],
  },
  "ACJS-MV-5": {
    mpn: "ACJS-MV-5",
    openings: [{ kind: "cutout", name: "cut-out", at: ORIGIN, d: c(9.5, 'amphenol-cat-audio p. 133: ACJS-MV "ø9.5 [ø.374"]"'), bound: "exact" }],
    front: [],
    back: [AMPHENOL_BODY],
    thread: c(7, 'amphenol-cat-audio p. 132: 7 [.276"] from the body face to the end of the thread'),
    axis: { footprint: "h7_seed_stack:Jack_6.35mm_Amphenol_ACJS-MV-5_Vertical", at: ORIGIN, evidence: P135_EVIDENCE, padsFromAxis: P135, fabCirclesOnAxis: false },
    missing: [],
    notModelled: [
      {
        what: "the panel nut's size (across the flats or corners) and thickness, and the thread size",
        why: 'amphenol-cat-audio prints no nut for the ACJS-MV (p. 132, pp. 129-138 searched); G354, the owner: "dont worry about nut sizes"',
      },
    ],
  },
  "ACJS-MV35-3": {
    mpn: "ACJS-MV35-3",
    openings: [{ kind: "cutout", name: "cut-out", at: ORIGIN, d: c(6, 'amphenol-cat-audio p. 133: ACJS-MV-35-3 ">ø6 [.236"]"'), bound: "moreThan" }],
    front: [
      { name: "washer, 13 across", shape: { kind: "circle", at: ORIGIN, d: 13 }, source: 'amphenol-cat-audio p. 129: "METAL WASHER 13x0.35mm THICK"' },
      {
        name: "nut, drawn 10 across; read as across the flats, the larger reading",
        shape: { kind: "hex", at: ORIGIN, acrossFlats: 10 },
        source: 'amphenol-cat-audio p. 129: "M6x0.5 METAL NUT 2.5mm THICK", drawn 10 [0.39"] across in side view, not said whether flats or corners; controller ruling: read as across the flats, which gives the larger nut, still inside the 13 washer',
      },
    ],
    back: [AMPHENOL_BODY],
    thread: c(4, 'amphenol-cat-audio p. 129: 4 [.159"] from the body face to the end of the thread'),
    nutThickness: c(2.5, 'amphenol-cat-audio p. 129: "NUT 2.5mm THICK"'),
    washerThickness: c(0.35, 'amphenol-cat-audio p. 129: "13x0.35mm THICK"'),
    axis: {
      footprint: "h7_seed_stack:Jack_3.5mm_Amphenol_ACJS-MV35-3_Vertical",
      at: ORIGIN,
      evidence: P135_EVIDENCE,
      padsFromAxis: { S: P135.S, T: P135.T, R: P135.R },
      fabCirclesOnAxis: false,
    },
    missing: [],
    notModelled: [],
  },
  "PTV09A-6 B10K": {
    mpn: "PTV09A-6 B10K",
    openings: [{ kind: "thread", name: "thread", at: ORIGIN, major: c(9, "bourns-ptv09 p. 3: PTV09A-6 bushing M9 x 0.75; no panel cut-out printed") }],
    front: [
      { name: "knob, 19 across", shape: { kind: "circle", at: ORIGIN, d: 19 }, source: 'mc line 279: "8 between 19 mm knobs"' },
      { name: "washer, 15.0 across", shape: { kind: "circle", at: ORIGIN, d: 15 }, source: "bourns-ptv09 p. 3 Mounting Hardware: washer DIA. 15.0 +-1.0" },
      { name: "nut, 11.0 across the flats", shape: { kind: "hex", at: ORIGIN, acrossFlats: 11 }, source: "bourns-ptv09 p. 3 Mounting Hardware: 11.0 +-0.5" },
    ],
    back: [
      {
        name: "body, 12 by 10, offset 0.5 toward the pins",
        shape: { kind: "rect", at: { x: -0.5, y: 0 }, w: 12, h: 10 },
        source: "bourns-ptv09 p. 3 PTV09A-6 front view: 10.0 wide, 5.5 from the shaft centre to the top edge and 6.5 to the pin edge (the pins lie on -x in the footprint)",
      },
    ],
    thread: c(5, "bourns-ptv09 p. 3: 5.0 of thread"),
    nutThickness: c(2, "bourns-ptv09 p. 3 Mounting Hardware: 2.0 +-0.2"),
    washerThickness: c(0.4, "bourns-ptv09 p. 3 Mounting Hardware: 0.4 THICKNESS"),
    axis: {
      footprint: "h7_seed_stack:Potentiometer_Bourns_PTV09A-6_Single_Vertical",
      at: { x: 7, y: -2.5 },
      evidence:
        "bourns-ptv09 p. 3: the pins 7.0 +-0.3 behind the shaft centre on a 5.0 span; the copied footprint draws its two F.Fab circles about (7, -2.5). The MP lug slots are not used as evidence.",
      padsFromAxis: { "1": { x: -7, y: 2.5 }, "2": { x: -7, y: 0 }, "3": { x: -7, y: -2.5 } },
      fabCirclesOnAxis: true,
    },
    missing: [],
    notModelled: [],
  },
  MB2011SS1G03: {
    mpn: "MB2011SS1G03",
    openings: [{ kind: "cutout", name: "cut-out", at: ORIGIN, d: c(6.5, "nkk-mb2000 C76 (relayed): bushing S1 panel cut-out 6.5"), bound: "exact" }],
    front: [],
    back: [{ name: "body, 7.9 by 13.0", shape: { kind: "rect", at: ORIGIN, w: 7.9, h: 13 }, source: "nkk-mb2000 C78 (relayed): body 7.9 x 13.0" }],
    thread: c(8.5, "nkk-mb2000 C78 (relayed): the bushing's 8.5"),
    axis: {
      footprint: "h7_seed_stack:SW_NKK_MB2011_StraightPC",
      at: ORIGIN,
      evidence: "nkk-mb2000 C77 (relayed): terminals 3, 2, 1 in line at 4.7, terminal 2 on the body's centre line, which footprints.ts puts on the origin",
      padsFromAxis: { "3": { x: 0, y: -4.7 }, "2": ORIGIN, "1": { x: 0, y: 4.7 } },
      fabCirclesOnAxis: false,
    },
    missing: [],
    notModelled: [
      {
        what: "the hex nuts' size and thickness, and the cap's diameter (AT413 or AT407)",
        why: 'nkk-mb2000 can no longer be fetched and plan 1 recorded neither figure; G354, the owner: "dont worry about nut sizes" (the cap read as covered by the same answer, the agent\'s reading)',
      },
    ],
  },
  WP7113ID: {
    mpn: "WP7113ID",
    openings: [{ kind: "lens", name: "lens", at: ORIGIN, d: c(5, "kingbright-wp7113id p. 1: lens ø5 (0.197); no panel hole printed") }],
    front: [{ name: "lens, 5 across", shape: { kind: "circle", at: ORIGIN, d: 5 }, source: "kingbright-wp7113id p. 1: lens ø5" }],
    back: [{ name: "flange, 5.9 across", shape: { kind: "circle", at: ORIGIN, d: 5.9 }, source: "kingbright-wp7113id p. 1: flange ø5.9 (0.232)" }],
    axis: {
      footprint: "LED_THT:LED_D5.0mm",
      at: { x: 1.27, y: 0 },
      evidence: "kingbright-wp7113id p. 1: leads 2.54 apart, the lens centred between them; KiCad's LED_D5.0mm draws its 5.0 F.Fab circle about (1.27, 0)",
      padsFromAxis: { "1": { x: -1.27, y: 0 }, "2": { x: 1.27, y: 0 } },
      fabCirclesOnAxis: true,
    },
    missing: [],
    notModelled: [],
  },
  "NAUSBC-5G-FL10": {
    mpn: "NAUSBC-5G-FL10",
    openings: [
      { kind: "cutout", name: "cut-out", at: ORIGIN, d: c(24, 'neutrik-20006447 "Panel cut out (rear side)": ">=ø24", round'), bound: "atLeast" },
      { kind: "cutout", name: "screw hole, top left", at: { x: -9.5, y: -12 }, d: c(3.2, 'neutrik-20006447: ">=ø3.2", 19 +-0.1 across and 24 +-0.1 up, top left from the front'), bound: "atLeast" },
      { kind: "cutout", name: "screw hole, bottom right", at: { x: 9.5, y: 12 }, d: c(3.2, 'neutrik-20006447: ">=ø3.2", bottom right from the front'), bound: "atLeast" },
    ],
    front: [
      {
        name: "flange, 26 by 31 (front mount)",
        shape: { kind: "rect", at: ORIGIN, w: 26, h: 31 },
        source: "neutrik-20006447 front view: 26 +-0.3 by 31 +-0.3; neutrik-nausbc-5g p. 1: front- and rear-mount capable, so the flange is held on both faces until the mount side is chosen",
      },
    ],
    back: [
      {
        name: "flange, 26 by 31 (rear mount)",
        shape: { kind: "rect", at: ORIGIN, w: 26, h: 31 },
        source: "neutrik-20006447 front view: 26 +-0.3 by 31 +-0.3; neutrik-nausbc-5g p. 1: rear mount puts the flange behind the panel",
      },
    ],
    depthBehind: c(29.4, "neutrik-20006447 side view: 29.4 +-0.3 behind the panel face, then the 10 cm fly-lead along the axis"),
    missing: [],
    notModelled: [],
  },
}

/** Round up to the next 0.5 mm, a common metric drill step (decision 2). */
function upToHalf(v: number): number {
  return Math.ceil(v * 2 - 1e-9) / 2
}

/** The opening's own diameter: the hole may not be smaller. */
export function openingDiameter(o: Opening): number {
  return o.kind === "thread" ? o.major.value : o.d.value
}

/**
 * Decision 2: the printed cut-out where there is one, else the thread major diameter plus 0.5, rounded up to the next
 * 0.5 mm. A cut-out printed as "more than" goes to the next step above it. A lamp has neither; controller ruling: its
 * lens is treated as the thread is, plus 0.5, so a 5.0 +-0.25 lens passes and its 5.9 flange still seats behind.
 */
export function drillFor(o: Opening): number {
  if (o.kind === "thread") return upToHalf(o.major.value + 0.5)
  if (o.kind === "lens") return upToHalf(o.d.value + 0.5)
  if (o.bound === "moreThan") return Math.floor(o.d.value * 2 + 1e-9) / 2 + 0.5
  return upToHalf(o.d.value)
}

/** Refuses a drill smaller than its opening, or not the decision 2 figure. */
export function checkDrill(o: Opening, drill: number): void {
  const need = openingDiameter(o)
  if (drill < need || (o.kind === "cutout" && o.bound === "moreThan" && drill <= need)) {
    throw new Error(`part-fronts: a ${drill} drill for the ${o.name} is smaller than its ${need} opening (${o.kind === "thread" ? o.major.source : o.d.source})`)
  }
  if (drill !== drillFor(o)) {
    throw new Error(`part-fronts: the ${o.name} drill is ${drill}, but decision 2 gives ${drillFor(o)} from its ${need} opening`)
  }
}

/** The part's front data, refused when any figure is missing. */
export function requireComplete(mpn: string, fronts: Readonly<Record<string, PartFront>> = PANEL_PART_FRONTS): PartFront {
  const part = fronts[mpn]
  if (part === undefined) throw new Error(`part-fronts: no part front for ${mpn}; add it to PANEL_PART_FRONTS with every figure cited`)
  if (part.missing.length > 0) {
    throw new Error(
      `part-fronts: ${mpn} cannot be placed, because no source gives ${part.missing.map((m) => `${m.what} (${m.why})`).join("; ")}. ` +
        "It is not guessed: a wrong nut would let two parts collide in front of the panel.",
    )
  }
  return part
}

/**
 * Thread left in front of the nut on a panel `panel` thick: thread less panel, washer and nut. Negative means the nut
 * does not take its full thickness of thread. Undefined where a figure is missing.
 */
export function threadSpare(part: PartFront, panel: number): number | undefined {
  if (part.thread === undefined || part.nutThickness === undefined) return undefined
  return Math.round((part.thread.value - panel - (part.washerThickness?.value ?? 0) - part.nutThickness.value) * 1000) / 1000
}

interface FilePad {
  readonly number: string
  readonly at: Point
}

/** The pads of a `.kicad_mod`, by number and position. */
export function footprintFilePads(text: string): readonly FilePad[] {
  return [...text.matchAll(/\(pad "([^"]*)"[^\n]*\n\s*\(at (-?[\d.]+) (-?[\d.]+)/g)].map((m) => ({ number: m[1] ?? "", at: { x: Number(m[2]), y: Number(m[3]) } }))
}

/** The centres of every F.Fab `fp_circle` in a `.kicad_mod`. */
export function fabCircleCentres(text: string): readonly Point[] {
  return [...text.matchAll(/\(fp_circle\s*\(center (-?[\d.]+) (-?[\d.]+)\)[\s\S]*?\(layer "([^"]+)"\)/g)]
    .filter((m) => m[3] === "F.Fab")
    .map((m) => ({ x: Number(m[1]), y: Number(m[2]) }))
}

/** Where a footprint file disagrees with an axis statement; empty when every stated pad and circle agrees within 0.001. */
export function axisErrors(text: string, axis: FootprintAxis): readonly string[] {
  const near = (a: number, b: number): boolean => Math.abs(a - b) < 1e-3
  const pads = footprintFilePads(text)
  const errors: string[] = []
  for (const [number, off] of Object.entries(axis.padsFromAxis)) {
    const found = pads.filter((p) => p.number === number)
    if (found.length !== 1) {
      errors.push(`${axis.footprint}: pad ${number} appears ${found.length} times`)
      continue
    }
    const [pad] = found
    if (pad === undefined) continue
    const got = { x: pad.at.x - axis.at.x, y: pad.at.y - axis.at.y }
    if (!near(got.x, off.x) || !near(got.y, off.y)) {
      errors.push(`${axis.footprint}: pad ${number} is (${got.x.toFixed(3)}, ${got.y.toFixed(3)}) from the stated axis, the cited layout says (${off.x}, ${off.y})`)
    }
  }
  if (axis.fabCirclesOnAxis) {
    const centres = fabCircleCentres(text)
    if (centres.length === 0) errors.push(`${axis.footprint}: no F.Fab circle, but the axis statement relies on one`)
    for (const p of centres) {
      if (!near(p.x, axis.at.x) || !near(p.y, axis.at.y)) errors.push(`${axis.footprint}: an F.Fab circle is centred at (${p.x}, ${p.y}), not on the axis (${axis.at.x}, ${axis.at.y})`)
    }
  }
  return errors
}
