/**
 * The committed placer patches after the three engine floors (krt.pin, docs/h7-seed-bench/decisions.md
 * CR-BENCH-ENGINE-DECAPS and the entries after it; controller ruling R33).
 *
 * Each test runs the REAL engine's own seeding CLI (`py_placer/place_seed.py`, argv as a layout run passes it) on a
 * throwaway board from tests/krt/placer_fixture.py, through tests/krt/placer-probe.py, and reads the engine's own
 * grade of the result. They fail, not skip, when the engine is absent or built without every krt.pin patch.
 *
 * Measured on the engine WITHOUT the decap patch (v0.21.3 + the three floor patches): on the `decaps` board, C1 was
 * seated "for U1" (a 3-pad regulator) 50.71 mm from U2 and C2 15.70 mm from U2 behind the packed ring, grade exit 4
 * with two decap_distance errors and a zone_containment error; on `decap_miss` there was no DECAP LIMIT note and no
 * decap_misses key.
 */
import { test, expect } from "bun:test"
import fs from "node:fs"
import os from "node:os"
import path from "node:path"
import { spawnSync } from "node:child_process"
import { readPin, engineDir, engineEnv, venvPython, builtCommit, buildIdentity } from "../../tools/krt/acquire.ts"
import { isRecord, isRecordOf, parseProbe } from "./probe-json.ts"

const REPO = path.join(import.meta.dir, "..", "..")
const PROBE = path.join(import.meta.dir, "placer-probe.py")
const PLACER_PATCHES = ["place-seed-decaps.patch"].map((p) => path.join("tools", "krt", "patches", p))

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
interface ProbeOut {
  readonly exit: number
  readonly notes: readonly string[]
  readonly violations: readonly Violation[]
  readonly parts: Readonly<Record<string, PartPose>>
  readonly decapMisses: readonly DecapMiss[]
}

const isViolation = (x: unknown): x is Violation =>
  isRecord(x) && typeof x["rule"] === "string" && typeof x["ref"] === "string" && typeof x["message"] === "string"
const isPose = (x: unknown): x is PartPose =>
  isRecord(x) && typeof x["x"] === "number" && typeof x["y"] === "number" && typeof x["rot"] === "number" &&
  Array.isArray(x["rect"]) && x["rect"].every((v) => typeof v === "number")
const isMiss = (x: unknown): x is DecapMiss => isRecord(x) && typeof x["cap"] === "string" && typeof x["chip"] === "string"

interface RawOut {
  readonly exit: number
  readonly notes: readonly string[]
  readonly violations: readonly Violation[]
  readonly parts: Readonly<Record<string, PartPose>>
  readonly summary: Readonly<Record<string, unknown>>
}
function isRawOut(x: unknown): x is RawOut {
  if (!isRecord(x)) return false
  const notes = x["notes"]
  const violations = x["violations"]
  return (
    typeof x["exit"] === "number" &&
    Array.isArray(notes) && notes.every((n) => typeof n === "string") &&
    Array.isArray(violations) && violations.every(isViolation) &&
    isRecordOf(x["parts"], isPose) &&
    isRecord(x["summary"])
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

/** One fixture case through the engine's seeding CLI and its grade. */
function runCase(name: string, seed: number): ProbeOut {
  requireBuiltEngine()
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), `krt-placer-${name}-`))
  try {
    // -B: nothing is written into the engine checkout.
    const r = spawnSync(venvPython(REPO), ["-B", "-I", PROBE, name, dir, String(seed)], {
      cwd: engineDir(REPO),
      env: { ...engineEnv(process.env) },
      encoding: "utf8",
    })
    if (r.status !== 0) throw new Error(`placer probe (${name}, seed ${seed}) exited ${String(r.status)}:\n${r.stderr}`)
    const raw = parseProbe("tests/krt/placer-probe.py", r.stdout, isRawOut)
    const misses = raw.summary["decap_misses"]
    if (!Array.isArray(misses) || !misses.every(isMiss)) {
      throw new Error(`place_seed's JSON_SUMMARY for ${name} carries no decap_misses list: the decap patch is not in this engine`)
    }
    return { exit: raw.exit, notes: raw.notes, violations: raw.violations, parts: raw.parts, decapMisses: misses }
  } finally {
    fs.rmSync(dir, { recursive: true, force: true })
  }
}

const rulesOf = (out: ProbeOut, rule: string): readonly string[] => out.violations.filter((v) => v.rule === rule).map((v) => v.ref)

test("krt.pin names the placer patches after the three floor patches, in order", () => {
  const pin = readPin(path.join(REPO, "krt.pin"))
  expect(pin.patches.slice(3)).toEqual(PLACER_PATCHES)
})

for (const seed of [1, 2, 3]) {
  test(`decaps, seed ${seed}: both caps of a single supply pin are seated within the limit of the grade's chip`, () => {
    const out = runCase("decaps", seed)
    expect(rulesOf(out, "decap_distance")).toEqual([])
    expect(rulesOf(out, "zone_containment")).toEqual([])
    expect(out.decapMisses).toEqual([])
    // Planned against U2, the chip the grade measures them against, and never the 3-pad regulator U1.
    for (const cap of ["C1", "C2"]) {
      expect(out.notes.some((n) => n.startsWith(`${cap}: decap for U2 `))).toBe(true)
      expect(out.notes.some((n) => n.startsWith(`${cap}: decap for U1`))).toBe(false)
    }
    expect(out.exit).toBe(0)
  })
}

test("a bound cap that cannot be held within the limit is named, with its chip and reason, not parked silently", () => {
  const out = runCase("decap_miss", 1)
  expect(out.decapMisses.map((m) => [m.cap, m.chip])).toEqual([["C3", "U2"]])
  expect(out.notes.some((n) => n.startsWith("DECAP LIMIT: C3 (decap for U2 [V3])"))).toBe(true)
  expect(rulesOf(out, "decap_distance")).toEqual(["C3"])
  // The pair the fixture can hold is still held.
  expect(rulesOf(out, "decap_distance")).not.toContain("C1")
})
