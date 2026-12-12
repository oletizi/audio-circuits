import { expect, test } from "bun:test"
import { boostAt, boostMetrics } from "../../tools/cat22-fit/g4-compare.ts"
import type { BoostPoint } from "../../tools/cat22-fit/g4-compare.ts"

// The offset-invariant metrics of the held-out G4 comparison (fitting plan, Task 5), on
// synthetic curves only. No circuit is simulated and no G4 point is used.

// A logistic boost curve: B0 / (1 + exp((x - x50) / s)). Its 90% and 10% points sit at
// x50 -/+ s ln 9, so its width is 2 s ln 9.
function logistic(b0: number, x50: number, width: number, from: number, to: number, step: number): BoostPoint[] {
  const s = width / (2 * Math.log(9))
  const points: BoostPoint[] = []
  for (let x = from; x <= to + 1e-9; x += step) points.push({ inputDb: x, boostDb: b0 / (1 + Math.exp((x - x50) / s)) })
  return points
}

test("a logistic curve with B0 10 dB and width W gives B0, its 50% point and W", () => {
  for (const width of [10, 20, 30]) {
    const m = boostMetrics(logistic(10, -20, width, -110, 40, 0.25))
    console.log(`logistic W ${width}: B0 ${m.b0Db.toFixed(4)}, 50% ${m.halfInputDb.toFixed(4)}, width ${m.widthDb.toFixed(4)}`)
    expect(Math.abs(m.b0Db - 10)).toBeLessThan(0.01)
    expect(Math.abs(m.halfInputDb + 20)).toBeLessThan(0.1)
    expect(Math.abs(m.widthDb - width)).toBeLessThan(0.1)
  }
})

test("a curve that never falls below 50% of B0 throws 'no 50% point'", () => {
  const points: BoostPoint[] = [-60, -50, -40, -30, -20].map((x, i) => ({ inputDb: x, boostDb: 10 - 0.5 * i }))
  expect(() => boostMetrics(points)).toThrow(/no 50% point/)
})

test("boostAt interpolates inside the curve and returns undefined outside it", () => {
  const points: BoostPoint[] = [{ inputDb: 0, boostDb: 10 }, { inputDb: 10, boostDb: 0 }]
  expect(boostAt(points, 2.5)).toBeCloseTo(7.5, 12)
  expect(boostAt(points, -0.1)).toBeUndefined()
  expect(boostAt(points, 10.1)).toBeUndefined()
})

test("unordered or repeated inputs throw", () => {
  expect(() => boostMetrics([{ inputDb: 0, boostDb: 10 }, { inputDb: 0, boostDb: 5 }])).toThrow(/increasing/)
})
