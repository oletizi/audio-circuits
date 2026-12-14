// The CAT22 card's noise-reduction signals addition stage and the Dolby Tone switch on it,
// from the sheet data of circuits/cat22/sheet/summation-and-outputs.ts
// (src-loc-cat22-schematic, AOC441/3 Issue 4, LoC H-M 9-12).
//
// The addition stage starts at `summation_common_line`, the line the four mixing resistors
// Rn09 share (blocks/compressors.ts). Q530 follows it; Q531 inverts Q530's output and returns
// it through R537 and the clipping diodes D531/D532 to test point 58, which C531-C532 couple
// back to the common line. The NR signal leaves on pin 8. TONE_SWITCH carries D530 and its
// control line; the oscillator that drives pin 3 is not carried (sheet/exclusions.ts).
import { SUMMATION, TONE_SWITCH } from "../sheet/summation-and-outputs.ts"
import type { SheetBlock } from "../sheet/types.ts"

export const SUMMATION_BLOCKS: readonly SheetBlock[] = [SUMMATION, TONE_SWITCH]
