/**
 * Every bought position on each board is covered by the board's declared requirements (plan Task 9; spec sections 2,
 * 2b, 2c). For each board it loads the real circuit module and the board's `bomConditions` module, as `evaluate()` in
 * tools/bom/run.ts does, reads `bomRequirements` with `declaredRequirements`, and runs `deriveRequiredNeeds` with the
 * board's real circuit, highest rail and rail-bound dissipation. It refuses on any uncovered component, any position
 * naming no component, a role on an active part or an envelope on a passive, and a coupling that names no position.
 *
 * Each board's requirements are also held to the review record an independent reviewer committed at
 * `boards/<board>/requirements-review.json` (`checkRequirementsReview`, spec Settled 4). An edit to any board's
 * requirements after review changes their sha256 and fails here until they are reviewed again.
 */
import { describe, expect, test } from "bun:test"
import { existsSync, readFileSync } from "node:fs"
import path from "node:path"
import { checkRequirementsReview, type RequirementsReviewFs } from "../../tools/bom/requirements-review.ts"
import { declaredBomConditions, highestRailVolts } from "../../tools/bom/conditions.ts"
import { resistorDissipation } from "../../tools/bom/dissipation.ts"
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
  // As evaluate() in tools/bom/run.ts: the declared bomConditions module when the board names one, else the circuit
  // module; and the rail-bound arm or the simulated operating point, whichever the conditions declare.
  const where = declaration.bomConditionsPath ?? declaration.circuitPath
  const conditionsModule = declaration.bomConditionsPath === undefined
    ? module
    : await importDeclaredModule(declaration.bomConditionsPath, "the bomConditions module", declaration)
  const conditions = await declaredBomConditions(conditionsModule, where)
  const dissipation = conditions.railBound === undefined
    ? await resistorDissipation(network, conditions)
    : railBoundResistorWatts(network, conditions.railBound, where)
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

/** The review record's paths are repo-relative (its `verdict` field included), so both are resolved from the root. */
const REPO_FS: RequirementsReviewFs = {
  exists: (repoPath: string) => existsSync(path.join(moduleRepoRoot(), repoPath)),
  readText: (repoPath: string) => readFileSync(path.join(moduleRepoRoot(), repoPath), "utf8"),
}

describe("h7 Seed stack: each board's requirements match an independent review", () => {
  for (const name of STACK_BOARDS) {
    test(`h7-seed-stack-${name}`, async () => {
      const derived = await derive(`h7-seed-stack-${name}`)
      expect(() =>
        checkRequirementsReview(derived.requirements, `boards/h7-seed-stack-${name}/requirements-review.json`, REPO_FS),
      ).not.toThrow()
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

/** The two boards whose `bomRequirements` sit beside `bomConditions` in the circuit module itself. */
const CIRCUIT_MODULE_BOARDS = ["pt2399-core", "transistor-preamp-staged"] as const

/** The circuit-module boards whose requirements an independent reviewer has approved. transistor-preamp-staged is not
 * here: its review (reviews/transistor-preamp-staged-requirements-verdict.md) required changes to the panel pots. */
const REVIEWED_CIRCUIT_MODULE_BOARDS = ["pt2399-core"] as const

describe("circuit-module boards: each approved board's requirements match an independent review", () => {
  for (const board of REVIEWED_CIRCUIT_MODULE_BOARDS) {
    test(board, async () => {
      const derived = await derive(board)
      expect(() =>
        checkRequirementsReview(derived.requirements, `boards/${board}/requirements-review.json`, REPO_FS),
      ).not.toThrow()
    })
  }
})

describe("circuit-module boards: every bought position carries a declared requirement", () => {
  for (const board of CIRCUIT_MODULE_BOARDS) {
    test(board, async () => {
      const derived = await derive(board)
      const bought = boughtIds(derived.circuit)
      expect(bought.length).toBeGreaterThan(0)
      const covered = [...new Set(derived.lines.flatMap((line) => line.componentIds))].sort()
      expect(covered).toEqual(bought)
      expect(Object.keys(derived.requirements.positions).sort()).toEqual(bought)
      expect(derived.requirements.operating).toEqual({
        ambientC: { min: 0, max: 40 }, statement: "low-voltage, low-power, indoor",
      })
      expect(derived.requirements.couplings).toEqual([])
    })
  }
})

describe("circuit-module boards: the roles and envelopes the circuits call for", () => {
  test("pt2399-core: the delay path's filter and integrator positions are audio-precision; U1 is the PT2399", async () => {
    const derived = await derive("pt2399-core")
    for (const id of ["lpf1_feedback_cap", "lpf2_feedback_cap", "op1_feedback_cap", "op2_feedback_cap",
      "lpf1_node_filter_cap", "regen_node_filter_cap", "output_node_filter_cap"]) {
      const found = position(derived, id)
      if (found.kind !== "role") throw new Error(`${id} is not a role position`)
      expect(found.role).toBe("audio-precision")
    }
    const chip = position(derived, "delay_ic")
    if (chip.kind !== "envelope") throw new Error("delay_ic is not an envelope position")
    expect(chip.envelope).toEqual({ named: "PT2399", parameters: [], audioPath: true, checks: {} })
  })

  test("transistor-preamp-staged: Q1-Q3 are any 2N3904, and the panel pots name their element", async () => {
    const derived = await derive("transistor-preamp-staged")
    for (const id of ["gain_transistor", "second_gain_transistor", "buffer_transistor"]) {
      const found = position(derived, id)
      if (found.kind !== "envelope") throw new Error(`${id} is not an envelope position`)
      expect(found.envelope.named).toBe("2N3904")
    }
    const named = ["drive_pot", "character_pot", "transformer_drive_pot"].map((id) => {
      const found = position(derived, id)
      if (found.kind !== "envelope") throw new Error(`${id} is not an envelope position`)
      return found.envelope.named
    })
    const shaft = ", 6.35 mm solid round shaft"
    expect(named).toEqual([
      `25K linear panel potentiometer${shaft}`, `1K linear panel potentiometer${shaft}`, `25K linear panel potentiometer${shaft}`,
    ])
    // The knobs the board orders fit only a 6.35 mm solid round shaft, so a different device must state both.
    for (const id of ["drive_pot", "character_pot", "transformer_drive_pot"]) {
      const found = position(derived, id)
      if (found.kind !== "envelope") throw new Error(`${id} is not an envelope position`)
      expect(found.envelope.parameters.map((p) => [p.name, p.min, p.max, p.equals])).toEqual([
        ["shaft-diameter-mm", 6.35, 6.35, undefined], ["shaft-type", undefined, undefined, "solid round"],
      ])
      expect(found.envelope.audioPath).toBe(true)
      expect(found.envelope.checks[found.envelope.named]?.kind).toBe("no-model")
    }
    // A panel pot's 3-pin header is a footprint line the tool declares, beside the pot's own envelope line.
    const headerLines = derived.lines.filter((line) => line.requirement.kind === "footprint" && line.componentIds.includes("drive_pot"))
    expect(headerLines.length).toBe(1)
  })
})
