/**
 * The h7 Seed bench board's population manifest and audio paths (h7 Seed prototype plan, Task 10), checked by
 * `populationFindings` (`./population.ts`) on `h7SeedBench()` (`./board.ts`) in integration/circuits/h7-seed-bench.test.ts.
 *
 * ONE CONFIGURATION, seed-default: every selector on the Seed side, the USB data links off. The fork had a second,
 * board-codec, fitting the board codec's path; that path is not on this board (the owner's G343) and the configuration
 * is deleted with it (ruling R37a, CR-BENCH-G343 in docs/h7-seed-bench/decisions.md). Nothing on the board is not
 * fitted, so `notFitted` is empty; the four selectors stay, each with its codec position reaching only a bias resistor
 * (ruling R37b).
 *
 * THE CONTROL FITS ARE NOT FIXED HERE. Each control position is an alternative, `pos<n>_fit` (`CONTROL_FITS`,
 * `./blocks/panel.ts`), whose fit is per effect with no default (circuits/h7-platform/pedal-population.ts:13). So
 * `MANIFEST.choices` names none of them, and `populationFindings(MANIFEST)` throws for want of one, by design; a
 * build's manifest is `withControlFits(MANIFEST, fits)`, and the test sweeps all 64 combinations
 * (`CONTROL_FIT_COMBINATIONS`). On the bench the pot and button are off the board (bench plan Task 3,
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
 * follower (the input selector's centre) and the Seed-side output level amplifier (the output selector's pin 1). The
 * difference amplifiers that drove the output selectors' pin 3, and the oscillator, went with the codec path (G343).
 * The test holds the list complete: every op-amp output on a selector pin's net is in it.
 */
import { CONTROL_FITS } from "./blocks/panel.ts"
import { RELAY_CONTACTS } from "./blocks/bypass.ts"
import type { Alternative, AudioPaths, PopulationManifest, SignalPath, Waypoint } from "./population.ts"

type Channel = "L" | "R"
type Fit = "pot" | "button"

const CHANNELS: readonly Channel[] = ["L", "R"]

/** The four audio selectors, by board id. */
export const SELECTORS: readonly string[] = ["audio_in_sel_in_l", "audio_in_sel_in_r", "audio_out_sel_out_l", "audio_out_sel_out_r"]

/** The panel's control-fit alternatives under the board's prefix for the panel block. */
export const BOARD_CONTROL_FITS: readonly Alternative[] = CONTROL_FITS.map((alt) => ({
  id: alt.id,
  options: Object.fromEntries(Object.entries(alt.options).map(([option, ids]) => [option, ids.map((id) => `panel_${id}`)])),
}))

/** The manifest with no control fit chosen; see the module comment. */
export const MANIFEST: PopulationManifest = {
  notFitted: { "seed-default": [] },
  alternatives: BOARD_CONTROL_FITS,
  choices: { "seed-default": {} },
  selectors: { "seed-default": SELECTORS.map((header) => ({ header, side: "seed" })) },
  usbLinks: { "seed-default": "off" },
}

/** The six positions' fits, pos1 to pos6. */
export type ControlFits = readonly [Fit, Fit, Fit, Fit, Fit, Fit]

/** `manifest` with every control position's fit chosen. */
export function withControlFits(manifest: PopulationManifest, fits: ControlFits): PopulationManifest {
  const chosen = Object.fromEntries(fits.map((fit, i) => [`pos${i + 1}_fit`, fit]))
  return { ...manifest, choices: { "seed-default": { ...manifest.choices["seed-default"], ...chosen } } }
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

export const AUDIO_PATHS: AudioPaths = {
  seed: CHANNELS.flatMap((x) => [seedIn(x), seedOut(x)]),
  drivers: CHANNELS.flatMap((x) => [w("audio_in_u_in", "out", unitOf(x)), w("audio_out_u_olvl", "out", unitOf(x))]),
}
