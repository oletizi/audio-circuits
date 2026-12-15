/**
 * route-measured-reconcile.patch (krt.pin; docs/h7-seed-bench/decisions.md CR-BENCH-ENGINE-MEASURED-RECONCILE; controller
 * ruling R34c): route.py's final reconciliation also retries every net THIS RUN ROUTED (pour-less, two or more pads)
 * that the board shows open with copper on it (review m-1, n-4), so a net the in-run plane finalize broke is no longer shipped open and left out of the run's
 * summary.
 *
 * Runs the REAL engine (`.tools/krt`, built by `make krt`) and fails, not skips, when it is absent or built without
 * every krt.pin patch.
 *
 * THE BEHAVIOUR (review I-2): reconcile-probe.py runs route.py's own __main__ on a throwaway board whose plane finalize
 * is wrapped to break, after it has run, a net the main pass connected (XNET) - leaving copper on the board, so it is
 * in no failure bucket - and in mode 'xy' also the "!"-excluded YNET. Measured on a copy of the engine with this patch
 * reversed (routing-fix/engine-unpatched): mode 'x' ran no backstop, the final reconciliation retried "/GND" alone, the
 * run's JSON_SUMMARY_MIN named only /GND open and XNET shipped open - the Net-(C79-Pad1) case of run-r2; mode 'xy' the
 * same, its gate rejecting the run for the lost YNET. Patched, both modes enrol XNET ("Measured-open backstop ...
 * enrolling: XNET"), retry it and ship it connected, and YNET is never enrolled. The helper's own scope rules are the
 * second test (an unpatched engine has no measured_open_nets: "ImportError").
 */
import { test, expect } from "bun:test"
import fs from "node:fs"
import os from "node:os"
import path from "node:path"
import { spawnSync } from "node:child_process"
import { readPin, engineDir, engineEnv, venvPython, builtCommit, buildIdentity } from "../../tools/krt/acquire.ts"
import { isRecord, parseProbe } from "../../tests/krt/probe-json.ts"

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

function requireBuilt(): void {
  const pin = readPin(path.join(REPO, "krt.pin"))
  const stamp = builtCommit(REPO)
  if (stamp !== buildIdentity(pin, REPO)) {
    throw new Error(
      `the engine in ${engineDir(REPO)} is ${stamp === undefined ? "not built" : `built as ${stamp}`}, not the pinned ` +
        "identity with every krt.pin patch applied. Run `make krt`; this test measures the real engine and is never skipped.",
    )
  }
}

test("krt.pin names the measured-reconcile patch last", () => {
  expect(readPin(path.join(REPO, "krt.pin")).patches.at(-1)).toBe(PATCH)
})

test("the reconcile's measured backstop names an in-scope net open with copper, and nothing it must not", () => {
  requireBuilt()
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

interface Reconcile {
  readonly route_exit: number
  readonly breaks: readonly string[]
  readonly backstop_lines: readonly string[]
  readonly reconcile_lines: readonly string[]
  readonly summary_open: readonly string[] | null
  readonly xnet_connected: boolean | null
}
const isReconcile = (x: unknown): x is Reconcile =>
  isRecord(x) && typeof x["route_exit"] === "number" && isNames(x["breaks"]) && isNames(x["backstop_lines"]) &&
  isNames(x["reconcile_lines"]) && (x["summary_open"] === null || isNames(x["summary_open"])) &&
  (x["xnet_connected"] === null || typeof x["xnet_connected"] === "boolean")

function runReconcileProbe(mode: "x" | "xy"): Reconcile {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), "krt-reconcile-"))
  try {
    const r = spawnSync(venvPython(REPO), ["-B", "-I", path.join(import.meta.dir, "reconcile-probe.py"), dir, mode], {
      cwd: engineDir(REPO), env: { ...engineEnv(process.env) }, encoding: "utf8",
    })
    if (r.status !== 0) throw new Error(`reconcile-probe.py exited ${String(r.status)}:\n${r.stderr}`)
    return parseProbe("tests/krt/reconcile-probe.py", fs.readFileSync(path.join(dir, "result.json"), "utf8"), isReconcile)
  } finally {
    fs.rmSync(dir, { recursive: true, force: true })
  }
}

test("a net the plane finalize breaks is enrolled in the final reconciliation, re-routed and shipped connected (I-2)", () => {
  requireBuilt()
  const out = runReconcileProbe("x")
  expect([out.route_exit, out.breaks]).toEqual([0, ["XNET"]])
  expect(out.backstop_lines.some((l) => l.endsWith("enrolling: XNET"))).toBe(true)
  expect(out.reconcile_lines.some((l) => l.split(": ").at(-1)?.split(", ").includes("XNET"))).toBe(true)
  expect(out.xnet_connected).toBe(true)
}, 300_000)

test("a \"!\"-excluded net the finalize leaves open is never enrolled: the call site's scope is the run's --nets (R33d)", () => {
  requireBuilt()
  const out = runReconcileProbe("xy")
  expect(out.breaks).toEqual(["XNET", "YNET"])
  expect(out.backstop_lines.some((l) => l.includes("YNET"))).toBe(false)
  expect(out.reconcile_lines.some((l) => l.includes("YNET"))).toBe(false)
  expect(out.backstop_lines.some((l) => l.endsWith("enrolling: XNET"))).toBe(true)
}, 300_000)
