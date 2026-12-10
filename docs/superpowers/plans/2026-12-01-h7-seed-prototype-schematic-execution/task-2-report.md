Task 2 report: the population manifest and its check

Status: DONE (see "Full checks" for the suite result)

Files
- Created circuits/h7-seed-prototype/population.ts (about 370 lines)
- Created tests/circuits/h7-seed-prototype-population.test.ts

Implementation
- Types exactly as the brief: Configuration, SelectorSetting, Alternative, PopulationManifest,
  Waypoint, SignalPath, AudioPaths. Also exports CONFIGURATIONS (the two configurations, in order).
- fittedNetwork(network, manifest, config):
  - throws on a manifest id the network lacks (notFitted, alternative option ids, selector headers),
    on an alternative with no choice in the configuration, on a choice naming no option of its
    alternative, on a choice for an undeclared alternative, on a selector set but not fitted, on a
    selector that is not a single-unit connector with nets on pins 1/2/3;
  - removes notFitted ids, and each unchosen option's ids that the chosen option does not also name;
  - joins each selector's centre pin (pin "2") to the side's pin ("1" seed, "3" codec, from plan
    Task 7) by union-find over net names, renaming nets on component pins, unit pins, ports and block
    ports (block componentIds are filtered to the fitted ones). The input network is not mutated.
  - usbLinks "fitted" throws: the manifest names no links header or pin pairs, so it cannot be joined.
    "off" is the network as modelled. Both configurations in plan Task 10 are "off".
- populationFindings(network, manifest, footprintDir, paths):
  - seed-default: every fitted part has a footprint and isThroughHole (Task 1); every seed path holds;
  - board-codec: every codec and digital path holds;
  - both: no net carries two fitted drivers; for each alternative, the chosen option is fitted whole
    and no unchosen option has any fitted part ("both options fitted").

Controller ruling applied (Waypoint is one pin): consecutive waypoints hold on (a) a shared net in the
fitted network, or (b) two pins of the same fitted component on the same unit. Every waypoint's
component must be on the board and fitted. Documented in population.ts's header comment.

Interface additions / decisions beyond the brief (please review)
1. AudioPaths gains `drivers: readonly Waypoint[]`: the output pins that must never share a net (each
   selector-facing output, every oscillator output). The network cannot say which pin of an `ic` is an
   output, so the list is explicit. It catches both selector sides joined (the two sides' nets merge,
   so the Seed-side amp and the codec output land on one net) and two oscillators fitted together
   (both on the clock net). Task 10's AUDIO_PATHS must supply `drivers`.
2. Rule (b) is refused for kind "connector": a header's or socket's pins are joined only by a shunt or
   cable outside it, so a path could otherwise step across a selector regardless of its shunt, or
   through the Seed socket. Reported as a finding naming the path and connector. A path through a codec
   `ic` is not detectable here; path authors keep to the brief's "never through a codec".
3. Overlapping option ids: a part the chosen option names is kept fitted even if an unchosen option
   also names it; the check then reports the alternative with both options fitted. This is how
   "an alternative with both options fitted" (and plan Task 10's "pos1 pot with r_pu1 still fitted")
   can arise at all, since `choices` is one string per alternative.
4. Selector pin names "1"/"2"/"3" are taken from plan Task 7 and fixed in SELECTOR_PIN.

Tests (fixture built in the test; every footprint verified on disk under
/Applications/KiCad/KiCad.app/Contents/SharedSupport/footprints: R_Axial_DIN0207_L6.3mm_D2.5mm_P7.62mm_Horizontal,
R_0603_1608Metric, C_Disc_D5.0mm_W2.5mm_P5.00mm, DIP-8_W7.62mm, PinHeader_1x02/1x03_P2.54mm_Vertical,
TSSOP-28_4.4x9.7mm_P0.65mm, Oscillator_DIP-8, Oscillator_DIP-14)
- fittedNetwork: removes not-fitted/unchosen and joins the selector per side; input untouched;
  usbLinks fitted throws.
- positive: populationFindings is [] in both configurations.
- negative controls (all from the brief): SMD resistor on the seed path (names r_series); not-fitted id
  off the board throws (ghost_part); codec-path resistor on the wrong net (names "codec in", board-codec,
  and the seed path is unaffected); both selector sides joined (two outputs on one net, u_seed_amp and
  u_codec); series resistor removed with shunt cap, bleed and feedback kept (names r_series, both
  off-board and via notFitted); only the bypass left between jacks (seed path broken); digital path cut
  (names "sai sdout"); alternative with both options fitted (names osc_fit); no choice throws (osc_fit).
- extra: two oscillators fitted together with no alternative (two outputs on one net, x_osc_a and
  x_osc_b); a path stepping through a header is reported.
I printed each negative's findings once (temporary copy of the test, deleted) and confirmed each fails
for the stated reason only, e.g. "board-codec: two outputs on one net "SEED_SIDE": u_seed_amp.A.out,
u_codec.VOUT" and "path "seed in to out" in seed-default: waypoint 1 (r_series.a) is broken: component
"r_series" is not on the board".

TDD evidence
- RED: `bun test tests/circuits/h7-seed-prototype-population.test.ts` -> "error: Cannot find module
  '../../circuits/h7-seed-prototype/population.ts'", 0 pass 1 fail.
- GREEN: same command -> 15 pass, 0 fail, 23 expect() calls.

Full checks
- `bun run typecheck`: clean.
- verify.sh (PEDALS_REPO set): 17 PASS.
- `bun test`: 3508 pass, 1 fail across 333 files; the one failure is the baseline
  tests/stripboard/temp-scratch.test.ts, offender "schgen-trial/comparator-controls.test.ts: 1 unnamed
  site(s)" (rerun alone to confirm), not this task.

Self-review
- No `any`, no `as` casts (const assertions removed too), no ts-ignore; relative .ts imports; file
  under 500 lines; every throw names what is missing, where to fix it, and why it is not defaulted.
- No temp dirs created by the tests.

Concerns
- The `drivers` field and the connector refusal are additions the reviewer should confirm.
- usbLinks "fitted" is refused rather than modelled; if a later task needs a fitted-links configuration,
  the manifest must name the links header and pin pairs.
