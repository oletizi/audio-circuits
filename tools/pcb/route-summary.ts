/**
 * READING A ROUTE PASS'S OWN VERDICT: the last JSON_SUMMARY_MIN line route.py prints, and the name lists in it that say
 * which nets the pass left open. Read by the first-pass verdict (./route-order.ts firstPassVerdict, R33c). The closing
 * pass's scope read it too until ruling R36; it now reads KiCad DRC (./closing-scope.ts), because route.py's cap below
 * refused that pass on every candidate with more than 20 open nets.
 *
 * Every way the line can fail to say what it must is refused by name, never guessed: no line, a line that is not JSON
 * (a truncated log), a line that is not an object, a list that is missing, and a list route.py capped ("+N more",
 * route_summary._names, name_cap 20), which no longer names every open net.
 *
 * NOT COVERED (decisions.md, fix round 4 RESIDUE, M3-1): route.py builds pad_pairs_open in a block that catches its own
 * exceptions and then reports an EMPTY list. Such a summary still carries the key and reads as "no open pad pairs", here
 * as in its one caller, the first-pass verdict; the final KiCad DRC still shows any net left open that way.
 */

const PREFIX = "JSON_SUMMARY_MIN: "

/** A name list route.py capped ("+N more"): it no longer names every net. */
export const CAPPED = /^\+\d+ more$/

export const isStringList = (x: unknown): x is readonly string[] => Array.isArray(x) && x.every((v) => typeof v === "string")

/**
 * The last JSON_SUMMARY_MIN object in `routeLog`. `where` names the log in a refusal; `why` says what a missing summary
 * would have to be guessed for, and so why it is refused rather than defaulted.
 */
export function summaryMinOf(routeLog: string, where: string, why: string): Readonly<Record<string, unknown>> {
  const line = routeLog.split("\n").filter((l) => l.startsWith(PREFIX)).at(-1)
  if (line === undefined) throw new Error(`${where}: the route pass printed no JSON_SUMMARY_MIN line. ${why}`)
  let parsed: unknown
  try {
    parsed = JSON.parse(line.slice(PREFIX.length))
  } catch (e) {
    throw new Error(`${where}: the route pass's last JSON_SUMMARY_MIN line is not JSON (${e instanceof Error ? e.message : String(e)}), a truncated log or a changed format. ${why}`)
  }
  if (typeof parsed !== "object" || parsed === null || Array.isArray(parsed)) throw new Error(`${where}: JSON_SUMMARY_MIN is not an object. ${why}`)
  return Object.fromEntries(Object.entries(parsed))
}

/** pad_pairs_open.nets from a summary, or undefined when it is not a name list. */
export function padPairNets(summary: Readonly<Record<string, unknown>>): readonly string[] | undefined {
  const pairs = summary["pad_pairs_open"]
  const nets = typeof pairs === "object" && pairs !== null && !Array.isArray(pairs) ? Object.fromEntries(Object.entries(pairs))["nets"] : undefined
  return isStringList(nets) ? nets : undefined
}

/** Refuses when any of the lists is capped (module comment). */
export function refuseCapped(lists: readonly (readonly string[])[], where: string, why: string): void {
  if (lists.some((l) => l.some((n) => CAPPED.test(n)))) {
    throw new Error(`${where}: a name list in the route pass's JSON_SUMMARY_MIN is capped ("+N more"), so it does not name every open net. ${why}`)
  }
}
