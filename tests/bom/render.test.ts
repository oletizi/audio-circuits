import { test, expect } from "bun:test"
import { renderBomMarkdown } from "../../tools/bom/render.ts"
import { pickedOrder } from "../../tools/bom/picked.ts"
import { COMPLETE } from "../../tools/bom/upload.ts"
import type { BomLine, RequiredLine } from "../../tools/bom/types.ts"
import type { PositionRequirement } from "../../tools/bom/requirements.ts"
import type { OfflineSitePlan } from "../../tools/bom/order-notes.ts"
import { flagRows, orderSiteNotes } from "../../tools/bom/render-selection.ts"
import type { BoardBom, Extra, Pick } from "../../tools/bom/board-bom.ts"
import type { CatalogEntry, Source } from "../../tools/bom/catalog.ts"

// Every price in this file is invented for the tests.

/** Every price and every operating condition in this file is invented for the tests. */
const OPERATING = { ambientC: { min: 0, max: 40 }, statement: "invented fixture conditions: bench, no airflow" } as const

type RenderInput = Omit<Parameters<typeof renderBomMarkdown>[0], "order" | "lines" | "selection" | "boundDeclared"> & {
  readonly lines: readonly (BomLine | RequiredLine)[]
  readonly boundDeclared?: boolean
  readonly offline?: OfflineSitePlan
}

/** A line with the audio-precision requirement, unless it already carries its own. */
function required(line: BomLine | RequiredLine): RequiredLine {
  if ("requirement" in line) return line
  return { ...line, componentIds: line.designators.map((id) => id.toLowerCase()), requirement: ROLE }
}

const ROLE: PositionRequirement = { kind: "role", role: "audio-precision", constraints: [], why: "test fixture" }

/** renderBomMarkdown with the recorded order its bom's picks make, as tools/bom/run.ts builds it. */
function render(input: RenderInput): string {
  const lines = input.lines.map(required)
  const boards = [{ board: input.boardName, lines, bom: input.bom, catalog: input.catalog }]
  const order = pickedOrder([{ board: input.boardName, lines, bom: input.bom, catalog: input.catalog }], input.bom.purchasing, 1)
  const offline = input.offline ?? { ok: false, reason: "invented fixture: the offline search was not run" }
  return renderBomMarkdown({
    ...input, lines, order, boundDeclared: input.boundDeclared ?? false,
    selection: {
      liveCheck: input.bom.liveCheck, orderSite: orderSiteNotes({ order, offline, boards, purchasing: input.bom.purchasing, sets: 1 }),
      flags: flagRows(boards, false, offline),
      operating: [{ board: input.boardName, operating: OPERATING }],
    },
  })
}

function resistorLine(overrides: Partial<BomLine> = {}): BomLine {
  return {
    key: "resistor 100k 0207",
    placement: "on-board",
    designators: ["R2", "R10"],
    quantity: 2,
    kind: "resistor",
    ohms: 100_000,
    physical: { kind: "axial-resistor", body: "0207", leadSpacingMm: 10.16 },
    minWatts: 0.25,
    ...overrides,
  }
}

const PANEL_POT_LINE: BomLine = {
  key: "potentiometer 25K linear panel-pot",
  placement: "off-board",
  designators: ["RV5"],
  quantity: 1,
  kind: "potentiometer",
  ohms: 25_000,
  taper: "linear",
  physical: { kind: "panel-pot" },
}

function source(overrides: Partial<Source> = {}): Source {
  return {
    supplier: "Mouser",
    url: "https://mouser.com/x",
    currency: "USD",
    breaks: [{ quantity: 1, unitPrice: 0.1 }, { quantity: 100, unitPrice: 0.012 }],
    checked: "2026-09-01",
    use: "standard",
    ...overrides,
  }
}

function entry(overrides: Partial<CatalogEntry> = {}): CatalogEntry {
  return {
    id: "r_100k_0207",
    kind: "resistor",
    description: "100k 1/4W metal film resistor, 0207 body",
    manufacturer: "Yageo",
    mpn: "CFR-25JB-52-100K",
    specs: { ohms: 100_000, watts: 0.25, package: "0207", leadSpacingMm: 10.16 },
    parameters: {}, evidence: [],
    why: "test fixture",
    stock: true,
    sources: [source()],
    ...overrides,
  }
}

type ExtraFixture = Omit<Extra, "site" | "selected"> & { readonly site?: string }
type BomFixture = Partial<Omit<BoardBom, "lines" | "extras">> & {
  readonly lines?: Readonly<Record<string, string | Pick>>
  readonly extras?: readonly ExtraFixture[]
}

/** A bom whose string lines are rule picks at Mouser, and whose extras are at Mouser unless they say. */
function bom(overrides: BomFixture = {}): BoardBom {
  const lines: Record<string, Pick> = {}
  for (const [key, pick] of Object.entries(overrides.lines ?? { "resistor 100k 0207": "r_100k_0207" })) {
    lines[key] = typeof pick === "string" ? { part: pick, site: "Mouser", by: "rule", selected: "2026-09-30" } : pick
  }
  const extras = (overrides.extras ?? []).map((extra) => ({ site: "Mouser", selected: "2026-09-30", ...extra }))
  return {
    purchasing: { mode: "prototype", shrinkage: 0.1, stockQuantity: 100, maxStockUnitPrice: 1, maxStockOverage: 10 },
    excluded: [],
    allowances: {},
    ...overrides,
    lines,
    extras,
  }
}

test("renders a title, conditions, an on-board table and a totals table", () => {
  const catalog = new Map([["r_100k_0207", entry()]])
  const text = render({ nothingToBuy: [], uploadGate: COMPLETE,
    boardName: "staged-board", conditions: "9V rail, gain trim at noon", lines: [resistorLine()], bom: bom(), catalog,
  })
  expect(text).toContain("# staged-board bill of materials")
  expect(text).toContain("9V rail, gain trim at noon")
  expect(text).toContain("## On the board")
  expect(text).not.toContain("## Off the board")
  expect(text).not.toContain("## Extras")
  expect(text).toContain("## Totals")
  expect(text).toContain("R2, R10")
  expect(text).toContain("Yageo CFR-25JB-52-100K")
  expect(text).toContain("[Mouser (standard)](https://mouser.com/x) (checked 2026-09-01)")
})

test("unchosen line renders a row saying \"not chosen\"", () => {
  const catalog = new Map<string, CatalogEntry>()
  const text = render({ nothingToBuy: [], uploadGate: COMPLETE,
    boardName: "b", conditions: "x", lines: [resistorLine()], bom: bom({ lines: {} }), catalog,
  })
  expect(text).toContain(
    "| R2, R10 | 100K, 0207 axial, 10.16 mm leads, min 0.25 W | audio-precision | 2 | not chosen | not chosen | not chosen " +
      "| not chosen | not chosen | not chosen |",
  )
})

test("every section table has a Needs column after Designators", () => {
  const catalog = new Map([["r_100k_0207", entry()]])
  const text = render({ nothingToBuy: [], uploadGate: COMPLETE,
    boardName: "b", conditions: "x", lines: [resistorLine()], bom: bom(), catalog,
  })
  expect(text).toContain("| Designators | Needs | Requirement | Qty | Buy | Description |")
  expect(text).toContain("| R2, R10 | 100K, 0207 axial, 10.16 mm leads, min 0.25 W | audio-precision | 2 |")
})

test("off-board panel pot rows state what they need", () => {
  const text = render({ nothingToBuy: [], uploadGate: COMPLETE,
    boardName: "b", conditions: "x", lines: [PANEL_POT_LINE], bom: bom({ lines: {} }), catalog: new Map(),
  })
  expect(text).toContain("| RV5 | 25K, linear, panel pot | audio-precision | 1 | not chosen |")
})

test("a chosen id absent from the catalog renders \"unknown part\" instead of throwing", () => {
  const catalog = new Map<string, CatalogEntry>()
  const text = render({ nothingToBuy: [], uploadGate: COMPLETE,
    boardName: "b", conditions: "x", lines: [resistorLine()], bom: bom(), catalog,
  })
  expect(text).toContain('unknown part "r_100k_0207"')
})

test("a stock part whose target is above every break buys the target at the largest break's price", () => {
  const catalog = new Map([["r_100k_0207", entry({
    sources: [source({ breaks: [{ quantity: 1, unitPrice: 0.1 }, { quantity: 100, unitPrice: 0.012 }] })],
  })]])
  // quantity 200 -> cover = ceil(200 * 1.1) = 220, above the largest (100) break: 220 at 0.012.
  const text = render({ nothingToBuy: [], uploadGate: COMPLETE,
    boardName: "b", conditions: "x", lines: [resistorLine({ quantity: 200, designators: ["R1"] })], bom: bom(), catalog,
  })
  expect(text).toContain("| 200 | 220 |")
  expect(text).toContain("2.64 USD")
})

test("off-board lines render under \"Off the board\"", () => {
  const catalog = new Map([["pot_25k", {
    id: "pot_25k", kind: "potentiometer" as const, description: "25k linear pot, 16mm, solid shaft, PCB pins",
    specs: { ohms: 25_000, taper: "linear" as const }, parameters: {}, evidence: [], why: "test", stock: false,
    sources: [source({ breaks: [{ quantity: 1, unitPrice: 1.5 }] })],
  }]])
  const text = render({ nothingToBuy: [], uploadGate: COMPLETE,
    boardName: "b", conditions: "x", lines: [PANEL_POT_LINE],
    bom: bom({ lines: { "potentiometer 25K linear panel-pot": "pot_25k" } }), catalog,
  })
  expect(text).toContain("## Off the board")
  expect(text).not.toContain("## On the board")
})

test("extras render under \"Extras\", using the reason as the identifying label", () => {
  const catalog = new Map([["transistor_socket_to92", {
    id: "transistor_socket_to92", kind: "accessory" as const, description: "TO-92 transistor socket",
    specs: {}, parameters: {}, evidence: [], why: "test", stock: true,
    sources: [source({ breaks: [{ quantity: 1, unitPrice: 0.1 }, { quantity: 50, unitPrice: 0.05 }] })],
  }]])
  const text = render({ nothingToBuy: [], uploadGate: COMPLETE,
    boardName: "b", conditions: "x", lines: [], catalog,
    bom: bom({ lines: {}, extras: [{ part: "transistor_socket_to92", quantity: 6, why: "one per BJT, plus spares", spares: true }] }),
  })
  expect(text).toContain("## Extras")
  expect(text).toContain("| one per BJT, plus spares | - | - | 6 |")
  expect(text).toContain("TO-92 transistor socket")
})

test("an extra with spares false buys its quantity without the shrinkage margin", () => {
  const catalog = new Map([["wire_kit", {
    id: "wire_kit", kind: "accessory" as const, description: "hookup wire kit",
    specs: {}, parameters: {}, evidence: [], why: "test", stock: false,
    sources: [source({ breaks: [{ quantity: 1, unitPrice: 25.33 }] })],
  }]])
  const extra = { part: "wire_kit", quantity: 1, why: "wiring" }
  const without = render({ nothingToBuy: [], uploadGate: COMPLETE,
    boardName: "b", conditions: "x", lines: [], catalog,
    bom: bom({ lines: {}, extras: [{ ...extra, spares: false }] }),
  })
  expect(without).toContain("| wiring | - | - | 1 | 1 |")
  expect(without).toContain("| Mouser | USD | 25.33 |")
  const withSpares = render({ nothingToBuy: [], uploadGate: COMPLETE,
    boardName: "b", conditions: "x", lines: [], catalog,
    bom: bom({ lines: {}, extras: [{ ...extra, spares: true }] }),
  })
  expect(withSpares).toContain("| wiring | - | - | 1 | 2 |")
})

test("unit prices under 0.10 show up to four decimals; line and total prices show two", () => {
  const catalog = new Map([["r_100k_0207", entry({
    sources: [source({ breaks: [{ quantity: 1, unitPrice: 0.1 }, { quantity: 100, unitPrice: 0.012 }] })],
  })]])
  // need 2 -> cover 3, target max(3, stockQuantity 100) = 100 -> the 100 break applies.
  const text = render({ nothingToBuy: [], uploadGate: COMPLETE,
    boardName: "b", conditions: "x", lines: [resistorLine({ quantity: 2 })], bom: bom(), catalog,
  })
  expect(text).toContain("0.012 USD")
  expect(text).toContain("1.20 USD")
})

test("totals are per supplier AND currency, never combined across currencies", () => {
  const catalog = new Map([
    ["r_100k_0207", entry({
      stock: false,
      sources: [source({ supplier: "Mouser", currency: "USD", breaks: [{ quantity: 1, unitPrice: 0.1 }] })],
    })],
    ["r_47k_0207", entry({
      id: "r_47k_0207", stock: false,
      sources: [source({ supplier: "Tayda", currency: "GBP", breaks: [{ quantity: 1, unitPrice: 0.2 }] })],
    })],
  ])
  const lines = [
    resistorLine({ quantity: 1, designators: ["R1"] }),
    resistorLine({ key: "resistor 47k 0207", quantity: 1, designators: ["R2"], ohms: 47_000 }),
  ]
  const text = render({ nothingToBuy: [], uploadGate: COMPLETE,
    boardName: "b", conditions: "x", lines,
    bom: bom({ lines: {
      "resistor 100k 0207": "r_100k_0207",
      "resistor 47k 0207": { part: "r_47k_0207", site: "Tayda", by: "rule", selected: "2026-09-30" },
    } }),
    catalog,
  })
  // need 1 -> cover = ceil(1 * 1.1) = 2 (shrinkage 0.1, prototype mode) -> 2 units at the
  // single break's unit price: 2 x 0.1 = 0.20 USD; 2 x 0.2 = 0.40 GBP.
  expect(text).toMatch(/\| Mouser \| USD \| 0\.20 \|/)
  expect(text).toMatch(/\| Tayda \| GBP \| 0\.40 \|/)
})

test("rendering is byte-for-byte deterministic for the same inputs", () => {
  const catalog = new Map([["r_100k_0207", entry()]])
  const input = { nothingToBuy: [], uploadGate: COMPLETE, boardName: "staged-board", conditions: "9V rail", lines: [resistorLine()], bom: bom(), catalog }
  expect(render(input)).toBe(render(input))
})

test("no date appears anywhere except a source's own \"checked\" date", () => {
  const catalog = new Map([["r_100k_0207", entry({ sources: [source({ checked: "2026-03-15" })] })]])
  const text = render({ nothingToBuy: [], uploadGate: COMPLETE,
    boardName: "b", conditions: "x", lines: [resistorLine()], bom: bom(), catalog,
  })
  const dates = text.match(/\d{4}-\d{2}-\d{2}/g) ?? []
  expect(dates).toEqual(["2026-03-15"])
})

test("lines are ordered deterministically within a section by kind then numeric value, not the key's text", () => {
  const catalog = new Map([
    ["r_100k_0207", entry()],
    ["r_47k_0207", entry({ id: "r_47k_0207", specs: { ohms: 47_000, watts: 0.25, package: "0207", leadSpacingMm: 10.16 } })],
  ])
  const lines = [
    resistorLine({ quantity: 1, designators: ["R1"] }),
    resistorLine({ key: "resistor 47k 0207", quantity: 1, designators: ["R2"], ohms: 47_000 }),
  ]
  const text = render({ nothingToBuy: [], uploadGate: COMPLETE,
    boardName: "b", conditions: "x", lines,
    bom: bom({ lines: { "resistor 100k 0207": "r_100k_0207", "resistor 47k 0207": "r_47k_0207" } }),
    catalog,
  })
  // 47k sorts before 100k numerically, even though "resistor 100k 0207" sorts before
  // "resistor 47k 0207" as plain text ("1" < "4") - the key's text is only the final
  // tie-break (tools/bom/ordering.ts), not the primary order.
  const onBoardSection = text.split("## On the board")[1]
  const r47Index = onBoardSection.indexOf("R2")
  const r100Index = onBoardSection.indexOf("R1")
  expect(r47Index).toBeGreaterThan(0)
  expect(r100Index).toBeGreaterThan(r47Index)
})

test("a \"Bulk buys\" note under the totals says which lines are bought in bulk and which are not, and why", () => {
  const catalog = new Map([
    ["r_100k_0207", entry()],
    ["hdr", entry({
      id: "hdr", description: "3-pin header",
      sources: [source({ breaks: [{ quantity: 1, unitPrice: 0.29 }, { quantity: 250, unitPrice: 0.271 }] })],
    })],
  ])
  const header = resistorLine({ key: "connector hdr", designators: ["J1"], quantity: 3 })
  const text = render({ nothingToBuy: [], uploadGate: COMPLETE,
    boardName: "b", conditions: "x", lines: [resistorLine(), header], catalog,
    bom: bom({
      purchasing: { mode: "prototype", shrinkage: 0.1, stockQuantity: 100, maxStockUnitPrice: 0.15, maxStockOverage: 10 },
      lines: { "resistor 100k 0207": "r_100k_0207", "connector hdr": "hdr" },
    }),
  })
  const note = text.slice(text.indexOf("## Totals"))
  expect(note).toContain("## Bulk buys")
  expect(note).toContain("Bought in bulk:\n\n- b: R2, R10 (r_100k_0207) at Mouser: 100 at 0.012 USD")
  expect(note).toContain(
    "Not bought in bulk:\n\n- b: J1 (hdr) at Mouser: not 250 - its unit price 0.271 USD is over the 0.15 USD bulk cap; buying 4",
  )
  expect(text).toContain("| J1 |")
  expect(text).toContain("0.29 USD")
})

test("a footprint with nothing to buy is listed under \"Nothing to buy\" with its designators", () => {
  const catalog = new Map([["r_100k_0207", entry()]])
  const nothing = [{ footprintName: "TestPoint_THTPad_D2.0mm_Drill1.0mm", what: "bare test pad", designators: ["TP1", "TP2"] }]
  const text = render({
    nothingToBuy: nothing, uploadGate: COMPLETE, boardName: "b", conditions: "x", lines: [resistorLine()], bom: bom(), catalog,
  })
  expect(text).toContain("## Nothing to buy")
  expect(text).toContain("| TP1, TP2 | bare test pad | TestPoint_THTPad_D2.0mm_Drill1.0mm |")
  expect(text.indexOf("## Nothing to buy")).toBeLessThan(text.indexOf("## Totals"))

  const none = render({ nothingToBuy: [], uploadGate: COMPLETE, boardName: "b", conditions: "x", lines: [resistorLine()], bom: bom(), catalog })
  expect(none).not.toContain("## Nothing to buy")
})

test("no \"Bulk buys\" note when no part is a stock part", () => {
  const catalog = new Map([["r_100k_0207", entry({ stock: false })]])
  const text = render({ nothingToBuy: [], uploadGate: COMPLETE, boardName: "b", conditions: "x", lines: [resistorLine()], bom: bom(), catalog })
  expect(text).not.toContain("## Bulk buys")
})

test("an excluded line is complete, not bought, and rendered with its reason", () => {
  const catalog = new Map([["r_100k_0207", entry()]])
  const hdr = resistorLine({ key: "connector hdr", designators: ["J1", "J2"], quantity: 2, kind: "connector" })
  const board = bom({ excluded: [{ line: "connector hdr", why: "owner buys the headers" }] })
  const text = render({ nothingToBuy: [], uploadGate: COMPLETE, boardName: "b", conditions: "x", lines: [resistorLine(), hdr], bom: board, catalog })
  expect(text).toContain("## Not bought here")
  expect(text).toMatch(/\| J1, J2 \| [^|]+ \| owner buys the headers \|/)
  expect(text).not.toContain("not chosen")
  const onBoard = text.slice(text.indexOf("## On the board"), text.indexOf("## Not bought here"))
  expect(onBoard).not.toContain("J1")
  expect(text.indexOf("## Not bought here")).toBeLessThan(text.indexOf("## Totals"))

  const none = render({ nothingToBuy: [], uploadGate: COMPLETE, boardName: "b", conditions: "x", lines: [resistorLine()], bom: bom(), catalog })
  expect(none).not.toContain("## Not bought here")
})

test("a part two lines share is bought once: the first line carries the buy, the second says which line bought it", () => {
  const catalog = new Map([["r_100k_0207", entry({ stock: false, sources: [source({ breaks: [{ quantity: 1, unitPrice: 0.1 }] })] })]])
  const lines = [
    resistorLine({ quantity: 1, designators: ["R1"] }),
    resistorLine({ key: "resistor 100k 0207 [control]", quantity: 1, designators: ["R2"] }),
  ]
  const text = render({
    nothingToBuy: [], uploadGate: COMPLETE, boardName: "b", conditions: "x", lines, catalog,
    bom: bom({ lines: { "resistor 100k 0207": "r_100k_0207", "resistor 100k 0207 [control]": "r_100k_0207" } }),
  })
  // Need 2, cover ceil(2 x 1.1) = 3 at 0.10 = 0.30 USD, once.
  expect(text).toContain("| R1 |")
  expect(text).toContain("| 3 |")
  expect(text).toContain("bought with R1")
  expect(text).toMatch(/\| Mouser \| USD \| 0\.30 \|/)
})
