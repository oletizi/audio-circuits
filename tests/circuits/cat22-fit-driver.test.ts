import { afterAll, describe, expect, test } from "bun:test"
import { appendFileSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs"
import { tmpdir } from "node:os"
import { join } from "node:path"
import { hashFiles, readLog } from "../../tools/cat22-fit/log.ts"
import type { LogRecord, Manifest } from "../../tools/cat22-fit/log.ts"
import { isCandidateFailure, runStage } from "../../tools/cat22-fit/run.ts"
import type { Evaluate, Scored, StageSpec } from "../../tools/cat22-fit/run.ts"
import { bestRecord, commitAot, FET_GRID, rankGrid } from "../../tools/cat22-fit/select.ts"
import { shapeCheck } from "../../tools/cat22-fit/shape.ts"
import type { Cat35Measure } from "../../circuits/cat22/fit/objective.ts"
import { cat35Evaluator, decodeStageLog, fitManifest, modelFiles, STAGE_OPTIONS, stageAPoint } from "../../tools/cat22-fit/stage-config.ts"
import { CAT35_FIT_FIXTURE, CAT35_RUN } from "../../circuits/cat22/fit/cat35-harness.ts"
import { modelFileFet, STAND_IN_FET } from "../../circuits/cat22/fit/fet-candidate.ts"
import { deviceModel } from "../../lib/sim/models/index.ts"
import type { FetCandidate } from "../../circuits/cat22/fit/fet-candidate.ts"
import type { BandNumber } from "../../circuits/cat22/index.ts"
import { runTransient, validateTrace } from "../../lib/sim/transient.ts"

// The fit driver (tools/cat22-fit/), run against test-only evaluators (a quadratic bowl), so
// no circuit is simulated except the one deck that produces a real ngspice non-convergence.

const dir = mkdtempSync(join(tmpdir(), "cat22-fit-driver-"))
afterAll(() => rmSync(dir, { recursive: true, force: true }))
let serial = 0
const freshLog = (): string => join(dir, `log-${serial++}.jsonl`)

const FET: FetCandidate = { vto: -3, beta: 3e-4 }
const BOWL_CENTRE = [0.5, -0.25]

function bowl(x: readonly number[]): number {
  return x.reduce((s, v, i) => s + (v - BOWL_CENTRE[i]) ** 2, 0)
}

const feasibleBowl = (x: readonly number[]): Scored => ({ cost: bowl(x), violation: 0, feasible: true, measures: [] })

interface Counting { readonly evaluate: Evaluate; readonly keys: string[] }

function counting(score: (x: readonly number[]) => Scored, throwAt?: { readonly call: number; readonly error: Error }): Counting {
  const keys: string[] = []
  const evaluate: Evaluate = async (x) => {
    keys.push(JSON.stringify(x))
    if (throwAt !== undefined && keys.length === throwAt.call) throw throwAt.error
    return score(x)
  }
  return { evaluate, keys }
}

function manifest(files: Readonly<Record<string, string>>): Manifest {
  return { files, fixture: "test-bowl", engine: "none", run: { initialSeconds: 1 }, options: { test: true } }
}

const MANIFEST = manifest({ "bowl.ts": "0".repeat(64) })

function spec(logPath: string, evaluate: Evaluate, over: Partial<StageSpec> = {}): StageSpec {
  return {
    logPath, manifest: MANIFEST, stage: "a", band: 1,
    points: [{ fet: FET, x0: [2, 2] }],
    options: { initialStep: [Math.log(3), Math.log(3)], maxEvaluations: 60, tolerance: 1e-6, lower: [-10, -10], upper: [10, 10] },
    evaluate, warn: () => {},
    ...over,
  }
}

const lines = (path: string): readonly string[] => readFileSync(path, "utf-8").split("\n").filter((l) => l.length > 0)
const records = (path: string): readonly LogRecord[] => readLog(path, () => {}).records

describe("stage driver over a quadratic bowl", () => {
  test("stage a writes one log line per evaluation, after the manifest", async () => {
    const log = freshLog()
    const c = counting(feasibleBowl)
    const outcome = await runStage(spec(log, c.evaluate))
    expect(c.keys.length).toBeGreaterThan(10)
    expect(lines(log).length).toBe(c.keys.length + 1)
    expect(outcome.points[0]?.performed).toBe(c.keys.length)
    expect(records(log).every((r) => r.kind === "evaluated")).toBe(true)
  })

  test("killed after 20 evaluations and restarted: no logged key re-evaluated, same best as uninterrupted", async () => {
    const whole = await runStage(spec(freshLog(), counting(feasibleBowl).evaluate))
    const log = freshLog()
    const killed = counting(feasibleBowl, { call: 21, error: new Error("killed") })
    await expect(runStage(spec(log, killed.evaluate))).rejects.toThrow("killed")
    expect(records(log).length).toBe(20)
    const logged = new Set(records(log).map((r) => JSON.stringify(r.key.x)))
    const resumed = counting(feasibleBowl)
    const outcome = await runStage(spec(log, resumed.evaluate))
    expect(resumed.keys.some((k) => logged.has(k))).toBe(false)
    expect(outcome.points[0]?.replayed).toBe(20)
    expect(outcome.points[0]?.best.key.x).toEqual(whole.points[0]?.best.key.x ?? [])
    expect(new Set(records(log).map((r) => JSON.stringify(r.key.x))).size).toBe(records(log).length)
  })

  test("a candidate-failure throw is logged with its message and costs +Infinity", async () => {
    const log = freshLog()
    const message = "Cat. 35 band 1 gain at 0.002 V RMS: not settled at 4 s (maxSeconds 4): output AC RMS 1 then 2 V"
    const c = counting(feasibleBowl, { call: 2, error: new Error(message) })
    await runStage(spec(log, c.evaluate))
    const failed = records(log).filter((r) => r.kind === "candidate-failed")
    expect(failed.length).toBe(1)
    const f = failed[0]
    if (f === undefined || f.kind !== "candidate-failed") throw new Error("no candidate-failed record")
    expect(f.error).toBe(message)
    expect(f.cost).toBe(Infinity)
    expect(f.feasible).toBe(false)
  })

  test("any other throw stops the driver with no log line for that candidate", async () => {
    const log = freshLog()
    const c = counting(feasibleBowl, { call: 4, error: new Error("Node not present in simulation output: x") })
    await expect(runStage(spec(log, c.evaluate))).rejects.toThrow("Node not present")
    expect(records(log).length).toBe(3)
    expect(records(log).map((r) => JSON.stringify(r.key.x))).not.toContain(c.keys[3])
  })

  test("a manifest differing in one hashed file throws manifest mismatch naming that file", async () => {
    writeFileSync(join(dir, "a.ts"), "a")
    writeFileSync(join(dir, "b.ts"), "b")
    const log = freshLog()
    await runStage(spec(log, counting(feasibleBowl).evaluate, { manifest: manifest(hashFiles(["a.ts", "b.ts"], dir)) }))
    const before = lines(log).length
    writeFileSync(join(dir, "b.ts"), "b changed")
    const changed = manifest(hashFiles(["a.ts", "b.ts"], dir))
    const resumed = counting(feasibleBowl)
    const error = await runStage(spec(log, resumed.evaluate, { manifest: changed })).then(() => undefined, (e: unknown) => e)
    expect(String(error)).toMatch(/manifest mismatch.*files\.b\.ts/)
    expect(String(error)).not.toMatch(/files\.a\.ts/)
    expect(resumed.keys.length).toBe(0)
    expect(lines(log).length).toBe(before)
  })

  test("a last line cut mid-record is discarded with a warning, re-evaluated and logged once", async () => {
    const log = freshLog()
    const killed = counting(feasibleBowl, { call: 9, error: new Error("killed") })
    await expect(runStage(spec(log, killed.evaluate))).rejects.toThrow("killed")
    const all = lines(log)
    const last = all[all.length - 1] ?? ""
    const cutKey = JSON.stringify(records(log)[records(log).length - 1]?.key.x)
    writeFileSync(log, all.slice(0, -1).join("\n") + "\n" + last.slice(0, Math.floor(last.length / 2)))
    const warnings: string[] = []
    const resumed = counting(feasibleBowl)
    await runStage(spec(log, resumed.evaluate, { warn: (m) => warnings.push(m) }))
    expect(warnings.length).toBe(1)
    expect(warnings[0]).toMatch(/discard/i)
    expect(resumed.keys.filter((k) => k === cutKey).length).toBe(1)
    expect(records(log).filter((r) => JSON.stringify(r.key.x) === cutKey).length).toBe(1)
  })

  test("a malformed line before the last throws", () => {
    const log = freshLog()
    writeFileSync(log, "")
    appendFileSync(log, JSON.stringify({ kind: "manifest", manifest: MANIFEST }) + "\n{not json\n{}\n")
    expect(() => readLog(log, () => {})).toThrow(/malformed.*line 2/i)
  })

  test("the band's result is the feasible point even when an infeasible point costs less", async () => {
    const log = freshLog()
    // The bowl's minimum (x[0] = 0.5) is infeasible; x[0] >= 1.5 is feasible.
    const score = (x: readonly number[]): Scored => {
      const violation = Math.max(0, 1.5 - (x[0] ?? 0)) ** 2
      return { cost: bowl(x), violation, feasible: violation === 0, measures: [] }
    }
    const outcome = await runStage(spec(log, counting(score).evaluate))
    const best = outcome.points[0]?.best
    if (best === undefined) throw new Error("no best")
    expect(best.feasible).toBe(true)
    const cheapest = Math.min(...records(log).map((r) => r.cost))
    expect(cheapest).toBeLessThan(best.cost)
    expect(bestRecord(records(log))?.key.x).toEqual(best.key.x)
  })

  test("stage b runs every grid point as its own key space, from the same x0", async () => {
    const log = freshLog()
    const points = FET_GRID.slice(0, 2).map((g) => ({ fet: { vto: g.vto, beta: g.beta }, x0: [2, 2] }))
    const outcome = await runStage(spec(log, counting(feasibleBowl).evaluate, { stage: "b", points }))
    expect(outcome.points.length).toBe(2)
    expect(outcome.points[1]?.replayed).toBe(0)
    expect(outcome.points[1]?.best.key.fet).toEqual(points[1]?.fet ?? FET)
  })
})

describe("FET grid and selection", () => {
  test("the grid is VTO -1..-6 V x IDSS 1, 3, 5 mA, BETA = IDSS / VTO^2", () => {
    expect(FET_GRID.length).toBe(18)
    for (const g of FET_GRID) expect(g.beta).toBe(g.idss / (g.vto * g.vto))
    expect([...new Set(FET_GRID.map((g) => g.vto))]).toEqual([-1, -2, -3, -4, -5, -6])
    expect([...new Set(FET_GRID.map((g) => g.idss))]).toEqual([0.001, 0.003, 0.005])
  })

  test("grid points rank by feasible bands, then infeasible violation, then summed cost", () => {
    const [p, q, r] = FET_GRID
    if (p === undefined || q === undefined || r === undefined) throw new Error("grid too short")
    const f = (g: typeof p): FetCandidate => ({ vto: g.vto, beta: g.beta })
    const of = (band: BandNumber) => (g: typeof p, feasible: boolean, violation: number, cost: number): LogRecord => ({
      kind: "evaluated", key: { stage: "b", band, x: [0], fet: f(g) }, feasible, violation, cost, measures: [],
    })
    const [b1, b2, b3, b4] = [of(1), of(2), of(3), of(4)]
    // p: 4 feasible, cost 40. q: 4 feasible, cost 4. r: 3 feasible.
    const byBand = {
      1: [b1(p, true, 0, 10), b1(q, true, 0, 1), b1(r, true, 0, 0.1)],
      2: [b2(p, true, 0, 10), b2(q, true, 0, 1), b2(r, true, 0, 0.1)],
      3: [b3(p, true, 0, 10), b3(q, true, 0, 1), b3(r, false, 0.5, 0.1), b3(r, false, 0.2, 9)],
      4: [b4(p, true, 0, 10), b4(q, true, 0, 1), b4(r, true, 0, 0.1)],
    }
    const table = rankGrid(byBand, [p, q, r])
    expect(table.map((row) => row.point)).toEqual([q, p, r])
    expect(table[2]?.feasibleBands).toBe(3)
    expect(table[2]?.infeasibleViolation).toBe(0.2)
    expect(table[0]?.summedCost).toBe(4)
  })

  test("a grid point missing from a band's stage-b log throws", () => {
    const [p] = FET_GRID
    if (p === undefined) throw new Error("grid empty")
    expect(() => rankGrid({ 1: [], 2: [], 3: [], 4: [] }, [p])).toThrow(/band 1.*no stage-b record/)
  })
})

describe("commit step", () => {
  test("rounds to 3 significant figures", () => {
    expect(commitAot(1, [Math.log(12345), Math.log(1000), Math.log(5e5), Math.log(271828), Math.log(150)]))
      .toEqual({ R101: 12300, R102: 1000, R111: 500000, R112: 272000, R117: 150 })
  })

  test("a result on a bound throws, naming the designator", () => {
    expect(() => commitAot(2, [Math.log(1e5), Math.log(1e7), Math.log(1e4), Math.log(1e4), Math.log(1e4)])).toThrow(/R202/)
    expect(() => commitAot(3, [Math.log(100), Math.log(1e5), Math.log(1e4), Math.log(1e4), Math.log(1e4)])).toThrow(/R301/)
  })
})

describe("the real stage configuration", () => {
  test("stage a starts at CAT35_STAGE_A_START with the 2N5457 stand-in FET, not the fitted one", () => {
    const p = stageAPoint(2)
    const spf321 = deviceModel("SPF321").spice
    expect(p.fet).toEqual(STAND_IN_FET)
    expect(p.fet).toEqual({ vto: Number(/VTO=(\S+)/.exec(spf321)?.[1]), beta: Number(/BETA=(\S+)/.exec(spf321)?.[1]) })
    expect(p.fet).not.toEqual(modelFileFet())
    expect(p.x0).toEqual([Math.log(1e5), Math.log(1e5), Math.log(1e4), Math.log(1e4), Math.log(1e4)])
    expect(STAGE_OPTIONS.a.maxEvaluations).toBe(300)
    expect(STAGE_OPTIONS.b.maxEvaluations).toBe(100)
    expect(STAGE_OPTIONS.c.maxEvaluations).toBe(300)
    expect(STAGE_OPTIONS.a.initialStep).toEqual(new Array(5).fill(Math.log(3)))
    expect(STAGE_OPTIONS.a.tolerance).toBe(1e-3)
    expect(STAGE_OPTIONS.a.lower).toEqual(new Array(5).fill(Math.log(100)))
    expect(STAGE_OPTIONS.a.upper).toEqual(new Array(5).fill(Math.log(1e7)))
  })

  test("the manifest hashes the brief's files, every .spice model of the deck, the fixture and CAT35_RUN", () => {
    const m = fitManifest("a", 1, [stageAPoint(1)])
    for (const f of ["circuits/cat22/fit/cat35.ts", "circuits/cat22/fit/objective.ts", "circuits/cat22/fit/cat35-harness.ts",
      "circuits/cat22/fit/fet-candidate.ts", "lib/fit/nelder-mead.ts", "lib/sim/models/SPF321_SHUNT.spice",
      "circuits/cat22/sheet/compressors.ts"]) {
      expect(m.files[f]).toMatch(/^[0-9a-f]{64}$/)
    }
    expect(modelFiles(1)).toEqual(["2N4058", "BC168", "BC169", "1N914", "SFD108", "SPF321", "SPF321_SHUNT"]
      .map((n) => `lib/sim/models/${n}.spice`).sort())
    expect(m.fixture).toBe(CAT35_FIT_FIXTURE)
    expect(m.run).toEqual({ ...CAT35_RUN })
  })

  test("a stage log's band and points decode from its manifest", async () => {
    const log = freshLog()
    const points = [{ fet: FET, x0: [Math.log(12345.678), 5, 6, 7, 8] }]
    await runStage({ ...spec(log, counting(feasibleBowl).evaluate), band: 3, points,
      manifest: fitManifest("b", 3, points), options: { ...STAGE_OPTIONS.b, maxEvaluations: 6 } })
    const decoded = decodeStageLog(readLog(log, () => {}), log)
    expect(decoded.band).toBe(3)
    expect(decoded.points).toEqual(points)
  })

  test("one real candidate (band 3, stage-a start): three measures, finite cost", async () => {
    const p = stageAPoint(3)
    const s = await cat35Evaluator(3)(p.x0, p.fet)
    expect(s.measures.map((m) => m.condition)).toEqual(["gain", "law1", "law2"])
    expect(Number.isFinite(s.cost)).toBe(true)
    expect(s.cost).toBeGreaterThan(0)
  }, 60_000)
})

describe("shape check (G1, G3)", () => {
  const m = (condition: "gain" | "law1" | "law2", inputRms: number, outputAcRms: number, controlDc: number): Cat35Measure =>
    ({ band: 1, condition, inputRms, outputAcRms, outputDc: 7, controlDc })

  test("a compressing law with a rising control line passes", () => {
    const s = shapeCheck([m("gain", 0.002, 0.017, 3.1), m("law1", 0.01, 0.06, 3.5), m("law2", 0.05, 0.072, 3.7)])
    expect(s).toMatchObject({ outputRises: true, incrementalGainFalls: true, controlRises: true, passes: true })
  })

  test("an output that falls from Law 1 to Law 2 fails G1; a falling control line fails G3", () => {
    expect(shapeCheck([m("gain", 0.002, 0.018, 3.1), m("law1", 0.01, 0.0694, 3.5), m("law2", 0.05, 0.0638, 3.6)]).g1).toBe(false)
    expect(shapeCheck([m("gain", 0.002, 0.017, 3.1), m("law1", 0.01, 0.06, 3.5), m("law2", 0.05, 0.072, 3.4)]).g3).toBe(false)
  })

  test("incremental gain that rises with level fails G1", () => {
    const s = shapeCheck([m("gain", 0.002, 0.017, 3.1), m("law1", 0.01, 0.02, 3.5), m("law2", 0.05, 0.072, 3.7)])
    expect(s.outputRises).toBe(true)
    expect(s.incrementalGainFalls).toBe(false)
    expect(s.g1).toBe(false)
  })
})

describe("candidate-failure classes (ruling R7)", () => {
  test("ngspice non-convergence (Timestep too small) from a real run is a candidate failure", async () => {
    const settings = { stepSeconds: 1e-6, stopSeconds: 1e-3, saveFromSeconds: 0, maxStepSeconds: 1e-6 }
    const deck = "stiff\n.options reltol=1e-12 abstol=1e-30 vntol=1e-15 itl4=2 itl1=2 itl2=2\n" +
      "V1 a 0 PULSE(0 1e6 0 1e-15 1e-15 1e-6 2e-6)\nD1 a b dm\nD2 b 0 dm\nR1 b 0 1e-9\n" +
      ".model dm D(IS=1e-30 N=0.1)\n.tran 1u 1m 0 1u\n.end\n"
    const error = await runTransient({ netlist: deck, nodes: ["a"], settings }).then(() => undefined, (e: unknown) => e)
    expect(error).toBeInstanceOf(Error)
    expect(String(error)).toMatch(/Timestep too small/)
    expect(isCandidateFailure(error)).toBe(true)
  })

  test("operating-point stepping failures are candidate failures", () => {
    expect(isCandidateFailure(new Error("Simulation error: Warning: Dynamic gmin stepping failed; Warning: source stepping failed. Full unfiltered engine output: []"))).toBe(true)
    expect(isCandidateFailure(new Error("Simulation error: Error: Transient op failed, timestep too small. Full unfiltered engine output: []"))).toBe(true)
  })

  test("a validateTrace rejection is a candidate failure", () => {
    const settings = { stepSeconds: 1e-3, stopSeconds: 1, saveFromSeconds: 0, maxStepSeconds: 1e-3 }
    const caught = ((): unknown => {
      try { validateTrace({ node: "out", time: [0, 0.5], volts: [0, 1] }, settings) } catch (e) { return e }
      return undefined
    })()
    expect(caught).toBeInstanceOf(Error)
    expect(isCandidateFailure(caught)).toBe(true)
  })

  test("a \"not settled\" throw from cat35-measure is a candidate failure", () => {
    expect(isCandidateFailure(new Error("Cat. 35 band 3 law2 at 0.05 V RMS: not settled at 4 s (maxSeconds 4): output AC RMS 0.07 then 0.071 V"))).toBe(true)
  })

  test("anything else is not: a bare singular matrix, a missing node, an unrelated error, a non-Error", () => {
    expect(isCandidateFailure(new Error("Simulation error: Warning: singular matrix:  check node a. Full unfiltered engine output: []"))).toBe(false)
    expect(isCandidateFailure(new Error("Node not present in simulation output: out"))).toBe(false)
    expect(isCandidateFailure(new Error("Timestep too small"))).toBe(false) // not from runTransient
    expect(isCandidateFailure(new Error("not settled"))).toBe(false) // not cat35-measure's message
    expect(isCandidateFailure("Trace out: run ended early")).toBe(false)
  })
})
