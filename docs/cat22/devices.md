# CAT22 devices: identity and model provenance

The semiconductor types the CAT22 card drawing prints, what is known about each, and where
each SPICE model in `lib/sim/models/` comes from. Evidence classes are those of
`README.md` ("Evidence classes"). The card drawing is `src-loc-cat22-schematic`; grid
squares below were read from it rendered at 300 dpi (rendered into a scratch directory,
never into this repository).

Searched 2026-12-09.

## Summary

| Type | Card positions (examples) | Polarity | Model | Evidence class |
|---|---|---|---|---|
| SPF321 | Q180 (band 1 filter), Qn01-Qn03 (compressors), Q708 | N-channel JFET, depletion | Derived from the onsemi 2N5457 datasheet | Polarity Documented; parameters Estimated |
| BC168 | Q182, Q283 | NPN | Zetex BC414B parameters | Substitution Documented; parameters stand-in |
| BC169 (and BC169C) | Q380 | NPN | Zetex BC414B parameters | Substitution Documented; parameters stand-in |
| 2N4058 | Q181, Q381 | PNP | Zetex BC416A parameters | Substitution Documented; parameters stand-in, hFE cross-checked |
| 1N914 | Dn00, Dn01, D700 | diode | Alias of the NXP 1N4148 model | Alias supported by the manufacturer datasheet |

## SPF321

### What was searched, and found

- Web searches for "SPF321", "SPF 321", SPF321 with JFET, datasheet, Siliconix, Texas,
  Mullard, Dolby and CAT22 found no datasheet, no SPICE model and no electrical
  cross-reference (no IDSS, no pinch-off).
- Radiomuseum's type listing (`radiomuseum.org/tubes/tube_spf321.html`) lists SPF321 as a
  universal transistor, a silicon N-channel junction FET, in a small plastic body
  (5 x 5 x 4 mm), used in equipment of the late 1970s and early 1980s. The site refused
  automated fetching, so only the search engine's summary of the page was read. It is
  corroboration, not the basis.
- The 1977 Siliconix FET Data Book (bitsavers mirror) was searched as text; the type does
  not appear in its extractable text. Its scan is poorly OCR'd, so this is not evidence of
  absence.

### Polarity: N-channel, depletion mode (Documented, from the card drawing)

The evidence, each item read on the drawing at 300 dpi:

1. **Gate arrows.** Every SPF321 symbol inspected has its gate arrow pointing into the
   channel, which is the N-channel symbol: Q180 (grid L2), and Q101, Q102, Q103 in the
   band 1 compressor (grid O-P 2-3).
2. **Q708 (line output amplifier, grid D5) has gate tied to source** and stands in the
   circuit as a current source. A JFET conducts with VGS = 0 only in depletion mode.
3. **Q180's surroundings.** Its drain runs to R183 (6.8K) from the positive rail and to
   the base of Q181, a 2N4058 PNP, whose emitter is on that rail and whose collector is on
   Q180's source node, which R184 (10K) returns to ground. That is the standard
   N-JFET/PNP compound source follower; with a P-channel device the same wiring would put
   the JFET's drain at the wrong polarity to its supply.

The radiomuseum listing above agrees.

### Parameters: Estimated, derived from the onsemi 2N5457 datasheet

No SPF321 figures exist to model from. The model takes its parameters from a named,
documented JFET: the **onsemi 2N5457** (datasheet 2N5457/D, Rev. 6, February 2010), a
general-purpose N-channel depletion JFET "designed for audio and switching applications".

Why the 2N5457: it is a general-purpose audio-class N-channel JFET of the card's era whose
datasheet gives typical values, not only limits, so a Shichman-Hodges model follows from
it without an invented number. Nothing says the SPF321 resembles it beyond polarity and
class. This is a stand-in, not an identification.

Derivation (ngspice NJF level 1, ID = BETA (VGS - VTO)^2 in saturation):

| Datasheet figure (typical) | Model parameter |
|---|---|
| IDSS 3.0 mA (VDS 15 V) and VGS -2.5 V at ID 100 uA | (1 - 2.5/Vp)^2 = 0.1/3, so Vp = 3.058 V: **VTO = -3.058** |
| IDSS / Vp^2 | **BETA = 3.207e-4 A/V^2** |
| Output admittance 10 uS at IDSS | **LAMBDA = 3.33e-3 /V** |
| Crss 1.5 pF | **CGD = 1.5 pF** |
| Ciss 4.5 pF minus Crss | **CGS = 3.0 pF** |

The datasheet prints the VGS condition as "iD = 100 mAdc", which is above IDSS max
(5.0 mA). It is read as 100 uA. Check: gm0 = 2 IDSS / Vp = 1.96 mS, inside the datasheet's
|Yfs| range of 1.0-5.0 mS but below its 3.0 mS typical. Under this model the two typical
values cannot both hold. The IDSS/VGS pair was kept because it sets the bias point.
Simulated IDSS (VDS near 15 V): 3.15 mA, inside 1.0-5.0 mA (`tests/sim/models.test.ts`).

**Sensitivity: Q180 runs near this model's pinch-off.** In the operating point of
`cat22Filters()`, Q180 (the band 1 follower) sits at Vgs -2.506 V, against VTO -3.058 V
(`transcription-simulated.md`). The band 1 follower's bias therefore depends on a parameter
for which no SPF321 datasheet exists. A real SPF321 with a smaller pinch-off voltage would
bias differently, and this model cannot say how.

**Restriction (in the model's provenance):** small-signal and bias use only. NO
COMPRESSION-BEHAVIOUR ASSERTION MAY REST ON IT. The compressor FETs are factory-selected
(`unresolved.md`), and their gain law depends on the pinch-off and on-resistance this
model borrows from another type.

## BC168, BC169, 2N4058: the card's own equivalence note

The drawing's notes block (grid A-C, rows 2-3, as `manuals.md` records) states that all
NPN transistors except Q600 and Q704 are equivalent to BC414LC, and all PNP transistors
except Q703 are equivalent to BC416LC. Q704 is a BFR40 and Q703 a BFR80, both in the
line output amplifier. Q600's type was not read for this task: if a later transcription
finds Q600 to be a BC168 or BC169, that one transistor is outside the equivalence and
this model is not supported for it.

No manufacturer or vendor SPICE model was found for the BC168, BC169 or 2N4058 (searched
2026-12-09: web searches, Nexperia's and Diodes Inc.'s model libraries, which refused
automated fetching, and GitHub code search). Central Semiconductor's 2N4058 datasheet
names a SPICE model as a resource, but none could be retrieved.

The models therefore use the equivalent types the drawing names. Zetex BC414B and BC416A
models (each line carries `MFG=ZETEX`) were taken from the KiCad-Spice-Library
(`github.com/kicad-spice-library/KiCad-Spice-Library`, `Models/Transistor/BJT/BJT.lib`,
commit `3d7c89f4979de2548f8503e711e3eea31c55da46`). That file cites the unofficial LTspice
wiki standard library. The Zetex originals were not retrieved: diodes.com, Zetex's
successor, refused automated fetching. Each model was renamed to the card's type and lost
the LTspice-only fields VCEO, ICRATING and MFG, which ngspice does not accept. No numeric
parameter was changed.

What was cross-checked, and what was not:

- **BC414 gain groups:** CDIL's BC413/BC414 datasheet gives hFE 180-460 for BC414B and
  380-800 for BC414C (IC 2 mA, VCE 5 V). The model's BF = 400 sits inside B and at the
  bottom edge of C. The card names the LC group.
- **2N4058:** Central Semiconductor's 2N4058-2N4062 datasheet (R1, 13 March 2014) gives
  hFE 100-400 at VCE 5 V, IC 100 uA. Simulated with the BC416A parameters at IC 96 uA,
  VCE -5.04 V: hFE 120, inside the range and low in it. `tests/sim/models.test.ts`
  asserts this. The BC416A is the A gain group (BF = 330); the card names LC.
- **BC168 and BC169:** polarity and VCEO class (20 V) only, from the BC108-family table
  (`en.wikipedia.org/wiki/BC108_family`). No BC168 or BC169 datasheet text was retrieved,
  so their own hFE was not cross-checked.
- **Family templates:** the Zetex BC414B parameters appear verbatim in the same library
  under BC237B and BC550B, and the BC416A parameters under BC212A and BC560A. These are
  family templates, not characterisations of the individual types.
- **Noise:** none of these models carries noise parameters. No noise result may rest on
  them, and noise is the property that separates a BC169 from a BC168.

BC168 and BC169 share one parameter set because the card declares both equivalent to one
type.

## 1N914

The model is an alias of this repository's 1N4148 model (NXP's published parameters; see
`lib/sim/models/1N4148.spice`), unchanged, under the name 1N914. The support is onsemi's
datasheet 1N914/D (Rev. 6, September 2024). It specifies the 1N914 and the 1N4148 on the
same rows, including VF max 1.0 V at IF 10 mA for "914 / 916 / 4148". Simulated forward
drop at 10 mA: 0.73 V (`tests/sim/models.test.ts`; the same file asserts the two parameter
lists are identical). A generic MicroSim-library `D1N914` also circulates. It was not used,
because it comes from a sample library, not a manufacturer.

## Type mapping (printed type to model)

`buildBlock` (`circuits/cat22/build.ts`) maps the type printed on the sheet to a registered
model through one explicit table, `TYPE_MODELS`. A printed type with no entry throws; there
is no default model. Every entry, with its basis:

| Printed type | Card positions so far | Model | Basis |
|---|---|---|---|
| BC168 | Q182, Q281-Q283 | BC168 | The printed type's own model (above). |
| BC169 | Q380, Q480, Q521 | BC169 | The printed type's own model (above). |
| BC169C | Q500, Q503, Q520 | BC169 | BC169 in the C gain group. The gain group is not modelled. The sheet's key makes every NPN except Q600 and Q704 equivalent to BC414LC, and the BC169 model is the BC414B stand-in for it. |
| 2N4058 | Q181, Q280, Q381, Q481, Q501, Q522 | 2N4058 | The printed type's own model (above). |
| BC214 | Q502 (drawn PNP) | 2N4058 | The sheet's key makes every PNP except Q703 equivalent to BC416LC. The 2N4058 model is the BC416A parameter set, the stand-in for BC416LC. No BC214 model of its own is registered. |
| SPF321 | Q180 | SPF321 | The printed type's own model (above): parameters Estimated. |
| 1N914 | none in these blocks | 1N914 | The printed type's own model (above). |

The key is the sheet's notes block (grid A-C). The table also records each model's polarity,
and `tests/circuits/cat22-build.test.ts` checks it against the model's own `.model` line.
Only the types in the blocks built so far are mapped. The card's other printed types (BC382,
BC212, BC184, BFR40, BFR80, TIP31, 2N3702, BC167, 1N4148, IS920, SFD108, BZY88 C6V8 and
C9V1) throw until a task maps them and states the basis. They remain for Task 7 to add. The key does not cover BFR40
(Q704), BFR80 (Q703) or TIP31 (Q600).

**A transistor with no type printed** (?M9-1, the meter amplifier's PNP) takes a registered
model name from `SuppliedValues`, and without one the build throws. Its polarity, read off
its symbol, is carried on the sheet part (`polarity: "pnp"`). `buildBlock` refuses a
supplied model whose `.model` line declares another polarity.
