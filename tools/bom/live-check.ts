/**
 * The live stock check (spec section 6; Settled 3): before select writes anything, every source the
 * plan chose is looked up by its sku with `SupplierClient.lookupSku`, and struck when
 *
 * - the site no longer lists the sku,
 * - its stock is unstated, or below the buy quantity the plan sets for it, or
 * - its status no longer qualifies (lifecycle active - or nrnd, where the plan took it as nrnd - and
 *   stocking normally-stocked; tools/bom/candidates.ts).
 *
 * A struck source is "the part is short": select removes it and recomputes the whole plan. That is
 * kept apart from "the supplier refused the request" - a rate limit, an HTTP 429 or 403, the API's
 * own error, no network, or a client that could not be built (its key file unreadable). Those are
 * `failures`, and any failure means nothing is written for the run (Review Focus 4). Clients are
 * resolved before the first lookup, and the check stops at the first refused lookup: a partial check
 * must never look like a whole one, and further lookups against a refusing site would only spend its
 * rate limit.
 *
 * Supplier credentials are read only by tools/suppliers/credentials.ts, when the clients are built.
 */
import { sourceKey, type Candidate } from "./candidates.ts"
import type { SitePlan } from "./site-plan.ts"
import { SUPPORTED_SUPPLIERS } from "../suppliers/clients.ts"
import type { SupplierClients } from "../suppliers/refresh.ts"
import type { SupplierClient, SupplierName, SupplierOffer } from "../suppliers/types.ts"

export interface LiveCheckResult {
  /** `sourceKey`s the check struck. */
  readonly struck: ReadonlySet<string>
  /** Why each struck source was struck, by `sourceKey`. */
  readonly reasons: ReadonlyMap<string, string>
  /** Each struck source's catalog id and site, by `sourceKey`, so a record can name them apart. */
  readonly struckSources: ReadonlyMap<string, StruckSource>
  /** Refused or impossible lookups; any one means nothing may be written. */
  readonly failures: readonly string[]
  /** The sites looked up, sorted. */
  readonly sites: readonly string[]
}

export interface StruckSource {
  readonly entry: string
  readonly site: string
}

/** A chosen source with the quantity bought of it: what the strike rules judge an offer against. */
export interface Chosen {
  readonly key: string
  readonly candidate: Candidate
  readonly buy: number
}

export function errorText(error: unknown): string {
  return error instanceof Error ? error.message : String(error)
}

/** Each distinct source the plan chose, with the quantity the plan buys of it. */
function chosenSources(plan: SitePlan): readonly Chosen[] {
  const byKey = new Map<string, Candidate>()
  for (const candidate of plan.assignment.values()) byKey.set(sourceKey(candidate.entry.id, candidate.site), candidate)
  return plan.cost.parts.map((part) => {
    const candidate = byKey.get(part.entry.id)
    if (candidate === undefined) {
      throw new Error(`liveCheck: bought part ${part.entry.id} is no candidate of the plan's assignment - a bug in plan-cost.ts.`)
    }
    return { key: part.entry.id, candidate, buy: plan.cost.plan.buy(part.item.id, 0).quantity }
  })
}

/** The supported supplier a site names, or undefined for a site no client exists for. */
export function supplierNamed(site: string): SupplierName | undefined {
  return SUPPORTED_SUPPLIERS.find((supplier) => supplier === site)
}

/**
 * Why the offer strikes the source, or undefined when it holds. The one copy of the strike rules: select's
 * live check and `make availability` (tools/bom/availability.ts) both judge an offer by it.
 */
export function strikeReason(chosen: Chosen, offer: SupplierOffer | undefined): string | undefined {
  const { candidate, buy } = chosen
  const sku = candidate.entry.sources[candidate.sourceIndex]?.sku
  if (sku === undefined) {
    throw new Error(`liveCheck: ${chosen.key} reached a lookup with no sku; skus are checked before any lookup - a defect in live-check.ts.`)
  }
  if (offer === undefined) return `${candidate.site} no longer lists ${sku}`
  if (offer.stock === undefined) return `${candidate.site} states no stock for ${sku}, so the buy of ${buy} is not confirmed`
  if (offer.stock < buy) return `${candidate.site} stock ${offer.stock} is below the buy quantity ${buy} for ${sku}`
  const { lifecycle, stocking } = offer.status
  const lifecycleOk = lifecycle === "active" || (candidate.nrnd && lifecycle === "nrnd")
  if (!lifecycleOk || stocking !== "normally-stocked") {
    return `${candidate.site} now states ${lifecycle}/${stocking} for ${sku} ("${offer.status.text}"), which does not qualify`
  }
  return undefined
}

export async function liveCheck(plan: SitePlan, clients: SupplierClients, today: string): Promise<LiveCheckResult> {
  const chosen = chosenSources(plan)
  const sites = [...new Set(chosen.map((item) => item.candidate.site))].sort()
  const failures: string[] = []
  const ready = new Map<string, SupplierClient>()
  for (const site of sites) {
    const supplier = supplierNamed(site)
    const result = supplier === undefined ? undefined : clients[supplier]
    if (result === undefined) failures.push(`${site}: no supplier client, so its sources could not be checked.`)
    else if (result.kind === "missing-credentials") {
      failures.push(`${site}: no supplier client (${result.message}), so its sources could not be checked.`)
    } else ready.set(site, result.client)
  }
  for (const item of chosen) {
    if (item.candidate.entry.sources[item.candidate.sourceIndex]?.sku === undefined) {
      failures.push(`${item.key}: the catalog source has no sku, so ${item.candidate.site} cannot be asked for it.`)
    }
  }
  const empty = { struck: new Set<string>(), reasons: new Map<string, string>(), struckSources: new Map<string, StruckSource>(), sites }
  if (failures.length > 0) return { ...empty, failures }

  const struck = new Set<string>()
  const reasons = new Map<string, string>()
  const struckSources = new Map<string, StruckSource>()
  for (const item of chosen) {
    const client = ready.get(item.candidate.site)
    const sku = item.candidate.entry.sources[item.candidate.sourceIndex]?.sku
    if (client === undefined || sku === undefined) throw new Error("liveCheck: a resolved client or sku went missing - a bug in live-check.ts.")
    let found: SupplierOffer | undefined
    try {
      found = await client.lookupSku(sku)
    } catch (error) {
      return { ...empty, failures: [`${item.candidate.site} refused the lookup of ${sku} (${item.key}): ${errorText(error)}`] }
    }
    const reason = strikeReason(item, found)
    if (reason !== undefined) {
      struck.add(item.key)
      reasons.set(item.key, reason)
      struckSources.set(item.key, { entry: item.candidate.entry.id, site: item.candidate.site })
    }
  }
  return { struck, reasons, struckSources, failures: [], sites }
}
