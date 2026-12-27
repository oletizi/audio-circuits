import { test, expect } from "bun:test"
import { checkCouplings, type CouplingCheck } from "../../tools/bom/coupling.ts"
import { improvingMove, searchAssignment } from "../../tools/bom/search.ts"
import { assignmentCost, type Assignment } from "../../tools/bom/plan-cost.ts"
import type { Candidate } from "../../tools/bom/candidates.ts"
import { candidate, line, RUN } from "./selection-fixture.ts"

const WINDOW = { "cout-min-farads": 22e-6, "cout-esr-min-ohms": 0.1, "cout-esr-max-ohms": 1 }

// Invented prices throughout: A is the cheaper capacitor, B the dearer.
const regulator = candidate("reg", { stock: false, kind: "ic", parameters: WINDOW, breaks: [{ quantity: 1, unitPrice: 0.5 }] })
const capA = candidate("cap-a", {
  stock: false, kind: "capacitor", specs: { farads: 100e-6, esrOhms: 0.05 }, breaks: [{ quantity: 1, unitPrice: 0.1 }],
})
const capB = candidate("cap-b", {
  stock: false, kind: "capacitor", specs: { farads: 100e-6, esrOhms: 0.3 }, breaks: [{ quantity: 1, unitPrice: 0.2 }],
})

const LINES = [line("p|u_reg", "p", 1, [regulator]), line("p|c_out", "p", 1, [capA, capB])]
const COUPLINGS: readonly CouplingCheck[] = [{
  board: "p",
  coupling: { kind: "output-capacitor-stability", regulator: "u_reg", capacitor: "c_out", source: "test fixture" },
  regulatorLine: "p|u_reg",
  capacitorLine: "p|c_out",
}]

function withCapacitor(cap: Candidate, reg: Candidate = regulator): Assignment {
  return new Map([["p|u_reg", reg], ["p|c_out", cap]])
}

test("a capacitor outside the regulator's ESR window is refused although supply passes it", () => {
  const result = searchAssignment(LINES, COUPLINGS, RUN, 1)
  expect(result.assignment.get("p|c_out")?.entry.id).toBe("cap-b")
  const failures = checkCouplings(COUPLINGS, withCapacitor(capA))
  expect(failures).toHaveLength(1)
  expect(failures[0]?.board).toBe("p")
  expect(failures[0]?.reason).toContain("p|c_out")
  expect(failures[0]?.reason).toContain("p|u_reg")
  expect(failures[0]?.reason).toContain("cout-esr-min-ohms")
  expect(checkCouplings(COUPLINGS, withCapacitor(capB))).toEqual([])
})

test("changing only the capacitor reruns the coupling", () => {
  const fromB = withCapacitor(capB)
  // The move to A would lower the cost, so only the coupling can be what rejects it.
  expect(assignmentCost(LINES, withCapacitor(capA), RUN, 1).totalMicros)
    .toBeLessThan(assignmentCost(LINES, fromB, RUN, 1).totalMicros)
  expect(improvingMove(LINES, COUPLINGS, fromB, RUN, 1, { consolidate: true })).toBeUndefined()
})

test("too little capacitance fails, naming the parameter", () => {
  // Invented price.
  const small = candidate("cap-small", {
    stock: false, kind: "capacitor", specs: { farads: 10e-6, esrOhms: 0.3 }, breaks: [{ quantity: 1, unitPrice: 0.1 }],
  })
  const failures = checkCouplings(COUPLINGS, withCapacitor(small))
  expect(failures).toHaveLength(1)
  expect(failures[0]?.reason).toContain("cout-min-farads")
})

test("an unstated ESR, or a regulator with no stated window, is a failure that names what is missing", () => {
  // Invented prices.
  const noEsr = candidate("cap-x", {
    stock: false, kind: "capacitor", specs: { farads: 100e-6 }, breaks: [{ quantity: 1, unitPrice: 0.1 }],
  })
  expect(checkCouplings(COUPLINGS, withCapacitor(noEsr))[0]?.reason).toContain("esrOhms")
  const bare = candidate("reg-bare", {
    stock: false, kind: "ic", parameters: { "cout-min-farads": 22e-6, "cout-esr-min-ohms": 0.1 },
    breaks: [{ quantity: 1, unitPrice: 0.5 }],
  })
  expect(checkCouplings(COUPLINGS, withCapacitor(capB, bare))[0]?.reason).toContain("cout-esr-max-ohms")
})

test("a coupling no pair can meet is refused, naming both components, the board and every pair's reason", () => {
  const lines = [line("p|u_reg", "p", 1, [regulator]), line("p|c_out", "p", 1, [capA])]
  const run = () => searchAssignment(lines, COUPLINGS, RUN, 1)
  expect(run).toThrow("u_reg")
  expect(run).toThrow("c_out")
  expect(run).toThrow('board "p"')
  expect(run).toThrow("cap-a")
})
