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
| SPF321 | Q180 (band 1 filter), Qn03 (compressors' make-up amplifier), Q708 | N-channel JFET, depletion | Derived from the onsemi 2N5457 datasheet | Polarity Documented; parameters Estimated |
| SPF321 at Qn01, Qn02 (override) | Q101, Q102, Q201, Q202, Q301, Q302, Q401, Q402 (compressors' shunt FETs) | N-channel JFET, depletion | SPF321_SHUNT: VTO and BETA fitted to the Cat. 35 levels, shared across the four bands; LAMBDA, CGS, CGD from the SPF321's 2N5457 basis | Parameters Estimated ("Model overrides", "SPF321_SHUNT: fitted") |
| BC168 | Q182, Q283 | NPN | Zetex BC414B parameters | Substitution Documented; parameters stand-in |
| BC169 (and BC169C) | Q380 | NPN | Zetex BC414B parameters | Substitution Documented; parameters stand-in |
| 2N4058 | Q181, Q381 | PNP | Zetex BC416A parameters | Substitution Documented; parameters stand-in, hFE cross-checked |
| 1N914 | Dn00, Dn01, D700 | diode | Alias of the NXP 1N4148 model | Alias supported by the manufacturer datasheet |
| TIP31 | Q600 | NPN | Texas TIP31C parameters (KiCad-Spice-Library) | Vendor set of a sibling voltage grade; no datasheet cross-check |
| SFD108 | Dn07 (D107, D207, D307, D407) | germanium diode | KiCad-Spice-Library OA91 parameters | Class from secondary listings; parameters Estimated |
| BFR40, BFR80, IS920, BZY88 C6V8, BZY88 C9V1 | Q704, Q703, D600-D601, ZD600, ZD601 | NPN, PNP, diodes | none registered | Built, not simulable ("Types with no model") |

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

The datasheet (onsemi 2N5457/D Rev. 6) prints the VGS condition as iD = 100 µAdc. An
extracted text layer of the PDF shows an "m" in place of the micro sign; that is an artefact
of the text layer, not a misprint in the datasheet. Check: gm0 = 2 IDSS / Vp = 1.96 mS, inside the datasheet's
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

The drawing's notes block (grid A-C, rows 3-4, as `manuals.md` records) states that all
NPN transistors except Q600 and Q704 are equivalent to BC414LC, and all PNP transistors
except Q703 are equivalent to BC416LC. Q704 is a BFR40 and Q703 a BFR80, both in the
line output amplifier. Q600, read later (`transcription-outputs.md`), is a TIP31, the power
supply's series-pass transistor; it has its own model ("TIP31" below).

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

The card positions are every carried part of each printed type, listed from the sheet data
(`circuits/cat22/sheet/`; regenerated 2026-12-09). The table maps by printed type only. A
per-designator override, applied first, moves the eight compressor shunt FETs Qn01/Qn02 to
SPF321_SHUNT ("Model overrides" below; U32 in `unresolved-card-model.md`).

| Printed type | Card positions | Model | Basis |
|---|---|---|---|
| BC168 | Q100, Q105, Q108, Q182, Q200, Q205, Q208, Q281, Q282, Q283, Q300, Q305, Q308, Q400, Q405, Q408, Q530, Q531, Q580 | BC168 | The printed type's own model (above). |
| BC169 | Q107, Q207, Q209, Q307, Q309, Q380, Q407, Q409, Q480, Q521, Q541 | BC169 | The printed type's own model (above). |
| BC169C | Q109, Q500, Q503, Q520, Q540 | BC169 | BC169 in the C gain group. The gain group is not modelled. The sheet's key makes every NPN except Q600 and Q704 equivalent to BC414LC, and the BC169 model is the BC414B stand-in for it. |
| 2N4058 | Q104, Q106, Q181, Q204, Q206, Q280, Q304, Q306, Q381, Q404, Q406, Q481, Q501, Q522, Q542, Q603 | 2N4058 | The printed type's own model (above). |
| BC214 | Q502 (drawn PNP) | 2N4058 | The sheet's key makes every PNP except Q703 equivalent to BC416LC. The 2N4058 model is the BC416A parameter set, the stand-in for BC416LC. No BC214 model of its own is registered. |
| SPF321 | Q101, Q102, Q103, Q180, Q201, Q202, Q203, Q301, Q302, Q303, Q401, Q402, Q403, Q708 | SPF321 | The printed type's own model (above): parameters Estimated. Q101, Q102, Q201, Q202, Q301, Q302, Q401 and Q402 are overridden to SPF321_SHUNT ("Model overrides"); the table's SPF321 applies to Qn03, Q180 and Q708. |
| 1N914 | D100-D106, D108, D200-D206, D208, D300-D306, D308, D400-D406, D408, D530, D531, D532, D700 | 1N914 | The printed type's own model (above). |
| 1N4148 | D602, D603, D701, D702 | 1N4148 | The printed type's own model: NXP's published parameters (`lib/sim/models/1N4148.spice`). |
| BC382 | Q700 | BC168 | NPN, so the sheet's key makes it equivalent to BC414LC; BC168 is the BC414B parameter set. No BC382 model of its own is registered. |
| BC184 | Q705, Q707 | BC168 | As BC382. |
| BC167 | Q602 | BC168 | As BC382. |
| BC212 | Q701, Q702, Q706 | 2N4058 | PNP, so the sheet's key makes it equivalent to BC416LC; the 2N4058 model is the BC416A parameter set. |
| 2N3702 | Q601 | 2N4058 | As BC212. The KiCad-Spice-Library carries a 2N3702 line of its own; the key, not that line, governs, as for every other key-covered type. |
| TIP31 | Q600 | TIP31 | Outside the key (Q600 is excepted). Its own model ("TIP31" below). |
| BFR40 | Q704 | none | Outside the key (Q704 is excepted). "Types with no model". |
| BFR80 | Q703 | none | Outside the key (Q703 is excepted). "Types with no model". |
| SFD108 | D107, D207, D307, D407 | SFD108 | The printed type's own model ("SFD108" below): germanium by secondary listings, parameters Estimated from the KiCad-Spice-Library OA91 line. No detector-threshold claim may rest on it. |
| IS920 | D600, D601 | none | The key covers transistors only. "Types with no model". |
| BZY88 C6V8 | ZD600 | none | As IS920. |
| BZY88 C9V1 | ZD601 | none | As IS920. |

The one carried transistor with no printed type, ?M9-1 (the meter amplifier's PNP), is not in
the table: its model is supplied, and the working value, 2N4058 (Estimated, the key's
BC416LC equivalence), is recorded with its basis in `circuits/cat22/supplied-basis.ts`.

The key is the sheet's notes block (grid A-C). The table (`circuits/cat22/type-models.ts`)
also records each model's polarity, and `tests/circuits/cat22-build.test.ts` checks it
against the model's own `.model` line. Every printed type on the carried blocks is in the
table. A printed type with no entry still throws.

**A transistor with no type printed** (?M9-1, the meter amplifier's PNP) takes a registered
model name from `SuppliedValues`, and without one the build throws. Its polarity, read off
its symbol, is carried on the sheet part (`polarity: "pnp"`). `buildBlock` refuses a
supplied model whose `.model` line declares another polarity.

## Model overrides (per designator)

`CAT22_MODEL_OVERRIDES` (`circuits/cat22/model-overrides.ts`) maps a sheet designator to a
registered model, with an evidence class and a basis per entry. `buildBlock` applies it
before `TYPE_MODELS`. The override's model must be registered and pass the same kind and
polarity check as a type mapping. An entry naming a designator the card does not carry
throws, and so does an entry for a part whose model comes from `SuppliedValues`
(`tests/circuits/cat22-model-overrides.test.ts`). The keying is by designator (U32, closed):
the override records a fact about a position on the card, not about a printed type.

| Position | Sheet role | Printed type | Model | Evidence | Basis |
|---|---|---|---|---|---|
| Q101 | gain_element_shunt_fet1 | SPF321 | SPF321_SHUNT | Estimated | Shunt FET of the compressor attenuator, used as a variable resistor; factory-selected (src-360-manual p. 56 [ed-360-manual]). |
| Q201 | gain_element_shunt_fet1 | SPF321 | SPF321_SHUNT | Estimated | Shunt FET of the compressor attenuator, used as a variable resistor; factory-selected (src-360-manual p. 56 [ed-360-manual]). |
| Q301 | gain_element_shunt_fet1 | SPF321 | SPF321_SHUNT | Estimated | Shunt FET of the compressor attenuator, used as a variable resistor; factory-selected (src-360-manual p. 56 [ed-360-manual]). |
| Q401 | gain_element_shunt_fet1 | SPF321 | SPF321_SHUNT | Estimated | Shunt FET of the compressor attenuator, used as a variable resistor; factory-selected (src-360-manual p. 56 [ed-360-manual]). |
| Q102 | gain_element_shunt_fet2 | SPF321 | SPF321_SHUNT | Estimated | As Q101. |
| Q202 | gain_element_shunt_fet2 | SPF321 | SPF321_SHUNT | Estimated | As Q201. |
| Q302 | gain_element_shunt_fet2 | SPF321 | SPF321_SHUNT | Estimated | As Q301. |
| Q402 | gain_element_shunt_fet2 | SPF321 | SPF321_SHUNT | Estimated | As Q401. |

**Why Qn01 and Qn02 only.** The split follows each FET's role on the sheet
(`circuits/cat22/sheet/compressors.ts`). Qn01 and Qn02 (`gain_element_shunt_fet1/2`) are the
shunt-FET attenuator: they work in the triode region as gate-controlled variable resistors,
which is the use a gain-law model has to capture. Qn03 (`gain_element_amp_input_fet`) is the
input FET of the make-up amplifier, an amplifier use like the band 1 follower Q180, so it
keeps the SPF321 type mapping with Q180 and Q708.

**SPF321_SHUNT** (`lib/sim/models/SPF321_SHUNT.spice`; category behavioural). Its provenance
states:

- it is the compressor gain-element FET, which Dolby selected at the factory (src-360-manual
  p. 56 [ed-360-manual]), and the selection criterion is still unknown (U5);
- the level-1 JFET equations cover the triode region, in which the FET is used as a variable
  resistor.

### SPF321_SHUNT: fitted

VTO and BETA are Estimated, set by the refit (`refit.md`) with the 20 compressor AOT values,
against the Cat. 35 levels (src-360-manual pp. 42, 57-58, 61 [ed-360-manual]). They are one
set shared across the four bands.

| Parameter | Stand-in (SPF321's 2N5457 basis) | Now (refit) | Original fit (history) | Basis |
|---|---|---|---|---|
| VTO | -3.058 V | **-3 V** | -3 V | Refit point VTO -3 V, IDSS 1.5 mA (operator decision 1 of the refit) |
| BETA | 3.207e-4 A/V² | **1.67e-4 A/V²** | 1.11e-4 A/V² (IDSS 1.0 mA) | IDSS / VTO², 3 significant figures |
| LAMBDA, CGS, CGD | 3.33e-3 /V, 3 pF, 1.5 pF | unchanged | unchanged | The SPF321 derivation (above) |

- **Provenance.** The point came from the band 2 evidence run (`band2-evidence.md`), where
  twelve refinement searches at IDSS 1.5 mA all converged; the values were selected from
  their logs by the margin-pass rule (`refit.md`, "Selection history"). The original fit
  chose a grid point at IDSS 1.0 mA, feasibility-first (`fitting.md`, "Grid table"); its
  result is kept in `circuits/cat22/fit/cat35-fit-result.json` under `originalFit`.
- The original grid spanned the 2N5457's datasheet bounds: VGS(off) -0.5 to -6 V and IDSS
  1-5 mA (onsemi 2N5457/D Rev. 6). IDSS 1.5 mA is inside them and off the grid.
- The fit runs through models that include Estimated devices, so the parameters are
  Estimated, and the selection criterion for the card's FETs is still unknown (U5).
- At this set all four bands reach their printed ranges, including band 2, which missed them
  at the original fit's point (Simulated).
- The figures that the original change moved in placeholder-based records are in
  `fitted-fet-moves.md`, which records the move to IDSS 1.0 mA; it has not been redone for the refit.

## TIP31

Q600, the power supply's series-pass transistor, is a TIP31, and the sheet's key excepts it.
The model is the TIP31C line of the same KiCad-Spice-Library file as the BC414B and BC416A
stand-ins (`Models/Transistor/BJT/BJT.lib`, commit
`3d7c89f4979de2548f8503e711e3eea31c55da46`, retrieved 2026-12-09 and compared byte for byte
with the copy the earlier models came from). The line carries `MFG=TEXAS`; the Texas
Instruments original was not retrieved. It was renamed TIP31 and lost the LTspice-only fields
VCEO, ICRATING and MFG; no numeric parameter changed. TIP31 and TIP31C are one device in two
collector-voltage grades (VCEO 40 V and 100 V); the grade enters only through the dropped
VCEO field. No datasheet cross-check was run, and no simulation so far reaches the power
supply. Provenance: `lib/sim/models/TIP31.spice`.

## SFD108

### Where it sits

Dn07 (D107, D207, D307, D407; `circuits/cat22/sheet/compressors.ts`, role
`rectifier_integrator_diode_2`) is the second diode of a series pair in each compressor's
non-linear integrator. The follower Qn09 drives the integrator node (tp65 in band 1). From
there to the control node (tp75 in band 1), which carries Cn06, run three paths:

- Rn40 (47K), the slow path: the integrator's ordinary charging resistor;
- Dn06 (1N914) then Dn07 (SFD108) in series, both pointing toward the control node: the fast
  path, which conducts only when the follower output exceeds the control voltage by the two
  diodes' forward drops, and then charges Cn06 far faster than Rn40 can;
- Dn08 (1N914) from the control node back to the integrator node: a fast discharge when the
  follower output falls more than one drop below the control voltage.

So Dn07 is a threshold element of the dual-time-constant integrator: with Dn06 it sets how
far the signal must outrun the control voltage before the fast attack opens. It is the only
compressor diode not printed 1N914. That a germanium diode was chosen to lower that
threshold below two silicon drops is an inference from the circuit, not a documented fact.

### What was searched, and found

- Web search for "SFD108 diode" and "SFD108 germanium diode Sescosem", 2026-12-09.
- A distributor's type listing (`littlediode.com/components/SFD108.html`): germanium, DO-7
  case, maker SGS-Thomson, VRRM 100 V, IF(av) 30 mA, VF max 1.0 V at IF 5.0 mA, IR 250 uA at
  100 V, surge 0.5 A, 85 C maximum; equivalent SFD108B.
- Radiomuseum's type listing (`radiomuseum.org/tubes/tube_sfd108.html`): germanium
  point-contact, DO-7, 30 mA, 100 V, citing Thomson literature. The site refused automated
  fetching; only the search engine's summary was read.
- A German diode table (`qsl.net/dl7avf/charts/semi/dioden.html`) lists SFD108A (100 V,
  50 mA, DO-7) as a gold-bonded switching diode; SFD108 itself is not listed.
- Radiomuseum attributes the neighbouring SFD107 to COSEM (Saint-Egreve). No source tied the
  SFD108 to Sescosem by name.
- The same radiomuseum search summary gives the SFD108 as replaceable by AA132, OA81 or OA91.
  This is the basis for borrowing the OA91 parameters below. It is a search summary only, not
  a page read, so it is an Estimated basis, not a documented equivalence.
- No manufacturer datasheet and no SPICE model of the SFD108 was found.

The class, germanium, rests on two listings of the SFD108 itself (the distributor's, and
radiomuseum's search summary) and one of its sibling SFD108A (the German table, which calls
it a gold-bonded switching diode). How it is made (point-contact or gold-bonded) is not
settled. The only forward figure is the distributor's maximum, 1.0 V at 5 mA.

### Parameters: Estimated, the KiCad-Spice-Library OA91 line

The model is the OA91 line of the KiCad-Spice-Library's `Models/Diode/DIODE2.lib` (commit
`3d7c89f4979de2548f8503e711e3eea31c55da46`, retrieved 2026-12-09; the file cites the
unofficial LTspice wiki standard library; the line names no maker). The OA91 is a documented
germanium point-contact general-purpose diode in the same DO-7 case and 100 V class (the line
has BV=100). It was preferred to the library's 1N34A line (BV=25) for that rating match. The
line was renamed SFD108; the LTspice-only field `type=germanium` and `Ikf=0` were dropped
(PSpice reads 0 as no knee, ngspice's default when the field is absent; ngspice warns on 0).
No numeric parameter changed. `Eg=1.11` is the source line's silicon band gap and affects
only temperature scaling.

Simulated cross-checks (`tests/sim/models.test.ts`): 0.692 V at 5 mA, under the listing's
1.0 V maximum; 0.247 V in series with 10k from 5 V (about 0.48 mA), inside the generic
0.2-0.9 V band, used because no source gives a figure near that current. A parts-database
entry for Semelab's OA91/05 gives VF max 2.1 V at 30 mA; the line gives 2.45 V there, so it
is not a faithful OA91 at the top of its range either.

**Restriction.** Nothing about the detector's absolute threshold may rest on this model: the
fast path's opening voltage is the sum of a 1N914 drop and this borrowed germanium knee.
Provenance: `lib/sim/models/SFD108.spice`.

## Types with no model

A decision, not a default. Five printed types have no model with provenance: BFR40 (Q704) and
BFR80 (Q703), the line amplifier's output pair, which the key excepts; IS920 (D600, D601),
and the zeners BZY88 C6V8 (ZD600) and BZY88 C9V1 (ZD601), which the key, a note about
transistors, does not reach. All five are off the noise-reduction path. None is in the
KiCad-Spice-Library's BJT, diode or zener files at the commit above (a BZX79C6V8 line is, but
no source here makes the BZY88 and BZX79 equivalent).

Each has an entry in `TYPE_MODELS` marked `unmodelled`, with its polarity and its basis.
`buildBlock` builds the part under its printed type as its model name, which names no
registered model. The card's structure is therefore complete, and any simulation that
reaches one of these parts throws `Unknown device model: <type>` when the netlist is
emitted. No simulation in the P1 plan or the large-signal plan reaches them: the line
amplifier and the power supply are not simulated. A model with provenance for each is needed
before a stock whole-card simulation. The compressors, which held the sixth such type until
the SFD108 model was registered, now emit a netlist.
