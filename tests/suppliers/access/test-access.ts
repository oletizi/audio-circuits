/**
 * Test doubles for the access layer. Every layer built here has its own fresh temporary cache
 * file (never the real ~/.cache store) with its shared rate-limit file beside it, the real Mouser
 * and Digi-Key site definitions with fake credentials, and timing with 1 ms spacing (the least the
 * limiter accepts; zero is refused) and no retry wait, so a test sends only what its `send`
 * answers and barely waits. Nothing here touches the network.
 */
import { dirname, join } from "node:path"
import { freshTempScratch } from "../../support/temp-scratch.ts"
import { createSupplierAccess } from "../../../tools/suppliers/access/access.ts"
import { digikeySite, mouserSite } from "../../../tools/suppliers/access/sites.ts"
import type { AccessConfig, FetchLike, SiteDefinition, SupplierAccess } from "../../../tools/suppliers/access/types.ts"
import type { ClientDeps } from "../../../tools/suppliers/clients.ts"
import { safeErrorMessage } from "../../../tools/suppliers/clients.ts"
import {
  readDigikeyCredentials, readMouserCredentials,
  type DigikeyCredentials, type MouserCredentials,
} from "../../../tools/suppliers/credentials.ts"
import type { SupplierName } from "../../../tools/suppliers/types.ts"

const FAST = { minIntervalMs: 1, retryMinTimeoutMs: 0 }
const TTL_MS = 60_000

export const TEST_MOUSER: MouserCredentials = { apiKey: "test-api-key" }
export const TEST_DIGIKEY: DigikeyCredentials = { clientId: "FAKE-CLIENT-ID-71b2", clientSecret: "FAKE-SECRET-90d4e" }

/** A cache file path in a fresh temporary directory, removed by the cleanUpTempScratch hook a test file arms in afterAll. */
export function freshCacheFile(): string {
  const dir = freshTempScratch("test-access-")
  return join(dir, "cache.sqlite")
}

/** The rate-limit file beside a cache file, so a layer opened on the same cache file (as a second
 * process would be) shares its budget. */
export function limiterFileBeside(cacheFile: string): string {
  return join(dirname(cacheFile), "ratelimit.sqlite")
}

export interface TestAccessOptions {
  readonly mouser?: MouserCredentials
  readonly digikey?: DigikeyCredentials
  /** Milliseconds; drives the Digi-Key token's expiry. */
  readonly now?: () => number
  readonly observe?: AccessConfig["observe"]
  /** Reuse one cache file (a second layer on the same file, as a second process would); the
   * rate-limit file beside it is reused with it. */
  readonly cacheFile?: string
  readonly log?: (line: string) => void
}

/** A layer over `send` with both sites configured and a fresh temporary cache. */
export async function testAccess(send: FetchLike, options: TestAccessOptions = {}): Promise<SupplierAccess> {
  return testAccessWith(send, {
    Mouser: mouserSite(options.mouser ?? TEST_MOUSER, FAST),
    "Digi-Key": digikeySite(options.digikey ?? TEST_DIGIKEY, options.now ?? (() => Date.now()), FAST),
  }, options)
}

function testAccessWith(
  send: FetchLike,
  sites: Partial<Record<SupplierName, SiteDefinition>>,
  options: TestAccessOptions,
): Promise<SupplierAccess> {
  const cacheFile = options.cacheFile ?? freshCacheFile()
  return createSupplierAccess({
    cacheFile,
    limiterFile: limiterFileBeside(cacheFile),
    ttlMs: TTL_MS,
    send,
    sites,
    log: options.log ?? (() => {}),
    ...(options.observe !== undefined ? { observe: options.observe } : {}),
  })
}

/** What a verb's `openAccess` yields in a CLI test: credentials are read from `readFile` the way
 * the real layer reads them (a supplier whose key file cannot be read is left out and named in
 * `missing`), the transport is `send`, and the cache is fresh. */
export async function testClientDeps(
  send: FetchLike,
  readFile: (path: string) => string,
  home: string,
  observe?: AccessConfig["observe"],
): Promise<ClientDeps> {
  const sites: Partial<Record<SupplierName, SiteDefinition>> = {}
  const missing: Partial<Record<SupplierName, string>> = {}
  try {
    sites["Mouser"] = mouserSite(readMouserCredentials(readFile, home), FAST)
  } catch (error) {
    missing["Mouser"] = safeErrorMessage(error)
  }
  try {
    sites["Digi-Key"] = digikeySite(readDigikeyCredentials(readFile, home), () => 1_760_000_000_000, FAST)
  } catch (error) {
    missing["Digi-Key"] = safeErrorMessage(error)
  }
  const access = await testAccessWith(send, sites, { ...(observe !== undefined ? { observe } : {}) })
  return { access, missing }
}
