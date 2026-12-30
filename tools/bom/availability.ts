/**
 * The occasional availability check of an approved BOM (`make availability`; owner directive G394: "We
 * can have a separate build step that checks a BOM to see if its still available. But, that shouldn't be
 * a regular occurrence").
 *
 * A BOM is an approved parts list and needs no lookups (G393), so nothing else runs this. For every pick
 * of a board's bom.json - lines and extras - it looks the source's sku up through the supplier clients
 * and judges the answer by the strike rules `make select`'s live check uses (tools/bom/live-check.ts
 * `strikeReason`, the one copy): the site no longer lists the sku, its stock is unstated or below the buy
 * quantity, or its status no longer qualifies. The buy quantities are the ones the approved order makes
 * (tools/bom/picked.ts), passed in by the caller.
 *
 * It writes nothing. A pick that is short is `unavailable`. A lookup the supplier refused, a client that
 * could not be built, or a pick the catalog cannot resolve is a `failure`: the check did not complete,
 * which is never the same as "available". The check stops at the first refused lookup, since a partial
 * check must not look like a whole one and further lookups would only spend a refusing site's limit.
 */
import type { BoardBom } from "./board-bom.ts"
import { sourceKey } from "./candidates.ts"
import type { CatalogEntry } from "./catalog.ts"
import { errorText, strikeReason, supplierNamed } from "./live-check.ts"
import { pickCandidate, type PickedOrder } from "./picked.ts"
import type { SupplierClients } from "../suppliers/refresh.ts"
import type { SupplierClient, SupplierOffer } from "../suppliers/types.ts"

export interface UnavailablePick {
  /** The bom.json line key, or `extras[i] (why)`. */
  readonly line: string
  readonly part: string
  readonly site: string
  readonly why: string
}

export interface AvailabilityReport {
  readonly unavailable: readonly UnavailablePick[]
  /** Why the check could not complete; any entry means the result is not an answer. */
  readonly failures: readonly string[]
}

interface Pending {
  readonly line: string
  readonly part: string
  readonly site: string
}

/** Every pick of the bom, in a fixed order: lines by key, then extras by position. Excluded lines are not bought. */
function picksOf(bom: BoardBom): readonly Pending[] {
  const excluded = new Set(bom.excluded.map((exclusion) => exclusion.line))
  const lines = Object.keys(bom.lines).sort().flatMap((key) => {
    const pick = bom.lines[key]
    return pick === undefined || excluded.has(key) ? [] : [{ line: key, part: pick.part, site: pick.site }]
  })
  const extras = bom.extras.map((extra, index) => ({ line: `extras[${index}] (${extra.why})`, part: extra.part, site: extra.site }))
  return [...lines, ...extras]
}

/**
 * Whether each approved pick is still available at the quantity the approved order buys of it.
 * `buys` is keyed by `sourceKey(part, site)`.
 */
export async function checkAvailability(
  bom: BoardBom,
  catalog: ReadonlyMap<string, CatalogEntry>,
  buys: ReadonlyMap<string, number>,
  clients: SupplierClients,
): Promise<AvailabilityReport> {
  const picks = picksOf(bom)
  const failures: string[] = []
  const ready = new Map<string, SupplierClient>()
  for (const site of [...new Set(picks.map((pick) => pick.site))].sort()) {
    const supplier = supplierNamed(site)
    const result = supplier === undefined ? undefined : clients[supplier]
    if (result === undefined) failures.push(`${site}: no supplier client, so its sources could not be checked.`)
    else if (result.kind === "missing-credentials") {
      failures.push(`${site}: no supplier client (${result.message}), so its sources could not be checked.`)
    } else ready.set(site, result.client)
  }
  const resolved = picks.flatMap((pick) => {
    const candidate = pickCandidate(pick, catalog)
    const sku = candidate?.entry.sources[candidate.sourceIndex]?.sku
    const key = sourceKey(pick.part, pick.site)
    const buy = buys.get(key)
    if (candidate === undefined) {
      failures.push(`${pick.line}: ${pick.part} has no source at ${pick.site} in the parts/ catalog, so it cannot be looked up.`)
    } else if (sku === undefined) {
      failures.push(`${pick.line}: the catalog source of ${pick.part} at ${pick.site} has no sku, so ${pick.site} cannot be asked for it.`)
    } else if (buy === undefined) {
      failures.push(`${pick.line}: the approved order buys no ${key}, so there is no quantity to check its stock against.`)
    } else return [{ pick, candidate, sku, buy, key }]
    return []
  })
  if (failures.length > 0) return { unavailable: [], failures }

  const unavailable: UnavailablePick[] = []
  for (const { pick, candidate, sku, buy, key } of resolved) {
    const client = ready.get(pick.site)
    if (client === undefined) throw new Error("checkAvailability: a resolved client went missing - a bug in availability.ts.")
    let found: SupplierOffer | undefined
    try {
      found = await client.lookupSku(sku)
    } catch (error) {
      return { unavailable, failures: [`${pick.site} refused the lookup of ${sku} (${pick.line}): ${errorText(error)}`] }
    }
    const why = strikeReason({ key, candidate, buy }, found)
    if (why !== undefined) unavailable.push({ line: pick.line, part: pick.part, site: pick.site, why })
  }
  return { unavailable, failures: [] }
}

/** The quantity the approved order buys of each source, by `sourceKey(part, site)`: the same plan `make bom` prices. */
export function buysOf(order: PickedOrder): ReadonlyMap<string, number> {
  return new Map(order.cost.parts.map((part) => [part.entry.id, order.cost.plan.buy(part.item.id, 0).quantity]))
}
