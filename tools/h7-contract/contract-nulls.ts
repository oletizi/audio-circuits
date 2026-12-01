/**
 * Every `null` in the h7 module/pedal interface contract, with its JSON path
 * and the line it sits on.
 *
 * Why this exists: CONTRACT-FREEZE blocker 10 (docs/h7-platform/open-items.md,
 * the CONTRACT-FREEZE row) asks whether "every plan-time value is present".
 * A null is either structural (the field has no value on that pin by the
 * contract's own definition) or a value nobody has shown is not missing.
 * Counting nulls by eye or by grep is a transcription; this walks the file
 * with its own small parser, so a `null` inside a string is never counted and
 * each null carries the line a reader can open. Each null's classification is
 * in `contract-null-classes.ts`, and `tests/circuits/h7-contract-nulls.test.ts`
 * re-derives both on every run.
 *
 * Run: bun tools/h7-contract/contract-nulls.ts
 */
import { readFileSync } from "node:fs"
import { join } from "node:path"

export interface ContractNull {
  /** JSON path, e.g. `pins[10].protection`. */
  readonly path: string
  /** The key the null is the value of. A null array element is refused. */
  readonly key: string
  /** 1-based line of the `null` literal in the file. */
  readonly line: number
  /** The `pin` number of the enclosing `pins[]` entry; null outside `pins`. */
  readonly pin: number | null
}

export const CONTRACT_PATH = join(import.meta.dir, "../../circuits/h7-platform/module-interface.json")

class Scanner {
  private pos = 0
  private line = 1
  readonly found: ContractNull[] = []
  constructor(private readonly text: string) {}

  private ws(): void {
    while (this.pos < this.text.length) {
      const c = this.text[this.pos]
      if (c === "\n") {
        this.line++
        this.pos++
      } else if (c === " " || c === "\t" || c === "\r") {
        this.pos++
      } else {
        return
      }
    }
  }

  private fail(what: string): never {
    throw new Error(`contract-nulls: ${what} at line ${this.line}; the contract is not JSON this scanner reads, so its nulls cannot be enumerated`)
  }

  private str(): string {
    if (this.text[this.pos] !== '"') this.fail("expected a string")
    this.pos++
    const start = this.pos
    while (this.pos < this.text.length && this.text[this.pos] !== '"') {
      if (this.text[this.pos] === "\\") this.pos++
      if (this.text[this.pos] === "\n") this.fail("raw newline inside a string")
      this.pos++
    }
    if (this.pos >= this.text.length) this.fail("unterminated string")
    const raw = this.text.slice(start, this.pos)
    this.pos++
    const parsed: unknown = JSON.parse(`"${raw}"`)
    if (typeof parsed !== "string") this.fail("a string did not parse to a string")
    return parsed
  }

  value(path: string, key: string, pin: number | null): unknown {
    this.ws()
    const c = this.text[this.pos]
    if (c === "{") return this.obj(path, pin)
    if (c === "[") return this.arr(path, pin)
    if (c === '"') return this.str()
    if (this.text.startsWith("null", this.pos)) {
      if (key === "") this.fail(`a null array element (${path}); this enumeration names each null by its key`)
      this.found.push({ path, key, line: this.line, pin })
      this.pos += 4
      return null
    }
    if (this.text.startsWith("true", this.pos)) {
      this.pos += 4
      return true
    }
    if (this.text.startsWith("false", this.pos)) {
      this.pos += 5
      return false
    }
    const m = /^-?\d+(\.\d+)?([eE][+-]?\d+)?/.exec(this.text.slice(this.pos, this.pos + 40))
    if (m === null) this.fail("unexpected token")
    this.pos += m[0].length
    return Number(m[0])
  }

  private obj(path: string, pin: number | null): Record<string, unknown> {
    this.pos++
    const out: Record<string, unknown> = {}
    const isPinEntry = /^pins\[\d+\]$/.test(path)
    let ownPin = pin
    this.ws()
    if (this.text[this.pos] === "}") {
      this.pos++
      return out
    }
    for (;;) {
      this.ws()
      const k = this.str()
      this.ws()
      if (this.text[this.pos] !== ":") this.fail("expected ':'")
      this.pos++
      const before = this.found.length
      const v = this.value(path === "" ? k : `${path}.${k}`, k, ownPin)
      if (isPinEntry && k === "pin") {
        if (typeof v !== "number") this.fail(`${path}.pin is not a number`)
        // A null seen before `pin` in the same entry would carry no pin number.
        if (this.found.slice(0, before).some((n) => n.path.startsWith(`${path}.`))) {
          this.fail(`${path}.pin follows a null in its own entry, so that null cannot be labelled with its pin`)
        }
        ownPin = v
      }
      out[k] = v
      this.ws()
      if (this.text[this.pos] === ",") {
        this.pos++
        continue
      }
      if (this.text[this.pos] === "}") {
        this.pos++
        return out
      }
      this.fail("expected ',' or '}'")
    }
  }

  private arr(path: string, pin: number | null): unknown[] {
    this.pos++
    const out: unknown[] = []
    this.ws()
    if (this.text[this.pos] === "]") {
      this.pos++
      return out
    }
    for (;;) {
      out.push(this.value(`${path}[${out.length}]`, "", pin))
      this.ws()
      if (this.text[this.pos] === ",") {
        this.pos++
        continue
      }
      if (this.text[this.pos] === "]") {
        this.pos++
        return out
      }
      this.fail("expected ',' or ']'")
    }
  }
}

/** Every null in the contract text, in file order. */
export function enumerateContractNulls(text: string): ContractNull[] {
  const s = new Scanner(text)
  s.value("", "(root)", null)
  return s.found
}
