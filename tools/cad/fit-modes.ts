/**
 * How each pot and toggle is held at its height, checked one way at a time (owner,
 * docs/known-gaps.md G355). Two ways, each with its own rows:
 *
 * - "two nuts" (the owner's preferred build: *"if there is room to fit a lower nut to the pots with
 *   the pots' end pins fitted all the way into the board, that's the easiest way manufacture the
 *   board"*): the part seated, a nut below the face and a washer and nut on top. Its rows: room in
 *   the gap for the lower nut, thread above the face for the top washer and nut, the pins through
 *   the board, and every collision and jack clearance at that height. Checked seated; and, where the
 *   nominal lifts two nuts allow (fit-height.ts twoNutLifts) do not include seated, also at the
 *   lowest of them.
 * - "body on the face": the part lifted up its pins until its mounting face bears on the face's
 *   inner surface, one washer and nut on top. Its rows: the face within reach above the seated part,
 *   the pins still through the board at that lift, the thread above the face, and every collision
 *   and jack clearance there.
 *
 * Every row is judged as usual, then `resolveModes` gives each control one row: pass when some way
 * passes at some height, FAIL when every way fails at every height checked, otherwise not run. The
 * mode rows are kept and shown under their control, but not counted on their own, since one way
 * failing is no fault when another fits. Nothing here picks a way for the owner.
 *
 * Geometric passes: `seated` (every board body at the face-part fit, nothing lifted), `face` (the
 * controls lifted to the face), and `low` (the controls whose two-nut lifts exclude seated, at the
 * lowest lift that allows them), each measured on the same STEP (fit-geometry.ts).
 */
import type { FitMeasurement, FitResult, Limit, MountingMode } from "./fit.ts"
import { overlapRows } from "./fit.ts"
import type { Geometry, Pass } from "./fit-geometry.ts"
import { datumCite, ENCLOSURE_BODY, JACK, r3, datumOf, type Ctx } from "./fit-checks.ts"
import { controls, heightStack, twoNutLifts, type Control } from "./fit-height.ts"
import { rowPhrase } from "./drill.ts"
import { stack } from "./tolerance.ts"

export const LID = "enclosure-lid"
const ENCLOSURE = new Set([ENCLOSURE_BODY, LID])

function iso(n: number): string {
  return `iso2768m:${r3(n)}`
}

/** Every board-borne body moved by the face-part fit, and each named control lifted by its lift. */
export function passMoves(c: Ctx, bodies: readonly string[], lifts: Readonly<Record<string, number>>): Record<string, [number, number, number]> {
  const out: Record<string, [number, number, number]> = {}
  for (const b of bodies) if (!ENCLOSURE.has(b)) out[b] = [c.fit.t[0], c.fit.t[1], lifts[b] ?? 0]
  return out
}

/** The jack-to-control distance pairs a pass needs. */
function jackPairs(c: Ctx, refs: readonly string[]): [string, string][] {
  return c.a.pose.fits.flatMap((f) => refs.map((r): [string, string] => [f.ref, r]))
}

/** The lifts of the face pass (mounting face on the face) and of the low pass (null when every control's two-nut lifts include seated). */
export function modeLifts(c: Ctx): { face: Record<string, number>; low: Record<string, number> | null } {
  const ks = controls(c)
  const face = Object.fromEntries(ks.map((k) => [k.part.ref, Math.max(0, k.gap)]))
  const low = Object.fromEntries(ks.flatMap((k) => {
    const l = twoNutLifts(k)
    return l !== null && l.lo > 0 ? [[k.part.ref, l.lo]] : []
  }))
  return { face, low: Object.keys(low).length === 0 ? null : low }
}

/** The face and low passes (the seated pass is the base one, fit-run.ts). */
export function modePasses(c: Ctx, bodies: readonly string[]): Pass[] {
  const l = modeLifts(c)
  const refs = Object.keys(l.face)
  const passes: Pass[] = [{ name: "face", moves: passMoves(c, bodies, l.face), only: refs, distances: jackPairs(c, refs) }]
  if (l.low !== null) passes.push({ name: "low", moves: passMoves(c, bodies, l.low), only: Object.keys(l.low), distances: jackPairs(c, Object.keys(l.low)) })
  return passes
}

/** The distances the seated pass must measure for the modes: every jack to every face part (LEDs included). */
export function seatedJackPairs(c: Ctx, faceRefs: readonly string[]): [string, string][] {
  return jackPairs(c, faceRefs)
}

interface At {
  readonly k: Control
  readonly mode: MountingMode
  readonly lift: number
  readonly g: Geometry
  readonly label: string
}

function tag(at: At, hd: boolean): FitMeasurement["mode"] {
  return { ref: at.k.part.ref, mode: at.mode, lift: r3(at.lift), heightDependent: hd }
}

function limitOf(kind: Limit["kind"], value: number, source: string, st: string[], missing: string[]): Limit {
  return { kind, value_mm: r3(value), valueSource: source, stack: st, ...(missing.length > 0 ? { stackMissing: missing } : {}) }
}

/** Collisions of the control at this height, and its nearest jack's clearance where it does not collide with that jack. */
function geometryRows(c: Ctx, at: At): FitMeasurement[] {
  const ref = at.k.part.ref
  const H = heightStack(c)
  const lifted = at.lift > 0
  const jacks = new Set(c.a.pose.fits.map((f) => f.ref))
  const rows: FitMeasurement[] = overlapRows(at.g).filter((r) => r.overlap !== undefined && (r.overlap.a === ref || r.overlap.b === ref)).map((r) => {
    const o = r.overlap
    const other = o === undefined ? "" : o.a === ref ? o.b : o.a
    const box = at.g.overlaps.find((x) => x.a === o?.a && x.b === o?.b)?.box
    if (!lifted && jacks.has(other) && box !== undefined && box[2] >= c.faceSeatZ - 1e-6) return clipRow(c, at, other, box[2] - c.faceSeatZ, o?.volume_mm3 ?? 0)
    const inFace = at.g.overlaps.some((x) => x.a === o?.a && x.b === o?.b && x.box[2] >= c.faceInnerZ - 1e-6)
    const hd = ENCLOSURE.has(other) ? !inFace : lifted
    return { ...r, subject: `${r.subject}, ${at.label}`, note: `${r.note}, ${at.label}; ${ENCLOSURE.has(other) ? (inFace ? "within the face's thickness: the part against its own hole's wall" : "against the enclosure away from its hole") : lifted ? "the control lifted off the board and the other body on it: how far apart they are moves with the board's height" : "both seated on the board, placed by their pads: the same at every board height"}`, mode: tag(at, hd) }
  })
  const pin = datumOf(JACK, "pin_len_below")
  if (typeof pin !== "number") throw new Error(pin.missing)
  const touching = new Set(at.g.overlaps.flatMap((o) => (o.a === ref ? [o.b] : o.b === ref ? [o.a] : [])))
  const near = at.g.distances.filter((d) => d.b === ref && c.a.pose.fits.some((f) => f.ref === d.a) && !touching.has(d.a)).sort((x, y) => x.mm - y.mm)[0]
  if (near !== undefined) {
    const st = [`pcbway-board-thickness:${c.boardThk}`, "pcbway-hole-position", iso(pin), iso(at.k.seatHeight), ...(lifted ? H.stack : [])]
    rows.push({
      check: 1,
      subject: `${ref} to the nearest jack it does not touch (${near.a}), ${at.label}`,
      measured_mm: r3(near.mm),
      unit: "mm",
      note: `least distance between the solids, ${at.label}; the jack's pins run ${pin} below its seating plane (${datumCite(JACK, "pin_len_below")}), through the board toward the face-side parts${lifted ? "; the control is lifted off the board, so the clearance moves with the board's height" : "; both seated on the board"}`,
      limit: limitOf("at least", 0, "a clearance", st, lifted ? H.missing : []),
      mode: tag(at, lifted),
    })
  }
  return rows
}

/**
 * A jack's leads, through the board, reaching a seated control (owner, G355: *"If i need to clip the
 * jack leads, I will."*): clipping them is an assembly step, not a fault. The row is the height above
 * the board's face-side surface they must be clipped to, which is where the control's body comes
 * down over them; it must leave enough lead for a sound joint, a length no source we hold states.
 */
function clipRow(c: Ctx, at: At, jack: string, height: number, volume: number): FitMeasurement {
  const k = at.k
  return {
    check: 1,
    subject: `${jack}'s leads clipped under ${k.part.ref}, ${at.label}`,
    measured_mm: r3(height),
    unit: "mm",
    note: `seated, ${k.part.ref}'s body comes down to ${r3(height)} above the board's face-side surface over ${jack}'s leads (they share ${r3(volume)} mm3 uncut); clipped below that, with the stack against it, ${k.part.ref} sits on its shoulders. ${k.part.ref} then covers them, so they must be clipped before it is fitted (and, it being soldered over them, before it is soldered). The lift that clears them uncut is in the control's mounting note`,
    limit: { kind: "at least", value_mm: null, valueSource: "", valueMissing: `the least lead length above the board's surface for a sound solder joint on ${jack}: no source we hold states one`, stack: [iso(k.seatHeight)] },
    mode: tag(at, false),
  }
}

function pinsRow(c: Ctx, at: At): FitMeasurement {
  const k = at.k
  const H = heightStack(c)
  const lifted = at.lift > 0
  const st = lifted ? [...H.stack, iso(k.seatHeight), iso(k.pin)] : [`pcbway-board-thickness:${c.boardThk}`, iso(k.pin)]
  const m = k.minProtrusion
  const base = { stack: st, ...(lifted ? { stackMissing: H.missing } : {}) }
  return {
    check: 6,
    subject: `${k.part.ref} pins through the board, ${at.label} (hole ${k.part.line})`,
    measured_mm: r3(k.pin - c.boardThk - at.lift),
    unit: "mm",
    hole: k.part.line,
    note: `its ${k.pinName} ${k.pin} below the seat, minus the ${c.boardThk} board, minus the lift ${r3(at.lift)}`,
    limit: typeof m === "number"
      ? { kind: "at least", value_mm: m, valueSource: datumCite(k.part.model, "min_pin_protrusion"), ...base }
      : { kind: "at least", value_mm: null, valueSource: "", valueMissing: `${m.missing}; a standard's minimum (for example IPC J-STD-001) would also settle it if the owner adopts one`, ...base },
    mode: tag(at, lifted),
  }
}

function twoNutRows(c: Ctx, at: At): FitMeasurement[] {
  const k = at.k
  const H = heightStack(c)
  const gap = k.gap - at.lift
  const m = k.part.model
  const line = k.part.line
  return [
    {
      check: 4,
      subject: `${k.part.ref} lower nut in the gap under the face, ${at.label} (hole ${line})`,
      measured_mm: r3(gap),
      unit: "mm",
      hole: line,
      note: `the mounting face (${k.seatNote}) lifted ${r3(at.lift)} sits ${r3(gap)} below the face's inner surface; the lower nut must fit there. No lower washer is counted: no source we hold says one is used. Whether the part ships with a second nut is not stated by any source we hold`,
      limit: limitOf("at least", k.nut, `the nut ${k.nut} (${datumCite(m, "nut_thk")})`, [...H.stack, iso(k.seatHeight), iso(k.nut)], H.missing),
      mode: tag(at, true),
    },
    {
      check: 4,
      subject: `${k.part.ref} thread above the face for the top washer and nut, ${at.label} (hole ${line})`,
      measured_mm: r3(k.thread - gap - c.spec.floor_mm),
      unit: "mm",
      hole: line,
      note: `thread length ${k.thread} minus the ${r3(gap)} gap under the face minus the face's ${c.spec.floor_mm} wall (A-5165 M)`,
      limit: limitOf("at least", k.nut + k.washer, `nut ${k.nut} (${datumCite(m, "nut_thk")}) plus washer ${k.washer} (${datumCite(m, "washer_thk")})`, [...H.stack, iso(k.seatHeight), iso(k.thread), iso(k.nut), iso(k.washer)], H.missing),
      mode: tag(at, true),
    },
    pinsRow(c, at),
    ...geometryRows(c, at),
  ]
}

function faceRows(c: Ctx, at: At): FitMeasurement[] {
  const k = at.k
  const H = heightStack(c)
  const m = k.part.model
  const line = k.part.line
  return [
    {
      check: 4,
      subject: `${k.part.ref} face within reach above the seated part (hole ${line})`,
      measured_mm: r3(k.gap),
      unit: "mm",
      hole: line,
      note: `seated, the ${k.seatNote} is ${r3(k.gap)} below the face's inner surface; the part can rise to the face only if it is not already into it`,
      limit: limitOf("at least", 0, "a clearance", [...H.stack, iso(k.seatHeight)], H.missing),
      mode: tag(at, true),
    },
    pinsRow(c, at),
    {
      check: 4,
      subject: `${k.part.ref} thread above the face, body on the face (hole ${line})`,
      measured_mm: r3(k.thread - c.spec.floor_mm),
      unit: "mm",
      hole: line,
      note: `thread length ${k.thread} minus the face's ${c.spec.floor_mm} wall (A-5165 M), the mounting face on the face's inner surface; lengths, so ISO 2768-m where the datasheet states none`,
      limit: limitOf("at least", k.nut + k.washer, `nut ${k.nut} (${datumCite(m, "nut_thk")}) plus washer ${k.washer} (${datumCite(m, "washer_thk")})`, ["a5165-general-0.0", iso(k.thread), iso(k.nut), iso(k.washer)], []),
      mode: tag(at, false),
    },
    ...geometryRows(c, at),
  ]
}

/**
 * The least lift off its seat that clears every body under a control at the seated height (owner,
 * G355: *"The pot end pins should have enough vertical freedom for the pot to be elevated clear of
 * the jack pins--as long as there's enough room under the case for them to be so elevated"*): the
 * vertical extent of each seated overlap with another body on the board (the jack's pins up into
 * the pot's can), plus the stack between them (the board's thickness, which the jack's pins pass
 * through, PCBWay's hole position, the jack's pin length and the control's seated height). Only
 * controls with such an overlap are listed. Both bodies sit on the board, so no board height
 * changes it.
 */
export function clearLifts(c: Ctx, seated: Geometry): Record<string, { lift: number; nominal: number; stackMm: number; stack: string[]; under: string[] }> {
  const pin = datumOf(JACK, "pin_len_below")
  if (typeof pin !== "number") throw new Error(pin.missing)
  const jacks = new Set(c.a.pose.fits.map((f) => f.ref))
  const out: Record<string, { lift: number; nominal: number; stackMm: number; stack: string[]; under: string[] }> = {}
  for (const k of controls(c)) {
    const ref = k.part.ref
    const hits = seated.overlaps.filter((o) => (o.a === ref || o.b === ref) && !ENCLOSURE.has(o.a) && !ENCLOSURE.has(o.b))
    if (hits.length === 0) continue
    const others = hits.map((o) => (o.a === ref ? o.b : o.a))
    const nominal = Math.max(...hits.map((o) => o.box[5] - o.box[2]))
    const st = [`pcbway-board-thickness:${c.boardThk}`, "pcbway-hole-position", iso(k.seatHeight), ...(others.some((n) => jacks.has(n)) ? [iso(pin)] : [])]
    const mm = stack(st).mm
    out[ref] = { lift: r3(nominal + mm), nominal: r3(nominal), stackMm: r3(mm), stack: st, under: others }
  }
  return out
}

function rangesText(c: Ctx, k: Control, clear: ReturnType<typeof clearLifts>[string] | undefined): string {
  const l = twoNutLifts(k)
  const pins = `the pins' upper bound (tip through the board by the minimum protrusion) is ${typeof k.minProtrusion === "number" ? r3(k.pin - c.boardThk - k.minProtrusion) : "not known: the minimum protrusion is not recorded"}`
  const lifted = clear === undefined
    ? "seated, it touches no other body on the board"
    : `seated, it overlaps ${clear.under.join(", ")}; the least lift that clears them is ${clear.lift} (${clear.nominal} nominal plus the ${clear.stackMm} stack: ${clear.stack.join(", ")}), and at that lift: the face leaves ${r3(k.gap - clear.lift)} above the mounting face (body on the face needs it at least 0), two nuts leave ${r3(k.gap - clear.lift)} for the ${k.nut} lower nut, and the pins pass the board by ${r3(k.pin - c.boardThk - clear.lift)} (the minimum is ${typeof k.minProtrusion === "number" ? k.minProtrusion : "not recorded"})`
  return `seated, the mounting face is ${r3(k.gap)} below the face's inner surface (${k.seatNote}); two nuts: ${l === null ? `no lift leaves room for both (lower nut ${k.nut}, and the thread allows at most ${r3(k.topRoom)} of gap for the top washer and nut)` : `nominal lifts ${r3(l.lo)} to ${r3(l.hi)}`}; body on the face: lift ${r3(Math.max(0, k.gap))}; ${pins}; ${lifted}`
}

/** Every control's mode rows and its `mounting` row, from the seated, face, low and clear passes. */
export function modeRows(c: Ctx, seated: Geometry, face: Geometry, low: Geometry | null, clear: Geometry | null): FitMeasurement[] {
  const sides = [...new Set(c.a.pose.fits.map((f) => f.hole))].sort((a, b) => a - b)
  const lifts = modeLifts(c)
  const cl = clearLifts(c, seated)
  return controls(c).flatMap((k) => {
    const ref = k.part.ref
    const text = rangesText(c, k, cl[ref])
    const rows: FitMeasurement[] = [{ check: 6, subject: `${ref} mounted at a height its pins allow (hole ${k.part.line})`, measured_mm: null, unit: "mm", hole: k.part.line, note: text, mounting: { ref, ranges: text, sides } }]
    rows.push(...twoNutRows(c, { k, mode: "two nuts", lift: 0, g: seated, label: "seated (two nuts)" }))
    const lo = lifts.low?.[ref]
    if (lo !== undefined && low !== null) rows.push(...twoNutRows(c, { k, mode: "two nuts", lift: lo, g: low, label: `lifted ${r3(lo)} (two nuts)` }))
    const up = cl[ref]
    if (up !== undefined && clear !== null && up.lift < k.gap) rows.push(...twoNutRows(c, { k, mode: "two nuts", lift: up.lift, g: clear, label: `lifted ${up.lift} clear of ${up.under.join(", ")} (two nuts)` }))
    rows.push(...faceRows(c, { k, mode: "body on the face", lift: lifts.face[ref] ?? 0, g: face, label: `lifted ${r3(lifts.face[ref] ?? 0)}, body on the face` }))
    return rows
  })
}

/** The clear pass: each control that collides seated, lifted by its least clearing lift (below the face); null when none. */
export function clearPass(c: Ctx, bodies: readonly string[], seated: Geometry): Pass | null {
  const cl = clearLifts(c, seated)
  const ks = new Map(controls(c).map((k) => [k.part.ref, k]))
  const lifts = Object.fromEntries(Object.entries(cl).filter(([r, v]) => v.lift < (ks.get(r)?.gap ?? 0)).map(([r, v]) => [r, v.lift]))
  const refs = Object.keys(lifts)
  return refs.length === 0 ? null : { name: "clear", moves: passMoves(c, bodies, lifts), only: refs, distances: jackPairs(c, refs) }
}

type Option = { mode: MountingMode; lift: number; verdict: "pass" | "fail" | "not run"; rows: FitResult[] }

function options(results: readonly FitResult[], ref: string): Option[] {
  const by = new Map<string, FitResult[]>()
  for (const r of results) if (r.mode?.ref === ref) by.set(`${r.mode.mode}@${r.mode.lift}`, [...(by.get(`${r.mode.mode}@${r.mode.lift}`) ?? []), r])
  return [...by.values()].map((rows) => {
    const m = rows[0]?.mode
    if (m === undefined) throw new Error("a mode group with no rows")
    const verdict: Option["verdict"] = rows.some((r) => r.verdict === "fail") ? "fail" : rows.every((r) => r.verdict === "pass") ? "pass" : "not run"
    return { mode: m.mode, lift: m.lift, verdict, rows }
  }).sort((a, b) => (a.mode === b.mode ? a.lift - b.lift : a.mode === "two nuts" ? -1 : 1))
}

/** The mode options of a control, two nuts first, with their verdicts (for the report and the renders). */
export function controlOptions(results: readonly FitResult[], ref: string): Option[] {
  return options(results, ref)
}

/** Each control's `mounting` row given its verdict from its mode rows (see the module comment). */
export function resolveModes(results: readonly FitResult[]): FitResult[] {
  return results.map((r) => {
    const mt = r.mounting
    if (mt === undefined) return r
    const opts = options(results, mt.ref)
    if (opts.length === 0) throw new Error(`${mt.ref} has a mounting row but no mode rows`)
    const verdict: FitResult["verdict"] = opts.some((o) => o.verdict === "pass") ? "pass" : opts.every((o) => o.verdict === "fail") ? "fail" : "not run"
    const open = verdict === "pass" ? [] : opts.flatMap((o) => o.rows.filter((x) => (o.verdict === "fail" ? x.verdict === "fail" : x.verdict !== "pass")))
    const height = open.some((x) => x.mode?.heightDependent === true)
    const text = opts.map((o) => {
      const bad = o.rows.filter((x) => x.verdict !== "pass")
      return `${o.mode}${o.mode === "two nuts" ? " (your preferred build)" : ""} at lift ${o.lift}: ${o.verdict.toUpperCase()}${bad.length > 0 ? ` (${bad.map(rowPhrase).join("; ")})` : ""}`
    })
    const missing = verdict === "not run" ? [...new Set(open.flatMap((x) => x.missing))] : []
    return { ...r, verdict, limit_mm: null, limitSource: `${verdict === "pass" ? "a way of mounting fits" : verdict === "fail" ? "NO way of mounting fits at any height checked" : "no way of mounting is shown to fit"} | ${text.join(" | ")}`, missing, holes: height ? [...new Set([...(r.hole === undefined ? [] : [r.hole]), ...mt.sides])] : r.hole === undefined ? [] : [r.hole] }
  })
}

/** The lift each control is shown at: two nuts if that fits, else its body on the face if that fits, else seated. */
export function displayLifts(results: readonly FitResult[]): Record<string, { lift: number; why: string }> {
  const out: Record<string, { lift: number; why: string }> = {}
  for (const r of results) {
    if (r.mounting === undefined) continue
    const opts = options(results, r.mounting.ref)
    const fit = opts.find((o) => o.mode === "two nuts" && o.verdict === "pass") ?? opts.find((o) => o.verdict === "pass")
    out[r.mounting.ref] = fit === undefined ? { lift: 0, why: "seated: no way of mounting is shown to fit" } : { lift: fit.lift, why: `${fit.mode}, lift ${fit.lift}` }
  }
  return out
}
