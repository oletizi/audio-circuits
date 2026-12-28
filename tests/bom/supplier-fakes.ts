/**
 * Fake supplier clients for the live-check and select tests: no test touches the network. Every
 * price and stock figure here is invented for the tests.
 */
import type { SupplierClient, SupplierName, SupplierOffer } from "../../tools/suppliers/types.ts"

export const ACTIVE_OFFER_STATUS = { lifecycle: "active", stocking: "normally-stocked", seen: "2026-12-27", text: "Active" } as const

/** An offer as `lookupSku` returns it: active, normally stocked, 1000 in stock unless overridden. */
export function offer(overrides: Partial<SupplierOffer> = {}): SupplierOffer {
  return {
    supplier: "Mouser", sku: "603-R100K", manufacturer: "Maker", mpn: "MPN", description: "fixture",
    url: "https://mouser.example/x", stock: 1000, currency: "USD", breaks: [{ quantity: 1, unitPrice: 0.1 }],
    parameters: {}, status: ACTIVE_OFFER_STATUS, fetched: "2026-12-27",
    ...overrides,
  }
}

/** A client whose `lookupSku` records each sku asked for and answers with `answer(sku)`; it can
 * throw, as a refusing supplier does. Its other calls are never made by the live check. */
export function fakeClient(
  name: SupplierName, lookups: string[], answer: (sku: string) => SupplierOffer | undefined,
): SupplierClient {
  return {
    name,
    lookup: async () => {
      throw new Error("fakeClient: lookup is not called by the live check")
    },
    lookupSku: async (sku) => {
      lookups.push(sku)
      return answer(sku)
    },
    search: async () => {
      throw new Error("fakeClient: search is not called by the live check")
    },
  }
}
