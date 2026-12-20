import { describe, expect, test } from "bun:test"
import { build, orderQty, parseCsv } from "../../tools/soundsketch/bom.ts"

describe("soundsketch order files", () => {
  test("csv reader keeps quoted commas", () => {
    expect(parseCsv('a,b\n"x,y","say ""hi"""\n')).toEqual([{ a: "x,y", b: 'say "hi"' }])
  })

  test("passives round up to 10s; others scale and keep the single-pedal spares", () => {
    expect(orderQty("R1,R2", 11, 25, 5)).toBe(60)
    expect(orderQty("C9,C10", 2, 10, 5)).toBe(10)
    expect(orderQty("D1", 1, 3, 1)).toBe(3)
    expect(orderQty("D1", 1, 3, 5)).toBe(5)
  })

  test("every electronic line reaches Digi-Key and Mouser; Tayda gets only SKU rows", () => {
    const f = build(5)
    const rows = (s: string) => s.trim().split("\n").length - 1
    expect(rows(f.digikey)).toBe(23)
    expect(rows(f.mouser)).toBe(23)
    for (const line of f.tayda.trim().split("\n").slice(1)) expect(line).toMatch(/^A-\d+,\d+,/)
  })
})
