import { describe, expect, test } from "bun:test"
import { circuit } from "../../lib/model/index.ts"
import { withFootprints } from "../../circuits/h7-seed-prototype/footprints.ts"

const AXIAL = "Resistor_THT:R_Axial_DIN0207_L6.3mm_D2.5mm_P7.62mm_Horizontal"

function two() {
  return circuit()
    .resistor("r_one", "10k", { a: "N1", b: "GND" })
    .resistor("r_two", "1k", { a: "N1", b: "N2" })
    .port("n2", "N2")
    .port("gnd", "GND")
    .done()
}

describe("withFootprints", () => {
  test("sets part.footprint on every mapped component and leaves the input alone", () => {
    const src = two()
    const out = withFootprints(src, { r_one: AXIAL, r_two: AXIAL })
    expect(out.components.map((c) => c.part?.footprint)).toEqual([AXIAL, AXIAL])
    expect(src.components.map((c) => c.part?.footprint)).toEqual([undefined, undefined])
  })
  test("throws on an id the network does not hold", () => {
    expect(() => withFootprints(two(), { r_one: AXIAL, r_two: AXIAL, ghost: AXIAL })).toThrow(/ghost/)
  })
  test("throws on a component left unmapped", () => {
    expect(() => withFootprints(two(), { r_one: AXIAL })).toThrow(/r_two/)
  })
})
