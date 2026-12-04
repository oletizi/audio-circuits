/**
 * KiCad SCHEMATIC PARITY, JUDGED PER FINDING (controller ruling R40, CR-SEED-PARITY-PER-FINDING in
 * docs/h7-seed-prototype/decisions.md).
 *
 * KiCad 10.0.5's parity reports a false `net_conflict` ("No corresponding pin found in schematic") for every pad on an
 * auto-named net of the h7 board (upstream issue 26065, fixed for 10.0.9; measured on this branch in plan 2 Task 6d,
 * commit b71235a4, and recorded in decisions.md's Task 6d findings). The link to the schematic stays (amendment 2), so
 * parity still runs; this module decides, FINDING BY FINDING, which of its findings are excused:
 *
 * - a `net_conflict` naming one pad ("PTH pad <n> [<net>] of <ref>", or "Pad <n> [<net>] of <ref> on <layer>") is excused only when, for that exact pad, the
 *   board carries the named net, the model check (`./board-model-check.ts`) reports nothing against the pad, and the
 *   model's net for it pairs with that board net (`netCorrespondence`) - or the model leaves the pad NC and the board's
 *   net is KiCad's `unconnected-(...)` on that pad alone. The excuse is written out: the pad, both nets, and the ruling;
 * - every other finding, of any type, and any net_conflict the model does not bear out pad by pad, is not excused.
 *
 * Never a blanket ignore by type or count. KiCad caps each finding type at 199 per report (Task 6d's finding), so
 * findings past the cap are never seen here; the model check, which is uncapped, is what covers them.
 */
import { boardAgainstModel, netCorrespondence, readBoardFootprints } from "./board-model-check.ts"
import type { ReportItem } from "./drc-report.ts"
import { modelParts } from "./model-board.ts"
import type { ModelBoardInputs } from "./model-source.ts"

export const PARITY_RULING = "CR-SEED-PARITY-PER-FINDING"

export interface ExcusedFinding {
  readonly item: ReportItem
  readonly reason: string
}

export interface ParityJudgement {
  readonly excused: readonly ExcusedFinding[]
  readonly unexcused: readonly ReportItem[]
}

/** KiCad 10.0.5's item text: "PTH pad 1 [<net>] of C3" for a through-hole pad, "Pad 7 [<net>] of U12 on F.Cu" for SMD. */
const PAD = /[Pp]ad (\S+) \[(.*)\] of (\S+?)(?: on \S+)?$/
const UNCONNECTED = /^unconnected-\(/

/**
 * KiCad writes some characters of a net name into the board file as tokens ("Net-(U15-NR{slash}SS)", decisions.md
 * R29) and prints them plainly in a DRC report ("Net-(U8-MC/SCL/FMT)", measured on the h7 board). The report's name is
 * compared with the board's after these tokens are read back; any other text is compared as written.
 */
const KICAD_TOKENS: readonly (readonly [string, string])[] = [
  ["{slash}", "/"], ["{backslash}", "\\"], ["{colon}", ":"], ["{dblquote}", "\""], ["{lt}", "<"], ["{gt}", ">"], ["{bar}", "|"],
]
const unescaped = (net: string): string => KICAD_TOKENS.reduce((s, [token, ch]) => s.split(token).join(ch), net)

/** Each parity finding excused or not, as the module comment says. */
export function excuseParity(items: readonly ReportItem[], boardPath: string, model: ModelBoardInputs): ParityJudgement {
  const parts = modelParts(model.network, model.designators, model.refs, model.context)
  const footprints = readBoardFootprints(boardPath)
  const onBoard = footprints.filter((f) => model.refs.includes(f.ref))
  const pairs = netCorrespondence(parts, onBoard)
  const check = boardAgainstModel(boardPath, model.network, model.designators, model.refs, model.context)
  const disputed = new Set([
    ...check.padNetMismatches, ...check.ncConnected, ...check.missingPads, ...check.extraPads, ...check.exemptPadsNetted,
  ].map((p) => `${p.ref}/${p.pad}`))
  const wrongParts = new Set([...check.missingParts, ...check.extraParts, ...check.footprintMismatches.map((m) => m.ref)])
  const netSize = new Map<string, number>()
  for (const f of footprints) for (const p of f.pads) if (p.net !== "") netSize.set(p.net, (netSize.get(p.net) ?? 0) + 1)

  const excused: ExcusedFinding[] = []
  const unexcused: ReportItem[] = []
  for (const item of items) {
    const named = item.items?.length === 1 ? item.items[0]?.description.match(PAD) : null
    const reason = ((): string | undefined => {
      if (item.type !== "net_conflict" || named === null || named === undefined) return undefined
      const [, pad, net, ref] = named
      if (pad === undefined || net === undefined || ref === undefined || wrongParts.has(ref) || disputed.has(`${ref}/${pad}`)) return undefined
      const boardPads = onBoard.find((f) => f.ref === ref)?.pads.filter((p) => p.number === pad) ?? []
      const boardNet = boardPads[0]?.net
      if (boardNet === undefined || boardPads.some((p) => p.net !== boardNet) || unescaped(boardNet) !== net) return undefined
      const connection = parts.find((p) => p.ref === ref)?.padConnections.get(pad)
      if (connection === undefined) return undefined
      if (connection.kind === "nc") {
        if (!UNCONNECTED.test(boardNet) || netSize.get(boardNet) !== 1) return undefined
        return `${ref} pad ${pad}: board net "${boardNet}" is KiCad's own net for that pad alone, and the model leaves the pad NC; excused by model parity, ${PARITY_RULING}`
      }
      if (pairs.get(connection.net) !== boardNet) return undefined
      return `${ref} pad ${pad}: board net "${boardNet}", model net "${connection.net}", which the model check pairs with it; excused by model parity, ${PARITY_RULING}`
    })()
    if (reason === undefined) unexcused.push(item)
    else excused.push({ item, reason })
  }
  return { excused, unexcused }
}
