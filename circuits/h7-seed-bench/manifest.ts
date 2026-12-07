/**
 * The h7 Seed bench board's population manifest and audio paths (h7 Seed prototype plan, Task 10), checked by
 * `populationFindings` (`./population.ts`) on `h7SeedBench()` (`./board.ts`) in tests/circuits/h7-seed-bench.test.ts.
 *
 * THE TWO CONFIGURATIONS (spec "The board"; controller ruling CR-SEED-BOARD in docs/h7-seed-prototype/decisions.md):
 * - seed-default: the whole board codec path not fitted (its six blocks, the SG-210STF oscillator included), every
 *   selector on the Seed side, the USB data links off;
 * - board-codec: the whole codec path fitted, every selector on the codec side, the USB data links off.
 * There is no oscillator alternative: the through-hole oscillator was found but is not orderable and was not placed
 * (CR-SEED-OSCILLATOR, fix round 1), so the SG-210STF is the board's only oscillator.
 *
 * THE CONTROL FITS ARE NOT FIXED HERE. Each control position is an alternative, `pos<n>_fit` (`CONTROL_FITS`,
 * `./blocks/panel.ts`), whose fit is per effect with no default (circuits/h7-platform/pedal-population.ts:13). So
 * `MANIFEST.choices` names none of them, and `populationFindings(MANIFEST)` throws for want of one, by design; a
 * build's manifest is `withControlFits(MANIFEST, fits)`, and the test sweeps all 64 combinations in both
 * configurations (`CONTROL_FIT_COMBINATIONS`). On the bench the pot and button are off the board (bench plan Task 3,
 * `./off-board.ts`), so a position's `pot` option fits no board part and its `button` option fits the pull-up
 * `panel_r_pu<n>` alone; the off-board part itself is fitted by `./rig.ts`.
 *
 * THE AUDIO PATHS START AND END AT THE JACK JUNCTIONS' T PADS (`bypass_jn_in_x`, `bypass_jn_out_x`): on the bench the
 * jacks are wired to those pads, and a pad is on the net the fork's jack tip was.
 *
 * THE AUDIO PATHS are waypoint chains (Ruling A, `./population.ts`'s header): a waypoint is one pin; consecutive
 * waypoints share a net in the fitted network, or are two pins of one fitted component (one unit), meaning the
 * signal passes through it; a path never steps through a connector. **The relays are energised, in the effect
 * position**: each path passes through a relay as two waypoints, its common then its normally open contact (input)
 * or its normally open then its common (output), from `RELAY_CONTACTS["coils on"]` (`./blocks/bypass.ts`). The
 * bypass (coils off, the NC contacts) is never an audio path; Task 8 checks it on its own.
 *
 * DRIVERS: every output pin a selector keeps apart (`AudioPaths.drivers`): per channel the common input stage's
 * follower (the input selector's centre), the Seed-side output level amplifier (the output selector's pin 1) and the
 * difference amplifier (its pin 3); and the oscillator, the clock net's one driver. The test holds the list complete:
 * every op-amp output on a selector pin's net is in it, and each output selector's pins 1 and 3 each carry one.
 */
import { h7SeedBench } from "./board.ts"
import { CONTROL_FITS } from "./blocks/panel.ts"
import { RELAY_CONTACTS } from "./blocks/bypass.ts"
import { codecPathParts } from "./blocks/codec-path.ts"
import { testPads } from "./test-points.ts"
import type { Alternative, AudioPaths, Configuration, PopulationManifest, SelectorSetting, SignalPath, Waypoint } from "./population.ts"

type Channel = "L" | "R"
type Fit = "pot" | "button"

const CHANNELS: readonly Channel[] = ["L", "R"]

/** The board's ids for the codec path: each codec-path block's component ids under its prefix. */
const CODEC_PATH_PREFIXES: readonly string[] = codecPathParts().map((p) => p.prefix)

/**
 * The test pads that sit in the codec path's blocks (CR-BENCH-TEST-POINTS) are part of it: a probe on a rail or stage output of
 * parts that are not fitted would hang on a net with nothing on it, so the pad is not fitted either.
 */
const CODEC_PATH_TEST_PADS: readonly string[] = testPads(h7SeedBench()).filter((p) => CODEC_PATH_PREFIXES.includes(p.block)).map((p) => p.id)

export const CODEC_PATH_IDS: readonly string[] = [
  ...codecPathParts().flatMap((p) => p.network.components.map((c) => `${p.prefix}_${c.id}`)),
  ...CODEC_PATH_TEST_PADS,
]

/** The four audio selectors, by board id. */
export const SELECTORS: readonly string[] = ["audio_in_sel_in_l", "audio_in_sel_in_r", "audio_out_sel_out_l", "audio_out_sel_out_r"]

/** The panel's control-fit alternatives under the board's prefix for the panel block. */
export const BOARD_CONTROL_FITS: readonly Alternative[] = CONTROL_FITS.map((alt) => ({
  id: alt.id,
  options: Object.fromEntries(Object.entries(alt.options).map(([option, ids]) => [option, ids.map((id) => `panel_${id}`)])),
}))

const selectorsOn = (side: SelectorSetting["side"]): SelectorSetting[] => SELECTORS.map((header) => ({ header, side }))

/** The manifest with no control fit chosen; see the module comment. */
export const MANIFEST: PopulationManifest = {
  notFitted: { "seed-default": CODEC_PATH_IDS, "board-codec": [] },
  alternatives: BOARD_CONTROL_FITS,
  choices: { "seed-default": {}, "board-codec": {} },
  selectors: { "seed-default": selectorsOn("seed"), "board-codec": selectorsOn("codec") },
  usbLinks: { "seed-default": "off", "board-codec": "off" },
}

/** The six positions' fits, pos1 to pos6. */
export type ControlFits = readonly [Fit, Fit, Fit, Fit, Fit, Fit]

/** `manifest` with every control position's fit chosen, the same in both configurations (the panel does not change with the codec). */
export function withControlFits(manifest: PopulationManifest, fits: ControlFits): PopulationManifest {
  const chosen = Object.fromEntries(fits.map((fit, i) => [`pos${i + 1}_fit`, fit]))
  const choices = (config: Configuration) => ({ ...manifest.choices[config], ...chosen })
  return { ...manifest, choices: { "seed-default": choices("seed-default"), "board-codec": choices("board-codec") } }
}

/** All 64 control-fit combinations. */
export const CONTROL_FIT_COMBINATIONS: readonly ControlFits[] = Array.from({ length: 64 }, (_, k) => {
  const fit = (bit: number): Fit => ((k >> bit) & 1) === 0 ? "pot" : "button"
  return [fit(0), fit(1), fit(2), fit(3), fit(4), fit(5)] as const
})

const w = (component: string, pin: string, unit?: string): Waypoint => unit === undefined ? { component, pin } : { component, unit, pin }

/** The op-amp unit for a channel: A = L, B = R (schematic-checklist.md:149, as every dual here). */
const unitOf = (x: Channel): string => (x === "L" ? "A" : "B")

/** A relay's common and normally open contact for a channel, energised (RELAY_CONTACTS "coils on": pole A = L, pole B = R). */
function energised(x: Channel): { readonly com: string; readonly no: string } {
  const pair = RELAY_CONTACTS["coils on"][x === "L" ? 0 : 1]
  if (pair === undefined) {
    throw new Error("blocks/bypass.ts RELAY_CONTACTS[\"coils on\"] has no pole for this channel; the audio paths pass through the energised contacts named there")
  }
  return { com: pair[0], no: pair[1] }
}

/** Jack tip, through the input relay's COM -> NO, to FX_IN_x. */
function inputRelay(x: Channel): Waypoint[] {
  const lc = x.toLowerCase()
  const { com, no } = energised(x)
  return [w(`bypass_jn_in_${lc}`, "T"), w("bypass_k_byp_in", com), w("bypass_k_byp_in", no)]
}

/** The common input stage, FX_IN_x to the follower's output (the input selector's centre). */
function commonInput(x: Channel): Waypoint[] {
  const lc = x.toLowerCase()
  const u = unitOf(x)
  return [
    w(`audio_in_r_rf_${lc}`, "a"), w(`audio_in_r_rf_${lc}`, "b"),
    w(`audio_in_c_in_${lc}`, "a"), w(`audio_in_c_in_${lc}`, "b"),
    w(`audio_in_r_div_top_${lc}`, "a"), w(`audio_in_r_div_top_${lc}`, "b"),
    w("audio_in_u_in", "in+", u), w("audio_in_u_in", "out", u),
  ]
}

/** From the output selector's centre, the common output stage, to FX_OUT_x, through the output relay's NO -> COM, to the jack. */
function commonOutput(x: Channel): Waypoint[] {
  const lc = x.toLowerCase()
  const u = unitOf(x)
  const { com, no } = energised(x)
  return [
    w(`audio_out_c_oin_${lc}`, "a"), w(`audio_out_c_oin_${lc}`, "b"),
    w("audio_out_u_ocom", "in+", u), w("audio_out_u_ocom", "out", u),
    w(`audio_out_r_s_${lc}`, "a"), w(`audio_out_r_s_${lc}`, "b"),
    w(`audio_out_c_dc_${lc}`, "a"), w(`audio_out_c_dc_${lc}`, "b"),
    w("bypass_k_byp_out", no), w("bypass_k_byp_out", com), w(`bypass_jn_out_${lc}`, "T"),
  ]
}

/** Seed socket A pads: contract pins 16-19 are pads 16-19 of socket A (architecture.md:127). */
const SEED_IN_PAD: Readonly<Record<Channel, string>> = { L: "16", R: "17" }
const SEED_OUT_PAD: Readonly<Record<Channel, string>> = { L: "18", R: "19" }

function seedIn(x: Channel): SignalPath {
  const lc = x.toLowerCase()
  const u = unitOf(x)
  return {
    name: `seed in ${x}: jack to Seed pin ${SEED_IN_PAD[x]}`,
    waypoints: [
      ...inputRelay(x), ...commonInput(x),
      w(`audio_in_r_lin_${lc}`, "a"), w(`audio_in_r_lin_${lc}`, "b"),
      w("audio_in_u_lvl", "in-", u), w("audio_in_u_lvl", "out", u),
      w(`audio_in_r_s_${lc}`, "a"), w(`audio_in_r_s_${lc}`, "b"),
      w(`audio_in_c_seed_${lc}`, "a"), w(`audio_in_c_seed_${lc}`, "b"),
      w("seed_j_seed_a", SEED_IN_PAD[x]),
    ],
  }
}

function seedOut(x: Channel): SignalPath {
  const lc = x.toLowerCase()
  const u = unitOf(x)
  return {
    name: `seed out ${x}: Seed pin ${SEED_OUT_PAD[x]} to jack`,
    waypoints: [
      w("seed_j_seed_a", SEED_OUT_PAD[x]),
      w(`audio_out_c_so_${lc}`, "a"), w(`audio_out_c_so_${lc}`, "b"),
      w(`audio_out_r_olin_${lc}`, "a"), w(`audio_out_r_olin_${lc}`, "b"),
      w("audio_out_u_olvl", "in-", u), w("audio_out_u_olvl", "out", u),
      ...commonOutput(x),
    ],
  }
}

/** PCM3060 pins (codec.ts, u_codec): VINL 25, VINR 26; VOUTL+ 20, VOUTL- 19, VOUTR+ 18, VOUTR- 17. */
const VIN_PIN: Readonly<Record<Channel, string>> = { L: "25", R: "26" }
const VOUT_PINS: Readonly<Record<Channel, { readonly plus: string; readonly minus: string }>> = { L: { plus: "20", minus: "19" }, R: { plus: "18", minus: "17" } }

function codecIn(x: Channel): SignalPath {
  const lc = x.toLowerCase()
  const u = unitOf(x)
  return {
    name: `codec in ${x}: jack to the PCM3060's VIN${x}`,
    waypoints: [
      ...inputRelay(x), ...commonInput(x),
      w(`adc_drv_c_ac_${lc}`, "a"), w(`adc_drv_c_ac_${lc}`, "b"),
      w(`adc_drv_r_in_${lc}`, "a"), w(`adc_drv_r_in_${lc}`, "b"),
      w("adc_drv_u_adc", "in-", u), w("adc_drv_u_adc", "out", u),
      w(`adc_drv_r_o_${lc}`, "a"), w(`adc_drv_r_o_${lc}`, "b"),
      w("codec_u_codec", VIN_PIN[x]),
    ],
  }
}

/** One leg of the difference amplifier: VOUT+ through C_A, R1 to in-; VOUT- through C_A, R2 to in+ (analog.md:198). */
function codecOut(x: Channel, leg: "plus" | "minus"): SignalPath {
  const lc = x.toLowerCase()
  const u = unitOf(x)
  const [cap, res, input] = leg === "plus" ? ["c_ap", "r_d1", "in-"] : ["c_am", "r_d2", "in+"]
  return {
    name: `codec out ${x} (VOUT${x}${leg === "plus" ? "+" : "-"} leg): PCM3060 to jack`,
    waypoints: [
      w("codec_u_codec", VOUT_PINS[x][leg]),
      w(`diff_${cap}_${lc}`, "a"), w(`diff_${cap}_${lc}`, "b"),
      w(`diff_${res}_${lc}`, "a"), w(`diff_${res}_${lc}`, "b"),
      w("diff_u_out", input, u), w("diff_u_out", "out", u),
      ...commonOutput(x),
    ],
  }
}

/**
 * The SAI lines (sai-iso.ts TO_MODULE; contract pins 32-35 are socket B pads 12-15, architecture.md:127): DOUT, LRCK
 * and BCK from the codec pin through its 33 ohm, an SN74LVC3G34 gate and its 470 ohm to the socket; DIN from the
 * socket through the SN74LVC1G34 to the codec. PCM3060 pins: DOUT 3, LRCK1 4, BCK1 5, DIN 12, SCKI1 6, SCKI2 9.
 */
const TO_MODULE: ReadonlyArray<{ readonly line: string; readonly codecPin: string; readonly gate: string; readonly pad: string }> = [
  { line: "dout", codecPin: "3", gate: "1", pad: "12" },
  { line: "lrck", codecPin: "4", gate: "2", pad: "14" },
  { line: "bck", codecPin: "5", gate: "3", pad: "15" },
]

function digital(): SignalPath[] {
  const out = TO_MODULE.map(({ line, codecPin, gate, pad }): SignalPath => ({
    name: `SAI ${line.toUpperCase()}: PCM3060 pin ${codecPin} to Seed pin ${Number(pad) + 20}`,
    waypoints: [
      w("codec_u_codec", codecPin), w(`codec_r_${line}`, "a"), w(`codec_r_${line}`, "b"),
      w("sai_iso_u_iso_m", "A", gate), w("sai_iso_u_iso_m", "Y", gate),
      w(`sai_iso_r_iso_${line}`, "a"), w(`sai_iso_r_iso_${line}`, "b"),
      w("seed_j_seed_b", pad),
    ],
  }))
  const din: SignalPath = {
    name: "SAI DIN: Seed pin 33 to PCM3060 pin 12",
    waypoints: [w("seed_j_seed_b", "13"), w("sai_iso_u_iso_c", "2"), w("sai_iso_u_iso_c", "4"), w("codec_u_codec", "12")],
  }
  const clocks = ["6", "9"].map((pin): SignalPath => ({
    name: `clock: the SG-210STF to PCM3060 pin ${pin}`,
    waypoints: [w("codec_sup_u_xo", "3"), w("codec_u_codec", pin)],
  }))
  return [...out, din, ...clocks]
}

export const AUDIO_PATHS: AudioPaths = {
  seed: CHANNELS.flatMap((x) => [seedIn(x), seedOut(x)]),
  codec: CHANNELS.flatMap((x) => [codecIn(x), codecOut(x, "plus"), codecOut(x, "minus")]),
  digital: digital(),
  drivers: [
    ...CHANNELS.flatMap((x) => [
      w("audio_in_u_in", "out", unitOf(x)),
      w("audio_out_u_olvl", "out", unitOf(x)),
      w("diff_u_out", "out", unitOf(x)),
    ]),
    w("codec_sup_u_xo", "3"),
  ],
}
