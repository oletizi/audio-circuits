import { test, expect } from "bun:test"
import fs from "node:fs"
import path from "node:path"
import { MOUSER_MAX_RETRIES, mouserClient } from "../../tools/suppliers/mouser.ts"
import type { FetchLike } from "../../tools/suppliers/access/types.ts"
import { fakePacing } from "./pacing-helpers.ts"

const FIXTURE = fs.readFileSync(
  path.join(import.meta.dir, "../fixtures/suppliers/mouser-partnumber-mfr-25fbf52-100k.json"),
  "utf8",
)
const CREDENTIALS = { apiKey: "test-api-key" }
const TODAY = () => "2026-12-27"
const SKU = "603-MFR-25FBF52-100K"

const MINUTE_BODY = JSON.stringify({
  Errors: [{ Id: 0, Code: "TooManyRequests", Message: "Maximum calls per minute exceeded.", ResourceKey: "MaxCallPerMinute" }],
  SearchResults: null,
})
const DAY_BODY = JSON.stringify({
  Errors: [{ Id: 0, Code: "TooManyRequests", Message: "Maximum calls per day exceeded.", ResourceKey: "MaxCallPerDay" }],
  SearchResults: null,
})

/** Answers each call from `script` in order (then repeats the last); counts the calls. */
function scripted(script: readonly { status: number; body: string }[]): { fetch: FetchLike; calls: () => number } {
  let count = 0
  return {
    calls: () => count,
    fetch: async () => {
      const step = script[Math.min(count, script.length - 1)]
      count += 1
      return { status: step.status, text: async () => step.body }
    },
  }
}

const OK = { status: 200, body: FIXTURE }

test("the 31st request inside one minute waits for the window; the first 30 do not", async () => {
  const { pacing, waits } = fakePacing()
  const fetched = scripted([OK])
  const client = mouserClient(CREDENTIALS, fetched.fetch, TODAY, pacing)
  for (let i = 0; i < 30; i += 1) await client.lookupSku(SKU)
  expect(waits).toEqual([])
  await client.lookupSku(SKU)
  expect(waits).toHaveLength(1)
  expect(waits[0]).toBeGreaterThanOrEqual(60_000)
  expect(fetched.calls()).toBe(31)
})

test("a MaxCallPerMinute 403 is waited out, reported on stderr with the sku, and retried to success", async () => {
  const { pacing, waits, logged } = fakePacing()
  const fetched = scripted([{ status: 403, body: MINUTE_BODY }, OK])
  const offer = await mouserClient(CREDENTIALS, fetched.fetch, TODAY, pacing).lookupSku(SKU)
  expect(offer?.sku).toBe(SKU)
  expect(fetched.calls()).toBe(2)
  expect(waits.some((ms) => ms >= 60_000)).toBe(true)
  expect(logged).toHaveLength(1)
  expect(logged[0]).toContain(SKU)
  expect(logged[0]).toContain("waiting 60 s")
  expect(logged[0]).not.toContain("test-api-key")
})

test("a MaxCallPerMinute 429 is retried too", async () => {
  const { pacing } = fakePacing()
  const fetched = scripted([{ status: 429, body: MINUTE_BODY }, OK])
  expect((await mouserClient(CREDENTIALS, fetched.fetch, TODAY, pacing).lookupSku(SKU))?.sku).toBe(SKU)
  expect(fetched.calls()).toBe(2)
})

test("MaxCallPerDay is never retried: it refuses naming Mouser, with no wait", async () => {
  const { pacing, waits, logged } = fakePacing()
  const fetched = scripted([{ status: 403, body: DAY_BODY }, OK])
  await expect(mouserClient(CREDENTIALS, fetched.fetch, TODAY, pacing).lookupSku(SKU)).rejects.toThrow(/Mouser.*MaxCallPerDay/s)
  expect(fetched.calls()).toBe(1)
  expect(waits).toEqual([])
  expect(logged).toEqual([])
})

test("a persistent MaxCallPerMinute refusal is retried the bound and no more, then refuses", async () => {
  const { pacing, logged } = fakePacing()
  const fetched = scripted([{ status: 403, body: MINUTE_BODY }])
  await expect(mouserClient(CREDENTIALS, fetched.fetch, TODAY, pacing).lookupSku(SKU)).rejects.toThrow(/MaxCallPerMinute/)
  expect(MOUSER_MAX_RETRIES).toBe(2)
  expect(fetched.calls()).toBe(3)
  expect(logged).toHaveLength(2)
})

test("keyword search and lookup obey the same pacing", async () => {
  const { pacing, waits } = fakePacing()
  const fetched = scripted([OK])
  const client = mouserClient(CREDENTIALS, fetched.fetch, TODAY, pacing)
  for (let i = 0; i < 15; i += 1) await client.lookup("MFR-25FBF52-100K")
  for (let i = 0; i < 15; i += 1) await client.search("100k", 5)
  expect(waits).toEqual([])
  await client.lookup("MFR-25FBF52-100K")
  expect(waits).toHaveLength(1)
})

test("a retry counts against the window: after refusal + retry, only 29 more calls fit", async () => {
  const { pacing, waits } = fakePacing()
  // call 1 is refused and retried after a minute; the retry is the only request still in the
  // window, and every later call is answered 200
  const fetched = scripted([{ status: 403, body: MINUTE_BODY }, OK])
  const client = mouserClient(CREDENTIALS, fetched.fetch, TODAY, pacing)
  await client.lookupSku(SKU)
  expect(waits).toHaveLength(1) // the retry's minute
  for (let i = 0; i < 29; i += 1) await client.lookupSku(SKU)
  expect(waits).toHaveLength(1)
  await client.lookupSku(SKU) // the 31st request in this window (retry + 29 + this)
  expect(waits).toHaveLength(2)
})
