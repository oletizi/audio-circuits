/**
 * The shapes every supplier client produces and the one interface the CLI verbs
 * (`tools/cli/parts.ts`) and the price refresh (`tools/suppliers/refresh.ts`) call through. A third supplier with a
 * service can be added later by writing one more file behind `SupplierClient`
 * without touching any verb.
 *
 * Design: docs/superpowers/specs/2026-09-30-supplier-search-design.md
 */

import type { SourceStatus } from "../bom/status.ts"

export type SupplierName = "Mouser" | "Digi-Key"

/** A supplier's statement about a listing, without the date a catalog entry records it on. */
export type OfferStatus = Omit<SourceStatus, "seen">

export interface PriceBreak {
  readonly quantity: number
  readonly unitPrice: number
}

export interface SupplierOffer {
  readonly supplier: SupplierName
  readonly sku: string
  readonly manufacturer: string
  readonly mpn: string
  readonly description: string
  readonly url: string
  readonly datasheetUrl?: string
  /** How this listing is packed, when the supplier states it per listing (Digi-Key: one
   * offer per product variation - "Cut Tape (CT)", "Tape & Reel (TR)" ...). Mouser lists
   * packaging among `parameters` instead, so its offers leave this absent. */
  readonly packaging?: string
  /** Digi-Key: a per-order reeling fee (USD) this listing charges on top of its price breaks
   * (a Digi-Reel). A catalog source cannot record it, so `parts source` refuses the listing. */
  readonly reelingFee?: number
  /** Digi-Key: on a listing with a reeling fee, the same product's cut-tape listing, which
   * has the same breaks without the fee - what `parts source` names instead. */
  readonly cutTapeSku?: string
  /** Digi-Key: the third-party seller of a Marketplace listing (not sold by Digi-Key
   * itself). `parts source` refuses it. */
  readonly marketplaceSeller?: string
  /** Absent when the supplier does not state it (Mouser: null, absent or empty string;
   * Digi-Key: a variation without `QuantityAvailableforPackageType`). */
  readonly stock?: number
  /** Absent exactly when `breaks` is empty - there is no price to have a currency for. */
  readonly currency?: string
  /** Ascending quantity; empty when the supplier lists no price breaks for this listing
   * (a factory-order or discontinued part). */
  readonly breaks: readonly PriceBreak[]
  readonly parameters: Readonly<Record<string, string>>
  /** The site's own lifecycle and stocking statement for this listing (tools/suppliers/status-map.ts).
   * Always present: a status the site does not state is `unknown`/`unknown`, with `text: ""`.
   * It carries no date: a client knows nothing of when the site said it, and the command that
   * writes a catalog entry adds the date it wrote it. */
  readonly status: OfferStatus
}

export interface SupplierClient {
  readonly name: SupplierName
  /** Exact mpn matches only (case-insensitive, ignoring surrounding whitespace); [] when none. */
  lookup(mpn: string): Promise<readonly SupplierOffer[]>
  /** By the supplier's own part number (for refresh); undefined when the supplier no longer lists it. */
  lookupSku(sku: string): Promise<SupplierOffer | undefined>
  search(keywords: string, limit: number): Promise<readonly SupplierOffer[]>
}
