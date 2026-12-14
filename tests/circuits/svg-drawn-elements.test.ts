/**
 * The drawn-element comparison `./drafted-render-binding.test.ts` relies on, held to what it claims to
 * ignore and what it claims to see (`./svg-drawn-elements.ts`).
 */
import { expect, test } from "bun:test"
import { drawnDifferences, drawnElements, withoutTitleAndStamp } from "./svg-drawn-elements.ts"

const STAMP = (version: string): string =>
  `<text x="1" y="2" opacity="0">KiCad E.D.A. ${version}</text>\n<g class="stroked-text"><desc>KiCad E.D.A. ${version}</desc>\n<path d="M1 2\nL3 4\n" />\n</g>`

function page(body: string, version = "10.0.5", time = "2026-12-01T10:00:00"): string {
  return `<?xml version="1.0"?>\n<svg><title>SVG Image created as x.svg date ${time} </title>\n${body}\n${STAMP(version)}\n</svg>`
}

const drawn = (svg: string): ReadonlyMap<string, number> => drawnElements(withoutTitleAndStamp(svg, "t"))
const diff = (a: string, b: string): string[] => drawnDifferences(drawn(a), drawn(b))

const WIRE = '<path style="fill:none; stroke:#008400; stroke-width:0.15" d="M 1,1 5,1 " />'
const BUS = '<path style="fill:none; stroke:#0000C8; stroke-width:0.30" d="M 3,0 3,4 " />'

test("the same elements in another order, another export time and another renderer version draw the same", () => {
  expect(diff(page(WIRE + BUS), page(BUS + WIRE, "10.0.9", "2026-12-14T09:00:00"))).toEqual([])
})

test("an element moved into another group draws the same when its effective style is the same", () => {
  const grouped = '<g style="fill:none; stroke:#008400; stroke-width:0.15">\n<path d="M 1,1 5,1 " />\n</g>'
  const flat = '<path style="fill:none; stroke:#008400; stroke-width:0.15" d="M 1,1 5,1 " />'
  expect(diff(page(grouped), page(flat))).toEqual([])
})

test("a fill-opacity inherited onto an unfilled path draws nothing; onto a filled one it does", () => {
  const plain = '<path style="fill:none; stroke:#840000" d="M 1,1 5,1 " />'
  const inherited = `<g style="fill:#14823C; fill-opacity:0.08; stroke:none;">\n${plain}\n</g>`
  expect(diff(page(plain), page(inherited))).toEqual([])
  const filled = '<path style="fill:#840000; stroke:none" d="M 1,1 5,1 5,5 Z" />'
  expect(diff(page(filled), page(`<g style="fill-opacity:0.08">\n${filled}\n</g>`))).not.toEqual([])
})

test("a moved coordinate, a changed character and a changed colour are each seen", () => {
  const label = '<text x="10" y="10" style="fill:#000000">R4</text>'
  expect(diff(page(WIRE + label), page(WIRE.replace("5,1", "5,2") + label))).not.toEqual([])
  expect(diff(page(WIRE + label), page(WIRE + label.replace("R4", "R5")))).not.toEqual([])
  expect(diff(page(WIRE), page(WIRE.replace("#008400", "#008401")))).not.toEqual([])
})

test("an element drawn twice is not the same as drawn once", () => {
  expect(diff(page(WIRE), page(WIRE + WIRE))).not.toEqual([])
})

test("a page with no version stamp, or two, is refused rather than compared", () => {
  expect(() => drawn(page(WIRE).replace(STAMP("10.0.5"), ""))).toThrow(/exactly one/)
  expect(() => drawn(page(WIRE + STAMP("10.0.5")))).toThrow(/exactly one/)
})

test("a version stamp holding anything but stroke paths is refused", () => {
  const hiding = page(WIRE).replace('<path d="M1 2\nL3 4\n" />', '<path d="M1 2\nL3 4\n" />\n<text>R9</text>')
  expect(() => drawn(hiding)).toThrow(/more than stroke paths/)
})
