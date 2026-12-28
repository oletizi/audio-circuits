/** Fixtures shared by the search and coupling tests. Every price built here is invented for the tests. */
import type { Purchasing } from "../../tools/bom/board-bom.ts"
import type { Candidate } from "../../tools/bom/candidates.ts"
import type { CatalogEntry, PriceBreak, Specs } from "../../tools/bom/catalog.ts"
import type { SelectionLine } from "../../tools/bom/plan-cost.ts"

export const PROTOTYPE: Purchasing = {
  mode: "prototype", shrinkage: 0, stockQuantity: 100, maxStockUnitPrice: 1, maxStockOverage: 0.2,
}

export const RUN: Purchasing = { mode: "run", boards: 1, shrinkage: 0 }

export interface CandidateFixture {
  readonly stock: boolean
  readonly breaks: readonly PriceBreak[]
  readonly site?: string
  readonly kind?: CatalogEntry["kind"]
  readonly specs?: Specs
  readonly parameters?: Readonly<Record<string, number | string>>
  readonly sku?: string
}

/** The prices passed in `breaks` are invented by each caller and say so there. */
export function candidate(id: string, fixture: CandidateFixture): Candidate {
  const site = fixture.site ?? "Mouser"
  const entry: CatalogEntry = {
    id, kind: fixture.kind ?? "resistor", description: id, specs: fixture.specs ?? {},
    parameters: fixture.parameters ?? {}, evidence: [], why: "test fixture", stock: fixture.stock,
    sources: [{
      supplier: site, url: `https://${site}.example/${id}`, currency: "USD", breaks: fixture.breaks,
      ...(fixture.sku === undefined ? {} : { sku: fixture.sku }),
      checked: "2026-12-01", use: "standard",
    }],
  }
  return { entry, site, sourceIndex: 0, nrnd: false }
}

export function line(id: string, board: string, need: number, candidates: readonly Candidate[]): SelectionLine {
  return { id, board, label: id, need, spares: false, candidates }
}
