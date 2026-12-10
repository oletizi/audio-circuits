import { describe, expect, test } from "bun:test"
import { buildBlock, CARD_BLOCKS } from "../../circuits/cat22/build.ts"
import { CAT22_MODEL_OVERRIDES } from "../../circuits/cat22/model-overrides.ts"
import type { ModelOverride } from "../../circuits/cat22/model-overrides.ts"
import type { SheetBlock, SheetPart } from "../../circuits/cat22/sheet/types.ts"

// The per-designator model override (U32): the compressor's shunt FETs Qn01 and Qn02, the
// attenuator's variable resistors, take SPF321_SHUNT; every other SPF321 position (Qn03, the
// make-up amplifier's input FET; Q180; Q708) keeps the printed type's mapping.

const ALL_PARTS: readonly SheetPart[] = CARD_BLOCKS.flatMap((b) => b.parts)

function part(designator: string): SheetPart {
  const found = ALL_PARTS.find((p) => p.designator === designator)
  if (found === undefined) throw new Error(`no part ${designator} on the card`)
  return found
}

// A block of the named parts alone: the semiconductors need no supplied values, so the
// block builds without the AOT resistors of the blocks they come from. Every net is a port,
// so a pin left alone by the cut is not a dangling net.
function blockOf(designators: readonly string[]): SheetBlock {
  const parts = designators.map(part)
  const ports = [...new Set(parts.flatMap((p) => Object.values(p.pins)))]
  return { block: "test_overrides", parts, ports, testPoints: [] }
}

function modelBuilt(designator: string, overrides?: Readonly<Record<string, ModelOverride>>): string {
  const p = part(designator)
  const network = buildBlock(blockOf([designator]), {}, overrides)
  const component = network.components.find((c) => c.id === p.role)
  if (component === undefined) throw new Error(`no component ${p.role}`)
  const model = component.units[0].spiceModel
  if (model === undefined) throw new Error(`component ${p.role} has no model`)
  return model
}

// A one-entry override table, test-only.
function testOverride(designator: string, model: string): Readonly<Record<string, ModelOverride>> {
  return { [designator]: { model, evidence: "Estimated", basis: "test-only override" } }
}

const SHUNT_FETS = ["Q101", "Q102", "Q201", "Q202", "Q301", "Q302", "Q401", "Q402"]
const OTHER_SPF321 = ["Q103", "Q203", "Q303", "Q403", "Q180", "Q708"]

describe("CAT22 per-designator model overrides", () => {
  test("every compressor shunt FET Qn01/Qn02 uses SPF321_SHUNT", () => {
    for (const d of SHUNT_FETS) expect(modelBuilt(d), d).toBe("SPF321_SHUNT")
  })

  test("Qn03, Q180 and Q708 still use SPF321", () => {
    for (const d of OTHER_SPF321) expect(modelBuilt(d), d).toBe("SPF321")
  })

  test("the table overrides exactly the eight shunt FETs, each an SPF321 on the card", () => {
    expect(Object.keys(CAT22_MODEL_OVERRIDES).sort()).toEqual([...SHUNT_FETS].sort())
    for (const d of SHUNT_FETS) expect(part(d).type, d).toBe("SPF321")
  })

  test("each override carries a non-empty basis and an evidence class", () => {
    const classes = ["Documented", "Derived", "Measured", "Simulated", "Estimated"]
    for (const [d, o] of Object.entries(CAT22_MODEL_OVERRIDES)) {
      expect(o.basis.trim().length, d).toBeGreaterThan(0)
      expect(classes, d).toContain(o.evidence)
    }
  })

  test("an override naming an unregistered model throws", () => {
    expect(() => modelBuilt("Q101", testOverride("Q101", "NO_SUCH_FET"))).toThrow("Unknown device model: NO_SUCH_FET")
  })

  test("an override whose model polarity differs from the part's throws", () => {
    expect(() => modelBuilt("Q101", testOverride("Q101", "BC168"))).toThrow(
      "CAT22 part Q101: a jfet cannot take npn model BC168")
    expect(() => modelBuilt("Q182", testOverride("Q182", "SPF321_SHUNT"))).toThrow(
      "CAT22 part Q182: a bjt cannot take njf model SPF321_SHUNT")
  })

  test("an override naming a designator the card does not carry throws", () => {
    expect(() => buildBlock(blockOf(["Q101"]), {}, testOverride("Q999", "SPF321_SHUNT"))).toThrow(
      "model override names Q999, which no part of the card carries")
  })
})
