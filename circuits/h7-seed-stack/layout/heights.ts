/**
 * Part heights for every footprint on the h7 Seed stack's six module boards (plan 4 Task 3), keyed by footprint name,
 * and the height census against the frame's limit (`./frame.ts`).
 *
 * - `above`: the body's height above the face the part sits on, at its data sheet's maximum.
 * - `below`: how far its leads reach past the opposite face.
 *
 * WHERE EACH ENTRY COMES FROM:
 * - every footprint the stack shares with the bench (all but the bus header's two): the bench's record
 *   (`circuits/h7-seed-bench/layout/heights.ts` `PART_HEIGHTS`), read from that module with its source, since the parts
 *   are the bench's parts;
 * - the bus header's two footprints, the ESQ -14 stand-ins: Samtec F-226 through `./frame.ts`'s `ESQ_14`. The body
 *   stands B above the board; the tail reaches A below the seating plane, so A less the board past the far face, and is
 *   NOT trimmed, because it is the contact that enters the next board's socket.
 *
 * A footprint with no record is refused by `heightsOf`, never given a sibling's figure. Where one footprint carries parts of
 * different heights, `MPN_HEIGHTS` gives each part's figure from the same record, and the census reads it.
 */
import { PART_HEIGHTS, type PartHeight } from "../../h7-seed-bench/layout/heights.ts"
import { SEED } from "../../h7-seed-bench/layout/seed-model.ts"
import { BENCH_SEATED } from "../../h7-seed-bench/layout/seat.ts"
import { drawnBoardNetwork } from "../drawing/networks.ts"
import { STACK_DESIGNATORS } from "../drawing/designators.ts"
import { BOARD_THICKNESS, ESQ_14, heightLimit, LEAD_PROTRUSION } from "./frame.ts"
import type { LaidOutBoard } from "./model-boards.ts"

const r3 = (v: number): number => Math.round(v * 1000) / 1000

const esq = (rows: string): PartHeight => ({
  above: ESQ_14.body.value,
  below: r3(ESQ_14.tail.value - BOARD_THICKNESS.value),
  source: `ESQ-1${rows}-14-G-D, ${ESQ_14.body.source} (body ${ESQ_14.body.value} above the board); ${ESQ_14.tail.source} (tail ${ESQ_14.tail.value} below the seating plane, ${r3(ESQ_14.tail.value - BOARD_THICKNESS.value)} past a ${BOARD_THICKNESS.value} board, untrimmed: it enters the next board's socket)`,
})

/** The bus header's footprints, which leave the far face by design. */
export const STACK_THROUGH_FOOTPRINTS: readonly string[] = [
  "Connector_PinSocket_2.54mm:PinSocket_2x20_P2.54mm_Vertical",
  "Connector_PinSocket_2.54mm:PinSocket_2x19_P2.54mm_Vertical",
]

/** The lead trim's bound past the far face (CR-SEED-LEAD-TRIM), for the laid-down parts' leads. */
const TRIMMED = LEAD_PROTRUSION.value

export const STACK_PART_HEIGHTS: Readonly<Record<string, PartHeight>> = {
  ...PART_HEIGHTS,
  // The laid-down footprints (G357; ../laid-down.ts). Sources: docs/h7-seed-stack/panel/sources/README.md, "Stack boards".
  "Package_TO_SOT_THT:TO-220-3_Horizontal_TabDown": {
    above: 4.7,
    below: TRIMMED,
    source: "ti-lm2940 (SNVS769J, re-fetched 2026-12-16) p. 41, NDE0003B side view: 0.175-0.185 [4.45-4.70] from the seating plane (the tab's back) to the body's top, the leads leaving at 0.105 [2.67] and bent down into the board within it; laid tab-down it stands 4.70. Leads trimmed to 1.4",
  },
  "h7_seed_stack:C_Disc_D12.0mm_W4.5mm_P7.50mm_LaidDown": {
    above: 4.5,
    below: TRIMMED,
    source: "vishay-s-series (Document 28515, 08-Sep-2025) p. 4: S472#47Z5UP6###R thickness 4.5 max.; laid flat it stands its thickness. Leads trimmed to 1.4",
  },
  "Connector_PinSocket_2.54mm:PinSocket_2x20_P2.54mm_Vertical": esq("20"),
  "Connector_PinSocket_2.54mm:PinSocket_2x19_P2.54mm_Vertical": esq("19"),
}

const DISC_5 = "Capacitor_THT:C_Disc_D5.0mm_W2.5mm_P2.50mm"

/**
 * Per-part heights where one footprint carries parts of different heights, so the census measures each part rather
 * than the footprint's tallest. Each figure is the one the bench's record for the footprint already gives for that MPN
 * (`PART_HEIGHTS["Capacitor_THT:C_Disc_D5.0mm_W2.5mm_P2.50mm"].source`, which cites kemet-goldmax-2003, tdk-fg and
 * vishay-k-series in circuits/h7-seed-bench/layout/sources.ts), except the KEMET C326: its 7.62 is KEMET's current
 * GoldMax 300 C0G data sheet (C1049, 8/5/2025, p. 3: outside kink, H from the seating plane, 0.300 (7.62) max.) and its
 * spec sheet for C326C161FAG5TA (H 7.62 max.), which supersede the 2003 catalogue's .350 body over a .260 kink. The
 * bench's record (frozen) keeps 15.49, and the census reads this figure.
 */
export const MPN_HEIGHTS: Readonly<Record<string, Readonly<Record<string, number>>>> = {
  [DISC_5]: {
    // Not the record's 15.49, which read KEMET's 2003 catalogue: KEMET's current data for this part (G357, narrowed).
    C326C161FAG5TA: 7.62,
    C320C111F3G5TA: 8.13,
    C315C101G1G5TA: 6.86,
    FG16C0G1H473JNT00: 6.0,
    K104K15X7RF53L2: 5.6,
    K102J15C0GF53L2: 5.6,
    K221J15C0GH5TL2: 5.6,
  },
}

/** A part's height above its face: its MPN's figure where its footprint has per-part figures, else the footprint's. */
export function partAbove(footprint: string, mpn: string | undefined, record: PartHeight): { readonly value: number; readonly why: string } {
  const byMpn = MPN_HEIGHTS[footprint]
  if (byMpn === undefined) return { value: record.above, why: record.source }
  const v = mpn === undefined ? undefined : byMpn[mpn]
  if (v === undefined) throw new Error(`heights: ${footprint} has per-part heights and ${mpn ?? "a part with no MPN"} is not among them (circuits/h7-seed-stack/layout/heights.ts MPN_HEIGHTS)`)
  return { value: v, why: `${mpn}, as the footprint's record gives it: ${record.source}` }
}

/** The seated Seed's top above the Seed board's face: the bench's seat (its PCB bottom) plus the module's tallest point. */
export const SEATED_SEED_TOP = {
  value: r3(BENCH_SEATED.zPcbBottom + SEED.tallestZ.value),
  source: `BENCH_SEATED.zPcbBottom ${BENCH_SEATED.zPcbBottom} (circuits/h7-seed-bench/layout/seat.ts) + SEED.tallestZ ${SEED.tallestZ.value} (${SEED.tallestZ.source})`,
} as const

/** Each footprint on a board with its height; refuses a footprint with no record. */
export function heightsOf(board: LaidOutBoard): Readonly<Record<string, PartHeight>> {
  const out: Record<string, PartHeight> = {}
  for (const c of drawnBoardNetwork(board).components) {
    const fp = c.part?.footprint
    if (fp === undefined) throw new Error(`heights: ${c.id} on the ${board} board has no footprint`)
    const h = STACK_PART_HEIGHTS[fp]
    if (h === undefined) throw new Error(`heights: ${fp} (${c.id}, the ${board} board) has no height on record in circuits/h7-seed-stack/layout/heights.ts; find its data sheet's figure, it is not taken from a sibling part`)
    out[fp] = h
  }
  return out
}

/** The Seed is at the back of the stack (spec, owner decision 3), so nothing stands behind the Seed board's back face. */
export const REARMOST: LaidOutBoard = "seed"

export interface CensusLine {
  readonly board: LaidOutBoard
  readonly ref: string
  /** The part's footprint; empty for the seated Seed, a module on J1 and J2 with no footprint of its own. */
  readonly footprint: string
  readonly face: "back" | "front"
  readonly height: number
  readonly limit: number | undefined
  readonly over: boolean
  readonly why: string
}

/**
 * Every part's height against the frame, per board and face. The back face (parts) against `heightLimit()`, except on the
 * rearmost board, which has nothing behind it; the front face (leads) against the lead trim, except the stack-through
 * tails. The seated Seed is counted on the Seed board. Nothing is changed by the census.
 */
export function heightCensus(board: LaidOutBoard): readonly CensusLine[] {
  const limit = board === REARMOST ? undefined : heightLimit()
  const lines: CensusLine[] = []
  for (const c of drawnBoardNetwork(board).components) {
    const fp = c.part?.footprint ?? ""
    const h = heightsOf(board)[fp]
    const ref = STACK_DESIGNATORS[c.id] ?? c.id
    if (h === undefined) continue
    const above = partAbove(fp, c.part?.mpn, h)
    lines.push({ board, ref, footprint: fp, face: "back", height: above.value, limit, over: limit !== undefined && above.value > limit, why: above.why })
    const through = STACK_THROUGH_FOOTPRINTS.includes(fp)
    lines.push({ board, ref, footprint: fp, face: "front", height: h.below, limit: through ? undefined : LEAD_PROTRUSION.value, over: !through && h.below > LEAD_PROTRUSION.value, why: through ? "stack-through tail, mated by design" : "lead, trimmed" })
  }
  if (board === "seed") {
    lines.push({ board, ref: "Seed", footprint: "", face: "back", height: SEATED_SEED_TOP.value, limit, over: limit !== undefined && SEATED_SEED_TOP.value > limit, why: SEATED_SEED_TOP.source })
  }
  return lines
}
