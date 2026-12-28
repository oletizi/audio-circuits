/**
 * The Mouser Search API v1 client. Built from real recorded responses (a part-number
 * search for `MFR-25FBF52-100K` and a keyword search for "10uF 35V radial"), not from
 * memory of what a distributor's API usually looks like - see
 * `tests/fixtures/suppliers/mouser-*.json`. The two endpoints:
 *
 * - `POST /search/partnumber` with `{ SearchByPartRequest: { mouserPartNumber, partSearchOptions } }`
 * - `POST /search/keyword` with `{ SearchByKeywordRequest: { keyword, records, startingRecord } }`
 *
 * Both return `{ Errors: [...], SearchResults: { NumberOfResult, Parts: [...] } }`. A
 * non-empty `Errors` array is refused naming Mouser and every error's `Message`.
 *
 * Each part's `LifecycleStatus` and `Availability` become the offer's `status`
 * (tools/suppliers/status-map.ts records the strings the live responses carried).
 *
 * Design: docs/superpowers/specs/2026-09-30-supplier-search-design.md
 */
import { isRecord } from "../perfboard/guards.ts"
import { requestJson } from "./access/send.ts"
import { createWindowPacer } from "./pacing.ts"
import type { RequestPacing } from "./pacing.ts"
import { mapMouserStatus } from "./status-map.ts"
import type { PriceBreak, SupplierClient, SupplierOffer } from "./types.ts"
import type { FetchLike } from "./access/types.ts"
import type { MouserCredentials } from "./credentials.ts"

const BASE_URL = "https://api.mouser.com/api/v1"
const PARTNUMBER_PATH = "search/partnumber"
const KEYWORD_PATH = "search/keyword"

/**
 * Mouser's Search API limits, 30 calls per minute and 1,000 per day, as summarised in
 * web-search result text of Mouser's Search API page, https://www.mouser.com/en/api-search/.
 * The page itself was NOT read: it refused this tool's automated fetch. The live API's own
 * refusal, HTTP 403 ResourceKey MaxCallPerMinute, confirms only that a per-minute cap exists,
 * not its figure. The per-day cap is not paced: a day's worth cannot be waited out, so
 * `MaxCallPerDay` is refused, never retried.
 */
export const MOUSER_CALLS_PER_MINUTE = 30
const MINUTE_MS = 60_000
/** Added to a wait so the request lands just after the window clears, not on its edge. */
const WINDOW_MARGIN_MS = 1_000
/**
 * How many times a request refused with `MaxCallPerMinute` is retried after waiting out a
 * minute. Our own pacing already keeps this process under the limit, so a refusal means
 * another process shares the key or Mouser counts a different window; one full minute clears
 * either, and a second covers a neighbour that refilled it meanwhile. Three attempts in all
 * bound a run to three extra minutes; past that the cause is not a burst, and it refuses.
 */
export const MOUSER_MAX_RETRIES = 2

/** Mouser's per-minute refusal: HTTP 403 (as recorded live) or 429 naming `MaxCallPerMinute`.
 * `MaxCallPerDay` never matches. */
function isPerMinuteRefusal(error: unknown): boolean {
  if (!(error instanceof Error)) return false
  const { message } = error
  return /\(HTTP (403|429)\)/.test(message) && message.includes("MaxCallPerMinute") && !message.includes("MaxCallPerDay")
}

function partnumberUrl(apiKey: string): string {
  return `${BASE_URL}/${PARTNUMBER_PATH}?apiKey=${encodeURIComponent(apiKey)}`
}

function keywordUrl(apiKey: string): string {
  return `${BASE_URL}/${KEYWORD_PATH}?apiKey=${encodeURIComponent(apiKey)}`
}

function requireRecord(value: unknown, what: string, where: string): Record<string, unknown> {
  if (!isRecord(value)) {
    throw new Error(`Mouser ${where}: ${what} is a ${typeof value}, not an object.`)
  }
  return value
}

function requireNonEmptyString(value: unknown, what: string, where: string): string {
  if (typeof value !== "string" || value.trim() === "") {
    throw new Error(`Mouser ${where}: ${what} is missing or not a non-empty string.`)
  }
  return value
}

function requireFiniteNumber(value: unknown, what: string, where: string): number {
  if (typeof value !== "number" || !Number.isFinite(value)) {
    throw new Error(`Mouser ${where}: ${what} is a ${typeof value}, not a finite number.`)
  }
  return value
}

/** Strips a currency symbol and thousands separators from a Mouser price string ("$1,234.56")
 * and parses what remains; throws naming the unparsed text rather than guessing a value. */
function parsePrice(text: string, what: string, where: string): number {
  const cleaned = text.replace(/[^0-9.]/g, "")
  const value = Number(cleaned)
  if (cleaned === "" || !Number.isFinite(value)) {
    throw new Error(`Mouser ${where}: ${what} "${text}" could not be parsed as a price.`)
  }
  return value
}

/** `undefined` when Mouser does not state stock (null, absent, or an empty string) - Mouser
 * lists factory-order and discontinued parts this way, and that is not malformed data. A
 * value that IS present but does not parse as a number still throws: that is malformed. */
function parseStock(value: unknown, sku: string, where: string): number | undefined {
  if (value === null || value === undefined) return undefined
  if (typeof value !== "string") {
    throw new Error(`Mouser ${where}: ${sku}'s "AvailabilityInStock" is a ${typeof value}, not a numeric string.`)
  }
  if (value.trim() === "") return undefined
  const stock = Number(value)
  if (!Number.isFinite(stock)) {
    throw new Error(`Mouser ${where}: ${sku}'s "AvailabilityInStock" ("${value}") is not a number.`)
  }
  return stock
}

interface ParsedBreak {
  readonly quantity: number
  readonly unitPrice: number
  readonly currency: string
}

function parseBreakRecord(value: unknown, index: number, where: string): ParsedBreak {
  const what = `PriceBreaks[${index}]`
  const record = requireRecord(value, what, where)
  const quantity = requireFiniteNumber(record["Quantity"], `${what}.Quantity`, where)
  const priceText = requireNonEmptyString(record["Price"], `${what}.Price`, where)
  const currency = requireNonEmptyString(record["Currency"], `${what}.Currency`, where)
  const unitPrice = parsePrice(priceText, `${what}.Price`, where)
  return { quantity, unitPrice, currency }
}

/** `[]`/absent `currency` when Mouser states no price breaks at all (a factory-order or
 * discontinued listing) - not stated, not malformed. A present-but-not-an-array value is
 * still refused as malformed data. */
function parseBreaksAndCurrency(
  value: unknown,
  sku: string,
  where: string,
): { readonly breaks: readonly PriceBreak[]; readonly currency?: string } {
  if (value === null || value === undefined) return { breaks: [] }
  if (!Array.isArray(value)) {
    throw new Error(`Mouser ${where}: PriceBreaks is a ${typeof value}, not an array.`)
  }
  if (value.length === 0) return { breaks: [] }
  const parsed = value.map((item, index) => parseBreakRecord(item, index, where))
  const currencies = new Set(parsed.map((item) => item.currency))
  if (currencies.size !== 1) {
    throw new Error(
      `Mouser ${where}: PriceBreaks for ${sku} report more than one currency (${[...currencies].join(", ")}).`,
    )
  }
  const currency = parsed[0].currency
  if (currency !== "USD") {
    throw new Error(
      `Mouser ${where}: ${sku} is priced in "${currency}", not "USD". Check the Mouser account's ` +
        "currency setting (this tool assumes a US-dollar, US-locale account).",
    )
  }
  const breaks = parsed
    .map(({ quantity, unitPrice }) => ({ quantity, unitPrice }))
    .slice()
    .sort((a, b) => a.quantity - b.quantity)
  return { breaks, currency }
}

function parseParameters(value: unknown, where: string): Record<string, string> {
  if (value === null || value === undefined) return {}
  if (!Array.isArray(value)) {
    throw new Error(`Mouser ${where}: ProductAttributes is a ${typeof value}, not an array.`)
  }
  const parameters: Record<string, string> = {}
  value.forEach((item, index) => {
    const what = `ProductAttributes[${index}]`
    const record = requireRecord(item, what, where)
    const name = requireNonEmptyString(record["AttributeName"], `${what}.AttributeName`, where)
    const attributeValue = requireNonEmptyString(record["AttributeValue"], `${what}.AttributeValue`, where)
    parameters[name] = attributeValue
  })
  return parameters
}

function parsePart(value: unknown, index: number, endpoint: string, today: () => string): SupplierOffer {
  const where = `${endpoint} Parts[${index}]`
  const record = requireRecord(value, `Parts[${index}]`, endpoint)

  const sku = requireNonEmptyString(record["MouserPartNumber"], "MouserPartNumber", where)
  const manufacturer = requireNonEmptyString(record["Manufacturer"], "Manufacturer", where)
  const mpn = requireNonEmptyString(record["ManufacturerPartNumber"], "ManufacturerPartNumber", where)
  const description = requireNonEmptyString(record["Description"], "Description", where)
  const url = requireNonEmptyString(record["ProductDetailUrl"], "ProductDetailUrl", where)

  const datasheetValue = record["DataSheetUrl"]
  const datasheetUrl =
    typeof datasheetValue === "string" && datasheetValue.trim() !== "" ? datasheetValue : undefined

  const stock = parseStock(record["AvailabilityInStock"], sku, where)

  const { breaks, currency } = parseBreaksAndCurrency(record["PriceBreaks"], sku, where)
  const parameters = parseParameters(record["ProductAttributes"], where)
  const fetched = today()
  const status = mapMouserStatus(
    optionalText(record["LifecycleStatus"], `${sku}'s LifecycleStatus`, where),
    optionalText(record["Availability"], `${sku}'s Availability`, where),
    fetched,
  )

  return {
    supplier: "Mouser",
    sku,
    manufacturer,
    mpn,
    description,
    url,
    datasheetUrl,
    stock,
    currency,
    breaks,
    parameters,
    status,
    fetched,
  }
}

/** A text field Mouser may leave unstated: null, absent or an empty string is `undefined`
 * (the recordings carry all three for unstated fields); any other non-string is refused. */
function optionalText(value: unknown, what: string, where: string): string | undefined {
  if (value === null || value === undefined) return undefined
  if (typeof value !== "string") throw new Error(`Mouser ${where}: ${what} is a ${typeof value}, not a string.`)
  return value.trim() === "" ? undefined : value
}

/** `Errors` non-empty is Mouser's own refusal (bad key, rate limit, malformed request); every
 * entry's `Message` is named, never the key (the key lives only in the request URL). */
function parseErrors(value: unknown, endpoint: string): void {
  if (!Array.isArray(value)) {
    throw new Error(`Mouser ${endpoint}: response is missing an "Errors" array.`)
  }
  if (value.length === 0) return
  const messages = value.map((item, index) =>
    requireNonEmptyString(requireRecord(item, `Errors[${index}]`, endpoint)["Message"], `Errors[${index}].Message`, endpoint),
  )
  throw new Error(`Mouser ${endpoint} refused the request: ${messages.join("; ")}`)
}

function parseParts(json: unknown, endpoint: string, today: () => string): readonly SupplierOffer[] {
  const record = requireRecord(json, "the response", endpoint)
  parseErrors(record["Errors"], endpoint)

  const results = requireRecord(record["SearchResults"], "SearchResults", endpoint)
  const partsValue = results["Parts"]
  if (partsValue === null || partsValue === undefined) return []
  if (!Array.isArray(partsValue)) {
    throw new Error(`Mouser ${endpoint}: SearchResults.Parts is a ${typeof partsValue}, not an array.`)
  }
  return partsValue.map((part, index) => parsePart(part, index, endpoint, today))
}

function sameText(a: string, b: string): boolean {
  return a.trim().toLowerCase() === b.trim().toLowerCase()
}

export function mouserClient(
  credentials: MouserCredentials,
  fetch: FetchLike,
  today: () => string,
  pacing: RequestPacing,
): SupplierClient {
  const acquire = createWindowPacer(MOUSER_CALLS_PER_MINUTE, MINUTE_MS, WINDOW_MARGIN_MS, pacing)

  /** Every request this client makes goes through here: paced under the per-minute limit, and
   * a `MaxCallPerMinute` refusal is waited out and retried up to `MOUSER_MAX_RETRIES` times.
   * `what` names the request on stderr (a part number or the keywords, never the key). */
  async function send(url: string, endpointPath: string, body: unknown, what: string): Promise<unknown> {
    for (let attempt = 0; ; attempt += 1) {
      await acquire()
      try {
        const response = await requestJson(fetch, "Mouser", {
          method: "POST",
          url,
          endpointPath,
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(body),
          secrets: [credentials.apiKey],
        })
        return response.json
      } catch (error) {
        if (!isPerMinuteRefusal(error) || attempt >= MOUSER_MAX_RETRIES) throw error
        pacing.log(
          `Mouser ${endpointPath} "${what}": MaxCallPerMinute; waiting ${MINUTE_MS / 1000} s, then retry ` +
            `${attempt + 1} of ${MOUSER_MAX_RETRIES}`,
        )
        await pacing.wait(MINUTE_MS)
      }
    }
  }

  async function searchByPartNumber(partNumber: string): Promise<readonly SupplierOffer[]> {
    const json = await send(partnumberUrl(credentials.apiKey), PARTNUMBER_PATH, {
      SearchByPartRequest: { mouserPartNumber: partNumber, partSearchOptions: "Exact" },
    }, partNumber)
    return parseParts(json, PARTNUMBER_PATH, today)
  }

  async function lookup(mpn: string): Promise<readonly SupplierOffer[]> {
    const offers = await searchByPartNumber(mpn)
    return offers.filter((offer) => sameText(offer.mpn, mpn))
  }

  async function lookupSku(sku: string): Promise<SupplierOffer | undefined> {
    const offers = await searchByPartNumber(sku)
    return offers.find((offer) => sameText(offer.sku, sku))
  }

  async function search(keywords: string, limit: number): Promise<readonly SupplierOffer[]> {
    const json = await send(keywordUrl(credentials.apiKey), KEYWORD_PATH, {
      SearchByKeywordRequest: { keyword: keywords, records: limit, startingRecord: 0 },
    }, keywords)
    return parseParts(json, KEYWORD_PATH, today)
  }

  return { name: "Mouser", lookup, lookupSku, search }
}
