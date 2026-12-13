/**
 * THE K-SERIES RECORD, CHECKED WHERE IT IS WEAKEST: both its bounds are
 * `TOOL_MIN_SPAN_HOLES` and `TOOL_MAX_SPAN_HOLES`.
 *
 * **A RECORD WHOSE TWO NUMBERS ARE THE TOOL'S OWN BOUNDS IS THE HARDEST KIND TO
 * BELIEVE, which is what this file is for.** 2 and 16 are exactly what a
 * derivation that had stopped reading the dimensions would also produce, and they
 * are exactly what a quietly defaulted lookup would produce - the one thing
 * `lib/kicad/lead-span.ts` exists to refuse. So nothing here asserts 2 and 16 on
 * their own:
 *
 * - the ceiling is shown to be a CLAMP, by measuring that the physical reach is
 *   past 16 holes at every corner of the part's two tolerances, and
 *   `./lead-span.test.ts`'s Walsin control shows a radial part at this same pitch
 *   landing BELOW the clamp, so the clamp is not all the arithmetic can say;
 * - the floor is shown to be the GRID, by measuring the reach at the floor
 *   against one grid step rather than reading the recorded integer back;
 * - and the entry is tied to the part the catalogue buys, so the geometry cannot
 *   drift away from the drawer in silence.
 *
 * **ITS OWN FILE** because `./lead-span.test.ts` is at this repository's 500-line
 * ceiling, and along the seam that file's own header names: it checks the table's
 * coverage, arithmetic and refusals in general, this one checks one entry whose
 * particular weakness needs more than a line.
 */
import { expect, test } from "bun:test"
import fs from "node:fs"
import path from "node:path"
import { GRID_MM, pitchForHoles } from "../../lib/kicad/grid.ts"
import {
  TOOL_MAX_SPAN_HOLES,
  TOOL_MIN_SPAN_HOLES,
  deriveSpanHoles,
  doglegOverheadMm,
  isFormable,
  maxReachPitchMm,
  minReachPitchMm,
} from "../../lib/kicad/lead-span-model.ts"
import { K_SERIES_L2, MLCC_MAX } from "../../lib/kicad/lead-span-mlcc.ts"
import { LEAD_SPANS, UNSOURCED, leadSpanFor } from "../../lib/kicad/lead-span.ts"

const FOOTPRINT = "Capacitor_THT:C_Disc_D5.0mm_W2.5mm_P2.50mm"

/** The stated tolerances, as the two sets of corners to walk. */
const LEAD_LENGTHS_MM = [25.0, 30.0, 35.0] as const
const WIRE_DIAMETERS_MM = [0.45, 0.5, 0.55] as const

test("the footprint that used to refuse now answers, with the K series behind it", () => {
  expect(UNSOURCED.has(FOOTPRINT)).toBe(false)
  const entry = leadSpanFor(FOOTPRINT)
  expect(entry.geometry).toBe(K_SERIES_L2)
  expect(entry.formable).toBe(true)
  // The part is named, not the family: a family has no datasheet, a part does.
  expect(K_SERIES_L2.kind).toBe("formable")
  expect(K_SERIES_L2.mpn).toContain("K104K15X7RF53L2")
  expect(K_SERIES_L2.source.documentId).toContain("45171")
  expect(K_SERIES_L2.source.revision).toContain("05-Sep-2025")
})

test("the recorded dimensions are the worst-case end of each stated tolerance", () => {
  // 30 - 5 and 0.50 + 0.05. Asserted by value because picking the wrong end of
  // either is invisible in the recorded integers: this entry clamps, so a
  // 35mm lead and a 0.45mm wire would produce the same 2 and 16.
  expect(K_SERIES_L2.leadLengthMm).toBe(25.0)
  expect(K_SERIES_L2.leadDiameterMm).toBe(0.55)
  expect(Math.min(...LEAD_LENGTHS_MM)).toBe(K_SERIES_L2.leadLengthMm)
  expect(Math.max(...WIRE_DIAMETERS_MM)).toBe(K_SERIES_L2.leadDiameterMm)
  // And the worst case really is the worst case in the direction that matters:
  // the thickest wire reaches LESS far than the thinnest at the same length.
  const thin = maxReachPitchMm({ ...K_SERIES_L2, leadDiameterMm: 0.45 })
  expect(maxReachPitchMm(K_SERIES_L2)).toBeLessThan(thin)
})

test("the ceiling is the tool's clamp, at every corner of both tolerances", () => {
  // NINE CORNERS, not one nominal. If any corner fell below the clamp the
  // recorded 16 would be a figure that holds only for some of the parts in the
  // bag, and the loop fails naming the corner rather than the total.
  const sixteenHolesMm = pitchForHoles(TOOL_MAX_SPAN_HOLES)
  for (const leadLengthMm of LEAD_LENGTHS_MM) {
    for (const leadDiameterMm of WIRE_DIAMETERS_MM) {
      const geometry = { ...K_SERIES_L2, leadLengthMm, leadDiameterMm }
      const where = `L=${leadLengthMm}mm d=${leadDiameterMm}mm`
      expect(isFormable(geometry), where).toBe(true)
      expect(maxReachPitchMm(geometry), where).toBeGreaterThan(sixteenHolesMm)
      expect(deriveSpanHoles(geometry, FOOTPRINT), where).toEqual({
        minSpanHoles: TOOL_MIN_SPAN_HOLES,
        maxSpanHoles: TOOL_MAX_SPAN_HOLES,
        formable: true,
      })
    }
  }
  // The worst corner's margin, as a number that could have come out otherwise:
  // 45.8mm of reach against 38.1mm of hole span, so nearly two holes of slack.
  expect(maxReachPitchMm(K_SERIES_L2)).toBeCloseTo(45.816, 2)
  expect(sixteenHolesMm).toBeCloseTo(38.1, 3)
})

test("the floor is one grid step because a radial part stands over the board", () => {
  // Read off the reach rather than off the recorded integer. A radial part's
  // minimum does not depend on any dimension it carries, and that is the claim:
  // changing the body or the lead moves the ceiling and not this.
  expect(minReachPitchMm(K_SERIES_L2)).toBe(GRID_MM)
  expect(minReachPitchMm({ ...K_SERIES_L2, bodyLengthMm: 40, leadLengthMm: 25 })).toBe(GRID_MM)
  expect(leadSpanFor(FOOTPRINT).minSpanHoles).toBe(TOOL_MIN_SPAN_HOLES)
  // The dog-leg still has to fit in the lead at all, or the part would not be
  // formable and both bounds would collapse onto the footprint's own 2 holes for
  // a different reason. 25mm against 4.99mm is not a close thing.
  expect(doglegOverheadMm(K_SERIES_L2)).toBeCloseTo(4.992, 2)
  expect(K_SERIES_L2.leadLengthMm).toBeGreaterThan(doglegOverheadMm(K_SERIES_L2))
})

test("a taped part is excluded by name, because the tape cuts the leads", () => {
  // The one way this record goes wrong without any number changing: the same
  // ordering series ships taped (digit 13 = T or U) with leads the tape has cut,
  // and 30mm is the BULK figure. The basis text has to keep saying so.
  expect(K_SERIES_L2.leadLengthBasis).toContain("BULK")
  expect(K_SERIES_L2.leadLengthBasis).toMatch(/TAPED/)
  expect(K_SERIES_L2.leadLengthBasis).toContain("30 mm +- 5 mm")
})

test("the max basis names its mounting and says the ceiling is the tool's", () => {
  // ./lead-span.test.ts checks that every basis names a mounting; this checks
  // that THIS one says which constraint binds, since a reader who took 16 for a
  // physical reach would think the part stops there.
  expect(MLCC_MAX).toContain("MOUNTING: STANDING")
  expect(MLCC_MAX).toContain("TOOL-LIMITED RATHER THAN LEAD-LIMITED")
  expect(LEAD_SPANS.get(FOOTPRINT)?.maxBasis).toBe(MLCC_MAX)
})

test("the geometry is the part boards/pt2399-core/bom.json actually chooses", () => {
  // The cross-table check ./lead-span-parts.test.ts makes by package, made here
  // by board: the five .1uF positions on this footprint are the ones with a
  // chosen part, and it is the part this geometry records.
  const root = path.resolve(import.meta.dir, "..", "..")
  const bom: unknown = JSON.parse(
    fs.readFileSync(path.join(root, "boards", "pt2399-core", "bom.json"), "utf8"),
  )
  const lines = (bom as { lines: Record<string, string> }).lines
  const chosen = lines["capacitor .1uF C_Disc_D5.0mm_W2.5mm_P2.50mm"]
  expect(chosen, "the .1uF line on this footprint has no chosen part").toBe(
    "ceramic-100nf-50v-x7r-radial-2.5mm",
  )
  const part: unknown = JSON.parse(
    fs.readFileSync(path.join(root, "parts", `${chosen}.json`), "utf8"),
  )
  const { mpn, manufacturer } = part as { mpn: string; manufacturer: string }
  expect(K_SERIES_L2.mpn).toContain(mpn)
  expect(K_SERIES_L2.mpn).toContain(manufacturer)
})
