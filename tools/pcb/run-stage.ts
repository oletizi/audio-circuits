/**
 * A LAYOUT RUN'S FIRST HALF: the board staged where the engine can work on it, made ready to seed, and seeded.
 *
 * `stageBoard` copies a board under the board's basename into a directory of its own, with every sibling KiCad and
 * the engine read: the project (the DRC floors and net classes), the custom rules, every schematic sheet (DRC's parity
 * finds the schematic by directory and basename), and the library tables with `${KIPRJMOD}` written out as the board
 * directory, since the stage sits at another depth and a relative library path would resolve to nothing.
 *
 * `prepareSeedInput` stages the committed (anchored) board and makes it a seed input:
 * - CONTROLLER RULING R30. Every owner-placed footprint (`BoardGeometry.ownerPlaced`, the h7 Seed prototype's J1 and
 *   J2) is treated exactly as an anchor: checked at its recorded pose, then LOCKED there by `placeAnchors`, which is a
 *   tool (KiCad's own pcbnew) and not a hand edit. A pose diff of every footprint then proves that only those
 *   footprints' lock flags changed. The seeder treats a locked footprint as placed, so without this it would move them.
 * - CONTROLLER RULING R33. The pinned seeder does not change a part's side (measured: `.tools/krt/py_placer/placement/
 *   writer.py` rewrites only `(at ...)`; `floorplan.py` reads `side` only to grade `zone_side`). So every unlocked
 *   part of a block that declares a side is put on that side BEFORE seeding, by `setSides` (KiCad's flip), from the
 *   intent's own `side` field. A locked part on the wrong side refuses: it is an anchor.
 * - THE ROTATIONS THE APPROVED RULES REQUIRE (placement-rules.json `orientations.required`, h7 Seed bench board plan
 *   Task 9 fix round 1): each named unlocked part turned to its rotation by `setOrientations` (`./orientation.ts`),
 *   and, when the rule states a text angle, its silkscreen keep-upright cleared and each silkscreen text not drawn at
 *   that angle set to it, about its own anchor (G345). A board whose rules declare none is unchanged.
 * - `requireSeedLocks` then refuses the input unless every anchor and every owner-placed part is at its pose and
 *   locked: the condition a run starts from.
 *
 * `seedPlacement` resolves the approved intent against that input and runs `place_seed.py` with the recorded argv.
 */
import fs from "node:fs"
import path from "node:path"
import { boardPath, type PcbBoardConfig } from "./board-config.ts"
import type { AnchorPose, BoardGeometry } from "./board-geometry.ts"
import { fill, loadEngine, runStep, template, type StepResult } from "./engine-invocations.ts"
import { loadBoardGeometry } from "./geometry-source.ts"
import { declaredPanelBoard, panelSelection, type PanelSelection } from "./panel-intent.ts"
import { anchorMismatches, placeAnchors, requireOwnerPlaced, setSides, writtenPoses } from "./place-anchors.ts"
import { orientationsOf, setOrientations } from "./orientation.ts"
import { checkArgv, literalRequired, operationPolicy } from "./policy-flags.ts"
import { resolveToFile } from "./resolved-intent.ts"

const LIBRARY_TABLES = ["fp-lib-table", "sym-lib-table"] as const

/** `source` staged as `<dest>/<basename>.kicad_pcb` beside the board's siblings. Returns the staged board. */
export function stageBoard(config: PcbBoardConfig, source: string, dest: string): string {
  fs.mkdirSync(dest, { recursive: true })
  const board = path.join(dest, `${config.basename}.kicad_pcb`)
  fs.copyFileSync(source, board)
  for (const suffix of [".kicad_pro", ".kicad_dru"]) {
    const sibling = path.join(config.dir, `${config.basename}${suffix}`)
    if (fs.existsSync(sibling)) fs.copyFileSync(sibling, path.join(dest, `${config.basename}${suffix}`))
  }
  for (const name of fs.readdirSync(config.dir)) {
    if (name.endsWith(".kicad_sch")) fs.copyFileSync(path.join(config.dir, name), path.join(dest, name))
  }
  for (const table of LIBRARY_TABLES) {
    const file = path.join(config.dir, table)
    if (!fs.existsSync(file)) continue
    fs.writeFileSync(path.join(dest, table), fs.readFileSync(file, "utf8").split("${KIPRJMOD}").join(config.dir))
  }
  return board
}

const geometryOf = async (config: PcbBoardConfig): Promise<BoardGeometry | undefined> =>
  config.geometry === undefined ? undefined : loadBoardGeometry(config)

/** The anchors and owner-placed parts a run must find locked at their poses. */
async function lockedPoses(config: PcbBoardConfig): Promise<readonly AnchorPose[]> {
  const geometry = await geometryOf(config)
  return geometry === undefined ? [] : [...geometry.anchors, ...(geometry.ownerPlaced ?? [])]
}

/** Refuses a seed input on which an anchor or an owner-placed part is off its pose or unlocked. */
export async function requireSeedLocks(config: PcbBoardConfig, boardText: string, where: string): Promise<void> {
  const problems = anchorMismatches(boardText, where, await lockedPoses(config))
  if (problems.length > 0) {
    throw new Error(
      `${where}: a run does not start from this board - an anchor or an owner-placed part is not locked at its pose:\n  ${problems.join("\n  ")}\n` +
        "The seeder moves every unlocked part; an owner-placed part is an anchor (controller ruling R30).",
    )
  }
}

/** The intent's blocks that declare a side, as the refs each names, matched against the board's references. */
function sideWants(config: PcbBoardConfig, refs: readonly string[]): ReadonlyMap<string, "top" | "bottom"> {
  if (config.intent === undefined) throw new Error(`${config.dir}/pcb-board.json declares no "intent"; a run seeds only against an approved intent`)
  const intent: unknown = JSON.parse(fs.readFileSync(config.intent, "utf8"))
  const blocks = typeof intent === "object" && intent !== null ? Reflect.get(intent, "blocks") : undefined
  if (!Array.isArray(blocks)) throw new Error(`${config.intent} carries no blocks array`)
  const wants = new Map<string, "top" | "bottom">()
  for (const block of blocks) {
    const side: unknown = typeof block === "object" && block !== null ? Reflect.get(block, "side") : undefined
    if (side === undefined) continue
    if (side !== "F" && side !== "B") throw new Error(`${config.intent}: a block declares side ${JSON.stringify(side)}, neither "F" nor "B"`)
    const patterns: unknown = Reflect.get(block, "refs")
    if (!Array.isArray(patterns)) continue
    for (const pattern of patterns) {
      if (typeof pattern !== "string") throw new Error(`${config.intent}: a block's refs entry is not a string`)
      const glob = new Bun.Glob(pattern)
      for (const ref of refs) {
        if (!glob.match(ref)) continue
        const want = side === "B" ? "bottom" : "top"
        const prior = wants.get(ref)
        if (prior !== undefined && prior !== want) throw new Error(`${config.intent}: ${ref} is in blocks declaring both sides`)
        wants.set(ref, want)
      }
    }
  }
  return wants
}

export interface PreparedInput {
  readonly board: string
  /** The owner-placed footprints this preparation locked (R30). */
  readonly ownerPlaced: string[]
  /** The footprints put on their block's side before seeding (R33). */
  readonly flipped: string[]
  /** The footprints the approved rules give a rotation, set before seeding (`./orientation.ts`); a locked one is only checked. */
  readonly turned: string[]
}

export async function prepareSeedInput(config: PcbBoardConfig, workDir: string, repoRoot: string): Promise<PreparedInput> {
  if (!fs.existsSync(repoRoot)) throw new Error(`${repoRoot} does not exist`)
  const board = stageBoard(config, boardPath(config), path.join(workDir, "seed-input"))
  const geometry = await geometryOf(config)
  const owner = geometry?.ownerPlaced ?? []
  const before = writtenPoses(fs.readFileSync(board, "utf8"), board)
  if (owner.length > 0) {
    requireOwnerPlaced(fs.readFileSync(board, "utf8"), board, geometry?.anchors ?? [], owner)
    placeAnchors(board, owner)
    const after = writtenPoses(fs.readFileSync(board, "utf8"), board)
    const ownerRefs = new Set(owner.map((o) => o.ref))
    const drift: string[] = []
    if (after.length !== before.length) drift.push(`${before.length} footprints before locking, ${after.length} after`)
    for (const p of after) {
      const was = before.find((b) => b.ref === p.ref && b.x === p.x && b.y === p.y && b.rotation === p.rotation && b.side === p.side)
      if (was === undefined) drift.push(`${p.ref}: its pose changed when the owner-placed parts were locked`)
      else if (was.locked !== p.locked && !ownerRefs.has(p.ref)) drift.push(`${p.ref}: its lock changed and it is not owner-placed`)
    }
    if (drift.length > 0) throw new Error(`${board}: locking the owner-placed parts changed more than their lock flags:\n  ${drift.join("\n  ")}`)
  }
  const current = writtenPoses(fs.readFileSync(board, "utf8"), board)
  const wants = sideWants(config, current.map((p) => p.ref))
  const sides: { ref: string; side: "top" | "bottom" }[] = []
  for (const p of current) {
    const want = wants.get(p.ref)
    if (want === undefined || want === p.side) continue
    if (p.locked) throw new Error(`${board}: ${p.ref} is locked on the ${p.side} and its block declares the ${want}. An anchor never moves; the intent and the anchor disagree, and that is the owner's to settle.`)
    sides.push({ ref: p.ref, side: want })
  }
  setSides(board, sides)
  // The rotations the approved rules require (placement-rules.json orientations.required; ./orientation.ts), set
  // before seeding because the engine has no rotation rule and its seeder keeps an input rotation that fits.
  const orientations = config.rules === undefined ? [] : orientationsOf(config.rules)
  setOrientations(board, orientations)
  await requireSeedLocks(config, fs.readFileSync(board, "utf8"), board)
  return { board, ownerPlaced: owner.map((o) => o.ref), flipped: sides.map((s) => s.ref), turned: orientations.map((o) => o.ref) }
}

/** The panel board the intent names, selected against `board`, or `undefined` for an intent naming none. */
export async function panelFor(config: PcbBoardConfig, board: string): Promise<PanelSelection | undefined> {
  if (config.intent === undefined) throw new Error(`${config.dir}/pcb-board.json declares no "intent"`)
  const name = declaredPanelBoard(JSON.parse(fs.readFileSync(config.intent, "utf8")), config.intent)
  if (name === undefined) return undefined
  const geometry = await geometryOf(config)
  if (geometry === undefined) throw new Error(`${config.intent} names panel board "${name}", and ${config.dir}/pcb-board.json declares no "geometry" to select it from`)
  return panelSelection(geometry, name, fs.readFileSync(board, "utf8"), board)
}

export interface Seeded {
  readonly board: string
  readonly resolved: string
  readonly step: StepResult
  readonly deviation: string
}

/**
 * The seeder REFUSED and wrote nothing: its one-line named refusal ("place_seed: REFUSED: ...", e.g. a cap Value the
 * decap plan cannot read, Task 10 fix round 2 M-a). The runner records it as the run's `stoppedAt`, so it reaches
 * run.json; any other failure to write a board is still thrown, unnamed failures being no refusal.
 */
export interface SeedRefused {
  readonly refused: string
  readonly step: StepResult
}

export const SEED_REFUSAL_MARK = "place_seed: REFUSED: "

/** The seeder's named refusal in its output, or null when it printed none. */
export function seedRefusalOf(output: string): string | null {
  const line = output.split("\n").find((l) => l.startsWith(SEED_REFUSAL_MARK))
  return line === undefined ? null : line.slice(SEED_REFUSAL_MARK.length).trim()
}

export async function seedPlacement(config: PcbBoardConfig, prepared: PreparedInput, seed: number, workDir: string, repoRoot: string): Promise<Seeded | SeedRefused> {
  if (!Number.isInteger(seed) || seed < 0) throw new Error(`seed ${seed} is not a non-negative integer`)
  if (config.intent === undefined || config.rules === undefined || config.policy === undefined) {
    throw new Error(`${config.dir}/pcb-board.json must declare "intent", "rules" and "policy" to seed`)
  }
  const engine = loadEngine(repoRoot)
  const resolved = resolveToFile(prepared.board, config.intent, path.join(workDir, "resolved-intent.json"), config.rules, await panelFor(config, prepared.board))
  const out = path.join(workDir, "seeded.kicad_pcb")
  const t = template(engine, "seeding", "seed from the intent, discarding the existing placement")
  const policy = operationPolicy(config.policy, "place")
  const extra = ["--seed", String(seed), ...literalRequired(policy)]
  const argv = [...fill(engine, t, { input: prepared.board, output: out, intent: resolved }), ...extra]
  checkArgv(policy, argv.slice(2), config.policy, true)
  const step = runStep("place-seed", argv, path.join(repoRoot, t.cwd), path.join(workDir, "logs"))
  if (!fs.existsSync(out)) {
    const refused = seedRefusalOf(step.output)
    if (refused !== null) return { refused, step }
    throw new Error(`place_seed.py wrote no board (exit ${String(step.exit)}); see ${step.log}`)
  }
  return { board: out, resolved, step, deviation: `appended ${extra.join(" ")}: --seed selects the candidate (policy place.allowed); ${literalRequired(policy).length > 0 ? `${literalRequired(policy).join(" ")} is placement-policy.json place.required` : "the policy requires no literal flag"}` }
}
