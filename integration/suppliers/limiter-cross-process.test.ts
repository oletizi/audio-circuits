/**
 * The shared rate limit across processes (G395): three processes started together take interval
 * slots from one limiter file, and together they keep the site's spacing. This is an integration
 * test because it spawns three processes and needs about 1.5 s, past the unit tier's one second
 * (TESTING.md). The interval is wide (300 ms against a 250 ms floor) because the child stamps the
 * time after its slot resolves, so scheduling delay on one slot shrinks the gap to the next.
 */
import { afterAll, expect, test } from "bun:test"
import { join } from "node:path"
import { cleanUpTempScratch, freshTempScratch } from "../../tests/support/temp-scratch.ts"

afterAll(cleanUpTempScratch)

const CHILD = "tests/suppliers/access/limiter-process.ts"
const INTERVAL_MS = 300
const FLOOR_MS = 250

test("shares spacing across processes", async () => {
  const limiterFile = join(freshTempScratch("access-limiter-"), "ratelimit.sqlite")
  const spawn = () =>
    Bun.spawn(["bun", CHILD, "slots", limiterFile, String(INTERVAL_MS), "3"], { stdout: "pipe", stderr: "pipe" })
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
  for (let i = 1; i < slots.length; i += 1) expect(slots[i]! - slots[i - 1]!).toBeGreaterThanOrEqual(FLOOR_MS)
})
