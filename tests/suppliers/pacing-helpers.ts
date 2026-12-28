import type { RequestPacing } from "../../tools/suppliers/pacing.ts"

export interface FakePacing {
  readonly pacing: RequestPacing
  /** Every wait asked for, in milliseconds, in order. */
  readonly waits: number[]
  /** Every line logged to the (fake) stderr. */
  readonly logged: string[]
}

/** A clock that only moves when `wait` is called, so a test never really waits. */
export function fakePacing(startMs = 1_000_000): FakePacing {
  let clock = startMs
  const waits: number[] = []
  const logged: string[] = []
  return {
    waits,
    logged,
    pacing: {
      now: () => clock,
      wait: async (ms) => {
        waits.push(ms)
        clock += ms
      },
      log: (line) => {
        logged.push(line)
      },
    },
  }
}
