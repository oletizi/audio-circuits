/**
 * The BOM.md sections that say what was chosen and why (tools/bom/render-selection.ts): the
 * Requirement column, Order site, Search note, Live check, Flags and Operating conditions, from one
 * fixture plan. Every price, date, site statement and operating condition here is invented for the tests.
 */
import { expect, test } from "bun:test"
import type { BoardBom, Pick, Purchasing } from "../../tools/bom/board-bom.ts"
import type { Candidate } from "../../tools/bom/candidates.ts"
import type { CatalogEntry, Source } from "../../tools/bom/catalog.ts"
import type { OfflineSitePlan } from "../../tools/bom/order-notes.ts"
import { pickedOrder } from "../../tools/bom/picked.ts"
import { renderBomMarkdown } from "../../tools/bom/render.ts"
import { flagRows, orderSiteNotes, requirementCell, SEARCH_GUARANTEE } from "../../tools/bom/render-selection.ts"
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

interface OfflineLine {
  readonly key: string
  readonly candidates: readonly CatalogEntry[]
}

/** The offline search over the given lines, each with the catalog entries a qualifying search would find for it. */
function offlineOf(items: readonly OfflineLine[], purchasing: Purchasing = BOM.purchasing): OfflineSitePlan {
  const lines = items.map((item) => ({
    id: lineSelectionId(BOARD, item.key), board: BOARD, label: item.key, need: 1, spares: true,
    candidates: item.candidates.map(candidate),
  }))
  return { ok: true, selection: { lines, couplings: [], empty: [] }, plan: chooseSitePlan(lines, [], purchasing, 1) }
}

function offline(): OfflineSitePlan {
  return offlineOf([
    { key: "resistor 1k", candidates: [R1_MOUSER, R1_DIGIKEY] },
    { key: "resistor 2k", candidates: [R2_DIGIKEY] },
    { key: "disc upright", candidates: [C_UP] },
    { key: "disc laid", candidates: [C_LAID] },
  ])
}

interface Scenario {
  readonly lines: readonly RequiredLine[]
  readonly bom: BoardBom
  readonly catalog: ReadonlyMap<string, CatalogEntry>
  readonly offline: OfflineSitePlan
}

function renderScenario(scenario: Scenario, boundDeclared = false): string {
  const { lines, bom, catalog, offline: search } = scenario
  const boards = [{ board: BOARD, lines, bom, catalog }]
  const order = pickedOrder(boards, bom.purchasing, 1)
  return renderBomMarkdown({
    boardName: BOARD, conditions: "invented conditions", lines, nothingToBuy: [], uploadGate: COMPLETE,
    bom, catalog, order, boundDeclared,
    selection: {
      liveCheck: bom.liveCheck, orderSite: orderSiteNotes({ order, offline: search, boards, purchasing: bom.purchasing, sets: 1 }),
      flags: flagRows(boards, false, search),
      operating: [{ board: BOARD, operating: OPERATING }],
    },
  })
}

function renderBoard(boundDeclared: boolean): string {
  return renderScenario({ lines: LINES, bom: BOM, catalog: CATALOG, offline: offline() }, boundDeclared)
}

test("the Requirement column shows each line's label, its height bound, and why a bound does not apply", () => {
  const text = renderBoard(true)
  expect(text).toContain("| Designators | Needs | Requirement | Qty |")
  expect(renderBoard(false)).toContain("| audio-precision tol<=1% | 1 |")
  expect(text).toContain("audio-precision tol<=1%; height <= 11 mm | 1 |")
  expect(text).toContain("audio-precision tol<=1%; height bound not applied (laid down) | 1 |")
  expect(text).toContain("audio-precision tol<=1%; height bound not applied (axial, lies flat) | 1 |")
})

test("a non-axial, non-upright kind says the bound does not apply to the part, not that it is laid down", () => {
  const loop: RequiredLine = { ...resistor("test loop", "TP1", 0), kind: "ic", physical: { kind: "test-loop" } }
  const module: RequiredLine = { ...resistor("relay module", "K1", 0), kind: "ic", physical: { kind: "module", footprintName: "Relay_Invented" } }
  const text = renderScenario({ lines: [loop, module], bom: { ...BOM, lines: {} }, catalog: CATALOG, offline: offline() }, true)
  expect(text).toContain("| audio-precision tol<=1%; height bound does not apply to this part | 1 |")
  expect(text).not.toContain("laid down")
  expect(text).not.toContain("lies flat")
})

test("Order site names the primary site, each line of this order bought at the other site and why, and the saving in each currency", () => {
  const text = renderBoard(false)
  expect(text).toContain("## Order site\n\nPrimary site: Mouser, the site most of this order's recorded picks are at.")
  expect(text).toContain("| R2 | r_2k_digikey | Digi-Key | no qualifying part at Mouser |")
  expect(text).toContain("| Currency | This order | If every line could go to either site | Saving |")
  expect(text).toContain("| USD | 1.70 USD | 0.80 USD | 0.90 USD |")
})

/** One more line picked at Digi-Key, beside two anchors at Mouser, so Mouser is primary and the extra line is away. */
function awayScenario(pickPrice: number, mouserPrice: number, pin?: string): string {
  const picked = entry("x_digikey", "resistor", [source("Digi-Key", pickPrice)])
  const alternative = entry("x_mouser", "resistor", [source("Mouser", mouserPrice)])
  const lines = [LINES[2], LINES[3], resistor("resistor x", "R9", 9000)].filter((line): line is RequiredLine => line !== undefined)
  const bom: BoardBom = {
    ...BOM,
    lines: {
      "disc upright": pick("c_100n_upright", "Mouser"), "disc laid": pick("c_100n_laid", "Mouser"),
      "resistor x": pin === undefined ? pick("x_digikey", "Digi-Key") : { part: "x_digikey", site: "Digi-Key", by: "pin", why: pin },
    },
  }
  const catalog = new Map([...CATALOG, [picked.id, picked], [alternative.id, alternative]])
  return renderScenario({
    lines, bom, catalog,
    offline: offlineOf([
      { key: "disc upright", candidates: [C_UP] }, { key: "disc laid", candidates: [C_LAID] },
      { key: "resistor x", candidates: [picked, alternative] },
    ]),
  })
}

test("an away line that is pinned says so, with the pin's why", () => {
  expect(awayScenario(0.1, 0.5, "invented: the unit that passed the bench listen"))
    .toContain("| R9 | x_digikey | Digi-Key | pinned: invented: the unit that passed the bench listen |")
})

test("an away line cheaper at its own site for this order says so", () => {
  expect(awayScenario(0.1, 5)).toContain("| R9 | x_digikey | Digi-Key | Digi-Key was cheaper for this order |")
})

test("an away line the recorded plan does not show to be cheaper there says make select would reconsider it", () => {
  expect(awayScenario(5, 0.1)).toContain(
    "| R9 | x_digikey | Digi-Key | a qualifying part at Mouser is in the catalog; make select would reconsider it |",
  )
})

test("the not-carried column of the upload note names the part and where it is picked", () => {
  const text = renderBoard(false)
  expect(text).toContain("| Supplier | File | Items | Order total | Not in this file |")
  expect(text).toContain("(r_2k_digikey, picked at Digi-Key) |")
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

test("Flags lists every pin with its why, and an nrnd pick without claiming why it was chosen", () => {
  const text = renderBoard(false)
  expect(text).toContain("## Flags")
  expect(text).toContain("| pin | R1 | r_1k_mouser | Mouser | matched to the unit that passed the bench listen |")
  expect(text).toContain("| nrnd | C2 | c_100n_laid | Mouser | not recommended for new designs (NRND) |")
  expect(text).not.toContain("because no active part")
})

test("a pinned nrnd part gets both rows, and says an active part now qualifies when the catalog has one", () => {
  const nrnd = entry("pinned_nrnd", "resistor", [source("Mouser", 0.1, "nrnd")])
  const active = entry("active_alt", "resistor", [source("Mouser", 0.2)])
  const lines = [resistor("resistor 1k", "R1", 1000)]
  const bom: BoardBom = { ...BOM, lines: { "resistor 1k": { part: "pinned_nrnd", site: "Mouser", by: "pin", why: "invented bench reason" } } }
  const catalog = new Map([[nrnd.id, nrnd], [active.id, active]])
  const text = renderScenario({ lines, bom, catalog, offline: offlineOf([{ key: "resistor 1k", candidates: [nrnd, active] }]) })
  expect(text).toContain("| pin | R1 | pinned_nrnd | Mouser | invented bench reason |")
  expect(text).toContain("| nrnd | R1 | pinned_nrnd | Mouser | not recommended for new designs (NRND); an active part now qualifies (run make select) |")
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
      liveCheck: undefined, orderSite: orderSiteNotes({
        order, offline: { ok: false, reason: "invented fixture: not searched" },
        boards: [{ board: BOARD, lines, bom, catalog: CATALOG }], purchasing: bom.purchasing, sets: 1,
      }),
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
    liveCheck: BOM.liveCheck, orderSite: orderSiteNotes({ order, offline: offline(), boards: [{ board: BOARD, lines: LINES, bom: BOM, catalog: CATALOG }], purchasing: BOM.purchasing, sets: 1 }),
    flags: flagRows([{ board: BOARD, lines: LINES, bom: BOM, catalog: CATALOG }], true, offline()),
    operating: [{ board: BOARD, operating: OPERATING }, { board: "second-board", operating: OPERATING }],
  })
  for (const heading of ["## Order site", "## Search note", "## Live check", "## Flags", "## Operating conditions"]) {
    expect(text).toContain(heading)
  }
  expect(text).toContain("| second-board | -10 to 45 C | invented fixture: a closed pedal enclosure, no airflow |")
  expect(text).toContain("| pin | staged-board: R1 | r_1k_mouser | Mouser |")
})

test("an nrnd pick whose line is missing from the offline selection throws instead of reading as no active part", () => {
  const boards = [{ board: BOARD, lines: LINES, bom: BOM, catalog: CATALOG }]
  const partial = offlineOf([{ key: "resistor 1k", candidates: [R1_MOUSER] }])
  expect(() => flagRows(boards, false, partial)).toThrow(/line ".*disc laid" is not in the offline selection/)
})

test("a line met only on a declared minShownByStatedMax is flagged prototype only, naming the acceptance and G402", () => {
  const picked = Object.keys(BOM.lines)[0]
  if (picked === undefined) throw new Error("fixture: BOM has no picked line")
  const accepting: PositionRequirement = {
    kind: "role", role: "supply", why: "invented fixture",
    constraints: [{ kind: "esr", minOhms: 0.1, maxOhms: 1, source: "invented fixture", minShownByStatedMax: "invented acceptance" }],
  }
  const lines = LINES.map((line) => (line.key === picked ? { ...line, requirement: accepting } : line))
  const rows = flagRows([{ board: BOARD, lines, bom: BOM, catalog: CATALOG }], false, offline())
  const flagged = rows.filter((row) => row.flag === "prototype only")
  expect(flagged).toHaveLength(1)
  expect(flagged[0]?.why).toContain("invented acceptance")
  expect(flagged[0]?.why).toContain("before any production PCB or BOM")
  expect(flagged[0]?.why).toContain("G402")
  expect(flagRows([{ board: BOARD, lines: LINES, bom: BOM, catalog: CATALOG }], false, offline())
    .filter((row) => row.flag === "prototype only")).toEqual([])
})

test("under a waived height bound (G403), a pick taller than the bound or stating no height is flagged prototype only", () => {
  const waiver = { maxMm: 11, acceptance: "invented waiver" }
  const lines = LINES.map((line) => {
    if (line.key !== "disc upright") return line
    const { bodyHeightMaxMm: _dropped, ...rest } = line
    return { ...rest, prototypeHeightBound: waiver }
  })
  const withHeight = (mm: number): ReadonlyMap<string, CatalogEntry> =>
    new Map([...CATALOG].map(([id, item]) => [id, id === C_UP.id ? { ...item, parameters: { "body-height-mm": mm } } : item]))
  const flagged = (catalog: ReadonlyMap<string, CatalogEntry>) =>
    flagRows([{ board: BOARD, lines, bom: BOM, catalog, heightWaiver: waiver }], false, offline())
      .filter((row) => row.flag === "prototype only")

  const unstated = flagged(CATALOG)
  expect(unstated).toHaveLength(1)
  expect(unstated[0]?.part).toBe(C_UP.id)
  expect(unstated[0]?.why).toContain("states no body height")
  expect(unstated[0]?.why).toContain("invented waiver")
  expect(unstated[0]?.why).toContain("before any production PCB or BOM")

  const tall = flagged(withHeight(12.5))
  expect(tall).toHaveLength(1)
  expect(tall[0]?.why).toContain("12.5 mm against the 11 mm bound")

  expect(flagged(withHeight(11))).toEqual([])
  expect(requirementCell(lines.find((line) => line.key === "disc upright") ?? LINES[0]!, true))
    .toContain("height bound (<= 11 mm) waived for the prototype")
})

test("under a waived height bound (G403), an upright extra taller than the bound is flagged; a fixed extra is not", () => {
  const socket = { ...entry("socket_dip8", "accessory", [source("Mouser", 0.2)]), parameters: { "body-height-mm": 14 } }
  const catalog: ReadonlyMap<string, CatalogEntry> = new Map([...CATALOG, [socket.id, socket]])
  const bom: BoardBom = {
    ...BOM,
    extras: [
      { part: socket.id, site: "Mouser", quantity: 1, spares: false, why: "dip8 socket", requirement: { kind: "accessory", specs: { pins: 8 }, why: "invented fixture" } },
      { part: socket.id, site: "Mouser", quantity: 1, spares: false, why: "fixed socket" },
    ],
  }
  const rows = flagRows([{ board: BOARD, lines: LINES, bom, catalog, heightWaiver: { maxMm: 11, acceptance: "invented waiver" } }], false, offline())
    .filter((row) => row.flag === "prototype only")
  expect(rows.map((row) => row.line)).toEqual(["dip8 socket"])
  expect(rows[0]?.why).toContain("14 mm against the 11 mm bound")
})
