/**
 * The real access layer: the global `fetch`, the persistent store and the shared rate-limit file
 * under the home directory,
 * and each site whose key file can be read. This is the only file in the repository that
 * references the global `fetch`.
 *
 * A site whose key file cannot be read is left out of the layer and named in `missing`
 * (message through `safeErrorMessage`); a request for it is refused with that message, which
 * names the key file, so the failure is the same whether or not the caller read `missing`.
 */
import { safeErrorMessage } from "../clients.ts"
import { readDigikeyCredentials, readMouserCredentials } from "../credentials.ts"
import type { SupplierName } from "../types.ts"
import { SUPPLIER_CACHE_TTL_MS, createSupplierAccess, supplierCacheFile, supplierLimiterFile } from "./access.ts"
import { digikeySite, mouserSite } from "./sites.ts"
import type { AccessConfig, FetchLike, SiteDefinition, SupplierAccess } from "./types.ts"

export interface RealAccessOptions {
  readonly home: string
  readonly readFile: (path: string) => string
  readonly log: (line: string) => void
  readonly observe?: AccessConfig["observe"]
}

const globalFetch: FetchLike = (url, init) => fetch(url, init)

export async function realSupplierAccess(
  options: RealAccessOptions,
): Promise<{ access: SupplierAccess; missing: Partial<Record<SupplierName, string>> }> {
  const sites: Partial<Record<SupplierName, SiteDefinition>> = {}
  const missing: Partial<Record<SupplierName, string>> = {}

  try {
    sites["Mouser"] = mouserSite(readMouserCredentials(options.readFile, options.home))
  } catch (error) {
    missing["Mouser"] = safeErrorMessage(error)
  }
  try {
    sites["Digi-Key"] = digikeySite(readDigikeyCredentials(options.readFile, options.home), () => Date.now())
  } catch (error) {
    missing["Digi-Key"] = safeErrorMessage(error)
  }

  const inner = await createSupplierAccess({
    cacheFile: supplierCacheFile(options.home),
    limiterFile: supplierLimiterFile(options.home),
    ttlMs: SUPPLIER_CACHE_TTL_MS,
    send: globalFetch,
    sites,
    log: options.log,
    ...(options.observe !== undefined ? { observe: options.observe } : {}),
  })

  const access: SupplierAccess = {
    request(request) {
      const reason = missing[request.site]
      if (reason !== undefined) return Promise.reject(new Error(`${request.site} ${request.endpointPath}: not sent. ${reason}`))
      return inner.request(request)
    },
    close: () => inner.close(),
  }
  return { access, missing }
}
