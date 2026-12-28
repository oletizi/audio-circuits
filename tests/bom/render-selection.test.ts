/**
 * The BOM.md sections that say what was chosen and why (tools/bom/render-selection.ts): the
 * Requirement column, Order site, Search note, Live check, Flags and Operating conditions, from one
 * fixture plan. Every price, date, site statement and operating condition here is invented for the tests.
 */
import { expect, test } from "bun:test"
import type { BoardBom, Pick } from "../../tools/bom/board-bom.ts"
import type { Candidate } from "../../tools/bom/candidates.ts"
import type { CatalogEntry, Source } from "../../tools/bom/catalog.ts"
import type { OfflineSitePlan } from "../../tools/bom/order-notes.ts"
import { pickedOrder } from "../../tools/bom/picked.ts"
import { renderBomMarkdown } from "../../tools/bom/render.ts"
import { flagRows, orderSiteNotes, SEARCH_GUARANTEE } from "../../tools/bom/render-selection.ts"
import { renderSetMarkdown } from "../../tools/bom/render-set.ts"
import type { PositionRequirement } from "../../tools/bom/requirements.ts"
import { lineSelectionId } from "../../tools/bom/selection.ts"
import { chooseSitePlan } from "../../tools/bom/site-plan.ts"
import type { RequiredLine } from "../../tools/bom/types.ts"
import { COMPLETE } from "../../tools/bom/upload.ts"

const BOARD = "staged-board"
const OPERATING = { ambientC: { min: -10, max: 45 }, statement: "invented fixture: a closed pedal enclosure, no airflow" } as const

function role(): PositionRequirement {
  return {
    kind: "role", role: "audio-precision", why: "invented fixture",
    constraints: [{ kind: "tolerance", maxPercent: 1, source: "invented fixture" }],
  }
}

function resistor(key: string, designator: string, ohms: number): RequiredLine {
  return {
    key, placement: "on-board", designators: [designator], quantity: 1, kind: "resistor", ohms,
    physical: { kind: "axial-resistor", body: "0207", leadSpacingMm: 10.16 }, minWatts: 0.25,
    componentIds: [designator.toLowerCase()], requirement: role(),
  }
}

function disc(key: string, designator: string, mounting: "upright" | "laid-down", heightMax?: number): RequiredLine {
  return {
    key, placement: "on-board", designators: [designator], quantity: 1, kind: "capacitor", farads: 1e-7,
    physical: { kind: "disc-capacitor", maxDiameterMm: 5, leadSpacingMm: 2.5, mounting }, minVolts: 16,
    componentIds: [designator.toLowerCase()], requirement: role(),
    ...(heightMax === undefined ? {} : { bodyHeightMaxMm: heightMax }),
  }
}

function source(supplier: string, unitPrice: number, lifecycle: "active" | "nrnd" = "active"): Source {
  return {
    supplier, url: `https://${supplier.toLowerCase()}.example/part`, currency: "USD", breaks: [{ quantity: 1, unitPrice }],
    checked: "2026-12-01", use: "standard",
    status: { lifecycle, stocking: "normally-stocked", seen: "2026-12-01", text: "invented fixture" },
  }
}

function entry(id: string, kind: CatalogEntry["kind"], sources: readonly Source[]): CatalogEntry {
  return {
    id, kind, description: `${id} description`, manufacturer: "Invented Maker", mpn: `${id.toUpperCase()}-MPN`,
    specs: {}, parameters: {}, evidence: [], why: "test fixture", stock: false, sources,
  }
}

const LINES: readonly RequiredLine[] = [
  resistor("resistor 1k", "R1", 1000),
  resistor("resistor 2k", "R2", 2000),
  disc("disc upright", "C1", "upright", 11),
  disc("disc laid", "C2", "laid-down"),
]

// R1 costs 1.00 at Mouser and 0.10 at Digi-Key; R2 is sold only at Digi-Key.
const R1_MOUSER = entry("r_1k_mouser", "resistor", [source("Mouser", 1)])
const R1_DIGIKEY = entry("r_1k_digikey", "resistor", [source("Digi-Key", 0.1)])
const R2_DIGIKEY = entry("r_2k_digikey", "resistor", [source("Digi-Key", 0.5)])
const C_UP = entry("c_100n_upright", "capacitor", [source("Mouser", 0.1)])
const C_LAID = entry("c_100n_laid", "capacitor", [source("Mouser", 0.1, "nrnd")])
const CATALOG: ReadonlyMap<string, CatalogEntry> = new Map(
  [R1_MOUSER, R1_DIGIKEY, R2_DIGIKEY, C_UP, C_LAID].map((item) => [item.id, item]),
)

function pick(part: string, site: string): Pick {
  return { part, site, by: "rule", selected: "2026-12-20" }
}

const BOM: BoardBom = {
  purchasing: { mode: "prototype", shrinkage: 0, stockQuantity: 100, maxStockUnitPrice: 1, maxStockOverage: 10 },
  excluded: [], allowances: {}, extras: [],
  liveCheck: { date: "2026-12-21", sites: ["Digi-Key", "Mouser"] },
  lines: {
    "resistor 1k": { part: "r_1k_mouser", site: "Mouser", by: "pin", why: "matched to the unit that passed the bench listen" },
    "resistor 2k": pick("r_2k_digikey", "Digi-Key"),
    "disc upright": pick("c_100n_upright", "Mouser"),
    "disc laid": pick("c_100n_laid", "Mouser"),
  },
}

function candidate(item: CatalogEntry): Candidate {
  const source = item.sources[0]
  if (source === undefined) throw new Error("fixture entry without a source")
  return { entry: item, site: source.supplier, sourceIndex: 0, nrnd: source.status?.lifecycle === "nrnd" }
}

/** The offline search over the fixture: R1 may be bought at either site, the others at their one. */
function offline(): OfflineSitePlan {
  const lines = [
    { id: lineSelectionId(BOARD, "resistor 1k"), candidates: [R1_MOUSER, R1_DIGIKEY] },
    { id: lineSelectionId(BOARD, "resistor 2k"), candidates: [R2_DIGIKEY] },
    { id: lineSelectionId(BOARD, "disc upright"), candidates: [C_UP] },
    { id: lineSelectionId(BOARD, "disc laid"), candidates: [C_LAID] },
  ].map((item) => ({
    id: item.id, board: BOARD, label: item.id, need: 1, spares: true, candidates: item.candidates.map(candidate),
  }))
  const selection = { lines, couplings: [], empty: [] }
  return { ok: true, selection, plan: chooseSitePlan(lines, [], BOM.purchasing, 1) }
}

function renderBoard(boundDeclared: boolean): string {
  const order = pickedOrder([{ board: BOARD, lines: LINES, bom: BOM, catalog: CATALOG }], BOM.purchasing, 1)
  return renderBomMarkdown({
    boardName: BOARD, conditions: "invented conditions", lines: LINES, nothingToBuy: [], uploadGate: COMPLETE,
    bom: BOM, catalog: CATALOG, order, boundDeclared,
    selection: {
      liveCheck: BOM.liveCheck, orderSite: orderSiteNotes(order, offline()),
      flags: flagRows([{ board: BOARD, lines: LINES, bom: BOM, catalog: CATALOG }], false),
      operating: [{ board: BOARD, operating: OPERATING }],
    },
  })
}

test("the Requirement column shows each line's label, its height bound, and an exemption for a laid-down body", () => {
  const text = renderBoard(true)
  expect(text).toContain("| Designators | Needs | Requirement | Qty |")
  expect(renderBoard(false)).toContain("| audio-precision tol<=1% | 1 |")
  expect(text).toContain("audio-precision tol<=1%; height <= 11 mm | 1 |")
  expect(text).toContain("audio-precision tol<=1%; height bound not applied (laid down) | 1 |")
})

test("Order site names the primary site, each line sent to the other site and why, and the split saving in each currency", () => {
  const text = renderBoard(false)
  expect(text).toContain("## Order site\n\nPrimary site: Mouser.")
  expect(text).toContain("| R2 | r_2k_digikey | Digi-Key | no qualifying part at Mouser |")
  expect(text).toContain("| Currency | One-site order | Split order | Saving |")
  expect(text).toContain("| USD | 1.70 USD | 0.80 USD | 0.90 USD |")
})

test("Search note carries the search guarantee verbatim", () => {
  expect(SEARCH_GUARANTEE).toBe(
    "No single line change and no consolidation lowers this order's cost. " +
      "This is not a claim that it is the cheapest possible order among the catalog's candidates.",
  )
  expect(renderBoard(false)).toContain(`## Search note\n\n${SEARCH_GUARANTEE}`)
})

test("Live check gives the date and the sites checked", () => {
  expect(renderBoard(false)).toContain("## Live check\n\nlast live check: 2026-12-21 (Digi-Key, Mouser)")
})

test("Flags lists every pin with its why, and an nrnd pick", () => {
  const text = renderBoard(false)
  expect(text).toContain("## Flags")
  expect(text).toContain("| pin | R1 | r_1k_mouser | Mouser | matched to the unit that passed the bench listen |")
  expect(text).toMatch(/\| nrnd \| C2 \| c_100n_laid \| Mouser \| not recommended for new designs[^|]* \|/)
})

test("Operating conditions state the ambient range and the statement", () => {
  expect(renderBoard(false)).toContain(
    "## Operating conditions\n\nAmbient range: -10 to 45 C.\n\ninvented fixture: a closed pedal enclosure, no airflow",
  )
})

test("no row or note shows the internal cost key", () => {
  expect(renderBoard(true).split("\n").filter((row) => /@(Mouser|Digi-Key)/.test(row))).toEqual([])
})

test("a part several lines share says each line's share of the buy", () => {
  const lines = [resistor("resistor 1k", "R1", 1000), { ...resistor("resistor 1k b", "R7", 1000), quantity: 3 }]
  const bom: BoardBom = {
    ...BOM, lines: { "resistor 1k": pick("r_1k_mouser", "Mouser"), "resistor 1k b": pick("r_1k_mouser", "Mouser") },
  }
  const order = pickedOrder([{ board: BOARD, lines, bom, catalog: CATALOG }], bom.purchasing, 1)
  const text = renderBomMarkdown({
    boardName: BOARD, conditions: "x", lines, nothingToBuy: [], uploadGate: COMPLETE, bom, catalog: CATALOG, order,
    boundDeclared: false,
    selection: {
      liveCheck: undefined, orderSite: orderSiteNotes(order, { ok: false, reason: "invented fixture: not searched" }),
      flags: [], operating: [{ board: BOARD, operating: OPERATING }],
    },
  })
  expect(text).toContain("bought with R1 (this line needs 3 of 4)")
})

test("a set's BOM.md carries the same sections, with each member's operating conditions", () => {
  const member = { name: BOARD, lines: LINES, bom: BOM, catalog: CATALOG, nothingToBuy: [], complete: true }
  const order = pickedOrder([{ board: BOARD, lines: LINES, bom: BOM, catalog: CATALOG }], BOM.purchasing, 1)
  const set = { dir: "/set", boards: ["/set/b"], sets: 1, purchasing: BOM.purchasing, liveCheck: BOM.liveCheck }
  const text = renderSetMarkdown("the-set", set, [member], order, COMPLETE, {
    liveCheck: BOM.liveCheck, orderSite: orderSiteNotes(order, offline()),
    flags: flagRows([{ board: BOARD, lines: LINES, bom: BOM, catalog: CATALOG }], true),
    operating: [{ board: BOARD, operating: OPERATING }, { board: "second-board", operating: OPERATING }],
  })
  for (const heading of ["## Order site", "## Search note", "## Live check", "## Flags", "## Operating conditions"]) {
    expect(text).toContain(heading)
  }
  expect(text).toContain("| second-board | -10 to 45 C | invented fixture: a closed pedal enclosure, no airflow |")
  expect(text).toContain("| pin | staged-board: R1 | r_1k_mouser | Mouser |")
})
