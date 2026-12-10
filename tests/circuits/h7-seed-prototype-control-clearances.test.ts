/**
 * Panel 1's clearance tests, re-run against the layout data (`controlClearances`, circuits/h7-seed-prototype/layout/
 * control-clearances.ts): the owner adopted panel 1 of docs/h7-seed-prototype/small-pots/small-pots.png (docs/known-gaps.md
 * G331) on the answer that its generator's 176 clearance tests pass. That generator measured its own moved copy of the
 * board; this holds the anchors, the Seed's sockets and the footprint files to the same tests, so a later change that
 * breaks a clearance fails here.
 *
 * The round's figures, transcribed from its report (small-pot impact survey section 3, panel 1's least margins), are
 * the floors: the front pot bodies 1.000 from J2's pads (the 1 mm part-to-part limit), the knob gap 4.559 (limit 4),
 * the lug slots 1.570 from the buttons' copper (limit 0.25), the pot tails 4.719 from J2's socket body, pot copper 17.8
 * or more from the board edge. This module holds round pads exactly where the round used pcbnew's polygons, so its
 * figures differ from the round's by a few microns; a floor below is the round's figure less 0.01.
 */
import { describe, expect, test } from "bun:test"
import { ANCHORS } from "../../circuits/h7-seed-prototype/layout/anchors.ts"
import { controlClearances, type Margin } from "../../circuits/h7-seed-prototype/layout/control-clearances.ts"
import { SEED_SOCKETS } from "../../circuits/h7-seed-prototype/layout/owner-placement.ts"

const margins = controlClearances()
const of = (kind: Margin["kind"]): readonly Margin[] => margins.filter((m) => m.kind === kind)
const least = (kind: Margin["kind"]): number => Math.min(...of(kind).map((m) => m.value))
/** What a failure of a front-body / J2-pad margin says: the figure that keeps it, and the move that breaks it. */
const J2_RULE = "J2's y must stay at 52.909 or more (G331's 52.909054): the front pot bodies are 1.000054 from J2's pads, and a re-placement of J1/J2 (by hand in KiCad, or snapped to a 0.01 grid, 52.90) puts all six inside the 1 mm limit"

describe("panel 1's clearance tests against the layout data (G331)", () => {
  test("every test passes", () => {
    expect(margins.filter((m) => m.value < 0).map((m) => `${m.what}: ${m.value.toFixed(4)}`)).toEqual([])
  })

  test("every kind of test the round ran is run, at least as often (176 in the round)", () => {
    // The round's counts: underside 60, copper 57, edge 30, body-body 15, body-pad 12, knob 2. Holding round pads
    // exactly brings one more pad pair (J2 pad 10 / SW5 pad 2) inside the round's 3 mm listing filter.
    expect({ underside: of("underside").length, edge: of("edge").length, bodyBody: of("body-body").length, bodyPad: of("body-pad").length, knob: of("knob").length })
      .toEqual({ underside: 60, edge: 30, bodyBody: 15, bodyPad: 12, knob: 2 })
    expect(of("copper").length).toBeGreaterThanOrEqual(57)
    expect(margins.length).toBeGreaterThanOrEqual(176)
  })

  test("the front pot bodies sit at the 1 mm limit from J2's pads: RV8 / pad 1, RV9 / pads 9-12, RV10 / pad 20", () => {
    // Each of the six margins is 5.4e-5: the .000054 in J2's y 52.909054, carried from the owner's 9b6bc524 placement
    // moved by G331. They hold only while J2's y stays at 52.909 or more; a hand re-placement snapped to 52.90 fails all six.
    for (const m of of("body-pad").filter((x) => /^RV(8|9|10) body to J2 pad/.test(x.what))) {
      expect({ pair: m.what, holds: m.value >= 0, rule: J2_RULE }).toEqual({ pair: m.what, holds: true, rule: J2_RULE })
    }
    expect(SEED_SOCKETS.J2.y).toBeGreaterThanOrEqual(52.909)
    const atLimit = of("body-pad").filter((m) => m.value < 0.001).map((m) => m.what).sort()
    expect(atLimit).toEqual([
      "RV10 body to J2 pad 20, less 1", "RV8 body to J2 pad 1, less 1",
      "RV9 body to J2 pad 10, less 1", "RV9 body to J2 pad 11, less 1", "RV9 body to J2 pad 12, less 1", "RV9 body to J2 pad 9, less 1",
    ])
  })

  test("the round's least margins hold: knob gap 4.559, lug to button copper 1.570, tails to J2 4.719, edge 17.8", () => {
    expect(least("knob") + 4).toBeCloseTo(4.559, 3)
    expect(least("copper") + 0.25).toBeGreaterThan(1.570 - 0.01)
    expect(least("underside") + 1).toBeGreaterThan(4.719 - 0.01)
    expect(least("edge") + 0.5).toBeGreaterThan(17.8)
  })
})

describe("negative controls: a change that breaks a clearance fails", () => {
  test("the Seed moved 0.01 further toward the rear wall puts the front pot bodies inside the 1 mm limit", () => {
    const moved = { J1: { ...SEED_SOCKETS.J1, y: SEED_SOCKETS.J1.y - 0.01 }, J2: { ...SEED_SOCKETS.J2, y: SEED_SOCKETS.J2.y - 0.01 } }
    const failing = controlClearances(moved).filter((m) => m.value < 0).map((m) => m.what)
    expect(failing).toContain("RV8 body to J2 pad 1, less 1")
    expect(failing).toContain("RV10 body to J2 pad 20, less 1")
  })

  test("J1 and J2 snapped to a 0.01 grid (J2 at y 52.90) put all six front-body / J2-pad pairs inside the limit", () => {
    const snap = (v: number): number => Math.floor(v * 100) / 100
    const failing = controlClearances({ J1: { ...SEED_SOCKETS.J1, y: snap(SEED_SOCKETS.J1.y) }, J2: { ...SEED_SOCKETS.J2, y: snap(SEED_SOCKETS.J2.y) } })
      .filter((m) => m.value < 0 && m.kind === "body-pad").map((m) => m.what).sort()
    expect(failing.length).toBe(6)
  })

  test("a button put back to rotation 0 (G331 not applied) brings its pads within 0.25 of the lug slots", () => {
    const sw4 = ANCHORS.find((a) => a.ref === "SW4")
    if (sw4 === undefined) throw new Error("no anchor SW4")
    // the stem (3.25, 2.25) at rotation 0 lands at origin + (3.25, 2.25); the stem is at origin + (2.25, -3.25) now
    const axis = { x: sw4.x + 2.25, y: sw4.y - 3.25 }
    const failing = controlClearances({ SW4: { ...sw4, x: axis.x - 3.25, y: axis.y - 2.25, rotation: 0 } }).filter((m) => m.value < 0).map((m) => m.what)
    expect(failing.some((w) => /^copper RV8 MP to SW4 pad/.test(w))).toBe(true)
  })

  test("a part the layout data does not place is refused, not ignored", () => {
    expect(() => controlClearances({ RV99: { x: 0, y: 0, rotation: 0, side: "top" } })).toThrow(/no part RV99/)
  })
})
