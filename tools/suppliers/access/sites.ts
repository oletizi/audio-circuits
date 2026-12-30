/**
 * Mouser's and Digi-Key's site definitions for the access layer: how each addresses and
 * authorises a request, how fast it may go, and which failure is a rate refusal. Credentials
 * are attached here, at send time, and never reach a cache key, a stored value or an error
 * (the layer redacts `Authorised.secrets` wherever it quotes a body).
 *
 * `isPerMinuteRefusal` and the Digi-Key token code were moved here from mouser.ts and digikey.ts.
 */
import type { DigikeyCredentials, MouserCredentials } from "../credentials.ts"
import { isRecord } from "../../perfboard/guards.ts"
import { parseToken } from "../digikey-parse.ts"
import type { AccessRequest, AccessResponse, Authorised, SiteDefinition } from "./types.ts"

export interface SiteTiming {
  readonly minIntervalMs: number
  readonly retryMinTimeoutMs: number
  /** Overrides the site's own daily cap (a test sets a small one); left out, the site's stands. */
  readonly dailyCap?: number | null
}

export const MOUSER_MIN_INTERVAL_MS = 2_000
export const DIGIKEY_MIN_INTERVAL_MS = 500
/** Mouser publishes 1,000 calls a day per key (https://www.mouser.com/apihome). */
export const MOUSER_DAILY_CAP = 1_000
/** Digi-Key publishes no fixed daily figure: its quota is assigned per key and reported in
 * response headers, so no daily cap is configured. A Digi-Key refusal still surfaces loudly. */
export const DIGIKEY_DAILY_CAP = null
export const RATE_RETRIES = 2
export const RATE_RETRY_MS = 60_000

const DEFAULT_MOUSER: SiteTiming = { minIntervalMs: MOUSER_MIN_INTERVAL_MS, retryMinTimeoutMs: RATE_RETRY_MS }
const DEFAULT_DIGIKEY: SiteTiming = { minIntervalMs: DIGIKEY_MIN_INTERVAL_MS, retryMinTimeoutMs: RATE_RETRY_MS }

function dailyCapOf(timing: SiteTiming, siteCap: number | null): number | null {
  return timing.dailyCap === undefined ? siteCap : timing.dailyCap
}

const MOUSER_BASE = "https://api.mouser.com/api/v1/"
const DIGIKEY_HOST = "https://api.digikey.com"
const TOKEN_PATH = "oauth2/token"
const TOKEN_MARGIN_SECONDS = 30

/** Mouser's per-minute refusal: HTTP 403 (as recorded live), 429, or a 200 carrying an `Errors`
 * array (see `mouserRefusal`), naming `MaxCallPerMinute`. `MaxCallPerDay` never matches. */
function isPerMinuteRefusal(error: unknown): boolean {
  if (!(error instanceof Error)) return false
  const { message } = error
  return /\(HTTP (200|403|429)\)/.test(message) && message.includes("MaxCallPerMinute") && !message.includes("MaxCallPerDay")
}

/** A request with a body must say its content type: it is not defaulted, because a client that
 * forgot would otherwise send a body the site may misread. */
function contentTypeHeader(request: AccessRequest): Record<string, string> {
  if (request.body === undefined) return {}
  if (request.contentType === undefined) {
    throw new Error(
      `${request.site} ${request.endpointPath}: the request has a body but no contentType, so it was not sent. ` +
        "The client that built it must set contentType (for example application/json); it is never defaulted.",
    )
  }
  return { "Content-Type": request.contentType }
}

/** Mouser answers some refusals (a bad key, a rate limit) as HTTP 200 with a non-empty `Errors`
 * array; every error's text is the refusal. Any other shape is left to the client's parser. */
function mouserRefusal(response: AccessResponse): string | undefined {
  const body = response.json
  if (!isRecord(body)) return undefined
  const errors = body["Errors"]
  if (!Array.isArray(errors) || errors.length === 0) return undefined
  return errors
    .map((item) => (isRecord(item) && typeof item["Message"] === "string" ? item["Message"] : JSON.stringify(item)))
    .join("; ")
}

function isHttp429(error: unknown): boolean {
  return error instanceof Error && /\(HTTP 429\)/.test(error.message)
}

export function mouserSite(credentials: MouserCredentials, timing: SiteTiming = DEFAULT_MOUSER): SiteDefinition {
  return {
    name: "Mouser",
    minIntervalMs: timing.minIntervalMs,
    dailyCap: dailyCapOf(timing, MOUSER_DAILY_CAP),
    retry: { retries: RATE_RETRIES, minTimeoutMs: timing.retryMinTimeoutMs },
    isRateRefusal: isPerMinuteRefusal,
    refusal: mouserRefusal,
    authorise: async (request): Promise<Authorised> => ({
      url: `${MOUSER_BASE}${request.endpointPath}?apiKey=${encodeURIComponent(credentials.apiKey)}`,
      headers: contentTypeHeader(request),
      secrets: [credentials.apiKey],
    }),
  }
}

interface CachedToken {
  readonly accessToken: string
  readonly expiresAt: number
}

export function digikeySite(
  credentials: DigikeyCredentials,
  now: () => number,
  timing: SiteTiming = DEFAULT_DIGIKEY,
): SiteDefinition {
  let cached: CachedToken | undefined
  let pending: Promise<string> | undefined

  function secrets(): readonly string[] {
    const values = [credentials.clientId, credentials.clientSecret]
    return cached !== undefined ? [...values, cached.accessToken] : values
  }

  async function exchange(
    sendUncached: (request: Authorised & AccessRequest) => Promise<AccessResponse>,
  ): Promise<string> {
    const issuedAt = now()
    const response = await sendUncached({
      site: "Digi-Key",
      method: "POST",
      endpointPath: TOKEN_PATH,
      url: `${DIGIKEY_HOST}/v1/${TOKEN_PATH}`,
      contentType: "application/x-www-form-urlencoded",
      headers: { "Content-Type": "application/x-www-form-urlencoded" },
      body: new URLSearchParams({
        client_id: credentials.clientId,
        client_secret: credentials.clientSecret,
        grant_type: "client_credentials",
      }).toString(),
      secrets: secrets(),
    })
    const issued = parseToken(response.json, TOKEN_PATH)
    cached = {
      accessToken: issued.accessToken,
      expiresAt: issuedAt + (issued.expiresInSeconds - TOKEN_MARGIN_SECONDS) * 1000,
    }
    return issued.accessToken
  }

  async function token(
    sendUncached: (request: Authorised & AccessRequest) => Promise<AccessResponse>,
  ): Promise<string> {
    if (cached !== undefined && now() < cached.expiresAt) return cached.accessToken
    if (pending === undefined) {
      pending = exchange(sendUncached).finally(() => {
        pending = undefined
      })
    }
    return pending
  }

  return {
    name: "Digi-Key",
    minIntervalMs: timing.minIntervalMs,
    dailyCap: dailyCapOf(timing, DIGIKEY_DAILY_CAP),
    retry: { retries: RATE_RETRIES, minTimeoutMs: timing.retryMinTimeoutMs },
    isRateRefusal: isHttp429,
    refusal: () => undefined,
    authorise: async (request, sendUncached): Promise<Authorised> => {
      const contentHeaders = contentTypeHeader(request)
      const accessToken = await token(sendUncached)
      return {
        url: `${DIGIKEY_HOST}/${request.endpointPath}`,
        headers: {
          "X-DIGIKEY-Client-Id": credentials.clientId,
          Authorization: `Bearer ${accessToken}`,
          "X-DIGIKEY-Locale-Site": "US",
          "X-DIGIKEY-Locale-Language": "en",
          "X-DIGIKEY-Locale-Currency": "USD",
          ...contentHeaders,
        },
        secrets: secrets(),
      }
    },
  }
}
