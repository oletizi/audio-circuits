/**
 * A separate process for the shared limiter tests, so the budget is proved shared between
 * processes and not merely within one.
 *   bun limiter-process.ts slots <limiterFile> <intervalMs> <count>   takes <count> interval slots; prints each slot's time
 *   bun limiter-process.ts spend <cacheFile> <limiterFile> <cap>      sends <cap> distinct requests on a layer with that daily cap
 * Nothing here touches the network: `send` answers every request itself.
 */
import { createSupplierAccess } from "../../../tools/suppliers/access/access.ts"
import { openSiteLimiters } from "../../../tools/suppliers/access/limiter.ts"
import type { FetchLike, SiteDefinition } from "../../../tools/suppliers/access/types.ts"

const [mode, first, second, third] = process.argv.slice(2)
if (mode === undefined || first === undefined || second === undefined || third === undefined) {
  throw new Error("usage: limiter-process.ts slots <limiterFile> <intervalMs> <count> | spend <cacheFile> <limiterFile> <cap>")
}

function site(minIntervalMs: number, dailyCap: number | null): SiteDefinition {
  return {
    name: "Mouser",
    minIntervalMs,
    dailyCap,
    retry: { retries: 0, minTimeoutMs: 1 },
    isRateRefusal: () => false,
    refusal: () => undefined,
    authorise: async (request) => ({ url: "https://test.example" + request.endpointPath, headers: {}, secrets: [] }),
  }
}

if (mode === "slots") {
  const mouser = site(Number(second), null)
  const limiters = await openSiteLimiters(first, [mouser])
  try {
    for (let i = 0; i < Number(third); i += 1) {
      await limiters.take(mouser)
      console.log(String(Date.now()))
    }
  } finally {
    limiters.close()
  }
} else if (mode === "spend") {
  const send: FetchLike = async (url) => ({ status: 200, text: async () => JSON.stringify({ url }) })
  const access = await createSupplierAccess({
    cacheFile: first,
    limiterFile: second,
    ttlMs: 60_000,
    send,
    sites: { Mouser: site(1, Number(third)) },
    log: () => {},
  })
  try {
    for (let i = 0; i < Number(third); i += 1) {
      await access.request({ site: "Mouser", method: "GET", endpointPath: `/spend-${i}` })
    }
    console.log(third)
  } finally {
    await access.close()
  }
} else {
  throw new Error(`limiter-process.ts: unknown mode ${mode}; expected slots or spend`)
}
