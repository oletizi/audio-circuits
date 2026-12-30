/**
 * Tests for the two fit rulings of Task 7 of the plan "Parts lists for every board":
 * a lead spacing within LEAD_SPACING_TOLERANCE_MM of the footprint's pitch is the same
 * hole pattern (tools/bom/fit.ts), and a body larger than the footprint's D fits only
 * under a measured per-line allowance in bom.json (tools/bom/board-bom.ts parses it,
 * tools/bom/report.ts applies and validates it, both BOM.md renderers show it).
 */
import { test, expect } from "bun:test"
import { misfits, LEAD_SPACING_TOLERANCE_MM } from "../../tools/bom/fit.ts"
import { compareBom, isComplete, type BomReport } from "../../tools/bom/report.ts"
import { pickedOrder } from "../../tools/bom/picked.ts"
import { renderBomMarkdown } from "../../tools/bom/render.ts"
import { renderSetMarkdown } from "../../tools/bom/render-set.ts"
import { orderSiteNotes } from "../../tools/bom/render-selection.ts"
import { COMPLETE } from "../../tools/bom/upload.ts"
import type { RequiredLine } from "../../tools/bom/types.ts"
import type { BoardBom } from "../../tools/bom/board-bom.ts"
import type { BomSet } from "../../tools/bom/set.ts"
import type { CatalogEntry, Specs } from "../../tools/bom/catalog.ts"

const KEY = "capacitor 100pF C_Disc_D5.0mm_W2.5mm_P2.50mm"
const PART = "ceramic-100pf"
const ALLOWANCE = { diameterMm: 5.6, why: "5.6 mm measured between C3 and its neighbours on board.kicad_pcb" }

// Every price in this file is invented for the tests.

const ROLE = { kind: "role", role: "supply", constraints: [], why: "test" } as const

const DISC_LINE: RequiredLine = {
  componentIds: ["c3"], requirement: ROLE,
  key: KEY,
  placement: "on-board",
  designators: ["C3"],
  quantity: 1,
  kind: "capacitor",
  farads: 1e-10,
  physical: { kind: "disc-capacitor", maxDiameterMm: 5.0, leadSpacingMm: 2.5, mounting: "upright" },
  minVolts: 16,
}

const RESISTOR_LINE: RequiredLine = {
  componentIds: ["r1"], requirement: ROLE,
  key: "resistor 100k 0207",
  placement: "on-board",
  designators: ["R1"],
  quantity: 1,
  kind: "resistor",
  ohms: 100_000,
  physical: { kind: "axial-resistor", body: "0207", leadSpacingMm: 10.16 },
  minWatts: 0.25,
}

function disc(specs: Partial<Specs> = {}): CatalogEntry {
  return {
    id: PART,
    kind: "capacitor",
    description: "100pF C0G radial ceramic",
    specs: {
      farads: 1e-10, volts: 100, diameterMm: 5.0, leadSpacingMm: 2.5, polarised: false, dielectric: "C0G",
      tolerancePercent: 5, ...specs,
    },
    parameters: {}, evidence: [],
    why: "test fixture",
    stock: false,
    sources: [{
      supplier: "Mouser", url: "https://mouser.com/x", currency: "USD",
      breaks: [{ quantity: 1, unitPrice: 0.3 }], checked: "2026-12-20", use: "standard",
      status: { lifecycle: "active", stocking: "normally-stocked", seen: "2026-12-20", text: "Active" },
    }],
  }
}

function bom(overrides: Partial<BoardBom> = {}): BoardBom {
  return {
    purchasing: { mode: "prototype", shrinkage: 0.1, stockQuantity: 100, maxStockUnitPrice: 0.15, maxStockOverage: 0.5 },
    lines: { [KEY]: { part: PART, site: "Mouser", by: "rule", selected: "2026-12-25" } },
    extras: [],
    excluded: [],
    allowances: {},
    ...overrides,
  }
}

function orderOf(lines: readonly RequiredLine[], board: BoardBom, catalog: ReadonlyMap<string, CatalogEntry>) {
  return pickedOrder([{ board: "b", lines, bom: board, catalog }], board.purchasing, 1)
}

function compare(lines: readonly RequiredLine[], board: BoardBom, catalog: ReadonlyMap<string, CatalogEntry>): BomReport {
  return compareBom(lines, board, catalog, {
    today: "2026-12-25", staleDays: 45, bulkDecisions: orderOf(lines, board, catalog).cost.plan.decisions, exists: () => false, heightMaxMm: undefined,
  })
}

type RenderInput = Omit<Parameters<typeof renderBomMarkdown>[0], "order" | "selection" | "boundDeclared">

function render(input: RenderInput): string {
  const order = orderOf(input.lines, input.bom, input.catalog)
  return renderBomMarkdown({
    ...input, order, boundDeclared: false,
    selection: {
      liveCheck: undefined, orderSite: orderSiteNotes({
        order, offline: { ok: false, reason: "invented fixture: not searched" },
        boards: [{ board: input.boardName, lines: input.lines, bom: input.bom, catalog: input.catalog }], purchasing: input.bom.purchasing, sets: 1,
      }), flags: [],
      operating: [{ board: input.boardName, operating: { ambientC: { min: 0, max: 40 }, statement: "invented fixture conditions" } }],
    },
  })
}

type Member = Parameters<typeof renderSetMarkdown>[2][number]

function renderSet(name: string, set: BomSet, members: readonly Member[]): string {
  const order = pickedOrder(members.map((member) => ({ board: member.name, lines: member.lines, bom: member.bom, catalog: member.catalog })), set.purchasing, set.sets)
  return renderSetMarkdown(name, set, members, order, COMPLETE, {
    liveCheck: undefined, orderSite: orderSiteNotes({
      order, offline: { ok: false, reason: "invented fixture: not searched" },
      boards: members.map((member) => ({ board: member.name, lines: member.lines, bom: member.bom, catalog: member.catalog })),
      purchasing: set.purchasing, sets: set.sets,
    }), flags: [],
    operating: members.map((member) => ({ board: member.name, operating: { ambientC: { min: 0, max: 40 }, statement: "invented fixture conditions" } })),
  })
}

// Ruling 1: lead spacing tolerance.

test("the tolerance is 0.05 mm", () => {
  expect(LEAD_SPACING_TOLERANCE_MM).toBe(0.05)
})

test("a 2.54 mm lead spacing fits a 2.50 mm footprint line", () => {
  expect(misfits(DISC_LINE, disc({ leadSpacingMm: 2.54 }))).toEqual([])
})

test("a 2.60 mm lead spacing does not fit a 2.50 mm footprint line", () => {
  expect(misfits(DISC_LINE, disc({ leadSpacingMm: 2.6 })))
    .toEqual([{ field: "leadSpacingMm", needed: "2.5", found: "2.6" }])
})

test("an exact lead spacing still fits, and an unstated one is still a misfit", () => {
  expect(misfits(DISC_LINE, disc({ leadSpacingMm: 2.5 }))).toEqual([])
  expect(misfits(DISC_LINE, disc({ leadSpacingMm: undefined })))
    .toEqual([{ field: "leadSpacingMm", needed: "2.5", found: "not stated" }])
})

// Ruling 2: a measured body allowance per line - fit.

test("without an allowance a body over the footprint's D is refused, as before", () => {
  expect(misfits(DISC_LINE, disc({ diameterMm: 5.5 })))
    .toEqual([{ field: "diameterMm", needed: "<= 5", found: "5.5" }])
})

test("with an allowance a body up to the allowance's diameter fits", () => {
  expect(misfits(DISC_LINE, disc({ diameterMm: 5.5 }), ALLOWANCE)).toEqual([])
  expect(misfits(DISC_LINE, disc({ diameterMm: 5.6 }), ALLOWANCE)).toEqual([])
})

test("with an allowance a body over the allowance's diameter is refused, naming the allowance", () => {
  expect(misfits(DISC_LINE, disc({ diameterMm: 5.7 }), ALLOWANCE))
    .toEqual([{ field: "diameterMm", needed: "<= 5.6 (bom.json allowance)", found: "5.7" }])
})

// Ruling 2: compareBom applies, reports and validates allowances.

test("compareBom applies the line's allowance: an oversize body under it is met", () => {
  const catalog = new Map([[PART, disc({ diameterMm: 5.5 })]])
  const without = compare([DISC_LINE], bom(), catalog)
  expect(without.unmet.map((item) => item.line.key)).toEqual([KEY])
  const withAllowance = compare([DISC_LINE], bom({ allowances: { [KEY]: ALLOWANCE } }), catalog)
  expect(withAllowance.unmet).toEqual([])
  expect(isComplete(withAllowance)).toBe(true)
})

test("an allowance for a line the circuit no longer has is reported as removed", () => {
  const catalog = new Map([[PART, disc()]])
  const report = compare([DISC_LINE], bom({ allowances: { "capacitor gone": ALLOWANCE } }), catalog)
  expect(report.removed).toEqual(["capacitor gone"])
  expect(isComplete(report)).toBe(false)
})

test("an allowance not larger than the footprint's D refuses: it would allow nothing", () => {
  const catalog = new Map([[PART, disc()]])
  for (const diameterMm of [5.0, 4.5]) {
    expect(() => compare([DISC_LINE], bom({ allowances: { [KEY]: { ...ALLOWANCE, diameterMm } } }), catalog))
      .toThrow(new RegExp(`allowances\\["${KEY}"\\].*${diameterMm}.*not larger than.*5`, "s"))
  }
})

test("an allowance for a line whose footprint states no body diameter refuses", () => {
  const catalog = new Map([[PART, disc()]])
  const board = bom({ lines: {}, allowances: { [RESISTOR_LINE.key]: ALLOWANCE } })
  expect(() => compare([RESISTOR_LINE], board, catalog))
    .toThrow(/allowances\["resistor 100k 0207"\] is for a footprint of kind axial-resistor.*no body diameter/s)
})

// Ruling 2: BOM.md shows each allowance with its why.

test("a board's BOM.md lists each allowance under its own heading, with the why", () => {
  const catalog = new Map([[PART, disc({ diameterMm: 5.5 })]])
  const text = render({
    nothingToBuy: [], uploadGate: COMPLETE, boardName: "b", conditions: "x", lines: [DISC_LINE],
    bom: bom({ allowances: { [KEY]: ALLOWANCE } }), catalog,
  })
  expect(text).toContain("## Body allowances")
  expect(text).toMatch(/\| C3 \| [^|]+ \| 5 \| 5\.6 \| 5\.6 mm measured between C3 and its neighbours on board\.kicad_pcb \|/)
  expect(text.indexOf("## Body allowances")).toBeLessThan(text.indexOf("## Totals"))

  const none = render({
    nothingToBuy: [], uploadGate: COMPLETE, boardName: "b", conditions: "x", lines: [DISC_LINE], bom: bom(), catalog,
  })
  expect(none).not.toContain("## Body allowances")
})

test("a set's BOM.md lists each member's allowances, naming the board", () => {
  const catalog = new Map([[PART, disc({ diameterMm: 5.5 })]])
  const purchasing = bom().purchasing
  const member = {
    name: "board-a", lines: [DISC_LINE], bom: bom({ allowances: { [KEY]: ALLOWANCE } }), catalog,
    nothingToBuy: [], complete: true,
  }
  const text = renderSet("demo-set", { dir: "/sets/demo-set", boards: ["/b/board-a"], sets: 1, purchasing }, [member])
  expect(text).toContain("## Body allowances")
  expect(text).toMatch(/\| board-a \| C3 \| [^|]+ \| 5 \| 5\.6 \| 5\.6 mm measured between C3/)

  const plain = renderSet("demo-set", { dir: "/sets/demo-set", boards: ["/b/board-a"], sets: 1, purchasing }, [
    { ...member, bom: bom() },
  ])
  expect(plain).not.toContain("## Body allowances")
})
