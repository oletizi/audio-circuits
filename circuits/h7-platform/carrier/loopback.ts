/**
 * The carrier's analog loopback (h7 carrier loopback plan, Task 4; CR-CARRIER-BLOCKS `loopback`): each
 * channel's DAC leg VOUTx+ back into the same channel's ADC input VINx through a fixed attenuator, and
 * the two unused DAC legs to test pads. Every value, net and topology is a ruling's constant in
 * `../carrier-rulings.ts`, imported, never retyped:
 *
 * - CR-CARRIER-LOOPBACK-ATTENUATOR (`LOOPBACK_ATTENUATOR`), per channel: the series resistor from
 *   VOUTx+ to VINx and the shunt from VINx to VBIAS_x, each 10.2 kOhm 1 %; VBIAS_x a mid-VCC node built
 *   as AIO-10 builds it (schematic-checklist.md:160), 2 x 2.00 kOhm 0.1 % from 5V_A_CODEC to GND with
 *   10 uF X7R at the node. VBIAS_L and VBIAS_R are this block's private nets. The series resistor is a
 *   departure from the pedal's AIO-11 (schematic-checklist.md:161), which the ruling states and answers.
 * - CR-CARRIER-UNUSED-DAC-LEG (`UNUSED_DAC_LEG`): VOUTL- and VOUTR- open, one probe test pad each.
 *
 * Tolerances and dielectric are the ruling's and are carried in each part's source; the model's
 * resistor and capacitor carry a value only, and a schematic needs no MPN (G245).
 *
 * THE PORTS: VOUTL+, VOUTL-, VOUTR+, VOUTR-, VINL, VINR, 5V_A_CODEC and GND.
 */
import type { Component, Network } from "../../../lib/model/index.ts"
import { CAPACITOR, RESISTOR } from "../parts.ts"
import { LOOPBACK_ATTENUATOR, UNUSED_DAC_LEG } from "../carrier-rulings.ts"
import { block, capacitor, part, resistor } from "../pedal/build.ts"

/** The block's `include()` prefix: the last of CR-CARRIER-BLOCKS (`CARRIER_BLOCKS`). */
export const LOOPBACK_PREFIX = "loopback"

const GND = "GND"
const ATT = LOOPBACK_ATTENUATOR.ruling
const LEG = UNUSED_DAC_LEG.ruling

export type Channel = (typeof LOOPBACK_ATTENUATOR.channels)[number]

/** One channel's attenuator parts, by role: the block's ids (before the `loopback_` prefix). */
export function channelPartIds(channel: Channel["channel"]): {
  readonly series: string; readonly shunt: string; readonly biasTop: string; readonly biasBottom: string; readonly biasCap: string
} {
  const x = channel.toLowerCase()
  return { series: `r_series_${x}`, shunt: `r_shunt_${x}`, biasTop: `r_vbias_top_${x}`, biasBottom: `r_vbias_bot_${x}`, biasCap: `c_vbias_${x}` }
}

/** The test pad's id on an unused DAC leg (before the `loopback_` prefix). */
export function legPadId(leg: (typeof UNUSED_DAC_LEG.legs)[number]): string {
  return `tp_${leg.replace("-", "_n").toLowerCase()}`
}

function attenuator(c: Channel): Component[] {
  const a = LOOPBACK_ATTENUATOR
  const ids = channelPartIds(c.channel)
  const tol = `${a.resistorTolerance * 100} %`
  const bias = `${ATT} (${c.bias}: 2 x 2.00 kOhm ${a.bias.tolerance * 100} % from ${a.bias.rail} to GND, 10 uF X7R at the node, as AIO-10 builds it); schematic-checklist.md:160`
  return [
    resistor(ids.series, a.seriesOhm, c.dacLeg, c.adcInput, RESISTOR, `${ATT} (series, ${c.dacLeg} to ${c.adcInput}, ${tol})`),
    resistor(ids.shunt, a.shuntOhm, c.adcInput, c.bias, RESISTOR, `${ATT} (shunt, ${c.adcInput} to ${c.bias}, ${tol})`),
    resistor(ids.biasTop, a.bias.topOhm, a.bias.rail, c.bias, RESISTOR, bias),
    resistor(ids.biasBottom, a.bias.bottomOhm, c.bias, GND, RESISTOR, bias),
    capacitor(ids.biasCap, a.bias.farads, c.bias, GND, CAPACITOR, bias),
  ]
}

export function loopbackBlock(): Network {
  const pads = UNUSED_DAC_LEG.legs.map((leg) =>
    part(legPadId(leg), "connector", { "1": leg }, UNUSED_DAC_LEG.part, `${LEG} (${leg} open, to one probe test pad)`))
  return block([...LOOPBACK_ATTENUATOR.channels.flatMap(attenuator), ...pads], [
    ...LOOPBACK_ATTENUATOR.channels.map((c) => c.dacLeg), ...UNUSED_DAC_LEG.legs,
    ...LOOPBACK_ATTENUATOR.channels.map((c) => c.adcInput), LOOPBACK_ATTENUATOR.bias.rail, GND,
  ])
}
