import { test, expect } from "bun:test"
import { chooseSitePlan } from "../../tools/bom/site-plan.ts"
import { candidate, line, RUN } from "./selection-fixture.ts"

// Every price below is invented for these tests.
function at(id: string, site: string, unitPrice: number) {
  return candidate(id, { stock: false, site, breaks: [{ quantity: 1, unitPrice }] })
}

function coveredFixture() {
  // Invented prices: L1 is cheaper at S2, but L2 exists only at S1.
  const l1 = [at("a1", "S1", 0.1), at("a2", "S2", 0.05)]
  const l2 = [at("b1", "S1", 0.1)]
  return [line("p|l1", "p", 10, l1), line("p|l2", "p", 10, l2)]
}

test("a site covering every line wins over a cheaper one that does not", () => {
  const plan = chooseSitePlan(coveredFixture(), [], RUN, 1)
  expect(plan.primary).toBe("S1")
  expect(plan.away).toEqual([])
  expect(plan.cost.totalMicros).toBe(2_000_000)
})

test("neither site covers every line: the cheaper total wins and its away line is recorded", () => {
  // Invented prices: L1 only at S1, L2 only at S2, L3 at both and cheaper at S2.
  const lines = [
    line("p|l1", "p", 10, [at("a1", "S1", 0.1)]),
    line("p|l2", "p", 10, [at("b2", "S2", 0.1)]),
    line("p|l3", "p", 10, [at("c1", "S1", 0.2), at("c2", "S2", 0.05)]),
  ]
  const plan = chooseSitePlan(lines, [], RUN, 1)
  expect(plan.primary).toBe("S2")
  expect(plan.away).toEqual([{ lineId: "p|l1", why: "no qualifying part at S2" }])
  expect(plan.cost.totalMicros).toBe(2_500_000)
})

test("the split saving is reported", () => {
  const plan = chooseSitePlan(coveredFixture(), [], RUN, 1)
  expect(plan.splitCost.totalMicros).toBe(1_500_000)
  expect(plan.splitCost.totalMicros).toBeLessThan(plan.cost.totalMicros)
})

test("equal plans fall to the site name", () => {
  // Invented prices: identical at both sites.
  const lines = [line("p|l1", "p", 10, [at("a2", "S2", 0.1), at("a1", "S1", 0.1)])]
  expect(chooseSitePlan(lines, [], RUN, 1).primary).toBe("S1")
})

test("a line with no candidates is refused", () => {
  expect(() => chooseSitePlan([line("p|l1", "p", 1, [])], [], RUN, 1)).toThrow(/no candidate/)
})
