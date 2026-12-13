/**
 * The study scripts under docs/h7-seed-prototype/ that computed the hung footswitch boards' z from CR-SEED-HUNG-STANDOFF's
 * stack (chosen for a board 10.7 below the panel) must REFUSE at this prototype's 8.4 (CR-SEED-BOARD-DEPTH), naming the
 * open owner question, rather than silently compute stale figures. Each is run as its own process; a zero exit or a
 * refusal that does not name the question fails.
 *
 * docs/h7-seed-prototype/assembly/assemble.py is not run here (it needs the OCC environment its run.sh builds); it is
 * reached only after dump-layout.ts, which refuses first.
 */
import { afterAll, describe, expect, test } from "bun:test"
import { spawnSync } from "node:child_process"
import path from "node:path"
import { cleanUpTempScratch, freshTempScratch } from "../support/temp-scratch.ts"

afterAll(cleanUpTempScratch)

const ROOT = path.resolve(import.meta.dir, "../..")
const run = (script: string, ...args: string[]) => spawnSync("bun", [path.join(ROOT, script), ...args], { cwd: ROOT, encoding: "utf8", timeout: 120_000 })

describe("records that need the hung boards' z refuse at board depth 8.4", () => {
  for (const [script, args] of [
    ["docs/h7-seed-prototype/assembly/dump-layout.ts", [path.join(freshTempScratch("dump-layout-"), "layout.json")]],
    ["docs/h7-seed-prototype/usb-plug-at-seed/measure.ts", []],
    ["docs/h7-seed-prototype/seed-rotation/study.ts", []],
  ] as const) {
    test(`${script} exits non-zero, naming the open hung-board question`, () => {
      const r = run(script, ...args)
      expect(r.status).not.toBe(0)
      expect(`${r.stdout}${r.stderr}`).toContain("OPEN OWNER QUESTION, the hung footswitch boards at board depth 8.4")
    }, 130_000)
  }
})
