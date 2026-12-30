import { test, expect } from "bun:test"
import { requirementMisfits, requiredMisfits } from "../../tools/bom/requirement-fit.ts"
import type { RequiredLine } from "../../tools/bom/types.ts"
import type { CatalogEntry } from "../../tools/bom/catalog.ts"
import type { PositionRequirement, SimulationCheck } from "../../tools/bom/requirements.ts"

const NEVER = (): boolean => false

function entry(overrides: Partial<CatalogEntry> = {}): CatalogEntry {
  return {
    id: "fixture",
    kind: "capacitor",
    description: "fixture",
    specs: {},
    parameters: {}, evidence: [],
    why: "test fixture",
    stock: false,
    // Prices are invented for this test.
    sources: [{ supplier: "Mouser", url: "https://mouser.com/x", currency: "USD", breaks: [{ quantity: 1, unitPrice: 0.1 }], checked: "2026-09-01", use: "standard" }],
    ...overrides,
  }
}

function capLine(requirement: PositionRequirement): RequiredLine {
  return {
    key: "capacitor 110p", placement: "on-board", designators: ["C1"], quantity: 1, kind: "capacitor",
    farads: 110e-12, physical: { kind: "disc-capacitor", maxDiameterMm: 5, leadSpacingMm: 2.5, mounting: "upright" },
    componentIds: ["c1"], requirement,
  }
}

const DIVIDER: PositionRequirement = {
  kind: "role", role: "audio-precision", why: "test",
  constraints: [{ kind: "tolerance", maxPercent: 2, source: "analog.md:171 (section 6.4)" }],
}
const PLAIN_PRECISION: PositionRequirement = { kind: "role", role: "audio-precision", constraints: [], why: "test" }

test("a 5 % C0G is refused at the compensated divider", () => {
  const c0g5 = entry({ specs: { dielectric: "C0G", tolerancePercent: 5 } })
  expect(requirementMisfits(capLine(DIVIDER), c0g5, NEVER)).toEqual([
    { field: "tolerancePercent", needed: "<= 2", found: "5" },
  ])
  expect(requirementMisfits(capLine(PLAIN_PRECISION), c0g5, NEVER)).toEqual([])
})

test("an X7R is refused at audio-coupling", () => {
  const line = capLine({ kind: "role", role: "audio-coupling", constraints: [], why: "test" })
  const found = requirementMisfits(line, entry({ specs: { dielectric: "X7R", tolerancePercent: 10 } }), NEVER)
  expect(found).toHaveLength(1)
  expect(found[0]?.field).toBe("dielectric")
  expect(found[0]?.found).toBe("X7R")
})

test("an unstated dielectric is a misfit", () => {
  const found = requirementMisfits(capLine(PLAIN_PRECISION), entry({ specs: { tolerancePercent: 5 } }), NEVER)
  expect(found).toContainEqual({ field: "dielectric", needed: "C0G|film", found: "unstated" })
})

test("an unstated tolerance is a misfit, and a dielectric constraint narrows the role", () => {
  const line = capLine({
    kind: "role", role: "supply", why: "test",
    constraints: [{ kind: "dielectric", allowed: ["C0G"], source: "x" }],
  })
  const found = requirementMisfits(line, entry({ specs: { dielectric: "X7R" } }), NEVER)
  expect(found.map((m) => m.field).sort()).toEqual(["dielectric", "tolerancePercent"])
})

test("esr and volts constraints are checked, an unstated esr is a misfit", () => {
  const line = capLine({
    kind: "role", role: "supply", why: "test",
    constraints: [
      { kind: "esr", maxOhms: 0.5, source: "x" },
      { kind: "volts", min: 16, source: "x" },
    ],
  })
  const found = requirementMisfits(line, entry({ specs: { dielectric: "X7R", tolerancePercent: 10, volts: 10 } }), NEVER)
  expect(found).toContainEqual({ field: "esrMaxOhms", needed: "<= 0.5", found: "unstated" })
  expect(found).toContainEqual({ field: "volts", needed: ">= 16", found: "10" })
})

function opampLine(audioPath: boolean, checks: Readonly<Record<string, SimulationCheck>> = {}): RequiredLine {
  return {
    key: "opamp", placement: "on-board", designators: ["U1"], quantity: 1, kind: "opamp",
    partType: "TLC2272", physical: { kind: "dip", pins: 8, rowSpacingMm: 7.62, pitchMm: 2.54 },
    componentIds: ["u1"],
    requirement: {
      kind: "envelope", why: "test",
      envelope: {
        named: "TLC2272", audioPath, checks,
        parameters: [{ name: "supply-min-volts", unit: "V", max: 4.5, source: "datasheet" }],
      },
    },
  }
}

const MCP = (parameters: Record<string, number | string>): CatalogEntry =>
  entry({ kind: "opamp", specs: { device: "MCP6002" }, parameters })

test("tier 2 op-amp: stated parameter within bound fits, silence is refused naming the parameter", () => {
  expect(requirementMisfits(opampLine(false), MCP({ "supply-min-volts": 1.8 }), NEVER)).toEqual([])
  const found = requirementMisfits(opampLine(false), MCP({}), NEVER)
  expect(found).toHaveLength(1)
  expect(found[0]?.field).toContain("supply-min-volts")
  expect(found[0]?.found).toBe("unstated")
  const over = requirementMisfits(opampLine(false), MCP({ "supply-min-volts": 5 }), NEVER)
  expect(over[0]?.found).toBe("5")
})

test("tier 1: the named device fits with no parameters stated", () => {
  const named = entry({ kind: "opamp", specs: { device: "TLC2272" } })
  expect(requirementMisfits(opampLine(true), named, NEVER)).toEqual([])
})

test("tier 1 compares the envelope's named device with specs.device, and an unstated device is a misfit", () => {
  const typeOnly = entry({ kind: "opamp", specs: {} })
  const found = requirementMisfits(opampLine(false), typeOnly, NEVER)
  expect(found).toEqual([{ field: "param:supply-min-volts", needed: "<= 4.5 V", found: "unstated" }])
  const noParams: RequiredLine = {
    ...opampLine(false),
    requirement: { kind: "envelope", why: "test", envelope: { named: "TLC2272", audioPath: false, checks: {}, parameters: [] } },
  }
  expect(requirementMisfits(noParams, typeOnly, NEVER)).toEqual([{ field: "device", needed: "TLC2272", found: "unstated" }])
  expect(requirementMisfits(noParams, entry({ kind: "opamp", specs: { device: "TLC2272" } }), NEVER)).toEqual([])
})

test("audio-path tier 2 keys its check by specs.device", () => {
  const typeOnly = entry({ kind: "opamp", specs: {}, parameters: { "supply-min-volts": 1.8 } })
  const line = opampLine(true, { MCP6002: { kind: "no-model", why: "none" } })
  expect(requirementMisfits(line, typeOnly, NEVER)).toEqual([
    { field: "device", needed: "TLC2272, or a part with a check in the envelope", found: "unstated" },
  ])
})

test("audio-path tier 2 needs a check", () => {
  const found = requirementMisfits(opampLine(true), MCP({ "supply-min-volts": 1.8 }), NEVER)
  expect(found).toHaveLength(1)
  expect(found[0]?.field).toBe("checks.MCP6002")
})

test("audio-path tier 2: a simulation check needs its record on disk; a no-model check stands", () => {
  const withCheck = (check: SimulationCheck): RequiredLine => opampLine(true, { MCP6002: check })
  const e = MCP({ "supply-min-volts": 1.8 })
  expect(requirementMisfits(withCheck({ kind: "simulation", record: "docs/sim.md" }), e, () => true)).toEqual([])
  const missing = requirementMisfits(withCheck({ kind: "simulation", record: "docs/sim.md" }), e, NEVER)
  expect(missing).toHaveLength(1)
  expect(missing[0]?.found).toContain("docs/sim.md")
  expect(requirementMisfits(withCheck({ kind: "no-model", why: "none" }), e, NEVER)).toEqual([])
})

test("requiredMisfits replaces the type check with the envelope check", () => {
  const line = opampLine(false)
  expect(requiredMisfits(line, MCP({ "supply-min-volts": 1.8 }), undefined, NEVER)
    .filter((m) => m.field === "type")).toEqual([])
  expect(requiredMisfits(line, entry({ kind: "resistor" }), undefined, NEVER))
    .toEqual([{ field: "kind", needed: "opamp", found: "resistor" }])
})

test("a resistor role path: a 1 % role refuses a 5 % part and accepts a 1 % part", () => {
  const line: RequiredLine = {
    key: "resistor 10k", placement: "on-board", designators: ["R1"], quantity: 1, kind: "resistor", ohms: 10_000,
    physical: { kind: "axial-resistor", body: "0207", leadSpacingMm: 10.16 }, minWatts: 0.25,
    componentIds: ["r1"], requirement: PLAIN_PRECISION,
  }
  const resistor = (tolerancePercent?: number): CatalogEntry =>
    entry({ kind: "resistor", specs: { ohms: 10_000, watts: 0.25, package: "0207", ...(tolerancePercent === undefined ? {} : { tolerancePercent }) } })
  expect(requirementMisfits(line, resistor(5), NEVER)).toEqual([{ field: "tolerancePercent", needed: "<= 1", found: "5" }])
  expect(requirementMisfits(line, resistor(), NEVER)).toEqual([{ field: "tolerancePercent", needed: "<= 1", found: "unstated" }])
  expect(requirementMisfits(line, resistor(1), NEVER)).toEqual([])
  expect(requiredMisfits(line, resistor(5), undefined, NEVER).map((m) => m.field)).toEqual(["tolerancePercent"])
})

test("an esr minOhms bound is checked against a stated typical or minimum, never the maximum", () => {
  const line = capLine({
    kind: "role", role: "supply", why: "test", constraints: [{ kind: "esr", minOhms: 0.1, source: "x" }],
  })
  const specs = { dielectric: "X7R" as const, tolerancePercent: 10 }
  expect(requirementMisfits(line, entry({ specs: { ...specs, esrTypOhms: 0.05 } }), NEVER))
    .toEqual([{ field: "esrTypOhms", needed: ">= 0.1", found: "0.05" }])
  expect(requirementMisfits(line, entry({ specs: { ...specs, esrTypOhms: 0.2 } }), NEVER)).toEqual([])
  // A stated minimum binds ahead of the typical.
  expect(requirementMisfits(line, entry({ specs: { ...specs, esrTypOhms: 0.2, esrMinOhms: 0.08 } }), NEVER))
    .toEqual([{ field: "esrMinOhms", needed: ">= 0.1", found: "0.08" }])
  // A maximum of 0.2 is above the minimum and still cannot show the part's ESR is.
  expect(requirementMisfits(line, entry({ specs: { ...specs, esrMaxOhms: 0.2 } }), NEVER)).toEqual([{
    field: "esrMinOhms or esrTypOhms", needed: ">= 0.1",
    found: "only a maximum ESR is stated (esrMaxOhms 0.2), and a maximum cannot show the minimum is met",
  }])
  expect(requirementMisfits(line, entry({ specs }), NEVER))
    .toEqual([{ field: "esrMinOhms or esrTypOhms", needed: ">= 0.1", found: "no ESR is stated" }])
})

test("an esr maxOhms bound is checked against the stated maximum, not a typical", () => {
  const line = capLine({
    kind: "role", role: "supply", why: "test", constraints: [{ kind: "esr", maxOhms: 1, source: "x" }],
  })
  const specs = { dielectric: "X7R" as const, tolerancePercent: 10 }
  expect(requirementMisfits(line, entry({ specs: { ...specs, esrTypOhms: 0.5 } }), NEVER))
    .toEqual([{ field: "esrMaxOhms", needed: "<= 1", found: "unstated" }])
  expect(requirementMisfits(line, entry({ specs: { ...specs, esrMaxOhms: 1.2, esrTypOhms: 0.5 } }), NEVER))
    .toEqual([{ field: "esrMaxOhms", needed: "<= 1", found: "1.2" }])
  expect(requirementMisfits(line, entry({ specs: { ...specs, esrMaxOhms: 0.9 } }), NEVER)).toEqual([])
})

test("an equals envelope parameter must match exactly", () => {
  const line: RequiredLine = {
    ...opampLine(false),
    requirement: {
      kind: "envelope", why: "test",
      envelope: {
        named: "TLC2272", audioPath: false, checks: {},
        parameters: [{ name: "package-family", unit: "", equals: "dip", source: "x" }],
      },
    },
  }
  expect(requirementMisfits(line, MCP({ "package-family": "dip" }), NEVER)).toEqual([])
  expect(requirementMisfits(line, MCP({ "package-family": "soic" }), NEVER)[0]?.found).toBe("soic")
  expect(requirementMisfits(line, MCP({}), NEVER)[0]?.found).toBe("unstated")
})

test("a footprint line runs the physical checks only: a pin-header entry fits, a wrong pitch does not", () => {
  const line: RequiredLine = {
    key: "connector Conn_01x03", placement: "on-board", designators: ["RV1"], quantity: 1, kind: "connector",
    physical: { kind: "pin-header", rows: 1, pins: 3, pitchMm: 2.54 }, componentIds: ["pot"],
    requirement: { kind: "footprint", why: "test" },
  }
  const header = (pitchMm: number): CatalogEntry =>
    entry({ kind: "connector", specs: { package: "pin-header", rows: 1, pins: 3, pitchMm } })
  expect(requiredMisfits(line, header(2.54), undefined, NEVER)).toEqual([])
  expect(requiredMisfits(line, header(2), undefined, NEVER).map((m) => m.field)).toEqual(["pitchMm"])
})

test("a 0 ohm link has no tolerance requirement", () => {
  const role: PositionRequirement = { kind: "role", role: "precision-reference", constraints: [], why: "test" }
  const link: RequiredLine = {
    key: "resistor 0", placement: "on-board", designators: ["R1"], quantity: 1, kind: "resistor", ohms: 0,
    physical: { kind: "axial-resistor", body: "0207", leadSpacingMm: 10.16 }, componentIds: ["r1"], requirement: role,
  }
  expect(requirementMisfits(link, entry({ kind: "resistor", specs: { ohms: 0 } }), NEVER)).toEqual([])
  expect(requirementMisfits({ ...link, ohms: 1000 }, entry({ kind: "resistor", specs: { ohms: 1000 } }), NEVER))
    .toEqual([{ field: "tolerancePercent", needed: "<= 1", found: "unstated" }])
})

test("under a body-height bound a candidate must state its height at or below it; unstated is a misfit", () => {
  const line: RequiredLine = { ...capLine(PLAIN_PRECISION), bodyHeightMaxMm: 6 }
  const fits = { specs: { farads: 110e-12, dielectric: "C0G", tolerancePercent: 5, diameterMm: 5, leadSpacingMm: 2.5, polarised: false } } as const
  expect(requiredMisfits(line, entry({ ...fits, parameters: { "body-height-mm": 5.2 } }), undefined, NEVER)).toEqual([])
  expect(requiredMisfits(line, entry({ ...fits, parameters: { "body-height-mm": 6.5 } }), undefined, NEVER))
    .toEqual([{ field: "param:body-height-mm", needed: "<= 6 mm (board height bound)", found: "6.5" }])
  expect(requiredMisfits(line, entry({ ...fits, parameters: {} }), undefined, NEVER))
    .toEqual([{ field: "param:body-height-mm", needed: "<= 6 mm (board height bound)", found: "unstated" }])
  expect(requiredMisfits(capLine(PLAIN_PRECISION), entry({ ...fits, parameters: {} }), undefined, NEVER)).toEqual([])
})

test("a declared minShownByStatedMax lets a stated maximum show the minimum, and a maximum under it still fails", () => {
  const line = capLine({
    kind: "role", role: "supply", why: "test",
    constraints: [{ kind: "esr", minOhms: 0.1, maxOhms: 1, source: "x", minShownByStatedMax: "owner acceptance, test" }],
  })
  const specs = { dielectric: "X7R" as const, tolerancePercent: 10 }
  expect(requirementMisfits(line, entry({ specs: { ...specs, esrMaxOhms: 0.12 } }), NEVER)).toEqual([])
  expect(requirementMisfits(line, entry({ specs: { ...specs, esrMaxOhms: 0.05 } }), NEVER))
    .toEqual([{ field: "esrMaxOhms", needed: ">= 0.1", found: "0.05" }])
  // A stated typical still binds ahead of the maximum.
  expect(requirementMisfits(line, entry({ specs: { ...specs, esrMaxOhms: 0.5, esrTypOhms: 0.05 } }), NEVER))
    .toEqual([{ field: "esrTypOhms", needed: ">= 0.1", found: "0.05" }])
  expect(requirementMisfits(line, entry({ specs }), NEVER).map((m) => m.found)).toContain("no ESR is stated")
})
