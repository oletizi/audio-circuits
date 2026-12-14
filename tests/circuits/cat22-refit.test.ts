// The refit selection (tools/cat22-fit/refit.ts): selectRefit's choice, loadRefitPool's strict
// checks of a band's three refinement logs, the selection artifact and --publish. The logs are
// synthetic, written to a temp directory with appendRecord; no simulation runs.
import { afterAll, beforeAll, describe, expect, test } from "bun:test"
import { createHash } from "node:crypto"
import { mkdirSync, mkdtempSync, readFileSync, rmSync, truncateSync, writeFileSync } from "node:fs"
import { tmpdir } from "node:os"
import { join } from "node:path"
import type { Cat35Measure } from "../../circuits/cat22/fit/objective.ts"
import type { BandNumber } from "../../circuits/cat22/index.ts"
import { refineFet, REFINE_STARTS } from "../../tools/cat22-fit/evidence.ts"
import type { RefineStart } from "../../tools/cat22-fit/evidence.ts"
import { appendRecord, keyString } from "../../tools/cat22-fit/log.ts"
import type { LogRecord, Manifest } from "../../tools/cat22-fit/log.ts"
import { logName, loadRefitPool, REFIT_IDSS_MA, selectAll, selectRefit } from "../../tools/cat22-fit/refit.ts"
import { reproduceAhead, selectAllPass, selectRefitPass } from "../../tools/cat22-fit/refit-pass.ts"
import type { ShippedEvaluator } from "../../tools/cat22-fit/refit-pass.ts"
import { acMarginMv } from "../../tools/cat22-fit/refit-margin.ts"
import type { RefitSelection } from "../../tools/cat22-fit/refit-artifact.ts"
import { publishRefit } from "../../tools/cat22-fit/refit-publish.ts"
import { STAGE_OPTIONS, evidenceManifest } from "../../tools/cat22-fit/stage-config.ts"

const FET = refineFet(REFIT_IDSS_MA)
const BAND: BandNumber = 2
const ALL_BANDS: readonly BandNumber[] = [1, 2, 3, 4]
const sha = (path: string): string => createHash("sha256").update(readFileSync(path)).digest("hex")

const MEASURES: readonly Cat35Measure[] = [
  { band: BAND, condition: "gain", inputRms: 0.01, outputAcRms: 0.01, outputDc: 0, controlDc: 0.1 },
  { band: BAND, condition: "law1", inputRms: 0.1, outputAcRms: 0.05, outputDc: 0, controlDc: 0.2 },
  { band: BAND, condition: "law2", inputRms: 1, outputAcRms: 0.2, outputDc: 0, controlDc: 0.3 },
]

function record(x: readonly number[], cost: number, feasible: boolean, violation = feasible ? 0 : 1, stage: "r" | "c" = "r", band: BandNumber = BAND): LogRecord {
  return { kind: "evaluated", key: { stage, band, x, fet: FET }, cost, violation, feasible, measures: MEASURES.map((m) => ({ ...m, band })) }
}

const interior = (a: number): readonly number[] => [a, 8, 9, 10, 11]
const nearLow = (): readonly number[] => [Math.log(100) + 0.001, 8, 9, 10, 11] // within 1% of the 100 ohm bound

function options(start: RefineStart, x0: readonly number[], band: BandNumber = BAND): Record<string, unknown> {
  const c = STAGE_OPTIONS.c
  return {
    kind: "refine", band, idssMa: REFIT_IDSS_MA, start, fet: { vto: FET.vto, beta: FET.beta }, x0: [...x0],
    initialStep: [...c.initialStep], maxEvaluations: c.maxEvaluations, tolerance: c.tolerance, lower: [...c.lower], upper: [...c.upper],
  }
}

let root: string
const manifests = new Map<BandNumber, Manifest>()
const manifestFor = (band: BandNumber): Manifest => {
  const cached = manifests.get(band) ?? evidenceManifest(band, null)
  manifests.set(band, cached)
  return cached
}
beforeAll(() => {
  root = mkdtempSync(join(tmpdir(), "cat22-refit-"))
})
afterAll(() => rmSync(root, { recursive: true, force: true }))

let counter = 0
function fresh(): string {
  const dir = join(root, `case${counter++}`)
  mkdirSync(dir)
  return dir
}

interface WriteOptions {
  readonly manifest?: Manifest
  readonly done?: Record<string, unknown> | false
  readonly options?: Record<string, unknown>
}

// Writes one start's log and done record; the done record agrees with the log unless overridden.
function writeStart(dir: string, start: RefineStart, records: readonly LogRecord[], o: WriteOptions = {}, band: BandNumber = BAND): string {
  const path = join(dir, logName(band, start))
  const base = o.manifest ?? manifestFor(band)
  const manifest: Manifest = { ...base, options: JSON.parse(JSON.stringify(o.options ?? options(start, interior(7), band))) }
  writeFileSync(path, JSON.stringify({ kind: "manifest", manifest }) + "\n")
  for (const r of records) appendRecord(path, r)
  const best = [...records].sort((a, b) => (a.feasible !== b.feasible ? (a.feasible ? -1 : 1) : a.violation !== b.violation ? a.violation - b.violation : a.cost - b.cost))[0]
  if (best === undefined) throw new Error("no records")
  if (o.done !== false) {
    const done = {
      band, idssMa: REFIT_IDSS_MA, start, converged: true, evaluations: records.length + 5,
      best: { x: best.key.x, violation: best.violation, feasible: best.feasible, cost: best.cost }, ...o.done,
    }
    writeFileSync(`${path}.done.json`, JSON.stringify(done))
  }
  return path
}

function writeAll(dir: string, perStart: Readonly<Record<RefineStart, readonly LogRecord[]>>, band: BandNumber = BAND): void {
  for (const s of REFINE_STARTS) writeStart(dir, s, perStart[s].map((r) => ({ ...r, key: { ...r.key, band } })), {}, band)
}

const GOOD: Readonly<Record<RefineStart, readonly LogRecord[]>> = {
  S1: [record(interior(5), 3, true), record(interior(5.5), 2.5, true)],
  S2: [record(interior(6), 2, true), record(interior(6.5), 1, false)],
  S3: [record(interior(7), 4, true)],
}

describe("selectRefit", () => {
  test("a feasible record beats a lower-cost infeasible one", () => {
    const pick = selectRefit({ S1: [record(interior(5), 0.1, false)], S2: [record(interior(6), 9, true)], S3: [] }, BAND)
    expect(pick.start).toBe("S2")
    expect(pick.chosen.feasible).toBe(true)
  })

  test("among feasible records the lowest cost wins, whichever start produced it", () => {
    const pick = selectRefit({ S1: [record(interior(5), 3, true)], S2: [record(interior(6), 2, true)], S3: [record(interior(7), 1.5, true)] }, BAND)
    expect(pick.start).toBe("S3")
    expect(pick.chosen.cost).toBe(1.5)
    expect(pick.skipped).toEqual([])
  })

  test("a best record within 1% of a bound is skipped, naming its start", () => {
    const pick = selectRefit({ S1: [record(interior(5), 3, true)], S2: [record(nearLow(), 1, true)], S3: [record(interior(7), 2, true)] }, BAND)
    expect(pick.start).toBe("S3")
    expect(pick.skipped).toHaveLength(1)
    expect(pick.skipped[0]?.start).toBe("S2")
    expect(pick.skipped[0]?.reason).toContain("within 1% of a bound")
  })

  test("throws when every record is at a bound", () => {
    expect(() => selectRefit({ S1: [record(nearLow(), 1, true)], S2: [], S3: [] }, BAND)).toThrow(/no record is strictly inside/)
  })
})

// Measures at the printed ranges' centres, each moved by an offset in V (negative: toward the low end).
function marginRecord(x: readonly number[], cost: number, offsets: readonly [number, number, number], feasible = true): LogRecord {
  const centres = [0.017, 0.06, 0.072] as const
  const conditions = ["gain", "law1", "law2"] as const
  const measures = conditions.map((condition, i): Cat35Measure => ({ band: BAND, condition, inputRms: 0.01, outputAcRms: (centres[i] ?? 0) + (offsets[i] ?? 0), outputDc: 0, controlDc: 3 }))
  return { kind: "evaluated", key: { stage: "r", band: BAND, x, fet: FET }, cost, violation: feasible ? 0 : 1, feasible, measures }
}

describe("the margin rule", () => {
  test("acMarginMv is the smallest distance to a range end over the three conditions, in mV", () => {
    expect(acMarginMv(marginRecord(interior(5), 1, [0, 0, 0]).measures)).toBeCloseTo(1, 9) // gain is 1 mV from either end
    expect(acMarginMv(marginRecord(interior(5), 1, [0.0004, 0, 0]).measures)).toBeCloseTo(0.6, 9)
    expect(acMarginMv(marginRecord(interior(5), 1, [0, 0, 0.0052]).measures)).toBeCloseTo(-0.2, 9) // law2 0.2 mV above its high end
  })

  test("a feasible candidate with a larger margin beats a lower-cost one", () => {
    const wide = marginRecord(interior(5), 9, [0, 0, 0])
    const narrow = marginRecord(interior(6), 1, [0.0008, 0, 0])
    const pick = selectRefit({ S1: [narrow], S2: [wide], S3: [] }, BAND, "margin")
    expect(pick.chosen).toBe(wide)
    expect(pick.start).toBe("S2")
    expect(selectRefit({ S1: [narrow], S2: [wide], S3: [] }, BAND).chosen).toBe(narrow)
  })

  test("a candidate that is not feasible is not considered, however large its margin", () => {
    const infeasible = marginRecord(interior(5), 1, [0, 0, 0], false)
    const narrow = marginRecord(interior(6), 9, [0.0008, 0, 0])
    expect(selectRefit({ S1: [infeasible], S2: [narrow], S3: [] }, BAND, "margin").chosen).toBe(narrow)
  })

  test("a candidate whose rounded values fail assertInterior is skipped, naming its start", () => {
    const edge = marginRecord(nearLow(), 1, [0, 0, 0])
    const ok = marginRecord(interior(6), 9, [0.0008, 0, 0])
    const pick = selectRefit({ S1: [edge], S2: [ok], S3: [] }, BAND, "margin")
    expect(pick.chosen).toBe(ok)
    expect(pick.skipped[0]?.start).toBe("S1")
    expect(pick.skipped[0]?.reason).toContain("within 1% of a bound")
  })

  test("equal margins are broken by compareCandidates (lower cost)", () => {
    const dear = marginRecord(interior(5), 5, [0, 0, 0])
    const cheap = marginRecord(interior(6), 2, [0, 0, 0])
    expect(selectRefit({ S1: [dear], S2: [cheap], S3: [] }, BAND, "margin").chosen).toBe(cheap)
  })

  test("throws when no feasible candidate is interior", () => {
    expect(() => selectRefit({ S1: [marginRecord(interior(5), 1, [0, 0, 0], false)], S2: [], S3: [] }, BAND, "margin")).toThrow(/no feasible record/)
  })
})

// An injected evaluator of the shipped form: AC and DC at the three conditions, by a lookup on
// the first rounded value (interior(a) puts exp(a) there), so no simulation runs.
function evaluator(passFirstValues: readonly number[], calls: number[] = []): ShippedEvaluator {
  return async (band, values) => {
    const first = Object.values(values)[0] ?? NaN
    calls.push(first)
    const ok = passFirstValues.includes(first)
    return [["gain", 0.017], ["law1", 0.06], ["law2", ok ? 0.072 : 0.0775]].map(([condition, ac]): Cat35Measure => ({
      band, condition: condition === "gain" || condition === "law1" || condition === "law2" ? condition : "gain",
      inputRms: 0.01, outputAcRms: Number(ac), outputDc: 7.5, controlDc: 3,
    }))
  }
}
const firstValue = (a: number): number => Number(Math.exp(a).toPrecision(3))

describe("the margin-pass rule", () => {
  const pool = {
    S1: [marginRecord(interior(5), 1, [0, 0, 0])], // rank 1
    S2: [marginRecord(interior(6), 1, [0.0004, 0, 0])], // rank 2
    S3: [marginRecord(interior(7), 1, [0.0008, 0, 0]), marginRecord(nearLow(), 1, [0.0001, 0, 0])], // rank 3, and an edge value
  }

  test("returns the first candidate in margin order whose shipped form passes, recording each one tried", async () => {
    const calls: number[] = []
    const { pick, tried } = await selectRefitPass(pool, BAND, evaluator([firstValue(7)], calls))
    expect(pick.start).toBe("S3")
    expect(calls).toEqual([firstValue(5), firstValue(6), firstValue(7)])
    expect(tried.map((t) => [t.rank, t.start, t.pass])).toEqual([[1, "S1", false], [2, "S2", false], [3, "S3", true]])
    expect(tried[0]?.marginMv).toBeCloseTo(1, 9)
    expect(tried[0]?.conditions.map((c) => [c.condition, c.pass])).toEqual([["gain", true], ["law1", true], ["law2", false]])
    expect(tried[2]?.conditions[2]?.outputAcRms).toBeCloseTo(0.072, 9)
    expect(pick.skipped.map((k) => k.start)).toEqual(["S3"]) // the edge value, skipped by assertInterior
  })

  test("a candidate at rank 1 that passes is chosen without trying the rest, and an interior skip is recorded", async () => {
    const calls: number[] = []
    const edgeFirst = { S1: [marginRecord(nearLow(), 1, [0, 0, 0])], S2: [marginRecord(interior(6), 1, [0.0004, 0, 0])], S3: [] }
    const { pick, tried } = await selectRefitPass(edgeFirst, BAND, evaluator([firstValue(6)], calls))
    expect(pick.start).toBe("S2")
    expect(pick.skipped[0]?.start).toBe("S1")
    expect(tried).toHaveLength(1)
    expect(calls).toEqual([firstValue(6)])
  })

  test("throws, naming the band, when no candidate passes when rounded", async () => {
    const attempt = selectRefitPass(pool, BAND, evaluator([]))
    await expect(attempt).rejects.toThrow(/band 2: no candidate passes when rounded/)
  })

  test("selectAllPass records the rule, both commits and the tried list per band, and keeps the digest anchor", async () => {
    const dir = fresh()
    for (const band of ALL_BANDS) writeAll(dir, { S1: pool.S1, S2: pool.S2, S3: [pool.S3[0] ?? marginRecord(interior(7), 1, [0, 0, 0])] }, band)
    const anchor = selectAll(dir)
    const sel = await selectAllPass(dir, { anchor, digestCommit: "8c6729ce", previousCommit: "3dc17cdb", dcRecordCommit: "3dc17cdb" }, evaluator([firstValue(6)]))
    expect(sel.rule).toBe("margin-pass")
    expect(sel.previousCommit).toBe("3dc17cdb")
    expect(sel.digestCommit).toBe("8c6729ce")
    expect(sel.dcRecordCommit).toBe("3dc17cdb")
    expect(sel.note).toContain("CAT35_FITTED_DC of 3dc17cdb")
    expect(sel.bands["3"]?.tried?.map((t) => t.pass)).toEqual([false, true])
    expect(sel.bands["3"]?.chosen.start).toBe("S2")
    // under a regenerated record the ranks ahead are measured again; the pick is not changed
    const again = await reproduceAhead(sel, evaluator([firstValue(5), firstValue(6)]))
    expect(again.bands["3"]?.chosen.start).toBe("S2")
    expect(again.bands["3"]?.reproducedAtRegeneratedRecord?.ahead.map((t) => [t.rank, t.pass])).toEqual([[1, true]])
    expect(again.bands["3"]?.reproducedAtRegeneratedRecord?.stillFailing).toBe(false)
    const same = await reproduceAhead(sel, evaluator([firstValue(6)]))
    expect(same.bands["3"]?.reproducedAtRegeneratedRecord?.stillFailing).toBe(true)
    writeStart(dir, "S3", [marginRecord(interior(7), 1, [0.0006, 0, 0])])
    await expect(selectAllPass(dir, { anchor, digestCommit: "8c6729ce", previousCommit: "3dc17cdb", dcRecordCommit: "3dc17cdb" }, evaluator([firstValue(5)]))).rejects.toThrow(/log digest mismatch/)
  })
})

describe("loadRefitPool", () => {
  test("reads three consistent logs", () => {
    const dir = fresh()
    writeAll(dir, GOOD)
    const pool = loadRefitPool(dir, BAND)
    expect(pool.S1).toHaveLength(2)
    expect(pool.S2).toHaveLength(2)
    expect(pool.S3).toHaveLength(1)
  })

  test("a missing .done.json throws, naming the log", () => {
    const dir = fresh()
    writeAll(dir, GOOD)
    rmSync(join(dir, `${logName(BAND, "S2")}.done.json`))
    expect(() => loadRefitPool(dir, BAND)).toThrow(/no \.done\.json/)
    expect(() => loadRefitPool(dir, BAND)).toThrow(logName(BAND, "S2"))
  })

  test("one differing file hash is a manifest mismatch naming the file", () => {
    const dir = fresh()
    writeAll(dir, GOOD)
    const [file] = Object.keys(manifestFor(BAND).files)
    if (file === undefined) throw new Error("no manifest files")
    writeStart(dir, "S3", GOOD.S3, { manifest: { ...manifestFor(BAND), files: { ...manifestFor(BAND).files, [file]: "0".repeat(64) } } })
    expect(() => loadRefitPool(dir, BAND)).toThrow(/manifest mismatch/)
    expect(() => loadRefitPool(dir, BAND)).toThrow(file)
  })

  test("a manifest option other than the refinement's is a manifest mismatch naming the field", () => {
    const dir = fresh()
    writeAll(dir, GOOD)
    writeStart(dir, "S1", GOOD.S1, { options: { ...options("S1", interior(7)), idssMa: 2 } })
    expect(() => loadRefitPool(dir, BAND)).toThrow(/manifest mismatch in options\.idssMa/)
  })

  test("a completed log whose last line is cut throws malformed line and the file is unchanged", () => {
    const dir = fresh()
    writeAll(dir, GOOD)
    const path = join(dir, logName(BAND, "S1"))
    truncateSync(path, readFileSync(path).length - 20)
    const before = sha(path)
    expect(() => loadRefitPool(dir, BAND)).toThrow(/malformed line/)
    expect(() => loadRefitPool(dir, BAND)).toThrow(logName(BAND, "S1"))
    expect(sha(path)).toBe(before)
  })

  test("a done record whose best.x differs from the log's best throws", () => {
    const dir = fresh()
    writeAll(dir, GOOD)
    writeStart(dir, "S2", GOOD.S2, { done: { best: { x: interior(1), violation: 0, feasible: true, cost: 2 } } })
    expect(() => loadRefitPool(dir, BAND)).toThrow(/done record disagrees with the log/)
  })

  test("a done record counting fewer evaluations than the log holds throws", () => {
    const dir = fresh()
    writeAll(dir, GOOD)
    writeStart(dir, "S1", GOOD.S1, { done: { evaluations: 1 } })
    expect(() => loadRefitPool(dir, BAND)).toThrow(/done record disagrees with the log/)
  })

  test("a record with another band, FET or stage than its log's throws, naming the line", () => {
    for (const bad of [record(interior(5), 1, true, 0, "c"), record(interior(5), 1, true, 0, "r", 3), { ...record(interior(5), 1, true), key: { stage: "r" as const, band: BAND, x: interior(5), fet: { vto: -3, beta: 0.001 } } }]) {
      const dir = fresh()
      writeAll(dir, GOOD)
      writeStart(dir, "S1", [GOOD.S1[0] ?? bad, bad])
      expect(() => loadRefitPool(dir, BAND)).toThrow(/foreign record at line 3/)
    }
  })
})

describe("the selection artifact and --publish", () => {
  const previousResult = { fet: { chosen: { vto: -1 } }, bands: { "1": { x: [1] } }, stages: { a: {} }, grid: [1], convergence: { stages: {} } }

  function dirWithAllBands(dir: string): string {
    for (const band of ALL_BANDS) writeAll(dir, GOOD, band)
    return dir
  }

  function writeSelection(dir: string): string {
    dirWithAllBands(dir)
    const path = join(dir, "selection.json")
    writeFileSync(path, JSON.stringify(selectAll(dir)))
    return path
  }

  test("each log's sha256 and the chosen keyString are recorded", () => {
    const dir = fresh()
    const selection = selectAll(dirWithAllBands(dir))
    const b2 = selection.bands["2"]
    if (b2 === undefined) throw new Error("no band 2")
    expect(b2.chosen.keyString).toBe(keyString(GOOD.S2[0]?.key ?? record([], 0, true).key).replace(/"r",\d/, '"r",2'))
    expect(b2.chosen.start).toBe("S2")
    for (const s of REFINE_STARTS) {
      expect(b2.starts[s].file).toBe(logName(2, s))
      expect(b2.starts[s].sha256).toBe(sha(join(dir, logName(2, s))))
      expect(b2.starts[s].x0).toEqual(interior(7))
      expect(b2.starts[s].converged).toBe(true)
    }
  })

  test("a band without its logs makes --select throw", () => {
    const dir = fresh()
    writeAll(dir, GOOD)
    expect(() => selectAll(dir)).toThrow(/no such log/)
  })

  test("publish writes the result from the selection and previous result; it throws without a band or over a refit", () => {
    const dir = fresh()
    const selPath = writeSelection(dir)
    const prev = join(dir, "previous.json")
    writeFileSync(prev, JSON.stringify(previousResult))
    const out = join(dir, "out.json")
    const full: { bands: Record<string, unknown> } = JSON.parse(readFileSync(selPath, "utf-8"))
    const { "4": _dropped, ...rest } = full.bands
    const partial = join(dir, "partial.json")
    writeFileSync(partial, JSON.stringify({ ...full, bands: rest }))
    expect(() => publishRefit(partial, prev, out)).toThrow(/lacks band 4/)
    publishRefit(selPath, prev, out)
    const written: unknown = JSON.parse(readFileSync(out, "utf-8"))
    expect(written).toMatchObject({ fet: { chosen: { vto: -3, idss: 0.0015 } }, originalFit: previousResult, refit: { bands: { "2": { chosenStart: "S2" } } } })
    expect(() => publishRefit(selPath, out, join(dir, "again.json"))).toThrow(/already carries a refit field/)
  })
})

describe("re-selection against the previous artifact (rule margin)", () => {
  const MARGIN_GOOD: Readonly<Record<RefineStart, readonly LogRecord[]>> = {
    S1: [marginRecord(interior(5), 1, [0.0008, 0, 0])],
    S2: [marginRecord(interior(6), 9, [0, 0, 0])],
    S3: [marginRecord(interior(7), 4, [0.0004, 0, 0])],
  }

  function anchored(dir: string): RefitSelection {
    for (const band of ALL_BANDS) writeAll(dir, MARGIN_GOOD, band)
    return selectAll(dir)
  }

  const bandAt = (k: string): BandNumber => {
    const b = ALL_BANDS.find((n) => String(n) === k)
    if (b === undefined) throw new Error(`band ${k}`)
    return b
  }

  function withDigests(previous: RefitSelection, dir: string): RefitSelection {
    const bands = Object.fromEntries(Object.entries(previous.bands).map(([k, b]) => [k, {
      ...b, starts: {
        S1: { ...b.starts.S1, sha256: sha(join(dir, logName(bandAt(k), "S1"))) },
        S2: { ...b.starts.S2, sha256: sha(join(dir, logName(bandAt(k), "S2"))) },
        S3: { ...b.starts.S3, sha256: sha(join(dir, logName(bandAt(k), "S3"))) },
      },
    }]))
    return { ...previous, bands }
  }

  test("picks by margin, records the rule, the previous artifact's commit and the margin", () => {
    const dir = fresh()
    const previous = anchored(dir)
    const next = selectAll(dir, { rule: "margin", anchor: previous, anchorCommit: "8c6729ce" })
    expect(next.rule).toBe("margin")
    expect(next.previousCommit).toBe("8c6729ce")
    expect(previous.rule).toBe("cost")
    expect(previous.bands["2"]?.chosen.start).toBe("S1")
    expect(next.bands["2"]?.chosen.start).toBe("S2")
    expect(next.bands["2"]?.chosen.marginMv).toBeCloseTo(1, 9)
  })

  test("a log whose sha256 differs from the previous artifact's throws log digest mismatch, naming the log", () => {
    const dir = fresh()
    const previous = anchored(dir)
    writeStart(dir, "S3", [marginRecord(interior(7), 4, [0.0006, 0, 0])])
    const attempt = (): unknown => selectAll(dir, { rule: "margin", anchor: previous, anchorCommit: "8c6729ce" })
    expect(attempt).toThrow(/log digest mismatch/)
    expect(attempt).toThrow(logName(BAND, "S3"))
  })

  test("a differing code-hash in the manifest files is accepted, but another manifest field is not", () => {
    const dir = fresh()
    const previous = anchored(dir)
    const [file] = Object.keys(manifestFor(BAND).files)
    if (file === undefined) throw new Error("no manifest files")
    const changed = { ...manifestFor(BAND), files: { ...manifestFor(BAND).files, [file]: "0".repeat(64) } }
    const rewrite = (m: Manifest): RefitSelection => {
      for (const s of REFINE_STARTS) writeStart(dir, s, MARGIN_GOOD[s], { manifest: m })
      return withDigests(previous, dir)
    }
    const again = rewrite(changed)
    expect(selectAll(dir, { rule: "margin", anchor: again, anchorCommit: "x" }).bands["2"]?.chosen.start).toBe("S2")
    const other = rewrite({ ...manifestFor(BAND), run: { ...manifestFor(BAND).run, extra: 1 } })
    expect(() => selectAll(dir, { rule: "margin", anchor: other, anchorCommit: "x" })).toThrow(/manifest mismatch in run\.extra/)
  })

  test("the margin rule needs a previous artifact", () => {
    expect(() => selectAll(fresh(), { rule: "margin" })).toThrow(/previous artifact/)
  })
})

describe("extract.ts and convergence.ts refuse a refit result", () => {
  const run = (script: string, flag: string, path: string): { code: number; stderr: string } => {
    const p = Bun.spawnSync(["bun", join(import.meta.dir, "..", "..", "tools/cat22-fit", `${script}.ts`), "--dir", root, flag, path])
    return { code: p.exitCode, stderr: p.stderr.toString() }
  }

  test("--out (extract) and --result (convergence) naming a file with a refit field throw", () => {
    const file = join(fresh(), "result.json")
    writeFileSync(file, JSON.stringify({ refit: {} }))
    for (const [script, flag] of [["extract", "--out"], ["convergence", "--result"]] as const) {
      const r = run(script, flag, file)
      expect(r.code).not.toBe(0)
      expect(r.stderr).toContain("the committed result is the refit")
    }
  })
})
