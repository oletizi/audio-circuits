/**
 * The carrier loopback's rulings (h7 carrier loopback plan, Task 1). Every ruled value is a constant in
 * `circuits/h7-platform/carrier-rulings.ts` that carries its ruling id; the id is a heading in
 * `docs/h7-platform/decisions.md`, labelled a controller ruling with a cost if wrong; every `file:line`
 * it cites exists and is not blank. The attenuator's and the 5 V supply's arithmetic is recomputed here
 * from the data-sheet figures the constants carry, so a changed value or figure shows here.
 */
import { describe, expect, test } from "bun:test"
import fs from "node:fs"
import path from "node:path"
import { isPrefixedBy } from "../../lib/model/index.ts"
import { DESIGNATORS as CARRIER_DESIGNATOR_MAP } from "../../circuits/h7-platform/carrier-board.ts"
import { CUT_ONE_PREFIX, cutOneBlock } from "../../circuits/h7-platform/carrier/cut-one.ts"
import {
  CARRIER_BLOCKS, CARRIER_CODEC_SUPPLY, CARRIER_DESIGNATORS, CARRIER_PF_TRIP_NET, LOOPBACK_ATTENUATOR,
  LOOPBACK_FORM, UNUSED_DAC_LEG,
} from "../../circuits/h7-platform/carrier-rulings.ts"
import type { RuledConstant } from "../../circuits/h7-platform/pedal-rulings.ts"
import { DESIGNATORS as PEDAL_DESIGNATORS } from "../../circuits/h7-platform/pedal-board.ts"
import { pfBlock } from "../../circuits/h7-platform/pedal/pf.ts"
import { decisionsCitationProblems } from "./h7-pedal-provenance.ts"

const REPO = path.join(import.meta.dir, "../..")
const DECISIONS = fs.readFileSync(path.join(REPO, "docs/h7-platform/decisions.md"), "utf8")
const OPEN_ITEMS = fs.readFileSync(path.join(REPO, "docs/h7-platform/open-items.md"), "utf8")

const RULED: ReadonlyArray<readonly [string, RuledConstant]> = [
  ["CR-CARRIER-LOOPBACK-FORM", LOOPBACK_FORM],
  ["CR-CARRIER-LOOPBACK-ATTENUATOR", LOOPBACK_ATTENUATOR],
  ["CR-CARRIER-UNUSED-DAC-LEG", UNUSED_DAC_LEG],
  ["CR-CARRIER-CODEC-SUPPLY", CARRIER_CODEC_SUPPLY],
  ["CR-CARRIER-PF-TRIP", CARRIER_PF_TRIP_NET],
  ["CR-CARRIER-BLOCKS", CARRIER_BLOCKS],
  ["CR-CARRIER-DESIGNATORS", CARRIER_DESIGNATORS],
]

/** The body of `### <id>` in decisions.md, up to the next heading. Throws when the heading is absent or repeated. */
function entry(id: string): string {
  const lines = DECISIONS.split("\n")
  const starts = lines.flatMap((line, i) => (line === `### ${id}` ? [i] : []))
  if (starts.length !== 1) throw new Error(`decisions.md has ${starts.length} headings "### ${id}"; expected exactly one`)
  const start = starts[0] ?? 0
  const rest = lines.slice(start + 1)
  const end = rest.findIndex((line) => line.startsWith("#"))
  return rest.slice(0, end === -1 ? rest.length : end).join("\n")
}

/** The text of a `path:line` citation, relative to the repository; a decisions.md one carries ` (<ID>)` after it. */
function cited(source: string): string {
  const match = /^(.+?):(\d+)(?: \([^)\s]+\))?$/.exec(source)
  if (match === null) throw new Error(`"${source}" is not a path:line citation`)
  const [, file, line] = match
  if (file === undefined || line === undefined) throw new Error(`"${source}" did not parse`)
  const lines = fs.readFileSync(path.join(REPO, file), "utf8").split("\n")
  const text = lines[Number(line) - 1]
  if (text === undefined) throw new Error(`${source}: the file has only ${lines.length} lines`)
  return text
}

const close = (a: number, b: number, tolerance: number): boolean => Math.abs(a - b) <= tolerance

/** The contract's VIN_MOD `limits.minV` in volts, read from module-interface.json; throws on any other shape. */
function contractVinModMinV(): number {
  const raw: unknown = JSON.parse(fs.readFileSync(path.join(REPO, "circuits/h7-platform/module-interface.json"), "utf8"))
  if (typeof raw !== "object" || raw === null || !("rails" in raw) || !Array.isArray(raw.rails)) {
    throw new Error("module-interface.json has no rails array; the codec LDO's input minimum is compared with rails[VIN_MOD].limits.minV")
  }
  const rail: unknown = raw.rails.find((r: unknown) => typeof r === "object" && r !== null && "net" in r && r.net === "VIN_MOD")
  const minV = typeof rail === "object" && rail !== null && "limits" in rail && typeof rail.limits === "object" && rail.limits !== null && "minV" in rail.limits ? rail.limits.minV : undefined
  const value = typeof minV === "object" && minV !== null && "value" in minV ? minV.value : undefined
  const unit = typeof minV === "object" && minV !== null && "unit" in minV ? minV.unit : undefined
  if (typeof value !== "number" || unit !== "V") throw new Error("module-interface.json rails[VIN_MOD].limits.minV is not a number in V")
  return value
}
const parallel = (a: number, b: number): number => (a * b) / (a + b)

describe("every carrier ruled constant", () => {
  for (const [id, constant] of RULED) {
    test(`${id}: the constant carries it, and decisions.md has it as a controller ruling with a cost`, () => {
      expect(constant.ruling).toBe(id)
      const body = entry(id)
      expect(body).toContain("Controller ruling (the owner may override)")
      expect(body).toContain("Costs if wrong:")
      expect(constant.sources.length).toBeGreaterThan(0)
      for (const source of constant.sources) expect(cited(source).trim().length).toBeGreaterThan(0)
      for (const source of constant.sources) expect(decisionsCitationProblems(source)).toEqual([])
    })
  }

  test("each data-sheet figure names its document, revision, page and fetch URL", () => {
    const sheets = [
      ...Object.values(LOOPBACK_ATTENUATOR.datasheet), ...Object.values(CARRIER_CODEC_SUPPLY.datasheet),
      UNUSED_DAC_LEG.datasheet,
    ]
    for (const sheet of sheets) {
      expect(sheet.cite).toMatch(/^TI (SLAS533B \(rev\. March 2008\)|SBVS121E \(rev\. May 2015\)) p\. \d+, .+; https:\/\/www\.ti\.com\/lit\/ds\/symlink\/(pcm3060|tps7a49)\.pdf$/)
    }
  })
})

describe("CR-CARRIER-LOOPBACK-FORM and the blocks", () => {
  test("analog, each channel's DAC leg back into its own ADC input; three pedal blocks included", () => {
    expect(LOOPBACK_FORM.form).toBe("analog")
    expect(LOOPBACK_FORM.includedPedalBlocks).toEqual(["codec_sup", "codec", "sai_iso"])
    expect(LOOPBACK_FORM.notCarried).toEqual(["in_fe", "adc_drv", "out"])
    expect(cited("docs/h7-platform/architecture.md:359")).toContain("the SAI slave locks to the loopback clocks")
  })

  test("six blocks, in page order", () => {
    expect(CARRIER_BLOCKS.blocks).toEqual(["carrier", "codec_5v", "codec_sup", "codec", "sai_iso", "loopback"])
  })

  test("CARRIER-LOOPBACK-FORM is moved to form chosen, gain conditional until bring-up", () => {
    const row = OPEN_ITEMS.split("\n").find((l) => l.startsWith("| CARRIER-LOOPBACK-FORM |"))
    if (row === undefined) throw new Error("open-items.md has no CARRIER-LOOPBACK-FORM row")
    expect(row).toContain("form chosen (CR-CARRIER-LOOPBACK-FORM); the gain conditional until bring-up")
  })
})

describe("CR-CARRIER-LOOPBACK-ATTENUATOR, recomputed", () => {
  const a = LOOPBACK_ATTENUATOR
  const d = a.datasheet
  const vcc = a.vcc
  const dacLegFsVpp = d.dacFullScaleDifferential.perVcc * vcc / 2
  const adcFsVpp = d.adcFullScale.perVcc * vcc
  const ra = a.seriesOhm
  const rb = a.shuntOhm
  const tol = a.resistorTolerance
  const biasThevenin = parallel(a.bias.topOhm, a.bias.bottomOhm)

  test("the channels: VOUTx+ through the series resistor to VINx, the shunt to VBIAS_x, as AIO-10 builds it", () => {
    expect(a.channels).toEqual([
      { channel: "L", dacLeg: "VOUTL+", adcInput: "VINL", bias: "VBIAS_L" },
      { channel: "R", dacLeg: "VOUTR+", adcInput: "VINR", bias: "VBIAS_R" },
    ])
    expect(a.bias).toEqual({ rail: "5V_A_CODEC", topOhm: 2.0e3, bottomOhm: 2.0e3, tolerance: 0.001, farads: 10e-6 })
    expect(cited("docs/h7-platform/schematic-checklist.md:160")).toContain("2 × 2.00 kΩ 0.1 %")
    expect(cited("docs/h7-platform/schematic-checklist.md:92")).toContain("No other connection to VCOM")
  })

  test("full scales at 5.024 V: the DAC leg 4.019 Vp-p, the ADC 3.014 Vp-p (analog.md:73)", () => {
    expect(vcc).toBe(5.024)
    expect(cited("docs/h7-platform/analog.md:73")).toContain("ADC full scale 0.6 × 5.024 = **3.014 Vp-p**")
    // The DAC's 1.6 VCC differential full scale, cross-checked against the same line as the ADC's.
    expect(cited("docs/h7-platform/analog.md:73")).toContain("DAC full scale (differential) 1.6 × 5.024 = **8.038 Vp-p**")
    expect(close(d.dacFullScaleDifferential.perVcc * vcc, 8.038, 5e-4)).toBe(true)
    expect(close(d.adcFullScale.perVcc * vcc, 3.014, 5e-4)).toBe(true)
    expect(close(dacLegFsVpp, 4.0192, 1e-9)).toBe(true)
    expect(close(adcFsVpp, 3.0144, 1e-9)).toBe(true)
  })

  test("the DAC's minimum load is met by the series resistor alone, at its low tolerance", () => {
    expect(ra * (1 - tol)).toBeGreaterThanOrEqual(d.dacMinLoad.ohms)
  })

  test("the nominal ADC peak at DAC full scale, with the typical 10 kOhm input resistance", () => {
    const gain = parallel(rb, d.adcInputResistance.ohms) / (ra + parallel(rb, d.adcInputResistance.ohms))
    expect(close(gain, a.adcPeakAtDacFullScale.nominalGain, 5e-6)).toBe(true)
    expect(close(gain * dacLegFsVpp, a.adcPeakAtDacFullScale.nominalVpp, 5e-4)).toBe(true)
    expect(close(20 * Math.log10((gain * dacLegFsVpp) / adcFsVpp), a.adcPeakAtDacFullScale.nominalDbfs, 0.005)).toBe(true)
  })

  test("the bound: input resistance open, resistors at tolerance, the bias Thevenin in series, both gain errors at maximum", () => {
    const shunt = rb * (1 + tol) + biasThevenin
    const gain = shunt / (ra * (1 - tol) + shunt)
    expect(close(gain, a.adcPeakAtDacFullScale.boundGain, 5e-6)).toBe(true)
    const fraction = (gain * dacLegFsVpp / adcFsVpp) * (1 + d.dacGainError.maxFraction) * (1 + d.adcGainError.maxFraction)
    expect(close(fraction, a.adcPeakAtDacFullScale.boundFractionOfFullScale, 5e-5)).toBe(true)
    expect(fraction).toBeLessThan(1)
  })

  test("the bound with the DAC gain error, about 2.25 Vp-p, is within SLAS533B's recommended 3 Vpp analog input level", () => {
    // SLAS533B p. 2 prints the 3 Vpp in the NOM column, with no MIN or MAX (`recommendedInputLevel`'s comment).
    expect(d.recommendedInputLevel.cite).toContain("p. 2, Recommended Operating Conditions, analog input level (3 Vpp")
    const boundVpp = a.adcPeakAtDacFullScale.boundGain * dacLegFsVpp * (1 + d.dacGainError.maxFraction)
    expect(close(boundVpp, 2.25, 0.005)).toBe(true)
    expect(boundVpp).toBeLessThanOrEqual(d.recommendedInputLevel.nominalVpp)
  })

  test("control: the bound's gain magnitude over frequency peaks at DC, so the DC figure bounds the band", () => {
    const shuntDc = rb * (1 + tol) + biasThevenin
    const dcGain = shuntDc / (ra * (1 - tol) + shuntDc)
    let peak = 0
    for (let decade = -1; decade <= 5; decade += 0.01) {
      const w = 2 * Math.PI * 10 ** decade
      const zcIm = -1 / (w * a.bias.farads)
      // bias node: Thevenin in parallel with the capacitor, as a complex number
      const den = biasThevenin * biasThevenin + zcIm * zcIm
      const zbRe = (biasThevenin * zcIm * zcIm) / den
      const zbIm = (biasThevenin * biasThevenin * zcIm) / den
      const sRe = rb * (1 + tol) + zbRe
      const tRe = ra * (1 - tol) + sRe
      const magnitude = Math.hypot(sRe, zbIm) / Math.hypot(tRe, zbIm)
      peak = Math.max(peak, magnitude)
    }
    expect(peak).toBeLessThanOrEqual(dcGain + 1e-12)
  })

  test("the DC level at VINx: the DAC leg's 0.48 VCC pulled toward the 0.5 VCC bias", () => {
    const legDc = d.dacCentreDifferential.perVcc * vcc
    const biasDc = vcc * a.bias.bottomOhm / (a.bias.topOhm + a.bias.bottomOhm)
    const shuntDc = rb + biasThevenin
    const open = legDc + (biasDc - legDc) * ra / (ra + shuntDc)
    expect(close(open - d.adcCentre.perVcc * vcc, a.dcAtAdcInput.offsetInputOpenV, 5e-5)).toBe(true)
    // The ADC's gain error scales codes, not the voltage at which the input clips, so only the DAC's enters.
    const swing = a.adcPeakAtDacFullScale.boundGain * dacLegFsVpp / 2 * (1 + d.dacGainError.maxFraction)
    expect(swing + Math.abs(a.dcAtAdcInput.offsetInputOpenV)).toBeLessThan(adcFsVpp / 2)
  })

  test("VINx inside its absolute maximum: a source between 0 V and VCC, through at least 5 kOhm", () => {
    const thevenin = parallel(ra * (1 - tol), rb * (1 - tol) + biasThevenin * (1 - a.bias.tolerance))
    expect(thevenin).toBeGreaterThan(5e3)
    const worst = (vcc + d.vinAbsoluteMaximum.aboveVcc) / thevenin
    expect(worst * 1e3).toBeLessThan(d.vinAbsoluteMaximum.currentMa)
    expect(close(worst * 1e3, a.vinAbsoluteMaximum.worstPinCurrentMa, 0.005)).toBe(true)
  })
})

describe("CR-CARRIER-UNUSED-DAC-LEG", () => {
  test("VOUTL- and VOUTR- are open with a test pad each", () => {
    expect(UNUSED_DAC_LEG.legs).toEqual(["VOUTL-", "VOUTR-"])
    expect(UNUSED_DAC_LEG.treatment).toBe("open, one test pad each")
    expect(UNUSED_DAC_LEG.part.symbol).toBe("Connector:TestPoint")
  })
})

describe("CR-CARRIER-CODEC-SUPPLY, recomputed", () => {
  const s = CARRIER_CODEC_SUPPLY
  test("VIN_IN in, ahead of F1; 5V_A_CODEC out, no R_5VA", () => {
    expect(s.inputNet).toBe("VIN_IN")
    const fuse = cutOneBlock().components.find((c) => c.id === s.notThrough)
    if (fuse === undefined) throw new Error(`cut one has no "${s.notThrough}"`)
    const unit = fuse.units[0]
    if (unit === undefined) throw new Error(`"${s.notThrough}" has no unit`)
    const fuseNets = Object.values(unit.pins).map((c) => ("net" in c ? c.net : `not a net: ${c.kind}`))
    expect(fuseNets).toEqual(["VIN_IN", "VIN_MOD"])
    expect(cited("docs/h7-platform/architecture.md:356")).toContain("the supply, not the board, sets the limit")
    expect(s.outputNet).toBe("5V_A_CODEC")
    expect(s.r5va).toBe("not carried")
    expect(cited("docs/h7-platform/power.md:474")).toContain("5.024 V")
  })

  test("the minimum VIN_IN for regulation is 5.024 V plus SBVS121E's maximum dropout, under the contract's VIN_MOD minimum", () => {
    expect(close(s.vout + s.datasheet.dropout.maxV, s.minVinForRegulationV, 1e-9)).toBe(true)
    expect(close(s.vout + s.datasheet.accuracyCondition.aboveVoutV, s.minVinForSpecifiedAccuracyV, 1e-9)).toBe(true)
    // VIN_IN sits ahead of F1, so it is at least VIN_MOD, whose minimum the bench supply meets for the module.
    expect(s.minVinForSpecifiedAccuracyV).toBeLessThan(contractVinModMinV())
  })

  test("the LDO's dissipation is bounded by the pedal's table (power.md:477-482): same part, same VIN, less current", () => {
    expect(cited("docs/h7-platform/power.md:476")).toContain("5V_A load on the split pedal: 60.75 mA")
    expect(cited("docs/h7-platform/power.md:477")).toContain("P = (VIN − 5.024 V) × 60.75 mA + VIN × 0.8 mA (IGND typical)")
    expect(cited("docs/h7-platform/power.md:482")).toContain("| 18 V (survival) | 0.803 W |")
    const ground = s.load.find((item) => item.item.startsWith("LDO ground current"))
    if (ground === undefined) throw new Error("CARRIER_CODEC_SUPPLY.load has no LDO ground current item")
    expect(ground.ma).toBe(0.8)
    expect(s.besideF1Ma - ground.ma).toBeLessThan(60.75)
  })

  test("the LDO's draw beside F1 is the sum of its parts; F1 carries the module alone, under its hold", () => {
    const sum = s.load.reduce((total, item) => total + item.ma, 0)
    expect(close(sum, s.besideF1Ma, 0.005)).toBe(true)
    expect(cited("docs/h7-platform/power.md:240")).toContain("674 mA")
    expect(cited("docs/h7-platform/power.md:246")).toContain("729 mA")
    expect(s.f1.moduleContractPeakMa).toBeLessThan(s.f1.holdMa)
    expect(s.f1.moduleBrownOutPeakMa).toBeLessThan(s.f1.holdMa)
    expect(close(s.f1.brownOutIfThroughF1Ma, s.f1.moduleBrownOutPeakMa + s.besideF1Ma, 0.01)).toBe(true)
    expect(s.f1.brownOutIfThroughF1Ma).toBeGreaterThan(s.f1.holdMa)
    expect(s.ldoCurrentLimitMinMa).toBe(s.datasheet.currentLimit.minMa)
  })
})

describe("CR-CARRIER-PF-TRIP", () => {
  test("PF_TRIP is its own net, held low by the pedal's R_PFTPD, with a test pad (as amended)", () => {
    expect(CARRIER_PF_TRIP_NET.port).toBe("PF_TRIP")
    expect(CARRIER_PF_TRIP_NET.net).toBe("PF_TRIP")
    expect(CARRIER_PF_TRIP_NET.block).toBe("codec_5v")
    // The pedal's R_PFTPD is the value and role the ruling takes.
    const pftpd = pfBlock().components.find((c) => c.id === CARRIER_PF_TRIP_NET.pullDown.pedalPart)
    expect(pftpd?.parameters).toEqual({ ohms: CARRIER_PF_TRIP_NET.pullDown.ohms })
    expect(cited("docs/h7-platform/bypass-relay.md:186")).toContain("hold PF_TRIP and PF_ON low")
    expect(cited("docs/h7-platform/parts.md:74")).toContain("R_PFTPD")
    expect(entry("CR-CARRIER-PF-TRIP")).toContain("Amended 2026-11-30 by the controller")
  })
})

describe("CR-CARRIER-DESIGNATORS", () => {
  const included = Object.entries(PEDAL_DESIGNATORS)
    .filter(([id]) => CARRIER_DESIGNATORS.keepPedalDesignators.some((block) => isPrefixedBy(block, id)))
  // Cut one's own designators: since Task 4 the carrier's map also holds the new and the included blocks'.
  const cutOne = new Set(Object.entries(CARRIER_DESIGNATOR_MAP).filter(([id]) => isPrefixedBy(CUT_ONE_PREFIX, id)).map(([, d]) => d))

  test("the included blocks' pedal designators collide with none of cut one's", () => {
    expect(included.length).toBe(35)
    for (const [, designator] of included) expect(cutOne.has(designator)).toBe(false)
    expect(new Set(included.map(([, d]) => d)).size).toBe(included.length)
  })

  test("new parts take the next numbers above the highest in use, per prefix, across every block", () => {
    const highest = new Map<string, number>()
    for (const designator of [...cutOne, ...included.map(([, d]) => d)]) {
      const m = /^([A-Z]+)(\d+)$/.exec(designator)
      if (m === null || m[1] === undefined || m[2] === undefined) throw new Error(`"${designator}" is not prefix+number`)
      highest.set(m[1], Math.max(highest.get(m[1]) ?? 0, Number(m[2])))
    }
    const expected: Record<string, number> = Object.fromEntries([...highest].map(([prefix, n]) => [prefix, n + 1]))
    const ruled: Record<string, number> = CARRIER_DESIGNATORS.nextFree
    expect(ruled).toEqual(expected)
  })
})
