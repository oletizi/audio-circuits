import { describe, expect, test } from "bun:test"
import { DIELECTRIC_LIST } from "../../tools/bom/catalog.ts"
import { ROLE_LIST, ROLES } from "../../tools/bom/roles.ts"
import {
  canonicalRequirementsJson,
  declaredRequirements,
  enforcedHeightMaxMm,
  requirementLabel,
} from "../../tools/bom/requirements.ts"
import type { BoardRequirements, PositionRequirement } from "../../tools/bom/requirements.ts"

const OPERATING = { ambientC: { min: 0, max: 40 }, statement: "Low-voltage indoor device (test fixture)." }

function board(positions: Record<string, unknown>): Record<string, unknown> {
  return { positions, couplings: [], operating: OPERATING }
}

async function declare(value: unknown): Promise<BoardRequirements> {
  return declaredRequirements({ bomRequirements: () => value }, "test-module")
}

describe("ROLES", () => {
  test("ROLES carries the spec table", () => {
    expect([...ROLE_LIST]).toEqual(["audio-precision", "audio-coupling", "supply", "control", "precision-reference"])
    expect(ROLES["audio-precision"].capacitor).toEqual({ dielectrics: ["C0G", "film"], maxTolerancePercent: 5 })
    expect(ROLES["audio-precision"].resistorMaxTolerancePercent).toBe(1)
    expect(ROLES["audio-coupling"].capacitor.dielectrics).toEqual(["C0G", "film", "electrolytic", "bipolar-electrolytic"])
    expect(ROLES["audio-coupling"].capacitor.maxTolerancePercent).toBe(100)
    expect(ROLES["audio-coupling"].resistorMaxTolerancePercent).toBe(5)
    expect(ROLES.supply.capacitor).toEqual({ dielectrics: [...DIELECTRIC_LIST], maxTolerancePercent: 20 })
    expect(ROLES.supply.resistorMaxTolerancePercent).toBe(5)
    expect(ROLES.control.capacitor).toEqual({ dielectrics: [...DIELECTRIC_LIST], maxTolerancePercent: 20 })
    expect(ROLES.control.resistorMaxTolerancePercent).toBe(5)
    expect(ROLES["precision-reference"].capacitor).toEqual(ROLES["audio-precision"].capacitor)
    expect(ROLES["precision-reference"].resistorMaxTolerancePercent).toBe(1)
    for (const role of ROLE_LIST) expect(ROLES[role].protects.length).toBeGreaterThan(0)
  })
})

describe("declaredRequirements", () => {
  test("reads a well-formed export", async () => {
    const result = await declare(
      board({
        c1: {
          kind: "role",
          role: "audio-precision",
          constraints: [{ kind: "tolerance", maxPercent: 2, source: "analog.md 6.4" }],
          why: "filter timing",
        },
      }),
    )
    expect(Object.keys(result.positions)).toEqual(["c1"])
    expect(result.operating.ambientC.max).toBe(40)
  })

  test("refuses a missing export and a non-function export, naming the module", async () => {
    await expect(declaredRequirements({}, "mod.ts")).rejects.toThrow(/mod\.ts.*no "bomRequirements" export/)
    await expect(declaredRequirements({ bomRequirements: 3 }, "mod.ts")).rejects.toThrow(/mod\.ts.*not a function/)
  })

  test("refuses a constraint without a source", async () => {
    await expect(
      declare(
        board({
          c1: { kind: "role", role: "supply", constraints: [{ kind: "tolerance", maxPercent: 2 }], why: "x" },
        }),
      ),
    ).rejects.toThrow(/test-module.*source/)
  })

  test("refuses an unknown constraint kind, naming the vocabulary", async () => {
    await expect(
      declare(
        board({
          c1: {
            kind: "role",
            role: "supply",
            constraints: [{ kind: "effective-capacitance", min: 1, source: "s" }],
            why: "x",
          },
        }),
      ),
    ).rejects.toThrow(/tolerance, dielectric, esr, volts.*deliberate edit with a test/s)
  })

  test("refuses an unknown role", async () => {
    await expect(
      declare(board({ c1: { kind: "role", role: "flashy", constraints: [], why: "x" } })),
    ).rejects.toThrow(/flashy.*audio-precision/s)
  })

  test("refuses an envelope parameter with neither bound nor equals", async () => {
    await expect(
      declare(
        board({
          u1: {
            kind: "envelope",
            envelope: {
              named: "TL072",
              parameters: [{ name: "gbw", unit: "Hz", source: "s" }],
              audioPath: true,
              checks: {},
            },
            why: "x",
          },
        }),
      ),
    ).rejects.toThrow(/gbw.*equals.*min.*max/s)
  })

  test("refuses an envelope parameter with both equals and a bound", async () => {
    await expect(
      declare(
        board({
          u1: {
            kind: "envelope",
            envelope: {
              named: "TL072",
              parameters: [{ name: "pins", unit: "", equals: "8", min: 1, source: "s" }],
              audioPath: false,
              checks: {},
            },
            why: "x",
          },
        }),
      ),
    ).rejects.toThrow(/pins.*both/s)
  })

  test("accepts an envelope with no parameters and a no-model check", async () => {
    const result = await declare(
      board({
        q1: {
          kind: "envelope",
          envelope: { named: "2N3904", parameters: [], audioPath: true, checks: { gain: { kind: "no-model", why: "no model" } } },
          why: "x",
        },
      }),
    )
    expect(result.positions["q1"]?.kind).toBe("envelope")
  })

  test("refuses a coupling of an unknown kind", async () => {
    await expect(
      declaredRequirements(
        {
          bomRequirements: () => ({
            positions: {},
            couplings: [{ kind: "mystery", regulator: "u", capacitor: "c", source: "s" }],
            operating: OPERATING,
          }),
        },
        "mod.ts",
      ),
    ).rejects.toThrow(/output-capacitor-stability/)
  })
})

describe("requirementLabel", () => {
  test("separates the same role with different constraints", async () => {
    const result = await declare(
      board({
        a: { kind: "role", role: "audio-precision", constraints: [], why: "x" },
        b: {
          kind: "role",
          role: "audio-precision",
          constraints: [{ kind: "tolerance", maxPercent: 2, source: "s" }],
          why: "x",
        },
      }),
    )
    const a = result.positions["a"]
    const b = result.positions["b"]
    if (a === undefined || b === undefined) throw new Error("fixture lost a position")
    expect(requirementLabel(a)).not.toBe(requirementLabel(b))
    expect(requirementLabel(a)).toBe("audio-precision")
    expect(requirementLabel(b)).toBe("audio-precision tol<=2%")
  })

  test("orders constraints by kind and labels dielectric, esr and volts", () => {
    const requirement: PositionRequirement = {
      kind: "role",
      role: "audio-precision",
      constraints: [
        { kind: "volts", min: 25, source: "s" },
        { kind: "dielectric", allowed: ["C0G"], source: "s" },
        { kind: "esr", minOhms: 0.1, maxOhms: 1, source: "s" },
        { kind: "tolerance", maxPercent: 2, source: "s" },
      ],
      why: "x",
    }
    expect(requirementLabel(requirement)).toBe("audio-precision tol<=2% dielectric=C0G esr>=0.1,<=1 volts>=25")
  })

  test("labels an envelope, with +alt only when it has parameters", () => {
    const tier1: PositionRequirement = {
      kind: "envelope",
      envelope: { named: "2N3904", parameters: [], audioPath: false, checks: {} },
      why: "x",
    }
    const alt: PositionRequirement = {
      kind: "envelope",
      envelope: { named: "TL072", parameters: [{ name: "gbw", unit: "Hz", min: 1, source: "s" }], audioPath: true, checks: {} },
      why: "x",
    }
    expect(requirementLabel(tier1)).toBe("envelope:2N3904")
    expect(requirementLabel(alt)).toBe("envelope:TL072+alt")
  })

  test("labels a footprint position and the parser reads it", async () => {
    expect(requirementLabel({ kind: "footprint", why: "x" })).toBe("footprint")
    const result = await declare(board({ j1: { kind: "footprint", why: "header" } }))
    expect(result.positions["j1"]).toEqual({ kind: "footprint", why: "header" })
    await expect(declare(board({ j1: { kind: "bogus", why: "x" } }))).rejects.toThrow(/"role", an "envelope" or a "footprint"/)
  })
})

describe("canonicalRequirementsJson", () => {
  test("canonical JSON ignores key order", async () => {
    const one = await declare({
      positions: { c1: { kind: "role", role: "supply", constraints: [], why: "w" } },
      couplings: [],
      operating: OPERATING,
    })
    const two = await declare({
      operating: { statement: OPERATING.statement, ambientC: { max: 40, min: 0 } },
      couplings: [],
      positions: { c1: { why: "w", constraints: [], role: "supply", kind: "role" } },
    })
    expect(canonicalRequirementsJson(one)).toBe(canonicalRequirementsJson(two))
    expect(canonicalRequirementsJson(one)).toContain('{"couplings":[],"operating":{"ambientC":{"max":40,"min":0}')
  })

  test("keeps declared array order, so reordering constraints changes the bytes", async () => {
    const t = { kind: "tolerance", maxPercent: 2, source: "s" }
    const v = { kind: "volts", min: 25, source: "s" }
    const make = (constraints: unknown[]) =>
      declare(board({ c1: { kind: "role", role: "supply", constraints, why: "w" } }))
    expect(canonicalRequirementsJson(await make([t, v]))).not.toBe(canonicalRequirementsJson(await make([v, t])))
  })
})

describe("unsatisfiable bounds are refused", () => {
  const withConstraint = (constraint: Record<string, unknown>) =>
    board({ c1: { kind: "role", role: "supply", constraints: [{ ...constraint, source: "s" }], why: "x" } })
  const withParameter = (parameter: Record<string, unknown>) =>
    board({
      q1: {
        kind: "envelope",
        envelope: { named: "2N3904", parameters: [{ unit: "A", source: "s", ...parameter }], audioPath: true, checks: {} },
        why: "x",
      },
    })

  test("an esr whose minOhms is above its maxOhms", async () => {
    await expect(declare(withConstraint({ kind: "esr", minOhms: 2, maxOhms: 1 }))).rejects.toThrow(/minOhms 2 above maxOhms 1/)
  })

  test("an esr minShownByStatedMax with no minOhms, or that is not a string", async () => {
    await expect(declare(withConstraint({ kind: "esr", maxOhms: 1, minShownByStatedMax: "a" }))).rejects.toThrow(/no minOhms/)
    await expect(declare(withConstraint({ kind: "esr", minOhms: 0.1, minShownByStatedMax: 3 }))).rejects.toThrow(/minShownByStatedMax/)
  })

  test("an envelope parameter whose min is above its max", async () => {
    await expect(declare(withParameter({ name: "ic", min: 5, max: 1 }))).rejects.toThrow(/min 5 above max 1/)
  })

  test("a tolerance maxPercent that is zero or negative", async () => {
    await expect(declare(withConstraint({ kind: "tolerance", maxPercent: 0 }))).rejects.toThrow(/maxPercent is 0/)
    await expect(declare(withConstraint({ kind: "tolerance", maxPercent: -1 }))).rejects.toThrow(/maxPercent is -1/)
  })

  test("a negative volts min", async () => {
    await expect(declare(withConstraint({ kind: "volts", min: -5 }))).rejects.toThrow(/min is -5/)
  })
})

describe("bodyHeightMaxMm.waivedForPrototype (G403)", () => {
  const height = (extra: Record<string, unknown>): Record<string, unknown> =>
    ({ ...board({}), bodyHeightMaxMm: { value: 11, source: "invented census", ...extra } })

  test("a waived bound is read, and the fit check enforces no bound", async () => {
    const waived = await declare(height({ waivedForPrototype: "invented waiver" }))
    expect(waived.bodyHeightMaxMm?.waivedForPrototype).toBe("invented waiver")
    expect(enforcedHeightMaxMm(waived)).toBeUndefined()
    const kept = await declare(height({}))
    expect(kept.bodyHeightMaxMm?.waivedForPrototype).toBeUndefined()
    expect(enforcedHeightMaxMm(kept)).toBe(11)
    expect(enforcedHeightMaxMm(await declare(board({})))).toBeUndefined()
  })

  test("a waiver that is not a string is refused", async () => {
    await expect(declare(height({ waivedForPrototype: true }))).rejects.toThrow(/waivedForPrototype/)
  })
})
