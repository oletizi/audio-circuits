/**
 * `bun tools/pcb/run-layout-cli.ts <board-dir> <seed> [<seed> ...]` - what `make -C <board-dir> pcb-run SEEDS="1 2"`
 * runs (`./run-layout.ts`).
 *
 * RESUMABLE: a seed whose `runs/<seed>/run.json` already exists is skipped and said to be skipped, so relaunching an
 * interrupted batch continues it. A long batch is launched detached (`nohup make -C <board-dir> pcb-run SEEDS="..." >
 * run.log 2>&1 &`).
 *
 * Exit 0 when every run was made (whatever its verdict: a verdict is a record, not a failure of the runner); exit 2
 * on a refusal (no engine, a stale approval, an input that would not load), with its message.
 */
import fs from "node:fs"
import path from "node:path"
import { loadPcbBoardConfig } from "./board-config.ts"
import { MANIFEST_FILE, RUNS_DIR, runLayout } from "./run-layout.ts"

const [dir, ...rest] = process.argv.slice(2)
// `--from-placement <board> <seed>`: the steps after seeding on an already placed board (RunOptions.fromPlacement).
const fromAt = rest.indexOf("--from-placement")
const fromPlacement = fromAt < 0 ? undefined : rest[fromAt + 1]
const seedArgs = fromAt < 0 ? rest : rest.filter((_, i) => i !== fromAt && i !== fromAt + 1)
if (dir === undefined || seedArgs.length === 0 || (fromAt >= 0 && (fromPlacement === undefined || seedArgs.length !== 1))) {
  console.error('usage: bun tools/pcb/run-layout-cli.ts <board-dir> <seed> [<seed> ...]   (make -C <board-dir> pcb-run SEEDS="1 2 3 4")')
  console.error("       bun tools/pcb/run-layout-cli.ts <board-dir> --from-placement <placed.kicad_pcb> <seed>   (no seeding; one seed)")
  process.exit(2)
}
const seeds = seedArgs.map((s) => {
  if (!/^\d+$/.test(s)) {
    console.error(`seed ${JSON.stringify(s)} is not a non-negative integer`)
    process.exit(2)
  }
  return Number(s)
})

try {
  const config = loadPcbBoardConfig(dir)
  const todo = seeds.filter((seed) => {
    const done = fs.existsSync(path.join(config.dir, RUNS_DIR, String(seed), MANIFEST_FILE))
    if (done) console.log(`SKIP seed ${seed}: ${RUNS_DIR}/${seed}/${MANIFEST_FILE} exists`)
    return !done
  })
  for (const seed of todo) {
    console.log(`RUN  seed ${seed}`)
    const [run] = await runLayout(config, [seed], fromPlacement === undefined ? {} : { fromPlacement: path.resolve(fromPlacement) })
    if (run === undefined) throw new Error(`runLayout returned no run for seed ${seed}`)
    console.log(`     verdict ${run.verdict}${run.stoppedAt === null ? "" : `, stopped at ${run.stoppedAt}`}  (${path.join(run.dir, MANIFEST_FILE)})`)
    for (const check of run.checks) console.log(`       ${check.status.padEnd(15)} ${check.name}: ${check.detail.split("\n")[0]}`)
  }
  console.log("DONE")
} catch (error) {
  console.error(`REFUSED: ${error instanceof Error ? error.message : String(error)}`)
  process.exit(2)
}
