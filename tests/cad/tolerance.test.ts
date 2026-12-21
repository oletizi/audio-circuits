import { describe, expect, test } from "bun:test"
import { defaultEnclosureSpecPath, loadEnclosureSpec } from "../../tools/cad/enclosure.ts"
import { iso2768m } from "../../tools/cad/iso2768.ts"
import { loadTolerances, missingReason, stack } from "../../tools/cad/tolerance.ts"

const spec = loadEnclosureSpec(defaultEnclosureSpecPath())

describe("published tolerances and their stack-ups", () => {
  test("a name ending *w is its tolerance times the direction cosine w, a missing one stays missing by its own name, and w above 1 is refused", () => {
    const w = stack(["tayda-drill-position-side*0.035", "a5165-general-0.0/2*0.5", "tayda-drill-diameter*0.5"])
    expect(w.mm).toBeCloseTo(spec.drill_tolerance_mm.side * 0.035 + (spec.tolerance.general_mm["0.0"] / 2) * 0.5, 9)
    expect(w.missing).toEqual(["tayda-drill-diameter"])
    expect(() => stack(["pcbway-hole-position*1.5"])).toThrow(/direction cosine/)
    // a tag names whose dimension it is, so two bodies' terms of one kind stay two terms
    expect(stack(["pcbway-hole-position@POT2*0.5", "pcbway-hole-position@J9*0.5"]).mm).toBeCloseTo(0.075, 9)
    expect(stack(["tayda-drill-diameter@J4"]).missing).toEqual(["tayda-drill-diameter"])
  })
  test("a name ending /2 is half its tolerance (a position at the middle of a toleranced length), and stays missing when its base is", () => {
    const half = stack(["a5165-general-0.0/2"])
    expect(half.mm).toBeCloseTo(spec.tolerance.general_mm["0.0"] / 2, 9)
    expect(half.contributors[0]?.source).toContain("half of")
    expect(stack(["tayda-drill-diameter/2"]).missing).toEqual(["tayda-drill-diameter/2"])
  })
  test("stack sums contributors and lists missing ones", () => {
    const s = stack(["tayda-drill-position-face", "pcbway-hole-position", "tayda-drill-diameter"])
    expect(s.mm).toBeCloseTo(spec.drill_tolerance_mm.face + 0.075, 9)
    expect(s.contributors.map((c) => c.name)).toEqual(["tayda-drill-position-face", "pcbway-hole-position"])
    expect(s.missing).toEqual(["tayda-drill-diameter"])
    for (const c of s.contributors) {
      expect(c.source.length).toBeGreaterThan(0)
      expect(c.url).toMatch(/^https:\/\//)
    }
  })

  test("the Tayda drilling and A-5165 casting tolerances are read from the enclosure spec, not re-entered", () => {
    const s = stack(["tayda-drill-position-side", "a5165-general-0", "a5165-general-0.0"])
    expect(s.mm).toBeCloseTo(spec.drill_tolerance_mm.side + (spec.tolerance.general_mm["0"] ?? NaN) + (spec.tolerance.general_mm["0.0"] ?? NaN), 9)
    expect(s.missing).toEqual([])
    const fromSpec = loadTolerances().filter((t) => t.name.startsWith("tayda-drill-position") || t.name.startsWith("a5165-"))
    expect(fromSpec.length).toBe(2 + Object.keys(spec.tolerance.general_mm).length)
  })

  test("ISO 2768-m and PCBWay's board thickness take the nominal after a colon", () => {
    const s = stack(["iso2768m:10.35", "pcbway-board-thickness:1.6"])
    expect(s.mm).toBeCloseTo(iso2768m(10.35).tolMm + 0.16, 9)
    expect(s.contributors[0]?.name).toBe("iso2768m:10.35")
  })

  test("an unknown tolerance name is refused, never treated as missing or zero", () => {
    expect(() => stack(["tayda-drill-postion-face"])).toThrow(/no tolerance named/)
  })

  test("missingReason gives the reason for a missing tolerance and refuses one that is not missing", () => {
    expect(missingReason("tayda-drill-diameter")).toContain("powder-coat")
    expect(() => missingReason("pcbway-hole-position")).toThrow(/not missing/)
  })

  test("the pot's M7x0.75 6g bushing limits are entered as missing (ISO 965 is not publicly readable)", () => {
    expect(stack(["alpha-rv16af41-15r1-bushing-thread"]).missing).toEqual(["alpha-rv16af41-15r1-bushing-thread"])
  })
})
