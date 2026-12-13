/**
 * THE CLOSING PASS (h7 Seed bench board plan, Task 10, controller rulings R34f and R36; docs/h7-seed-bench/decisions.md
 * CR-BENCH-ROUTE-CLOSING and CR-BENCH-ROUTE-CLOSING-SCOPE). After the whole-board pass, the nets that pass left open are
 * routed once more at the policy's fine grid, and EVERY other net on the board is excluded by a "!" pattern, so route.py
 * treats it as hands-off (R33c, R33d): the pass can add copper and cannot rip or re-route anything that is connected.
 *
 * WHY: measured on the 405 x 108 seed 1 placement, the whole-board pass at route.py's 0.1 mm grid left four /GND pour
 * islands its plane finalize could not strap round the fine-pitch copper; the same pass at 0.05 joined every island
 * but, with every net in its scope at the finer grid, left five signal nets open instead. Scoping the fine grid to what
 * is still open keeps the islands' remedy and takes away the nets it disturbed.
 *
 * Which nets are open is read from KiCad DRC on the whole-board pass's board (./closing-scope.ts, R36), never typed and
 * no longer from route.py's JSON_SUMMARY_MIN, whose name lists are capped at 20. The nets excluded are every other net
 * with a pad on the board.
 */
import fs from "node:fs"
import { parseSexpr } from "../../lib/kicad/sexpr.ts"
import { copperLayersOf } from "./pour-read.ts"
import { readPads } from "./pour-read-pads.ts"
import { literalNetPattern } from "./route-order.ts"

/** Every net with a pad on `board`, sorted. */
export function boardNets(board: string): readonly string[] {
  const root = parseSexpr(fs.readFileSync(board, "utf8"))
  const nets = new Set<string>()
  for (const pad of readPads(root, board, copperLayersOf(root, board), () => true)) if (pad.net !== null && pad.net !== "") nets.add(pad.net)
  return [...nets].sort()
}

/**
 * The closing pass's --nets: the open nets by literal name, then every other board net as a "!" pattern. Refuses an
 * open net the board does not carry (a scope read from another board) and a net whose name starts with "!", which a
 * pattern cannot exclude literally (as secondPassNets refuses it).
 */
export function closingPassNets(open: readonly string[], allNets: readonly string[]): readonly string[] {
  const all = new Set(allNets)
  const missing = open.filter((n) => !all.has(n))
  if (missing.length > 0) throw new Error(`the closing scope names open net(s) ${missing.join(", ")} that are not on the board the whole-board pass routed; the closing pass is not built from another board's scope (R34f, R36)`)
  const openSet = new Set(open)
  const excluded = allNets.filter((n) => !openSet.has(n))
  for (const n of [...open, ...excluded]) {
    if (n.startsWith("!")) throw new Error(`net "${n}" starts with "!"; the runner does not build a closing pass round a name a pattern cannot state literally (R34f)`)
  }
  return [...open.map(literalNetPattern), ...excluded.map((n) => `!${literalNetPattern(n)}`)]
}
