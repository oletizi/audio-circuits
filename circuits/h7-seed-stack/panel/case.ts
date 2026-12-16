/**
 * The h7 Seed stack's front panel: the Eurorack standard and the owner's case (h7 Seed stack plan 3, Task 1;
 * docs/superpowers/plans/2026-12-16-h7-seed-stack-3-panel.md).
 *
 * The owner, 2026-12-16 (docs/known-gaps.md G353): *"I use standard eurorack mounting. Use a standard thickness for the
 * panel stock. I'll be hand-fabricating it, so it doesn't have to be perfect"*. So every figure here is the standard's,
 * cited by the source ids of `docs/h7-seed-stack/panel/sources/README.md`, which records each page's URL, fetch date,
 * sha256 and the words read. The figures that no source prints are controller rulings, each saying so and why; the owner
 * may reverse any.
 *
 * THE FRAME: the panel seen from the front, origin at its top-left corner, x to the right, y down, millimetres. Doepfer's
 * sketch has its origin at the bottom-left with y up; its hole rows at 3.0 and 125.5 are symmetric about the panel's
 * middle, so they read the same in this frame.
 */
import { EURORACK_PANEL_SIDE_MM } from "../../h7-seed-bench/layout/outline-size.ts"

export interface Cited<T> {
  readonly value: T
  /** A source id from docs/h7-seed-stack/panel/sources/README.md with the passage read, an owner decision, or "controller ruling: ...". */
  readonly source: string
}

/** A mounting slot: a stadium with its centre, its width (the hole's diameter) and its overall length along x. */
export interface Slot {
  readonly centre: { readonly x: number; readonly y: number }
  readonly width: number
  readonly length: number
}

/** Doepfer's table 1: HP to actual width in mm (doepfer-a100m). */
export const DOEPFER_ACTUAL_WIDTHS: Readonly<Record<number, number>> = {
  1: 5.0, 1.5: 7.5, 2: 9.8, 4: 20.0, 6: 30.0, 8: 40.3, 10: 50.5, 12: 60.6, 14: 70.8, 16: 80.9, 18: 91.3, 20: 101.3,
  21: 106.3, 22: 111.4, 28: 141.9, 42: 213.0,
}

const HEIGHT: Cited<number> = { value: 128.5, source: 'doepfer-a100m: "the final height is 128.5 mm for all A-100 front panels"; sdiy-eurorack agrees' }

const HP: Cited<number> = { value: 5.08, source: 'doepfer-a100m: "1 HP = 5.08 mm or 1/5 inch"' }

/**
 * The width reduction used where Doepfer's table has no row: the median of the table's own reductions at 10 HP and above
 * (0.14 to 0.38). Controller ruling: the page says only "a few tenth of a mm less"; the median keeps the panel inside
 * the range Doepfer's own panels show.
 */
const WIDTH_REDUCTION: Cited<number> = {
  value: 0.35,
  source: 'controller ruling: the median of doepfer-a100m table 1\'s reductions (calculated less actual) at 10 HP and above; the page says "a few tenth of a mm less"',
}

const SLOT_ROW_INSET: Cited<number> = { value: 3.0, source: "doepfer-a100fp: hole centres 3.0 from the bottom edge and at 125.5, 3.0 from the top" }
const SLOT_LEFT_X: Cited<number> = { value: 7.5, source: "doepfer-a100fp: the left holes 7.5 from the left edge" }
const HOLE_DIAMETER: Cited<number> = { value: 3.2, source: 'doepfer-a100fp: "d = 3.2 mm"' }

/**
 * The slot's travel along x. Controller ruling: the spec (decision 12) asks for slots where Doepfer draws round holes,
 * and the owner hand-drills (G353); 2.0 of travel takes up a hand-drilling error of 1.0 either way. Not from a source.
 */
const SLOT_TRAVEL: Cited<number> = {
  value: 2.0,
  source: "controller ruling: spec decision 12 asks for slots, doepfer-a100fp draws round 3.2 holes; 2.0 of travel absorbs a hand-drilling error of 1.0 either way (G353)",
}

/**
 * The fewest HP that takes four mounting slots. Doepfer: two holes up to 10 HP, "From 10/12 HP usually four"; the stack's
 * panel is at least 26 HP (spec estimate), so the bound only refuses a misuse.
 */
const FOUR_SLOTS_FROM_HP = 12

export const PANEL_CASE = {
  height: HEIGHT,
  hp: HP,
  widthReduction: WIDTH_REDUCTION,
  /** The panel's actual width: Doepfer's table where it has the HP, else HP x 5.08 less `widthReduction`. */
  widthForHp(hp: number): number {
    requireHp(hp)
    const listed = DOEPFER_ACTUAL_WIDTHS[hp]
    return listed ?? round(hp * HP.value - WIDTH_REDUCTION.value)
  },
  /**
   * The four mounting slots. The left pair at `SLOT_LEFT_X`; the right pair N x 5.08 to the right of it (doepfer-a100m:
   * "a multiple of the HP grid"), with N = hp - 3, the largest whole number of HP that keeps the right pair as far from
   * the right edge as the left pair is from the left (7.5 + (hp - 3) x 5.08 leaves 7.36 to 7.60 to the right edge across
   * the table's widths from 12 HP; the test computes it). Controller ruling on N; the rule for the spacing is Doepfer's.
   */
  mountingSlots(hp: number): readonly Slot[] {
    requireHp(hp)
    if (hp < FOUR_SLOTS_FROM_HP) {
      throw new Error(`case.ts: a ${hp} HP panel takes two mounting holes, not four (doepfer-a100m: "From 10/12 HP usually four"); the stack's panel is 26 HP or wider`)
    }
    const xs = [SLOT_LEFT_X.value, round(SLOT_LEFT_X.value + (hp - 3) * HP.value)]
    const ys = [SLOT_ROW_INSET.value, round(HEIGHT.value - SLOT_ROW_INSET.value)]
    return ys.flatMap((y) => xs.map((x) => ({ centre: { x, y }, width: HOLE_DIAMETER.value, length: round(HOLE_DIAMETER.value + SLOT_TRAVEL.value) })))
  },
  slotRowInset: SLOT_ROW_INSET,
  slotLeftX: SLOT_LEFT_X,
  holeDiameter: HOLE_DIAMETER,
  slotTravel: SLOT_TRAVEL,
  /** M3 DIN 7985 head diameter, the screw doepfer-a100m names. */
  screwHead: { value: 6.0, source: 'fasteners-din7985 (relayed, one source): M3 dk "nominal = max." 6; doepfer-a100m: "M3x6 oval-head screws with cross recess (DIN7985)"' } satisfies Cited<number>,
  /**
   * The band at the top and at the bottom of the panel's front kept clear of every front envelope: from the edge to the
   * slot row plus the screw head's radius (3.0 + 3.0). Derived from the two figures above; it runs the full width,
   * because the rails and the neighbouring modules' screws do.
   */
  railKeepout: {
    value: { top: 6.0, bottom: 6.0 },
    source: "derived: slotRowInset (doepfer-a100fp) + screwHead / 2 (fasteners-din7985)",
  } satisfies Cited<{ readonly top: number; readonly bottom: number }>,
  /** The height behind the panel, centred on it, that every board and every part body stays within. */
  railAperture: {
    value: EURORACK_PANEL_SIDE_MM,
    source: "circuits/h7-seed-bench/layout/outline-size.ts EURORACK_PANEL_SIDE_MM: the bench spec's ruling 8 (Elby Designs' mechanical specification rev. 2023-08-17; the SDIY wiki), under G335",
  } satisfies Cited<number>,
  thickness: {
    value: 2.0,
    source: 'G353 ("Use a standard thickness for the panel stock"); doepfer-a100m: "The front panels are made of 2 mm anodized aluminium"; sdiy-eurorack: "the Doepfer standard for panel thickness is 2 mm"',
  } satisfies Cited<number>,
  /** The case's usable width; the width search's own maximum is set lower by the approved criteria (plan 3 Task 4). */
  maxWidthHp: { value: 84, source: 'doepfer-a100m: "The rack system has a usable width of 84 HP (= 426.4 mm)"; G353: standard Eurorack mounting' } satisfies Cited<number>,
} as const

function requireHp(hp: number): void {
  if (!Number.isInteger(hp) || hp < 1) {
    throw new Error(`case.ts: ${hp} is not a panel width; a Eurorack panel is a whole number of HP, 1 or more (doepfer-a100m)`)
  }
}

/** Rounded to 1 um, so figures compare exactly. */
function round(v: number): number {
  return Math.round(v * 1000) / 1000
}
