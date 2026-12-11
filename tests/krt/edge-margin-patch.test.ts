/**
 * The committed edge-margin patch (krt.pin `patch tools/krt/patches/place-edge-margin.patch`,
 * docs/h7-seed-bench/decisions.md CR-BENCH-ENGINE-EDGE-MARGIN).
 *
 * The pinned placer kept every courtyard max(--clearance, board edge clearance) off the outline, so the h7 Seed
 * bench's 2.0 mm part-to-part gap (G315) also held every edge part 2.0 mm in. These tests run the REAL engine
 * (`.tools/krt`, built by `make krt`) and fail, not skip, when it is absent: the engine is a required tool here.
 *
 * The behaviour test is the one that fails on the unpatched engine (measured: gate margin 2.0, and the seeder's
 * edge-seat predicate refusing a courtyard 0.5, 1.0 and 1.5 mm from the edge) and passes on the patched one.
 */
import { test, expect } from "bun:test"
import fs from "node:fs"
import os from "node:os"
import path from "node:path"
import { spawnSync } from "node:child_process"
import { readPin, engineDir, engineEnv, venvPython, builtCommit, buildIdentity } from "../../tools/krt/acquire.ts"
import { fixtureBoardText } from "../../tools/krt/preflight-fixture.ts"
import { isRecord, isRecordOf, parseProbe } from "./probe-json.ts"

const REPO = path.join(import.meta.dir, "..", "..")
const STRAPS = path.join("tools", "krt", "patches", "route-finalize-strap-floor.patch")
const EDGE = path.join("tools", "krt", "patches", "place-edge-margin.patch")
const PROBE = path.join(import.meta.dir, "edge-margin-probe.py")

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

test("the committed krt.pin names the edge-margin patch after the strap patch, and it drops max() for the edge", () => {
  const pin = readPin(path.join(REPO, "krt.pin"))
  // The strap patch, then this one; tests/krt/via-floor-patch.test.ts covers the one after it.
  expect(pin.patches.slice(0, 2)).toEqual([STRAPS, EDGE])
  const text = fs.readFileSync(path.join(REPO, EDGE), "utf8")
  expect(text).toContain("+++ b/py_placer/placement/quench.py")
  expect(text).toContain("-        margin = max(clearance, board_edge_clearance)")
  expect(text).toContain("+        margin = board_edge_clearance")
  // One file, one site: the patch must not reach part-to-part clearance.
  expect(text.match(/^\+\+\+ /gm)?.length).toBe(1)
  expect(text).not.toMatch(/^[+-].*self\.clearance/m)
})

// Applying every krt.pin patch to the pinned commit is tests/krt/via-floor-patch.test.ts's one apply test (fix
// round 1, m-4); this file's first test checks this patch's own content.

interface Pose {
  readonly setback_mm: number
  readonly courtyard_to_edge_mm: number
  readonly outside_amount_mm: number
  readonly seat_ok: boolean
}
interface ProbeCase {
  readonly gate_margin_mm: number
  readonly usable_west_inset_mm: number
  readonly poses: readonly Pose[]
  readonly part_gaps: ReadonlyArray<{ readonly gap_mm: number; readonly valid: boolean }>
  readonly seat: { readonly converged: boolean; readonly courtyard_to_edge_mm: number }
}

function isPose(x: unknown): x is Pose {
  return (
    isRecord(x) &&
    typeof x["setback_mm"] === "number" &&
    typeof x["courtyard_to_edge_mm"] === "number" &&
    typeof x["outside_amount_mm"] === "number" &&
    typeof x["seat_ok"] === "boolean"
  )
}

function isGap(x: unknown): x is { readonly gap_mm: number; readonly valid: boolean } {
  return isRecord(x) && typeof x["gap_mm"] === "number" && typeof x["valid"] === "boolean"
}

function isProbeCase(x: unknown): x is ProbeCase {
  if (!isRecord(x)) return false
  const poses = x["poses"]
  const gaps = x["part_gaps"]
  const seat = x["seat"]
  return (
    typeof x["gate_margin_mm"] === "number" &&
    typeof x["usable_west_inset_mm"] === "number" &&
    Array.isArray(poses) &&
    poses.every(isPose) &&
    Array.isArray(gaps) &&
    gaps.every(isGap) &&
    isRecord(seat) &&
    typeof seat["converged"] === "boolean" &&
    typeof seat["courtyard_to_edge_mm"] === "number"
  )
}

function isProbeOut(x: unknown): x is Readonly<Record<string, ProbeCase>> {
  return isRecordOf(x, isProbeCase)
}

function runProbe(): Readonly<Record<string, ProbeCase>> {
  requireBuiltEngine()
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), "krt-edge-probe-"))
  try {
    const board = path.join(dir, "fixture.kicad_pcb")
    fs.writeFileSync(board, fixtureBoardText())
    // -B: the probe only reads the engine checkout; no bytecode is written into it.
    const r = spawnSync(venvPython(REPO), ["-B", "-I", PROBE, board], {
      cwd: engineDir(REPO),
      env: { ...engineEnv(process.env) },
      encoding: "utf8",
    })
    if (r.status !== 0) throw new Error(`edge-margin probe exited ${String(r.status)}:\n${r.stderr}`)
    return parseProbe("tests/krt/edge-margin-probe.py", r.stdout, isProbeOut)
  } finally {
    fs.rmSync(dir, { recursive: true, force: true })
  }
}

function caseOf(probe: Readonly<Record<string, ProbeCase>>, key: string): ProbeCase {
  const c = probe[key]
  if (c === undefined) throw new Error(`the probe printed no "${key}" case; it prints clearance_2.0 and clearance_0.25`)
  return c
}

// The bench board placed at --clearance 2.0 until G341 (2026-12-11) set it to 0.25 (placement-policy.json); this case is
// kept as the engine's regression for a part clearance above the edge clearance, which is what the patch fixed.
test("at --clearance 2.0 and edge clearance 0.5 the engine's edge gate is 0.5 and accepts a 0.5..1.5 mm setback", () => {
  const bench = caseOf(runProbe(), "clearance_2.0")
  expect(bench.gate_margin_mm).toBe(0.5)
  expect(bench.usable_west_inset_mm).toBe(0.5)
  const at = (s: number): Pose | undefined => bench.poses.find((p) => p.setback_mm === s)
  for (const s of [0.5, 1.0, 1.5]) {
    expect({ s, amount: at(s)?.outside_amount_mm, ok: at(s)?.seat_ok }).toEqual({ s, amount: 0, ok: true })
  }
  // Still refused inside the board's own edge clearance.
  expect(at(0.3)?.seat_ok).toBe(false)
  // The seeder's own edge-seat walk for band {0, 0} now lands at the board edge clearance, inside 0.5..1.5.
  expect(bench.seat).toEqual({ converged: true, courtyard_to_edge_mm: 0.5 })
  // Part-to-part is untouched: a 1.0 mm courtyard gap is still refused at --clearance 2.0, 2.1 mm accepted.
  expect(bench.part_gaps).toEqual([{ gap_mm: 1.0, valid: false }, { gap_mm: 2.1, valid: true }])
})

test("where the edge clearance is the larger (the box version: 0.25 and 0.5) the margin is 0.5, as max() gave", () => {
  const box = caseOf(runProbe(), "clearance_0.25")
  expect(box.gate_margin_mm).toBe(0.5)
  expect(box.usable_west_inset_mm).toBe(0.5)
  expect(box.seat).toEqual({ converged: true, courtyard_to_edge_mm: 0.5 })
  expect(box.part_gaps).toEqual([{ gap_mm: 1.0, valid: true }, { gap_mm: 2.1, valid: true }])
})
