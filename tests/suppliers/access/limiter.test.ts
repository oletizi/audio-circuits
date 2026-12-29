/**
 * The shared rate limit (G395): one budget per site, shared by every process through the limiter
 * file. Spacing holds across processes started together, a spent daily cap refuses without
 * sending (in this process and the next), an unopenable limiter file refuses at creation, a
 * limiter store that fails afterwards refuses unsent, an interval the engine cannot honour is
 * refused, and every retry attempt takes its own slot.
 */
import { afterAll, describe, expect, test } from "bun:test"
import { mkdirSync, writeFileSync } from "node:fs"
import { join } from "node:path"
import { cleanUpTempScratch, freshTempScratch } from "../../support/temp-scratch.ts"
import { createSupplierAccess } from "../../../tools/suppliers/access/access.ts"
import type { AccessRequest, FetchLike, SiteDefinition } from "../../../tools/suppliers/access/types.ts"

afterAll(cleanUpTempScratch)

function scratch(): { cacheFile: string; limiterFile: string } {
  const dir = freshTempScratch("access-limiter-")
  return { cacheFile: join(dir, "cache.sqlite"), limiterFile: join(dir, "ratelimit.sqlite") }
}

function testSite(over: Partial<SiteDefinition> = {}): SiteDefinition {
  return {
    name: "Mouser",
    minIntervalMs: 1,
    dailyCap: null,
    retry: { retries: 2, minTimeoutMs: 0 },
    isRateRefusal: () => false,
    refusal: () => undefined,
    authorise: async (request) => ({ url: "https://test.example" + request.endpointPath, headers: {}, secrets: [] }),
    ...over,
  }
}

type Step = { status: number; body: string }
function scripted(steps: readonly Step[]): { send: FetchLike; starts: number[] } {
  const starts: number[] = []
  const send: FetchLike = async () => {
    const step = steps[Math.min(starts.length, steps.length - 1)]
    starts.push(Date.now())
    if (step === undefined) throw new Error("scripted: no step")
    return { status: step.status, text: async () => step.body }
  }
  return { send, starts }
}
const ok: Step = { status: 200, body: JSON.stringify({ ok: true }) }

function layer(files: { cacheFile: string; limiterFile: string }, send: FetchLike, site: SiteDefinition) {
  return createSupplierAccess({ ...files, ttlMs: 60_000, send, sites: { Mouser: site }, log: () => {} })
}
const get = (endpointPath: string): AccessRequest => ({ site: "Mouser", method: "GET", endpointPath })

async function messageOf(promise: Promise<unknown>): Promise<string> {
  try {
    await promise
  } catch (error) {
    return error instanceof Error ? error.message : String(error)
  }
  throw new Error("expected a rejection and the promise resolved")
}

const CHILD = "tests/suppliers/access/limiter-process.ts"

describe("shared supplier rate limit", () => {
  test("shares spacing across processes", async () => {
    const { limiterFile } = scratch()
    const spawn = () => Bun.spawn(["bun", CHILD, "slots", limiterFile, "150", "3"], { stdout: "pipe", stderr: "pipe" })
    const children = [spawn(), spawn(), spawn()]
    const codes = await Promise.all(children.map((child) => child.exited))
    const errors = await Promise.all(children.map((child) => new Response(child.stderr).text()))
    const outputs = await Promise.all(children.map((child) => new Response(child.stdout).text()))
    expect(errors).toEqual(["", "", ""])
    expect(codes).toEqual([0, 0, 0])
    const slots = outputs
      .flatMap((text) => text.split("\n"))
      .filter((line) => line !== "")
      .map(Number)
      .sort((a, b) => a - b)
    expect(slots).toHaveLength(9)
    for (let i = 1; i < slots.length; i += 1) expect(slots[i]! - slots[i - 1]!).toBeGreaterThanOrEqual(140)
  }, 20_000)

  test("refuses a spent daily cap without sending", async () => {
    const { send, starts } = scripted([ok])
    const access = await layer(scratch(), send, testSite({ dailyCap: 2 }))
    await access.request(get("/1"))
    await access.request(get("/2"))
    const message = await messageOf(access.request(get("/3")))
    await access.close()
    expect(message).toContain("Mouser")
    expect(message).toContain("daily")
    expect(message).toMatch(/frees in \d+ h \d+ min/)
    expect(starts.length).toBe(2)
  })

  test("a spent daily budget is seen by another process", async () => {
    const files = scratch()
    const child = Bun.spawnSync(["bun", CHILD, "spend", files.cacheFile, files.limiterFile, "2"])
    expect(child.stderr.toString()).toBe("")
    expect(child.exitCode).toBe(0)
    expect(child.stdout.toString().trim()).toBe("2")
    const { send, starts } = scripted([ok])
    const access = await layer(files, send, testSite({ dailyCap: 2 }))
    const message = await messageOf(access.request(get("/fresh")))
    await access.close()
    expect(message).toContain("Mouser")
    expect(starts.length).toBe(0)
  }, 20_000)

  test("refuses a limiter file it cannot open", async () => {
    const files = scratch()
    mkdirSync(files.limiterFile)
    const { send, starts } = scripted([ok])
    const message = await messageOf(layer(files, send, testSite()))
    expect(message).toContain(files.limiterFile)
    expect(starts.length).toBe(0)
  })

  test("refuses, sending nothing, when the limiter store fails after creation", async () => {
    const files = scratch()
    const { send, starts } = scripted([ok])
    const access = await layer(files, send, testSite())
    await access.request(get("/warm"))
    for (const path of [files.limiterFile, files.limiterFile + "-wal", files.limiterFile + "-shm"]) {
      writeFileSync(path, Buffer.alloc(8192, 7))
    }
    const message = await messageOf(access.request(get("/after-failure")))
    await access.close().catch(() => {})
    expect(message).toContain(files.limiterFile)
    expect(message).toContain("was not sent")
    expect(starts.length).toBe(1)
  })

  test("refuses an interval of zero", async () => {
    const { send, starts } = scripted([ok])
    const message = await messageOf(layer(scratch(), send, testSite({ minIntervalMs: 0 })))
    expect(message).toContain("Mouser")
    expect(message).toContain("minIntervalMs")
    expect(starts.length).toBe(0)
  })

  test("a retry attempt waits for a slot", async () => {
    const { send, starts } = scripted([{ status: 429, body: "slow down" }, ok])
    const site = testSite({
      minIntervalMs: 200,
      retry: { retries: 2, minTimeoutMs: 0 },
      isRateRefusal: (e) => e instanceof Error && e.message.includes("HTTP 429"),
    })
    const access = await layer(scratch(), send, site)
    const response = await access.request(get("/retry"))
    await access.close()
    expect(response.json).toEqual({ ok: true })
    expect(starts.length).toBe(2)
    expect(starts[1]! - starts[0]!).toBeGreaterThanOrEqual(190)
  })
})
