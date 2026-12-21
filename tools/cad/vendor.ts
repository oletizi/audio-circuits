/**
 * Manufacturer 3D models, fetched from the manufacturer and pinned by sha256.
 *
 * `cad/models/vendor.json` names each model's public URL and the sha256 of the bytes
 * that URL served. The model is never committed (the repository is public and the
 * files are the manufacturers'): `vendorModelPath` downloads it into
 * `.tools/cad-models/` once and verifies the checksum on EVERY call, so a changed
 * download or a damaged cache is refused rather than measured.
 *
 * `url` may serve a zip; `archive_member` then names the STEP inside it, and the sha256
 * is still that of the downloaded zip. `rejected` marks a model that was fetched and
 * fails its checks: it is kept so the reason is recorded, and it is never used.
 *
 * `bun tools/cad/vendor.ts --all` (make cad-models) fetches and verifies every entry.
 */
import { createHash } from "node:crypto"
import { spawnSync } from "node:child_process"
import fs from "node:fs"
import path from "node:path"
import { repoRoot } from "./env.ts"
import type { DimCheck, Transform, Vec3 } from "./geometry.ts"

export interface Datum {
  readonly name: string
  readonly mm: number
  /** The public manufacturer document, and page or figure, that states it. */
  readonly cite: string
}

export interface VendorModel {
  readonly name: string
  readonly mpn: string
  readonly manufacturer: string
  readonly url: string
  readonly sha256: string
  readonly fetched: string
  /** What the download page shows, verbatim, or "none shown". */
  readonly terms: string
  readonly transform: Transform
  readonly checks: readonly DimCheck[]
  readonly datums: readonly Datum[]
  readonly archive_member?: string
  /** The manufacturer blocks automated downloads: the owner fetches `url` by hand into the cache; never fetched here. */
  readonly manual?: string
  /** Why the fetched model is not used. */
  readonly rejected?: string
}

export interface VendorOptions {
  readonly manifest?: string
  readonly cacheDir?: string
}

export function defaultManifest(): string {
  return path.join(repoRoot(), "cad", "models", "vendor.json")
}

export function defaultCacheDir(): string {
  return path.join(repoRoot(), ".tools", "cad-models")
}

function isRecord(v: unknown): v is Record<string, unknown> {
  return typeof v === "object" && v !== null && !Array.isArray(v)
}

function str(r: Record<string, unknown>, key: string, where: string): string {
  const v = r[key]
  if (typeof v !== "string") throw new Error(`${where}: "${key}" must be a string; fix it in cad/models/vendor.json`)
  return v
}

function optStr(r: Record<string, unknown>, key: string, where: string): string | undefined {
  return r[key] === undefined ? undefined : str(r, key, where)
}

function vec3(v: unknown, where: string): Vec3 {
  if (!Array.isArray(v) || v.length !== 3 || !v.every((n) => typeof n === "number")) {
    throw new Error(`${where} must be three numbers; fix it in cad/models/vendor.json`)
  }
  return [Number(v[0]), Number(v[1]), Number(v[2])]
}

function dimCheck(v: unknown, where: string): DimCheck {
  if (!isRecord(v)) throw new Error(`${where} must be an object`)
  const axis = v["axis"]
  const end = v["end"]
  const mm = v["mm"]
  if (axis !== "x" && axis !== "y" && axis !== "z") throw new Error(`${where}: axis must be x, y or z`)
  if (end !== "min" && end !== "max" && end !== "size") throw new Error(`${where}: end must be min, max or size`)
  if (typeof mm !== "number") throw new Error(`${where}: mm must be a number`)
  return { axis, end, mm, cite: str(v, "cite", where) }
}

function datum(v: unknown, where: string): Datum {
  if (!isRecord(v)) throw new Error(`${where} must be an object`)
  const mm = v["mm"]
  if (typeof mm !== "number") throw new Error(`${where}: mm must be a number`)
  return { name: str(v, "name", where), mm, cite: str(v, "cite", where) }
}

function list(v: unknown, where: string): unknown[] {
  if (!Array.isArray(v)) throw new Error(`${where} must be an array; fix it in cad/models/vendor.json`)
  return v
}

function entry(v: unknown, i: number): VendorModel {
  const where = `vendor.json entry ${i}`
  if (!isRecord(v)) throw new Error(`${where} must be an object`)
  const t = v["transform"]
  if (!isRecord(t)) throw new Error(`${where}: transform must be an object`)
  const member = optStr(v, "archive_member", where)
  const rejected = optStr(v, "rejected", where)
  const manual = optStr(v, "manual", where)
  return {
    name: str(v, "name", where),
    mpn: str(v, "mpn", where),
    manufacturer: str(v, "manufacturer", where),
    url: str(v, "url", where),
    sha256: str(v, "sha256", where),
    fetched: str(v, "fetched", where),
    terms: str(v, "terms", where),
    transform: {
      offset: vec3(t["offset"], `${where}: transform.offset`),
      rotate: vec3(t["rotate"], `${where}: transform.rotate`),
      scale: vec3(t["scale"], `${where}: transform.scale`),
    },
    checks: list(v["checks"], `${where}: checks`).map((c, j) => dimCheck(c, `${where}: checks[${j}]`)),
    datums: list(v["datums"], `${where}: datums`).map((d, j) => datum(d, `${where}: datums[${j}]`)),
    ...(member === undefined ? {} : { archive_member: member }),
    ...(rejected === undefined ? {} : { rejected }),
    ...(manual === undefined ? {} : { manual }),
  }
}

export function loadVendorManifest(file: string = defaultManifest()): VendorModel[] {
  const parsed: unknown = JSON.parse(fs.readFileSync(file, "utf8"))
  return list(parsed, file).map(entry)
}

/** Problems with an entry's own record (not its model): a datum or check with no citation. */
export function verifyVendorEntry(e: VendorModel): string[] {
  const problems: string[] = []
  for (const d of e.datums) if (d.cite.trim() === "") problems.push(`datum ${d.name} has no cite`)
  for (const c of e.checks) if (c.cite.trim() === "") problems.push(`check ${c.axis} ${c.end} has no cite`)
  return problems
}

function sha256File(file: string): string {
  return createHash("sha256").update(fs.readFileSync(file)).digest("hex")
}

function download(e: VendorModel, dest: string): void {
  fs.mkdirSync(path.dirname(dest), { recursive: true })
  const r = spawnSync("curl", ["--fail", "--silent", "--show-error", "--location", "--output", dest, e.url], {
    encoding: "utf8",
  })
  if (r.status !== 0) {
    fs.rmSync(dest, { force: true })
    throw new Error(
      `could not download ${e.url} for "${e.name}": ${r.stderr.trim() || `curl exited ${r.status}`}. ` +
        `Run \`make cad-models\` with network access; the model is the manufacturer's and is never committed.`,
    )
  }
}

function extract(zip: string, member: string, dest: string, e: VendorModel): void {
  const r = spawnSync("unzip", ["-p", zip, member], { maxBuffer: 1 << 30 })
  if (r.status !== 0) {
    throw new Error(`could not read "${member}" from the archive ${e.url} for "${e.name}": ${String(r.stderr)}. Fix archive_member in cad/models/vendor.json.`)
  }
  fs.writeFileSync(dest, r.stdout)
}

/** The local path of a manufacturer model, downloaded if absent; the sha256 is verified on every call. */
export function vendorModelPath(name: string, opts: VendorOptions = {}): string {
  const entries = loadVendorManifest(opts.manifest)
  const e = entries.find((m) => m.name === name)
  if (e === undefined) {
    throw new Error(`no vendor model named "${name}"; known names: ${entries.map((m) => m.name).join(", ")}. Add it to cad/models/vendor.json.`)
  }
  const dir = opts.cacheDir ?? defaultCacheDir()
  const downloaded = path.join(dir, `${e.name}.download`)
  if (!fs.existsSync(downloaded)) {
    if (e.manual !== undefined) {
      throw new Error(
        `"${e.name}" is not in the vendor cache and is never fetched automatically (${e.manual}). ` +
          `Download ${e.url} by hand and put the file at ${downloaded} (expected sha256 ${e.sha256}).`,
      )
    }
    download(e, downloaded)
  }
  const actual = sha256File(downloaded)
  if (actual !== e.sha256) {
    throw new Error(
      `checksum mismatch for "${e.name}" from ${e.url}: expected ${e.sha256}, got ${actual}. ` +
        `The manufacturer file changed or the cache is damaged; if the new file is the one you mean, update cad/models/vendor.json ` +
        `(sha256, fetched, and re-check the dimension checks); otherwise delete ${downloaded}.`,
    )
  }
  if (e.archive_member === undefined) return downloaded
  const out = path.join(dir, `${e.name}.step`)
  // The zip's bytes are pinned, so its member is too; extract on every call so a damaged
  // or replaced extracted file is never trusted.
  extract(downloaded, e.archive_member, out, e)
  return out
}

function main(argv: readonly string[]): void {
  if (!argv.includes("--all")) throw new Error("usage: bun tools/cad/vendor.ts --all")
  for (const e of loadVendorManifest()) {
    const p = vendorModelPath(e.name)
    const note = e.rejected === undefined ? "" : "  (rejected: not used)"
    console.log(`${e.name}: ${p}  sha256 ${e.sha256} ok${note}`)
  }
}

if (import.meta.main) main(process.argv.slice(2))
