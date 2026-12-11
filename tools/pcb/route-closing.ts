/**
 * THE CLOSING PASS (h7 Seed bench board plan, Task 10, controller ruling R34f; docs/h7-seed-bench/decisions.md
 * CR-BENCH-ROUTE-CLOSING). After the whole-board pass, the nets that pass left open are routed once more at the
 * policy's fine grid, and EVERY other net on the board is excluded by a "!" pattern, so route.py treats it as hands-off
 * (R33c, R33d): the pass can add copper and cannot rip or re-route anything that is connected.
 *
 * WHY: measured on the 405 x 108 seed 1 placement, the whole-board pass at route.py's 0.1 mm grid left four /GND pour
 * islands its plane finalize could not strap round the fine-pitch copper; the same pass at 0.05 joined every island
 * but, with every net in its scope at the finer grid, left five signal nets open instead. Scoping the fine grid to what
 * is still open keeps the islands' remedy and takes away the nets it disturbed.
 *
 * Which nets are open is read from the whole-board pass's OWN JSON_SUMMARY_MIN (failed_single, open_single,
 * pad_pairs_open.nets, terminal_restores_broken), never typed; a summary that lacks a list, or caps one ("+N more"),
 * is refused, as the first-pass verdict is. The nets excluded are every other net with a pad on the board.
 */
import fs from "node:fs"
import { parseSexpr } from "../../lib/kicad/sexpr.ts"
import { copperLayersOf } from "./pour-read.ts"
import { readPads } from "./pour-read-pads.ts"
import { literalNetPattern } from "./route-order.ts"
import { isStringList, padPairNets, refuseCapped, summaryMinOf } from "./route-summary.ts"

const CLOSING_WHY =
  "Which nets the whole-board pass left open is then unknown, and the closing pass is not run on a guess (R34f): " +
  "including a connected net could re-route it, leaving out an open one would ship it open."

/**
 * The nets a route pass left open, from the last JSON_SUMMARY_MIN line of its log (module comment; parsing shared with
 * the first-pass verdict, ./route-summary.ts). Refused by name - the caller (./run-closing.ts) records the refusal and
 * the run carries on - when the line is missing or not JSON, a list is missing, or a list is capped.
 */
export function openNetsOf(routeLog: string, where: string): readonly string[] {
  const summary = summaryMinOf(routeLog, where, CLOSING_WHY)
  const lists = [summary["failed_single"], summary["open_single"], summary["terminal_restores_broken"], padPairNets(summary)]
  const named = lists.filter(isStringList)
  if (named.length !== lists.length) {
    throw new Error(
      `${where}: the whole-board pass's JSON_SUMMARY_MIN lacks failed_single, open_single, terminal_restores_broken or ` +
        `pad_pairs_open.nets as name lists. ${CLOSING_WHY}`,
    )
  }
  refuseCapped(named, where, CLOSING_WHY)
  return [...new Set(named.flat())].sort()
}

/** Every net with a pad on `board`, sorted. */
export function boardNets(board: string): readonly string[] {
  const root = parseSexpr(fs.readFileSync(board, "utf8"))
  const nets = new Set<string>()
  for (const pad of readPads(root, board, copperLayersOf(root, board), () => true)) if (pad.net !== null && pad.net !== "") nets.add(pad.net)
  return [...nets].sort()
}

/**
 * The closing pass's --nets: the open nets by literal name, then every other board net as a "!" pattern. Refuses an
 * open net the board does not carry (a summary from another board) and a net whose name starts with "!", which a
 * pattern cannot exclude literally (as secondPassNets refuses it).
 */
export function closingPassNets(open: readonly string[], allNets: readonly string[]): readonly string[] {
  const all = new Set(allNets)
  const missing = open.filter((n) => !all.has(n))
  if (missing.length > 0) throw new Error(`the whole-board pass names open net(s) ${missing.join(", ")} that are not on the board it routed; the closing pass is not built from another board's summary (R34f)`)
  const openSet = new Set(open)
  const excluded = allNets.filter((n) => !openSet.has(n))
  for (const n of [...open, ...excluded]) {
    if (n.startsWith("!")) throw new Error(`net "${n}" starts with "!"; the runner does not build a closing pass round a name a pattern cannot state literally (R34f)`)
  }
  return [...open.map(literalNetPattern), ...excluded.map((n) => `!${literalNetPattern(n)}`)]
}
