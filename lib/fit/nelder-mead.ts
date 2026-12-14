// Generic bounded Nelder-Mead over an async objective. Standard coefficients (reflection 1,
// expansion 2, contraction 0.5, shrink 0.5). Every proposed point is clamped to the bounds
// before it is evaluated. +Infinity values are allowed and rank worst. Stops when the
// simplex's function spread is within `tolerance` (converged) or at `maxEvaluations`.

export interface NelderMeadOptions {
  readonly initialStep: readonly number[]
  readonly maxEvaluations: number
  readonly tolerance: number
  readonly lower: readonly number[]
  readonly upper: readonly number[]
}

export interface NelderMeadResult {
  readonly x: readonly number[]
  readonly value: number
  readonly evaluations: number
  readonly converged: boolean
}

interface Vertex { readonly x: readonly number[]; readonly value: number }

const REFLECTION = 1
const EXPANSION = 2
const CONTRACTION = 0.5
const SHRINK = 0.5

function byValue(a: Vertex, b: Vertex): number {
  if (a.value === b.value) return 0
  return a.value < b.value ? -1 : 1
}

function checkOptions(x0: readonly number[], o: NelderMeadOptions): void {
  const n = x0.length
  if (n === 0) throw new Error("nelderMead: x0 is empty")
  for (const [name, v] of [["initialStep", o.initialStep], ["lower", o.lower], ["upper", o.upper]] as const) {
    if (v.length !== n) throw new Error(`nelderMead: ${name} has ${v.length} entries, x0 has ${n}`)
  }
  for (let i = 0; i < n; i++) {
    if (!(o.lower[i] < o.upper[i])) throw new Error(`nelderMead: lower[${i}] ${o.lower[i]} is not below upper[${i}] ${o.upper[i]}`)
    if (!(x0[i] >= o.lower[i] && x0[i] <= o.upper[i])) {
      throw new Error(`nelderMead: x0[${i}] ${x0[i]} is outside [${o.lower[i]}, ${o.upper[i]}]`)
    }
    if (!(o.initialStep[i] !== 0) || !Number.isFinite(o.initialStep[i])) throw new Error(`nelderMead: initialStep[${i}] must be finite and nonzero`)
  }
  if (!(o.maxEvaluations >= n + 1)) throw new Error(`nelderMead: maxEvaluations ${o.maxEvaluations} is below ${n + 1}`)
}

export async function nelderMead(
  f: (x: readonly number[]) => Promise<number>,
  x0: readonly number[],
  options: NelderMeadOptions,
): Promise<NelderMeadResult> {
  checkOptions(x0, options)
  const n = x0.length
  let evaluations = 0
  const clamp = (x: readonly number[]): number[] => x.map((v, i) => Math.min(options.upper[i], Math.max(options.lower[i], v)))
  const evaluate = async (x: readonly number[]): Promise<Vertex> => {
    const p = clamp(x)
    evaluations++
    return { x: p, value: await f(p) }
  }

  const simplex: Vertex[] = [await evaluate(x0)]
  for (let i = 0; i < n && evaluations < options.maxEvaluations; i++) {
    const p = [...x0]
    p[i] = x0[i] + options.initialStep[i]
    if (clamp(p)[i] === x0[i]) p[i] = x0[i] - options.initialStep[i] // at a bound: step inward
    simplex.push(await evaluate(p))
  }

  let converged = false
  while (evaluations < options.maxEvaluations) {
    simplex.sort(byValue)
    const best = simplex[0]
    const worst = simplex[simplex.length - 1]
    if (simplex.length === n + 1 && Number.isFinite(worst.value) && worst.value - best.value <= options.tolerance) {
      converged = true
      break
    }
    const centroid = new Array<number>(n).fill(0)
    for (const v of simplex.slice(0, -1)) for (let i = 0; i < n; i++) centroid[i] += v.x[i] / (simplex.length - 1)
    const along = (t: number): number[] => centroid.map((c, i) => c + t * (c - worst.x[i]))

    const reflected = await evaluate(along(REFLECTION))
    const secondWorst = simplex[simplex.length - 2]
    if (byValue(reflected, best) < 0) {
      if (evaluations >= options.maxEvaluations) { simplex[simplex.length - 1] = reflected; continue }
      const expanded = await evaluate(along(EXPANSION))
      simplex[simplex.length - 1] = byValue(expanded, reflected) < 0 ? expanded : reflected
    } else if (byValue(reflected, secondWorst) < 0) {
      simplex[simplex.length - 1] = reflected
    } else {
      const outside = byValue(reflected, worst) < 0
      if (evaluations >= options.maxEvaluations) {
        if (outside) simplex[simplex.length - 1] = reflected
        continue
      }
      const contracted = await evaluate(along(outside ? CONTRACTION : -CONTRACTION))
      const reference = outside ? reflected : worst
      if (byValue(contracted, reference) < 0) {
        simplex[simplex.length - 1] = contracted
      } else {
        for (let k = 1; k < simplex.length && evaluations < options.maxEvaluations; k++) {
          simplex[k] = await evaluate(simplex[k].x.map((v, i) => best.x[i] + SHRINK * (v - best.x[i])))
        }
      }
    }
  }
  simplex.sort(byValue)
  return { x: simplex[0].x, value: simplex[0].value, evaluations, converged }
}
