/**
 * Check 2, hole alignment (ruling R19). The jacks' ferrules float radially in their 12.5 holes,
 * so in the face's plane the board is located by the face parts in their face holes, not by the
 * side holes. `faceFit` finds the board offset (from the jack-centred pose) that minimises the
 * worst face part's excess over its radial play; each face part is then judged at that offset
 * against its play, with Tayda's face drilling, PCBWay's hole position and the part's own
 * thread limits stacked. The side holes' drilling moves to the jack rows: a jack's radial play
 * in its hole must cover the side drilling plus the offset the face parts impose.
 *
 * The template's own spacing is reported against the board's as finding rows: where they
 * disagree, no board offset centres every part, whatever the tolerances.
 */
import { placeHole } from "./enclosure.ts"
import type { FitMeasurement, Limit } from "./fit.ts"
import { axisXY, bushing, datumOf, faceParts, hole, JACK, jackTilt, panelAt, r3, type BaseCtx, type Ctx, type FaceFit } from "./fit-checks.ts"
import { stack } from "./tolerance.ts"

type XY = readonly [number, number]

/**
 * The translation t minimising max_i (|xy_i + t - hole_i| - play_i). Each term is a cone, so
 * the maximum is convex; it is minimised by a coarse-to-fine grid search (21 x 21 points over
 * +/-2 mm about the mean offset, the window shrunk to the best cell 14 times, to well under a
 * micrometre).
 */
export function minimaxFit(parts: readonly { xy: XY; hole: XY; play: number }[]): { t: [number, number]; worst: number } {
  if (parts.length === 0) throw new Error("minimaxFit needs at least one part with a known play")
  const worst = (tx: number, ty: number): number => Math.max(...parts.map((p) => Math.hypot(p.xy[0] + tx - p.hole[0], p.xy[1] + ty - p.hole[1]) - p.play))
  let cx = parts.reduce((s, p) => s + p.hole[0] - p.xy[0], 0) / parts.length
  let cy = parts.reduce((s, p) => s + p.hole[1] - p.xy[1], 0) / parts.length
  let half = 2
  const N = 10
  for (let k = 0; k < 14; k++) {
    let best = { x: cx, y: cy, w: worst(cx, cy) }
    for (let i = -N; i <= N; i++) {
      for (let j = -N; j <= N; j++) {
        const x = cx + (i * half) / N
        const y = cy + (j * half) / N
        const w = worst(x, y)
        if (w < best.w) best = { x, y, w }
      }
    }
    cx = best.x
    cy = best.y
    half = (2 * half) / N
  }
  return { t: [cx, cy], worst: worst(cx, cy) }
}

const METHOD = "minimax: the board offset minimising the worst fitted part's offset beyond its radial play (tools/cad/fit-face.ts)"

/** A face part's radial play in its hole, from the bushing's largest diameter; null when the hole holds a panel part or the diameter is unknown. */
function play(c: BaseCtx, p: ReturnType<typeof faceParts>[number]): number | null {
  if (panelAt(c, p.line) !== undefined) return null
  const b = bushing(p.model)
  return "missing" in b ? null : hole(c, p.line).dia / 2 - b.d / 2
}

export function faceFit(c: BaseCtx): FaceFit {
  const fitted = faceParts(c).flatMap((p) => {
    const pl = play(c, p)
    if (pl === null) return []
    const o = placeHole(c.spec, hole(c, p.line)).origin
    return [{ ref: p.ref, xy: axisXY(c, p), hole: [o[0], o[1]] as const, play: pl }]
  })
  const f = minimaxFit(fitted)
  return { t: f.t, worst: f.worst, parts: fitted.map((x) => x.ref), method: METHOD }
}

function faceRows(c: Ctx): FitMeasurement[] {
  return faceParts(c).map((p) => {
    const h = hole(c, p.line)
    const xy = axisXY(c, p)
    const o = placeHole(c.spec, h).origin
    const dx = xy[0] + c.fit.t[0] - o[0]
    const dy = xy[1] + c.fit.t[1] - o[1]
    const fitNote = `${METHOD}, fitted to ${c.fit.parts.join(", ")}: board offset (${r3(c.fit.t[0])}, ${r3(c.fit.t[1])}) from the jack-centred pose; worst fitted part ${r3(c.fit.worst)} beyond its play at nominal`
    const base = { check: 2 as const, subject: `${p.ref} axis to hole ${p.line} centre`, measured_mm: r3(Math.hypot(dx, dy)), unit: "mm" as const, hole: p.line }
    const panel = panelAt(c, p.line)
    if (panel !== undefined) {
      return { ...base, note: `dX ${r3(dx)}, dY ${r3(dy)} at the fit; ${fitNote}`, notRun: `hole ${p.line} holds ${panel.part.tayda} (${panel.role}), whose barrel diameter is not known; missing: ${panel.part.missing}` }
    }
    const b = bushing(p.model)
    if ("missing" in b) return { ...base, note: fitNote, notRun: b.missing }
    const value = r3(h.dia / 2 - b.d / 2)
    const stackNames = ["tayda-drill-position-face", "pcbway-hole-position"]
    const names = [...stackNames, "tayda-drill-diameter", ...b.stack]
    const known = stack(stackNames).mm
    const onStack = value < known ? `; this hole's radial play ${value} is smaller than the known position stack ${r3(known)} (Tayda's face drilling and PCBWay's hole position), so the row fails on the stack alone whatever the offset` : ""
    return {
      ...base,
      note: `dX ${r3(dx)}, dY ${r3(dy)} at the fit${p.missed ? "; the axis is in NO face hole (missed hole)" : ""}; ${fitNote}${onStack}; the part's own play in its board holes before soldering is not credited`,
      limit: { kind: "at most", value_mm: value, valueSource: `radial play: hole ${h.dia} (template line ${p.line}) minus ${b.source}, halved`, stack: names },
    }
  })
}

/**
 * The template's row-to-row spacing against the board's. Face holes are grouped into rows by
 * their template y; the reference row is the one with the most face parts (the higher y on a
 * tie). Each part's error along the enclosure's length is its axis Y minus its hole's Y; for
 * each other row the row reports the largest difference between the error of one of its parts
 * and that of a reference-row part, i.e. the largest pairwise disagreement between template
 * spacing and board spacing, and names the pair.
 */
interface Spaced {
  readonly line: number
  readonly ref: string
  readonly model: string
  readonly err: number
  readonly holeY: number
  readonly axisY: number
}

function spacingRow(row: readonly Spaced[], from: readonly Spaced[], kind: string): FitMeasurement {
  const pairs = row.flatMap((x) => from.map((y) => ({ x, y, d: Math.abs(x.err - y.err) })))
  const worst = pairs.sort((a, b) => b.d - a.d)[0]
  if (worst === undefined) throw new Error("a spacing comparison with no parts on one side")
  const template = Math.abs(worst.x.holeY - worst.y.holeY)
  const board = Math.abs(worst.x.axisY - worst.y.axisY)
  return {
    check: 2,
    subject: `template spacing: holes ${row.map((x) => x.line).join(", ")} (${row.map((x) => x.ref).join(", ")}) from holes ${from.map((x) => x.line).join(", ")} (${from.map((x) => x.ref).join(", ")})${kind}`,
    measured_mm: r3(worst.d),
    unit: "mm",
    hole: worst.x.line,
    holes: [...new Set([...row, ...from].map((x) => x.line))].sort((a, b) => a - b),
    note: `largest pair: ${worst.x.ref} (hole ${worst.x.line}) and ${worst.y.ref} (hole ${worst.y.line}): the template puts their holes ${r3(template)} apart along the enclosure's length, the board puts their axes ${r3(board)} apart (enclosure frame); a disagreement no board offset can take up, so it is a finding on the template, with no limit of its own (the parts' rows above judge its effect)`,
    limit: null,
  }
}

/**
 * Rows against the reference row, then the same part across two other rows: parts of one kind
 * share one play, so where two rows of the same part disagree with the board that pair binds the
 * fit (the toggles: the smallest play of all), and it is reported on its own.
 */
function spacingRows(c: Ctx): FitMeasurement[] {
  const rows = new Map<number, Spaced[]>()
  for (const p of faceParts(c)) {
    const h = hole(c, p.line)
    const holeY = placeHole(c.spec, h).origin[1]
    const axisY = axisXY(c, p)[1]
    rows.set(h.y, [...(rows.get(h.y) ?? []), { line: p.line, ref: p.ref, model: p.model, err: axisY - holeY, holeY, axisY }])
  }
  const list = [...rows.entries()].sort((a, b) => b[1].length - a[1].length || b[0] - a[0]).map(([, r]) => r)
  const refRow = list[0]
  if (refRow === undefined) return []
  const others = list.slice(1)
  const out = others.map((row) => spacingRow(row, refRow, ""))
  for (let i = 0; i < others.length; i++) {
    for (let j = i + 1; j < others.length; j++) {
      const a = others[i] ?? []
      const b = others[j] ?? []
      for (const model of new Set(a.map((x) => x.model))) {
        const sa = a.filter((x) => x.model === model)
        const sb = b.filter((x) => x.model === model)
        if (sb.length > 0) out.push(spacingRow(sa, sb, `, the same part (${model}) in both rows`))
      }
    }
  }
  return out
}

function jackRows(c: Ctx): FitMeasurement[] {
  return c.a.pose.fits.map((f) => {
    const h = hole(c, f.hole)
    const tilt = jackTilt(c, f.ref)
    const lateral = c.spec.wall_mm * Math.tan((tilt * Math.PI) / 180)
    const across = Math.hypot(f.residual[1] - c.fit.t[1], f.residual[2])
    const shank = datumOf(JACK, "ferrule_shank_dia")
    const side = ["tayda-drill-position-side", "pcbway-hole-position"]
    const limit: Limit = typeof shank === "number"
      ? { kind: "at most", value_mm: r3(h.dia / 2 - shank / 2), valueSource: `radial play: hole ${h.dia} minus ferrule shank ${shank}, halved`, stack: side }
      : { kind: "at most", value_mm: null, valueSource: "", valueMissing: shank.missing, stack: side }
    return {
      check: 2 as const,
      subject: `${f.ref} axis to hole ${f.hole} (side ${f.side})`,
      measured_mm: r3(across + lateral),
      unit: "mm" as const,
      hole: f.hole,
      note: `across the axis ${r3(across)}: the jack-centred pose's residual, moved by the face-part fit (the board offset the face parts impose): (Y ${r3(f.residual[1])}, Z ${r3(f.residual[2])}) with the face-part fit's board offset Y ${r3(c.fit.t[1])} taken off; plus ${r3(lateral)}, the jack axis being horizontal and the hole axis tilted ${r3(tilt)} deg by the draft, across the ${c.spec.wall_mm} wall`,
      limit,
    }
  })
}

export function check2(c: Ctx): FitMeasurement[] {
  return [...faceRows(c), ...spacingRows(c), ...jackRows(c)]
}
