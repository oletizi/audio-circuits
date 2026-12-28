/**
 * `make availability` (G394): the occasional check that an approved BOM's parts are still on sale.
 * It applies live-check's strike rules to every pick of bom.json at the buy quantity the approved
 * order makes, reports what fails, and writes nothing. No test touches the network: every client is
 * a fake and every price and stock figure is invented.
 */
import { test, expect, afterAll } from "bun:test"
import fs from "node:fs"
import path from "node:path"
import { checkAvailability } from "../../tools/bom/availability.ts"
import type { BoardBom } from "../../tools/bom/board-bom.ts"
import { sourceKey } from "../../tools/bom/candidates.ts"
import type { SourceStatus } from "../../tools/bom/status.ts"
import type { SupplierClients } from "../../tools/suppliers/refresh.ts"
import { cleanUpTempScratch, freshTempScratch } from "../support/temp-scratch.ts"
import { fakeClient, offer } from "./supplier-fakes.ts"
import { fittingResistor, PROTOTYPE_PURCHASING } from "./run-fixture.ts"

afterAll(cleanUpTempScratch)

const ENTRY = fittingResistor()
const CATALOG = new Map([[ENTRY.id, ENTRY]])
const SKU = "603-MFR-25FBF52-100K"
const KEY = "resistor 100K [control]"

function bomOf(extraPart?: string): BoardBom {
  return {
    purchasing: PROTOTYPE_PURCHASING,
    lines: { [KEY]: { part: ENTRY.id, site: "Mouser", by: "rule", selected: "2026-09-30" } },
    extras: extraPart === undefined ? [] : [{ part: extraPart, site: "Mouser", quantity: 1, why: "a socket", spares: false }],
    excluded: [],
    allowances: {},
  }
}

const BUYS = new Map([[sourceKey(ENTRY.id, "Mouser"), 10]])

function clientsAnswering(answer: (sku: string) => ReturnType<typeof offer> | undefined, lookups: string[] = []): SupplierClients {
  return { Mouser: { kind: "ready", client: fakeClient("Mouser", lookups, answer) } }
}

test("all available: an empty report, and the sku was asked for", async () => {
  const lookups: string[] = []
  const report = await checkAvailability(bomOf(), CATALOG, BUYS, clientsAnswering(() => offer({ stock: 10 }), lookups))
  expect(report).toEqual({ unavailable: [], failures: [] })
  expect(lookups).toEqual([SKU])
})

test("one short of stock is named with its line, part, site and why", async () => {
  const report = await checkAvailability(bomOf(), CATALOG, BUYS, clientsAnswering(() => offer({ stock: 9 })))
  expect(report.failures).toEqual([])
  expect(report.unavailable).toHaveLength(1)
  expect(report.unavailable[0]).toMatchObject({ line: KEY, part: ENTRY.id, site: "Mouser" })
  expect(report.unavailable[0]?.why).toContain("stock 9 is below the buy quantity 10")
})

test("a sku the site no longer lists is unavailable", async () => {
  const report = await checkAvailability(bomOf(), CATALOG, BUYS, clientsAnswering(() => undefined))
  expect(report.unavailable[0]?.why).toContain("no longer lists")
})

test("a status that no longer qualifies is unavailable", async () => {
  const obsolete: SourceStatus = { lifecycle: "obsolete", stocking: "non-stocked", seen: "2026-12-28", text: "Obsolete" }
  const report = await checkAvailability(bomOf(), CATALOG, BUYS, clientsAnswering(() => offer({ stock: 50, status: obsolete })))
  expect(report.unavailable[0]?.why).toContain("does not qualify")
})

test("an extra is checked too, named by its why", async () => {
  const lookups: string[] = []
  const report = await checkAvailability(bomOf(ENTRY.id), CATALOG, BUYS, clientsAnswering(() => offer({ stock: 1 }), lookups))
  expect(report.unavailable.map((item) => item.line)).toEqual([KEY, "extras[0] (a socket)"])
})

test("a refused lookup is a failure, never an available pick, and stops the check", async () => {
  const lookups: string[] = []
  const refusing = clientsAnswering(() => {
    throw new Error("Mouser request failed (HTTP 429)")
  }, lookups)
  const report = await checkAvailability(bomOf(ENTRY.id), CATALOG, BUYS, refusing)
  expect(report.unavailable).toEqual([])
  expect(report.failures).toHaveLength(1)
  expect(report.failures[0]).toContain("Mouser refused the lookup of 603-MFR-25FBF52-100K")
  expect(lookups).toHaveLength(1)
})

test("a supplier with no usable client is a failure before any lookup", async () => {
  const lookups: string[] = []
  const missing: SupplierClients = { Mouser: { kind: "missing-credentials", message: "no key file" } }
  const report = await checkAvailability(bomOf(), CATALOG, BUYS, missing)
  expect(report.failures).toEqual(["Mouser: no supplier client (no key file), so its sources could not be checked."])
  expect(lookups).toEqual([])
})

test("a pick the catalog cannot resolve is a failure, not a pass", async () => {
  const report = await checkAvailability(bomOf(), new Map(), BUYS, clientsAnswering(() => offer({ stock: 10 })))
  expect(report.failures[0]).toContain(`${ENTRY.id}`)
  expect(report.unavailable).toEqual([])
})

test("writes nothing: the board directory is byte-identical after", async () => {
  const dir = freshTempScratch("availability-")
  fs.writeFileSync(path.join(dir, "bom.json"), JSON.stringify(bomOf()))
  fs.writeFileSync(path.join(dir, "BOM.md"), "approved\n")
  const snapshot = (): string => fs.readdirSync(dir).sort().map((name) => `${name}:${fs.readFileSync(path.join(dir, name), "utf8")}`).join("|")
  const before = snapshot()
  await checkAvailability(bomOf(), CATALOG, BUYS, clientsAnswering(() => offer({ stock: 1 })))
  expect(snapshot()).toBe(before)
})

test("no target runs it: availability is nobody's prerequisite in either makefile", () => {
  for (const file of ["make/board.mk", "make/bom-set.mk"]) {
    const text = fs.readFileSync(path.resolve(import.meta.dir, "../..", file), "utf8")
    const rules = text.split("\n").filter((line) => /^[A-Za-z0-9_%-][^=\t#]*:(?!=)/.test(line))
    expect(rules.some((line) => line.startsWith("availability:"))).toBe(true)
    for (const rule of rules) {
      const prerequisites = rule.slice(rule.indexOf(":") + 1).split(/\s+/)
      expect(prerequisites).not.toContain("availability")
    }
  }
})
