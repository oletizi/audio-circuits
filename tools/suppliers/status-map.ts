/**
 * Turning what Digi-Key and Mouser say about a listing's lifecycle and stocking into a
 * `OfferStatus` (tools/suppliers/types.ts: a `SourceStatus` without its date). Built from live
 * responses captured 2026-12-27 with
 * `bun run parts capture` (tests/suppliers/fixtures/status/) and keyword-search surveys the
 * same day, not from the spec's guesses. What they showed:
 *
 * Digi-Key (Product Information API v4, keyword search and product details; per PRODUCT,
 * so every packaging variation of one product carries the same status):
 * - `ProductStatus: { Id, Status }`. Strings seen, with their Ids: "Active" (0),
 *   "Obsolete" (1), "Discontinued at DigiKey" (2 - no hyphen, not the spec's
 *   "Discontinued at Digi-Key"), "Last Time Buy" (4), "Not For New Designs" (7).
 * - `NormallyStocking: boolean`. Seen `true` and `false` with "Active" (an Active
 *   product need not be normally stocking), `false` with every Obsolete/Discontinued product.
 * - Also present and not read here: `Discontinued`, `EndOfLife`, `BackOrderNotAllowed`,
 *   `Ncnr`, `ManufacturerLeadWeeks`.
 *
 * Mouser (Search API v1, per listing):
 * - `LifecycleStatus`: `null` for an active part in stock -
 *   but ALSO null for listings with nothing in stock that other sites call discontinued
 *   (Availability "None"), so null means active only beside stock. Strings seen: "NRND"
 *   (not the spec's "Not Recommended for New Designs"), "End of Life", "Obsolete",
 *   "Factory Special Order", "New Product", "New At Mouser".
 * - `Availability`: "<n> In Stock", "<n> On Order", "None", or absent altogether
 *   (Obsolete listings Mouser does not sell in the region, and some "New At Mouser" ones).
 *   No response carried "Non-Stocked", the spec's example; it is mapped to `non-stocked`
 *   anyway (it can only refuse a part, and the owner reports seeing it on the website).
 * - `AvailabilityInStock` (a numeric string, or null), `AvailabilityOnOrder` (dated
 *   quantities), `FactoryStock`, `LeadTime` ("70 Days") and `InfoMessages` ("Mouser does
 *   not presently sell this product in your region.") are also present and not read here.
 *
 * MOUSER STATES NO STOCKING FLAG. Its `normally-stocked` is INFERRED from current stock:
 * "<n> In Stock" with n > 0. "0 In Stock", "None", "<n> On Order" and an absent Availability
 * are `unknown`, so a part Mouser normally stocks but is out of today reads unknown and does
 * not qualify. Digi-Key's `normally-stocked`, by contrast, is its own `NormallyStocking` flag.
 *
 * Mouser lifecycle `active` is likewise inferred: a null lifecycle, "New Product" or "New At
 * Mouser" (a newly introduced line is active) is `active` only beside n > 0 in stock, and
 * `unknown` otherwise.
 *
 * A string not listed above maps to `unknown`, and `text` keeps it, so it can be read and a
 * mapping added deliberately - a guessed mapping would be a quiet widening. `unknown` never
 * qualifies. A status the site does not state at all is `unknown`/`unknown` with `text: ""`.
 *
 * Design: docs/superpowers/specs/2026-12-27-part-selection-design.md section 4
 */
import type { Lifecycle, Stocking } from "../bom/status.ts"
import type { OfferStatus } from "./types.ts"

const DIGIKEY_LIFECYCLE: Readonly<Record<string, Lifecycle>> = {
  Active: "active",
  "Not For New Designs": "nrnd",
  "Last Time Buy": "last-time-buy",
  Obsolete: "obsolete",
  "Discontinued at DigiKey": "obsolete",
}

const MOUSER_LIFECYCLE: Readonly<Record<string, Lifecycle>> = {
  NRND: "nrnd",
  "End of Life": "last-time-buy",
  Obsolete: "obsolete",
}

/** Mouser's lifecycle word for a part only made to order; it is a stocking statement. */
const MOUSER_FACTORY_ORDER = "Factory Special Order"

const MOUSER_IN_STOCK = /^([0-9][0-9,]*) In Stock$/

/** Mouser's word for a part it does not hold in stock (the website's; no capture carried it). */
const MOUSER_NON_STOCKED = "Non-Stocked"

/** Lifecycle words that mean "active" only when the listing has stock: null (absent), and the
 * two Mouser uses for a newly introduced line. */
const MOUSER_ACTIVE_WITH_STOCK: ReadonlySet<string | undefined> = new Set([undefined, "New Product", "New At Mouser"])

/** True for "<n> In Stock" with n > 0. */
function hasStock(availability: string | undefined): boolean {
  const match = availability === undefined ? null : MOUSER_IN_STOCK.exec(availability)
  return match !== null && Number(match[1].replace(/,/g, "")) > 0
}

function lookup<T>(table: Readonly<Record<string, T>>, key: string | undefined): T | undefined {
  if (key === undefined || !Object.hasOwn(table, key)) return undefined
  return table[key]
}

export function mapDigikeyStatus(
  productStatus: string | undefined,
  normallyStocking: boolean | undefined,
): OfferStatus {
  const stocking: Stocking =
    normallyStocking === undefined ? "unknown" : normallyStocking ? "normally-stocked" : "non-stocked"
  const words: string[] = []
  if (productStatus !== undefined) words.push(`ProductStatus: ${productStatus}`)
  if (normallyStocking !== undefined) words.push(`NormallyStocking: ${normallyStocking}`)
  return {
    lifecycle: lookup(DIGIKEY_LIFECYCLE, productStatus) ?? "unknown",
    stocking,
    text: words.join("; "),
  }
}

export function mapMouserStatus(lifecycle: string | undefined, availability: string | undefined): OfferStatus {
  const inStock = hasStock(availability)
  const stocking: Stocking =
    lifecycle === MOUSER_FACTORY_ORDER
      ? "factory-order"
      : availability === MOUSER_NON_STOCKED
        ? "non-stocked"
        : inStock
          ? "normally-stocked"
          : "unknown"
  const mapped: Lifecycle | undefined = MOUSER_ACTIVE_WITH_STOCK.has(lifecycle)
    ? inStock
      ? "active"
      : undefined
    : lookup(MOUSER_LIFECYCLE, lifecycle)
  const words: string[] = []
  if (lifecycle !== undefined) words.push(`LifecycleStatus: ${lifecycle}`)
  if (availability !== undefined) words.push(`Availability: ${availability}`)
  return { lifecycle: mapped ?? "unknown", stocking, text: words.join("; ") }
}
