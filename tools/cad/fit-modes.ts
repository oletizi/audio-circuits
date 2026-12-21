/**
 * How each pot and toggle is held at its height, checked one way at a time (owner,
 * docs/known-gaps.md G355). Two ways, each with its own rows:
 *
 * - "two nuts": the part at a height its pins allow, a nut below the face and a washer and nut on
 *   top. Its rows: room in the gap for the lower nut, thread above the face for the top washer and
 *   nut, the pins through the board, and every collision and jack clearance at that height. Checked
 *   seated; where the nominal lifts two nuts allow (fit-height.ts twoNutLifts) do not include
 *   seated, also at the lowest of them; and, for a control that collides seated with a body under
 *   it, at the least lift that clears that body (clearLifts).
 * - "body on the face": the part lifted up its pins until its mounting face bears on the face's
 *   inner surface, one washer and nut on top. Its rows: the seated mounting face below the face's
 *   inner surface (a part already into the face cannot be built either way), the pins still through
 *   the board at that lift (the reach), the thread above the face, and every collision and jack
 *   clearance there.
 *
 * What moves with the board's height: a two-nut lift is set against the board (the pins soldered
 * at that depth), so a two-nut row's position against another body on the board does not; its gap
 * and thread do, against the face. A part on the face hangs from the face, so everything between
 * it and the board moves with the board's height. Each row stacks only what changes its quantity
 * (fit-height.ts heightStack); in a clearance each family acts by its direction cosine along the
 * nearest-point vector (fit-board.ts cosine): the vertical ones (what sets the height), and the
 * lateral ones (each body's position on the board by PCBWay's hole position, and each body's size).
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
import { cosine, extentTol, weigh } from "./fit-board.ts"
import { controls, heightStack, twoNutLifts, type Control } from "./fit-height.ts"
import { margin, rowPhrase } from "./drill.ts"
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
  /** For the clear option: what the lift was built to clear, and the stack it was built with. */
  readonly cleared?: Clear
}

interface Clear {
  readonly lift: number
  readonly nominal: number
  readonly stackMm: number
  readonly stack: string[]
  readonly under: string[]
}

const EPS = 1e-3

/** The vertical and lateral components of a nearest-point pair. */
function components(p1: readonly number[], p2: readonly number[]): { dz: number; dxy: number } {
  return { dz: Math.abs((p2[2] ?? 0) - (p1[2] ?? 0)), dxy: Math.hypot((p2[0] ?? 0) - (p1[0] ?? 0), (p2[1] ?? 0) - (p1[1] ?? 0)) }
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
  const k = at.k
  const onFace = at.mode === "body on the face"
  const rows: FitMeasurement[] = overlapRows(at.g).filter((r) => r.overlap !== undefined && (r.overlap.a === ref || r.overlap.b === ref)).map((r) => {
    const o = r.overlap
    const other = o === undefined ? "" : o.a === ref ? o.b : o.a
    const inFace = at.g.overlaps.some((x) => x.a === o?.a && x.b === o?.b && x.box[2] >= c.faceInnerZ - 1e-6)
    const hd = ENCLOSURE.has(other) ? !inFace : onFace
    return { ...r, subject: `${r.subject}, ${at.label}`, note: `${r.note}, ${at.label}; ${ENCLOSURE.has(other) ? (inFace ? "within the face's thickness: the part against its own hole's wall" : "against the enclosure away from its hole") : onFace ? "the control hangs from the face and the other body is on the board: how far apart they are moves with the board's height" : "both held to the board (the control at a lift set against the board): the same at every board height"}`, mode: tag(at, hd) }
  })
  const pin = datumOf(JACK, "pin_len_below")
  if (typeof pin !== "number") throw new Error(pin.missing)
  const touching = new Set(at.g.overlaps.flatMap((o) => (o.a === ref ? [o.b] : o.b === ref ? [o.a] : [])))
  const near = at.g.distances.filter((d) => d.b === ref && c.a.pose.fits.some((f) => f.ref === d.a) && !touching.has(d.a)).sort((x, y) => x.mm - y.mm)[0]
  if (near !== undefined) {
    const { dz, dxy } = components(near.p1, near.p2)
    const H = heightStack(c, "inner", "lid")
    // vertically: the jack's pin tip against the control's underside, which sits a depth below its
    // mounting face that no source states; ISO 2768-m on the seat height stands in for it (an agent's choice)
    const wv = cosine(dz, near.mm)
    const wl = cosine(dxy, near.mm)
    const vertical = wv > 0 ? weigh(onFace ? [...H.stack, iso(pin), ...k.seatStack] : [`pcbway-board-thickness:${c.boardThk}`, iso(pin), ...k.seatStack], wv) : []
    // across the face: each body placed by its own holes, and each body's size (ISO 2768-m on its
    // largest extent, an agent's choice of nominal), all by the lateral cosine; along the face axis
    // the bodies' sizes there are the pin and seat terms above, so they are not counted twice
    const lateral = wl > 0 ? weigh([`pcbway-hole-position@${ref}`, `pcbway-hole-position@${near.a}`, ...extentTol(c, ref).map((n) => `${n}@${ref}`), ...extentTol(c, near.a).map((n) => `${n}@${near.a}`)], wl) : []
    const hd = onFace && wv > 0
    const cl = at.cleared
    // clear by construction only where the premise holds: the pair is apart along the face axis alone,
    // by the stack the lift was built with; otherwise the row is judged like any clearance
    if (cl !== undefined && cl.under.includes(near.a) && dxy <= EPS && Math.abs(near.mm - cl.stackMm) <= 0.002) {
      rows.push({
        check: 1,
        subject: `${ref} to ${near.a}, which the lift clears, ${at.label}`,
        measured_mm: r3(near.mm),
        unit: "mm",
        note: `clear by construction: the lift ${cl.lift} is the ${cl.nominal} the two overlapped seated plus the ${cl.stackMm} stack between them (${cl.stack.join(", ")}), so at the worst case of that stack they just clear, margin 0; the ${r3(near.mm)} measured at nominal is that stack. Not judged against the same stack again`,
        limit: { kind: "at least", value_mm: 0, valueSource: `clear by construction (the lift includes the ${cl.stackMm} stack; margin 0 at its worst case)`, stack: [] },
        mode: tag(at, false),
      })
      return rows
    }
    rows.push({
      check: 1,
      subject: `${ref} to the nearest jack it does not touch (${near.a}), ${at.label}`,
      measured_mm: r3(near.mm),
      unit: "mm",
      note: `least distance between the solids, ${at.label}, ${r3(dz)} along the face axis and ${r3(dxy)} across it (each tolerance weighted by its direction cosine: ${wv} along, ${wl} across); the jack's pins run ${pin} below its seating plane (${datumCite(JACK, "pin_len_below")}), through the board toward the face-side parts${onFace ? "; the control hangs from the face, so the clearance moves with the board's height (from the jacks' side of the board: its thickness does not enter)" : "; both held to the board"}${wv > 0 ? "; the control's underside below its mounting face is not stated, so ISO 2768-m on its seat height stands in for it" : ""}`,
      limit: limitOf("at least", 0, "a clearance", [...vertical, ...lateral], hd ? H.missing : []),
      mode: tag(at, hd),
    })
  }
  return rows
}

function pinsRow(c: Ctx, at: At): FitMeasurement {
  const k = at.k
  // on the face the part hangs from the face, so its tip against the jacks' side of the board moves
  // with the board's height (the board's thickness cancels); at a two-nut lift, set against the
  // board, the tip is the pin less the board and the lift
  const onFace = at.mode === "body on the face"
  const H = heightStack(c, "inner", "lid")
  const st = onFace ? [...H.stack, ...k.seatStack, iso(k.pin)] : [`pcbway-board-thickness:${c.boardThk}`, iso(k.pin)]
  const m = k.minProtrusion
  const base = { stack: st, ...(onFace ? { stackMissing: H.missing } : {}) }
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
    mode: tag(at, onFace),
  }
}

function twoNutRows(c: Ctx, at: At): FitMeasurement[] {
  const k = at.k
  const inner = heightStack(c, "inner", "face")
  const outer = heightStack(c, "outer", "face")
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
      limit: limitOf("at least", k.nut, `the nut ${k.nut} (${datumCite(m, "nut_thk")})`, [...inner.stack, ...k.seatStack, iso(k.nut)], inner.missing),
      mode: tag(at, true),
    },
    {
      check: 4,
      subject: `${k.part.ref} thread above the face for the top washer and nut, ${at.label} (hole ${line})`,
      measured_mm: r3(k.thread - gap - c.spec.floor_mm),
      unit: "mm",
      hole: line,
      note: `thread length ${k.thread} minus the ${r3(gap)} gap under the face minus the face's ${c.spec.floor_mm} wall (A-5165 M): the thread beyond the face's outer surface, so the wall's own tolerance cancels`,
      limit: limitOf("at least", k.nut + k.washer, `nut ${k.nut} (${datumCite(m, "nut_thk")}) plus washer ${k.washer} (${datumCite(m, "washer_thk")})`, [...outer.stack, ...k.seatStack, iso(k.thread), iso(k.nut), iso(k.washer)], outer.missing),
      mode: tag(at, true),
    },
    pinsRow(c, at),
    ...geometryRows(c, at),
  ]
}

function faceRows(c: Ctx, at: At): FitMeasurement[] {
  const k = at.k
  const H = heightStack(c, "inner", "face")
  const m = k.part.model
  const line = k.part.line
  return [
    {
      check: 4,
      subject: `${k.part.ref} seated mounting face below the face's inner surface (hole ${line})`,
      measured_mm: r3(k.gap),
      unit: "mm",
      hole: line,
      note: `seated, the ${k.seatNote} is ${r3(k.gap)} below the face's inner surface; a part already into the face cannot be built at all. Whether the face is within the pins' reach is the pins row`,
      limit: limitOf("at least", 0, "a clearance", [...H.stack, ...k.seatStack], H.missing),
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
 * the pot's can), plus the vertical stack between them: the board's thickness, which the jack's pins
 * pass through, the jack's pin length, and the control's underside below its seat, which no source
 * states, so ISO 2768-m on the seat height stands in for it (an agent's choice, said in the row).
 * Only controls with such an overlap are listed. The lift is set against the board, so no board
 * height changes it.
 */
export function clearLifts(c: Ctx, seated: Geometry): Record<string, Clear> {
  const pin = datumOf(JACK, "pin_len_below")
  if (typeof pin !== "number") throw new Error(pin.missing)
  const jacks = new Set(c.a.pose.fits.map((f) => f.ref))
  const out: Record<string, Clear> = {}
  for (const k of controls(c)) {
    const ref = k.part.ref
    const hits = seated.overlaps.filter((o) => (o.a === ref || o.b === ref) && !ENCLOSURE.has(o.a) && !ENCLOSURE.has(o.b))
    if (hits.length === 0) continue
    const others = hits.map((o) => (o.a === ref ? o.b : o.a))
    const nominal = Math.max(...hits.map((o) => o.box[5] - o.box[2]))
    const st = [`pcbway-board-thickness:${c.boardThk}`, ...k.seatStack, ...(others.some((n) => jacks.has(n)) ? [iso(pin)] : [])]
    const mm = stack(st).mm
    out[ref] = { lift: r3(nominal + mm), nominal: r3(nominal), stackMm: r3(mm), stack: st, under: others }
  }
  return out
}

function rangesText(c: Ctx, k: Control, clear: Clear | undefined): string {
  const l = twoNutLifts(k)
  const pins = `the pins' upper bound (tip through the board by the minimum protrusion) is ${typeof k.minProtrusion === "number" ? r3(k.pin - c.boardThk - k.minProtrusion) : "not known: the minimum protrusion is not recorded"}`
  const lifted = clear === undefined
    ? "seated, it touches no other body on the board"
    : `seated, it overlaps ${clear.under.join(", ")}; the least lift that clears them is ${clear.lift} (${clear.nominal} nominal plus the ${clear.stackMm} stack: ${clear.stack.join(", ")}, the seat height's ISO tolerance standing in for the unstated depth of the part's underside), and at that lift: the face leaves ${r3(k.gap - clear.lift)} above the mounting face (body on the face needs it at least 0), two nuts leave ${r3(k.gap - clear.lift)} for the ${k.nut} lower nut, and the pins pass the board by ${r3(k.pin - c.boardThk - clear.lift)} (the minimum is ${typeof k.minProtrusion === "number" ? k.minProtrusion : "not recorded"})`
  return `seated, the mounting face is ${r3(k.gap)} below the face's inner surface (${k.seatNote}); two nuts: ${l === null ? `no lift leaves room for both at nominal (lower nut ${k.nut}, and the thread allows at most ${r3(k.topRoom)} of gap for the top washer and nut)` : `at nominal, before any tolerance, lifts ${r3(l.lo)} to ${r3(l.hi)} leave room for both; the rows below judge them with the stack`}. Lifting shrinks the gap the lower nut needs and lengthens the thread above the face, so the lower nut has most room seated: where its row fails seated it fails at every height, and the heights not sampled cannot pass either; body on the face: lift ${r3(Math.max(0, k.gap))}; ${pins}; ${lifted}`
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
    if (up !== undefined && clear !== null && up.lift < k.gap) rows.push(...twoNutRows(c, { k, mode: "two nuts", lift: up.lift, g: clear, label: `lifted ${up.lift} clear of ${up.under.join(", ")} (two nuts)`, cleared: up }))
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
      return `${o.mode} at lift ${o.lift}: ${o.verdict.toUpperCase()}${bad.length > 0 ? ` (${bad.map(rowPhrase).join("; ")})` : ""}`
    })
    const missing = verdict === "not run" ? [...new Set(open.flatMap((x) => x.missing))] : []
    const short = (x: FitResult): string => `${x.subject.split(", ")[0]?.replace(`${mt.ref} `, "") ?? x.subject}: ${x.overlap !== undefined || x.verdict !== "not run" ? margin(x) : "not run"}`
    const summary = `${verdict === "pass" ? "pass: a way of holding it fits" : verdict === "fail" ? "FAIL: no way of holding it fits" : "not run: no way of holding it is shown to fit, none fails at every height"} (${opts.map((o) => `${o.mode} at lift ${o.lift}: ${o.verdict}${o.verdict === "pass" ? "" : `, ${o.rows.filter((x) => x.verdict !== "pass").map(short).join(", ")}`}`).join("; ")})`
    return { ...r, mounting: { ...mt, summary }, verdict, limit_mm: null, limitSource: `${verdict === "pass" ? "a way of mounting fits" : verdict === "fail" ? "NO way of mounting fits at any height checked" : "no way of mounting is shown to fit"} | ${text.join(" | ")}`, missing, holes: height ? [...new Set([...(r.hole === undefined ? [] : [r.hole]), ...mt.sides])] : r.hole === undefined ? [] : [r.hole] }
  })
}

/** The lift each control is shown at: its body on the face if that fits, else two nuts if that fits, else seated. */
export function displayLifts(results: readonly FitResult[]): Record<string, { lift: number; why: string }> {
  const out: Record<string, { lift: number; why: string }> = {}
  for (const r of results) {
    if (r.mounting === undefined) continue
    const opts = options(results, r.mounting.ref)
    const fit = opts.find((o) => o.mode === "body on the face" && o.verdict === "pass") ?? opts.find((o) => o.verdict === "pass")
    out[r.mounting.ref] = fit === undefined ? { lift: 0, why: "seated: no way of mounting is shown to fit" } : { lift: fit.lift, why: `${fit.mode}, lift ${fit.lift}` }
  }
  return out
}
