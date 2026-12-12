// Per-designator model overrides for the CAT22 card (U32 in
// docs/cat22/unresolved-card-model.md, decided here: keyed by sheet designator, each entry
// with its evidence class and basis; listed again in docs/cat22/devices.md, "Model
// overrides"). buildBlock (build.ts) applies an entry before TYPE_MODELS: the override's
// model must be registered and pass the same polarity check as a type mapping, and an entry
// naming a designator the card does not carry throws.
//
// The keying is by designator because the override records a fact about a position on the
// card (what the part does there, and how it was selected), not about the printed type.
import type { EvidenceClass } from "./sheet/types.ts"

export interface ModelOverride {
  readonly model: string // registered name in lib/sim/models
  readonly evidence: EvidenceClass // of the model's parameters at this position
  readonly basis: string
}

// The compressor's shunt-FET attenuator: Qn01 and Qn02 of each band (sheet roles
// gain_element_shunt_fet1/2, circuits/cat22/sheet/compressors.ts) work in the triode
// region as gate-controlled variable resistors, and are factory-selected. Qn03
// (gain_element_amp_input_fet) is the make-up amplifier's input FET, an amplifier use like
// Q180, so it keeps the SPF321 type mapping and is not listed.
const SHUNT_FET: ModelOverride = {
  model: "SPF321_SHUNT",
  evidence: "Estimated",
  basis: "Compressor gain element: a shunt FET of the attenuator, used as a variable " +
    "resistor (sheet role gain_element_shunt_fet1/2). The compressor FETs are " +
    "factory-selected (src-360-manual p. 56 [ed-360-manual]). SPF321_SHUNT starts from the " +
    "SPF321 stand-in's 2N5457 basis; its parameters are Estimated until fitted.",
}

export const CAT22_MODEL_OVERRIDES: Readonly<Record<string, ModelOverride>> = {
  Q101: SHUNT_FET, Q102: SHUNT_FET,
  Q201: SHUNT_FET, Q202: SHUNT_FET,
  Q301: SHUNT_FET, Q302: SHUNT_FET,
  Q401: SHUNT_FET, Q402: SHUNT_FET,
}
