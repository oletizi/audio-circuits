/**
 * Every bought position on each board is covered by the board's declared requirements (plan Task 9; spec sections 2,
 * 2b, 2c). For each board it loads the real circuit module and the board's `bomConditions` module, as `evaluate()` in
 * tools/bom/run.ts does, reads `bomRequirements` with `declaredRequirements`, and runs `deriveRequiredNeeds` with the
 * board's real circuit, highest rail and rail-bound dissipation. It refuses on any uncovered component, any position
 * naming no component, a role on an active part or an envelope on a passive, and a coupling that names no position.
 *
 * The review records (`checkRequirementsReview`) are added by the reviewer once it has written them, not here.
 */
import { describe, expect, test } from "bun:test"
import path from "node:path"
import { declaredBomConditions, highestRailVolts } from "../../tools/bom/conditions.ts"
import { noPartRuleFor } from "../../tools/bom/footprints.ts"
import { footprintOf } from "../../tools/bom/line-input.ts"
import { deriveRequiredNeeds } from "../../tools/bom/needs.ts"
import { railBoundResistorWatts } from "../../tools/bom/rail-bound.ts"
import { declaredRequirements, type BoardRequirements, type PositionRequirement } from "../../tools/bom/requirements.ts"
import type { RequiredLine } from "../../tools/bom/types.ts"
import { boardCircuitFrom, type BoardCircuit } from "../../tools/perfboard/board-circuit.ts"
import { assertDesignators, assertPinNumbers } from "../../tools/perfboard/circuit-exports.ts"
import { loadDeclaration } from "../../tools/perfboard/declaration.ts"
import { circuitFromModule, importCircuitModule, importDeclaredModule } from "../../tools/perfboard/load.ts"
import { moduleRepoRoot } from "../../tools/perfboard/repo-root.ts"

const STACK_BOARDS = ["power", "audio-in", "audio-out", "bypass", "io", "seed"] as const

interface Derived {
  readonly circuit: BoardCircuit
  readonly requirements: BoardRequirements
  readonly lines: readonly RequiredLine[]
}

async function derive(board: string): Promise<Derived> {
  const declaration = loadDeclaration(path.join(moduleRepoRoot(), "boards", board, "perfboard.json"))
  const module = await importCircuitModule(declaration)
  const network = circuitFromModule(module, declaration)
  const circuit = boardCircuitFrom(
    network,
    assertDesignators(module["DESIGNATORS"], declaration),
    assertPinNumbers(module["PIN_NUMBERS"], declaration),
  )
  const where = declaration.bomConditionsPath
  if (where === undefined) {
    throw new Error(`${declaration.file}: names no "bomConditions" module, which carries this board's bomRequirements.`)
  }
  const conditionsModule = await importDeclaredModule(where, "the bomConditions module", declaration)
  const conditions = await declaredBomConditions(conditionsModule, where)
  if (conditions.railBound === undefined) {
    throw new Error(`${where}: the h7 Seed stack boards take the rail-bound arm; this one declares none.`)
  }
  const dissipation = railBoundResistorWatts(network, conditions.railBound, where)
  const requirements = await declaredRequirements(conditionsModule, where)
  const lines = deriveRequiredNeeds(circuit, highestRailVolts(conditions), dissipation, requirements, where)
  return { circuit, requirements, lines }
}

function boughtIds(circuit: BoardCircuit): string[] {
  return [...circuit.byRef.values()]
    .filter((component) => noPartRuleFor(footprintOf(component)) === undefined)
    .map((component) => component.id)
    .sort()
}

function position(derived: Derived, id: string): PositionRequirement {
  const found = derived.requirements.positions[id]
  if (found === undefined) throw new Error(`no position for "${id}"`)
  return found
}

describe("h7 Seed stack: every bought position carries a declared requirement", () => {
  for (const name of STACK_BOARDS) {
    test(`h7-seed-stack-${name}`, async () => {
      const derived = await derive(`h7-seed-stack-${name}`)
      const bought = boughtIds(derived.circuit)
      expect(bought.length).toBeGreaterThan(0)
      const covered = [...new Set(derived.lines.flatMap((line) => line.componentIds))].sort()
      expect(covered).toEqual(bought)
      expect(Object.keys(derived.requirements.positions).sort()).toEqual(bought)
      expect(derived.requirements.operating).toEqual({
        ambientC: { min: 0, max: 40 }, statement: "low-voltage, low-power, indoor",
      })
    })
  }
})

describe("h7 Seed stack: the requirements the model cites are carried", () => {
  test("audio-in C1 and C_T: audio-precision, C0G at 2 %", async () => {
    const derived = await derive("h7-seed-stack-audio-in")
    for (const id of ["audio_in_c_div_top_l", "audio_in_c_t_l", "audio_in_c_div_top_r", "audio_in_c_t_r"]) {
      const found = position(derived, id)
      if (found.kind !== "role") throw new Error(`${id} is not a role position`)
      expect(found.role).toBe("audio-precision")
      expect(found.constraints).toContainEqual({
        kind: "tolerance", maxPercent: 2, source: "analog.md:171 (section 6.4, C0G +/-2 % or tighter)",
      })
    }
  })

  test("power: c_va_out's ESR window, and the u_va / c_va_out coupling", async () => {
    const derived = await derive("h7-seed-stack-power")
    const cap = position(derived, "power_c_va_out")
    if (cap.kind !== "role") throw new Error("power_c_va_out is not a role position")
    expect(cap.role).toBe("supply")
    expect(cap.constraints.some((c) => c.kind === "esr" && c.minOhms === 0.1 && c.maxOhms === 1)).toBe(true)
    expect(derived.requirements.couplings.map((c) => [c.kind, c.regulator, c.capacitor])).toEqual([
      ["output-capacitor-stability", "power_u_va", "power_c_va_out"],
    ])
    const regulator = position(derived, "power_u_va")
    if (regulator.kind !== "envelope") throw new Error("power_u_va is not an envelope position")
    expect(regulator.envelope.named).toBe("LM2940-12")
    const names = regulator.envelope.parameters.map((p) => p.name)
    for (const name of ["vout-nominal-volts", "pinout", "dropout-ground-current-amps", "vout-min-volts", "vout-max-volts", "dropout-max-volts", "iout-max-amps",
      "cout-min-farads", "cout-esr-min-ohms", "cout-esr-max-ohms"]) {
      expect(names).toContain(name)
    }
  })
})
