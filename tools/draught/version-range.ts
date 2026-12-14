/**
 * **A TOOL'S VERSION IN `draughting/tools.lock.json` IS AN npm RANGE, NOT AN EXACT VERSION** (owner decision
 * `docs/known-gaps.md` G351: *"use npm-style dependency declaration where you specify a minimum version or range, not
 * an exact version. it's more flexible"*).
 *
 * The range language is npm's (`^10.0.5`, `~2.5.4`, `>=7.1.1`, `*`), matched by Bun's own `Bun.semver`, which
 * implements it. Three things here are not `Bun.semver` and each has a reason:
 *
 *  - **`assertRange` refuses a range it cannot read.** `Bun.semver.satisfies` answers `false` for a malformed range,
 *    so a typo in the lock would read as "every installed version is wrong" rather than as a typo. The accepted
 *    grammar is a whitelist of npm's comparator forms, and anything else is refused by name.
 *  - **`normalizeInstalled` reads ImageMagick's `7.1.2-18` as `7.1.2+18`.** ImageMagick's `-N` is a patch level, not
 *    a pre-release, but semver reads any `-suffix` as a pre-release and excludes it from every ordinary range. Only a
 *    purely numeric suffix is rewritten, and it becomes build metadata, which semver ignores: a range therefore
 *    constrains ImageMagick at `major.minor.patch` and says nothing about its patch level.
 *  - **`pipRequirement` writes a range as a PEP 440 specifier** for the Python tools `draughting/install.sh` installs
 *    with pip, so pip installs the newest release inside the same range the check accepts. Only the forms a lock
 *    entry for a pip package actually needs are translated; any other form is refused rather than approximated.
 */

const VERSION = String.raw`v?(?:\d+|[xX*])(?:\.(?:\d+|[xX*])){0,2}(?:-[0-9A-Za-z.-]+)?(?:\+[0-9A-Za-z.-]+)?`
const COMPARATOR = new RegExp(`^(?:\\^|~|>=|<=|>|<|=)?${VERSION}$`)
const EXACT = /^=?v?\d+\.\d+\.\d+(?:-[0-9A-Za-z.-]+)?(?:\+[0-9A-Za-z.-]+)?$/

/** Whether `range` is written in npm's range grammar (comparator sets joined by `||`, or `a - b` hyphen ranges). */
export function isRange(range: string): boolean {
  const sets = range.split("||").map((s) => s.trim())
  return sets.every((set) => {
    if (set === "" || set === "*") return set === "*"
    const hyphen = set.split(/\s+-\s+/)
    if (hyphen.length === 2) return hyphen.every((v) => new RegExp(`^${VERSION}$`).test(v))
    return set.split(/\s+/).every((c) => COMPARATOR.test(c))
  })
}

/** Refuses `range` unless `isRange` reads it, naming `where` and the forms accepted. */
export function assertRange(range: string, where: string): void {
  if (!isRange(range)) {
    throw new Error(
      `${where}: "${range}" is not an npm version range. Write one of ^1.2.3, ~1.2.3, >=1.2.3, >=1.2.3 <2.0.0, 1.x or * ` +
        "(docs/known-gaps.md G351); a range this check cannot read would otherwise reject every installed version.",
    )
  }
}

/** Whether `range` names exactly one version - which G351 says a committed lock entry must not do. */
export function isExactVersion(range: string): boolean {
  return EXACT.test(range.trim())
}

/** `installed` as semver reads it: `7.1.2-18` becomes `7.1.2+18`, and `1.2` becomes `1.2.0`. */
export function normalizeInstalled(installed: string): string {
  const twoPart = /^(\d+\.\d+)$/.exec(installed)
  if (twoPart) return `${twoPart[1]}.0`
  return installed.replace(/^(\d+\.\d+\.\d+)-(\d+)$/, "$1+$2")
}

/** Whether the installed version satisfies the lock's range. */
export function satisfiesRange(installed: string, range: string): boolean {
  return Bun.semver.satisfies(normalizeInstalled(installed), range)
}

function parts(v: string, range: string): [number, number, number] {
  const m = /^(\d+)\.(\d+)\.(\d+)$/.exec(v)
  if (m === null) {
    throw new Error(`pipRequirement: "${range}" needs a full major.minor.patch to translate for pip; write one.`)
  }
  return [Number(m[1]), Number(m[2]), Number(m[3])]
}

/**
 * `range` as a pip requirement for `pkg`: `^0.22.0` gives `pkg>=0.22.0,<0.23.0`, as npm's caret does for a `0.x`
 * version; `~2.5.4` gives `pkg>=2.5.4,<2.6.0`; `>=1.2.3` gives `pkg>=1.2.3`; `*` gives `pkg`; an exact `1.2.3` gives
 * `pkg==1.2.3` (npm reads it so; the committed lock may not use one, which a test holds). Any other form is refused.
 */
export function pipRequirement(pkg: string, range: string): string {
  const r = range.trim()
  if (r === "*") return pkg
  if (/^=?\d+\.\d+\.\d+$/.test(r)) return `${pkg}==${r.replace(/^=/, "")}`
  if (r.startsWith(">=") && !/\s/.test(r)) {
    parts(r.slice(2), range)
    return `${pkg}>=${r.slice(2)}`
  }
  if (r.startsWith("^")) {
    const [maj, min, pat] = parts(r.slice(1), range)
    const upper = maj > 0 ? `${maj + 1}.0.0` : min > 0 ? `0.${min + 1}.0` : `0.0.${pat + 1}`
    return `${pkg}>=${r.slice(1)},<${upper}`
  }
  if (r.startsWith("~")) {
    const [maj, min] = parts(r.slice(1), range)
    return `${pkg}>=${r.slice(1)},<${maj}.${min + 1}.0`
  }
  throw new Error(
    `pipRequirement: "${range}" for ${pkg} is not a form this translates for pip (^, ~, >=, * or an exact version); write one of those ` +
      "in draughting/tools.lock.json rather than have it approximated.",
  )
}
