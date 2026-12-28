/**
 * `bun run parts capture <mpn> --supplier mouser|digikey --out <path>`: one `lookup`'s raw
 * responses, written to a file to become a test fixture - so a parser is built from what a
 * site actually sends, not from a guess at its schema.
 *
 * The lookup goes through the real client (`mouserClient`, `digikeyClient`) on an access layer
 * opened with a recorder, which sees every response the layer returns (a cached answer
 * included). Nothing is written until every recorded body has been passed through
 * `redactSecrets` (tools/suppliers/access/access.ts) with every credential as a secret. Digi-Key's
 * token exchange is never shown to the recorder, so it is never written. A request is recorded
 * only by its endpoint path, never its URL (which for Mouser carries the apiKey). Before
 * writing, the whole file is checked once more for every secret and for any `apiKey=`; a hit
 * refuses the capture and writes nothing.
 *
 * Credentials are read only through `tools/suppliers/credentials.ts`.
 */
import path from "node:path"
import { readDigikeyCredentials, readMouserCredentials } from "./credentials.ts"
import { redactSecrets } from "./access/access.ts"
import { buildSupplierClient, type OpenAccess } from "./clients.ts"
import type { SupplierName } from "./types.ts"

export interface CaptureDeps {
  readonly home: string
  readonly readFile: (filePath: string) => string
  readonly writeFile: (filePath: string, contents: string) => void
  readonly today: () => string
  /** Opens the access layer with a recorder; the real one is `realClientDeps`. */
  readonly openAccess: OpenAccess
}

interface Exchange {
  readonly method: string
  /** The endpoint path the request was addressed to, never a URL. */
  readonly url: string
  readonly status: number
  readonly text: string
}

/** The credentials a capture must redact from every recorded body, read only through
 * tools/suppliers/credentials.ts. The Digi-Key token is never seen here: the layer keeps its
 * exchange to itself and never shows it to the recorder. */
function secretsOf(supplier: SupplierName, deps: CaptureDeps): string[] {
  if (supplier === "Mouser") return [readMouserCredentials(deps.readFile, deps.home).apiKey]
  const credentials = readDigikeyCredentials(deps.readFile, deps.home)
  return [credentials.clientId, credentials.clientSecret]
}

export async function captureLookup(
  supplier: SupplierName,
  mpn: string,
  outPath: string,
  deps: CaptureDeps,
): Promise<{ readonly responses: number }> {
  const secrets = secretsOf(supplier, deps)
  const exchanges: Exchange[] = []
  const clientDeps = await deps.openAccess((request, response) => {
    exchanges.push({
      method: request.method,
      url: request.endpointPath,
      status: response.status,
      text: JSON.stringify(response.json),
    })
  })
  try {
    await buildSupplierClient(supplier, clientDeps).lookup(mpn)
  } finally {
    await clientDeps.access.close()
  }

  const responses = exchanges.map((exchange) => {
    const redacted = redactSecrets(exchange.text, secrets, exchange.url, exchange.url)
    return { method: exchange.method, path: exchange.url, status: exchange.status, body: JSON.parse(redacted) }
  })
  const captured = deps.today()
  const contents = `${JSON.stringify(
    {
      comment:
        `The answer the supplier access layer returned for a ${supplier} lookup of "${mpn}" on ${captured}, recorded by ` +
        "`bun run parts capture` and redacted of every credential and token. It may be a cached answer, so it is not " +
        "proof of what the site stated that day; the prices and stock are not invented.",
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
