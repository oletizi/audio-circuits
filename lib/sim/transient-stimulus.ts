/**
 * Transient stimuli and the SPICE source text they become. Kept apart from
 * `netlist.ts` so the deck assembler stays about the deck, and the waveform
 * arithmetic is testable on its own.
 */

export type TransientStimulus =
  | { readonly kind: "sine"; readonly amplitude: number; readonly frequencyHz: number; readonly offset: number }
  | { readonly kind: "step"; readonly from: number; readonly to: number; readonly atSeconds: number; readonly riseSeconds: number }
  | { readonly kind: "steppedSine"; readonly amplitudeBefore: number; readonly amplitudeAfter: number; readonly frequencyHz: number; readonly atSeconds: number }
  | { readonly kind: "burst"; readonly amplitude: number; readonly frequencyHz: number; readonly startSeconds: number; readonly stopSeconds: number }

export interface TransientSettings {
  /** `.tran` tstep */
  readonly stepSeconds: number
  /** `.tran` tstop */
  readonly stopSeconds: number
  /** `.tran` tstart */
  readonly saveFromSeconds: number
  /** `.tran` tmax */
  readonly maxStepSeconds: number
}

/** PWL samples per burst cycle. A linear segment of a sine sampled at N points per cycle
 * deviates from it by at most 1 - cos(pi/N), which is 0.12 percent of amplitude at 64. */
const BURST_POINTS_PER_CYCLE = 64
/** The burst's falling edge to zero after its last sample, so PWL times stay strictly increasing. */
const BURST_EDGE_SECONDS = 1e-9
/** A burst's PWL is a literal list in the deck; refuse one that would emit an absurd line count. */
const MAX_BURST_POINTS = 200000

function positiveFinite(value: number, label: string): void {
  if (!Number.isFinite(value) || value <= 0) {
    throw new Error(`${label} must be a finite number greater than zero, got ${value}`)
  }
}

function finite(value: number, label: string): void {
  if (!Number.isFinite(value)) throw new Error(`${label} must be finite, got ${value}`)
}

/** Throws naming the field. Nothing is defaulted. */
export function assertTransientSettings(settings: TransientSettings): void {
  positiveFinite(settings.stepSeconds, "stepSeconds")
  positiveFinite(settings.stopSeconds, "stopSeconds")
  positiveFinite(settings.maxStepSeconds, "maxStepSeconds")
  finite(settings.saveFromSeconds, "saveFromSeconds")
  if (settings.saveFromSeconds < 0) {
    throw new Error(`saveFromSeconds must not be negative, got ${settings.saveFromSeconds}`)
  }
  if (settings.saveFromSeconds >= settings.stopSeconds) {
    throw new Error(
      `saveFromSeconds (${settings.saveFromSeconds}) must be less than stopSeconds (${settings.stopSeconds})`,
    )
  }
}

const num = (value: number): string => value.toExponential(12)

/** The burst as a densely sampled PWL, chosen over a SIN source gated by a PWL-controlled
 * switch because it adds no extra element or node to the deck (so no name can collide and
 * no switch model has to be carried), and its zero-before/zero-after property is exact by
 * construction. The sine runs from phase 0 at startSeconds; the cost is the 0.12 percent
 * shape error stated at BURST_POINTS_PER_CYCLE. */
function burstPwl(stimulus: Extract<TransientStimulus, { kind: "burst" }>): string {
  const { amplitude, frequencyHz, startSeconds, stopSeconds } = stimulus
  finite(amplitude, "burst amplitude")
  positiveFinite(frequencyHz, "burst frequencyHz")
  finite(startSeconds, "burst startSeconds")
  positiveFinite(stopSeconds, "burst stopSeconds")
  if (startSeconds < 0) throw new Error(`burst startSeconds must not be negative, got ${startSeconds}`)
  if (stopSeconds <= startSeconds) {
    throw new Error(`burst stopSeconds (${stopSeconds}) must be greater than startSeconds (${startSeconds})`)
  }
  const dt = 1 / (frequencyHz * BURST_POINTS_PER_CYCLE)
  const count = Math.ceil((stopSeconds - startSeconds) / dt)
  if (count > MAX_BURST_POINTS) {
    throw new Error(`burst would need ${count} PWL points, over the limit of ${MAX_BURST_POINTS}`)
  }
  const points: Array<readonly [number, number]> = []
  if (startSeconds > 0) points.push([0, 0])
  // Loop samples stop short of stopSeconds, which is appended explicitly below; a sample
  // that lands on it within rounding error would duplicate its time and ngspice rejects that.
  const lastLoopTime = stopSeconds - dt * 1e-6
  for (let i = 0; i < count; i++) {
    const t = startSeconds + i * dt
    if (t >= lastLoopTime) break
    points.push([t, amplitude * Math.sin(2 * Math.PI * frequencyHz * (t - startSeconds))])
  }
  points.push([stopSeconds, amplitude * Math.sin(2 * Math.PI * frequencyHz * (stopSeconds - startSeconds))])
  points.push([stopSeconds + BURST_EDGE_SECONDS, 0])
  return `PWL(${points.map(([t, v]) => `${num(t)} ${num(v)}`).join(" ")})`
}

function stepPwl(stimulus: Extract<TransientStimulus, { kind: "step" }>): string {
  const { from, to, atSeconds, riseSeconds } = stimulus
  finite(from, "step from")
  finite(to, "step to")
  positiveFinite(atSeconds, "step atSeconds")
  positiveFinite(riseSeconds, "step riseSeconds")
  return `PWL(0 ${num(from)} ${num(atSeconds)} ${num(from)} ${num(atSeconds + riseSeconds)} ${num(to)})`
}

/** A sine whose amplitude changes at `atSeconds`, as an ngspice behavioural source
 * (`B1 ... V = expr`): the phase is that of one continuous sine across the step, and the
 * deck stays one line. The clause is the whole `V = ...` expression, for a B element. */
function steppedSineExpression(stimulus: Extract<TransientStimulus, { kind: "steppedSine" }>): string {
  const { amplitudeBefore, amplitudeAfter, frequencyHz, atSeconds } = stimulus
  positiveFinite(amplitudeBefore, "steppedSine amplitudeBefore")
  positiveFinite(amplitudeAfter, "steppedSine amplitudeAfter")
  positiveFinite(frequencyHz, "steppedSine frequencyHz")
  positiveFinite(atSeconds, "steppedSine atSeconds")
  return `V = (time < ${num(atSeconds)} ? ${num(amplitudeBefore)} : ${num(amplitudeAfter)}) * sin(2*pi*${num(frequencyHz)}*time)`
}

/** True for a stimulus emitted as a behavioural (B) source rather than a V line's waveform. */
export function isBehavioural(stimulus: TransientStimulus): boolean {
  return stimulus.kind === "steppedSine"
}

/** The waveform clause of a V line (`SIN(...)` or `PWL(...)`), or for a behavioural
 * stimulus (`isBehavioural`) the `V = ...` clause of a B line. */
export function stimulusClause(stimulus: TransientStimulus): string {
  switch (stimulus.kind) {
    case "sine":
      finite(stimulus.amplitude, "sine amplitude")
      finite(stimulus.offset, "sine offset")
      positiveFinite(stimulus.frequencyHz, "sine frequencyHz")
      return `SIN(${num(stimulus.offset)} ${num(stimulus.amplitude)} ${num(stimulus.frequencyHz)} 0 0 0)`
    case "step":
      return stepPwl(stimulus)
    case "steppedSine":
      return steppedSineExpression(stimulus)
    case "burst":
      return burstPwl(stimulus)
  }
}
