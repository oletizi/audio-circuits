/**
 * The one door every supplier API request goes through. It writes no cache, expiry, persistence,
 * merge or pacing logic: it configures cache-manager (read-through, expiry), Keyv with
 * @keyv/sqlite (the persistent store, shared safely between processes by SQLite's busy timeout),
 * rate-limiter-flexible over drizzle-orm (the shared rate limit, limiter.ts) and p-retry
 * (rate-refusal retry).
 *
 * The rate limit is one budget per site, shared by every process through the limiter file
 * (`supplierLimiterFile`; deleting it resets the budgets). Every request actually sent takes an
 * interval slot immediately before it goes: each p-retry attempt and the Digi-Key token exchange
 * included. A site's published daily cap, once spent, refuses the request unsent and unwaited.
 *
 * Nothing that fails is cached (a throw passes through `wrap` and stores nothing). A store that
 * cannot be opened or reports an error refuses, because cache-manager's own default is to carry
 * on uncached and silent.
 */
import { mkdirSync } from "node:fs"
import { dirname, join } from "node:path"
import { createCache } from "cache-manager"
import { Keyv } from "keyv"
import KeyvSqlite from "@keyv/sqlite"
import pRetry, { AbortError } from "p-retry"
import { openSiteLimiters, type SiteLimiters } from "./limiter.ts"
import { redactSecrets, requestJson } from "./send.ts"
import type { AccessConfig, AccessRequest, AccessResponse, Authorised, SiteDefinition, SupplierAccess } from "./types.ts"

/** Re-exported so a recorder outside the layer redacts with the layer's own rule without importing send.ts. */
export { redactSecrets }

export const SUPPLIER_CACHE_TTL_MS = 3 * 24 * 60 * 60 * 1000
const NAMESPACE = "suppliers-v1"
const BUSY_TIMEOUT_MS = 10_000

export function supplierCacheFile(home: string): string {
  return join(home, ".cache", "audio-circuits", "suppliers", "cache.sqlite")
}

export function supplierLimiterFile(home: string): string {
  return join(home, ".cache", "audio-circuits", "suppliers", "ratelimit.sqlite")
}

function reason(error: unknown): string {
  return error instanceof Error ? error.message : String(error)
}

export async function createSupplierAccess(config: AccessConfig): Promise<SupplierAccess> {
  const refusal = (why: string): Error =>
    new Error(`supplier cache ${config.cacheFile} could not be opened: ${why}. Delete or repair it; requests are never sent uncached.`)
  const storeFailure = (why: string): Error =>
    new Error(
      `supplier cache ${config.cacheFile} could not store an answer: ${why}. Delete or repair it; ` +
        "the answer just fetched was not stored and later requests are refused rather than sent uncached.",
    )

  try {
    mkdirSync(dirname(config.cacheFile), { recursive: true })
  } catch (error) {
    throw refusal(reason(error))
  }

  const sqliteStore = new KeyvSqlite({ uri: "sqlite://" + config.cacheFile, busyTimeout: BUSY_TIMEOUT_MS })
  const keyv = new Keyv({ store: sqliteStore, namespace: NAMESPACE })
  // Keyv announces a fallback to an in-memory store from inside its constructor, before any listener
  // can be attached. Keyv 6.2 throws that announcement (it has no listener), but that is Keyv's
  // behaviour, not ours; this identity check does not depend on it. Not triggerable from a test:
  // a KeyvSqlite is always accepted as a store.
  if (keyv.store !== sqliteStore) {
    await keyv.disconnect()
    throw refusal("Keyv is not using the SQLite store (it fell back to another store)")
  }
  const storeErrors: unknown[] = []
  keyv.on("error", (error: unknown) => {
    storeErrors.push(error)
  })
  const cache = createCache({ stores: [keyv], ttl: config.ttlMs })

  await keyv.get("probe")
  if (storeErrors.length > 0) {
    const why = reason(storeErrors[0])
    await keyv.disconnect()
    throw refusal(why)
  }
  const refuseIfStoreFailed = (): void => {
    if (storeErrors.length > 0) throw storeFailure(reason(storeErrors[0]))
  }

  const configured = Object.values(config.sites).filter((site): site is SiteDefinition => site !== undefined)
  let limiters: SiteLimiters
  try {
    limiters = await openSiteLimiters(config.limiterFile, configured)
  } catch (error) {
    await keyv.disconnect()
    throw error
  }

  function sendRaw(request: Authorised & AccessRequest): Promise<AccessResponse> {
    return requestJson(config.send, request.site, {
      method: request.method,
      url: request.url,
      endpointPath: request.endpointPath,
      headers: request.headers,
      ...(request.body !== undefined ? { body: request.body } : {}),
      secrets: request.secrets,
      ...(request.passStatuses !== undefined ? { passStatuses: request.passStatuses } : {}),
    })
  }

  async function sendLimited(site: SiteDefinition, request: Authorised & AccessRequest): Promise<AccessResponse> {
    await limiters.take(site)
    return sendRaw(request)
  }

  async function sendOnce(site: SiteDefinition, request: AccessRequest): Promise<AccessResponse> {
    const authorised = await site.authorise(request, (auth) => sendLimited(site, auth))
    const full: Authorised & AccessRequest = { ...request, ...authorised }
    // Each attempt takes its own slot just before it is sent, so a retry waits its turn in the
    // shared budget like any other request, and a backoff holds nothing else up.
    return pRetry(
      async () => {
        // A spent daily budget or a failed limiter store is final: AbortError tells p-retry not to
        // retry it, whatever the site's rate-refusal matcher would say about its message.
        await limiters.take(site).catch((error: unknown) => {
          throw error instanceof Error ? new AbortError(error) : new AbortError(String(error))
        })
        config.log(`${site.name} ${request.endpointPath}: sent`)
        const response = await sendRaw(full)
        const why = site.refusal(response)
        if (why !== undefined) {
          const quoted = redactSecrets(why, full.secrets, full.url, request.endpointPath)
          throw new Error(`${site.name} ${request.endpointPath} refused the request (HTTP ${response.status}): ${quoted}`)
        }
        return response
      },
      {
        retries: site.retry.retries,
        minTimeout: site.retry.minTimeoutMs,
        factor: 1,
        shouldRetry: ({ error }) => site.isRateRefusal(error),
        onFailedAttempt: ({ error, attemptNumber, retriesLeft }) => {
          if (retriesLeft > 0 && site.isRateRefusal(error)) {
            config.log(`${site.name} ${request.endpointPath}: rate refusal, retry ${attemptNumber} of ${site.retry.retries}`)
          }
        },
      },
    )
  }

  return {
    async request(request) {
      refuseIfStoreFailed()
      const site = config.sites[request.site]
      if (site === undefined) {
        throw new Error(
          `${request.site} ${request.endpointPath}: no ${request.site} site is configured, so its credentials are missing. ` +
            "Install the credentials file for that supplier; the request was not sent.",
        )
      }
      const key = JSON.stringify([request.site, request.method, request.endpointPath, request.body ?? null])
      const response = await cache.wrap(key, () => {
        // cache-manager swallows a failed store read and calls this factory; refuse before anything is sent.
        refuseIfStoreFailed()
        return sendOnce(site, request)
      })
      refuseIfStoreFailed()
      config.observe?.(request, response)
      return response
    },
    async close() {
      limiters.close()
      await keyv.disconnect()
    },
  }
}
