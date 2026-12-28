/**
 * The live stock check (spec section 6): every chosen source is looked up by its sku, and struck when
 * its stock is below its buy quantity, its status no longer qualifies, or the site no longer lists
 * it. A lookup the supplier refuses (rate limit, HTTP error, the API's own error) or a client that
 * cannot be built is a FAILURE, never a strike: a partial check must not look like a whole one
 * (Review Focus 4). No test touches the network; every client is a fake, every price invented.
 */
import { test, expect } from "bun:test"
import { liveCheck } from "../../tools/bom/live-check.ts"
import { chooseSitePlan } from "../../tools/bom/site-plan.ts"
import type { SourceStatus } from "../../tools/bom/status.ts"
import type { SupplierClients } from "../../tools/suppliers/refresh.ts"
import { fakeClient, offer } from "./supplier-fakes.ts"
import { candidate, line, RUN } from "./selection-fixture.ts"

const TODAY = "2026-12-27"

function planFor(stockNeed: number) {
  // Invented prices: one part at 0.10, needed `stockNeed` times.
  const part = candidate("r-100k", { stock: false, breaks: [{ quantity: 1, unitPrice: 0.1 }], sku: "603-R100K" })
  return chooseSitePlan([line("b|r", "b", stockNeed, [part])], [], RUN, 1)
}

test("a source with stock at or above its buy quantity and an active, stocked status is not struck", async () => {
  const lookups: string[] = []
  const clients: SupplierClients = { Mouser: { kind: "ready", client: fakeClient("Mouser", lookups, () => offer({ stock: 10 })) } }
  const result = await liveCheck(planFor(10), clients, TODAY)
  expect(result).toMatchObject({ struck: new Set(), failures: [] })
  expect(lookups).toEqual(["603-R100K"])
})

test("stock below the buy quantity strikes the source, saying why", async () => {
  const clients: SupplierClients = { Mouser: { kind: "ready", client: fakeClient("Mouser", [], () => offer({ stock: 9 })) } }
  const result = await liveCheck(planFor(10), clients, TODAY)
  expect([...result.struck]).toEqual(["r-100k@Mouser"])
  expect(result.failures).toEqual([])
  expect(result.reasons.get("r-100k@Mouser")).toContain("stock 9 is below the buy quantity 10")
})

test("unstated stock, a status that no longer qualifies, and a delisted sku each strike", async () => {
  const obsolete: SourceStatus = { lifecycle: "obsolete", stocking: "non-stocked", seen: TODAY, text: "Obsolete" }
  const cases = [
    () => offer({ stock: undefined }),
    () => offer({ stock: 50, status: obsolete }),
    () => undefined,
  ] as const
  for (const answer of cases) {
    const clients: SupplierClients = { Mouser: { kind: "ready", client: fakeClient("Mouser", [], answer) } }
    const result = await liveCheck(planFor(1), clients, TODAY)
    expect([...result.struck]).toEqual(["r-100k@Mouser"])
    expect(result.failures).toEqual([])
  }
})

test("Review Focus 4: a lookup the supplier refuses is a failure naming the supplier, not a strike", async () => {
  const refusing = fakeClient("Mouser", [], () => {
    throw new Error("Mouser /api/v1/search/partnumber request failed (HTTP 429): Too Many Requests")
  })
  const result = await liveCheck(planFor(1), { Mouser: { kind: "ready", client: refusing } }, TODAY)
  expect(result.struck.size).toBe(0)
  expect(result.failures).toHaveLength(1)
  expect(result.failures[0]).toContain("Mouser refused the lookup of 603-R100K")
  expect(result.failures[0]).toContain("HTTP 429")
})

test("Review Focus 4: a client that could not be built, or none at all, fails before any lookup", async () => {
  const missing = await liveCheck(planFor(1), { Mouser: { kind: "missing-credentials", message: "no key file" } }, TODAY)
  expect(missing.failures).toEqual(["Mouser: no supplier client (no key file), so its sources could not be checked."])
  const none = await liveCheck(planFor(1), {}, TODAY)
  expect(none.failures[0]).toContain("Mouser: no supplier client")
})

test("a site no supported supplier client exists for fails, naming it, before any lookup", async () => {
  // Invented price, at a site the supplier clients do not cover.
  const part = candidate("kit", { stock: false, site: "PedalPCB", breaks: [{ quantity: 1, unitPrice: 1 }], sku: "KIT-1" })
  const lookups: string[] = []
  const clients: SupplierClients = { Mouser: { kind: "ready", client: fakeClient("Mouser", lookups, () => offer({ stock: 10 })) } }
  const result = await liveCheck(chooseSitePlan([line("b|kit", "b", 1, [part])], [], RUN, 1), clients, TODAY)
  expect(result.failures).toEqual(["PedalPCB: no supplier client, so its sources could not be checked."])
  expect(lookups).toEqual([])
})

test("a struck source is reported with its catalog id and site apart", async () => {
  const clients: SupplierClients = { Mouser: { kind: "ready", client: fakeClient("Mouser", [], () => offer({ stock: 0 })) } }
  const result = await liveCheck(planFor(1), clients, TODAY)
  expect(result.struckSources.get("r-100k@Mouser")).toEqual({ entry: "r-100k", site: "Mouser" })
})
