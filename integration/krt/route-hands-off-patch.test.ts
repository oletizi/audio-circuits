/**
 * The two router patches after the placer patches (krt.pin; docs/h7-seed-bench/decisions.md CR-BENCH-ENGINE-HANDS-OFF
 * and CR-BENCH-ENGINE-BRIDGE-FLOOR; controller rulings R33d and R33e).
 *
 * Both run the REAL engine (`.tools/krt`, built by `make krt`) on throwaway boards and fail, not skip, when it is absent
 * or built without every krt.pin patch.
 *
 * Measured on the engine WITHOUT the patches (v0.21.3 + the seven earlier patches): on the hands-off board route.py,
 * run `--nets * !XRING`, let the plane finalize's join sub-run rip XRING ("PRE-EXISTING rip: 'XRING'"), and the output
 * carried 5 of XRING's 7 segments; the via->pad graze bridge was laid at 0.127 mm on both the 1.0 mm and the 0.2 mm pad
 * under a 0.25 mm track floor.
 */
import { test, expect } from "bun:test"
import fs from "node:fs"
import os from "node:os"
import path from "node:path"
import { spawnSync } from "node:child_process"
import { readPin, engineDir, engineEnv, venvPython, builtCommit, buildIdentity } from "../../tools/krt/acquire.ts"
import { isRecord, isRecordOf, parseProbe } from "../../tests/krt/probe-json.ts"

const REPO = path.join(import.meta.dir, "..", "..")
const ROUTER_PATCHES = ["route-hands-off.patch", "via-pad-bridge-floor.patch"].map((p) => path.join("tools", "krt", "patches", p))

function requireBuiltEngine(): void {
  const pin = readPin(path.join(REPO, "krt.pin"))
  const stamp = builtCommit(REPO)
  if (stamp !== buildIdentity(pin, REPO)) {
    throw new Error(
      `the engine in ${engineDir(REPO)} is ${stamp === undefined ? "not built" : `built as ${stamp}`}, not the ` +
        "pinned identity with every krt.pin patch applied. Run `make krt`; this test measures the real engine and is never skipped.",
    )
  }
}

function runProbe<T>(probe: string, guard: (x: unknown) => x is T): T {
  requireBuiltEngine()
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), "krt-router-probe-"))
  try {
    // -B: nothing is written into the engine checkout.
    const r = spawnSync(venvPython(REPO), ["-B", "-I", path.join(import.meta.dir, probe), dir], {
      cwd: engineDir(REPO),
      env: { ...engineEnv(process.env) },
      encoding: "utf8",
    })
    if (r.status !== 0) throw new Error(`${probe} exited ${String(r.status)}:\n${r.stderr}`)
    return parseProbe(`tests/krt/${probe}`, r.stdout, guard)
  } finally {
    fs.rmSync(dir, { recursive: true, force: true })
  }
}

interface HandsOff {
  readonly pour_exit: number
  readonly route_exit: number
  readonly xring_before: number
  readonly xring_after: number
  readonly xring_ripped: boolean
  readonly hands_off_lines: readonly string[]
}
const isHandsOff = (x: unknown): x is HandsOff =>
  isRecord(x) && typeof x["pour_exit"] === "number" && typeof x["route_exit"] === "number" &&
  typeof x["xring_before"] === "number" && typeof x["xring_after"] === "number" &&
  typeof x["xring_ripped"] === "boolean" &&
  Array.isArray(x["hands_off_lines"]) && x["hands_off_lines"].every((l) => typeof l === "string")

interface BridgeCase {
  readonly bridges: readonly number[]
  readonly printed: readonly string[]
}
const isBridgeCase = (x: unknown): x is BridgeCase =>
  isRecord(x) && Array.isArray(x["bridges"]) && x["bridges"].every((w) => typeof w === "number") &&
  Array.isArray(x["printed"]) && x["printed"].every((l) => typeof l === "string")
const isBridges = (x: unknown): x is Readonly<Record<string, BridgeCase>> => isRecordOf(x, isBridgeCase)

test("krt.pin names the two router patches after the four placer patches", () => {
  expect(readPin(path.join(REPO, "krt.pin")).patches.slice(7, 9)).toEqual(ROUTER_PATCHES)
})

test("a net the route step's --nets excludes is never ripped, by the plane finalize either, and a route it blocks is named", () => {
  const out = runProbe("hands-off-probe.py", isHandsOff)
  expect([out.pour_exit, out.route_exit]).toEqual([0, 0])
  expect(out.xring_ripped).toBe(false)
  expect(out.xring_after).toBe(out.xring_before)
  expect(out.hands_off_lines.some((l) => l.startsWith("HANDS-OFF: /GND is blocked here by hands-off net(s) XRING"))).toBe(true)
}, 300_000)

test("the via->pad bridge is never narrower than the fab floor; one the pad cannot carry is not laid, and is named", () => {
  const out = runProbe("via-bridge-probe.py", isBridges)
  expect(out["wide_pad"]).toEqual({ bridges: [0.25], printed: [] })
  expect(out["narrow_pad"]?.bridges).toEqual([])
  expect(out["narrow_pad"]?.printed.some((l) => l.startsWith("Via->pad bridge NOT laid: NBRIDGE") && l.includes("below the fab track floor 0.25 mm"))).toBe(true)
})
