/**
 * THE COMMITTED FAB PACKAGES, EACH HELD TO THE RECORD IT WAS GATED ON (h7 Seed bench Task 11 review I-1; h7 Seed stack
 * plan 4 Task 9).
 *
 * Each board's `fab/` is a derived artifact that cannot be compared by regenerating it: KiCad stamps a creation date
 * into every Gerber and drill file, so a re-export never has the same bytes. It is compared by content instead, per
 * board:
 * - the manifest's board sha256 is the sha256 the record's `kicad-pcb` row binds now;
 * - `verifyLayoutApproval` on the real record finds no row that differs from what is on disk;
 * - every sha256 the manifest lists is the sha256 of that entry's bytes in the committed zip, the zip holds no entry the
 *   manifest does not list, and the zip's MANIFEST.txt is the committed one.
 * A record re-recorded for another candidate, or an input changed after approval, fails here instead of leaving a
 * package on disk that no longer belongs to it.
 *
 * THE BOARDS are the h7 Seed bench board and the six h7 Seed stack module boards the owner approved (G377, G380). The
 * stack's controls board is set aside (G356): it has no layout and so no package, and is not listed.
 */
import { describe, expect, test } from "bun:test"
import { spawnSync } from "node:child_process"
import { createHash } from "node:crypto"
import fs from "node:fs"
import path from "node:path"
import { loadPcbBoardConfig } from "../../tools/pcb/board-config.ts"
import { FAB_DIR, MANIFEST_FILE } from "../../tools/pcb/fab-export.ts"
import { LAYOUT_APPROVAL_FILE, readLayoutApproval, verifyLayoutApproval } from "../../tools/pcb/layout-approval.ts"

const REPO = path.resolve(import.meta.dir, "../..")
const STACK_BOARDS = ["power", "seed", "io", "audio-in", "audio-out", "bypass"] as const
/** Each board directory, relative to the repository root; its basename is the board's basename and the zip's prefix. */
const BOARDS: readonly string[] = [
  "drafted/h7-seed-bench/h7-seed-bench",
  ...STACK_BOARDS.map((b) => `drafted/h7-seed-stack/h7-seed-stack-${b}`),
]

const unzip = (args: readonly string[]): Buffer => {
  const run = spawnSync("unzip", [...args], { maxBuffer: 1 << 28 })
  if (run.error !== undefined || run.status !== 0) throw new Error(`unzip ${args.join(" ")} failed: ${run.error?.message ?? run.stderr.toString()}`)
  return run.stdout
}

describe.each([...BOARDS])("the committed fab package of %s", (relative) => {
  const dir = path.join(REPO, relative)
  const basename = path.basename(relative)
  const zip = path.join(dir, FAB_DIR, `${basename}-fab.zip`)
  const manifest = path.join(dir, FAB_DIR, MANIFEST_FILE)
  const record = path.join(dir, LAYOUT_APPROVAL_FILE)
  const regenerate = `regenerate it with \`make -C ${relative} pcb-fab\` and commit the new zip and MANIFEST.txt`

  const manifestLines = (): readonly string[] => {
    if (!fs.existsSync(manifest)) throw new Error(`${manifest} does not exist, so ${relative} has no committed fab package; ${regenerate}`)
    return fs.readFileSync(manifest, "utf8").split("\n")
  }

  /** The manifest's file rows: `<sha256>  <name>  <what>`. */
  const listed = (): ReadonlyMap<string, string> => {
    const rows = new Map<string, string>()
    for (const line of manifestLines()) {
      const match = /^([0-9a-f]{64}) {2}(\S+) {2}/.exec(line)
      if (match?.[1] !== undefined && match[2] !== undefined) rows.set(match[2], match[1])
    }
    if (rows.size === 0) throw new Error(`${manifest} lists no file; ${regenerate}`)
    return rows
  }

  test("the manifest's board sha256 is the one the record's kicad-pcb row binds", () => {
    const line = manifestLines().find((l) => l.startsWith("board: "))
    const manifestSha = line === undefined ? undefined : /sha256 ([0-9a-f]{64})$/.exec(line)?.[1]
    const row = readLayoutApproval(record).rows.find((r) => r.role === "kicad-pcb")
    if (row === undefined) throw new Error(`${record} has no kicad-pcb row, so the package belongs to no approved board`)
    const note = `the manifest's board sha256 (${manifest}) must be the record's kicad-pcb sha256 (${record}); if the record was re-recorded, ${regenerate}`
    expect({ boardSha256: manifestSha, note }).toEqual({ boardSha256: row.sha256, note })
  })

  test("the record still binds what is on disk", async () => {
    const differs = await verifyLayoutApproval(loadPcbBoardConfig(dir), readLayoutApproval(record))
    const note = `${record} rows that differ from disk; the package was gated on a record that no longer binds. A changed input needs a new verdict; then ${regenerate}`
    expect({ differs, note }).toEqual({ differs: [], note })
  })

  test("every manifest sha256 is its zip entry's bytes, and the zip holds nothing the manifest does not list", () => {
    const rows = listed()
    const entries = unzip(["-Z1", zip]).toString("utf8").trim().split("\n")
    const unlisted = entries.filter((e) => e !== MANIFEST_FILE && !rows.has(e))
    const absent = [...rows.keys()].filter((name) => !entries.includes(name))
    const note = `${zip} against ${manifest}; ${regenerate}`
    expect({ unlisted, absent, note }).toEqual({ unlisted: [], absent: [], note })
    const differing = [...rows].filter(([name, sha]) => createHash("sha256").update(unzip(["-p", zip, name])).digest("hex") !== sha).map(([name]) => name)
    const shaNote = `entries of ${zip} whose bytes are not the sha256 ${manifest} lists; ${regenerate}`
    expect({ differing, note: shaNote }).toEqual({ differing: [], note: shaNote })
    const insideNote = `the zip's ${MANIFEST_FILE} is not ${manifest}; ${regenerate}`
    expect({ insideIsCommitted: unzip(["-p", zip, MANIFEST_FILE]).toString("utf8") === fs.readFileSync(manifest, "utf8"), note: insideNote })
      .toEqual({ insideIsCommitted: true, note: insideNote })
  })
})
