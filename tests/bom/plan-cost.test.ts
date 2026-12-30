import { test, expect } from "bun:test"
import { assignmentCost, type Assignment, type SelectionLine } from "../../tools/bom/plan-cost.ts"
import type { Candidate } from "../../tools/bom/candidates.ts"
import type { Purchasing } from "../../tools/bom/board-bom.ts"
import type { CatalogEntry, PriceBreak } from "../../tools/bom/catalog.ts"

const PURCHASING: Purchasing = {
  mode: "prototype", shrinkage: 0, stockQuantity: 100, maxStockUnitPrice: 1, maxStockOverage: 0.2,
}

// Every price in this file is invented for the test.
function candidate(id: string, stock: boolean, breaks: readonly PriceBreak[], site = "Mouser"): Candidate {
  const entry: CatalogEntry = {
    id, kind: "resistor", description: id, specs: {}, parameters: {}, evidence: [], why: "test fixture", stock,
    sources: [{ supplier: site, url: `https://${site}.example/${id}`, currency: "USD", breaks, checked: "2026-12-01", use: "standard" }],
  }
  return { entry, site, sourceIndex: 0, nrnd: false }
}

function line(id: string, board: string, need: number, candidates: readonly Candidate[]): SelectionLine {
  return { id, board, label: id, need, spares: false, candidates }
}

test("the PR 43 counterexample costs as the purchasing rule buys", () => {
  // Invented prices: A's bulk break adds too much overage, so it is bought at the covered 10; B's is taken.
  const a = candidate("a", true, [{ quantity: 10, unitPrice: 0.1 }, { quantity: 100, unitPrice: 0.09 }])
  const b = candidate("b", true, [{ quantity: 10, unitPrice: 0.11 }, { quantity: 100, unitPrice: 0.005 }])
  const lines = [line("p|r1", "p", 10, [a, b])]
  expect(assignmentCost(lines, new Map([["p|r1", a]]), PURCHASING, 1).totalMicros).toBe(1_000_000)
  expect(assignmentCost(lines, new Map([["p|r1", b]]), PURCHASING, 1).totalMicros).toBe(500_000)
})

test("one part chosen by two lines is bought once", () => {
  // Invented prices: 20 together reach the 20-break at 0.02.
  const s = candidate("s", false, [{ quantity: 1, unitPrice: 0.06 }, { quantity: 20, unitPrice: 0.02 }])
  const lines = [line("p|r1", "p", 10, [s]), line("p|r2", "p", 10, [s])]
  const assignment: Assignment = new Map([["p|r1", s], ["p|r2", s]])
  const cost = assignmentCost(lines, assignment, PURCHASING, 1)
  expect(cost.totalMicros).toBe(400_000)
  expect(cost.parts).toHaveLength(1)
  expect(cost.perSite.get("Mouser")).toBe(400_000)
})

test("the same across two boards", () => {
  // Invented prices, as above.
  const s = candidate("s", false, [{ quantity: 1, unitPrice: 0.06 }, { quantity: 20, unitPrice: 0.02 }])
  const lines = [line("p|r1", "p", 10, [s]), line("q|r1", "q", 10, [s])]
  const cost = assignmentCost(lines, new Map([["p|r1", s], ["q|r1", s]]), PURCHASING, 1)
  expect(cost.totalMicros).toBe(400_000)
  expect(cost.parts[0]?.covers.map((c) => c.board)).toEqual(["p", "q"])
})

test("the same part at two sites is summed separately and totalled per site", () => {
  // Invented prices.
  const m = candidate("s", false, [{ quantity: 1, unitPrice: 0.06 }, { quantity: 20, unitPrice: 0.02 }], "Mouser")
  const d = candidate("s", false, [{ quantity: 1, unitPrice: 0.05 }], "DigiKey")
  const lines = [line("p|r1", "p", 10, [m, d]), line("p|r2", "p", 10, [m, d])]
  const cost = assignmentCost(lines, new Map([["p|r1", m], ["p|r2", d]]), PURCHASING, 1)
  expect(cost.parts).toHaveLength(2)
  expect(cost.perSite.get("Mouser")).toBe(600_000)
  expect(cost.perSite.get("DigiKey")).toBe(500_000)
  expect(cost.totalMicros).toBe(1_100_000)
})

test("a line missing from the assignment throws, naming the line", () => {
  // Invented prices.
  const s = candidate("s", false, [{ quantity: 1, unitPrice: 0.06 }])
  expect(() => assignmentCost([line("p|r1", "p", 1, [s])], new Map(), PURCHASING, 1)).toThrow("p|r1")
})

test("a candidate not among the line's candidates throws, naming the line", () => {
  // Invented prices.
  const s = candidate("s", false, [{ quantity: 1, unitPrice: 0.06 }])
  const other = candidate("other", false, [{ quantity: 1, unitPrice: 0.06 }])
  expect(() => assignmentCost([line("p|r1", "p", 1, [s])], new Map([["p|r1", other]]), PURCHASING, 1)).toThrow("p|r1")
})
