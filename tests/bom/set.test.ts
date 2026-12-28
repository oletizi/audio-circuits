/**
 * Tests for tools/bom/set.ts: parsing `bom-set.json`, and summing the bought items of a
 * set's member boards by part and site before the bulk rule runs (Task 4 of the plan
 * "Parts lists for every board"), through the recorded order of tools/bom/picked.ts.
 * Every price in this file is invented for the tests.
 */
import { test, expect } from "bun:test"
import { parseBomSet, type SetMember, type SetPart } from "../../tools/bom/set.ts"
import { pickedOrder } from "../../tools/bom/picked.ts"
import { planBuys } from "../../tools/bom/bulk.ts"
import type { BoardBom, Extra, Pick, Purchasing } from "../../tools/bom/board-bom.ts"
import type { CatalogEntry } from "../../tools/bom/catalog.ts"
import type { BomLine } from "../../tools/bom/types.ts"

/** The stack's purchasing, verbatim from the spec (constraints.md). */
const STACK: Purchasing = {
  mode: "prototype", shrinkage: 0.1, stockQuantity: 100, maxStockUnitPrice: 0.15, maxStockOverage: 0.5,
}

const SET_FILE = "/repo/boards/demo-set/bom-set.json"

function resistorLine(key: string, designators: readonly string[]): BomLine {
  return {
    key, placement: "on-board", designators, quantity: designators.length, kind: "resistor", ohms: 1000,
    physical: { kind: "axial-resistor", body: "0207", leadSpacingMm: 10.16 },
  }
}

function entry(id: string, stock: boolean, unitPrice: number): CatalogEntry {
  return {
    id, kind: "resistor", description: id, specs: {}, parameters: {}, evidence: [], why: "test", stock,
    sources: [{
      supplier: "Mouser", url: "https://mouser.example/x", currency: "USD",
      breaks: [{ quantity: 1, unitPrice }], checked: "2026-12-01", use: "standard",
    }],
  }
}

const RESISTOR = entry("resistor-1k", true, 0.05)
const ENCLOSURE = entry("enclosure", false, 20)
const CATALOG = new Map([[RESISTOR.id, RESISTOR], [ENCLOSURE.id, ENCLOSURE]])

function member(
  name: string, lines: readonly BomLine[], extras: readonly Extra[] = [], excluded: BoardBom["excluded"] = [],
): SetMember {
  const chosen: Record<string, Pick> = {}
  for (const line of lines) {
    if (!excluded.some((exclusion) => exclusion.line === line.key)) {
      chosen[line.key] = { part: RESISTOR.id, site: "Mouser", by: "rule", selected: "2026-12-01" }
    }
  }
  return { name, lines, bom: { purchasing: STACK, lines: chosen, extras, excluded, allowances: {} }, catalog: CATALOG }
}

/** The members' picks summed as one order, as tools/bom/run-set.ts prices a set. */
function sumSetParts(members: readonly SetMember[], sets: number, purchasing: Purchasing): readonly SetPart[] {
  const boards = members.map((one) => ({ board: one.name, lines: one.lines, bom: one.bom, catalog: one.catalog }))
  return pickedOrder(boards, purchasing, sets).cost.parts
}

function extra(part: string, quantity: number, why: string, spares: boolean): Extra {
  return { part, site: "Mouser", selected: "2026-12-01", quantity, why, spares }
}

function setJson(overrides: Record<string, unknown> = {}): unknown {
  return { boards: ["../board-a", "../board-b"], sets: 1, purchasing: STACK, ...overrides }
}

test("parseBomSet reads the boards (resolved beside the file), the set count and the purchasing", () => {
  const set = parseBomSet(setJson({ sets: 2 }), SET_FILE)
  expect(set.dir).toBe("/repo/boards/demo-set")
  expect(set.boards).toEqual(["/repo/boards/board-a", "/repo/boards/board-b"])
  expect(set.sets).toBe(2)
  expect(set.purchasing).toEqual(STACK)
})

test("a board listed twice refuses", () => {
  expect(() => parseBomSet(setJson({ boards: ["../board-a", "../board-b", "../board-a/"] }), SET_FILE))
    .toThrow(/"\.\.\/board-a\/" names \/repo\/boards\/board-a, which is already listed/)
})

test("a set with no boards refuses", () => {
  expect(() => parseBomSet(setJson({ boards: [] }), SET_FILE)).toThrow(/boards is empty/)
})

test("a set count that is not a positive integer refuses", () => {
  expect(() => parseBomSet(setJson({ sets: 0 }), SET_FILE)).toThrow(/sets \(0\) must be a positive integer/)
  expect(() => parseBomSet(setJson({ sets: undefined }), SET_FILE)).toThrow(/sets is missing/)
})

test("run-mode purchasing with boards other than 1 refuses: sets already says how many to build", () => {
  expect(() => parseBomSet(setJson({ purchasing: { mode: "run", boards: 5, shrinkage: 0.1 } }), SET_FILE))
    .toThrow(/purchasing\.boards \(5\).*"sets"/)
  expect(parseBomSet(setJson({ purchasing: { mode: "run", boards: 1, shrinkage: 0.1 } }), SET_FILE).purchasing.mode)
    .toBe("run")
})

test("the same part on two boards is one line with the summed need", () => {
  const parts = sumSetParts([
    member("board-a", [resistorLine("r1k", ["R1", "R2"])]),
    member("board-b", [resistorLine("r1k", ["R1"])]),
  ], 1, STACK)
  expect(parts.length).toBe(1)
  expect(parts[0]?.entry.id).toBe(`${RESISTOR.id}@Mouser`)
  expect(parts[0]?.total).toBe(3)
  expect(parts[0]?.item.need).toBe(3)
  expect(parts[0]?.covers).toEqual([
    { board: "board-a", count: 2, label: "R1, R2" },
    { board: "board-b", count: 1, label: "R1" },
  ])
})

test("sets multiplies the need", () => {
  const parts = sumSetParts([
    member("board-a", [resistorLine("r1k", ["R1", "R2"])]),
    member("board-b", [resistorLine("r1k", ["R1"])]),
  ], 3, STACK)
  expect(parts[0]?.total).toBe(9)
  expect(parts[0]?.item.need).toBe(9)
})

test("a 0.05 USD stock part needed 6 times across three boards is bought 100 once, not per board", () => {
  // The enclosure (20.00, not stock) gives the order a base so the 0.5 overage cap holds:
  // covered 20.00 + 7 x 0.05 = 20.35, bulk adds 5.00 - 0.35 = 4.65 <= 10.175.
  const enclosure = extra(ENCLOSURE.id, 1, "enclosure", false)
  const parts = sumSetParts([
    member("board-a", [resistorLine("r1k", ["R1"])], [enclosure]),
    member("board-b", [resistorLine("r1k", ["R1", "R2"])]),
    member("board-c", [resistorLine("r1k", ["R1", "R2", "R3"])]),
  ], 1, STACK)
  const resistor = parts.find((part) => part.entry.id === `${RESISTOR.id}@Mouser`)
  if (resistor === undefined) throw new Error("no resistor part")
  expect(resistor.total).toBe(6)
  const plan = planBuys(parts.map((part) => part.item), STACK)
  expect(plan.buy(resistor.item.id, 0)).toEqual({ quantity: 100, unitPrice: 0.05, linePrice: 5 })
  expect(plan.decisions.map((decision) => [decision.part, decision.outcome])).toEqual([[`${RESISTOR.id}@Mouser`, "bulk"]])
})

test("extras are summed by catalog id with lines of the same part, and an excluded line is not bought", () => {
  const socket = extra(RESISTOR.id, 4, "spare resistors", true)
  const parts = sumSetParts([
    member("board-a", [resistorLine("r1k", ["R1"])], [socket]),
    member("board-b", [resistorLine("r1k", ["R1", "R2"])], [], [{ line: "r1k", why: "the owner has these" }]),
  ], 1, STACK)
  expect(parts.length).toBe(1)
  expect(parts[0]?.total).toBe(5)
  expect(parts[0]?.covers).toEqual([
    { board: "board-a", count: 1, label: "R1" },
    { board: "board-a", count: 4, label: "spare resistors" },
  ])
})

test("shrinkage applies once to the summed need, and only to the items that take spares", () => {
  // 3 with spares x 1.1 = 3.3, plus 4 without = 7.3, so the cover is 8 - not ceil(3.3) + 4 per item.
  const bare = extra(RESISTOR.id, 4, "no spares wanted", false)
  const parts = sumSetParts([
    member("board-a", [resistorLine("r1k", ["R1", "R2", "R3"])]),
    member("board-b", [], [bare]),
  ], 1, STACK)
  const plan = planBuys(parts.map((part) => part.item), { ...STACK, stockQuantity: 1 })
  expect(parts[0]?.total).toBe(7)
  expect(plan.buy(parts[0]?.item.id ?? "", 0).quantity).toBe(8)
})
