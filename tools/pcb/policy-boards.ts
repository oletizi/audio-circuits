/**
 * THE BOARDS A SHARED POLICY SERVES, found rather than listed: the directories beside the policy's own directory whose
 * `pcb-board.json` names that policy. A policy's per-board entries (`./route-argv.ts` per_board, `./required-rules.ts`)
 * are keyed by these basenames, and a key naming none of them is refused.
 */
import fs from "node:fs"
import path from "node:path"

const isRecord = (v: unknown): v is Readonly<Record<string, unknown>> => typeof v === "object" && v !== null && !Array.isArray(v)

/** The basenames of the boards whose `pcb-board.json` names `policyPath`: the directories beside the policy's own. */
export function policyBoards(policyPath: string): readonly string[] {
  const root = path.dirname(path.dirname(path.resolve(policyPath)))
  const out: string[] = []
  for (const d of fs.readdirSync(root).sort()) {
    const file = path.join(root, d, "pcb-board.json")
    if (!fs.existsSync(file)) continue
    const raw: unknown = JSON.parse(fs.readFileSync(file, "utf8"))
    if (!isRecord(raw) || typeof raw["policy"] !== "string" || typeof raw["basename"] !== "string") continue
    if (path.resolve(root, d, raw["policy"]) === path.resolve(policyPath)) out.push(raw["basename"])
  }
  return out
}

