import { test, expect } from "bun:test"
import { createWindowPacer } from "../../tools/suppliers/pacing.ts"
import { fakePacing } from "./pacing-helpers.ts"

const MINUTE = 60_000
const MARGIN = 1_000

/** A pacer over a clock the test moves by hand, so calls can be staggered. */
function rig(limit = 30) {
  const fake = fakePacing(0)
  const acquire = createWindowPacer(limit, MINUTE, MARGIN, fake.pacing)
  return { fake, acquire, at: () => fake.pacing.now(), advance: (ms: number) => fake.pacing.wait(ms).then(() => fake.waits.pop()) }
}

test("calls staggered across the minute: the 31st waits only for the oldest to expire", async () => {
  const { fake, acquire, advance } = rig()
  for (let i = 0; i < 30; i += 1) {
    await acquire()
    await advance(1_000) // call i starts at t = i s
  }
  expect(fake.waits).toEqual([])
  // now t = 30 s; the oldest call (t = 0) expires at 60 s, so 30 s more plus the margin
  await acquire()
  expect(fake.waits).toEqual([MINUTE - 30_000 + MARGIN])
})

test("after the wait, the calls whose slots expired go through without waiting again", async () => {
  const { fake, acquire, advance } = rig()
  for (let i = 0; i < 30; i += 1) {
    await acquire()
    await advance(1_000)
  }
  await acquire() // waits once, to t = 61 s: calls at t = 0 and t = 1 s have expired
  expect(fake.waits).toHaveLength(1)
  await acquire() // the t = 1 s slot is also free (61 - 1 >= 60)
  expect(fake.waits).toHaveLength(1)
  await acquire() // t = 2 s slot not yet expired at 61 s: must wait
  expect(fake.waits).toHaveLength(2)
})

test("a call exactly one window after the first is allowed; one millisecond earlier waits", async () => {
  const early = rig(1)
  await early.acquire() // t = 0
  await early.advance(MINUTE - 1)
  await early.acquire()
  expect(early.fake.waits).toEqual([1 + MARGIN])

  const edge = rig(1)
  await edge.acquire() // t = 0
  await edge.advance(MINUTE)
  await edge.acquire()
  expect(edge.fake.waits).toEqual([])
})
