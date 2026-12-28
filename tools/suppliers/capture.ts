/**
 * `bun run parts capture <mpn> --supplier mouser|digikey --out <path>`: one `lookup`'s raw
 * responses, written to a file to become a test fixture - so a parser is built from what a
 * site actually sends, not from a guess at its schema.
 *
 * The lookup goes through the real client (`mouserClient`, `digikeyClient`) with a fetch
 * that records every exchange. Nothing is written until every recorded body has been passed
 * through `redactSecrets` (tools/suppliers/access/send.ts) with every credential and the issued
 * token as secrets. Digi-Key's token exchange is not written at all: its body is the token.
 * A request URL (which for Mouser carries the apiKey in its query string) is recorded only
 * as its path. Before writing, the whole file is checked once more for every secret and for
 * any `apiKey=`; a hit refuses the capture and writes nothing.
 *
 * Credentials are read only through `tools/suppliers/credentials.ts`.
 */
import path from "node:path"
import { isRecord } from "../perfboard/guards.ts"
import { readDigikeyCredentials, readMouserCredentials } from "./credentials.ts"
import { digikeyClient } from "./digikey.ts"
import { redactSecrets } from "./access/send.ts"
import { mouserClient } from "./mouser.ts"
import type { SupplierClient, SupplierName } from "./types.ts"
import type { FetchLike } from "./access/types.ts"

export interface CaptureDeps {
  readonly home: string
  readonly readFile: (filePath: string) => string
  readonly writeFile: (filePath: string, contents: string) => void
  readonly fetch: FetchLike
  readonly today: () => string
  readonly now: () => number
  readonly wait: (ms: number) => Promise<void>
  readonly log: (line: string) => void
}

interface Exchange {
  readonly method: string
  readonly url: string
  readonly status: number
  readonly text: string
}

/** The path a request was sent to, without host or query string. */
function endpointPathOf(url: string): string {
  const parsed = new URL(url)
  return parsed.pathname.replace(/^\//, "")
}

function isTokenExchange(exchange: Exchange): boolean {
  return exchange.url.endsWith("/oauth2/token")
}

/** The token a Digi-Key token exchange issued, so it can be redacted from every other body. */
function issuedToken(exchange: Exchange): string | undefined {
  try {
    const json: unknown = JSON.parse(exchange.text)
    if (isRecord(json) && typeof json["access_token"] === "string") return json["access_token"]
  } catch {
    // A token body that is not JSON carries no token to redact; the client has already refused it.
  }
  return undefined
}

function buildClient(supplier: SupplierName, deps: CaptureDeps, fetch: FetchLike): { client: SupplierClient; secrets: string[] } {
  if (supplier === "Mouser") {
    const credentials = readMouserCredentials(deps.readFile, deps.home)
    return { client: mouserClient(credentials, fetch, deps.today, { now: deps.now, wait: deps.wait, log: deps.log }), secrets: [credentials.apiKey] }
  }
  const credentials = readDigikeyCredentials(deps.readFile, deps.home)
  return {
    client: digikeyClient(credentials, fetch, deps.today, deps.now, { now: deps.now, wait: deps.wait, log: deps.log }),
    secrets: [credentials.clientId, credentials.clientSecret],
  }
}

export async function captureLookup(
  supplier: SupplierName,
  mpn: string,
  outPath: string,
  deps: CaptureDeps,
): Promise<{ readonly responses: number }> {
  const exchanges: Exchange[] = []
  const recording: FetchLike = async (url, init) => {
    const response = await deps.fetch(url, init)
    const text = await response.text()
    exchanges.push({ method: init.method, url, status: response.status, text })
    return { status: response.status, text: async () => text }
  }
  const { client, secrets } = buildClient(supplier, deps, recording)
  await client.lookup(mpn)

  for (const exchange of exchanges) {
    if (!isTokenExchange(exchange)) continue
    const token = issuedToken(exchange)
    if (token !== undefined) secrets.push(token)
  }
  const responses = exchanges
    .filter((exchange) => !isTokenExchange(exchange))
    .map((exchange) => {
      const endpointPath = endpointPathOf(exchange.url)
      const redacted = redactSecrets(exchange.text, secrets, exchange.url, endpointPath)
      return { method: exchange.method, path: endpointPath, status: exchange.status, body: JSON.parse(redacted) }
    })
  const captured = deps.today()
  const contents = `${JSON.stringify(
    {
      comment:
        `A live ${supplier} lookup of "${mpn}", captured ${captured} by \`bun run parts capture\` and redacted ` +
        "of every credential and token. Prices and stock are what the site stated that day; they are not invented.",
      supplier,
      mpn,
      captured,
      responses,
    },
    null,
    2,
  )}\n`
  const leaked = secrets.some((secret) => secret !== "" && contents.includes(secret)) || /apiKey=/i.test(contents)
  if (leaked) {
    throw new Error(
      `capture: the redacted ${supplier} response for "${mpn}" still carries a credential or an apiKey ` +
        "query string, so nothing was written. Inspect tools/suppliers/capture.ts's redaction.",
    )
  }
  deps.writeFile(outPath, contents)
  return { responses: responses.length }
}

const SUPPLIER_BY_FLAG: Record<string, SupplierName> = { mouser: "Mouser", digikey: "Digi-Key" }

const CAPTURE_USAGE = '"capture" needs: bun run parts capture <mpn> --supplier mouser|digikey --out <path>.'

/** The CLI verb. Errors from the lookup are returned for the caller to print through its own
 * key-redacting message guard. */
export async function dispatchCapture(
  args: readonly string[],
  deps: CaptureDeps,
  log: (line: string) => void,
  error: (line: string) => void,
): Promise<number> {
  const positional: string[] = []
  let supplierFlag: string | undefined
  let out: string | undefined
  for (let i = 0; i < args.length; i += 1) {
    const arg = args[i]
    if (arg === "--supplier" || arg === "--out") {
      const value = args[i + 1]
      if (value === undefined || value.startsWith("--")) {
        error(`${arg} needs a value. ${CAPTURE_USAGE}`)
        return 1
      }
      if (arg === "--supplier") supplierFlag = value
      else out = value
      i += 1
      continue
    }
    if (arg.startsWith("--")) {
      error(`unknown flag "${arg}" for "capture". ${CAPTURE_USAGE}`)
      return 1
    }
    positional.push(arg)
  }
  const mpn = positional[0]
  const supplier = supplierFlag === undefined ? undefined : SUPPLIER_BY_FLAG[supplierFlag]
  if (mpn === undefined || positional.length > 1 || supplier === undefined || out === undefined) {
    error(CAPTURE_USAGE)
    return 1
  }
  const outPath = path.resolve(out)
  const result = await captureLookup(supplier, mpn, outPath, deps)
  log(`wrote ${result.responses} redacted ${supplier} response(s) for "${mpn}" to ${outPath}`)
  return 0
}
