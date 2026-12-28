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

test("a search error at one site propagates with the site named and the original kept as the cause", () => {
  // Invented prices. The only regulator and the only capacitor cannot meet the coupling, so the search at S1 refuses.
  const regulator = candidate("reg", {
    stock: false, kind: "ic", site: "S1", breaks: [{ quantity: 1, unitPrice: 0.5 }],
    parameters: { "cout-min-farads": 22e-6, "cout-esr-min-ohms": 0.1, "cout-esr-max-ohms": 1 },
  })
  const cap = candidate("cap", {
    stock: false, kind: "capacitor", site: "S1", specs: { farads: 100e-6, esrMaxOhms: 0.05, esrTypOhms: 0.05 }, breaks: [{ quantity: 1, unitPrice: 0.1 }],
  })
  const lines = [line("p|u_reg", "p", 1, [regulator]), line("p|c_out", "p", 1, [cap])]
  const couplings = [{
    board: "p",
    coupling: { kind: "output-capacitor-stability" as const, regulator: "u_reg", capacitor: "c_out", source: "test fixture" },
    regulatorLine: "p|u_reg", capacitorLine: "p|c_out",
  }]
  let thrown: unknown
  try {
    chooseSitePlan(lines, couplings, RUN, 1)
  } catch (error) {
    thrown = error
  }
  expect(thrown).toBeInstanceOf(Error)
  if (!(thrown instanceof Error)) return
  expect(thrown.message).toContain('the plan for site "S1" failed')
  expect(thrown.message).toContain("u_reg")
  expect(thrown.cause).toBeInstanceOf(Error)
})
