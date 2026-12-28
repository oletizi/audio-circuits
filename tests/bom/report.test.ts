import { test, expect } from "bun:test"
import { compareBom, isComplete, reportText, type BomReport } from "../../tools/bom/report.ts"
import { pickedOrder } from "../../tools/bom/picked.ts"
import type { RequiredLine } from "../../tools/bom/types.ts"
import type { BoardBom, Extra, Pick } from "../../tools/bom/board-bom.ts"
import type { CatalogEntry, Source } from "../../tools/bom/catalog.ts"

// Every price in this file is invented for the tests.

const TODAY = "2026-09-30"
const STALE_DAYS = 45
const ACTIVE = { lifecycle: "active", stocking: "normally-stocked", seen: "2026-09-01", text: "Active" } as const

function line(overrides: Partial<RequiredLine> = {}): RequiredLine {
  return {
    key: "resistor 100k 0207",
    placement: "on-board",
    designators: ["R2"],
    quantity: 1,
    kind: "resistor",
    ohms: 100_000,
    physical: { kind: "axial-resistor", body: "0207", leadSpacingMm: 10.16 },
    minWatts: 0.25,
    componentIds: ["r2"],
    requirement: { kind: "role", role: "control", constraints: [], why: "test" },
    ...overrides,
  }
}

function source(overrides: Partial<Source> = {}): Source {
  return {
    supplier: "Mouser",
    url: "https://mouser.com/x",
    currency: "USD",
    breaks: [{ quantity: 1, unitPrice: 0.1 }],
    checked: "2026-09-01",
    use: "standard",
    status: ACTIVE,
    ...overrides,
  }
}

const SPECS = { ohms: 100_000, watts: 0.25, package: "0207", leadSpacingMm: 10.16, tolerancePercent: 1 } as const

function entry(overrides: Partial<CatalogEntry> = {}): CatalogEntry {
  return {
    id: "r_100k_0207",
    kind: "resistor",
    description: "100k resistor",
    specs: SPECS,
    parameters: {}, evidence: [],
    why: "test fixture",
    stock: false,
    sources: [source()],
    ...overrides,
  }
}

function rule(part: string, site = "Mouser"): Pick {
  return { part, site, by: "rule", selected: TODAY }
}

function bom(overrides: Partial<BoardBom> = {}): BoardBom {
  return {
    purchasing: { mode: "prototype", shrinkage: 0.1, stockQuantity: 100, maxStockUnitPrice: 1, maxStockOverage: 10 },
    lines: { "resistor 100k 0207": rule("r_100k_0207") },
    extras: [],
    excluded: [],
    allowances: {},
    ...overrides,
  }
}

function compare(lines: readonly RequiredLine[], board: BoardBom, catalog: ReadonlyMap<string, CatalogEntry>): BomReport {
  const order = pickedOrder([{ board: "b", lines, bom: board, catalog }], board.purchasing, 1)
  return compareBom(lines, board, catalog, {
    today: TODAY, staleDays: STALE_DAYS, bulkDecisions: order.cost.plan.decisions, exists: () => false, heightMaxMm: undefined,
  })
}

const EMPTY = { unchosen: [], removed: [], unmet: [], unmetExtras: [], unknownParts: [], stalePrices: [], bulkDropped: [] }

test("a complete, well-fitting board reports nothing and isComplete is true", () => {
  const report = compare([line()], bom(), new Map([["r_100k_0207", entry()]]))
  expect(report).toEqual(EMPTY)
  expect(isComplete(report)).toBe(true)
})

test("unchosen: a line with no pick, named with make select", () => {
  const report = compare([line()], bom({ lines: {} }), new Map())
  expect(report.unchosen).toEqual([line()])
  expect(isComplete(report)).toBe(false)
  expect(reportText(report)).toContain("1 line(s) with no part picked - run make select")
})

test("unchosen: ordered by kind then numeric value, not the key's text (47k before 100k)", () => {
  const oneHundredK = line()
  const fortySevenK = line({ key: "resistor 47k 0207", designators: ["R7"], ohms: 47_000 })
  const report = compare([oneHundredK, fortySevenK], bom({ lines: {} }), new Map())
  expect(report.unchosen).toEqual([fortySevenK, oneHundredK])
})

test("unmet: ordered by kind then numeric value, not the key's text (47k before 100k)", () => {
  const wrong = { ...SPECS, ohms: 1 }
  const catalog = new Map([
    ["r_100k_0207", entry({ specs: wrong })],
    ["r_47k_0207", entry({ id: "r_47k_0207", specs: wrong })],
  ])
  const fortySevenK = line({ key: "resistor 47k 0207", designators: ["R7"], ohms: 47_000 })
  const board = bom({ lines: { "resistor 100k 0207": rule("r_100k_0207"), "resistor 47k 0207": rule("r_47k_0207") } })
  const report = compare([line(), fortySevenK], board, catalog)
  expect(report.unmet.map((item) => item.line.key)).toEqual(["resistor 47k 0207", "resistor 100k 0207"])
})

test("removed: a bom.json key the circuit no longer has", () => {
  const board = bom({ lines: { "resistor 100k 0207": rule("r_100k_0207"), "resistor 47k 0207": rule("r_47k_0207") } })
  const report = compare([line()], board, new Map([["r_100k_0207", entry()]]))
  expect(report.removed).toEqual(["resistor 47k 0207"])
  expect(isComplete(report)).toBe(false)
})

test("unmet: a pick that no longer fits its line, naming the field", () => {
  const report = compare([line()], bom(), new Map([["r_100k_0207", entry({ specs: { ...SPECS, ohms: 47_000 } })]]))
  expect(report.unmet).toHaveLength(1)
  expect(report.unmet[0]?.part).toBe("r_100k_0207")
  expect(report.unmet[0]?.misfits).toContainEqual({ field: "ohms", needed: "100000", found: "47000" })
  expect(isComplete(report)).toBe(false)
})

test("unmet: a pick that fits but whose site's status no longer qualifies, naming the status", () => {
  const status = { lifecycle: "active", stocking: "non-stocked", seen: "2026-09-02", text: "Non-Stocked" } as const
  const report = compare([line()], bom(), new Map([["r_100k_0207", entry({ sources: [source({ status })] })]]))
  expect(report.unmet[0]?.misfits[0]?.field).toBe("status at Mouser")
  expect(report.unmet[0]?.misfits[0]?.found).toContain("active/non-stocked")
})

test("unmet: a pin carries its why into the report", () => {
  const pin: Pick = { part: "r_100k_0207", site: "Mouser", by: "pin", why: "matched pair on the bench" }
  const report = compare([line()], bom({ lines: { "resistor 100k 0207": pin } }), new Map([["r_100k_0207", entry({ specs: { ...SPECS, tolerancePercent: 10 } })]]))
  expect(report.unmet[0]?.pin).toBe("matched pair on the bench")
  expect(reportText(report)).toContain("pinned because: matched pair on the bench")
})

test("unknownParts: a catalog id named in lines or extras that does not exist", () => {
  const extra: Extra = { part: "missing_extra", site: "Mouser", selected: TODAY, quantity: 1, why: "test", spares: true }
  const report = compare([line()], bom({ extras: [extra] }), new Map())
  expect([...report.unknownParts].sort()).toEqual(["missing_extra", "r_100k_0207"])
  expect(isComplete(report)).toBe(false)
})

test("unmetExtras: an extra whose part no longer meets its requirement", () => {
  const socket = entry({ id: "socket", kind: "accessory", specs: { pins: 8, pitchMm: 2.54 } })
  const extra: Extra = {
    part: "socket", site: "Mouser", selected: TODAY, quantity: 1, why: "under U1", spares: true,
    requirement: { kind: "accessory", specs: { pins: 8, rowSpacingMm: 7.62 }, why: "a DIP-8 socket" },
  }
  const report = compare([line()], bom({ extras: [extra] }), new Map([["r_100k_0207", entry()], ["socket", socket]]))
  expect(report.unmetExtras).toEqual([{
    index: 0, why: "under U1", part: "socket", site: "Mouser",
    misfits: [{ field: "rowSpacingMm", needed: "7.62", found: "unstated" }],
  }])
  expect(isComplete(report)).toBe(false)
})

test("stalePrices: the picked site's source checked more than staleDays before today", () => {
  const catalog = new Map([["r_100k_0207", entry({ sources: [source({ checked: "2026-01-01" })] })]])
  const report = compare([line()], bom(), catalog)
  expect(report.stalePrices).toEqual([{ part: "r_100k_0207", supplier: "Mouser", checked: "2026-01-01" }])
  // Staleness alone does not affect completeness.
  expect(isComplete(report)).toBe(true)
})

test("stalePrices: exactly staleDays old is not stale; one day older is", () => {
  const okCatalog = new Map([["r_100k_0207", entry({ sources: [source({ checked: "2026-08-16" })] })]])
  expect(compare([line()], bom(), okCatalog).stalePrices).toEqual([])
  const staleCatalog = new Map([["r_100k_0207", entry({ sources: [source({ checked: "2026-08-15" })] })]])
  expect(compare([line()], bom(), staleCatalog).stalePrices).toHaveLength(1)
})

test("bulkDropped: a bulk buy over the unit-price cap is reported as information, and the list is still complete", () => {
  const catalog = new Map([["r_100k_0207", entry({
    stock: true,
    sources: [source({ breaks: [{ quantity: 1, unitPrice: 0.29 }, { quantity: 250, unitPrice: 0.271 }] })],
  })]])
  const board = bom({
    purchasing: { mode: "prototype", shrinkage: 0.1, stockQuantity: 100, maxStockUnitPrice: 0.15, maxStockOverage: 0.5 },
  })
  const report = compare([line()], board, catalog)
  expect(report.bulkDropped.map((d) => [d.part, d.supplier, d.outcome])).toEqual([
    ["r_100k_0207@Mouser", "Mouser", "over-unit-price"],
  ])
  expect(isComplete(report)).toBe(true)
  const text = reportText(report)
  expect(text).toContain("The parts list matches the circuit")
  expect(text).toContain("1 bulk buy(s) not taken (information only")
  expect(text).toContain(
    "b: R2 (r_100k_0207@Mouser) at Mouser: not 250 - its unit price 0.271 USD is over the 0.15 USD bulk cap; buying 2",
  )
})

test("bulkDropped: a bulk buy taken is not reported", () => {
  const catalog = new Map([["r_100k_0207", entry({
    stock: true,
    sources: [source({ breaks: [{ quantity: 1, unitPrice: 0.1 }, { quantity: 100, unitPrice: 0.03 }] })],
  })]])
  // Covered 2 @ 0.10 = 0.20; bulk 100 @ 0.03 = 3.00 adds 2.80, within 20 x 0.20 = 4.00.
  const board = bom({
    purchasing: { mode: "prototype", shrinkage: 0.1, stockQuantity: 100, maxStockUnitPrice: 0.15, maxStockOverage: 20 },
  })
  const report = compare([line()], board, catalog)
  expect(report.bulkDropped).toEqual([])
  expect(reportText(report)).not.toContain("bulk")
})

test("an excluded line is complete, not unchosen and not bought", () => {
  const catalog = new Map([["r_100k_0207", entry()]])
  const hdr = line({ key: "connector hdr", designators: ["J1"], quantity: 1, kind: "connector" })
  const board = bom({ excluded: [{ line: "connector hdr", why: "owner buys the headers" }] })
  const report = compare([line(), hdr], board, catalog)
  expect(report.unchosen).toEqual([])
  expect(report.removed).toEqual([])
  expect(isComplete(report)).toBe(true)
  const order = pickedOrder([{ board: "b", lines: [line(), hdr], bom: board, catalog }], board.purchasing, 1)
  expect(order.lines.map((item) => item.id)).toEqual(["b|resistor 100k 0207"])
})

test("an exclusion for a line the circuit no longer has is reported", () => {
  const board = bom({ excluded: [{ line: "connector gone", why: "owner buys the headers" }] })
  const report = compare([line()], board, new Map([["r_100k_0207", entry()]]))
  expect(report.removed).toEqual(["connector gone"])
  expect(isComplete(report)).toBe(false)
  expect(reportText(report)).toContain("connector gone")
})
