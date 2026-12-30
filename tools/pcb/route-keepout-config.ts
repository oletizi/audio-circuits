/**
 * A BOARD'S ROUTE KEEP-OUTS, AS ITS `pcb-board.json` DECLARES THEM (G370): `"routeKeepouts"`, a list of
 *
 * ```json
 * { "reference": "U2", "layer": "F.Cu", "keepPadRowOpen": true, "source": "G370" }
 * ```
 *
 * each asking the layout runner to draw a KiCad rule area forbidding tracks and vias on `layer` over the PLACED part's
 * courtyard, less its pad row when `keepPadRowOpen` (`./route-keepouts.ts` draws it, `./route-keepout.py` derives it).
 * It is a declaration of a runner step, not a criterion: what the board is judged by stays in its `.kicad_dru`, and the
 * policy must list the step (`ROUTE_KEEPOUT_OPERATION`) before a run draws one.
 *
 * Every key is required and none is defaulted: a missing `keepPadRowOpen` would have to guess whether the part's own
 * nets may reach its pads on that layer, and a missing `source` would leave a keep-out nobody can trace to a decision.
 * An unknown key is refused, as `./board-config.ts` refuses one, so a typo cannot read as "not declared".
 */

export interface RouteKeepoutDecl {
  /** The placed footprint's reference; its courtyard is read from the placed board, never from here. */
  readonly reference: string
  /** The copper layer the rule area is on. */
  readonly layer: "F.Cu" | "B.Cu"
  /** Leave a band over the part's pad row open (`./route-keepout.py`'s module comment says how it is derived). */
  readonly keepPadRowOpen: boolean
  /** The decision the keep-out carries out, e.g. "G370". */
  readonly source: string
}

/** The placement-policy operation that governs the step: a run draws no keep-out the approved policy does not list. */
export const ROUTE_KEEPOUT_OPERATION = "route-keepout"

const KEYS = ["reference", "layer", "keepPadRowOpen", "source"] as const

const isRecord = (v: unknown): v is Readonly<Record<string, unknown>> => typeof v === "object" && v !== null && !Array.isArray(v)

/** `raw` as the board's route keep-outs, or refused by name; `file` names where it came from. */
export function parseRouteKeepouts(raw: unknown, file: string): readonly RouteKeepoutDecl[] {
  if (!Array.isArray(raw) || raw.length === 0) {
    throw new Error(`${file}: "routeKeepouts" must be a non-empty list of { ${KEYS.join(", ")} }; a board with none leaves the key out.`)
  }
  const seen = new Set<string>()
  return raw.map((entry: unknown, i): RouteKeepoutDecl => {
    const where = `${file} routeKeepouts[${i}]`
    if (!isRecord(entry)) throw new Error(`${where} must be an object { ${KEYS.join(", ")} }.`)
    for (const key of Object.keys(entry)) {
      if (!KEYS.some((k) => k === key)) throw new Error(`${where}: unknown key "${key}". Known keys: ${KEYS.join(", ")}.`)
    }
    const reference = entry["reference"]
    const layer = entry["layer"]
    const open = entry["keepPadRowOpen"]
    const source = entry["source"]
    if (typeof reference !== "string" || reference === "") throw new Error(`${where}: "reference" must be the placed part's reference, e.g. "U2".`)
    if (layer !== "F.Cu" && layer !== "B.Cu") throw new Error(`${where}: "layer" must be "F.Cu" or "B.Cu", got ${JSON.stringify(layer)}.`)
    if (typeof open !== "boolean") {
      throw new Error(`${where}: "keepPadRowOpen" must be true or false. It is not defaulted: it decides whether the part's own nets may reach its pads on ${layer}.`)
    }
    if (typeof source !== "string" || source === "") throw new Error(`${where}: "source" must name the decision the keep-out carries out, e.g. "G370".`)
    const key = `${reference} ${layer}`
    if (seen.has(key)) throw new Error(`${where}: ${reference} on ${layer} is declared twice; one part has one keep-out per layer.`)
    seen.add(key)
    return { reference, layer, keepPadRowOpen: open, source }
  })
}

/** The rule area's name on the board: how the post-route check finds it, and how a re-run replaces it. */
export function routeKeepoutName(decl: RouteKeepoutDecl): string {
  return `route keepout: ${decl.reference} ${decl.layer} (${decl.source})`
}
