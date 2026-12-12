// Builds simulation networks from the CAT22 sheet data (circuits/cat22/sheet/), the
// part-by-part reading of src-loc-cat22-schematic (AOC441/3 Issue 4).
//
// - A component's id is the part's semantic role; CAT22_DESIGNATORS is the only place the
//   roles meet the sheet's designators.
// - Values are the printed ones, nominal (a tolerance mark does not move a value).
// - A part with no value on the sheet (AOT, or unprinted) takes one from SuppliedValues,
//   keyed by designator, or the build throws. Nothing is defaulted.
// - A transistor, FET or diode type as printed maps to a registered model through
//   TYPE_MODELS, an explicit table whose every entry states its basis (listed again in
//   docs/cat22/devices.md, "Type mapping"; the table is type-models.ts). A printed type with
//   no entry throws. An entry may record that a type has no model yet: the part is built,
//   and any simulation that reaches it throws.
// - A per-designator override (CAT22_MODEL_OVERRIDES, model-overrides.ts; U32) is applied
//   before TYPE_MODELS, through the same polarity check. It gives the compressor's shunt
//   FETs Qn01/Qn02 their own model; every other position follows its printed type.
import { circuit } from "../../lib/model/builder.ts"
import { net } from "../../lib/model/types.ts"
import type { Component, ComponentKind, Network } from "../../lib/model/types.ts"
import { deviceModel } from "../../lib/sim/models/index.ts"
import { COMPRESSORS } from "./sheet/compressors.ts"
import { SUPPLIED_DESIGNATORS } from "./sheet/exclusions.ts"
import type { SuppliedDesignator } from "./sheet/exclusions.ts"
import {
  BAND1_FILTER, BAND2_DERIVATION, BAND3_FILTER, BAND4_FILTER, FILTER_DRIVER, INPUT_STAGES,
} from "./sheet/io-and-filters.ts"
import { LINE_AMPLIFIER, POWER_SUPPLY } from "./sheet/line-and-power.ts"
import { METER_AMPLIFIER, OUTPUT2_AMPLIFIER, SUMMATION, TONE_SWITCH } from "./sheet/summation-and-outputs.ts"
import type { SheetBlock, SheetPart } from "./sheet/types.ts"
import { CAT22_MODEL_OVERRIDES } from "./model-overrides.ts"
import type { ModelOverride } from "./model-overrides.ts"
import { TYPE_MODELS } from "./type-models.ts"
import type { ModelPolarity } from "./type-models.ts"

// Values for the parts the sheet does not give one: a resistance for an AOT or unprinted
// resistor, a registered model name for the unprinted transistor ?M9-1. Every one is
// Estimated (or Derived, where the supplier derives it and says so). The working values the
// checks use, with their class and basis, are CAT22_WORKING_VALUES (supplied-basis.ts).
export type SuppliedValues = Readonly<Record<SuppliedDesignator, string>>

export type ModelOverrides = Readonly<Record<string, ModelOverride>>

export { CAT22_MODEL_OVERRIDES } from "./model-overrides.ts"
export type { ModelOverride } from "./model-overrides.ts"
export { TYPE_MODELS } from "./type-models.ts"
export type { ModelledType, ModelPolarity, TypeModel, UnmodelledType } from "./type-models.ts"

const SEMICONDUCTOR_POLARITIES: Readonly<Record<string, readonly ModelPolarity[]>> = {
  bjt: ["npn", "pnp"], jfet: ["njf"], diode: ["diode"],
}

// The polarity a registered model's own .model line declares.
export function modelPolarity(name: string): ModelPolarity {
  const declared = /^\.model\s+\S+\s+(?<p>NPN|PNP|NJF|PJF|D)\b/im.exec(deviceModel(name).spice)?.groups?.p
  switch (declared) {
    case "NPN": return "npn"
    case "PNP": return "pnp"
    case "NJF": return "njf"
    case "D": return "diode"
    default: throw new Error(`model ${name} declares no polarity this build knows (${declared ?? "none"})`)
  }
}

function isSuppliedDesignator(designator: string): designator is SuppliedDesignator {
  return SUPPLIED_DESIGNATORS.some((d) => d === designator)
}

// The part's value: the print, or the supplied value for a part the sheet gives none.
function valueOf(part: SheetPart, supplied: Partial<SuppliedValues>): string {
  if ("printed" in part.value) return part.value.printed
  const why = "aot" in part.value ? "aot" : "unprinted"
  const given = isSuppliedDesignator(part.designator) ? supplied[part.designator] : undefined
  if (given === undefined) {
    throw new Error(`CAT22 part ${part.designator} has no value (${why}): pass it in SuppliedValues`)
  }
  return given
}

// The registered model for a semiconductor: by a per-designator override first, then by
// TYPE_MODELS for a printed type, by name for a supplied one; every way checked against the
// part's kind and any polarity it carries.
function modelOf(part: SheetPart, supplied: Partial<SuppliedValues>, overrides: ModelOverrides): string {
  let model: string
  let polarity: ModelPolarity
  const override = Object.prototype.hasOwnProperty.call(overrides, part.designator)
    ? overrides[part.designator] : undefined
  if (override !== undefined) {
    if (!("printed" in part.value)) {
      throw new Error(`CAT22 part ${part.designator} takes its model from SuppliedValues; a model override would contradict it`)
    }
    model = override.model
    polarity = modelPolarity(model)
  } else if ("printed" in part.value) {
    if (part.type === undefined) throw new Error(`CAT22 part ${part.designator} is a ${part.kind} with no type`)
    const entry = TYPE_MODELS[part.type]
    if (entry === undefined) {
      throw new Error(`CAT22 part ${part.designator}: printed type ${part.type} has no model mapping in TYPE_MODELS`)
    }
    if ("unmodelled" in entry) {
      // A recorded decision (type-models.ts): built under its printed type, which names no
      // registered model, so a simulation that reaches it throws at netlist emission.
      model = part.type
      polarity = entry.polarity
    } else {
      model = entry.model
      polarity = modelPolarity(model)
      if (polarity !== entry.polarity) {
        throw new Error(`TYPE_MODELS ${part.type}: model ${model} is ${polarity}, the table says ${entry.polarity}`)
      }
    }
  } else {
    model = valueOf(part, supplied)
    polarity = modelPolarity(model)
  }
  const allowed = SEMICONDUCTOR_POLARITIES[part.kind]
  if (allowed === undefined || !allowed.includes(polarity)) {
    throw new Error(`CAT22 part ${part.designator}: a ${part.kind} cannot take ${polarity} model ${model}`)
  }
  if (part.polarity !== undefined && part.polarity !== polarity) {
    throw new Error(`CAT22 part ${part.designator} is ${part.polarity} on the sheet; model ${model} is ${polarity}`)
  }
  return model
}

function semiconductor(part: SheetPart, kind: ComponentKind, model: string): Component {
  return {
    id: part.role, kind, parameters: {}, pins: {},
    units: [{
      name: "MAIN", spiceModel: model,
      pins: Object.fromEntries(Object.entries(part.pins).map(([pin, n]) => [pin, net(n)])),
    }],
  }
}

// Every override must name a part the card carries, or it would silently apply to nothing.
function checkOverrides(overrides: ModelOverrides): void {
  const carried = new Set(Object.values(CAT22_DESIGNATORS))
  for (const designator of Object.keys(overrides)) {
    if (!carried.has(designator)) {
      throw new Error(`model override names ${designator}, which no part of the card carries`)
    }
  }
}

export function buildBlock(block: SheetBlock, supplied: Partial<SuppliedValues> = {},
  overrides: ModelOverrides = CAT22_MODEL_OVERRIDES): Network {
  checkOverrides(overrides)
  const b = circuit()
  for (const part of block.parts) {
    switch (part.kind) {
      case "resistor":
        b.resistor(part.role, valueOf(part, supplied), part.pins)
        break
      case "capacitor":
        b.capacitor(part.role, valueOf(part, supplied), part.pins)
        break
      case "bjt":
      case "jfet":
      case "diode":
        b.add(semiconductor(part, part.kind, modelOf(part, supplied, overrides)))
        break
      default:
        throw new Error(`CAT22 part ${part.designator}: buildBlock has no rule for kind ${part.kind}`)
    }
  }
  for (const port of block.ports) b.port(port, port)
  return b.done()
}

// A block built by buildBlock, carrying only the ports the caller names (port -> net) in
// place of the block's own: the one wrapper the filter, output and card networks share.
export function buildNetwork(block: SheetBlock, supplied: Partial<SuppliedValues>,
  ports: Readonly<Record<string, string>>): Network {
  const b = circuit()
  for (const component of buildBlock(block, supplied).components) b.add(component)
  for (const [port, n] of Object.entries(ports)) b.port(port, n)
  return b.done()
}

function netsOf(block: SheetBlock): ReadonlySet<string> {
  return new Set(block.parts.flatMap((p) => Object.values(p.pins)))
}

// Several blocks of the one sheet as one block. The sheet is one net namespace, so a net
// named in two blocks is one net; it must be a declared port of every block that names
// it, so a connection the reading did not declare is a loud error, not a silent join.
export function joinBlocks(name: string, blocks: readonly SheetBlock[]): SheetBlock {
  const nets = blocks.map(netsOf)
  for (let i = 0; i < blocks.length; i++) {
    for (let j = i + 1; j < blocks.length; j++) {
      for (const n of nets[i]) {
        if (!nets[j].has(n)) continue
        for (const k of [i, j]) {
          if (!blocks[k].ports.includes(n)) {
            throw new Error(`net ${n} is shared by ${blocks[i].block} and ${blocks[j].block} but is not a port of ${blocks[k].block}`)
          }
        }
      }
    }
  }
  return {
    block: name,
    parts: blocks.flatMap((b) => [...b.parts]),
    ports: [...new Set(blocks.flatMap((b) => [...b.ports]))],
    testPoints: [...new Set(blocks.flatMap((b) => [...b.testPoints]))],
  }
}

// Every block carried from the sheet, in the order the card model joins them.
export const CARD_BLOCKS: readonly SheetBlock[] = [
  INPUT_STAGES, FILTER_DRIVER, BAND1_FILTER, BAND2_DERIVATION, BAND3_FILTER, BAND4_FILTER,
  ...COMPRESSORS, SUMMATION, TONE_SWITCH, OUTPUT2_AMPLIFIER, METER_AMPLIFIER, LINE_AMPLIFIER,
  POWER_SUPPLY,
]

function designatorMap(): Readonly<Record<string, string>> {
  const map: Record<string, string> = {}
  for (const part of CARD_BLOCKS.flatMap((b) => b.parts)) {
    if (Object.prototype.hasOwnProperty.call(map, part.role)) {
      throw new Error(`role ${part.role} is carried by both ${map[part.role]} and ${part.designator}`)
    }
    map[part.role] = part.designator
  }
  return map
}

// Semantic id (role) -> sheet designator, for every part carried from the sheet.
export const CAT22_DESIGNATORS: Readonly<Record<string, string>> = designatorMap()
