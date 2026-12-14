import { describe, expect, test } from "bun:test"
import { nelderMead } from "../../lib/fit/nelder-mead.ts"

describe("nelderMead", () => {
  test("2-D Rosenbrock from (-1.2, 1) converges to (1, 1) within 2000 evaluations", async () => {
    const f = async (x: readonly number[]) => (1 - x[0]) ** 2 + 100 * (x[1] - x[0] ** 2) ** 2
    const r = await nelderMead(f, [-1.2, 1], {
      initialStep: [0.5, 0.5], maxEvaluations: 2000, tolerance: 1e-14,
      lower: [-10, -10], upper: [10, 10],
    })
    expect(r.evaluations).toBeLessThanOrEqual(2000)
    expect(r.x[0]).toBeCloseTo(1, 3)
    expect(r.x[1]).toBeCloseTo(1, 3)
    expect(r.converged).toBe(true)
  })

  test("a +Infinity region ranks worst and the interior minimum is still found", async () => {
    const f = async (x: readonly number[]) => (x[0] > 2 ? Infinity : (x[0] - 1.9) ** 2 + (x[1] - 1) ** 2)
    const r = await nelderMead(f, [0, 0], {
      initialStep: [1, 1], maxEvaluations: 2000, tolerance: 1e-12,
      lower: [-10, -10], upper: [10, 10],
    })
    expect(r.x[0]).toBeCloseTo(1.9, 3)
    expect(r.x[1]).toBeCloseTo(1, 3)
  })

  test("no evaluated point lies outside the bounds", async () => {
    const seen: (readonly number[])[] = []
    const f = async (x: readonly number[]) => {
      seen.push([...x])
      return (x[0] - 5) ** 2 + (x[1] + 5) ** 2
    }
    const lower = [-1, -2]
    const upper = [3, 4]
    const r = await nelderMead(f, [0, 0], { initialStep: [1, 1], maxEvaluations: 500, tolerance: 1e-12, lower, upper })
    expect(seen.length).toBe(r.evaluations)
    for (const p of seen) {
      for (let i = 0; i < 2; i++) {
        expect(p[i]).toBeGreaterThanOrEqual(lower[i])
        expect(p[i]).toBeLessThanOrEqual(upper[i])
      }
    }
    expect(r.x[0]).toBeCloseTo(3, 6)
    expect(r.x[1]).toBeCloseTo(-2, 6)
  })

  test("a start outside the bounds throws", async () => {
    await expect(nelderMead(async () => 0, [9], {
      initialStep: [1], maxEvaluations: 10, tolerance: 1e-9, lower: [0], upper: [1],
    })).rejects.toThrow(/outside/)
  })
})
