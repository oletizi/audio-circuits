/**
 * Each live capture of 2026-12-27 (tests/suppliers/fixtures/status/, written by
 * `bun run parts capture`) replayed through the real client: every offer carries the status
 * its listing stated. The captures' prices are live, not invented - they say so in their
 * own `comment` - and nothing here touches the network.
 */
import { afterAll, test, expect } from "bun:test"
import { cleanUpTempScratch } from "../support/temp-scratch.ts"
import fs from "node:fs"
import path from "node:path"
import { digikeyClient } from "../../tools/suppliers/digikey.ts"
import { mouserClient } from "../../tools/suppliers/mouser.ts"
import { testAccess } from "./access/test-access.ts"
import type { Lifecycle, Stocking } from "../../tools/bom/status.ts"
import type { SupplierOffer } from "../../tools/suppliers/types.ts"
import type { FetchLike } from "../../tools/suppliers/access/types.ts"
import { isRecord } from "../../tools/perfboard/guards.ts"
import { ok, recordingFetch } from "./digikey-helpers.ts"

afterAll(cleanUpTempScratch)

const DIR = path.join(import.meta.dir, "fixtures/status")

/** The one recorded response body of a capture, as the text the site sent. */
function capturedBody(name: string): string {
  const json: unknown = JSON.parse(fs.readFileSync(path.join(DIR, name), "utf8"))
  if (!isRecord(json) || !Array.isArray(json["responses"]) || json["responses"].length !== 1) {
    throw new Error(`${name}: expected a capture with exactly one response.`)
  }
  const response: unknown = json["responses"][0]
  if (!isRecord(response)) throw new Error(`${name}: responses[0] is not an object.`)
  return JSON.stringify(response["body"])
}

async function digikey(fetch: FetchLike) {
  return digikeyClient(await testAccess(fetch))
}

async function mouser(fetch: FetchLike) {
  return mouserClient(await testAccess(fetch))
}

async function digikeyOffers(name: string, mpn: string): Promise<readonly SupplierOffer[]> {
  const { fetch } = recordingFetch({ "search/keyword": ok(capturedBody(name)) })
  return (await digikey(fetch)).lookup(mpn)
}

async function mouserOffers(name: string, mpn: string): Promise<readonly SupplierOffer[]> {
  const body = capturedBody(name)
  const fetch: FetchLike = async () => ({ status: 200, text: async () => body })
  return (await mouser(fetch)).lookup(mpn)
}

function statusOf(offers: readonly SupplierOffer[], sku: string): { lifecycle: Lifecycle; stocking: Stocking; text: string } {
  const offer = offers.find((candidate) => candidate.sku === sku)
  if (offer === undefined) throw new Error(`no offer ${sku} among ${offers.map((o) => o.sku).join(", ")}`)
  return { lifecycle: offer.status.lifecycle, stocking: offer.status.stocking, text: offer.status.text }
}

test("Digi-Key TLC2272ACP: Active, normally stocking", async () => {
  const offers = await digikeyOffers("digikey-tlc2272acp.json", "TLC2272ACP")
  expect(statusOf(offers, "296-7109-5-ND")).toEqual({
    lifecycle: "active",
    stocking: "normally-stocked",
    text: "ProductStatus: Active; NormallyStocking: true",
  })
})

test("Digi-Key TL074CDBR: Active, not normally stocking, on every variation", async () => {
  const offers = await digikeyOffers("digikey-tl074cdbr.json", "TL074CDBR")
  expect(offers.length).toBe(2)
  for (const offer of offers) {
    expect([offer.status.lifecycle, offer.status.stocking]).toEqual(["active", "non-stocked"])
  }
})

test("Digi-Key LM358FVM-GTR: Not For New Designs", async () => {
  const offers = await digikeyOffers("digikey-lm358fvm-gtr.json", "LM358FVM-GTR")
  expect(statusOf(offers, "LM358FVM-GTRCT-ND")).toEqual({
    lifecycle: "nrnd",
    stocking: "normally-stocked",
    text: "ProductStatus: Not For New Designs; NormallyStocking: true",
  })
})

test("Digi-Key RTE1600N44: Last Time Buy", async () => {
  const offers = await digikeyOffers("digikey-rte1600n44.json", "RTE1600N44")
  expect(statusOf(offers, "108-RTE1600N44-ND").lifecycle).toBe("last-time-buy")
})

test("Digi-Key TL074CDRG4: Discontinued at DigiKey", async () => {
  const offers = await digikeyOffers("digikey-tl074cdrg4.json", "TL074CDRG4")
  expect(statusOf(offers, "296-31941-1-ND")).toEqual({
    lifecycle: "obsolete",
    stocking: "non-stocked",
    text: "ProductStatus: Discontinued at DigiKey; NormallyStocking: false",
  })
})

test("Mouser TLC2272ACP: null lifecycle, in stock", async () => {
  const offers = await mouserOffers("mouser-tlc2272acp.json", "TLC2272ACP")
  expect(statusOf(offers, "595-TLC2272ACP")).toEqual({
    lifecycle: "active",
    stocking: "normally-stocked",
    text: "Availability: 1305 In Stock",
  })
})

test("Mouser MFR-25FBF52-1M5: New Product, none in stock", async () => {
  const offers = await mouserOffers("mouser-mfr-1m5.json", "MFR-25FBF52-1M5")
  expect(statusOf(offers, "603-MFR-25FBF52-1M5")).toEqual({
    lifecycle: "unknown",
    stocking: "unknown",
    text: "LifecycleStatus: New Product; Availability: None",
  })
})

test("Mouser LM358ST: NRND beside a null-lifecycle listing", async () => {
  const offers = await mouserOffers("mouser-lm358st.json", "LM358ST")
  expect(statusOf(offers, "755-LM358ST").lifecycle).toBe("nrnd")
  expect(statusOf(offers, "511-LM358S").lifecycle).toBe("active")
})

test("Mouser TL074ACD: End of Life, and an Obsolete listing with no Availability", async () => {
  const offers = await mouserOffers("mouser-tl074acd.json", "TL074ACD")
  expect(statusOf(offers, "595-TL074ACD").lifecycle).toBe("last-time-buy")
  expect(statusOf(offers, "511-TL074ACD")).toEqual({
    lifecycle: "obsolete",
    stocking: "unknown",
    text: "LifecycleStatus: Obsolete",
  })
})

test("Mouser STM32H745XIH6: on order, not in stock", async () => {
  const offers = await mouserOffers("mouser-stm32h745xih6.json", "STM32H745XIH6")
  expect(statusOf(offers, "511-STM32H745XIH6")).toEqual({
    lifecycle: "unknown",
    stocking: "unknown",
    text: "Availability: 4283 On Order",
  })
})

test("Mouser Factory Special Order, in stock and not", async () => {
  const mks = await mouserOffers("mouser-mks4-1-63-10p10.json", "MKS4-1/63/10P10")
  expect(statusOf(mks, "505-MKS4-1/63/10P10").stocking).toBe("factory-order")
  const k17 = await mouserOffers("mouser-k17.json", "K17")
  expect(statusOf(k17, "654-K17").stocking).toBe("factory-order")
  expect(statusOf(k17, "225-K17")).toEqual({ lifecycle: "unknown", stocking: "unknown", text: "Availability: None" })
})

test("Mouser CMF555K0000FHEA: New At Mouser, Availability absent", async () => {
  const offers = await mouserOffers("mouser-cmf555k.json", "CMF555K0000FHEA")
  expect(statusOf(offers, "71-CMF555K0000FHEA")).toEqual({
    lifecycle: "unknown",
    stocking: "unknown",
    text: "LifecycleStatus: New At Mouser",
  })
})
