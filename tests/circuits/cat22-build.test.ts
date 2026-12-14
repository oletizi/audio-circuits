import { describe, expect, test } from "bun:test"
import { buildBlock, CAT22_DESIGNATORS, joinBlocks, TYPE_MODELS } from "../../circuits/cat22/build.ts"
import { aot, bjt, diode, res } from "../../circuits/cat22/sheet/parts.ts"
import { COMPRESSOR_BAND1, COMPRESSORS } from "../../circuits/cat22/sheet/compressors.ts"
import { BAND1_FILTER, INPUT_STAGES } from "../../circuits/cat22/sheet/io-and-filters.ts"
import { METER_AMPLIFIER } from "../../circuits/cat22/sheet/summation-and-outputs.ts"
import type { SheetBlock, SheetPart } from "../../circuits/cat22/sheet/types.ts"
import type { Component } from "../../lib/model/types.ts"
import { deviceModel } from "../../lib/sim/models/index.ts"

// buildBlock turns a SheetBlock (circuits/cat22/sheet/) into a Network: ids are the parts'
// semantic roles, values are the printed ones, a transistor or diode type goes to its
// registered model through TYPE_MODELS, and a part with no value on the sheet (AOT or
// unprinted) takes one from SuppliedValues or throws.

function component(block: SheetBlock, role: string, supplied = {}): Component {
  const found = buildBlock(block, supplied).components.find((c) => c.id === role)
  if (found === undefined) throw new Error(`no component ${role}`)
  return found
}

// STRUCTURAL PLACEHOLDER, test-only: band 1's AOT resistors get "10k" so the block builds; no
// simulation reads them.
const COMPRESSOR_BAND1_SUPPLIED = { R101: "10k", R102: "10k", R111: "10k", R112: "10k", R117: "10k" }

function block(parts: readonly SheetPart[], ports: readonly string[]): SheetBlock {
  return { block: "test_block", parts, ports, testPoints: [] }
}

describe("buildBlock: values", () => {
  test("an unprinted part with no supplied value throws, naming it", () => {
    expect(() => buildBlock(INPUT_STAGES)).toThrow(
      new Error("CAT22 part R502 has no value (unprinted): pass it in SuppliedValues"))
  })

  test("an AOT part with no supplied value throws, naming it", () => {
    const b = block([aot("R101", "test_trim_r", "O1", "x", "gnd"), res("R1", "test_r", "1K", "O1", "x", "gnd")],
      ["x", "gnd"])
    expect(() => buildBlock(b)).toThrow(new Error("CAT22 part R101 has no value (aot): pass it in SuppliedValues"))
  })

  test("a supplied value is used for an unprinted part", () => {
    expect(component(INPUT_STAGES, "input_stages_base_series_r", { R502: "22K" }).parameters).toEqual({ ohms: 22e3 })
  })

  test("printed values parse, a bare-µF capacitor print with its explicit unit", () => {
    expect(component(BAND1_FILTER, "band1_filter_series_r_input").parameters).toEqual({ ohms: 301e3 })
    expect(component(BAND1_FILTER, "band1_filter_feedback_c").parameters).toEqual({ farads: 0.01e-6 })
    expect(component(BAND1_FILTER, "band1_filter_shunt_c").parameters).toEqual({ farads: 4700e-12 })
  })

  test("the block's ports are its declared nets", () => {
    expect(buildBlock(BAND1_FILTER).ports).toEqual(
      { tp33: "tp33", pin_f: "pin_f", tp78: "tp78", rail_18v: "rail_18v", gnd: "gnd" })
  })
})

describe("buildBlock: device types", () => {
  test("printed types map to the registered models", () => {
    const supplied = { R502: "22K" }
    const model = (role: string) => component(INPUT_STAGES, role, supplied).units[0].spiceModel
    expect(model("input_stages_amp_input_q")).toBe("BC169") // BC169C
    expect(model("input_stages_amp_output_q")).toBe("2N4058")
    expect(model("input_stages_follower_q")).toBe("2N4058") // BC214, PNP
    expect(component(BAND1_FILTER, "band1_filter_follower_fet").units[0].spiceModel).toBe("SPF321")
    expect(component(BAND1_FILTER, "band1_filter_buffer_q").units[0].spiceModel).toBe("BC168")
  })

  test("SFD108 maps to its registered model, and each compressor's Dn07 takes it", () => {
    const entry = TYPE_MODELS.SFD108
    expect("unmodelled" in entry).toBe(false)
    if ("unmodelled" in entry) return
    expect(entry.model).toBe("SFD108")
    expect(entry.polarity).toBe("diode")
    for (const [n, sheet] of COMPRESSORS.entries()) {
      const d07 = sheet.parts.find((p) => p.designator === `D${n + 1}07`)
      expect(d07?.type, `D${n + 1}07`).toBe("SFD108")
    }
    const built = buildBlock(COMPRESSOR_BAND1, COMPRESSOR_BAND1_SUPPLIED).components
      .find((c) => c.id === "compressor_band1_rectifier_integrator_diode_2")
    expect(built?.units[0].spiceModel).toBe("SFD108")
  })

  test("pins carry the sheet's nets", () => {
    const q = component(BAND1_FILTER, "band1_filter_buffer_q")
    expect(q.units[0].pins).toEqual({
      base: { kind: "net", net: "pin_f" }, collector: { kind: "net", net: "rail_18v" },
      emitter: { kind: "net", net: "tp78" },
    })
  })

  test("a printed type with no mapping throws: no default model", () => {
    const b = block([bjt("Q1", "test_q", "XYZ999", "O1", { base: "b", collector: "c", emitter: "gnd" }),
      res("R1", "test_r", "1K", "O1", "b", "c")], ["c", "gnd"])
    expect(() => buildBlock(b)).toThrow(/Q1.*XYZ999/)
  })

  test("every mapping names a registered model of the right kind and polarity", () => {
    for (const [type, entry] of Object.entries(TYPE_MODELS)) {
      if ("unmodelled" in entry) continue // the next test
      const spice = deviceModel(entry.model).spice
      const declared = /^\.model\s+\S+\s+(?<p>NPN|PNP|NJF|PJF|D)\b/im.exec(spice)?.groups?.p
      const expected = { npn: "NPN", pnp: "PNP", njf: "NJF", diode: "D" }[entry.polarity]
      expect(declared, type).toBe(expected)
      expect(entry.basis.length, type).toBeGreaterThan(0)
    }
  })
})

describe("buildBlock: printed types with no model", () => {
  test("an unmodelled type names no registered model and states why", () => {
    const unmodelled = Object.entries(TYPE_MODELS).filter(([, e]) => "unmodelled" in e)
    expect(unmodelled.map(([t]) => t).sort()).toEqual(["BFR40", "BFR80", "BZY88 C6V8", "BZY88 C9V1", "IS920"])
    for (const [type, entry] of unmodelled) {
      expect(() => deviceModel(type), type).toThrow(/Unknown device model/)
      expect(entry.basis.length, type).toBeGreaterThan(0)
    }
  })

  test("a part of an unmodelled type is built under its printed type, so a simulation reaching it throws", () => {
    const b = block([diode("D1", "test_d", "IS920", "O1", "a", "gnd"), res("R1", "test_r", "1K", "O1", "a", "gnd")],
      ["a", "gnd"])
    expect(component(b, "test_d").units[0].spiceModel).toBe("IS920")
  })

  test("an unmodelled diode type on a transistor is refused by kind", () => {
    const b = block([bjt("Q1", "test_q", "IS920", "O1", { base: "b", collector: "c", emitter: "gnd" }),
      res("R1", "test_r", "1K", "O1", "b", "c")], ["c", "gnd"])
    expect(() => buildBlock(b)).toThrow(/Q1.*bjt cannot take diode/)
  })
})

describe("buildBlock: the unprinted transistor ?M9-1", () => {
  test("its polarity is on the sheet part", () => {
    const part = METER_AMPLIFIER.parts.find((p) => p.designator === "?M9-1")
    expect(part?.polarity).toBe("pnp")
    expect(part?.type).toBeUndefined()
  })

  test("with no supplied model it throws the brief's message", () => {
    expect(() => buildBlock(METER_AMPLIFIER, { R583: "344" })).toThrow(
      new Error("CAT22 part ?M9-1 has no value (unprinted): pass it in SuppliedValues"))
  })

  test("a supplied model of the wrong polarity throws", () => {
    expect(() => buildBlock(METER_AMPLIFIER, { R583: "344", "?M9-1": "BC168" })).toThrow(/\?M9-1.*pnp.*BC168/i)
  })

  test("a supplied model of the right polarity is used", () => {
    const q = component(METER_AMPLIFIER, "meter_amplifier_output_q", { R583: "344", "?M9-1": "2N4058" })
    expect(q.units[0].spiceModel).toBe("2N4058")
  })

  test("a supplied name that is not a registered model throws", () => {
    expect(() => buildBlock(METER_AMPLIFIER, { R583: "344", "?M9-1": "NOPE" })).toThrow(/NOPE/)
  })
})

describe("joinBlocks", () => {
  test("a net shared by two blocks must be a declared port of both", () => {
    const a = block([res("R1", "a_r", "1K", "O1", "shared", "gnd")], ["gnd"])
    const b = { ...block([res("R2", "b_r", "1K", "O1", "shared", "gnd")], ["shared", "gnd"]), block: "b_block" }
    expect(() => joinBlocks("joined", [a, b])).toThrow(/shared/)
  })
})

describe("CAT22_DESIGNATORS", () => {
  test("maps semantic ids to the sheet's designators", () => {
    expect(CAT22_DESIGNATORS["input_stages_base_series_r"]).toBe("R502")
    expect(CAT22_DESIGNATORS["band1_filter_follower_fet"]).toBe("Q180")
    expect(CAT22_DESIGNATORS["meter_amplifier_output_q"]).toBe("?M9-1")
  })
})
