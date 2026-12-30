/**
 * A STACK BOARD EDITED AFTER ITS APPROVAL IS REFUSED, WITH NOTHING WRITTEN (h7 Seed stack plan 4 Task 9).
 *
 * `./fab-export.test.ts` proves the refusal generically, on pt2399-core's routed fixture with a fixture record. This
 * applies it to the REAL record of each of the six approved h7 Seed stack module boards: the board directory and the
 * shared `layout-criteria/` are copied to scratch at the same relative depth, `circuits/` is linked beside them so the
 * board's `../../../circuits/...` modules resolve to the real ones, the copy's `fab/` (the committed package) is
 * removed, and the approved `kicad_pcb` the record's `kicad-pcb` row names is given one more byte. The export must
 * refuse naming only `kicad-pcb`, leave the copy exactly as it was, make no `fab/` and no stage.
 *
 * NOTHING COMMITTED IS EDITED: the alteration is to the scratch copy only, and the test asserts the real board's bytes
 * still match the record's row afterwards. The stack's controls board is set aside (G356) and has no record.
 */
import { afterAll, describe, expect, test } from "bun:test"
import { createHash } from "node:crypto"
import fs from "node:fs"
import os from "node:os"
import path from "node:path"
import { loadPcbBoardConfig } from "../../tools/pcb/board-config.ts"
import { exportFab, FAB_DIR, FAB_STAGE_PREFIX } from "../../tools/pcb/fab-export.ts"
import { LAYOUT_APPROVAL_FILE, readLayoutApproval } from "../../tools/pcb/layout-approval.ts"
import { listing } from "../../tests/pcb/fab-export-fixture.ts"
import { cleanUpTempScratch, freshTempScratch } from "../../tests/support/temp-scratch.ts"

afterAll(cleanUpTempScratch)

const REPO = path.resolve(import.meta.dir, "../..")
const STACK = "drafted/h7-seed-stack"
const BOARDS = ["power", "seed", "io", "audio-in", "audio-out", "bypass"] as const

const sha256 = (file: string): string => createHash("sha256").update(fs.readFileSync(file)).digest("hex")
const stages = (): readonly string[] => fs.readdirSync(os.tmpdir()).filter((n) => n.startsWith(FAB_STAGE_PREFIX))

/** The approved board the record's kicad-pcb row names, as an absolute path under `dir`, with the sha256 it binds. */
function approvedBoard(dir: string): { readonly file: string; readonly sha256: string } {
  const record = path.join(dir, LAYOUT_APPROVAL_FILE)
  const row = readLayoutApproval(record).rows.find((r) => r.role === "kicad-pcb")
  if (row === undefined) throw new Error(`${record} has no kicad-pcb row, so it names no approved board to alter`)
  return { file: path.resolve(dir, row.path), sha256: row.sha256 }
}

/** The board directory copied to scratch beside the shared criteria, with `circuits/` linked at the repository depth. */
function scratchCopy(board: string): string {
  const root = freshTempScratch(`fab-export-stack-${board}-`)
  const name = `h7-seed-stack-${board}`
  const dir = path.join(root, STACK, name)
  fs.cpSync(path.join(REPO, STACK, name), dir, { recursive: true })
  fs.cpSync(path.join(REPO, STACK, "layout-criteria"), path.join(root, STACK, "layout-criteria"), { recursive: true })
  fs.symlinkSync(path.join(REPO, "circuits"), path.join(root, "circuits"))
  fs.rmSync(path.join(dir, FAB_DIR), { recursive: true, force: true })
  return dir
}

describe.each([...BOARDS])("the h7 Seed stack %s board, edited after approval", (board) => {
  test("is refused naming kicad-pcb, with nothing written and the committed board untouched", async () => {
    const real = approvedBoard(path.join(REPO, STACK, `h7-seed-stack-${board}`))
    const dir = scratchCopy(board)
    const copy = approvedBoard(dir)
    // The copy binds before the edit: its bytes are the record's, so the refusal below is the edit's and nothing else's.
    expect(sha256(copy.file)).toBe(copy.sha256)
    fs.appendFileSync(copy.file, "\n")
    const before = listing(dir)
    const stagesBefore = stages()
    await expect(exportFab(loadPcbBoardConfig(dir))).rejects.toThrow(/REFUSED, nothing written: .*roles differ from the verdict: kicad-pcb\. /)
    expect(listing(dir)).toEqual(before)
    expect(fs.existsSync(path.join(dir, FAB_DIR))).toBe(false)
    expect(stages()).toEqual(stagesBefore)
    expect(sha256(real.file)).toBe(real.sha256)
  }, 60_000)
})
