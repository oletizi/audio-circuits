/**
 * Writes the fork point's pins (CR-BENCH-FORK-SNAPSHOT): the fitted network of a circuit directory, in canonical form
 * (`../equivalence.ts`), for each configuration the directory's `population.ts` exports as `CONFIGURATIONS` x {every
 * position pot, every position button}, and its DESIGNATORS. The box version has two configurations, seed-default and
 * board-codec, so the fork point has four pins; the bench has had seed-default alone since G343 (CR-BENCH-G343).
 *
 *   bun circuits/h7-seed-bench/fork/snapshot.ts <circuit-dir> <out-dir>
 *
 * The circuit directory is taken by PATH and its `board.ts`, `manifest.ts` and `population.ts` are imported dynamically, with
 * no static import, so this script can pin the box version (`circuits/h7-seed-prototype`) without the bench's code importing
 * it (tests/circuits/h7-seed-bench-isolation.test.ts). The board's builder is `h7SeedPrototype` in the box version and
 * `h7SeedBench` in the bench; exactly one must be exported. Run on the bench itself it re-derives a pin from the bench.
 */
import fs from "node:fs"
import path from "node:path"
import { canonicalNetwork } from "../equivalence.ts"
import type { ControlFits } from "../manifest.ts"
import type { Network } from "../../../lib/model/types.ts"

const BUILDER_NAMES: readonly string[] = ["h7SeedPrototype", "h7SeedBench"]

async function load(dir: string, file: string): Promise<Record<string, unknown>> {
  const full = path.join(dir, file)
  if (!fs.existsSync(full)) throw new Error(`${full} is not there: the snapshot needs ${file} in the circuit directory it is given. Not defaulted: a pin written from a different file would pass for the wrong reason.`)
  const module: unknown = await import(full)
  if (typeof module !== "object" || module === null) throw new Error(`${full} did not load as a module`)
  return Object.fromEntries(Object.entries(module))
}

function exported<T>(module: Record<string, unknown>, name: string, file: string, ok: (v: unknown) => v is T): T {
  const v = module[name]
  if (!ok(v)) throw new Error(`${file} does not export ${name} in the shape the snapshot needs`)
  return v
}

const isFunction = (v: unknown): v is (...args: never[]) => unknown => typeof v === "function"
const isNetwork = (v: unknown): v is Network =>
  typeof v === "object" && v !== null && "components" in v && Array.isArray(v.components) && "ports" in v && "blocks" in v
/**
 * The circuit directory's own manifest, configuration and fitted-network shapes, held opaque: the box version's
 * configurations (seed-default, board-codec) are not the bench's (seed-default), so neither module's types describe
 * the other's, and the snapshot only passes them through.
 */
type Manifest = object
type Fitted = (network: Network, manifest: Manifest, config: string) => Network
type WithFits = (manifest: Manifest, fits: ControlFits) => Manifest
const isManifest = (v: unknown): v is Manifest => typeof v === "object" && v !== null && "choices" in v && "alternatives" in v
const isFitted = (v: unknown): v is Fitted => typeof v === "function"
const isWith = (v: unknown): v is WithFits => typeof v === "function"
const isConfigurations = (v: unknown): v is readonly string[] => Array.isArray(v) && v.length > 0 && v.every((s) => typeof s === "string")
const isRecord = (v: unknown): v is Record<string, string> => typeof v === "object" && v !== null && Object.values(v).every((s) => typeof s === "string")

const POT: ControlFits = ["pot", "pot", "pot", "pot", "pot", "pot"]
const BUTTON: ControlFits = ["button", "button", "button", "button", "button", "button"]

export async function snapshot(circuitDir: string, outDir: string): Promise<readonly string[]> {
  const board = await load(circuitDir, "board.ts")
  const manifestModule = await load(circuitDir, "manifest.ts")
  const population = await load(circuitDir, "population.ts")
  const present = BUILDER_NAMES.filter((n) => n in board)
  if (present.length !== 1 || present[0] === undefined) {
    throw new Error(`${circuitDir}/board.ts must export exactly one of ${BUILDER_NAMES.join(", ")}; it exports ${present.length === 0 ? "none" : present.join(" and ")}`)
  }
  const build = exported(board, present[0], "board.ts", isFunction)
  const network = build()
  if (!isNetwork(network)) throw new Error(`${present[0]}() did not return a Network`)
  const manifest = exported(manifestModule, "MANIFEST", "manifest.ts", isManifest)
  const withFits = exported(manifestModule, "withControlFits", "manifest.ts", isWith)
  const fitted = exported(population, "fittedNetwork", "population.ts", isFitted)
  const configs = exported(population, "CONFIGURATIONS", "population.ts", isConfigurations)
  const designators = exported(board, "DESIGNATORS", "board.ts", isRecord)

  fs.mkdirSync(outDir, { recursive: true })
  const written: string[] = []
  const write = (name: string, value: unknown): void => {
    const file = path.join(outDir, name)
    fs.writeFileSync(file, `${JSON.stringify(value, null, 2)}\n`)
    written.push(file)
  }
  const fits: readonly (readonly [string, ControlFits])[] = [["pot", POT], ["button", BUTTON]]
  for (const config of configs) {
    for (const [fitName, fit] of fits) write(`${config}-${fitName}.json`, canonicalNetwork(fitted(network, withFits(manifest, fit), config)))
  }
  write("designators.json", designators)
  return written
}

if (import.meta.main) {
  const [circuitDir, outDir, ...extra] = process.argv.slice(2)
  if (circuitDir === undefined || outDir === undefined || extra.length > 0) {
    throw new Error("usage: bun circuits/h7-seed-bench/fork/snapshot.ts <circuit-dir> <out-dir>; both arguments are required and neither is defaulted")
  }
  for (const file of await snapshot(path.resolve(circuitDir), path.resolve(outDir))) console.log(file)
}
