import { test, expect } from "bun:test"
import { candidatesFor } from "../../tools/bom/candidates.ts"
import type { RequiredLine } from "../../tools/bom/types.ts"
import type { CatalogEntry, Source } from "../../tools/bom/catalog.ts"
import type { SourceStatus } from "../../tools/bom/status.ts"

const NEVER = (): boolean => false

function status(lifecycle: SourceStatus["lifecycle"], stocking: SourceStatus["stocking"]): SourceStatus {
  return { lifecycle, stocking, seen: "2026-12-01", text: "fixture" }
}

// Prices are invented for this test.
function source(supplier: string, st?: SourceStatus): Source {
  const base = { supplier, url: `https://${supplier}.example/x`, currency: "USD", breaks: [{ quantity: 1, unitPrice: 0.1 }], checked: "2026-12-01", use: "standard" } as const
  return st === undefined ? base : { ...base, status: st }
}

function entry(id: string, sources: readonly Source[]): CatalogEntry {
  return {
    id, kind: "capacitor", description: "fixture", specs: { farads: 110e-12, diameterMm: 4, leadSpacingMm: 2.5, polarised: false, dielectric: "C0G", tolerancePercent: 5 },
    parameters: {}, evidence: [], why: "test fixture", stock: false, sources,
  }
}

const LINE: RequiredLine = {
  key: "capacitor 110p", placement: "on-board", designators: ["C1"], quantity: 1, kind: "capacitor",
  farads: 110e-12, physical: { kind: "disc-capacitor", maxDiameterMm: 5, leadSpacingMm: 2.5, mounting: "upright" },
  componentIds: ["c1"], requirement: { kind: "footprint", why: "test" },
}

function catalogOf(...entries: readonly CatalogEntry[]): ReadonlyMap<string, CatalogEntry> {
  return new Map(entries.map((e) => [e.id, e]))
}

const GOOD = status("active", "normally-stocked")

test("a source with no status does not qualify", () => {
  const cat = catalogOf(entry("a", [source("Mouser")]))
  expect(candidatesFor(LINE, cat, undefined, new Set(), NEVER)).toEqual([])
})

test("non-stocked never qualifies", () => {
  const cat = catalogOf(entry("a", [source("Mouser", status("active", "non-stocked")), source("Digi-Key", status("active", "unknown"))]))
  expect(candidatesFor(LINE, cat, undefined, new Set(), NEVER)).toEqual([])
})

test("nrnd is a candidate only when no active part fits", () => {
  const act = entry("a", [source("Mouser", GOOD)])
  const nrnd = entry("b", [source("Mouser", status("nrnd", "normally-stocked"))])
  const both = candidatesFor(LINE, catalogOf(act, nrnd), undefined, new Set(), NEVER)
  expect(both.map((c) => [c.entry.id, c.site, c.nrnd])).toEqual([["a", "Mouser", false]])
  const only = candidatesFor(LINE, catalogOf(nrnd), undefined, new Set(), NEVER)
  expect(only.map((c) => [c.entry.id, c.nrnd, c.sourceIndex])).toEqual([["b", true, 0]])
})

test("struck sources are excluded, and a struck active part lets nrnd qualify", () => {
  const act = entry("a", [source("Mouser", GOOD), source("Digi-Key", GOOD)])
  const got = candidatesFor(LINE, catalogOf(act), undefined, new Set(["a@Mouser"]), NEVER)
  expect(got.map((c) => [c.entry.id, c.site])).toEqual([["a", "Digi-Key"]])
  const nrnd = entry("b", [source("Mouser", status("nrnd", "normally-stocked"))])
  const all = candidatesFor(LINE, catalogOf(entry("a", [source("Mouser", GOOD)]), nrnd), undefined, new Set(["a@Mouser"]), NEVER)
  expect(all.map((c) => [c.entry.id, c.nrnd])).toEqual([["b", true]])
})

test("a misfit entry is excluded, and the result is sorted by entry id then site", () => {
  const wrong: CatalogEntry = { ...entry("0", [source("Mouser", GOOD)]), kind: "resistor" }
  const cat = catalogOf(wrong, entry("z", [source("Mouser", GOOD)]), entry("b", [source("Mouser", GOOD), source("Digi-Key", GOOD)]))
  const got = candidatesFor(LINE, cat, undefined, new Set(), NEVER)
  expect(got.map((c) => `${c.entry.id}@${c.site}`)).toEqual(["b@Digi-Key", "b@Mouser", "z@Mouser"])
})

for (const lifecycle of ["last-time-buy", "obsolete", "unknown"] as const) {
  test(`a ${lifecycle} source never qualifies, even normally stocked and with no active part`, () => {
    const cat = catalogOf(entry("a", [source("Mouser", status(lifecycle, "normally-stocked"))]))
    expect(candidatesFor(LINE, cat, undefined, new Set(), NEVER)).toEqual([])
  })
}

test("two sources of one part at one site sort by source index", () => {
  const cat = catalogOf(entry("a", [source("Mouser", GOOD), source("Mouser", GOOD)]))
  expect(candidatesFor(LINE, cat, undefined, new Set(), NEVER).map((c) => c.sourceIndex)).toEqual([0, 1])
})
