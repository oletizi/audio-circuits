/**
 * The two circuits the bench packet carries, declared once: where each one's
 * procedure and committed sheet are, and the cautions that must reach paper
 * before the first part is fitted.
 *
 * `cautions` are strings that must appear in the circuit's printed pages ahead
 * of the first build stage (`packet.ts` refuses to print otherwise). They are
 * chosen from what each `BENCH.md` and `*.packet.ts` already say, so a caution
 * here is a pointer at printed text, not a second copy of the advice.
 */
import type { CopperheadIntent } from "../draught/intent-from-network.ts"
import type { BuildStage } from "./stages.ts"
import { drawingIntent as lfoIntent } from "../../circuits/cmos-chaos-lfo/cmos-chaos-lfo.drawing.ts"
import { drawingIntent as driveIntent } from "../../circuits/vco-current-drive/vco-current-drive.drawing.ts"
import { DESIGNATORS as LFO_DESIGNATORS } from "../../circuits/cmos-chaos-lfo/cmos-chaos-lfo.ts"
import { DESIGNATORS as DRIVE_DESIGNATORS } from "../../circuits/vco-current-drive/vco-current-drive.ts"
import { BUILD_STAGES as LFO_STAGES, FRONT_HEADINGS as LFO_FRONT } from "../../circuits/cmos-chaos-lfo/cmos-chaos-lfo.packet.ts"
import { BUILD_STAGES as DRIVE_STAGES, FRONT_HEADINGS as DRIVE_FRONT } from "../../circuits/vco-current-drive/vco-current-drive.packet.ts"

export interface PacketCircuit {
  /** The key `PacketTools.sheets` is addressed by. */
  readonly name: string
  readonly title: string
  /** Repository-relative path of the BENCH.md the procedure is printed from. */
  readonly benchPath: string
  /** Repository-relative path of the committed sheet whose page is printed. */
  readonly sch: string
  readonly stages: readonly BuildStage[]
  readonly frontHeadings: readonly string[]
  readonly intent: CopperheadIntent
  readonly designators: readonly string[]
  readonly cautions: readonly string[]
}

export const PACKET_CIRCUITS: readonly PacketCircuit[] = [
  {
    name: "cmos-chaos-lfo",
    title: "CMOS chaos LFO",
    benchPath: "docs/cmos-chaos-lfo/BENCH.md",
    sch: "drafted/cmos-chaos-lfo/cmos-chaos-lfo/cmos-chaos-lfo.kicad_sch",
    stages: LFO_STAGES,
    frontHeadings: LFO_FRONT,
    intent: lfoIntent(),
    designators: Object.values(LFO_DESIGNATORS),
    cautions: ["Designator collision.", "C1 to C5 must be film."],
  },
  {
    name: "vco-current-drive",
    title: "VCO current drive",
    benchPath: "docs/vco-current-drive/BENCH.md",
    sch: "drafted/vco-current-drive/vco-current-drive/vco-current-drive.kicad_sch",
    stages: DRIVE_STAGES,
    frontHeadings: DRIVE_FRONT,
    intent: driveIntent(),
    designators: Object.values(DRIVE_DESIGNATORS),
    cautions: ["Designator collision.", "C11 is non-polarized, and a polarized part there is a fault."],
  },
]
