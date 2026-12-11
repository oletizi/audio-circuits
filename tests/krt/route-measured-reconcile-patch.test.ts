/**
 * route-measured-reconcile.patch (krt.pin; docs/h7-seed-bench/decisions.md CR-BENCH-ENGINE-MEASURED-RECONCILE; controller
 * ruling R34c): route.py's final reconciliation also retries every in-scope, pour-less, multi-pad net the board shows
 * open with copper on it, so a net the in-run plane finalize broke is no longer shipped open and left out of the run's
 * summary.
 *
 * Runs the REAL engine (`.tools/krt`, built by `make krt`) and fails, not skips, when it is absent or built without
 * every krt.pin patch. Measured on the engine WITHOUT this patch: route.py has no measured_open_nets, and the probe
 * exits 1 with "ImportError: cannot import name 'measured_open_nets'". End to end, on the h7 Seed bench 405 x 108 seed 1
 * routing proof (routing-fix/run-r2), the unpatched run's final reconciliation retried Net-(C67-Pad2), /GND and
 * Net-(C52-Pad2) and not Net-(C79-Pad1), which repair_planes had reported DISCONNECTED (#293) and KiCad found open.
 */
import { test, expect } from "bun:test"
import fs from "node:fs"
import os from "node:os"
import path from "node:path"
import { spawnSync } from "node:child_process"
import { readPin, engineDir, engineEnv, venvPython, builtCommit, buildIdentity } from "../../tools/krt/acquire.ts"
import { isRecord, parseProbe } from "./probe-json.ts"

const REPO = path.join(import.meta.dir, "..", "..")
const PATCH = path.join("tools", "krt", "patches", "route-measured-reconcile.patch")

interface MeasuredOpen {
  readonly all_in_scope: readonly string[]
  readonly openx_out_of_scope: readonly string[]
  readonly zones: number
}
const isNames = (x: unknown): x is readonly string[] => Array.isArray(x) && x.every((v) => typeof v === "string")
const isMeasuredOpen = (x: unknown): x is MeasuredOpen =>
  isRecord(x) && isNames(x["all_in_scope"]) && isNames(x["openx_out_of_scope"]) && typeof x["zones"] === "number"

test("krt.pin names the measured-reconcile patch last", () => {
  expect(readPin(path.join(REPO, "krt.pin")).patches.at(-1)).toBe(PATCH)
})

test("the reconcile's measured backstop names an in-scope net open with copper, and nothing it must not", () => {
  const pin = readPin(path.join(REPO, "krt.pin"))
  const stamp = builtCommit(REPO)
  if (stamp !== buildIdentity(pin, REPO)) {
    throw new Error(
      `the engine in ${engineDir(REPO)} is ${stamp === undefined ? "not built" : `built as ${stamp}`}, not the pinned ` +
        "identity with every krt.pin patch applied. Run `make krt`; this test measures the real engine and is never skipped.",
    )
  }
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), "krt-measured-open-"))
  try {
    const r = spawnSync(venvPython(REPO), ["-B", "-I", path.join(import.meta.dir, "measured-open-probe.py"), dir], {
      cwd: engineDir(REPO),
      env: { ...engineEnv(process.env) },
      encoding: "utf8",
    })
    if (r.status !== 0) throw new Error(`measured-open-probe.py exited ${String(r.status)}:\n${r.stderr}`)
    const out = parseProbe("tests/krt/measured-open-probe.py", r.stdout, isMeasuredOpen)
    // The probe board's pour for POURED is real, so "pour-owning" is tested against a zone the parser read.
    expect(out.zones).toBe(1)
    expect(out.all_in_scope).toEqual(["OPENX"])
    // A net outside the run's --nets scope - a "!"-negated, hands-off one among them (R33d) - is never enrolled.
    expect(out.openx_out_of_scope).toEqual([])
  } finally {
    fs.rmSync(dir, { recursive: true, force: true })
  }
}, 120_000)
