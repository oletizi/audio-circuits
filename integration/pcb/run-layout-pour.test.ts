/**
 * THE RUNNER'S POUR NET (h7 Seed bench board plan, Task 10 fix round 3). The runner poured a hard-coded "GND"; the
 * bench's ground net is "/GND", so route_planes.py found no such net, exited 0 having written nothing, and every check
 * after the pour refused. The pour net is now the board's `pourSubject.groundNet`, the box board's is named explicitly
 * in `POUR_NET_WITHOUT_POUR_SUBJECT`, and any other board without one is refused before anything runs.
 *
 * The second test drives the pinned engine (seed, grade, pour) on pt2399-core's placed fixture with a ground net that
 * is not on the board, and holds that the run stops at the pour naming that net.
 */
import { afterAll, expect, test } from "bun:test"
import fs from "node:fs"
import path from "node:path"
import { loadPcbBoardConfig, PCB_BOARD_FILE } from "../../tools/pcb/board-config.ts"
import { POUR_NET_WITHOUT_POUR_SUBJECT, pourNet, runLayout } from "../../tools/pcb/run-layout.ts"
import { cleanUpTempScratch, freshTempScratch } from "../../tests/support/temp-scratch.ts"
import { stageRunBoard } from "../../tests/pcb/run-layout-fixture.ts"

afterAll(cleanUpTempScratch)

const REPO = path.resolve(import.meta.dir, "../..")

test("the pour net is the board's declared ground net; the box's is named; any other board without one is refused", () => {
  expect(pourNet(loadPcbBoardConfig(path.join(REPO, "drafted/h7-seed-bench/h7-seed-bench")))).toBe("/GND")
  expect(pourNet(loadPcbBoardConfig(path.join(REPO, "circuits/pt2399-core")))).toBe("GND")
  // The box version declares no pourSubject and may not be edited here; its pour net is the named entry, unchanged.
  expect(POUR_NET_WITHOUT_POUR_SUBJECT).toEqual({ "h7-seed-prototype": "GND" })
  expect(pourNet(loadPcbBoardConfig(path.join(REPO, "drafted/h7-seed-prototype/h7-seed-prototype")))).toBe("GND")
  const config = loadPcbBoardConfig(stageRunBoard(path.join(freshTempScratch("run-layout-pour-none-"), "board")))
  const { pourSubject: _unused, ...undeclared } = config
  expect(() => pourNet(undeclared)).toThrow(/declares no "pourSubject"[\s\S]*not defaulted/)
})

test("a pour naming a net absent from the board stops the run with that net named", async () => {
  const dir = stageRunBoard(path.join(freshTempScratch("run-layout-pour-absent-"), "board"))
  const file = path.join(dir, PCB_BOARD_FILE)
  const raw: unknown = JSON.parse(fs.readFileSync(file, "utf8"))
  if (typeof raw !== "object" || raw === null || Array.isArray(raw)) throw new Error(`${file} is not an object`)
  fs.writeFileSync(file, `${JSON.stringify({ ...raw, pourSubject: { groundNet: "NO_SUCH_GROUND", supplyNet: "+5V", icReference: "U1" } }, null, 2)}\n`)
  const [run] = await runLayout(loadPcbBoardConfig(dir), [1])
  if (run === undefined) throw new Error("runLayout returned no run")
  expect(run.stoppedAt ?? "").toMatch(/^pour: route_planes\.py exited 0, wrote no board; the pour net "NO_SUCH_GROUND" on B\.Cu is not on the board/)
  expect(run.verdict).toBe("fail")
  expect(run.checks.every((c) => c.status === "refused")).toBe(true)
}, 600_000)
