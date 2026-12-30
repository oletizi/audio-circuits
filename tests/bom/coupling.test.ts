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
  stock: false, kind: "capacitor", specs: { farads: 100e-6, esrMaxOhms: 0.05, esrTypOhms: 0.05 }, breaks: [{ quantity: 1, unitPrice: 0.1 }],
})
const capB = candidate("cap-b", {
  stock: false, kind: "capacitor", specs: { farads: 100e-6, esrMaxOhms: 0.3, esrTypOhms: 0.3 }, breaks: [{ quantity: 1, unitPrice: 0.2 }],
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
    stock: false, kind: "capacitor", specs: { farads: 10e-6, esrMaxOhms: 0.3, esrTypOhms: 0.3 }, breaks: [{ quantity: 1, unitPrice: 0.1 }],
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
  const reasons = checkCouplings(COUPLINGS, withCapacitor(noEsr)).map((failure) => failure.reason).join("\n")
  expect(reasons).toContain("states no specs.esrMaxOhms")
  expect(reasons).toContain("no ESR is stated")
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

test("a capacitor stating only its maximum ESR cannot meet the window's minimum, and says why", () => {
  // Invented price. Its maximum (0.3 ohm) is inside the window, so only the minimum can fail it.
  const maxOnly = candidate("cap-max-only", {
    stock: false, kind: "capacitor", specs: { farads: 100e-6, esrMaxOhms: 0.3 }, breaks: [{ quantity: 1, unitPrice: 0.1 }],
  })
  const failures = checkCouplings(COUPLINGS, withCapacitor(maxOnly))
  expect(failures).toHaveLength(1)
  expect(failures[0]?.reason).toContain("cannot be shown to meet regulator")
  expect(failures[0]?.reason).toContain("cout-esr-min-ohms 0.1")
  expect(failures[0]?.reason).toContain("only a maximum ESR is stated (esrMaxOhms 0.3), and a maximum cannot show the minimum is met")
})

test("a stated minimum ESR is compared with the window's minimum, ahead of a typical", () => {
  // Invented prices. The typical (0.3) would pass; the stated minimum (0.05) is what binds.
  const lowMin = candidate("cap-low-min", {
    stock: false, kind: "capacitor", specs: { farads: 100e-6, esrMaxOhms: 0.5, esrTypOhms: 0.3, esrMinOhms: 0.05 },
    breaks: [{ quantity: 1, unitPrice: 0.1 }],
  })
  expect(checkCouplings(COUPLINGS, withCapacitor(lowMin))[0]?.reason).toContain("has esrMinOhms 0.05 ohm, below")
  const okMin = candidate("cap-ok-min", {
    stock: false, kind: "capacitor", specs: { farads: 100e-6, esrMaxOhms: 0.5, esrMinOhms: 0.12 }, breaks: [{ quantity: 1, unitPrice: 0.1 }],
  })
  expect(checkCouplings(COUPLINGS, withCapacitor(okMin))).toEqual([])
})

test("the window's maximum is checked against the stated maximum ESR", () => {
  // Invented price. Typical 0.5 is inside the window; the stated maximum 1.5 is above it.
  const highMax = candidate("cap-high-max", {
    stock: false, kind: "capacitor", specs: { farads: 100e-6, esrMaxOhms: 1.5, esrTypOhms: 0.5 }, breaks: [{ quantity: 1, unitPrice: 0.1 }],
  })
  expect(checkCouplings(COUPLINGS, withCapacitor(highMax))[0]?.reason).toContain("maximum ESR of 1.5 ohm, above")
})

test("a coupling declaring minShownByStatedMax takes the capacitor's stated maximum for the window's minimum", () => {
  // Invented prices.
  const accepting: readonly CouplingCheck[] = [{
    ...COUPLINGS[0]!,
    coupling: { ...COUPLINGS[0]!.coupling, minShownByStatedMax: "owner acceptance, test" },
  }]
  const maxOnly = candidate("cap-max-only", {
    stock: false, kind: "capacitor", specs: { farads: 100e-6, esrMaxOhms: 0.12 }, breaks: [{ quantity: 1, unitPrice: 0.1 }],
  })
  expect(checkCouplings(accepting, withCapacitor(maxOnly))).toEqual([])
  expect(checkCouplings(COUPLINGS, withCapacitor(maxOnly))).toHaveLength(1)
  const lowMax = candidate("cap-low-max", {
    stock: false, kind: "capacitor", specs: { farads: 100e-6, esrMaxOhms: 0.05 }, breaks: [{ quantity: 1, unitPrice: 0.1 }],
  })
  expect(checkCouplings(accepting, withCapacitor(lowMax))[0]?.reason).toContain("has esrMaxOhms 0.05 ohm, below")
})
