/**
 * Provenance strings for the Dolby CAT22 card's device models, kept apart from
 * `index.ts` so the registry stays readable. Each `.spice` file carries the full note;
 * these are the registry's summary of it. Identity and sources: docs/cat22/devices.md.
 */

export const PROVENANCE_SPF321 =
  "Estimated. No SPF321 datasheet, SPICE model or electrical cross-reference was found " +
  "(searched 2026-12-09). Polarity N-channel depletion is read from the CAT22 card " +
  "drawing (src-loc-cat22-schematic at 300 dpi): every SPF321 gate arrow points into the " +
  "channel (Q180 grid L2; Q101-Q103 grid O-P 2-3), and Q708 (grid D5) conducts with gate " +
  "tied to source; radiomuseum.org's type listing agrees (silicon N-channel JFET). The " +
  "parameters are DERIVED FROM THE onsemi 2N5457 DATASHEET (2N5457/D Rev. 6, Feb 2010), a " +
  "named general-purpose audio N-channel JFET used as a stand-in because its typical " +
  "figures fix a Shichman-Hodges model without inventing a number: IDSS 3.0 mA and VGS " +
  "-2.5 V at 100 uA give VTO -3.058 V, BETA 3.207e-4; LAMBDA from |Yos| 10 uS; CGS/CGD " +
  "from Ciss 4.5 pF and Crss 1.5 pF. Nothing says the SPF321 resembles the 2N5457 beyond " +
  "polarity and class. RESTRICTED TO SMALL-SIGNAL AND BIAS USE. " +
  "NO COMPRESSION-BEHAVIOUR ASSERTION MAY REST ON IT. The card's compressor FETs are " +
  "factory-selected, and their gain law depends on exactly the pinch-off and on-resistance " +
  "this model borrows. See lib/sim/models/SPF321.spice."

export const PROVENANCE_SPF321_SHUNT =
  "Estimated. The CAT22 compressor gain-element FET: the shunt FETs Qn01 and Qn02 of each " +
  "band's attenuator, used as variable resistors and applied by designator " +
  "(circuits/cat22/model-overrides.ts). Dolby selected these FETs at the factory " +
  "(src-360-manual p. 56 [ed-360-manual]); the selection criterion is still unknown (U5), " +
  "and no figure for the selected parts is known. VTO -3 V and BETA 1.67e-4 are fitted " +
  "jointly with the 20 compressor AOT values to the Cat. 35 levels (src-360-manual pp. 42, " +
  "57-58, 61 [ed-360-manual]), one set shared across the four bands: the point VTO -3 V, " +
  "IDSS 1.5 mA (BETA = IDSS / VTO^2), off the fit's stage-b grid over the bounds of the " +
  "2N5457 basis (onsemi 2N5457/D Rev. 6, Feb 2010). The evidence run's refinement found it " +
  "and the operator approved it (band2-evidence.md). The previous fitted values were VTO " +
  "-3 V, BETA 1.11e-4. The fit runs through models that include Estimated devices " +
  "(docs/cat22/fitting.md). LAMBDA 3.33e-3, CGS 3 pF and CGD 1.5 pF " +
  "stay as derived for SPF321 from the 2N5457 datasheet. The level-1 JFET equations cover " +
  "the triode region the attenuator uses the FET in, as a gate-controlled resistor. See " +
  "lib/sim/models/SPF321_SHUNT.spice."

const BC414_SOURCE =
  "Zetex's BC414B model, unchanged, from the KiCad-Spice-Library " +
  "(github.com/kicad-spice-library/KiCad-Spice-Library, Models/Transistor/BJT/BJT.lib, " +
  "commit 3d7c89f4979de2548f8503e711e3eea31c55da46, retrieved 2026-12-09; the file cites " +
  "the unofficial LTspice wiki standard library; the line carries MFG=ZETEX). Renamed, and " +
  "the LTspice-only VCEO/ICRATING/MFG fields dropped; no numeric parameter changed. " +
  "Limits: gain group B (BF=400) where the card names LC - inside CDIL's BC414B hFE range " +
  "180-460 and at the bottom edge of BC414C's 380-800 (IC 2 mA, VCE 5 V); the same " +
  "parameters appear under Zetex BC237B and BC550B, so this is a family template rather " +
  "than a BC414 characterisation; no noise parameters."

export const PROVENANCE_BC168 =
  "Stand-in, substitution Documented. No vendor SPICE model for the BC168 was found " +
  "(searched 2026-12-09). The CAT22 card drawing's notes (grid A-C, rows 3-4) declare all " +
  "NPN transistors except Q600 and Q704 (a BFR40) equivalent to BC414LC, so the BC168 takes " +
  BC414_SOURCE +
  " BC168's own datasheet hFE was not cross-checked (no datasheet text retrieved). " +
  "See lib/sim/models/BC168.spice."

export const PROVENANCE_BC169 =
  "Stand-in, substitution Documented. No vendor SPICE model for the BC169 was found " +
  "(searched 2026-12-09). The CAT22 card drawing's notes (grid A-C, rows 3-4) declare all " +
  "NPN transistors except Q600 and Q704 equivalent to BC414LC, so the BC169 takes the same parameters " +
  "as the BC168: " +
  BC414_SOURCE +
  " Nothing here supports a noise claim, which is what distinguishes a BC169. " +
  "See lib/sim/models/BC169.spice."

export const PROVENANCE_2N4058 =
  "Stand-in, substitution Documented. No vendor SPICE model for the 2N4058 was found " +
  "(searched 2026-12-09). The CAT22 card drawing's notes (grid A-C, rows 3-4) declare all " +
  "PNP transistors " +
  "except Q703 (a BFR80) equivalent to BC416LC, so the 2N4058 takes Zetex's BC416A " +
  "model, unchanged, from the KiCad-Spice-Library (Models/Transistor/BJT/BJT.lib, commit " +
  "3d7c89f4979de2548f8503e711e3eea31c55da46, retrieved 2026-12-09; MFG=ZETEX), renamed, " +
  "LTspice-only fields dropped. Cross-checked against Central Semiconductor's 2N4058-2N4062 " +
  "datasheet (R1, 13 March 2014): hFE 100-400 at VCE 5 V, IC 100 uA, asserted by " +
  "simulation in tests/sim/models.test.ts. Limits: gain group A (BF=330) where the card " +
  "names LC; the same parameters appear under BC212A and BC560A (a family template); no " +
  "noise parameters. See lib/sim/models/2N4058.spice."

export const PROVENANCE_1N914 =
  "Alias of this repository's 1N4148 model (NXP's published 1N4148 parameters; see " +
  "lib/sim/models/1N4148.spice), unchanged, under the name 1N914. Supported by onsemi's " +
  "datasheet 1N914/D (Rev. 6, September 2024), which specifies 1N914 and 1N4148 on the " +
  "same rows (VF max 1.0 V at 10 mA for 914/916/4148; shared breakdown, leakage and " +
  "recovery rows). Cross-checked by simulation: forward drop at 10 mA under 1.0 V " +
  "(tests/sim/models.test.ts). See lib/sim/models/1N914.spice."

export const PROVENANCE_SFD108 =
  "Estimated. No manufacturer datasheet or SPICE model of the SFD108 was found (searched " +
  "2026-12-09). Its class, germanium, rests on secondary sources: a distributor listing " +
  "(littlediode.com: germanium, DO-7, SGS-Thomson, 100 V, 30 mA, VF max 1.0 V at 5 mA) and " +
  "radiomuseum.org's type listing (germanium point-contact, Thomson literature; search " +
  "summary only). The parameters are THE OA91 LINE OF THE KiCad-Spice-Library " +
  "(Models/Diode/DIODE2.lib, commit 3d7c89f4979de2548f8503e711e3eea31c55da46, retrieved " +
  "2026-12-09; no maker named), a documented germanium point-contact diode of the same " +
  "case and 100 V class, used as a stand-in: renamed, type=germanium and Ikf=0 dropped, no " +
  "numeric parameter changed. Cross-checked by simulation: drop at 5 mA under the listing's " +
  "1.0 V maximum; in series with 10k from 5 V, a drop between 0.2 and 0.9 V, a generic " +
  "germanium band because no source gives a figure at that current " +
  "(tests/sim/models.test.ts). NOTHING ABOUT THE DETECTOR'S ABSOLUTE THRESHOLD MAY REST ON " +
  "IT: with Dn06 it sets where the compressor integrator's fast path opens, and its knee " +
  "is borrowed from another type. See lib/sim/models/SFD108.spice."

export const PROVENANCE_TIP31 =
  "Vendor parameter set of a sibling voltage grade, used as a stand-in. The CAT22 card " +
  "drawing's notes exclude Q600 (a TIP31) from the BC414LC equivalence, so it takes its own " +
  "model: the TIP31C line (MFG=TEXAS), unchanged, from the KiCad-Spice-Library " +
  "(Models/Transistor/BJT/BJT.lib, commit 3d7c89f4979de2548f8503e711e3eea31c55da46, " +
  "retrieved 2026-12-09; the file cites the unofficial LTspice wiki standard library), " +
  "renamed, LTspice-only VCEO/ICRATING/MFG dropped. TIP31 and TIP31C differ in collector " +
  "voltage grade (VCEO 40 V against 100 V), which enters only through the dropped VCEO " +
  "field. No datasheet cross-check was run; no noise parameters. See lib/sim/models/TIP31.spice."
