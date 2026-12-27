import { test, expect } from "bun:test"
import { searchAssignment } from "../../tools/bom/search.ts"
import { candidate, line, PROTOTYPE, RUN } from "./selection-fixture.ts"

function chosenIds(assignment: ReadonlyMap<string, { readonly entry: { readonly id: string } }>): Record<string, string> {
  const out: Record<string, string> = {}
  for (const [lineId, chosen] of assignment) out[lineId] = chosen.entry.id
  return out
}

test("need-first would pick A; the search picks B", () => {
  // Invented prices (the Task 6 counterexample): A is cheaper at 10, B's 100-break is bought.
  const a = candidate("a", { stock: true, breaks: [{ quantity: 10, unitPrice: 0.1 }, { quantity: 100, unitPrice: 0.09 }] })
  const b = candidate("b", { stock: true, breaks: [{ quantity: 10, unitPrice: 0.11 }, { quantity: 100, unitPrice: 0.005 }] })
  const result = searchAssignment([line("p|r1", "p", 10, [a, b])], [], PROTOTYPE, 1)
  expect(chosenIds(result.assignment)).toEqual({ "p|r1": "b" })
  expect(result.cost.totalMicros).toBe(500_000)
})

function sharedBreakLines(boardX: string, boardY: string) {
  // Invented prices: P and Q are cheaper alone; S reaches its 20-break only when both lines take it.
  const p = candidate("p", { stock: false, breaks: [{ quantity: 1, unitPrice: 0.05 }] })
  const q = candidate("q", { stock: false, breaks: [{ quantity: 1, unitPrice: 0.05 }] })
  const s = candidate("s", { stock: false, breaks: [{ quantity: 1, unitPrice: 0.06 }, { quantity: 20, unitPrice: 0.02 }] })
  return [line(`${boardX}|x`, boardX, 10, [p, s]), line(`${boardY}|y`, boardY, 10, [q, s])]
}

test("consolidation reaches a shared break", () => {
  const lines = sharedBreakLines("p", "p")
  const result = searchAssignment(lines, [], PROTOTYPE, 1)
  expect(chosenIds(result.assignment)).toEqual({ "p|x": "s", "p|y": "s" })
  expect(result.cost.totalMicros).toBe(400_000)
  const single = searchAssignment(lines, [], PROTOTYPE, 1, { consolidate: false })
  expect(chosenIds(single.assignment)).toEqual({ "p|x": "p", "p|y": "q" })
  expect(single.cost.totalMicros).toBe(1_000_000)
})

test("consolidation across boards", () => {
  const lines = sharedBreakLines("p", "q")
  const result = searchAssignment(lines, [], PROTOTYPE, 1)
  expect(chosenIds(result.assignment)).toEqual({ "p|x": "s", "q|y": "s" })
  expect(result.cost.totalMicros).toBe(400_000)
  expect(searchAssignment(lines, [], PROTOTYPE, 1, { consolidate: false }).cost.totalMicros).toBe(1_000_000)
})

test("the move loop takes a single-line move that beats the start", () => {
  // Invented prices. X alone starts on P (0.50 beats S's 0.60), but Y already holds S, so moving
  // X alone onto S buys 20 at the 20-break: 0.40 for both lines, down from the start's 1.10.
  const p = candidate("p", { stock: false, breaks: [{ quantity: 1, unitPrice: 0.05 }] })
  const s = candidate("s", { stock: false, breaks: [{ quantity: 1, unitPrice: 0.06 }, { quantity: 20, unitPrice: 0.02 }] })
  const lines = [line("p|x", "p", 10, [p, s]), line("p|y", "p", 10, [s])]
  const result = searchAssignment(lines, [], PROTOTYPE, 1, { consolidate: false })
  expect(chosenIds(result.assignment)).toEqual({ "p|x": "s", "p|y": "s" })
  expect(result.cost.totalMicros).toBe(400_000)
})

test("omitting the options is the same search as consolidate: true", () => {
  const lines = sharedBreakLines("p", "q")
  const omitted = searchAssignment(lines, [], PROTOTYPE, 1)
  const passed = searchAssignment(lines, [], PROTOTYPE, 1, { consolidate: true })
  expect(chosenIds(omitted.assignment)).toEqual(chosenIds(passed.assignment))
  expect(omitted.cost.totalMicros).toBe(passed.cost.totalMicros)
})

test("a tie goes to the stock part, then to the smaller id", () => {
  // Invented prices, equal on purpose; run mode has no stock buy, so stock changes nothing but the tie.
  const a = candidate("a", { stock: false, breaks: [{ quantity: 1, unitPrice: 0.05 }] })
  const z = candidate("z", { stock: true, breaks: [{ quantity: 1, unitPrice: 0.05 }] })
  const b = candidate("b", { stock: false, breaks: [{ quantity: 1, unitPrice: 0.05 }] })
  expect(chosenIds(searchAssignment([line("p|r1", "p", 10, [a, z])], [], RUN, 1).assignment)).toEqual({ "p|r1": "z" })
  expect(chosenIds(searchAssignment([line("p|r1", "p", 10, [b, a])], [], RUN, 1).assignment)).toEqual({ "p|r1": "a" })
})

test("a line with no candidates is refused before the search, naming the line", () => {
  // Invented price.
  const a = candidate("a", { stock: false, breaks: [{ quantity: 1, unitPrice: 0.05 }] })
  expect(() => searchAssignment([line("p|r1", "p", 1, [a]), line("p|r2", "p", 1, [])], [], RUN, 1)).toThrow("p|r2")
})
