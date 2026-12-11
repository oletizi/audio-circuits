import { describe, expect, test } from "bun:test"
import { CAT22_SUPPLIED } from "../../circuits/cat22/fitted-values.ts"
import { cat22Card, cat22CardWith } from "../../circuits/cat22/index.ts"
import { CAT22_MODEL_ADDITIONS } from "../../circuits/cat22/model-additions.ts"
import { abs } from "../../circuits/cat22/reference/ac.ts"
import { acSamples, FIXTURE_SWEEP, NOMINAL, referenceDeck, PERTURBATIONS, referenceNetwork, VARIANTS, withPerturbation } from "../../circuits/cat22/reference/network.ts"
import { VARIANT_IDS } from "../../circuits/cat22/reference/format.ts"

const options = { supplied: CAT22_SUPPLIED, composition: "encoder", mode: "record", bandsOff: [] } as const

describe("cat22CardWith", () => {
  test("with the standard additions it is the stock card", () => {
    expect(cat22CardWith(options, CAT22_MODEL_ADDITIONS)).toEqual(cat22Card(options))
  })
})

describe("variants", () => {
  test("VARIANTS covers every variant id", () => {
    expect(Object.keys(VARIANTS).sort()).toEqual([...VARIANT_IDS].sort())
    expect(VARIANTS["studio-trick"].label).toBe("Studio trick (estimated)")
    expect(VARIANTS.stock.bandsOff).toEqual([])
    expect(VARIANTS["studio-trick"].bandsOff).toEqual([1, 2])
    expect(VARIANTS["direct-path"].bandsOff).toEqual([1, 2, 3, 4])
    expect(VARIANTS["band-3"].bandsOff).toEqual([1, 2, 4])
    expect(VARIANTS["band-3"].internalCorrectnessOnly).toBe(true)
    expect(VARIANTS.stock.internalCorrectnessOnly).toBe(false)
    expect(VARIANTS["studio-trick"].internalCorrectnessOnly).toBe(false)
    for (const id of ["direct-path", "band-1", "band-2", "band-3", "band-4"] as const) {
      expect(VARIANTS[id].internalCorrectnessOnly).toBe(true)
    }
    expect(VARIANTS["direct-path"].label).toBe("Direct path (non-reference combination)")
    for (const n of [1, 2, 3, 4] as const) {
      expect(VARIANTS[`band-${n}`].label).toBe(`Band ${n} only (non-reference combination, internal correctness)`)
    }
  })

  test("band-3 drops R109, R209 and R409 only, and keeps every compressor's FETs and rectifier diodes", () => {
    const ids = new Set(referenceNetwork("band-3", NOMINAL).components.map((c) => c.id))
    for (const n of [1, 2, 4]) expect(ids.has(`compressor_band${n}_summation_mix_r`)).toBe(false)
    expect(ids.has("compressor_band3_summation_mix_r")).toBe(true)
    for (const n of [1, 2, 3, 4]) {
      for (const role of ["gain_element_shunt_fet1", "gain_element_shunt_fet2", "rectifier_diode_1", "rectifier_diode_2"]) {
        expect(ids.has(`compressor_band${n}_${role}`)).toBe(true)
      }
    }
  })
})

describe("perturbations", () => {
  test("ids are the nominal plus six", () => {
    expect(PERTURBATIONS.map((p) => p.id)).toEqual(
      ["nominal", "leakage-x0.1", "leakage-x10", "vto-2", "vto-4", "idss-1", "idss-2"])
    expect(NOMINAL.additionsScale).toBe(1)
  })

  test("the FET perturbations follow VTO and IDSS", () => {
    const by = (id: string) => {
      const p = PERTURBATIONS.find((q) => q.id === id)
      if (p === undefined) throw new Error(id)
      return p
    }
    expect(by("vto-4").fet.vto).toBe(-4)
    expect(by("vto-4").fet.beta).toBeCloseTo(0.0015 / 16, 12)
    expect(by("vto-2").fet.beta).toBeCloseTo(0.0015 / 4, 12)
    expect(by("idss-1").fet).toEqual({ vto: -3, beta: 0.001 / 9 })
    expect(by("idss-2").fet.beta).toBeCloseTo(0.002 / 9, 12)
    expect(by("leakage-x10").additionsScale).toBe(10)
    expect(by("leakage-x0.1").fet).toEqual(NOMINAL.fet)
    for (const p of PERTURBATIONS) if (!p.id.startsWith("leakage")) expect(p.additionsScale).toBe(1)
  })

  test("leakage scaling changes the additions' resistances", () => {
    const leak = (id: string) => {
      const p = PERTURBATIONS.find((q) => q.id === id)
      if (p === undefined) throw new Error(id)
      return referenceNetwork("stock", p).components.filter((c) => c.id.startsWith("model_leakage_"))
    }
    expect(leak("leakage-x10").length).toBeGreaterThan(0)
    expect(JSON.stringify(leak("leakage-x10"))).not.toEqual(JSON.stringify(leak("nominal")))
  })

  test("withPerturbation replaces VTO and BETA on the one model line and throws without it", () => {
    const deck = "* x\n.model SPF321_SHUNT NJF(VTO=-3 BETA=1.67E-4 LAMBDA=0)\n.end\n"
    const out = withPerturbation(deck, PERTURBATIONS.find((p) => p.id === "vto-4") ?? NOMINAL)
    expect(out).toContain("VTO=-4.000000000000e+0")
    expect(out).toContain("LAMBDA=0")
    expect(() => withPerturbation("* none\n.end\n", NOMINAL)).toThrow(/SPF321_SHUNT/)
  })
})

describe("referenceDeck", () => {
  const find = (id: string) => {
    const p = PERTURBATIONS.find((q) => q.id === id)
    if (p === undefined) throw new Error(id)
    return p
  }
  const fetLine = (deck: string): string => {
    const line = deck.split("\n").find((l) => /^\.model\s+SPF321_SHUNT\s/i.test(l))
    if (line === undefined) throw new Error("no SPF321_SHUNT line")
    return line
  }

  test("idss-1 changes BETA on the model line", () => {
    const a = referenceDeck("stock", NOMINAL, FIXTURE_SWEEP)
    const b = referenceDeck("stock", find("idss-1"), FIXTURE_SWEEP)
    expect(fetLine(b)).not.toEqual(fetLine(a))
    expect(fetLine(b).toLowerCase()).toContain(`beta=${(0.001 / 9).toExponential(12)}`)
  })

  test("leakage-x10 leaves the model line alone but changes the deck", () => {
    const a = referenceDeck("stock", NOMINAL, FIXTURE_SWEEP)
    const b = referenceDeck("stock", find("leakage-x10"), FIXTURE_SWEEP)
    expect(fetLine(b)).toEqual(fetLine(a))
    expect(b).not.toEqual(a)
  })
})

describe("acSamples", () => {
  const pin4 = (): string => {
    const net = referenceNetwork("stock", NOMINAL).ports.pin_4
    if (net === undefined) throw new Error("no pin_4")
    return net
  }

  test("grid index 17 (labelled 1000) reproduces the refit phase table's stock pin 4 magnitude", async () => {
    const samples = await acSamples("stock", NOMINAL, [pin4()])
    expect(samples).toHaveLength(31)
    expect(samples[17].hz).toBeCloseTo(20 * 10 ** 1.7, 6)
    expect(Math.abs(20 * Math.log10(abs(samples[17].at(pin4()))) - 14.20)).toBeLessThan(0.01)
  }, 600_000)

  test("explicit frequencies are probed exactly", async () => {
    const samples = await acSamples("stock", NOMINAL, [pin4()], [1000])
    expect(samples).toHaveLength(1)
    expect(samples[0].hz).toBeCloseTo(1000, 6)
  }, 600_000)
})
