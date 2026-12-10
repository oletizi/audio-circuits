/**
 * The committed via-floor patch (krt.pin `patch tools/krt/patches/oracle-via-floor.patch`,
 * docs/h7-seed-bench/decisions.md CR-BENCH-ENGINE-VIA-FLOOR, rulings R32 / R32a / R32b).
 *
 * The pinned router's KiCad-oracle recheck tried a hard-coded 0.45 / 0.2 mm via after the configured one, below the
 * 0.8 / 0.4 floor both h7 Seed boards hand it with --fab-overrides. These tests run the REAL engine (`.tools/krt`,
 * built by `make krt`) and fail, not skip, when it is absent or built without every krt.pin patch.
 *
 * What the behaviour test measures and what it does not: it asks the engine's own rung gate under each board's
 * approved floor file, parsed by the engine's own --fab-overrides reader, and checks in the engine source that both
 * oracle ladders carrying the 0.45 rung are guarded. It does not drive oracle_reconnect end to end (that needs a
 * kicad-cli DRC report with unconnected links); the bench's size search is where a routed board shows it.
 * On the unpatched engine it fails: there is no gate and neither ladder is guarded.
 */
import { test, expect } from "bun:test"
import fs from "node:fs"
import os from "node:os"
import path from "node:path"
import { spawnSync } from "node:child_process"
import { readPin, engineDir, engineEnv, venvPython, builtCommit, buildIdentity } from "../../tools/krt/acquire.ts"
import { fixtureBoardText } from "../../tools/krt/preflight-fixture.ts"

const REPO = path.join(import.meta.dir, "..", "..")
const PATCHES = ["route-finalize-strap-floor.patch", "place-edge-margin.patch", "oracle-via-floor.patch"].map(
  (p) => path.join("tools", "krt", "patches", p),
)
const VIA = path.join("tools", "krt", "patches", "oracle-via-floor.patch")
const PROBE = path.join(import.meta.dir, "via-floor-probe.py")
const BENCH_FLOOR = path.join(REPO, "drafted", "h7-seed-bench", "h7-seed-bench", "route-fab-floor.txt")
const BOX_FLOOR = path.join(REPO, "drafted", "h7-seed-prototype", "h7-seed-prototype", "route-fab-floor.txt")

test("the committed krt.pin names the via-floor patch third, and it guards both oracle ladders and nothing else", () => {
  const pin = readPin(path.join(REPO, "krt.pin"))
  expect(pin.patches).toEqual(PATCHES)
  const text = fs.readFileSync(path.join(REPO, VIA), "utf8")
  expect(text.match(/^\+\+\+ /gm)?.length).toBe(1)
  expect(text).toContain("+++ b/py_router/kicad_oracle.py")
  expect(text.match(/^\+\s+if _via_rung_below_fab_floor\(pcb_data, _?vs, _?vd\):$/gm)?.length).toBe(2)
  expect(text).toContain("fab_floor_for_param('via_size', n_cu)")
  expect(text).toContain("fab_floor_for_param('via_drill', n_cu)")
  // Adds only: no line of the engine is removed.
  expect(text).not.toMatch(/^-(?!--)/m)
})

test("all three committed patches apply, in krt.pin order, to the pinned commit's own files", () => {
  const pin = readPin(path.join(REPO, "krt.pin"))
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), "krt-via-apply-"))
  try {
    const files = ["py_router/route.py", "py_placer/placement/quench.py", "py_router/kicad_oracle.py"]
    const archive = spawnSync("git", ["-C", engineDir(REPO), "archive", "--format=tar", pin.commit, ...files])
    if (archive.status !== 0) {
      throw new Error(`git archive of ${pin.commit} from ${engineDir(REPO)} failed: ${String(archive.stderr)}. Run \`make krt\`.`)
    }
    expect(spawnSync("tar", ["-x", "-C", dir], { input: archive.stdout }).status).toBe(0)
    for (const patch of pin.patches) {
      const applied = spawnSync("git", ["apply", path.join(REPO, patch)], { cwd: dir, encoding: "utf8" })
      expect({ patch, status: applied.status, stderr: applied.stderr }).toEqual({ patch, status: 0, stderr: "" })
    }
  } finally {
    fs.rmSync(dir, { recursive: true, force: true })
  }
})

interface FloorCase {
  readonly rung_045_020_below: boolean
  readonly via_080_040_below: boolean
}
interface ProbeOut {
  readonly gate_present: boolean
  readonly ladders_with_045_rung: number
  readonly guarded_ladders: number
  readonly cases?: Readonly<Record<string, FloorCase>>
}

function probe(): ProbeOut {
  const pin = readPin(path.join(REPO, "krt.pin"))
  const stamp = builtCommit(REPO)
  if (stamp !== buildIdentity(pin, REPO)) {
    throw new Error(
      `the engine in ${engineDir(REPO)} is ${stamp === undefined ? "not built" : `built as ${stamp}`}, not the pinned ` +
        "identity with every krt.pin patch applied. Run `make krt`; this test measures the real engine and is never skipped.",
    )
  }
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), "krt-via-probe-"))
  try {
    const board = path.join(dir, "fixture.kicad_pcb")
    fs.writeFileSync(board, fixtureBoardText())
    const r = spawnSync(venvPython(REPO), ["-I", PROBE, board, BENCH_FLOOR, BOX_FLOOR], {
      cwd: engineDir(REPO),
      env: { ...engineEnv(process.env) },
      encoding: "utf8",
    })
    if (r.status !== 0) throw new Error(`via-floor probe exited ${String(r.status)}:\n${r.stderr}`)
    const parsed: ProbeOut = JSON.parse(r.stdout)
    return parsed
  } finally {
    fs.rmSync(dir, { recursive: true, force: true })
  }
}

test("under each board's approved floor the 0.45/0.2 rung is below it and skipped; with no floor file it stays", () => {
  const out = probe()
  expect(out.gate_present).toBe(true)
  expect(out.ladders_with_045_rung).toBe(2)
  expect(out.guarded_ladders).toBe(2)
  const below = { rung_045_020_below: true, via_080_040_below: false }
  // The bench's floor, and the box's own approved floor (R32a: the same 0.8 / 0.4 its file states).
  expect(out.cases?.["h7-seed-bench"]).toEqual(below)
  expect(out.cases?.["h7-seed-prototype"]).toEqual(below)
  // No --fab-overrides: the tier's deepest floor (0.25 / 0.15 on two layers) is below 0.45, so the rung is kept.
  expect(out.cases?.["no_overrides"]).toEqual({ rung_045_020_below: false, via_080_040_below: false })
})
