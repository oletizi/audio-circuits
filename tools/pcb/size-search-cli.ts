/**
 * `bun tools/pcb/size-search-cli.ts <board-dir> --seeds 1,2,3,4 --jobs <n>` - the outline size search
 * (`./size-search.ts`). `--jobs` is required (no default): how many of a size's seeds run at once, each in its own
 * process (controller ruling R25).
 *
 * The board's geometry module (pcb-board.json `geometry`) exports `OUTLINE_SEARCH`, board name to `{ panelSide,
 * maxDepth, stepMm, lowerBound(board, intent) }`; the lower bound is computed by the module from the committed board and
 * the approved intent on every launch, never typed here. `outlineCandidates` turns it into the sizes.
 *
 * THE ENGINE RUNS END TO END AT AT LEAST TWO SIZES (Task 10 step 2): once a size passes, larger sizes are run one at a
 * time until two sizes have a seed whose run went through every step (not stopped at an engine step).
 *
 * RESUMABLE BY IDENTITY (`./size-search.ts`): relaunching continues. A long search is launched detached:
 * `nohup bun tools/pcb/size-search-cli.ts <board-dir> --seeds 1,2,3,4 --jobs 4 > size-search.log 2>&1 &`.
 *
 * EXIT: 0 when a passing size was found; 3 when every candidate size was judged by the engine and none passed (the
 * envelope is exhausted); 2 on a refusal, including `SEARCH STOPPED`: a size at which no seed passed and some seed's
 * run refused, so nobody judged it (Task 10 review I-1). A stopped search resumes on relaunch and re-runs the refused
 * seeds. Since the search stops at a size it could not judge, every size recorded before a passing one was judged,
 * which is what the two-sizes rule below counts (review m-3).
 */
import path from "node:path"
import { boardPath, loadPcbBoardConfig, PCB_BOARD_FILE } from "./board-config.ts"
import { outlineCandidates, SEARCH_STOPPED, searchOutline, SIZE_SEARCH_FILE, sizeKey, type SizeRecord } from "./size-search.ts"

export const OUTLINE_SEARCH_EXPORT = "OUTLINE_SEARCH"
/** The exit when every size was judged and none passed; distinct from 0 (found) and 2 (refused or stopped). */
const EXHAUSTED = 3

const isRecord = (v: unknown): v is Readonly<Record<string, unknown>> => typeof v === "object" && v !== null && !Array.isArray(v)

const num = (raw: Readonly<Record<string, unknown>>, key: string, where: string): number => {
  const v = raw[key]
  if (typeof v !== "number" || !Number.isFinite(v)) throw new Error(`${where}.${key} is not a number`)
  return v
}

const USAGE = "usage: bun tools/pcb/size-search-cli.ts <board-dir> --seeds 1,2,3,4 --jobs <n>"
const [dir, ...flags] = process.argv.slice(2)
const flagValues = new Map<string, string>()
for (let i = 0; i < flags.length; i += 2) {
  const name = flags[i]
  const value = flags[i + 1]
  if ((name !== "--seeds" && name !== "--jobs") || value === undefined || flagValues.has(name)) {
    console.error(`${USAGE}\n(unexpected or repeated argument ${JSON.stringify(name)})`)
    process.exit(2)
  }
  flagValues.set(name, value)
}
const seedList = flagValues.get("--seeds")
const jobsText = flagValues.get("--jobs")
if (dir === undefined || seedList === undefined) {
  console.error(USAGE)
  process.exit(2)
}
if (jobsText === undefined || !/^[1-9]\d*$/.test(jobsText)) {
  console.error(
    `${USAGE}\n--jobs <n> is required: how many of a size's seeds run at once, each in its own process (controller ruling R25). ` +
      "It has no default, because it is the load the machine carries; the placer is single-threaded, so up to one per core.",
  )
  process.exit(2)
}
const jobs = Number(jobsText)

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
  console.log(`seeds: ${seeds.join(",")}; jobs: ${jobs}`)

  const records: SizeRecord[] = [...(await searchOutline(config, candidates, seeds, { jobs }))]
  // A size counts toward "end to end at two sizes" only when some seed's run went through every step: a pass, or a
  // fail that was not stopped at an engine step (review m-3). Larger sizes are added one at a time until two count.
  const endToEnd = (r: SizeRecord): boolean => r.seeds.some((s) => s.verdict === "pass" || (s.verdict === "fail" && !s.failing.some((f) => f.startsWith("stopped: "))))
  let next = candidates.findIndex((c) => sizeKey(c) === sizeKey(records[records.length - 1] ?? c)) + 1
  while (records.some((r) => r.seeds.some((s) => s.verdict === "pass")) && records.filter(endToEnd).length < 2 && candidates[next] !== undefined) {
    const size = candidates[next]
    if (size === undefined) break
    console.log(`the engine has run end to end at ${records.filter(endToEnd).length} size(s); the next larger, ${sizeKey(size)}, is run as well`)
    records.push(...(await searchOutline(config, [size], seeds, { jobs })))
    next += 1
  }
  for (const r of records) {
    console.log(`${sizeKey(r)}  identity ${r.identity}`)
    for (const s of r.seeds) console.log(`  seed ${s.seed}: ${s.verdict}${s.failing.length > 0 ? ` - ${s.failing.join("; ")}` : ""}`)
  }
  console.log(`records: ${path.join(config.dir, SIZE_SEARCH_FILE)}`)
  if (records.some((r) => r.seeds.some((s) => s.verdict === "pass"))) {
    console.log("DONE: a passing size was found")
    process.exit(0)
  }
  console.log("DONE: every candidate size was judged by the engine and none passed; the envelope is exhausted")
  process.exit(EXHAUSTED)
} catch (error) {
  const message = error instanceof Error ? error.message : String(error)
  console.error(message.startsWith(SEARCH_STOPPED) ? message : `REFUSED: ${message}`)
  process.exit(2)
}
