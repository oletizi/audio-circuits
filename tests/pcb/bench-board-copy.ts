/**
 * A SCRATCH COPY OF THE h7 SEED BENCH BOARD DIRECTORY for the size search's tests, which write `size-search.json`,
 * `size-search/` and `size-search-records/` into the board directory and so must not run on the committed one.
 *
 * The board's own files are copied byte for byte (the board, project, custom rules, sheets, model partition, criteria
 * and `APPROVAL.md`); `pcb-board.json` is rewritten with its module and library paths relative to the copy, so they
 * name the same committed modules, and the library tables with `${KIPRJMOD}` written out as the committed directory.
 * `editGeometry` lets a test name another geometry module.
 */
import fs from "node:fs"
import path from "node:path"
import { PCB_BOARD_FILE } from "../../tools/pcb/board-config.ts"

export const BENCH = path.resolve(import.meta.dir, "../../drafted/h7-seed-bench/h7-seed-bench")
const PATH_KEYS = ["model", "geometry", "layoutData"] as const

export function copyBenchBoard(dest: string, geometryModule?: string): string {
  fs.mkdirSync(dest, { recursive: true })
  for (const name of fs.readdirSync(BENCH)) {
    const from = path.join(BENCH, name)
    // The size search's own records in the committed directory are not the board's files: a copy starts with none.
    if (!fs.statSync(from).isFile() || name === PCB_BOARD_FILE || name.endsWith(".svg") || name.startsWith("size-search")) continue
    if (name === "fp-lib-table" || name === "sym-lib-table") fs.writeFileSync(path.join(dest, name), fs.readFileSync(from, "utf8").split("${KIPRJMOD}").join(BENCH))
    else fs.copyFileSync(from, path.join(dest, name))
  }
  const raw: unknown = JSON.parse(fs.readFileSync(path.join(BENCH, PCB_BOARD_FILE), "utf8"))
  if (typeof raw !== "object" || raw === null || Array.isArray(raw)) throw new Error(`${BENCH}/${PCB_BOARD_FILE} is not an object`)
  const json: Record<string, unknown> = { ...raw }
  for (const key of PATH_KEYS) {
    const value = json[key]
    if (typeof value === "string") json[key] = path.relative(dest, path.resolve(BENCH, value))
  }
  const libraries = json["projectLibraries"]
  if (typeof libraries === "object" && libraries !== null) {
    json["projectLibraries"] = Object.fromEntries(Object.entries(libraries).map(([k, v]) => [k, path.relative(dest, path.resolve(BENCH, String(v)))]))
  }
  if (geometryModule !== undefined) json["geometry"] = path.relative(dest, geometryModule)
  fs.writeFileSync(path.join(dest, PCB_BOARD_FILE), `${JSON.stringify(json, null, 2)}\n`)
  return dest
}
