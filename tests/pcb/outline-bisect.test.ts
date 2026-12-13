/**
 * THE OUTLINE SEARCH'S PROBE ORDER (owner decision G340; CR-BENCH-OUTLINE-SEARCH): largest first, then halve. The order
 * is a pure function of the candidate count and the verdicts so far, so it is tested over the whole space of monotone
 * outcomes for the real 52-candidate list (150..405 mm in 5 mm steps).
 */
import { describe, expect, test } from "bun:test"
import { nextProbe, type Probe, type SizeVerdict } from "../../tools/pcb/outline-bisect.ts"

const COUNT = 52

/** Plays the search against a monotone truth: index >= threshold passes. threshold === COUNT means even the largest fails. */
function play(count: number, threshold: number, verdicts: Map<number, SizeVerdict> = new Map()): { readonly probes: number[]; readonly end: Probe } {
  const probes: number[] = []
  for (;;) {
    const step = nextProbe(count, verdicts)
    if (step.kind !== "probe") return { probes, end: step }
    probes.push(step.index)
    verdicts.set(step.index, step.index >= threshold ? "pass" : "fail")
  }
}

describe("nextProbe", () => {
  test("the first probe is the largest candidate", () => {
    expect(nextProbe(COUNT, new Map())).toEqual({ kind: "probe", index: COUNT - 1 })
  })

  test("the largest failing stops the search, naming that no size is for want of room", () => {
    expect(play(COUNT, COUNT)).toEqual({ probes: [COUNT - 1], end: { kind: "largest-fails" } })
  })

  test("for every true threshold the probe order finds exactly it, never repeats, and stays within 1 + ceil(log2(52)) probes", () => {
    const bound = 1 + Math.ceil(Math.log2(COUNT))
    for (let threshold = 0; threshold < COUNT; threshold++) {
      const { probes, end } = play(COUNT, threshold)
      expect(end).toEqual({ kind: "done", answer: threshold })
      expect(new Set(probes).size).toBe(probes.length)
      expect(probes.length).toBeLessThanOrEqual(bound)
      expect(probes.every((p) => p >= 0 && p < COUNT)).toBe(true)
    }
  })

  test("the exact probe sequence for a threshold of 280 mm (index 26) is 405, 275, 340, 305, 290, 280, worked by hand", () => {
    const widths = (indexes: readonly number[]): number[] => indexes.map((i) => 150 + 5 * i)
    expect(widths(play(COUNT, 26).probes)).toEqual([405, 275, 340, 305, 290, 280])
  })

  test("a resumed verdict map continues the same sequence", () => {
    for (let threshold = 0; threshold < COUNT; threshold++) {
      const whole = play(COUNT, threshold).probes
      for (let cut = 0; cut <= whole.length; cut++) {
        const resumed = new Map<number, SizeVerdict>()
        for (const p of whole.slice(0, cut)) resumed.set(p, p >= threshold ? "pass" : "fail")
        expect([...whole.slice(0, cut), ...play(COUNT, threshold, resumed).probes]).toEqual(whole)
      }
    }
  })

  test("a single candidate: pass is the answer, fail is largest-fails", () => {
    expect(play(1, 0)).toEqual({ probes: [0], end: { kind: "done", answer: 0 } })
    expect(play(1, 1)).toEqual({ probes: [0], end: { kind: "largest-fails" } })
  })

  test("refusals name what is wrong: no candidates, an index outside the list, a verdict that contradicts monotone order", () => {
    expect(() => nextProbe(0, new Map())).toThrow(/no candidate/)
    expect(() => nextProbe(COUNT, new Map<number, SizeVerdict>([[COUNT, "pass"]]))).toThrow(/outside/)
    expect(() => nextProbe(COUNT, new Map<number, SizeVerdict>([[51, "pass"], [10, "pass"], [20, "fail"]]))).toThrow(/not monotone/)
  })
})
