/**
 * Fakes for tests/bom/run.test.ts, tests/bom/select.test.ts and the CLI's `bom` and `select` verb
 * tests: a one-resistor circuit module with its declared requirements and their review record, a
 * catalog entry that fits its line and qualifies on status, and an in-memory filesystem that records
 * every write. Every price here is invented for the tests.
 */
import { createHash } from "node:crypto"
import { net, type Network } from "../../lib/model/types.ts"
import type { BomDeps, BomFs } from "../../tools/bom/run.ts"
import type { CatalogEntry, Source } from "../../tools/bom/catalog.ts"
import { canonicalRequirementsJson, type BoardRequirements } from "../../tools/bom/requirements.ts"
import type { PerfboardBoardDeclaration } from "../../tools/perfboard/declaration.ts"

export const RESISTOR_FOOTPRINT = "Resistor_THT:R_Axial_DIN0207_L6.3mm_D2.5mm_P10.16mm_Horizontal"
export const REPO = "/repo"
export const TODAY = "2026-09-30"
export const ACTIVE = { lifecycle: "active", stocking: "normally-stocked", seen: "2026-09-01", text: "Active" } as const

export function demoNetwork(): Network {
  return {
    blocks: [],
    components: [{
      id: "bias_resistor", kind: "resistor", parameters: { ohms: 100_000 },
      part: { footprint: RESISTOR_FOOTPRINT }, pins: {},
      units: [{ name: "MAIN", pins: { a: net("IN"), b: net("GND") } }],
    }],
    ports: { input: "IN", ground: "GND" },
  }
}

export const DEMO_CONDITIONS = {
  description: "Supply 9 V; no controls.",
  environment: {
    source: { port: "input", amplitude: 1, seriesOhms: 0 },
    load: { port: "input", ohms: 10_000 },
    supplies: [{ port: "input", volts: 9 }],
    groundPort: "ground",
  },
  controlState: { potPositions: {}, switchPositions: {} },
}

export const DEMO_REQUIREMENTS: BoardRequirements = {
  positions: { bias_resistor: { kind: "role", role: "control", constraints: [], why: "biases the input" } },
  couplings: [],
  operating: { ambientC: { min: 0, max: 40 }, statement: "test fixture" },
}

/** The line key the demo resistor derives under DEMO_REQUIREMENTS. */
export const DEMO_LINE_KEY = "resistor 100K R_Axial_DIN0207_L6.3mm_D2.5mm_P10.16mm_Horizontal [control]"

export function demoModule(requirements: BoardRequirements = DEMO_REQUIREMENTS): Readonly<Record<string, unknown>> {
  return {
    demo: demoNetwork,
    DESIGNATORS: { bias_resistor: "R1" },
    PIN_NUMBERS: {},
    bomConditions: () => DEMO_CONDITIONS,
    bomRequirements: () => requirements,
  }
}

/** A requirements review record for a board in `dir` (absolute, under REPO), and its verdict file. */
export function reviewFiles(dir: string, requirements: BoardRequirements = DEMO_REQUIREMENTS): Record<string, string> {
  const sha256 = createHash("sha256").update(canonicalRequirementsJson(requirements)).digest("hex")
  return {
    [`${dir}/requirements-review.json`]: JSON.stringify({
      sha256, reviewer: "test reviewer", commit: "0000000", verdict: "docs/verdict.md",
    }),
    [`${REPO}/docs/verdict.md`]: "APPROVED\n",
  }
}

/** A Mouser source, status active and normally stocked unless `overrides` says otherwise. The price is invented. */
export function mouser(overrides: Partial<Source> = {}): Source {
  return {
    supplier: "Mouser", url: "https://mouser.com/x", sku: "603-MFR-25FBF52-100K", currency: "USD",
    breaks: [{ quantity: 1, unitPrice: 0.1 }], checked: "2026-09-01", use: "standard", status: ACTIVE,
    ...overrides,
  }
}

export function fittingResistor(checked: string = "2026-09-01"): CatalogEntry {
  return {
    id: "resistor-100k-metal-film-0207",
    kind: "resistor",
    description: "100k 1/4W metal film resistor, 0207 body",
    manufacturer: "Yageo",
    mpn: "MFR-25FBF52-100K",
    specs: { ohms: 100_000, watts: 0.25, package: "0207", leadSpacingMm: 10.16, tolerancePercent: 1 },
    parameters: {}, evidence: [],
    why: "test fixture",
    stock: false,
    sources: [mouser({ checked })],
  }
}

export function declarationIn(dir: string): PerfboardBoardDeclaration {
  return {
    kind: "perfboard", file: `${dir}/perfboard.json`, dir,
    circuitPath: `${dir}/circuit.ts`, exportName: "demo", vrtPath: `${dir}/demo.vrt`,
  }
}

export interface MemoryFs extends BomFs {
  readonly files: Map<string, string>
  readonly writes: string[]
  readonly removes: string[]
}

export function memoryFs(initial: Readonly<Record<string, string>>): MemoryFs {
  const files = new Map(Object.entries(initial))
  const writes: string[] = []
  const removes: string[] = []
  return {
    files,
    writes,
    removes,
    exists: (file) => files.has(file),
    readText: (file) => {
      const text = files.get(file)
      if (text === undefined) throw new Error(`memoryFs: no file ${file}`)
      return text
    },
    writeText: (file, text) => {
      writes.push(file)
      files.set(file, text)
    },
    remove: (file) => {
      removes.push(file)
      files.delete(file)
    },
  }
}

/** A memory filesystem holding a board's bom.json (text) and its requirements review. */
export function boardFs(dir: string, bomText: string, extra: Readonly<Record<string, string>> = {}): MemoryFs {
  return memoryFs({ [`${dir}/bom.json`]: bomText, ...reviewFiles(dir), ...extra })
}

/** Deps for a board at `dir`, picking nothing unless `lines` says otherwise. */
export function demoDeps(
  fs: MemoryFs,
  catalog: ReadonlyMap<string, CatalogEntry> = new Map(),
): BomDeps & { readonly catalogDirs: string[] } {
  const catalogDirs: string[] = []
  return {
    catalogDirs,
    fs,
    importModule: async () => demoModule(),
    dissipation: async () => new Map([["bias_resistor", 0.001]]),
    loadCatalog: (dir) => {
      catalogDirs.push(dir)
      return catalog
    },
    today: () => TODAY,
    repoRoot: REPO,
    discoverSets: () => setFilesIn(fs),
  }
}

/** Every bom-set.json the memory filesystem holds, sorted: what `discoverSets` walks for on disk. */
export function setFilesIn(fs: MemoryFs): readonly string[] {
  return [...fs.files.keys()].filter((file) => file.endsWith("/bom-set.json")).sort()
}

export const PROTOTYPE_PURCHASING = {
  mode: "prototype", shrinkage: 0.1, stockQuantity: 100, maxStockUnitPrice: 1, maxStockOverage: 10,
} as const

/** A rule pick of `part` at `site`, selected on TODAY. */
export function rulePick(part: string, site = "Mouser"): Record<string, string> {
  return { part, site, by: "rule", selected: TODAY }
}

export function bomJson(
  lines: Readonly<Record<string, unknown>> = {}, more: Readonly<Record<string, unknown>> = {},
): string {
  return JSON.stringify({ purchasing: PROTOTYPE_PURCHASING, lines, extras: [], ...more })
}

/** A live check as select writes it now, recording that it struck nothing. */
export const LIVE_CHECK = { date: TODAY, sites: ["Mouser"], struck: [] } as const
/** A live check written before select recorded what it struck (final review I3). */
export const LEGACY_LIVE_CHECK = { date: TODAY, sites: ["Mouser"] } as const
