/**
 * The h7 Seed stack's parts laid down (owner decision G357): parts that stand taller than the stack's 13.6 height limit
 * (`./layout/frame.ts` `heightLimit`, plan 4 Task 3's census) keep their part and take a footprint that lays them flat.
 * The circuit does not change: the same MPN, symbol, pins and nets; only the footprint.
 *
 * G357 as narrowed the same day: power U2 and io C87. The KEMET C326 (audio in C12, C17) stands 7.62 by KEMET's current
 * data and stays standing.
 */
import type { Network } from "../../lib/model/index.ts"

export interface LaidDown {
  readonly mpn: string
  /** The footprint it stood on, which the entry refuses to change from any other. */
  readonly from: string
  readonly to: string
  readonly why: string
}

export const LAID_DOWN: readonly LaidDown[] = [
  {
    mpn: "LM2940CT-12/NOPB",
    from: "Package_TO_SOT_THT:TO-220-3_Vertical",
    to: "Package_TO_SOT_THT:TO-220-3_Horizontal_TabDown",
    why: "standing 17.01 (TI SNVS769J p. 41, NDE0003B); laid tab-down it stands its 4.70 body (the same drawing, 0.175-0.185)",
  },
  {
    mpn: "S472M47Z5UP63K7R",
    from: "Capacitor_THT:C_Disc_D12.5mm_W5.0mm_P7.50mm",
    to: "h7_seed_stack:C_Disc_D12.0mm_W4.5mm_P7.50mm_LaidDown",
    why: "standing 16.8 (Vishay 28515 p. 4 and p. 2: 12.0 diameter over SH 4.8); laid flat it stands its 4.5 thickness",
  },
]

/** `network` with each LAID_DOWN part's footprint changed; refuses an entry whose part is absent or not on `from`. */
export function applyLaidDown(network: Network, table: readonly LaidDown[] = LAID_DOWN): Network {
  for (const e of table) {
    const parts = network.components.filter((c) => c.part?.mpn === e.mpn)
    if (parts.length === 0) throw new Error(`applyLaidDown: ${e.mpn} is not in the network; fix LAID_DOWN in circuits/h7-seed-stack/laid-down.ts`)
    const off = parts.find((c) => c.part?.footprint !== e.from)
    if (off !== undefined) throw new Error(`applyLaidDown: ${off.id} (${e.mpn}) is on ${off.part?.footprint ?? "no footprint"}, not ${e.from}; LAID_DOWN changes only the footprint it names`)
  }
  return {
    ...network,
    components: network.components.map((c) => {
      const e = table.find((x) => x.mpn === c.part?.mpn)
      return e === undefined || c.part === undefined ? c : { ...c, part: { ...c.part, footprint: e.to } }
    }),
  }
}
