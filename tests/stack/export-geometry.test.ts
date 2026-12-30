/**
 * The two export readers (plan 3 Task 6) on synthetic input: a circle drawn as four cubic curves, straight segments, the
 * pt-to-mm scale, words grouped by baseline, and the DXF's y-up frame and its unexpected entities.
 */
import { describe, expect, test } from "bun:test"
import { parseDxf } from "../../tools/stack/dxf-geometry.ts"
import { MM_PER_PT, pathsFromSvg, textsFromBbox } from "../../tools/stack/pdf-geometry.ts"

const K = 0.5523
const circlePath = (cx: number, cy: number, r: number): string =>
  `M ${cx + r} ${cy} C ${cx + r} ${cy + K * r} ${cx + K * r} ${cy + r} ${cx} ${cy + r} C ${cx - K * r} ${cy + r} ${cx - r} ${cy + K * r} ${cx - r} ${cy} ` +
  `C ${cx - r} ${cy - K * r} ${cx - K * r} ${cy - r} ${cx} ${cy - r} C ${cx + K * r} ${cy - r} ${cx + r} ${cy - K * r} ${cx + r} ${cy}`

describe("the PDF reader", () => {
  const svg = `<svg width="612pt" height="792pt"><defs><g><path d="M 0 0 L 9 9"/></g></defs>` +
    `<path d="${circlePath(72, 72, 36)}" transform="matrix(1, 0, 0, 1, 0, 0)"/>` +
    `<path d="M 0 0 L 72 0 L 72 72" transform="matrix(1, 0, 0, -1, 0, 792)"/></svg>`
  const g = pathsFromSvg(svg)

  test("reads a four-curve closed path as a circle, in mm, and skips glyph definitions", () => {
    expect(g.circles).toHaveLength(1)
    expect(g.circles[0]?.c.x).toBeCloseTo(25.4, 6)
    expect(g.circles[0]?.d).toBeCloseTo(25.4, 6)
    expect(g.page.width).toBeCloseTo(215.9, 6)
  })

  test("reads straight pieces through the path's transform", () => {
    expect(g.segments).toHaveLength(2)
    expect(g.segments[0]?.a.y).toBeCloseTo(792 * MM_PER_PT, 6)
    expect(g.segments[1]?.b.y).toBeCloseTo((792 - 72) * MM_PER_PT, 6)
  })

  test("groups words on one baseline that sit close, and keeps distant ones apart", () => {
    const w = (x0: number, x1: number, t: string): string => `<word xMin="${x0}" yMin="100" xMax="${x1}" yMax="105">${t}</word>`
    const t = textsFromBbox([w(10, 20, "POT"), w(22, 30, "9.5"), w(100, 110, "BTN")].join("\n"))
    expect(t.map((x) => x.text)).toEqual(["POT 9.5", "BTN"])
  })
})

describe("the DXF reader", () => {
  test("negates y into the page frame and keeps an unexpected entity visible", () => {
    const text = ["0", "SECTION", "2", "ENTITIES", "0", "LINE", "8", "NOTES", "10", "1", "20", "-2", "11", "3", "21", "-4", "0", "TEXT", "8", "NOTES", "0", "ENDSEC", "0", "EOF"].join("\n")
    expect(parseDxf(text)).toEqual([
      { kind: "LINE", layer: "NOTES", a: { x: 1, y: 2 }, b: { x: 3, y: 4 } },
      { kind: "OTHER", layer: "NOTES", type: "TEXT" },
    ])
  })

  test("refuses a file with no ENTITIES section", () => {
    expect(() => parseDxf("0\nEOF\n")).toThrow(/no ENTITIES/)
  })
})
