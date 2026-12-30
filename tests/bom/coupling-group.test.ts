import { test, expect } from "bun:test"
import { type CouplingCheck } from "../../tools/bom/coupling.ts"
import { searchAssignment } from "../../tools/bom/search.ts"
import { candidate, line, RUN } from "./selection-fixture.ts"

// Two regulators whose output capacitors are one capacitor line. Every price here is invented.
function regulator(id: string, esrMin: number, esrMax: number) {
  return candidate(id, {
    stock: false, kind: "ic", breaks: [{ quantity: 1, unitPrice: 0.5 }],
    parameters: { "cout-min-farads": 22e-6, "cout-esr-min-ohms": esrMin, "cout-esr-max-ohms": esrMax },
  })
}

// Each invented capacitor states its maximum and its typical ESR as one figure, so it is checked
// against both ends of a window.
function capacitor(id: string, esr: number, unitPrice: number) {
  return candidate(id, {
    stock: false, kind: "capacitor", specs: { farads: 100e-6, esrMaxOhms: esr, esrTypOhms: esr }, breaks: [{ quantity: 1, unitPrice }],
  })
}

const R1 = regulator("reg-1", 0.1, 1)
const R2 = regulator("reg-2", 0.2, 2)
// Invented prices, cheapest first: A fails both, B meets only R1, D meets only R2, E meets both.
const A = capacitor("cap-a", 0.05, 0.1)
const B = capacitor("cap-b", 0.15, 0.2)
const D = capacitor("cap-d", 1.5, 0.3)
const E = capacitor("cap-e", 0.5, 0.4)

function check(reg: string, regLine: string): CouplingCheck {
  return {
    board: "p",
    coupling: { kind: "output-capacitor-stability", regulator: reg, capacitor: "c_out", source: "test fixture" },
    regulatorLine: regLine,
    capacitorLine: "p|c_out",
  }
}

const COUPLINGS = [check("u_r1", "p|u_r1"), check("u_r2", "p|u_r2")]

test("two couplings sharing a capacitor line are repaired jointly, where one at a time would fail", () => {
  // One at a time: R1's repair takes B (cheapest meeting R1), R2's then takes D, which breaks R1.
  const lines = [line("p|u_r1", "p", 1, [R1]), line("p|u_r2", "p", 1, [R2]), line("p|c_out", "p", 2, [A, B, D, E])]
  const result = searchAssignment(lines, COUPLINGS, RUN, 1)
  expect(result.assignment.get("p|c_out")?.entry.id).toBe("cap-e")
})

test("two couplings sharing a line that no combination meets are refused, naming both", () => {
  const lines = [line("p|u_r1", "p", 1, [R1]), line("p|u_r2", "p", 1, [R2]), line("p|c_out", "p", 2, [A, B, D])]
  const run = () => searchAssignment(lines, COUPLINGS, RUN, 1)
  expect(run).toThrow("u_r1")
  expect(run).toThrow("u_r2")
  expect(run).toThrow("c_out")
  expect(run).toThrow('board "p"')
  expect(run).toThrow("p|c_out=cap-d@Mouser")
  expect(run).toThrow("cout-esr-max-ohms")
})
