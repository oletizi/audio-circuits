import { describe, expect, test } from "bun:test"
import { defaultFootprintDir, defaultKicadCli } from "../../lib/kicad/install.ts"
import { footprintPadKinds, isThroughHole } from "../../lib/kicad/footprint-pads.ts"

// Negative-control ids are joined in code so the footprint-name sweep (footprint-sweep.ts) does not read them as claims of a real footprint.
const dir = defaultFootprintDir(defaultKicadCli())
const AXIAL = "Resistor_THT:R_Axial_DIN0207_L6.3mm_D2.5mm_P7.62mm_Horizontal"
const TSSOP = "Package_SO:TSSOP-28_4.4x9.7mm_P0.65mm"

describe("footprintPadKinds", () => {
  test("an axial resistor is two through-hole pads", () => {
    expect(footprintPadKinds(AXIAL, dir)).toEqual({ tht: 2, smd: 0 })
    expect(isThroughHole(AXIAL, dir)).toBe(true)
  })
  test("a TSSOP-28 is 28 smd pads", () => {
    expect(footprintPadKinds(TSSOP, dir)).toEqual({ tht: 0, smd: 28 })
    expect(isThroughHole(TSSOP, dir)).toBe(false)
  })
  test("an unknown library throws naming it", () => {
    expect(() => footprintPadKinds(["No_Such_Lib", "X"].join(":"), dir)).toThrow(/No_Such_Lib/)
  })
  test("an unknown footprint throws naming it", () => {
    expect(() => footprintPadKinds(["Package_SO", "No_Such_Footprint"].join(":"), dir)).toThrow(/No_Such_Footprint/)
  })
  test("an id without a library separator throws", () => {
    expect(() => footprintPadKinds("nolibrary", dir)).toThrow(/Library:Name/)
  })
})
