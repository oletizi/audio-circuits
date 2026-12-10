// The CAT22 card's printed semiconductor types and the registered model each maps to, with
// its basis (listed again in docs/cat22/devices.md, "Type mapping"). buildBlock
// (build.ts) reads this table; a printed type with no entry throws.
//
// Two kinds of entry:
// - modelled: the type maps to a model registered in lib/sim/models, whose own .model line
//   must declare the polarity the entry states;
// - unmodelled: no model with provenance exists yet. The part is built with its printed type
//   as its model name, which names no registered model, so any simulation that reaches it
//   throws "Unknown device model: <type>" at netlist emission. This is a recorded decision
//   (devices.md, "Types with no model"), not a default: the structure is complete and nothing
//   that includes the part can be simulated until a model with provenance is registered.

export type ModelPolarity = "npn" | "pnp" | "njf" | "diode"

export interface ModelledType {
  readonly model: string // registered name in lib/sim/models
  readonly polarity: ModelPolarity // checked against the model's .model line
  readonly basis: string
}

export interface UnmodelledType {
  readonly unmodelled: true
  readonly polarity: ModelPolarity // read off the sheet's symbol
  readonly basis: string // why no model is registered
}

export type TypeModel = ModelledType | UnmodelledType

const NPN_KEY = "The sheet's notes block (grid A-C) makes every NPN transistor except Q600 and " +
  "Q704 equivalent to BC414LC; the registered model is the Zetex BC414B parameter set, the " +
  "stand-in for BC414LC (docs/cat22/devices.md)."
const PNP_KEY = "The sheet's notes block (grid A-C) makes every PNP transistor except Q703 " +
  "equivalent to BC416LC; the registered 2N4058 model is the Zetex BC416A parameter set, the " +
  "stand-in for BC416LC (docs/cat22/devices.md)."

const npnByKey = (positions: string): ModelledType => ({
  model: "BC168", polarity: "npn",
  basis: `NPN (${positions}); no model of the printed type is registered. ${NPN_KEY} BC168 is that parameter set.`,
})

const pnpByKey = (positions: string): ModelledType => ({
  model: "2N4058", polarity: "pnp",
  basis: `PNP (${positions}); no model of the printed type is registered. ${PNP_KEY}`,
})

const NO_MODEL = "No model with provenance is registered (docs/cat22/devices.md, \"Types with no model\")."

export const TYPE_MODELS: Readonly<Record<string, TypeModel>> = {
  BC168: { model: "BC168", polarity: "npn", basis: `The registered model of the printed type. ${NPN_KEY}` },
  BC169: { model: "BC169", polarity: "npn", basis: `The registered model of the printed type. ${NPN_KEY}` },
  BC169C: {
    model: "BC169", polarity: "npn",
    basis: `BC169 in the C gain group; the gain group is not modelled. ${NPN_KEY}`,
  },
  BC382: npnByKey("Q700"),
  BC184: npnByKey("Q705, Q707"),
  BC167: npnByKey("Q602"),
  "2N4058": { model: "2N4058", polarity: "pnp", basis: `The registered model of the printed type. ${PNP_KEY}` },
  BC214: { model: "2N4058", polarity: "pnp", basis: `PNP (Q502, drawn PNP). ${PNP_KEY}` },
  BC212: pnpByKey("Q701, Q702, Q706"),
  "2N3702": {
    ...pnpByKey("Q601"),
    basis: `${pnpByKey("Q601").basis} The KiCad-Spice-Library carries a 2N3702 line of its own; ` +
      "the sheet's key, not that line, governs here, as for every other key-covered type.",
  },
  TIP31: {
    model: "TIP31", polarity: "npn",
    basis: "Q600, excluded from the NPN key. The registered TIP31 model is the TIP31C (Texas) line " +
      "of the KiCad-Spice-Library, a sibling voltage grade (docs/cat22/devices.md).",
  },
  BFR40: { unmodelled: true, polarity: "npn", basis: `Q704, excluded from the NPN key. ${NO_MODEL}` },
  BFR80: { unmodelled: true, polarity: "pnp", basis: `Q703, excluded from the PNP key. ${NO_MODEL}` },
  SPF321: {
    model: "SPF321", polarity: "njf",
    basis: "The registered model of the printed type: N-channel by the sheet's symbols, " +
      "parameters Estimated from the 2N5457 datasheet (docs/cat22/devices.md).",
  },
  "1N914": {
    model: "1N914", polarity: "diode",
    basis: "The registered model of the printed type, an alias of the NXP 1N4148 parameters (docs/cat22/devices.md).",
  },
  "1N4148": {
    model: "1N4148", polarity: "diode",
    basis: "The registered model of the printed type: NXP's published 1N4148 parameters (lib/sim/models/1N4148.spice).",
  },
  SFD108: {
    model: "SFD108", polarity: "diode",
    basis: "The registered model of the printed type (Dn07, the second diode of each compressor " +
      "integrator's fast path): germanium by distributor and radiomuseum listings, parameters " +
      "Estimated from the KiCad-Spice-Library OA91 line; no detector-threshold claim may rest on " +
      "it (docs/cat22/devices.md).",
  },
  IS920: {
    unmodelled: true, polarity: "diode",
    basis: `D600, D601 (power supply drive limit); the sheet's key covers transistors only. ${NO_MODEL}`,
  },
  "BZY88 C6V8": {
    unmodelled: true, polarity: "diode",
    basis: `ZD600 (power supply reference zener, 6.8 V); the sheet's key covers transistors only. ${NO_MODEL}`,
  },
  "BZY88 C9V1": {
    unmodelled: true, polarity: "diode",
    basis: `ZD601 (9.1 V rail zener); the sheet's key covers transistors only. ${NO_MODEL}`,
  },
}
