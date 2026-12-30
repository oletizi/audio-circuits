/**
 * `bom select` when the live check strikes a source: the whole plan is recomputed, so a strike can
 * move the order's site and change a coupled capacitor's pick; and nothing is written until the
 * regenerated BOM.md and upload files have rendered. In-memory filesystem and fake clients only; no
 * test touches the network, and every price and stock figure is invented for the tests.
 */
import { test, expect } from "bun:test"
import { net, type Network } from "../../lib/model/types.ts"
import { selectBoard } from "../../tools/bom/select.ts"
import type { CatalogEntry, Source } from "../../tools/bom/catalog.ts"
import type { BoardRequirements } from "../../tools/bom/requirements.ts"
import type { SupplierClients } from "../../tools/suppliers/refresh.ts"
import {
  ACTIVE, bomJson, boardFs, declarationIn, DEMO_CONDITIONS, DEMO_LINE_KEY, demoDeps, fittingResistor, mouser, reviewFiles,
} from "./run-fixture.ts"
import { fakeClient, offer } from "./supplier-fakes.ts"

const DIR = "/repo/boards/demo"

function bothSites(short: ReadonlySet<string>): SupplierClients {
  const answer = (sku: string) => offer({ sku, stock: short.has(sku) ? 0 : 1000 })
  return {
    Mouser: { kind: "ready", client: fakeClient("Mouser", [], answer) },
    "Digi-Key": { kind: "ready", client: fakeClient("Digi-Key", [], answer) },
  }
}

function digikey(overrides: Partial<Source> = {}): Source {
  return { ...mouser(), supplier: "Digi-Key", url: "https://digikey.example/x", sku: "DK-100K", ...overrides }
}

test("a strike at the live check moves the order's site: the whole plan is recomputed", async () => {
  // Invented: 0.10 at Mouser, 0.20 at Digi-Key; Mouser has none in stock.
  const atDigikey = { ...fittingResistor(), id: "resistor-100k-dk", sources: [digikey({ breaks: [{ quantity: 1, unitPrice: 0.2 }] })] }
  const catalog = new Map([[fittingResistor().id, fittingResistor()], [atDigikey.id, atDigikey]])
  const fs = boardFs(DIR, bomJson())
  const result = await selectBoard(declarationIn(DIR), { ...demoDeps(fs, catalog), clients: bothSites(new Set(["603-MFR-25FBF52-100K"])) })
  expect(result.plan.primary).toBe("Digi-Key")
  expect(JSON.parse(fs.files.get(`${DIR}/bom.json`) ?? "{}").lines[DEMO_LINE_KEY]).toMatchObject({ part: atDigikey.id, site: "Digi-Key" })
  expect(fs.files.has(`${DIR}/digikey-upload.csv`)).toBe(true)
  expect(fs.files.has(`${DIR}/mouser-upload.csv`)).toBe(false)
})

const REGULATOR_FOOTPRINT = "Package_TO_SOT_THT:TO-220-3_Horizontal_TabDown"
const CAP_FOOTPRINT = "Capacitor_THT:CP_Radial_D5.0mm_P2.00mm"

function regulatorNetwork(): Network {
  return {
    blocks: [],
    components: [
      { id: "u_reg", kind: "ic", parameters: {}, part: { mpn: "LM2940CT-12", footprint: REGULATOR_FOOTPRINT }, pins: {},
        units: [{ name: "MAIN", pins: { "1": net("IN"), "2": net("GND"), "3": net("OUT") } }] },
      { id: "c_out", kind: "capacitor", parameters: { farads: 2.2e-5 }, part: { footprint: CAP_FOOTPRINT }, pins: {},
        units: [{ name: "MAIN", pins: { a: net("OUT"), b: net("GND") } }] },
    ],
    ports: { input: "IN", ground: "GND" },
  }
}

const REGULATOR_REQUIREMENTS: BoardRequirements = {
  positions: {
    u_reg: { kind: "envelope", why: "test", envelope: { named: "LM2940-12", parameters: [], audioPath: false, checks: {} } },
    c_out: { kind: "role", role: "supply", constraints: [], why: "test" },
  },
  couplings: [{ kind: "output-capacitor-stability", regulator: "u_reg", capacitor: "c_out", source: "test" }],
  operating: { ambientC: { min: 0, max: 40 }, statement: "test fixture" },
}

function capacitor(id: string, sku: string, unitPrice: number, esrOhms: number): CatalogEntry {
  return {
    id, kind: "capacitor", description: id, stock: false, parameters: {}, evidence: [], why: "test fixture",
    specs: { farads: 2.2e-5, volts: 25, diameterMm: 5, leadSpacingMm: 2, polarised: true, dielectric: "electrolytic", tolerancePercent: 20, esrMaxOhms: esrOhms, esrTypOhms: esrOhms },
    sources: [mouser({ sku, breaks: [{ quantity: 1, unitPrice }] })],
  }
}

test("a strike at the live check changes a coupled capacitor's pick, and the coupling still holds", async () => {
  const regulator: CatalogEntry = {
    id: "lm2940-12", kind: "ic", description: "regulator", stock: false, evidence: [], why: "test fixture",
    specs: { package: "TO-220", pins: 3, device: "LM2940-12" },
    parameters: { "cout-min-farads": 2.2e-5, "cout-esr-min-ohms": 0.1, "cout-esr-max-ohms": 1 },
    sources: [mouser({ sku: "REG", breaks: [{ quantity: 1, unitPrice: 1 }], status: ACTIVE })],
  }
  // Invented: the cheapest cap (0.01) is outside the ESR window; A (0.05) is short of stock; B (0.10) is left.
  const catalog = new Map([
    [regulator.id, regulator],
    ...[capacitor("cap-bad-esr", "BAD", 0.01, 5), capacitor("cap-a", "CAP-A", 0.05, 0.5), capacitor("cap-b", "CAP-B", 0.1, 0.5)]
      .map((entry): [string, CatalogEntry] => [entry.id, entry]),
  ])
  const fs = boardFs(DIR, bomJson(), reviewFiles(DIR, REGULATOR_REQUIREMENTS))
  const module = {
    demo: regulatorNetwork, DESIGNATORS: { u_reg: "U1", c_out: "C1" }, PIN_NUMBERS: {},
    bomConditions: () => DEMO_CONDITIONS, bomRequirements: () => REGULATOR_REQUIREMENTS,
  }
  const result = await selectBoard(declarationIn(DIR), {
    ...demoDeps(fs, catalog), importModule: async () => module, clients: bothSites(new Set(["CAP-A"])),
  })
  expect([...result.struck]).toEqual(["cap-a@Mouser"])
  const lines: Record<string, { part: string }> = JSON.parse(fs.files.get(`${DIR}/bom.json`) ?? "{}").lines
  const cap = Object.entries(lines).find(([key]) => key.startsWith("capacitor"))
  expect(cap?.[1].part).toBe("cap-b")
})

test("nothing is written when rendering the new picks refuses: BOM.md and the upload files render before any write", async () => {
  // The selection reads the circuit module once; regenerating BOM.md reads it again, and this time its
  // requirements refuse - so the live check has passed and the rendering of the new picks fails.
  const fs = boardFs(DIR, bomJson())
  let imports = 0
  const base = demoDeps(fs, new Map([[fittingResistor().id, fittingResistor()]]))
  const module = await base.importModule?.(declarationIn(DIR))
  const importModule = async () => {
    imports += 1
    return imports === 1 ? { ...module } : { ...module, bomRequirements: () => { throw new Error("requirements refused on render") } }
  }
  const run = selectBoard(declarationIn(DIR), { ...base, importModule, clients: bothSites(new Set()) })
  await expect(run).rejects.toThrow(/requirements refused on render/)
  expect(imports).toBe(2)
  expect(fs.writes).toEqual([])
  expect(fs.removes).toEqual([])
})

test("under a body-height bound an upright extra must state its height: a socket over the bound is not picked", async () => {
  const requirements: BoardRequirements = {
    positions: { bias_resistor: { kind: "role", role: "control", constraints: [], why: "test" } },
    couplings: [], operating: { ambientC: { min: 0, max: 40 }, statement: "test fixture" },
    bodyHeightMaxMm: { value: 5, source: "test census" },
  }
  // Invented: the tall socket is cheaper (0.10) than the short one (0.20); the unstated one cheapest (0.05).
  const socket = (id: string, unitPrice: number, height: number | undefined): CatalogEntry => ({
    id, kind: "accessory", description: id, specs: { pins: 8, rowSpacingMm: 7.62, pitchMm: 2.54 }, evidence: [], why: "test fixture",
    stock: false, parameters: height === undefined ? {} : { "body-height-mm": height },
    sources: [mouser({ sku: id, breaks: [{ quantity: 1, unitPrice }] })],
  })
  const catalog = new Map([
    [fittingResistor().id, fittingResistor()],
    ...[socket("tall", 0.1, 8.5), socket("short", 0.2, 4.2), socket("unstated", 0.05, undefined)]
      .map((entry): [string, CatalogEntry] => [entry.id, entry]),
  ])
  const requirement = { kind: "accessory", specs: { pins: 8, rowSpacingMm: 7.62, pitchMm: 2.54 }, why: "a DIP-8 socket" }
  const fs = boardFs(DIR, bomJson({}, { extras: [{ quantity: 1, why: "under U1", requirement }] }), reviewFiles(DIR, requirements))
  const module = { ...(await demoDeps(fs).importModule?.(declarationIn(DIR))), bomRequirements: () => requirements }
  await selectBoard(declarationIn(DIR), { ...demoDeps(fs, catalog), importModule: async () => module, clients: bothSites(new Set()) })
  expect(JSON.parse(fs.files.get(`${DIR}/bom.json`) ?? "{}").extras[0].part).toBe("short")
})
