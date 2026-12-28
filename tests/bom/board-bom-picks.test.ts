/**
 * bom.json's recorded picks (plan Task 11): a line's pick is `{ part, site, by: "rule", selected }` or
 * `{ part, site, by: "pin", why }`; an extra may carry a `requirement` and is then picked like a line; a
 * top-level `liveCheck` is written only by select. The old string form is refused, naming make select.
 */
import { test, expect } from "bun:test"
import { parseBoardBom, parseBoardBomForSelect } from "../../tools/bom/board-bom.ts"

const FILE = "boards/demo/bom.json"
const PURCHASING = { mode: "prototype", shrinkage: 0.1, stockQuantity: 100, maxStockUnitPrice: 1, maxStockOverage: 10 }
const RULE = { part: "r-100k", site: "Mouser", by: "rule", selected: "2026-12-27" } as const
const PIN = { part: "r-100k-vishay", site: "Digi-Key", by: "pin", why: "the owner holds a reel of these" } as const
const SOCKET = {
  part: "socket-dip8", site: "Mouser", selected: "2026-12-27", quantity: 2, why: "under U1 and U2",
  requirement: { kind: "accessory", specs: { pins: 8, rowSpacingMm: 7.62, pitchMm: 2.54 }, why: "a DIP-8 socket" },
} as const

function bom(fields: Record<string, unknown>): Record<string, unknown> {
  return { purchasing: PURCHASING, lines: {}, extras: [], ...fields }
}

test("a rule pick and a pin parse with their site", () => {
  const parsed = parseBoardBom(bom({ lines: { a: RULE, b: PIN } }), FILE)
  expect(parsed.lines).toEqual({ a: RULE, b: PIN })
})

test("the old string form of a line is refused, naming make select", () => {
  expect(() => parseBoardBom(bom({ lines: { "resistor 100K": "r-100k" } }), FILE))
    .toThrow(/boards\/demo\/bom\.json: lines\["resistor 100K"\] is the old string form[\s\S]*make select/)
})

test("a pick missing its site, a rule pick missing its date, a pin missing its why, and an unknown by refuse", () => {
  expect(() => parseBoardBom(bom({ lines: { a: { ...RULE, site: undefined } } }), FILE)).toThrow(/lines\["a"\]\.site/)
  expect(() => parseBoardBom(bom({ lines: { a: { ...RULE, selected: "27 Dec" } } }), FILE)).toThrow(/lines\["a"\]\.selected/)
  expect(() => parseBoardBom(bom({ lines: { a: { ...PIN, why: " " } } }), FILE)).toThrow(/lines\["a"\]\.why/)
  expect(() => parseBoardBom(bom({ lines: { a: { ...RULE, by: "hand" } } }), FILE)).toThrow(/"rule" or "pin"/)
  expect(() => parseBoardBom(bom({ lines: { a: { ...RULE, why: "x" } } }), FILE)).toThrow(/lines\["a"\]\.why/)
})

test("an extra with a requirement parses with its pick, and one without keeps its fixed part", () => {
  const knob = { part: "knob", site: "Mouser", selected: "2026-12-27", quantity: 3, why: "one per pot" }
  const parsed = parseBoardBom(bom({ extras: [SOCKET, knob] }), FILE)
  expect(parsed.extras).toEqual([
    { ...SOCKET, spares: true },
    { ...knob, spares: true },
  ])
})

test("an extra with no site or date is refused under make bom, naming make select", () => {
  expect(() => parseBoardBom(bom({ extras: [{ part: "knob", quantity: 1, why: "w" }] }), FILE))
    .toThrow(/extras\[0\] has no site[\s\S]*make select/)
})

test("an extra requirement refuses an unknown kind, an unknown or array spec field, and an empty spec list", () => {
  const withRequirement = (requirement: unknown): Record<string, unknown> => bom({ extras: [{ ...SOCKET, requirement }] })
  expect(() => parseBoardBom(withRequirement({ ...SOCKET.requirement, kind: "gizmo" }), FILE)).toThrow(/requirement\.kind/)
  expect(() => parseBoardBom(withRequirement({ ...SOCKET.requirement, specs: { pinz: 8 } }), FILE)).toThrow(/"pinz"/)
  expect(() => parseBoardBom(withRequirement({ ...SOCKET.requirement, specs: { pinout: ["a"] } }), FILE)).toThrow(/"pinout"/)
  expect(() => parseBoardBom(withRequirement({ ...SOCKET.requirement, specs: {} }), FILE)).toThrow(/requires nothing/)
  expect(() => parseBoardBom(withRequirement({ ...SOCKET.requirement, why: "" }), FILE)).toThrow(/requirement\.why/)
})

test("liveCheck is optional, and when present carries a date and the sites checked", () => {
  expect(parseBoardBom(bom({}), FILE).liveCheck).toBeUndefined()
  const parsed = parseBoardBom(bom({ liveCheck: { date: "2026-12-27", sites: ["Mouser"] } }), FILE)
  expect(parsed.liveCheck).toEqual({ date: "2026-12-27", sites: ["Mouser"] })
  expect(() => parseBoardBom(bom({ liveCheck: { date: "2026-12-27", sites: [] } }), FILE)).toThrow(/liveCheck\.sites/)
})

test("for select: old string lines and rule picks are dropped, pins kept, unselected extras read", () => {
  const draft = parseBoardBomForSelect(bom({
    lines: { old: "r-100k", a: RULE, b: PIN },
    extras: [{ quantity: 2, why: "under U1 and U2", requirement: SOCKET.requirement }, { part: "knob", quantity: 3, why: "w" }],
  }), FILE)
  expect(draft.pins).toEqual({ b: PIN })
  expect(draft.extras).toEqual([
    { quantity: 2, why: "under U1 and U2", spares: true, requirement: SOCKET.requirement },
    { part: "knob", quantity: 3, why: "w", spares: true },
  ])
})

test("for select: an extra with neither a part nor a requirement refuses", () => {
  expect(() => parseBoardBomForSelect(bom({ extras: [{ quantity: 1, why: "w" }] }), FILE)).toThrow(/extras\[0\]\.part/)
})
