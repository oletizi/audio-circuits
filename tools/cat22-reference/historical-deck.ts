// Deck identity (acceptance a, plan docs/superpowers/plans/2026-12-12-cat22-control-voltage.md,
// Task 5 step 4b). For each driven level, at C3's stop in the finished run, writes:
// - <name>.historical.cir: the deck emitted by the historical worktree's own network.ts with C3's
//   measureStop settings (c3StopSettings);
// - <name>.launch.cir: the deck emitted by this tree's network.ts with controlVoltageSettings.
// Both go through emit-transient-deck.ts with the same stimulus. historical-deck.sh owns the
// worktree and prints the diffs.
//   bun tools/cat22-reference/historical-deck.ts <historical worktree> <decks dir>
import { mkdirSync, writeFileSync } from "node:fs"
import * as path from "node:path"
import type { TransientSettings } from "../../lib/sim/transient-stimulus.ts"
import { CONTROL_VOLTAGE_OUT_DIR, controlVoltageLogPath } from "./control-voltage-jobs.ts"
import { controlVoltageSettings, CV_FREQUENCY_HZ } from "./control-voltage-measure.ts"
import { loadControlVoltageRun } from "./control-voltage-run.ts"
import { POINTS_PER_CYCLE, SAVE_MARGIN_STEPS, WINDOW_CYCLES } from "./settled.ts"

const ROOT = path.resolve(import.meta.dir, "../..")
const EMITTER = "tools/cat22-reference/emit-transient-deck.ts"

// C3's settings at a stop, by measureStop's formula in settled.ts (private there, and unchanged
// since 98fa6eba): ruling R2.
export function c3StopSettings(stopSeconds: number): TransientSettings {
  const period = 1 / CV_FREQUENCY_HZ
  const step = period / POINTS_PER_CYCLE
  const stopCycles = Math.round(stopSeconds * CV_FREQUENCY_HZ)
  return {
    stepSeconds: step, stopSeconds: stopCycles * period, maxStepSeconds: step,
    saveFromSeconds: Math.max(0, (stopCycles - 2 * WINDOW_CYCLES) * period - SAVE_MARGIN_STEPS * step),
  }
}

export function amplitudeOf(inputDbv: number): number {
  return Math.SQRT2 * 10 ** (inputDbv / 20)
}

function emit(root: string, amplitude: number, s: TransientSettings): string {
  const args = [amplitude, s.stepSeconds, s.stopSeconds, s.saveFromSeconds, s.maxStepSeconds].map(String)
  const run = Bun.spawnSync(["bun", EMITTER, ...args], { cwd: root })
  if (run.exitCode !== 0) throw new Error(`${root}: ${EMITTER} failed: ${run.stderr.toString().trim()}`)
  return run.stdout.toString()
}

function main(): void {
  const [worktree, decks] = process.argv.slice(2)
  if (worktree === undefined || decks === undefined) throw new Error("historical-deck: expected <historical worktree> <decks dir>")
  mkdirSync(decks, { recursive: true })
  const set = loadControlVoltageRun(CONTROL_VOLTAGE_OUT_DIR)
  const missing: string[] = []
  for (const loaded of set.runs) {
    if (loaded.run.kind !== "driven") continue
    const name = path.basename(controlVoltageLogPath(loaded.run), ".jsonl")
    if (loaded.c3Stop === null) {
      missing.push(`${name}: C3's rule did not hold by 4 s; no C3 stop to compare`)
      continue
    }
    const stop = loaded.c3Stop.stopSeconds
    const amplitude = amplitudeOf(loaded.run.inputDbv)
    writeFileSync(path.join(decks, `${name}.historical.cir`), emit(path.resolve(worktree), amplitude, c3StopSettings(stop)))
    writeFileSync(path.join(decks, `${name}.launch.cir`), emit(ROOT, amplitude, controlVoltageSettings(stop)))
    console.log(`${name}: C3's stop ${stop} s, amplitude ${amplitude} V`)
  }
  if (missing.length > 0) throw new Error(`historical-deck: ${missing.join("; ")}`)
}

if (import.meta.main) main()
