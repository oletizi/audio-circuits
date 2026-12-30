/**
 * THE FAB PACKAGE, GATED ON THE RECORDED LAYOUT VERDICT (`tools/pcb/fab-export.ts`, h7 Seed bench board plan Task 11).
 *
 * On pt2399-core's routed fixture staged as an approved board directory (`./fab-export-fixture.ts`): the record is
 * verified before anything is written, so a changed board, a missing record, or a project, policy or layout-data edit
 * with the board's bytes unchanged each refuses with the board directory exactly as it was and no stage made; a policy
 * violation on a DRC-clean board refuses at the profile's checks; and a passing board's package carries every layer,
 * both drill files and the netlist, with a manifest that states the size against the 100 x 100 mm price break.
 */
import { afterAll, describe, expect, test } from "bun:test"
import { spawnSync } from "node:child_process"
import { createHash } from "node:crypto"
import fs from "node:fs"
import os from "node:os"
import path from "node:path"
import { exportFab, FAB_DIR, FAB_STAGE_PREFIX, MANIFEST_FILE, priceBreakLine, type FabPackage } from "../../tools/pcb/fab-export.ts"
import { cleanUpTempScratch, freshTempScratch } from "../../tests/support/temp-scratch.ts"
import { approvedPtBoard, layoutDataModule, listing, readObject, type ApprovedFixture } from "../../tests/pcb/fab-export-fixture.ts"
import { testVolume } from "../../tests/pcb/layout-checks-fixture.ts"

afterAll(cleanUpTempScratch)

const fixture = (tag: string, beforeApproval?: Parameters<typeof approvedPtBoard>[1]): Promise<ApprovedFixture> =>
  approvedPtBoard(path.join(freshTempScratch(`fab-export-${tag}-`), "board"), beforeApproval)

const stages = (): readonly string[] => fs.readdirSync(os.tmpdir()).filter((n) => n.startsWith(FAB_STAGE_PREFIX))

/** `exportFab` refuses matching `pattern`, the board directory is as it was, and no stage was made. */
async function refusesWritingNothing(f: ApprovedFixture, pattern: RegExp): Promise<void> {
  const before = listing(f.config.dir)
  const stagesBefore = stages()
  await expect(exportFab(f.config)).rejects.toThrow(pattern)
  expect(listing(f.config.dir)).toEqual(before)
  expect(fs.existsSync(path.join(f.config.dir, FAB_DIR))).toBe(false)
  expect(stages()).toEqual(stagesBefore)
}

const unzip = (args: readonly string[]): Buffer => {
  const run = spawnSync("unzip", [...args], { maxBuffer: 1 << 28 })
  if (run.status !== 0) throw new Error(`unzip ${args.join(" ")} failed: ${run.stderr.toString()}`)
  return run.stdout
}

describe("the fab export refuses before writing anything", () => {
  test("refuses a board whose sha256 differs from its approval, creating nothing", async () => {
    const f = await fixture("board")
    fs.appendFileSync(f.board, "\n")
    await refusesWritingNothing(f, /REFUSED, nothing written: .*roles differ from the verdict: kicad-pcb\./)
  }, 120_000)

  test("refuses with no approval record", async () => {
    const f = await fixture("no-record")
    fs.rmSync(f.record)
    await refusesWritingNothing(f, /no LAYOUT-APPROVAL\.md beside the board/)
  }, 120_000)

  test("refuses a record with no kicad-pcb row, creating nothing (review m-3)", async () => {
    const f = await fixture("no-board-row")
    const text = fs.readFileSync(f.record, "utf8")
    fs.writeFileSync(f.record, text.split("\n").filter((l) => !l.startsWith("| kicad-pcb |")).join("\n"))
    await refusesWritingNothing(f, /LAYOUT-APPROVAL\.md has no kicad-pcb row, so it names no board/)
  }, 120_000)

  test("refuses a kicad-pcb row whose file does not exist, creating nothing (review m-3)", async () => {
    const f = await fixture("board-missing")
    fs.rmSync(f.board)
    await refusesWritingNothing(f, /kicad-pcb row names runs\/1\/final\/pt2399-core\.kicad_pcb, which does not exist/)
  }, 120_000)

  test("refuses an approved run whose verdict is not pass, creating nothing (review m-2)", async () => {
    // The run.json is rewritten BEFORE the record, so the record binds it and verifies; only its verdict refuses.
    const f = await fixture("run-failed", (config) => {
      fs.writeFileSync(path.join(config.dir, "runs", "1", "run.json"), `${JSON.stringify({ verdict: "fail", checks: [{ name: "engine-drc", status: "fail" }] })}\n`)
    })
    await refusesWritingNothing(f, /the approved run runs\/1\/run\.json has verdict "fail", not "pass"/)
  }, 120_000)

  test("refuses an approved run whose checks are missing, not an array, empty or malformed, creating nothing (fix round 2)", async () => {
    // Each run.json is written BEFORE the record, so the record binds it and verifies; only its checks refuse.
    const cases: readonly [string, unknown, RegExp][] = [
      ["checks-missing", { verdict: "pass" }, /runs\/1\/run\.json carries no `checks`/],
      ["checks-not-array", { verdict: "pass", checks: { name: "grade", status: "pass" } }, /runs\/1\/run\.json carries a non-array \(object\) `checks`/],
      ["checks-empty", { verdict: "pass", checks: [] }, /runs\/1\/run\.json lists no checks/],
      ["check-malformed", { verdict: "pass", checks: [{ name: "grade", status: "pass" }, { name: "engine-drc" }] }, /runs\/1\/run\.json checks\[1\] is \{"name":"engine-drc"\}, not an entry with a string "name" and "status"/],
    ]
    for (const [tag, run, pattern] of cases) {
      const f = await fixture(tag, (config) => fs.writeFileSync(path.join(config.dir, "runs", "1", "run.json"), `${JSON.stringify(run)}\n`))
      await refusesWritingNothing(f, pattern)
    }
  }, 240_000)

  test("refuses a .kicad_pro, policy or layout-data edit after approval with the board bytes unchanged, creating nothing", async () => {
    const edits: readonly [string, (f: ApprovedFixture) => void, string][] = [
      ["kicad-pro", (f) => fs.appendFileSync(path.join(f.config.dir, "pt2399-core.kicad_pro"), "\n"), "kicad-pro"],
      ["policy", (f) => fs.appendFileSync(path.join(f.config.dir, "placement-policy.json"), "\n"), "policy"],
      ["layout-data", (f) => fs.writeFileSync(path.join(f.config.dir, "layout-data.ts"), layoutDataModule([testVolume("added after approval", 0, 1, 0, 1, 0, 1)])), "volumes"],
    ]
    for (const [tag, edit, role] of edits) {
      const f = await fixture(tag)
      const board = fs.readFileSync(f.board)
      edit(f)
      expect(fs.readFileSync(f.board).equals(board)).toBe(true)
      await refusesWritingNothing(f, new RegExp(`roles differ from the verdict: ${role}\\.`))
    }
  }, 240_000)

  test("refuses a DRC-clean policy violation", async () => {
    // The intent tightened (decaps.max_distance_mm 10 -> 0.5) BEFORE the record is written, so the record binds it and
    // verifies: the board's bytes are the routed fixture's, DRC-clean, and the approved predicate rejects the grade.
    const f = await fixture("policy-violation", (config) => {
      if (config.intent === undefined) throw new Error("the staged board declares no intent")
      const intent = readObject(config.intent)
      fs.writeFileSync(config.intent, `${JSON.stringify({ ...intent, decaps: { max_distance_mm: 0.5, search_radius_mm: 100.0 } }, null, 2)}\n`)
    })
    let message = ""
    await exportFab(f.config).catch((error: unknown) => { message = error instanceof Error ? error.message : String(error) })
    expect(message).toMatch(/profile check\(s\) did not pass on the approved board: policy fail/)
    expect(message).toContain("decap_distance")
    // Only the policy stands: the model-parity DRC on the same board, under the routed policy, passed.
    expect(message).not.toContain("model-parity-drc")
    expect(fs.existsSync(path.join(f.config.dir, FAB_DIR))).toBe(false)
  }, 180_000)
})

describe("the package of an approved board", () => {
  let made: Promise<{ readonly f: ApprovedFixture; readonly pkg: FabPackage }> | undefined
  const exported = (): Promise<{ readonly f: ApprovedFixture; readonly pkg: FabPackage }> =>
    (made ??= fixture("package").then(async (f) => ({ f, pkg: await exportFab(f.config) })))

  test("the package lists every layer, both drill files and the netlist", async () => {
    const { f, pkg } = await exported()
    expect(pkg.zip).toBe(path.join(f.config.dir, FAB_DIR, "pt2399-core-fab.zip"))
    expect(pkg.board).toBe(f.board)
    const entries = unzip(["-Z1", pkg.zip]).toString("utf8").trim().split("\n").sort()
    expect(entries).toEqual([
      MANIFEST_FILE, "pt2399-core-B_Cu.gbl", "pt2399-core-B_Mask.gbs", "pt2399-core-B_Silkscreen.gbo", "pt2399-core-Edge_Cuts.gm1",
      "pt2399-core-F_Cu.gtl", "pt2399-core-F_Mask.gts", "pt2399-core-F_Silkscreen.gto", "pt2399-core-NPTH.drl", "pt2399-core-PTH.drl",
      "pt2399-core.d356",
    ].sort())
    expect(pkg.files.map((x) => x.what)).toEqual([
      "Gerber F.Cu", "Gerber B.Cu", "Gerber F.Mask", "Gerber B.Mask", "Gerber F.SilkS", "Gerber B.SilkS", "Gerber Edge.Cuts",
      "Excellon, plated holes", "Excellon, non-plated holes", "IPC-D-356 netlist",
    ])
    // The manifest's sha256 of each file is of the bytes in the zip, and the copy beside the zip is the one inside it.
    const manifest = fs.readFileSync(pkg.manifest, "utf8")
    expect(unzip(["-p", pkg.zip, MANIFEST_FILE]).toString("utf8")).toBe(manifest)
    for (const file of pkg.files) {
      const sha = createHash("sha256").update(unzip(["-p", pkg.zip, file.name])).digest("hex")
      expect({ file: file.name, sha }).toEqual({ file: file.name, sha: file.sha256 })
      expect(manifest).toContain(`${file.sha256}  ${file.name}`)
    }
    // The four M3 holes are non-plated, so the NPTH file is not an empty one.
    expect(unzip(["-p", pkg.zip, "pt2399-core-NPTH.drl"]).toString("utf8")).toContain("T1C3.200")
  }, 180_000)

  test("the manifest states the size against the 100 x 100 mm price break", async () => {
    const { pkg } = await exported()
    expect([pkg.widthMm, pkg.heightMm]).toEqual([150, 100])
    const manifest = fs.readFileSync(pkg.manifest, "utf8").split("\n")
    expect(manifest).toContain("size: 150 x 100 mm (width x height, kicad-cli pcb export stats)")
    expect(manifest).toContain("100 x 100 mm price break: exceeds by 50 x 0")
    expect(manifest).toContain("run: runs/1/run.json (the run.json row of LAYOUT-APPROVAL.md), verdict pass")
    expect(manifest).toContain("run checks (read from that run.json, not re-run): stand-in pass")
    expect(priceBreakLine(100, 100)).toBe("100 x 100 mm price break: within")
    expect(priceBreakLine(99.5, 80)).toBe("100 x 100 mm price break: within")
    expect(priceBreakLine(165, 108)).toBe("100 x 100 mm price break: exceeds by 65 x 8")
  }, 180_000)
})
