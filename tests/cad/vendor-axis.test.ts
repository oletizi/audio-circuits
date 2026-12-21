import { describe, expect, test } from "bun:test"
import { measureAxis } from "../../tools/cad/axis.ts"
import { iso2768m } from "../../tools/cad/iso2768.ts"
import { loadVendorManifest, vendorModelPath } from "../../tools/cad/vendor.ts"

const T = 600_000

function datum(name: string, datums: readonly { name: string; mm: number }[]): number {
  const d = datums.find((x) => x.name === name)
  if (d === undefined) throw new Error(`neutrik-nmj6hcd2 has no datum "${name}"; record it in cad/models/vendor.json`)
  return d.mm
}

describe("the NMJ6HCD2 plug axis, measured from Neutrik's STEP", () => {
  const e = loadVendorManifest().find((m) => m.name === "neutrik-nmj6hcd2")
  if (e === undefined) throw new Error("neutrik-nmj6hcd2 is not in cad/models/vendor.json")

  test("the bore's height above the feet agrees with axis_height within ISO 2768-m", () => {
    const m = measureAxis(vendorModelPath(e.name), e.transform)
    const nominal = datum("axis_height", e.datums)
    expect(Math.abs(m.axisHeight - nominal)).toBeLessThanOrEqual(iso2768m(nominal).tolMm)
  }, T)

  test("overall_height and top_to_axis agree with the model's top and the bore", () => {
    const m = measureAxis(vendorModelPath(e.name), e.transform)
    const overall = datum("overall_height", e.datums)
    const topToAxis = datum("top_to_axis", e.datums)
    expect(Math.abs(m.topHeight - overall)).toBeLessThanOrEqual(iso2768m(overall).tolMm)
    expect(Math.abs(m.topHeight - m.axisHeight - topToAxis)).toBeLessThanOrEqual(iso2768m(topToAxis).tolMm)
    expect(Math.abs(overall - datum("axis_height", e.datums) - topToAxis)).toBeLessThan(0.01)
  }, T)
})
