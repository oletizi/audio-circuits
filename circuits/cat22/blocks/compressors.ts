// The CAT22 card's four band compressors, from the sheet data of
// circuits/cat22/sheet/compressors.ts (src-loc-cat22-schematic, AOC441/3 Issue 4), with the
// band-off rule applied.
//
// The band-off rule (docs/cat22/decision.md, "Operator decisions, as made", item 5): a band
// that is off has its mixing resistor Rn09 removed. Nothing else changes; the band's
// compressor still runs, its output simply no longer reaches the common line. bandsOff
// [1, 2] is the studio trick, the lift of R109 and R209 (docs/cat22/modification.md).
//
// Every compressor carries five AOT resistors (Rn01, Rn02, Rn11, Rn12, Rn17) with no value
// by design; buildBlock throws for any not given in SuppliedValues.
import { COMPRESSORS } from "../sheet/compressors.ts"
import type { SheetBlock, SheetPart } from "../sheet/types.ts"

export type BandNumber = 1 | 2 | 3 | 4

export const BAND_NUMBERS: readonly BandNumber[] = [1, 2, 3, 4]

function compressorOf(band: BandNumber): SheetBlock {
  return COMPRESSORS[band - 1]
}

const isMix = (band: BandNumber) => (part: SheetPart): boolean => part.designator === `R${band}09`

// Band n's mixing resistor Rn09, as the sheet data carries it: pin a on the common line,
// pin b on the band's compressor output (its edge pin).
export function mixResistor(band: BandNumber): SheetPart {
  const found = compressorOf(band).parts.find(isMix(band))
  if (found === undefined) throw new Error(`compressor band ${band} carries no R${band}09`)
  return found
}

// The four compressor blocks, each band in `bandsOff` without its Rn09.
export function compressorBlocks(bandsOff: readonly BandNumber[]): readonly SheetBlock[] {
  return BAND_NUMBERS.map((band) => {
    const block = compressorOf(band)
    if (!bandsOff.includes(band)) return block
    return { ...block, parts: block.parts.filter((p) => !isMix(band)(p)) }
  })
}
