/**
 * A script the engines test spawns, to prove the cache is shared between processes.
 *   bun second-process.ts <cacheFile> read <endpointPath>          one request, send throws if called; prints stored JSON
 *   bun second-process.ts <cacheFile> write <prefix> <count>       <count> distinct requests, each really sent
 */
import { createSupplierAccess } from "../../../tools/suppliers/access/access.ts"
import type { SiteDefinition } from "../../../tools/suppliers/access/types.ts"
import type { FetchLike } from "../../../tools/suppliers/access/types.ts"
import { limiterFileBeside } from "./test-access.ts"

const [cacheFile, mode, a, b] = process.argv.slice(2)
if (cacheFile === undefined || mode === undefined || a === undefined) {
  throw new Error("usage: second-process.ts <cacheFile> read|write <endpointPath|prefix> [count]")
}

const site: SiteDefinition = {
  name: "Mouser",
  minIntervalMs: 1,
  dailyCap: null,
  retry: { retries: 0, minTimeoutMs: 1 },
  isRateRefusal: () => false,
  refusal: () => undefined,
  authorise: async (request) => ({ url: "https://test.example" + request.endpointPath, headers: {}, secrets: [] }),
}

const send: FetchLike =
  mode === "read"
    ? async () => {
        throw new Error("second process sent a request: the cache did not answer it")
      }
    : async (url) => ({ status: 200, text: async () => JSON.stringify({ url }) })

const access = await createSupplierAccess({
  cacheFile,
  limiterFile: limiterFileBeside(cacheFile),
  ttlMs: 60_000,
  send,
  sites: { Mouser: site },
  log: () => {},
})
try {
  if (mode === "read") {
    const response = await access.request({ site: "Mouser", method: "GET", endpointPath: a })
    console.log(JSON.stringify(response.json))
  } else {
    const count = Number(b)
    for (let i = 0; i < count; i += 1) {
      await access.request({ site: "Mouser", method: "GET", endpointPath: `/${a}-${i}` })
    }
  }
} finally {
  await access.close()
}
