// The Dolby CAT22 noise reduction card as one network.
//
// Authority: src-loc-cat22-schematic cat22-aoc441-3-i4, "Drawing no AOC441/3 - Cat. 22 Noise
// Reduction Module Circuit, Test Point Locations", issue log ending at Issue 4 (LoC). Every
// part comes from the part-by-part reading of that scan in circuits/cat22/sheet/; the reading
// notes are docs/cat22/transcription.md and transcription-outputs.md.
//
// Carried: every part of the regions input_stages, filter_driver, band1_filter,
// band2_derivation, band3_filter, band4_filter, compressor_band1-4, summation, tone_switch,
// output2_amplifier, meter_amplifier, line_amplifier and power_supply, at nominal printed
// values (circuits/cat22/build.ts).
//
// Not carried across (sheet/exclusions.ts, NOT_CARRIED):
// - the Dolby tone oscillator and its logic (LoC C-J 1-4), every designator of that region
//   except R830, the pin 3 pull-up carried in the tone switch. Dolby Tone is modelled off;
//   pins A and 1 reach only that region (UNCARRIED_PINS);
// - the mode switches S1 and S2, drawn outside the card ("Switches mounted externally"): the
//   record or playback mode is set by what is connected to pins 7 and 9.
// R537's far end is traced (Q531's collector, test point 60; transcription.md, U11), so it is
// carried, not left open.
//
// Every part with no value on the sheet (the 21 AOT resistors, R502, and the type of the
// unlabelled meter transistor ?M9-1) is taken from `supplied`; there are no defaults and the
// build throws for a missing one. Printed semiconductor types map to registered models through
// circuits/cat22/type-models.ts; types with no model yet (BFR40, BFR80, IS920 and the BZY88
// zeners, all off the noise-reduction path) are built but throw if a simulation reaches them
// (docs/cat22/devices.md). The compressors' SFD108 (Dn07) has an Estimated model.
//
// So the stock composition cannot be simulated: it carries the line amplifier and the power
// supply. The operator chose route (b), composition options, in
// docs/cat22/unresolved-card-model.md, U31: the "encoder" composition (composition.ts) leaves
// out the line amplifier, the power supply and the meter amplifier, takes its rails as ports
// (CAT22_ENCODER_RAILS), and with mode "record" carries the S1 link from pin 8 to pin 7.
import type { Network } from "../../lib/model/types.ts"
import { compressorBlocks } from "./blocks/compressors.ts"
import type { BandNumber } from "./blocks/compressors.ts"
import { FILTER_BLOCKS } from "./blocks/filters.ts"
import { OUTPUT_BLOCKS } from "./blocks/outputs.ts"
import { SUMMATION_BLOCKS } from "./blocks/summation.ts"
import { buildNetwork, CARD_BLOCKS, joinBlocks } from "./build.ts"
import { checkCompositionOptions, compositionBlocks, ENCODER_OMITTED, recordLink } from "./composition.ts"
import type { Cat22Composition, Cat22Mode } from "./composition.ts"
import { applyModelAdditions, CAT22_MODEL_ADDITIONS } from "./model-additions.ts"
import type { ModelAddition } from "./model-additions.ts"
import type { SuppliedValues } from "./build.ts"
import { PIN_ALIASES } from "./sheet/exclusions.ts"
import type { SheetBlock } from "./sheet/types.ts"

export type { BandNumber } from "./blocks/compressors.ts"
export { CAT22_ENCODER_RAILS, ENCODER_OMITTED } from "./composition.ts"
export type { Cat22Composition, Cat22Mode, EncoderRail } from "./composition.ts"

export interface Cat22CardOptions {
  readonly supplied: SuppliedValues // every aot and unprinted designator; no defaults
  readonly bandsOff: readonly BandNumber[] // [] is the stock card
  readonly composition: Cat22Composition // required; no default
  readonly mode: Cat22Mode | "none" // "record" adds the S1 link from pin_8 to pin_7
}

function cardBlocks(bandsOff: readonly BandNumber[]): readonly SheetBlock[] {
  return [...FILTER_BLOCKS, ...compressorBlocks(bandsOff), ...SUMMATION_BLOCKS, ...OUTPUT_BLOCKS]
}

// The stock card's blocks are exactly the ones CAT22_DESIGNATORS is built from.
const stockNames = cardBlocks([]).map((b) => b.block).join(",")
if (stockNames !== CARD_BLOCKS.map((b) => b.block).join(",")) {
  throw new Error(`cat22Card's blocks (${stockNames}) differ from build.ts CARD_BLOCKS`)
}

// The card's ports: every net a carried block declares as a port (edge pins, rails, the
// chassis earth, the reference point tp33, the common line), under its own name; each edge
// pin drawn on an already-named node (PIN_ALIASES) under its pin name; and the ground port.
// An alias is left out only when its node belongs to a block the composition omits (the
// encoder has no pin_12, so no pin N); an alias whose node no block has throws.
function partNets(blocks: readonly SheetBlock[]): ReadonlySet<string> {
  return new Set(blocks.flatMap((b) => b.parts.flatMap((p) => Object.values(p.pins))))
}

function cardPorts(blocks: readonly SheetBlock[], omitted: readonly SheetBlock[]): Readonly<Record<string, string>> {
  const ports: Record<string, string> = {}
  const nets = partNets(blocks)
  const omittedNets = partNets(omitted)
  for (const n of blocks.flatMap((b) => b.ports)) ports[n] = n
  for (const alias of PIN_ALIASES) {
    if (nets.has(alias.net)) ports[alias.pin] = alias.net
    else if (!omittedNets.has(alias.net)) {
      throw new Error(`cat22Card: PIN_ALIASES ${alias.pin} names ${alias.net}, which no carried or omitted block has`)
    }
  }
  ports.ground = "gnd" // the port key resolveNetwork requires (lib/model/net-preference.ts)
  return ports
}

// The card network with the model additions (CAT22_MODEL_ADDITIONS, model-additions.ts;
// U33): a leakage resistor across each electrolytic of the series pairs whose junctions have
// no DC path, labelled "numerical stabilization". They are not sheet parts; their ids are
// prefixed model_.
// The composition and mode are checked at run time too, for a caller the type checker does
// not see.
export function cat22Card(options: Cat22CardOptions): Network {
  return cat22CardWith(options, CAT22_MODEL_ADDITIONS)
}

// The card with `additions` in place of the standard ones: the sensitivity hook (the leakage
// resistances scaled by scaledAdditions, model-additions.ts). cat22Card passes
// CAT22_MODEL_ADDITIONS.
export function cat22CardWith(options: Cat22CardOptions, additions: readonly ModelAddition[]): Network {
  checkCompositionOptions(options.composition, options.mode)
  const blocks = compositionBlocks(options.composition, cardBlocks(options.bandsOff))
  const omitted = options.composition === "encoder" ? ENCODER_OMITTED : []
  const sheet = buildNetwork(joinBlocks("cat22_card", blocks), options.supplied, cardPorts(blocks, omitted))
  const card = applyModelAdditions(sheet, additions)
  return options.mode === "record" ? recordLink(card) : card
}
