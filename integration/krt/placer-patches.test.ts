/**
 * The committed placer patches after the three engine floors (krt.pin, docs/h7-seed-bench/decisions.md
 * CR-BENCH-ENGINE-DECAPS and the entries after it; controller ruling R33).
 *
 * Each test runs the REAL engine's own seeding CLI (`py_placer/place_seed.py`, argv as a layout run passes it) on a
 * throwaway board from tests/krt/placer_fixture.py, through tests/krt/placer-probe.py, and reads the engine's own
 * grade of the result. They fail, not skip, when the engine is absent or built without every krt.pin patch.
 *
 * The assertions are behavioural (the engine's grade, the poses, the notes): a probe output lacking a key a patch adds
 * reads as an empty or absent value and fails the assertion, not a guard (fix round 1, review M6). The re-seat tests
 * call the two functions place_seed's post-polish re-seat calls, on a board the probe walks the parts off, since the
 * polish cannot be made to walk a part on demand.
 *
 * Measured on the engine WITHOUT the decap patch (v0.21.3 + the three floor patches): on the `decaps` board, C1 was
 * seated "for U1" (a 3-pad regulator) 50.71 mm from U2 and C2 15.70 mm from U2 behind the packed ring, grade exit 4
 * with two decap_distance errors and a zone_containment error; on `decap_miss` there was no DECAP LIMIT note and no
 * decap_misses key. Without the edge-zones patch, on `edge_zones`, J2 (spread by ref order onto the zones' shared
 * boundary, then re-seated into its zone by nearest pose) graded 8.55 mm off its edge. Without the exclusive-zones
 * patch, on `exclusive`, seeds 1 and 2 had 7 and 11 zone_exclusive errors (five unzoned resistors seated at their
 * centroid inside the reserved zone, and members of the neighbouring zone standing up to its 0.5 mm tolerance into
 * it). Without the zone-search patch, on `wide_zone`, 6 parts were seated at reduced courtyard clearance and 2 stood
 * outside the zone. With the round-1 decap patch's earlier value parser, a ".1uF" cap sorted last at its site.
 */
import { test, expect } from "bun:test"
import fs from "node:fs"
import os from "node:os"
import path from "node:path"
import { spawnSync } from "node:child_process"
import { readPin, engineDir, engineEnv, venvPython, builtCommit, buildIdentity } from "../../tools/krt/acquire.ts"
import { isRecord, isRecordOf, parseProbe } from "../../tests/krt/probe-json.ts"

const REPO = path.join(import.meta.dir, "..", "..")
const PROBE = path.join(import.meta.dir, "placer-probe.py")
const PLACER_PATCHES = [
  "place-seed-decaps.patch", "place-edge-zones.patch", "place-exclusive-zones.patch", "place-zone-search.patch",
].map((p) => path.join("tools", "krt", "patches", p))

interface Violation {
  readonly rule: string
  readonly ref: string
  readonly message: string
}
interface PartPose {
  readonly x: number
  readonly y: number
  readonly rot: number
  readonly rect: readonly number[]
}
interface DecapMiss {
  readonly cap: string
  readonly chip: string
}
interface Tether {
  readonly cap: string
  readonly chip: string
  readonly grade_mm: number
  readonly seat_mm: number
}
interface Measure {
  readonly exclusive_mm2: number
  readonly decap_mm?: number
}
interface Reseat {
  readonly moved: readonly string[]
  readonly notes: readonly string[]
  readonly before: Readonly<Record<string, Measure>>
  readonly after: Readonly<Record<string, Measure>>
}
interface ProbeOut {
  readonly exit: number
  readonly stderr: string
  readonly notes: readonly string[]
  readonly violations: readonly Violation[]
  readonly parts: Readonly<Record<string, PartPose>>
  /** JSON_SUMMARY decap_misses; empty when the summary carries none. */
  readonly decapMisses: readonly DecapMiss[]
  readonly tethers: readonly Tether[]
  readonly reseat: Reseat | null
}

const isStrings = (x: unknown): x is readonly string[] => Array.isArray(x) && x.every((n) => typeof n === "string")
const isViolation = (x: unknown): x is Violation =>
  isRecord(x) && typeof x["rule"] === "string" && typeof x["ref"] === "string" && typeof x["message"] === "string"
const isPose = (x: unknown): x is PartPose =>
  isRecord(x) && typeof x["x"] === "number" && typeof x["y"] === "number" && typeof x["rot"] === "number" &&
  Array.isArray(x["rect"]) && x["rect"].every((v) => typeof v === "number")
const isMiss = (x: unknown): x is DecapMiss => isRecord(x) && typeof x["cap"] === "string" && typeof x["chip"] === "string"
const isTether = (x: unknown): x is Tether =>
  isRecord(x) && typeof x["cap"] === "string" && typeof x["chip"] === "string" &&
  typeof x["grade_mm"] === "number" && typeof x["seat_mm"] === "number"
const isMeasure = (x: unknown): x is Measure =>
  isRecord(x) && typeof x["exclusive_mm2"] === "number" && (x["decap_mm"] === undefined || typeof x["decap_mm"] === "number")
const isReseat = (x: unknown): x is Reseat =>
  isRecord(x) && isStrings(x["moved"]) && isStrings(x["notes"]) &&
  isRecordOf(x["before"], isMeasure) && isRecordOf(x["after"], isMeasure)

interface RawOut {
  readonly exit: number
  readonly notes: readonly string[]
  readonly violations: readonly Violation[]
  readonly parts: Readonly<Record<string, PartPose>>
  readonly summary: Readonly<Record<string, unknown>> | null
  readonly stderr?: string
  readonly tethers?: readonly Tether[]
  readonly reseat?: Reseat
}
function isRawOut(x: unknown): x is RawOut {
  if (!isRecord(x)) return false
  const violations = x["violations"]
  const tethers = x["tethers"]
  return (
    typeof x["exit"] === "number" &&
    isStrings(x["notes"]) &&
    Array.isArray(violations) && violations.every(isViolation) &&
    isRecordOf(x["parts"], isPose) &&
    (x["summary"] === null || isRecord(x["summary"])) &&
    (x["stderr"] === undefined || typeof x["stderr"] === "string") &&
    (tethers === undefined || (Array.isArray(tethers) && tethers.every(isTether))) &&
    (x["reseat"] === undefined || isReseat(x["reseat"]))
  )
}

function requireBuiltEngine(): void {
  const pin = readPin(path.join(REPO, "krt.pin"))
  const stamp = builtCommit(REPO)
  if (stamp !== buildIdentity(pin, REPO)) {
    throw new Error(
      `the engine in ${engineDir(REPO)} is ${stamp === undefined ? "not built" : `built as ${stamp}`}, not the ` +
        "pinned identity with every krt.pin patch applied. Run `make krt`; this test measures the real engine " +
        "and is never skipped.",
    )
  }
}

/** One fixture case through the engine's seeding CLI and its grade; `reseat` also runs the post-polish re-seat. */
function runCase(name: string, seed: number, reseat = false): ProbeOut {
  requireBuiltEngine()
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), `krt-placer-${name}-`))
  try {
    // -B: nothing is written into the engine checkout.
    const r = spawnSync(venvPython(REPO), ["-B", "-I", PROBE, name, dir, String(seed), ...(reseat ? ["reseat"] : [])], {
      cwd: engineDir(REPO),
      env: { ...engineEnv(process.env) },
      encoding: "utf8",
    })
    if (r.status !== 0) throw new Error(`placer probe (${name}, seed ${seed}) exited ${String(r.status)}:\n${r.stderr}`)
    const raw = parseProbe("tests/krt/placer-probe.py", r.stdout, isRawOut)
    const misses = raw.summary?.["decap_misses"]
    return {
      exit: raw.exit, stderr: raw.stderr ?? "", notes: raw.notes, violations: raw.violations, parts: raw.parts,
      decapMisses: Array.isArray(misses) ? misses.filter(isMiss) : [],
      tethers: raw.tethers ?? [], reseat: raw.reseat ?? null,
    }
  } finally {
    fs.rmSync(dir, { recursive: true, force: true })
  }
}

const rulesOf = (out: ProbeOut, rule: string): readonly string[] => out.violations.filter((v) => v.rule === rule).map((v) => v.ref)
const notesMatching = (out: ProbeOut, re: RegExp): readonly string[] => out.notes.filter((n) => re.test(n))
const landed = (out: ProbeOut, cap: string): number => {
  const m = notesMatching(out, new RegExp(`^${cap}: decap for \\S+ .* landed ([0-9.]+)mm`))[0]?.match(/landed ([0-9.]+)mm/)
  if (m?.[1] === undefined) throw new Error(`no landing note for ${cap}`)
  return Number(m[1])
}

test("krt.pin names the placer patches after the three floor patches, in order", () => {
  const pin = readPin(path.join(REPO, "krt.pin"))
  // The two router patches after them are integration/krt/route-hands-off-patch.test.ts's.
  expect(pin.patches.slice(3, 7)).toEqual(PLACER_PATCHES)
})

for (const seed of [1, 2, 3]) {
  test(`decaps, seed ${seed}: both caps of a single supply pin are seated within the limit of the grade's chip`, () => {
    const out = runCase("decaps", seed)
    expect(rulesOf(out, "decap_distance")).toEqual([])
    expect(rulesOf(out, "zone_containment")).toEqual([])
    expect(notesMatching(out, /^DECAP LIMIT/)).toEqual([])
    // Planned against U2, the chip the grade measures them against, and never the 3-pad regulator U1.
    for (const cap of ["C1", "C2"]) {
      expect(notesMatching(out, new RegExp(`^${cap}: decap for U2 `)).length).toBe(1)
      expect(notesMatching(out, new RegExp(`^${cap}: decap for U1`))).toEqual([])
    }
    // ".1uF" (C2) is read and seated before "10uF" (C1), and no farther from the chip (review I1).
    const order = out.notes.findIndex((n) => n.startsWith("C2: decap for")) < out.notes.findIndex((n) => n.startsWith("C1: decap for"))
    expect(order).toBe(true)
    expect(landed(out, "C2")).toBeLessThanOrEqual(landed(out, "C1"))
    expect(out.exit).toBe(0)
  })
}

test("the seeder's decap distance is the grade's, cap by cap, on the seeded board (review M1)", () => {
  const out = runCase("decaps", 1)
  expect(out.tethers.map((t) => t.cap)).toEqual(["C1", "C2"])
  for (const t of out.tethers) expect({ cap: t.cap, seat: t.seat_mm }).toEqual({ cap: t.cap, seat: t.grade_mm })
})

test("a cap Value the seeder cannot read is refused by name on one line, never sorted anywhere (review I1, M-a)", () => {
  const out = runCase("decap_bad_value", 1)
  expect(out.exit).toBe(2)
  expect(out.stderr).toContain("place_seed: REFUSED: C3: Value 'TBD' is not a capacitance this seeder reads")
  expect(out.stderr).not.toContain("Traceback")
})

test("a bound cap that cannot be held within the limit is named, with its chip and reason, once", () => {
  const out = runCase("decap_miss", 1)
  expect(out.decapMisses.map((m) => [m.cap, m.chip])).toEqual([["C3", "U2"]])
  expect(notesMatching(out, /^DECAP LIMIT: C3 \(decap for U2 \[V3\]\)/).length).toBe(1)
  expect(rulesOf(out, "decap_distance")).toEqual(["C3"])
})

test("the post-polish re-seat brings a walked decap back within the limit at its site", () => {
  const out = runCase("decaps", 1, true)
  expect(out.reseat?.moved).toEqual(["C2"])
  expect((out.reseat?.before["C2"]?.decap_mm ?? 0) > 10).toBe(true)
  expect((out.reseat?.after["C2"]?.decap_mm ?? Infinity) <= 10).toBe(true)
})

test("edge connectors start in their declared zone's stretch of the edge, apart, and stay on the edge", () => {
  const out = runCase("edge_zones", 1)
  expect(rulesOf(out, "edge_connector")).toEqual([])
  expect(rulesOf(out, "zone_containment")).toEqual([])
  const rect = (ref: string): readonly number[] => {
    const r = out.parts[ref]?.rect
    if (r === undefined) throw new Error(`the probe reported no pose for ${ref}`)
    return r
  }
  // J1 in north_w (y 5..27); J2, J3 in south_w (y 33..55), at the 2 mm part gap or more.
  expect((rect("J1")[3] ?? Infinity) <= 27).toBe(true)
  expect((rect("J2")[1] ?? -Infinity) >= 33 && (rect("J3")[1] ?? -Infinity) >= 33).toBe(true)
  expect((rect("J3")[1] ?? 0) - (rect("J2")[3] ?? 0)).toBeGreaterThanOrEqual(2)
  expect(out.exit).toBe(0)
})

for (const seed of [1, 2]) {
  test(`exclusive, seed ${seed}: no stranger stands in another block's exclusive zone, tolerance or not`, () => {
    const out = runCase("exclusive", seed)
    expect(rulesOf(out, "zone_exclusive")).toEqual([])
    expect(out.exit).toBe(0)
  })
}

test("the post-polish re-seat moves a stranger out of another block's exclusive zone", () => {
  const out = runCase("exclusive", 1, true)
  expect(out.reseat?.moved).toEqual(["F1"])
  expect((out.reseat?.before["F1"]?.exclusive_mm2 ?? 0) > 0).toBe(true)
  expect(out.reseat?.after["F1"]?.exclusive_mm2).toBe(0)
})

test("a zone wider than the ring search is searched whole at full clearance before the clearance is reduced", () => {
  const out = runCase("wide_zone", 1)
  expect(notesMatching(out, /placed at reduced courtyard clearance/)).toEqual([])
  expect(rulesOf(out, "zone_containment")).toEqual([])
  expect(out.exit).toBe(0)
}, 120_000)
