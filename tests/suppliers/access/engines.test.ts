import { afterAll, describe, expect, test } from "bun:test"
import { mkdirSync, writeFileSync } from "node:fs"
import { join } from "node:path"
import { cleanUpTempScratch, freshTempScratch } from "../../support/temp-scratch.ts"
import { createSupplierAccess } from "../../../tools/suppliers/access/access.ts"
import type { AccessRequest, FetchLike, SiteDefinition } from "../../../tools/suppliers/access/types.ts"

function tempFile(): string {
  const dir = freshTempScratch("access-engines-")
  return join(dir, "nested", "cache.sqlite")
}
afterAll(cleanUpTempScratch)

function testSite(over: Partial<SiteDefinition> = {}): SiteDefinition {
  return {
    name: "Mouser",
    minIntervalMs: 10,
    retry: { retries: 2, minTimeoutMs: 10 },
    isRateRefusal: () => false,
    refusal: () => undefined,
    authorise: async (request) => ({ url: "https://test.example" + request.endpointPath, headers: {}, secrets: [] }),
    ...over,
  }
}

type Step = { status: number; body: string } | "reject"
function scripted(steps: readonly Step[]): { send: FetchLike; starts: number[] } {
  const starts: number[] = []
  const send: FetchLike = async () => {
    const step = steps[Math.min(starts.length, steps.length - 1)]
    starts.push(Date.now())
    if (step === undefined || step === "reject") throw new Error("connection refused")
    return { status: step.status, text: async () => step.body }
  }
  return { send, starts }
}
const ok: Step = { status: 200, body: JSON.stringify({ ok: true }) }

async function open(file: string, send: FetchLike, site: SiteDefinition, ttlMs = 60_000) {
  return createSupplierAccess({ cacheFile: file, ttlMs, send, sites: { Mouser: site }, log: () => {} })
}
const get = (endpointPath: string, extra: Partial<AccessRequest> = {}): AccessRequest => ({
  site: "Mouser",
  method: "GET",
  endpointPath,
  ...extra,
})

describe("supplier access engines", () => {
  test("reads through", async () => {
    const { send, starts } = scripted([ok])
    const access = await open(tempFile(), send, testSite())
    const first = await access.request(get("/a"))
    const second = await access.request(get("/a"))
    await access.close()
    expect(starts.length).toBe(1)
    expect(second).toEqual(first)
  })

  test("different bodies are different keys", async () => {
    const { send, starts } = scripted([ok])
    const access = await open(tempFile(), send, testSite())
    await access.request({ site: "Mouser", method: "POST", endpointPath: "/a", body: "{\"x\":1}" })
    await access.request({ site: "Mouser", method: "POST", endpointPath: "/a", body: "{\"x\":2}" })
    await access.close()
    expect(starts.length).toBe(2)
  })

  test("persists across processes", async () => {
    const file = tempFile()
    const { send } = scripted([ok])
    const access = await open(file, send, testSite())
    await access.request(get("/persist"))
    await access.close()
    const run = Bun.spawnSync(["bun", "tests/suppliers/access/second-process.ts", file, "read", "/persist"])
    expect(run.stderr.toString()).toBe("")
    expect(run.exitCode).toBe(0)
    expect(JSON.parse(run.stdout.toString())).toEqual({ ok: true })
  })

  test("expires", async () => {
    const { send, starts } = scripted([ok])
    const access = await open(tempFile(), send, testSite(), 50)
    await access.request(get("/e"))
    await Bun.sleep(120)
    await access.request(get("/e"))
    await access.close()
    expect(starts.length).toBe(2)
  })

  describe("caches no failure", () => {
    const failures: readonly [string, Step][] = [
      ["HTTP 500", { status: 500, body: "boom" }],
      ["rejected fetch", "reject"],
      ["non-JSON body", { status: 200, body: "<html>" }],
    ]
    for (const [name, failure] of failures) {
      test(name, async () => {
        const { send, starts } = scripted([failure, ok])
        const access = await open(tempFile(), send, testSite())
        await expect(access.request(get("/f"))).rejects.toThrow()
        const response = await access.request(get("/f"))
        await access.close()
        expect(starts.length).toBe(2)
        expect(response.json).toEqual({ ok: true })
      })
    }
  })

  test("pass status is cached", async () => {
    const { send, starts } = scripted([{ status: 404, body: JSON.stringify({ missing: true }) }])
    const access = await open(tempFile(), send, testSite())
    const request = get("/p", { passStatuses: [404] })
    await access.request(request)
    const second = await access.request(request)
    await access.close()
    expect(starts.length).toBe(1)
    expect(second.status).toBe(404)
  })

  test("spaces requests", async () => {
    const { send, starts } = scripted([ok])
    const access = await open(tempFile(), send, testSite({ minIntervalMs: 200 }))
    await Promise.all([access.request(get("/1")), access.request(get("/2")), access.request(get("/3"))])
    await access.close()
    expect(starts.length).toBe(3)
    expect(starts[1]! - starts[0]!).toBeGreaterThanOrEqual(190)
    expect(starts[2]! - starts[1]!).toBeGreaterThanOrEqual(190)
  })

  test("retries a rate refusal", async () => {
    const refusal = { status: 429, body: "slow down" }
    const { send, starts } = scripted([refusal, refusal, ok])
    const site = testSite({ isRateRefusal: (e) => e instanceof Error && e.message.includes("HTTP 429") })
    const access = await open(tempFile(), send, site)
    const response = await access.request(get("/r"))
    expect(starts.length).toBe(3)
    expect(response.json).toEqual({ ok: true })

    const other = scripted([{ status: 400, body: "bad" }, ok])
    const access2 = await open(tempFile(), other.send, site)
    await expect(access2.request(get("/r"))).rejects.toThrow()
    await access.close()
    await access2.close()
    expect(other.starts.length).toBe(1)
  })

  test("refuses a store it cannot open", async () => {
    const dir = freshTempScratch("access-engines-")
    const blocker = join(dir, "regular-file")
    writeFileSync(blocker, "x")
    const file = join(blocker, "cache.sqlite")
    const { send, starts } = scripted([ok])
    let message = ""
    try {
      await open(file, send, testSite())
    } catch (error) {
      message = error instanceof Error ? error.message : String(error)
    }
    expect(message).toContain(file)
    expect(message).toContain("requests are never sent uncached")
    expect(starts.length).toBe(0)
  })

  test("refuses a cache file that is a directory: the open-time error probe", async () => {
    // mkdir of the parent succeeds, but SQLite cannot open a directory as a database, so only the
    // probe read after construction sees Keyv's "error" event.
    const dir = freshTempScratch("access-engines-")
    const file = join(dir, "cache.sqlite")
    mkdirSync(file)
    const { send, starts } = scripted([ok])
    let message = ""
    try {
      await open(file, send, testSite())
    } catch (error) {
      message = error instanceof Error ? error.message : String(error)
    }
    expect(message).toContain(file)
    expect(message).toContain("could not be opened")
    expect(starts.length).toBe(0)
  })

  test("two writers", async () => {
    const file = tempFile()
    mkdirSync(join(file, ".."), { recursive: true })
    const spawn = (prefix: string) =>
      Bun.spawn(["bun", "tests/suppliers/access/second-process.ts", file, "write", prefix, "50"], {
        stdout: "pipe",
        stderr: "pipe",
      })
    const procs = [spawn("a"), spawn("b")]
    const codes = await Promise.all(procs.map((p) => p.exited))
    const errors = await Promise.all(procs.map((p) => new Response(p.stderr).text()))
    expect(errors.filter((e) => e.includes("locked"))).toEqual([])
    expect(codes).toEqual([0, 0])
    const { send, starts } = scripted([ok])
    const access = await open(file, send, testSite({ minIntervalMs: 1 }))
    for (const prefix of ["a", "b"]) {
      for (let i = 0; i < 50; i += 1) await access.request(get(`/${prefix}-${i}`))
    }
    await access.close()
    expect(starts.length).toBe(0)
  })

  test("unknown site", async () => {
    const { send, starts } = scripted([ok])
    const access = await open(tempFile(), send, testSite())
    await expect(access.request({ site: "Digi-Key", method: "GET", endpointPath: "/x" })).rejects.toThrow(/Digi-Key/)
    await access.close()
    expect(starts.length).toBe(0)
  })

  test("refuses, sending nothing, when the store fails after creation", async () => {
    const file = tempFile()
    const { send, starts } = scripted([ok])
    const access = await open(file, send, testSite())
    await access.request(get("/warm"))
    writeFileSync(file, Buffer.alloc(8192, 7))
    writeFileSync(file + "-wal", Buffer.alloc(8192, 7))
    writeFileSync(file + "-shm", Buffer.alloc(8192, 7))
    const before = starts.length
    let message = ""
    try {
      await access.request(get("/after-failure"))
    } catch (error) {
      message = error instanceof Error ? error.message : String(error)
    }
    await access.close().catch(() => {})
    expect(message).toContain(file)
    expect(starts.length).toBe(before)
  })

  test("a rate backoff holds the site's queue", async () => {
    const refusal = { status: 429, body: "slow down" }
    const { send, starts } = scripted([refusal, ok, ok])
    const paths: string[] = []
    const recording: FetchLike = async (url, init) => {
      paths.push(url)
      return send(url, init)
    }
    const site = testSite({
      minIntervalMs: 1,
      retry: { retries: 2, minTimeoutMs: 300 },
      isRateRefusal: (e) => e instanceof Error && e.message.includes("HTTP 429"),
    })
    const access = await open(tempFile(), recording, site)
    const first = access.request(get("/first"))
    await Bun.sleep(50)
    const second = access.request(get("/second"))
    await Promise.all([first, second])
    await access.close()
    expect(paths).toEqual(["https://test.example/first", "https://test.example/first", "https://test.example/second"])
    expect(starts[2]! - starts[0]!).toBeGreaterThanOrEqual(290)
  })
})
