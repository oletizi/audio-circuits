import { describe, expect, test } from "bun:test"
import { iso2768m } from "../../tools/cad/iso2768.ts"

describe("iso2768m", () => {
  test.each([
    [0, 0.1], [0.4, 0.1], [0.5, 0.1], [3, 0.1], [3.1, 0.1], [6, 0.1],
    [6.1, 0.2], [11.6, 0.2], [30, 0.2], [30.1, 0.3], [120, 0.3], [120.1, 0.5], [400, 0.5],
  ])("nominal %p mm gives +/-%p mm", (nominal, tol) => {
    expect(iso2768m(nominal).tolMm).toBe(tol)
  })

  test("the source is cited", () => {
    expect(iso2768m(10).cite).toBe("ISO 2768-1:1989 Table 1, class m")
  })

  test("a nominal beyond the table is refused, not extrapolated", () => {
    expect(() => iso2768m(401)).toThrow(/400/)
  })
})
