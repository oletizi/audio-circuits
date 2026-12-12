/**
 * THE COMMITTED h7 SEED BENCH FAB PACKAGE, HELD TO THE RECORD IT WAS GATED ON (Task 11 review I-1).
 *
 * `drafted/h7-seed-bench/h7-seed-bench/fab/` is a derived artifact that cannot be compared by regenerating it: KiCad
 * stamps a creation date into every Gerber and drill file, so a re-export never has the same bytes. It is compared by
 * content instead:
 * - the manifest's board sha256 is the sha256 the record's `kicad-pcb` row binds now;
 * - `verifyLayoutApproval` on the real record finds no row that differs from what is on disk;
 * - every sha256 the manifest lists is the sha256 of that entry's bytes in the committed zip, the zip holds no entry the
 *   manifest does not list, and the zip's MANIFEST.txt is the committed one.
 * A record re-recorded for another candidate, or an input changed after approval, fails here instead of leaving a
 * package on disk that no longer belongs to it.
 */
import { describe, expect, test } from "bun:test"
import { spawnSync } from "node:child_process"
import { createHash } from "node:crypto"
import fs from "node:fs"
import path from "node:path"
import { loadPcbBoardConfig } from "../../tools/pcb/board-config.ts"
import { FAB_DIR, MANIFEST_FILE } from "../../tools/pcb/fab-export.ts"
import { LAYOUT_APPROVAL_FILE, readLayoutApproval, verifyLayoutApproval } from "../../tools/pcb/layout-approval.ts"

const DIR = path.resolve(import.meta.dir, "../../drafted/h7-seed-bench/h7-seed-bench")
const ZIP = path.join(DIR, FAB_DIR, "h7-seed-bench-fab.zip")
const MANIFEST = path.join(DIR, FAB_DIR, MANIFEST_FILE)
const RECORD = path.join(DIR, LAYOUT_APPROVAL_FILE)
const REGENERATE = "regenerate it with `make -C drafted/h7-seed-bench/h7-seed-bench pcb-fab` and commit the new zip and MANIFEST.txt"

const unzip = (args: readonly string[]): Buffer => {
  const run = spawnSync("unzip", [...args], { maxBuffer: 1 << 28 })
  if (run.error !== undefined || run.status !== 0) throw new Error(`unzip ${args.join(" ")} failed: ${run.error?.message ?? run.stderr.toString()}`)
  return run.stdout
}

const manifestLines = (): readonly string[] => fs.readFileSync(MANIFEST, "utf8").split("\n")

/** The manifest's file rows: `<sha256>  <name>  <what>`. */
function listed(): ReadonlyMap<string, string> {
  const rows = new Map<string, string>()
  for (const line of manifestLines()) {
    const match = /^([0-9a-f]{64}) {2}(\S+) {2}/.exec(line)
    if (match?.[1] !== undefined && match[2] !== undefined) rows.set(match[2], match[1])
  }
  if (rows.size === 0) throw new Error(`${MANIFEST} lists no file; ${REGENERATE}`)
  return rows
}

describe("the committed h7 Seed bench fab package", () => {
  test("the manifest's board sha256 is the one the record's kicad-pcb row binds", () => {
    const line = manifestLines().find((l) => l.startsWith("board: "))
    const manifestSha = line === undefined ? undefined : /sha256 ([0-9a-f]{64})$/.exec(line)?.[1]
    const row = readLayoutApproval(RECORD).rows.find((r) => r.role === "kicad-pcb")
    if (row === undefined) throw new Error(`${RECORD} has no kicad-pcb row, so the package belongs to no approved board`)
    const note = `the manifest's board sha256 (${MANIFEST}) must be the record's kicad-pcb sha256 (${RECORD}); if the record was re-recorded, ${REGENERATE}`
    expect({ boardSha256: manifestSha, note }).toEqual({ boardSha256: row.sha256, note })
  })

  test("the record still binds what is on disk", async () => {
    const differs = await verifyLayoutApproval(loadPcbBoardConfig(DIR), readLayoutApproval(RECORD))
    expect({ differs, note: `${RECORD} rows that differ from disk; the package was gated on a record that no longer binds. A changed input needs a new verdict; then ${REGENERATE}` })
      .toEqual({ differs: [], note: `${RECORD} rows that differ from disk; the package was gated on a record that no longer binds. A changed input needs a new verdict; then ${REGENERATE}` })
  }, 120_000)

  test("every manifest sha256 is its zip entry's bytes, and the zip holds nothing the manifest does not list", () => {
    const rows = listed()
    const entries = unzip(["-Z1", ZIP]).toString("utf8").trim().split("\n")
    const unlisted = entries.filter((e) => e !== MANIFEST_FILE && !rows.has(e))
    const absent = [...rows.keys()].filter((name) => !entries.includes(name))
    expect({ unlisted, absent, note: `${ZIP} against ${MANIFEST}; ${REGENERATE}` }).toEqual({ unlisted: [], absent: [], note: `${ZIP} against ${MANIFEST}; ${REGENERATE}` })
    const differing = [...rows].filter(([name, sha]) => createHash("sha256").update(unzip(["-p", ZIP, name])).digest("hex") !== sha).map(([name]) => name)
    expect({ differing, note: `entries of ${ZIP} whose bytes are not the sha256 ${MANIFEST} lists; ${REGENERATE}` })
      .toEqual({ differing: [], note: `entries of ${ZIP} whose bytes are not the sha256 ${MANIFEST} lists; ${REGENERATE}` })
    expect({ insideIsCommitted: unzip(["-p", ZIP, MANIFEST_FILE]).toString("utf8") === fs.readFileSync(MANIFEST, "utf8"), note: `the zip's ${MANIFEST_FILE} is not ${MANIFEST}; ${REGENERATE}` })
      .toEqual({ insideIsCommitted: true, note: `the zip's ${MANIFEST_FILE} is not ${MANIFEST}; ${REGENERATE}` })
  })
})
