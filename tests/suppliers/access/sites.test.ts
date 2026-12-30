import { afterAll, describe, expect, test } from "bun:test"
import { existsSync, readFileSync } from "node:fs"
import { join } from "node:path"
import { cleanUpTempScratch, freshTempScratch } from "../../support/temp-scratch.ts"
import { createSupplierAccess } from "../../../tools/suppliers/access/access.ts"
import { realSupplierAccess } from "../../../tools/suppliers/access/real.ts"
import { digikeySite, mouserSite } from "../../../tools/suppliers/access/sites.ts"
import type { FetchLike } from "../../../tools/suppliers/access/types.ts"
import { limiterFileBeside } from "./test-access.ts"

function tempDir(): string {
  const dir = freshTempScratch("access-sites-")
  return dir
}
afterAll(cleanUpTempScratch)

const MOUSER_KEY = "mouser-key-with space&amp"
const DK = { clientId: "dk-client-id-9f3", clientSecret: "dk-client-secret-7c1" }
const ISSUED = "issued-token-abc123"
const FAST = { minIntervalMs: 5, retryMinTimeoutMs: 5 }
const TOKEN_BODY = JSON.stringify({ access_token: ISSUED, token_type: "Bearer", expires_in: 600 })
const OK_BODY = JSON.stringify({ ok: true })

interface Sent {
  url: string
  method: string
  headers: Record<string, string>
  body: string | undefined
}
type Reply = { status: number; body: string }

function recording(replyFor: (sent: Sent, n: number) => Reply): { send: FetchLike; sent: Sent[] } {
  const sent: Sent[] = []
  const send: FetchLike = async (url, init) => {
    const entry: Sent = { url, method: init.method, headers: init.headers, body: init.body }
    sent.push(entry)
    const reply = replyFor(entry, sent.length)
    return { status: reply.status, text: async () => reply.body }
  }
  return { send, sent }
}
const tokenOr = (other: Reply) => (s: Sent): Reply => (s.url.endsWith("/v1/oauth2/token") ? { status: 200, body: TOKEN_BODY } : other)

function cacheFile(): string {
  return join(tempDir(), "cache.sqlite")
}
const mouserGet = (path: string, body = "{}") => ({
  site: "Mouser" as const, method: "POST" as const, endpointPath: path, body, contentType: "application/json",
})
const dkPost = (body: string) => ({
  site: "Digi-Key" as const, method: "POST" as const, endpointPath: "products/v4/search/keyword", body, contentType: "application/json",
})

async function mouserLayer(file: string, send: FetchLike) {
  return createSupplierAccess({
    cacheFile: file, limiterFile: limiterFileBeside(file), ttlMs: 60_000, send, log: () => {}, sites: { Mouser: mouserSite({ apiKey: MOUSER_KEY }, FAST) },
  })
}
async function dkLayer(file: string, send: FetchLike) {
  return createSupplierAccess({
    cacheFile: file, limiterFile: limiterFileBeside(file), ttlMs: 60_000, send, log: () => {}, sites: { "Digi-Key": digikeySite(DK, () => Date.now(), FAST) },
  })
}

describe("supplier sites", () => {
  test("mouser request carries the key only in the URL", async () => {
    const file = cacheFile()
    const { send, sent } = recording(() => ({ status: 200, body: OK_BODY }))
    const access = await mouserLayer(file, send)
    await access.request(mouserGet("search/partnumber"))
    await access.close()
    expect(sent[0]?.url).toBe(`https://api.mouser.com/api/v1/search/partnumber?apiKey=${encodeURIComponent(MOUSER_KEY)}`)
    expect(sent[0]?.headers["Content-Type"]).toBe("application/json")
    const stored = readFileSync(file).toString("latin1")
    expect(stored).not.toContain(MOUSER_KEY)
    expect(stored).not.toContain(encodeURIComponent(MOUSER_KEY))
  })

  test("digikey token is fetched once and never cached", async () => {
    const file = cacheFile()
    const first = recording(tokenOr({ status: 200, body: OK_BODY }))
    const a = await dkLayer(file, first.send)
    await a.request(dkPost('{"k":1}'))
    await a.request(dkPost('{"k":2}'))
    await a.close()
    expect(first.sent.filter((s) => s.url.endsWith("oauth2/token")).length).toBe(1)
    const product = first.sent.find((s) => s.url.endsWith("search/keyword"))
    expect(product?.headers["Authorization"]).toBe(`Bearer ${ISSUED}`)
    expect(product?.headers["X-DIGIKEY-Client-Id"]).toBe(DK.clientId)
    expect(product?.headers["Content-Type"]).toBe("application/json")

    const second = recording(tokenOr({ status: 200, body: OK_BODY }))
    const b = await dkLayer(file, second.send)
    await b.request(dkPost('{"k":3}'))
    await b.close()
    expect(second.sent.filter((s) => s.url.endsWith("oauth2/token")).length).toBe(1)
    expect(readFileSync(file).toString("latin1")).not.toContain("oauth2/token")
  })

  test("stores no credential", async () => {
    const file = cacheFile()
    const m = recording(() => ({ status: 200, body: OK_BODY }))
    const ma = await mouserLayer(file, m.send)
    await ma.request(mouserGet("search/keyword"))
    await ma.close()
    const d = recording(tokenOr({ status: 200, body: OK_BODY }))
    const da = await dkLayer(file, d.send)
    await da.request(dkPost('{"a":1}'))
    await da.request(dkPost('{"a":2}'))
    await da.close()
    const files = [file, file + "-wal", file + "-shm"].filter((f) => existsSync(f))
    for (const f of files) {
      const bytes = readFileSync(f).toString("latin1")
      for (const secret of [MOUSER_KEY, DK.clientId, DK.clientSecret, ISSUED]) expect(bytes).not.toContain(secret)
    }
  })

  test("mouser per-minute refusal is retried", async () => {
    const perMinute: Reply = { status: 403, body: '{"Errors":[{"Code":"TooManyRequests","Message":"MaxCallPerMinute"}]}' }
    const a = recording((_s, n) => (n <= 2 ? perMinute : { status: 200, body: OK_BODY }))
    const layer = await mouserLayer(cacheFile(), a.send)
    expect((await layer.request(mouserGet("search/partnumber"))).status).toBe(200)
    await layer.close()
    expect(a.sent.length).toBe(3)

    const perDay: Reply = { status: 403, body: '{"Errors":[{"Message":"MaxCallPerDay"}]}' }
    const b = recording(() => perDay)
    const layerB = await mouserLayer(cacheFile(), b.send)
    await expect(layerB.request(mouserGet("search/partnumber"))).rejects.toThrow("MaxCallPerDay")
    await layerB.close()
    expect(b.sent.length).toBe(1)
  })

  test("exhausted retries are not cached", async () => {
    const perMinute: Reply = { status: 429, body: "MaxCallPerMinute" }
    const { send, sent } = recording((_s, n) => (n <= 3 ? perMinute : { status: 200, body: OK_BODY }))
    const layer = await mouserLayer(cacheFile(), send)
    await expect(layer.request(mouserGet("search/partnumber"))).rejects.toThrow("MaxCallPerMinute")
    expect(sent.length).toBe(3)
    expect((await layer.request(mouserGet("search/partnumber"))).status).toBe(200)
    expect(sent.length).toBe(4)
    await layer.close()
  })

  test("digikey 429 is retried", async () => {
    const { send, sent } = recording((s, n) => {
      if (s.url.endsWith("oauth2/token")) return { status: 200, body: TOKEN_BODY }
      return n <= 3 ? { status: 429, body: "slow down" } : { status: 200, body: OK_BODY }
    })
    const layer = await dkLayer(cacheFile(), send)
    expect((await layer.request(dkPost("{}"))).status).toBe(200)
    await layer.close()
    expect(sent.filter((s) => s.url.endsWith("search/keyword")).length).toBe(3)
  })

  test("a request with a body and no contentType is refused, naming the endpoint, with nothing sent", async () => {
    const mouserSend = recording(() => ({ status: 200, body: OK_BODY }))
    const mouser = await mouserLayer(cacheFile(), mouserSend.send)
    await expect(
      mouser.request({ site: "Mouser", method: "POST", endpointPath: "search/partnumber", body: "{}" }),
    ).rejects.toThrow(/Mouser search\/partnumber: the request has a body but no contentType/)
    await mouser.close()
    expect(mouserSend.sent).toEqual([])

    const dkSend = recording(tokenOr({ status: 200, body: OK_BODY }))
    const digikey = await dkLayer(cacheFile(), dkSend.send)
    await expect(
      digikey.request({ site: "Digi-Key", method: "POST", endpointPath: "products/v4/search/keyword", body: "{}" }),
    ).rejects.toThrow(/Digi-Key products\/v4\/search\/keyword: the request has a body but no contentType/)
    await digikey.close()
    expect(dkSend.sent).toEqual([])
  })

  test("default timing", () => {
    const m = mouserSite({ apiKey: "k" })
    const d = digikeySite(DK, () => 0)
    expect(m.minIntervalMs).toBe(2_000)
    expect(d.minIntervalMs).toBe(500)
    expect(m.retry).toEqual({ retries: 2, minTimeoutMs: 60_000 })
    expect(d.retry).toEqual({ retries: 2, minTimeoutMs: 60_000 })
    expect(m.dailyCap).toBe(1000)
    expect(d.dailyCap).toBeNull()
    expect(mouserSite({ apiKey: "k" }, { minIntervalMs: 5, retryMinTimeoutMs: 5, dailyCap: 2 }).dailyCap).toBe(2)
  })

  test("missing credentials", async () => {
    const home = tempDir()
    const { access, missing } = await realSupplierAccess({
      home, readFile: (p) => readFileSync(p, "utf8"), log: () => {},
    })
    expect(Object.keys(missing).sort()).toEqual(["Digi-Key", "Mouser"])
    await expect(access.request(mouserGet("search/partnumber"))).rejects.toThrow("mouser-credentials.txt")
    await expect(access.request(dkPost("{}"))).rejects.toThrow("digikey-credentials.txt")
    await access.close()
    expect(existsSync(join(home, ".cache", "audio-circuits", "suppliers", "cache.sqlite"))).toBe(true)
    expect(existsSync(join(home, ".cache", "audio-circuits", "suppliers", "ratelimit.sqlite"))).toBe(true)
  })
})
