/**
 * Tests for a bom.json substitution (tools/bom/board-bom.ts `Substitution`): a part bought
 * under a part number other than the model's, with the person's reason. Fit compares the
 * catalog part's type with the stand-in (tools/bom/fit.ts), tools/bom/substitution.ts refuses
 * one that cannot mean anything, and both BOM.md renderers show it.
 */
import { test, expect } from "bun:test"
import { misfits } from "../../tools/bom/fit.ts"
import { compareBom, isComplete } from "../../tools/bom/report.ts"
import { renderBomMarkdown } from "../../tools/bom/render.ts"
import { renderSetMarkdown } from "../../tools/bom/render-set.ts"
import { parseBoardBom, type BoardBom } from "../../tools/bom/board-bom.ts"
import { COMPLETE } from "../../tools/bom/upload.ts"
import type { BomLine } from "../../tools/bom/types.ts"
import type { CatalogEntry } from "../../tools/bom/catalog.ts"

const KEY = "ic REG-12/X TO-220-3_Vertical"
const PART = "regulator-reg-12"
const SUBSTITUTION = { standIn: "REG-12", why: "the model's REG-12/X has no stock; the owner chose REG-12" }

const REGULATOR_LINE: BomLine = {
  key: KEY, placement: "on-board", designators: ["U2"], quantity: 1,
  kind: "ic", partType: "REG-12/X", physical: { kind: "to220", pins: 3 },
}

const RESISTOR_LINE: BomLine = {
  key: "resistor 10R 0207", placement: "on-board", designators: ["R1"], quantity: 1,
  kind: "resistor", ohms: 10, physical: { kind: "axial-resistor", body: "0207", leadSpacingMm: 10.16 }, minWatts: 0.25,
}

function regulator(type: string, pins = 3): CatalogEntry {
  return {
    id: PART, kind: "ic", description: "12 V regulator", mpn: type,
    specs: { type, package: "TO-220", pins }, parameters: {}, evidence: [], why: "test fixture", stock: false,
    sources: [{
      supplier: "Digi-Key", url: "https://digikey.com/x", currency: "USD",
      breaks: [{ quantity: 1, unitPrice: 2.4 }], checked: "2026-12-26", use: "standard",
    }],
  }
}

function bom(overrides: Partial<BoardBom> = {}): BoardBom {
  return {
    purchasing: { mode: "prototype", shrinkage: 0.1, stockQuantity: 100, maxStockUnitPrice: 0.15, maxStockOverage: 0.5 },
    lines: { [KEY]: PART },
    extras: [],
    excluded: [],
    allowances: {},
    substitutions: {},
    ...overrides,
  }
}

const CATALOG = new Map([[PART, regulator("REG-12")]])
const TODAY = "2026-12-26"

// Fit.

test("the stand-in part fits a line carrying its substitution", () => {
  expect(misfits(REGULATOR_LINE, regulator("REG-12"), undefined, SUBSTITUTION)).toEqual([])
  const report = compareBom([REGULATOR_LINE], bom({ substitutions: { [KEY]: SUBSTITUTION } }), CATALOG, TODAY, 45)
  expect(report.unmet).toEqual([])
  expect(isComplete(report)).toBe(true)
})

test("without the substitution the stand-in part misfits on its type", () => {
  expect(misfits(REGULATOR_LINE, regulator("REG-12"))).toEqual([{ field: "type", needed: "REG-12/X", found: "REG-12" }])
  const report = compareBom([REGULATOR_LINE], bom(), CATALOG, TODAY, 45)
  expect(report.unmet.map((item) => item.line.key)).toEqual([KEY])
})

test("under a substitution the model's own part misfits, and the misfit names the substitution", () => {
  expect(misfits(REGULATOR_LINE, regulator("REG-12/X"), undefined, SUBSTITUTION))
    .toEqual([{ field: "type", needed: "REG-12 (bom.json substitution for REG-12/X)", found: "REG-12/X" }])
})

test("every other check still applies under a substitution", () => {
  expect(misfits(REGULATOR_LINE, regulator("REG-12", 5), undefined, SUBSTITUTION))
    .toEqual([{ field: "pins", needed: "3", found: "5" }])
})

// Refusals.

test("a substitution for a line the circuit does not have refuses", () => {
  expect(() => compareBom([REGULATOR_LINE], bom({ substitutions: { "ic gone": SUBSTITUTION } }), CATALOG, TODAY, 45))
    .toThrow(/substitutions\["ic gone"\] names no line of this board's circuit/)
})

test("a substitution with an empty or missing why refuses at parse", () => {
  const base = {
    purchasing: { mode: "run", boards: 1, shrinkage: 0.1 }, lines: {}, extras: [],
  }
  expect(() => parseBoardBom({ ...base, substitutions: { [KEY]: { standIn: "REG-12", why: " " } } }, "bom.json"))
    .toThrow(/substitutions\["ic REG-12\/X TO-220-3_Vertical"\]\.why .*missing or not a non-empty string/)
  expect(() => parseBoardBom({ ...base, substitutions: { [KEY]: { standIn: "REG-12" } } }, "bom.json"))
    .toThrow(/\.why .*missing/)
  expect(() => parseBoardBom({ ...base, substitutions: { [KEY]: { why: "w" } } }, "bom.json"))
    .toThrow(/\.standIn is missing/)
  expect(() => parseBoardBom({ ...base, substitutions: { [KEY]: { ...SUBSTITUTION, mpn: "x" } } }, "bom.json"))
    .toThrow(/\.mpn is not a field of a substitution/)
  expect(() => parseBoardBom({ ...base, substitutions: [] }, "bom.json")).toThrow(/substitutions is an array/)
  expect(parseBoardBom({ ...base, substitutions: { [KEY]: SUBSTITUTION } }, "bom.json").substitutions)
    .toEqual({ [KEY]: SUBSTITUTION })
  expect(parseBoardBom(base, "bom.json").substitutions).toEqual({})
})

test("a stand-in equal to the model's part refuses", () => {
  const same = { standIn: "REG-12/X", why: "w" }
  expect(() => compareBom([REGULATOR_LINE], bom({ substitutions: { [KEY]: same } }), CATALOG, TODAY, 45))
    .toThrow(/standIn \("REG-12\/X"\) is the model's own part number, so it stands in for nothing/)
})

test("a substitution on a line not matched on its part number refuses", () => {
  const board = bom({ lines: {}, substitutions: { [RESISTOR_LINE.key]: SUBSTITUTION } })
  expect(() => compareBom([RESISTOR_LINE], board, CATALOG, TODAY, 45))
    .toThrow(/is for a resistor line on a axial-resistor footprint, which is matched on its value/)
})

test("a substitution on an excluded line refuses", () => {
  const board = bom({ lines: {}, excluded: [{ line: KEY, why: "sourced elsewhere" }], substitutions: { [KEY]: SUBSTITUTION } })
  expect(() => compareBom([REGULATOR_LINE], board, CATALOG, TODAY, 45)).toThrow(/is for a line this board excludes/)
})

// BOM.md.

test("a board's BOM.md shows the substitution with the model's part, the stand-in and the why", () => {
  const text = renderBomMarkdown({
    nothingToBuy: [], uploadGate: COMPLETE, boardName: "b", conditions: "x", lines: [REGULATOR_LINE],
    bom: bom({ substitutions: { [KEY]: SUBSTITUTION } }), catalog: CATALOG,
  })
  expect(text).toContain("## Substitutions")
  expect(text).toContain("standing in for it")
  expect(text).toContain(`| U2 | REG-12/X | REG-12 | ${SUBSTITUTION.why} |`)
  expect(text.indexOf("## Substitutions")).toBeLessThan(text.indexOf("## Totals"))

  const none = renderBomMarkdown({
    nothingToBuy: [], uploadGate: COMPLETE, boardName: "b", conditions: "x", lines: [REGULATOR_LINE],
    bom: bom(), catalog: CATALOG,
  })
  expect(none).not.toContain("## Substitutions")
})

test("a set's BOM.md shows each member's substitutions, naming the board", () => {
  const member = {
    name: "board-a", lines: [REGULATOR_LINE], bom: bom({ substitutions: { [KEY]: SUBSTITUTION } }), catalog: CATALOG,
    nothingToBuy: [], complete: true,
  }
  const set = { dir: "/sets/demo-set", boards: ["/b/board-a"], sets: 1, purchasing: bom().purchasing }
  const text = renderSetMarkdown("demo-set", set, [member])
  expect(text).toContain("## Substitutions")
  expect(text).toContain(`| board-a | U2 | REG-12/X | REG-12 | ${SUBSTITUTION.why} |`)
  expect(renderSetMarkdown("demo-set", set, [{ ...member, bom: bom() }])).not.toContain("## Substitutions")
})
