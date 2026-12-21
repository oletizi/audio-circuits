import { describe, expect, test } from "bun:test"
import { readFileSync } from "node:fs"
import { parseTaydaTemplate } from "../../tools/cad/template.ts"

describe("Tayda template parser", () => {
  test("parses the SoundSketch template into 18 holes", () => {
    const holes = parseTaydaTemplate(readFileSync("docs/soundsketch/drill/tayda-125B-soundsketch.txt", "utf8"))
    expect(holes.length).toBe(18)
    const count = (s: string) => holes.filter((h) => h.side === s).length
    expect([count("A"), count("B"), count("C"), count("E")]).toEqual([13, 1, 2, 2])
    expect(holes[0]).toEqual({ line: 1, side: "A", dia: 8, x: -21.438, y: 9.378 })
  })

  test("refuses a malformed line with its line number", () => {
    expect(() => parseTaydaTemplate("A\t8.0\t1\t2\nA\t8.0\t1")).toThrow(/line 2/)
    expect(() => parseTaydaTemplate("Z\t8.0\t1\t2")).toThrow(/line 1.*side "Z"/)
    expect(() => parseTaydaTemplate("A\t8.0\t1\t2\nA\t8.0\t1\t2\nA\tx\t1\t2")).toThrow(/line 3.*diameter "x"/)
  })
})
