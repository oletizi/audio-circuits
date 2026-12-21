// Parser for a Tayda Box Tool drill template export: one hole per line,
// four whitespace-separated fields: side, diameter mm, x mm, y mm, measured
// from the centre of that side. Which way x and y point on each side is NOT
// decided here; that belongs to the enclosure spec's side frames.

export type Side = "A" | "B" | "C" | "D" | "E"

export interface TemplateHole {
  line: number
  side: Side
  dia: number
  x: number
  y: number
}

const SIDES: readonly string[] = ["A", "B", "C", "D", "E"]

function isSide(s: string): s is Side {
  return SIDES.includes(s)
}

function number(field: string, what: string, line: number, raw: string): number {
  if (!/^-?\d+(\.\d+)?$/.test(field)) {
    throw new Error(
      `Tayda template line ${line}: ${what} "${field}" is not a number (line: "${raw}"). ` +
        `Fix the export; a hole is never guessed.`,
    )
  }
  return Number(field)
}

export function parseTaydaTemplate(text: string): TemplateHole[] {
  const holes: TemplateHole[] = []
  text.split(/\r?\n/).forEach((raw, i) => {
    const line = i + 1
    if (raw.trim() === "") return
    const f = raw.trim().split(/\s+/)
    if (f.length !== 4) {
      throw new Error(
        `Tayda template line ${line}: expected 4 fields (side, diameter, x, y), got ${f.length} (line: "${raw}").`,
      )
    }
    const side = f[0]
    if (!isSide(side)) {
      throw new Error(`Tayda template line ${line}: side "${side}" is not one of A-E (line: "${raw}").`)
    }
    const dia = number(f[1], "diameter", line, raw)
    if (dia <= 0) throw new Error(`Tayda template line ${line}: diameter must be positive (line: "${raw}").`)
    holes.push({ line, side, dia, x: number(f[2], "x", line, raw), y: number(f[3], "y", line, raw) })
  })
  return holes
}
