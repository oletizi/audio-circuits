/**
 * Two guarantees of the access layer, tested on the real Mouser and Digi-Key sites:
 * every response body is redacted of the request's credentials before it is parsed, stored or
 * observed; and an answer a site gives with a success status but means as a refusal is thrown
 * (and so retried when it is a rate refusal, and never cached).
 */
import { afterAll, describe, expect, test } from "bun:test"
import { cleanUpTempScratch } from "../../support/temp-scratch.ts"
import { existsSync, readFileSync } from "node:fs"
import { digikeyClient } from "../../../tools/suppliers/digikey.ts"
import { createSupplierAccess } from "../../../tools/suppliers/access/access.ts"
import { digikeySite, mouserSite } from "../../../tools/suppliers/access/sites.ts"
import type { AccessResponse, FetchLike } from "../../../tools/suppliers/access/types.ts"
import { freshCacheFile, limiterFileBeside } from "./test-access.ts"

afterAll(cleanUpTempScratch)

const FAST = { minIntervalMs: 1, retryMinTimeoutMs: 0 }
const KEY = "mouser-key-5d2"
const DK = { clientId: "dk-client-id-9f3", clientSecret: "dk-client-secret-7c1" }
const TOKEN = "issued-token-abc123"
const TOKEN_BODY = JSON.stringify({ access_token: TOKEN, token_type: "Bearer", expires_in: 600 })
const MARKER = "plainly-not-a-secret-marker"

function storedBytes(file: string): string {
  return [file, file + "-wal", file + "-shm"]
    .filter((path) => existsSync(path))
    .map((path) => readFileSync(path).toString("latin1"))
    .join("")
}

function scripted(replies: readonly { status: number; body: string }[]): { send: FetchLike; sent: string[] } {
  const sent: string[] = []
  const send: FetchLike = async (url) => {
    if (url.endsWith("/v1/oauth2/token")) return { status: 200, text: async () => TOKEN_BODY }
    sent.push(url)
    const reply = replies[Math.min(sent.length - 1, replies.length - 1)]
    if (reply === undefined) throw new Error("scripted: no reply")
    return { status: reply.status, text: async () => reply.body }
  }
  return { send, sent }
}

const mouserPost = { site: "Mouser" as const, method: "POST" as const, endpointPath: "search/partnumber", body: "{}", contentType: "application/json" }

describe("response bodies are redacted before they are parsed, stored or observed", () => {
  test("a 404 and a 200 that echo the client id, secret and token", async () => {
    const echo = `${DK.clientId} ${DK.clientSecret} ${TOKEN} ${MARKER}`
    const file = freshCacheFile()
    const { send } = scripted([
      { status: 404, body: JSON.stringify({ title: "Not the not-found answer", detail: echo }) },
      { status: 200, body: JSON.stringify({ Echo: echo, Marker: MARKER }) },
    ])
    const observed: AccessResponse[] = []
    const access = await createSupplierAccess({
      cacheFile: file, limiterFile: limiterFileBeside(file), ttlMs: 60_000, send, log: () => {},
      sites: { "Digi-Key": digikeySite(DK, () => Date.now(), FAST) },
      observe: (_request, response) => observed.push(response),
    })

    const refusal = await digikeyClient(access).lookupSku("SOME-SKU-ND").catch((error: unknown) => String(error))
    const ok = await access.request({ site: "Digi-Key", method: "GET", endpointPath: "products/v4/search/OTHER/productdetails" })
    await access.close()

    expect(refusal).toContain(MARKER)
    const everything = [refusal, JSON.stringify(ok), JSON.stringify(observed), storedBytes(file)]
    for (const text of everything) {
      for (const secret of [DK.clientId, DK.clientSecret, TOKEN]) expect(text).not.toContain(secret)
    }
    expect(storedBytes(file)).toContain(MARKER)
    expect(JSON.stringify(observed)).toContain("<redacted>")
  })
})

describe("a refused 200 is thrown, never cached", () => {
  const refused = { status: 200, body: JSON.stringify({ Errors: [{ Code: "InvalidApiKey", Message: `The API key ${KEY} is invalid.` }], SearchResults: null }) }
  const good = { status: 200, body: JSON.stringify({ Errors: [], SearchResults: { NumberOfResult: 0, Parts: [] } }) }

  async function layer(send: FetchLike) {
    const file = freshCacheFile()
    return createSupplierAccess({
      cacheFile: file, limiterFile: limiterFileBeside(file), ttlMs: 60_000, send, log: () => {},
      sites: { Mouser: mouserSite({ apiKey: KEY }, FAST) },
    })
  }

  test("a refused 200 then a good 200: the second request is sent and answered", async () => {
    const { send, sent } = scripted([refused, good])
    const access = await layer(send)
    const error = await access.request(mouserPost).catch((caught: unknown) => String(caught))
    expect(error).toContain("Mouser search/partnumber refused the request (HTTP 200)")
    expect(error).toContain("is invalid")
    expect(error).not.toContain(KEY)
    const answer = await access.request(mouserPost)
    await access.close()
    expect(sent.length).toBe(2)
    expect(answer.json).toEqual(JSON.parse(good.body))
  })

  test("a 200 carrying MaxCallPerMinute is retried", async () => {
    const perMinute = { status: 200, body: JSON.stringify({ Errors: [{ Message: "MaxCallPerMinute" }] }) }
    const { send, sent } = scripted([perMinute, perMinute, good])
    const access = await layer(send)
    expect((await access.request(mouserPost)).json).toEqual(JSON.parse(good.body))
    await access.close()
    expect(sent.length).toBe(3)
  })

  test("a 200 carrying MaxCallPerDay is not retried", async () => {
    const perDay = { status: 200, body: JSON.stringify({ Errors: [{ Message: "MaxCallPerDay" }] }) }
    const { send, sent } = scripted([perDay, good])
    const access = await layer(send)
    await expect(access.request(mouserPost)).rejects.toThrow(/MaxCallPerDay/)
    await access.close()
    expect(sent.length).toBe(1)
  })
})
