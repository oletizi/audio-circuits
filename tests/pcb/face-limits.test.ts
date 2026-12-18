/**
 * THE ROOM IN FRONT OF A STACKED BOARD'S FACES (`tools/pcb/face-limits.ts`): the bench frame's optional `faceLimits`,
 * parsed field by field, and the findings it gives on bodies already read. Every figure here is a test figure: 13.6 and
 * 1.4 echo the h7 Seed stack's approved rule (placement-rules.json `heights`) so the test reads like the real case, and
 * the rectangles are invented.
 *
 * The negative controls: a part 1 above the limit inside a rectangle is `exceeds`; the same part outside every rectangle
 * is not held to the limit; a lead past its trim is `exceeds`; a listed stack-through footprint is not held to the trim.
 */
import { describe, expect, test } from "bun:test"
import type { BoardBody } from "../../tools/pcb/board-bodies.ts"
import { faceLimitFindings } from "../../tools/pcb/face-limits.ts"
import { notJudged } from "../../tools/pcb/height-check.ts"
import { benchRules } from "../../tools/pcb/height-rules.ts"
import type { Checked } from "../../tools/pcb/height-pairs.ts"
import { layoutData, type FaceLimits } from "../../tools/pcb/layout-data.ts"

const LIMITS = {
  outline: [{ x: 0, y: 0 }, { x: 70, y: 0 }, { x: 70, y: 90 }, { x: 0, y: 90 }, { x: 0, y: 0 }],
  above: { limit: 13.6, where: [{ name: "the wide board", xMin: 0, xMax: 60, yMin: 0, yMax: 90 }], source: "test figure" },
  leads: { limit: 1.4, except: ["Test:StackThrough"], source: "test figure" },
} as const satisfies FaceLimits

const bench = (faceLimits: unknown): Record<string, unknown> => ({
  bench: { thickness: 1.6, tolerance: 1, fittedFace: "top", source: "test figure", ...(faceLimits === undefined ? {} : { faceLimits }) },
  volumes: [], outlines: [], heights: {}, population: {},
})

const square = (x: number, y: number, half: number): readonly { readonly x: number; readonly y: number }[] =>
  [{ x: x - half, y: y - half }, { x: x + half, y: y - half }, { x: x + half, y: y + half }, { x: x - half, y: y + half }, { x: x - half, y: y - half }]

/** A part on the top face at (x, y) with a 2 x 2 courtyard, one through pad, `above` tall and its leads `below` past the far face. */
function part(ref: string, x: number, y: number, above: number, below: number, fpid = "Test:Part"): Checked {
  const body: BoardBody = {
    ref, fpid, side: "top", x, y, rotation: 0, locked: false, boardOnly: false,
    courtyard: [square(x, y, 1)], pads: [{ number: "1", net: "N", x, y, through: true, island: 0 }],
  }
  return { body, height: { above, below, source: "test figure" }, frame: { board: "main", dx: 0, dy: 0, zTop: 0, zUnderside: -1.6 }, plan: body.courtyard }
}

describe("the bench frame's face limits", () => {
  test("absent, the frame carries none and the height check says face rooms are not judged", () => {
    const data = layoutData(bench(undefined), "test")
    expect(data.bench?.faceLimits).toBeUndefined()
    if (data.bench === undefined) throw new Error("no bench")
    expect(notJudged(benchRules(data.bench), { seed: true })).toContain("face rooms (no enclosure, G333)")
  })

  test("present, it is read field by field and the face rooms leave the not-judged list", () => {
    const data = layoutData(bench(LIMITS), "test")
    expect(data.bench?.faceLimits).toEqual(LIMITS)
    if (data.bench === undefined) throw new Error("no bench")
    const skipped = notJudged(benchRules(data.bench), { seed: true })
    expect(skipped.some((s) => s.startsWith("face rooms"))).toBe(false)
    expect(skipped.join("; ")).toContain("Test:StackThrough")
  })

  test("a malformed limit refuses by name, never defaulted", () => {
    expect(() => layoutData(bench({ ...LIMITS, above: { ...LIMITS.above, limit: "13.6" } }), "test")).toThrow("test.bench.faceLimits.above.limit")
    expect(() => layoutData(bench({ ...LIMITS, above: { ...LIMITS.above, limit: 0 } }), "test")).toThrow("positive")
    expect(() => layoutData(bench({ ...LIMITS, above: { limit: 13.6, source: "x" } }), "test")).toThrow("test.bench.faceLimits.above.where")
    expect(() => layoutData(bench({ ...LIMITS, above: { ...LIMITS.above, where: [{ name: "r", xMin: 5, xMax: 5, yMin: 0, yMax: 1 }] } }), "test")).toThrow("empty")
    expect(() => layoutData(bench({ outline: LIMITS.outline, above: LIMITS.above }), "test")).toThrow("test.bench.faceLimits.leads")
    expect(() => layoutData(bench({ above: LIMITS.above, leads: LIMITS.leads }), "test")).toThrow("test.bench.faceLimits.outline")
    expect(() => layoutData(bench({ ...LIMITS, leads: { limit: 1.4, except: [3], source: "x" } }), "test")).toThrow("test.bench.faceLimits.leads.except[0]")
  })

  test("a part 1 over the limit inside a rectangle exceeds; at the limit it fits; outside every rectangle it is not held", () => {
    const over = faceLimitFindings([part("C1", 30, 30, 14.6, 1.4)], LIMITS, "top")
    expect(over.find((f) => f.ref === "C1" && f.region.startsWith("top face"))?.status).toBe("exceeds")
    expect(over.find((f) => f.ref === "C1" && f.region.startsWith("top face"))?.detail).toContain("the wide board")
    const at = faceLimitFindings([part("C2", 30, 30, 13.6, 1.4)], LIMITS, "top")
    expect(at.find((f) => f.region.startsWith("top face"))?.status).toBe("fits")
    // Its courtyard's least x is 61, past the rectangle's 60: no board stands over it.
    const clear = faceLimitFindings([part("C3", 62, 30, 14.6, 1.4)], LIMITS, "top")
    const finding = clear.find((f) => f.region.startsWith("top face"))
    expect(finding?.status).toBe("fits")
    expect(finding?.detail).toContain("does not bind")
    // A courtyard that reaches 0.5 into the rectangle is held, by its least x (59.5 < 60).
    const edge = faceLimitFindings([part("C4", 60.5, 30, 14.6, 1.4)], LIMITS, "top")
    expect(edge.find((f) => f.region.startsWith("top face"))?.status).toBe("exceeds")
  })

  test("with no rectangle the limit binds nowhere on the board, and says so", () => {
    const findings = faceLimitFindings([part("C1", 30, 30, 15.454, 1.4)], { ...LIMITS, above: { ...LIMITS.above, where: [] } }, "top")
    expect(findings.find((f) => f.region.startsWith("top face"))?.status).toBe("fits")
    expect(findings.find((f) => f.region.startsWith("top face"))?.detail).toContain("no board stands over this board's top face")
  })

  test("a part whose courtyard is not within the board's outline is unchecked, never a fit, whatever its height", () => {
    // Parked below the 90-deep outline, as the reviewer's bypass Q1 at y 127-132: no board's room can be judged for it.
    for (const above of [14.6, 1.0]) {
      const parked = faceLimitFindings([part("Q1", 30, 129.5, above, 1.4)], LIMITS, "top")
      expect(parked.map((f) => f.status)).toEqual(["unchecked"])
      expect(parked[0]?.detail).toContain("outside the board's outline")
    }
    // Straddling the east edge (courtyard x 69 to 71 on a 70-wide board): also unchecked.
    expect(faceLimitFindings([part("C9", 70, 30, 1.0, 1.4)], LIMITS, "top").map((f) => f.status)).toEqual(["unchecked"])
  })

  test("the Seed's back plate is named as not judged only on a board that carries a Seed", () => {
    const data = layoutData(bench(LIMITS), "test")
    if (data.bench === undefined) throw new Error("no bench")
    expect(notJudged(benchRules(data.bench), { seed: false }).join("; ")).not.toContain("Seed")
    expect(notJudged(benchRules(data.bench), { seed: true }).join("; ")).toContain("the Seed against the back plate")
  })

  test("a lead past its trim exceeds; a listed stack-through footprint is not held to it; a bottom-face part is not held to the top limit", () => {
    const long = faceLimitFindings([part("R1", 65, 30, 2.6, 1.9)], LIMITS, "top")
    const lead = long.find((f) => f.region.startsWith("lead tails"))
    expect(lead?.status).toBe("exceeds")
    // It re-reads the footprint record: a placement cannot change it, so it is not run-time enforcement.
    expect(lead?.detail).toContain("cannot fail for a placement")
    const through = faceLimitFindings([part("J38", 65, 30, 11.05, 10.59, "Test:StackThrough")], LIMITS, "top")
    expect(through.filter((f) => f.region.startsWith("lead tails"))).toEqual([])
    const under = part("U1", 30, 30, 14.6, 1.4)
    const flipped: Checked = { ...under, body: { ...under.body, side: "bottom" } }
    expect(faceLimitFindings([flipped], LIMITS, "top").filter((f) => f.region.startsWith("top face"))).toEqual([])
  })
})
