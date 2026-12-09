/**
 * `bun tools/pcb/size-search-cli.ts <board-dir> --seeds 1,2,3,4` - the outline size search (`./size-search.ts`).
 *
 * The board's geometry module (pcb-board.json `geometry`) exports `OUTLINE_SEARCH`, board name to `{ panelSide,
 * maxDepth, stepMm, lowerBound(board, intent) }`; the lower bound is computed by the module from the committed board and
 * the approved intent on every launch, never typed here. `outlineCandidates` turns it into the sizes.
 *
 * THE ENGINE RUNS END TO END AT AT LEAST TWO SIZES (Task 10 step 2): when the first candidate passes, the next larger
 * is run as well.
 *
 * RESUMABLE BY IDENTITY (`./size-search.ts`): relaunching continues. A long search is launched detached:
 * `nohup bun tools/pcb/size-search-cli.ts <board-dir> --seeds 1,2,3,4 > size-search.log 2>&1 &`.
 *
 * Exit 0 when the search ran (whatever it found: a record is not a failure of the tool); 2 on a refusal.
 */
import path from "node:path"
import { boardPath, loadPcbBoardConfig, PCB_BOARD_FILE } from "./board-config.ts"
import { outlineCandidates, searchOutline, SIZE_SEARCH_FILE, sizeKey, type SizeRecord } from "./size-search.ts"

export const OUTLINE_SEARCH_EXPORT = "OUTLINE_SEARCH"

const isRecord = (v: unknown): v is Readonly<Record<string, unknown>> => typeof v === "object" && v !== null && !Array.isArray(v)

const num = (raw: Readonly<Record<string, unknown>>, key: string, where: string): number => {
  const v = raw[key]
  if (typeof v !== "number" || !Number.isFinite(v)) throw new Error(`${where}.${key} is not a number`)
  return v
}

const [dir, flag, seedList, ...extra] = process.argv.slice(2)
if (dir === undefined || flag !== "--seeds" || seedList === undefined || extra.length > 0) {
  console.error("usage: bun tools/pcb/size-search-cli.ts <board-dir> --seeds 1,2,3,4")
  process.exit(2)
}

try {
  const seeds = seedList.split(",").map((s) => {
    if (!/^\d+$/.test(s)) throw new Error(`seed ${JSON.stringify(s)} is not a non-negative integer`)
    return Number(s)
  })
  const config = loadPcbBoardConfig(dir)
  const file = path.join(config.dir, PCB_BOARD_FILE)
  if (config.geometry === undefined || config.geometryBoard === undefined) throw new Error(`${file} declares no "geometry" and "geometryBoard"; there is no outline to search`)
  if (config.intent === undefined) throw new Error(`${file} declares no "intent"; the search's lower bound is the approved intent's first fit`)
  const module: unknown = await import(config.geometry)
  const table = isRecord(module) ? module[OUTLINE_SEARCH_EXPORT] : undefined
  const search = isRecord(table) ? table[config.geometryBoard] : undefined
  if (!isRecord(search) || typeof search["lowerBound"] !== "function") {
    throw new Error(
      `${config.geometry} exports no ${OUTLINE_SEARCH_EXPORT}.${config.geometryBoard} { panelSide, maxDepth, stepMm, lowerBound(board, intent) }. ` +
        "The search's start and envelope are the board's, stated beside its geometry; this tool does not default them.",
    )
  }
  const where = `${config.geometry} ${OUTLINE_SEARCH_EXPORT}.${config.geometryBoard}`
  const bound: unknown = Reflect.apply(search["lowerBound"], search, [boardPath(config), config.intent])
  if (!isRecord(bound) || typeof bound["source"] !== "string") throw new Error(`${where}.lowerBound returned no { area, source }`)
  const area = num(bound, "area", `${where}.lowerBound()`)
  const candidates = outlineCandidates(area, num(search, "panelSide", where), num(search, "maxDepth", where), num(search, "stepMm", where))
  console.log(`lower bound: ${area.toFixed(3)} mm^2 - ${bound["source"]}`)
  console.log(`candidates: ${candidates.map(sizeKey).join(" ")}`)
  console.log(`seeds: ${seeds.join(",")}`)

  const records: SizeRecord[] = [...(await searchOutline(config, candidates, seeds))]
  const second = candidates[1]
  if (records.length === 1 && second !== undefined) {
    console.log(`the first size passed; the next larger, ${sizeKey(second)}, is run as well so the engine runs end to end at two sizes`)
    records.push(...(await searchOutline(config, [second], seeds)))
  }
  for (const r of records) {
    console.log(`${sizeKey(r)}  identity ${r.identity}`)
    for (const s of r.seeds) console.log(`  seed ${s.seed}: ${s.verdict}${s.failing.length > 0 ? ` - ${s.failing.join("; ")}` : ""}`)
  }
  console.log(`records: ${path.join(config.dir, SIZE_SEARCH_FILE)}`)
  console.log("DONE")
  process.exit(0)
} catch (error) {
  console.error(`REFUSED: ${error instanceof Error ? error.message : String(error)}`)
  process.exit(2)
}
