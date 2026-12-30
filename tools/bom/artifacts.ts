/**
 * The files `make bom` writes into a board's or a set's directory - `BOM.md` and the
 * supplier upload files (tools/bom/upload.ts) - written together, and compared together
 * by the `check` hooks (tools/bom/run.ts `checkBoardBom`, tools/bom/run-set.ts
 * `checkBomSet`).
 *
 * An upload file that a fresh rendering no longer produces (the order no longer has a
 * source at that supplier, or the list is incomplete, tools/bom/upload.ts) is removed by `make bom` and reported by `check`, so a stale
 * order can never sit beside a current BOM.md.
 */
import path from "node:path"
import { UPLOAD_FILE_NAMES } from "./upload.ts"

export interface ArtifactFs {
  readonly exists: (file: string) => boolean
  readonly readText: (file: string) => string
  readonly writeText: (file: string, text: string) => void
  readonly remove: (file: string) => void
}

/** BOM.md first, then each upload file `uploads` holds; every other known upload file is
 * removed if present. */
export function writeArtifacts(
  dir: string, markdown: string, uploads: ReadonlyMap<string, string>, fs: ArtifactFs,
): readonly string[] {
  const written = [path.join(dir, "BOM.md")]
  fs.writeText(written[0], markdown)
  for (const name of UPLOAD_FILE_NAMES) {
    const file = path.join(dir, name)
    const text = uploads.get(name)
    if (text !== undefined) {
      fs.writeText(file, text)
      written.push(file)
    } else if (fs.exists(file)) {
      fs.remove(file)
    }
  }
  return written
}

/** Every way the committed files differ from a fresh rendering, as a sentence each. */
export function staleArtifacts(
  dir: string, markdown: string, uploads: ReadonlyMap<string, string>, fs: ArtifactFs,
): readonly string[] {
  const problems: string[] = []
  const expected: [string, string][] = [["BOM.md", markdown], ...uploads]
  for (const [name, text] of expected) {
    const file = path.join(dir, name)
    if (!fs.exists(file)) problems.push(`${file} is missing - run make bom and commit it.`)
    else if (fs.readText(file) !== text) {
      problems.push(`${file} is out of date with the circuit, bom.json or the catalog - run make bom and commit it.`)
    }
  }
  for (const name of UPLOAD_FILE_NAMES) {
    const file = path.join(dir, name)
    if (!uploads.has(name) && fs.exists(file)) {
      problems.push(
        `${file} should not exist - a fresh rendering writes no such file (see BOM.md's Upload files section); ` +
          "run make bom and commit.",
      )
    }
  }
  return problems
}
