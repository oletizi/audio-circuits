/**
 * Narrowing helpers for the engine probes' JSON (tests/krt/*-probe.py). A probe prints one JSON object; a test reads
 * it through these guards rather than assigning an untyped parse to a typed binding, so a probe that printed a
 * different shape is refused by name instead of being read through the interface regardless.
 */

/** A plain JSON object. */
export function isRecord(x: unknown): x is Readonly<Record<string, unknown>> {
  return typeof x === "object" && x !== null && !Array.isArray(x)
}

/** Every value of a JSON object satisfies `each`. */
export function isRecordOf<T>(x: unknown, each: (v: unknown) => v is T): x is Readonly<Record<string, T>> {
  return isRecord(x) && Object.values(x).every(each)
}

/** Parse a probe's stdout and narrow it, or refuse naming the probe and what it printed. */
export function parseProbe<T>(probe: string, stdout: string, guard: (x: unknown) => x is T): T {
  const parsed: unknown = JSON.parse(stdout)
  if (!guard(parsed)) {
    throw new Error(`${probe} printed JSON of an unexpected shape; the test reads only the shape its guard states:\n${stdout}`)
  }
  return parsed
}
