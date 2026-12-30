/**
 * THE ENCLOSURE-FREE MECHANICAL PROFILE (h7 Seed bench board plan, Task 6; spec "The layout"; Review Focus 4). The
 * shared layout checks used to load a box always; a board's layout data now carries either a `box` (the box profile)
 * or a `bench` frame (the bench profile), never both and never neither (CR-BENCH-PROFILE-SHAPE).
 *
 * The spec's three required tests:
 * - a bench fixture with no enclosure data passes: pt2399-core's routed fixture under the bench test data
 *   (`../fixtures/pcb/layout-checks/bench-layout-data.json`, test figures), with each check's detail naming the
 *   judgements it did not make;
 * - a body or access obstruction still fails: a tall part moved under the top-side Seed's plan fails the heights (its
 *   bottom-side parts), and a part moved into an access volume fails the volumes;
 * - the box profile's results are unchanged: equal to the golden written before the change
 *   (`../fixtures/pcb/box-profile-golden/`, `./box-profile-golden.ts`), on both boards.
 *
 * And the refusals that keep a box judgement from being skipped and read as a pass: layout data with both keys or
 * neither, a bench heights record carrying an enclosure notion, a bench Seed record that does not say which face.
 */
import { afterAll, describe, expect, test } from "bun:test"
import fs from "node:fs"
import path from "node:path"
import { DESIGNATORS } from "../../circuits/pt2399-core/pt2399-core.ts"
import { cleanUpTempScratch, freshTempScratch } from "../../tests/support/temp-scratch.ts"
import { heightsFit, heightVerdict } from "../../tools/pcb/height-check.ts"
import { BENCH_INPUT_ROLES, inputSet } from "../../tools/pcb/input-set.ts"
import { keptRefs, notFittedKept } from "../../tools/pcb/kept-parts-check.ts"
import { layoutCheckInputs, layoutCheckInputsFrom } from "../../tools/pcb/layout-check-inputs.ts"
import { layoutData, loadLayoutData } from "../../tools/pcb/layout-data.ts"
import { facesResult, heightsResult, volumesResult } from "../../tools/pcb/run-checks-layout.ts"
import { volumesClear, volumeVerdict } from "../../tools/pcb/volume-check.ts"
import { GOLDEN_DIR, GOLDEN_FILES, goldenInputs, scrub, stageH7Config, stagePtConfig } from "../../tests/pcb/box-profile-golden.ts"
import { movePart, PT_LAYOUT_DATA, ptModel, ROUTED_BOARD, stageRouted } from "../../tests/pcb/layout-checks-fixture.ts"

afterAll(cleanUpTempScratch)

const BENCH_DATA = path.resolve(import.meta.dir, "../../tests/fixtures/pcb/layout-checks/bench-layout-data.json")

const isRecord = (v: unknown): v is Record<string, unknown> => typeof v === "object" && v !== null && !Array.isArray(v)

function readJson(file: string): Record<string, unknown> {
  const raw: unknown = JSON.parse(fs.readFileSync(file, "utf8"))
  if (!isRecord(raw)) throw new Error(`${file} is not a JSON object`)
  return raw
}

/** The bench test data's raw heights record, fresh, for a test to change. */
function heightsOf(raw: Record<string, unknown>): Record<string, unknown> {
  const heights = raw["heights"]
  if (!isRecord(heights)) throw new Error(`${BENCH_DATA} has no heights object`)
  return heights
}

const benchInputs = (raw: Record<string, unknown> = readJson(BENCH_DATA)) => layoutCheckInputsFrom(layoutData(raw, BENCH_DATA), ptModel(), { layoutData: BENCH_DATA, model: "pt2399-core (ptModel)" })

const readGolden = (key: keyof typeof GOLDEN_FILES): unknown => JSON.parse(fs.readFileSync(path.join(GOLDEN_DIR, GOLDEN_FILES[key]), "utf8"))

describe("the enclosure-free mechanical profile", () => {
  test("a bench fixture with no enclosure data passes", () => {
    const inputs = benchInputs()
    expect(inputs.profile.kind).toBe("bench")
    expect(inputs.profile.frame).toEqual({ undersideZ: -1.6, tolerance: 1 })
    const ctx = { final: ROUTED_BOARD, logDir: freshTempScratch("bench-profile-pass-") }

    const heights = heightsResult(ctx, inputs)
    expect(heights.status).toBe("pass")
    expect(heights.detail).toContain("not judged: face rooms (no enclosure, G333)")
    expect(heights.detail).toContain("the Seed against the back plate (no enclosure, G333)")
    const findings = heightsFit(ROUTED_BOARD, inputs.rules, inputs.profile, inputs.data.volumes, { related: inputs.related })
    // No face room was judged, so none is reported; the Seed has no back-plate finding.
    expect(findings.filter((f) => f.region.startsWith("top face") || f.region.startsWith("underside"))).toEqual([])
    expect(findings.filter((f) => f.ref === "Seed")).toEqual([])

    const volumes = volumesResult(ctx, inputs)
    expect(volumes.status).toBe("pass")
    expect(volumes.detail).toContain("test Seed body")
    expect(volumes.detail).toContain("test USB access")
    expect(volumes.detail).toContain("bench profile")

    const faces = facesResult(ctx, inputs)
    expect(faces.status).toBe("pass")
    expect(faces.detail).toContain("top face")
  })

  test("a fixture with a body or access obstruction still fails", () => {
    const scratch = freshTempScratch("bench-profile-obstruct-")
    // A body: C3 (8.0 tall, a test figure) under the Seed's plan, where its bottom-side parts reach down to z 6.55;
    // R1 (2.5 tall) beside it fits, the control that the Seed is judged rather than refused.
    const under = stageRouted(path.join(scratch, "under"))
    movePart(under, "C3", 128, 50, 0, "top")
    movePart(under, "R1", 125, 70, 0, "top")
    const inputs = benchInputs()
    const findings = heightsFit(under, inputs.rules, inputs.profile, inputs.data.volumes, { related: inputs.related })
    const c3 = findings.find((f) => f.ref === "C3" && f.region === "under the Seed's bottom-side parts")
    expect(c3?.status).toBe("exceeds")
    expect(c3?.detail).toContain("6.55")
    expect(findings.find((f) => f.ref === "R1" && f.region === "under the Seed's bottom-side parts")?.status).toBe("fits")
    expect(heightVerdict(findings)).toBe("fail")
    expect(heightsResult({ final: under, logDir: scratch }, inputs).status).toBe("fail")

    // An access obstruction: C2 inside the access volume.
    const access = stageRouted(path.join(scratch, "access"))
    movePart(access, "C2", 50, 40, 0, "top")
    const volumes = volumesClear(access, inputs.data.volumes, inputs.rules, inputs.profile, {})
    expect(volumes.map((f) => `${f.status} ${f.ref} / ${f.volume}`)).toEqual(["intersects C2 / test USB access"])
    expect(volumeVerdict(volumes)).toBe("fail")
  })

  test("the box profile's results are unchanged", async () => {
    const scratch = freshTempScratch("box-profile-golden-")

    const ptConfig = stagePtConfig(path.join(scratch, "pt"))
    const ptData = await loadLayoutData(ptConfig)
    const pt = layoutCheckInputsFrom(ptData, ptModel(), { layoutData: "golden", model: "pt2399-core (ptModel)" })
    expect(pt.profile.kind).toBe("box")
    const ptNow: unknown = scrub({
      board: "pt2399-core routed fixture",
      heights: heightsFit(ROUTED_BOARD, pt.rules, pt.profile, pt.data.volumes, { related: [] }),
      volumes: volumesClear(ROUTED_BOARD, pt.data.volumes, pt.rules, pt.profile, {}),
      keptParts: notFittedKept(ROUTED_BOARD, keptRefs(pt.population, DESIGNATORS), ptModel(), pt.population),
      inputs: goldenInputs((await inputSet(ptConfig)).roles),
    }, scratch)
    expect(ptNow).toEqual(readGolden("pt"))

    const { config, board } = await stageH7Config(path.join(scratch, "h7"))
    const h7 = await layoutCheckInputs(config)
    expect(h7.profile.kind).toBe("box")
    const main = h7.mainBoard === undefined ? {} : { mainBoard: h7.mainBoard }
    const h7Now: unknown = scrub({
      board: "h7 Seed prototype committed board (scratch copy)",
      heights: heightsFit(board, h7.rules, h7.profile, h7.data.volumes, { related: h7.related, ...main }),
      volumes: volumesClear(board, h7.data.volumes, h7.rules, h7.profile, main),
      keptParts: notFittedKept(board, keptRefs(h7.population, h7.model.designators), h7.model, h7.population, h7.crossBoard === undefined ? {} : { boards: h7.crossBoard }),
      inputs: goldenInputs((await inputSet(config)).roles),
    }, scratch)
    expect(h7Now).toEqual(readGolden("h7"))
  }, 300_000)

  test("the bench profile binds a bench-frame input in place of the box", async () => {
    const dir = path.join(freshTempScratch("bench-profile-inputs-"), "pt")
    const config = stagePtConfig(dir)
    const module = path.join(dir, "bench-layout-data.ts")
    fs.writeFileSync(module, `export const LAYOUT_DATA_SOURCE = { bench: ${JSON.stringify(readJson(BENCH_DATA))} }\n`)
    const set = await inputSet({ ...config, layoutData: module, geometryBoard: "bench" })
    expect(Object.keys(set.roles)).toEqual([...BENCH_INPUT_ROLES])
    expect(set.roles["bench-frame"]?.status).toBe("present")
    expect(set.roles["box"]).toBeUndefined()
  })
})

describe("the bench profile's refusals", () => {
  test("layout data with both box and bench, or neither, is refused", () => {
    const bench = readJson(BENCH_DATA)
    const box = readJson(PT_LAYOUT_DATA)["box"]
    if (!isRecord(box)) throw new Error(`${PT_LAYOUT_DATA} has no box`)
    const both = { ...bench, box: { ...box, bosses: [], cornerAllowances: [] } }
    expect(() => layoutData(both, "both")).toThrow(/both a "box" and a "bench".*CR-BENCH-PROFILE-SHAPE/)
    const neither = { ...bench }
    delete neither["bench"]
    expect(() => layoutData(neither, "neither")).toThrow(/neither a "box" nor a "bench".*CR-BENCH-PROFILE-SHAPE/)
  })

  test("a bench heights record with throughPanel entries is refused", () => {
    for (const key of ["throughPanel", "openFits", "referenceFit", "hungBoards"] as const) {
      const raw = readJson(BENCH_DATA)
      const entry = key === "hungBoards"
        ? { name: "x", outline: [], dx: 0, dy: 0, zTop: 0, thickness: 1.6, source: "test figure" }
        : key === "referenceFit" ? { footprint: "Package_DIP:DIP-16_W7.62mm", refs: ["U1"], source: "test figure" }
          : { footprint: "Package_DIP:DIP-16_W7.62mm", source: "test figure", open: "test" }
      heightsOf(raw)[key] = [entry]
      expect(() => benchInputs(raw)).toThrow(new RegExp(`${key}.*an enclosure notion under the bench profile`))
      // Called directly, the checks refuse too: a caller cannot skip the refusal by building the inputs itself.
      const ok = benchInputs()
      const rules = { ...ok.rules, [key]: [entry] }
      expect(() => heightsFit(ROUTED_BOARD, rules, ok.profile, ok.data.volumes, { related: [] })).toThrow(/an enclosure notion under the bench profile/)
      expect(() => volumesClear(ROUTED_BOARD, ok.data.volumes, rules, ok.profile, {})).toThrow(/an enclosure notion under the bench profile/)
    }
  })

  test("a bench Seed record without side is refused", () => {
    const raw = readJson(BENCH_DATA)
    const seed = heightsOf(raw)["seed"]
    if (!isRecord(seed)) throw new Error(`${BENCH_DATA} has no seed record`)
    delete seed["side"]
    expect(() => benchInputs(raw)).toThrow(/seed\.side.*"top" or "bottom"/)
    seed["side"] = "left"
    expect(() => benchInputs(raw)).toThrow(/seed\.side/)
  })
})
