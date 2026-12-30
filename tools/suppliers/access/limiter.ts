/**
 * The shared per-site rate limit (G395): one budget per supplier site, held in one SQLite file
 * and shared by every process that opens the access layer on it. It writes no pacing, counting,
 * window or expiry logic (G390): it configures rate-limiter-flexible's Drizzle store over
 * drizzle-orm's bun:sqlite driver.
 *
 * Per site there is an interval limiter (one point per `minIntervalMs`, waited on through
 * RateLimiterQueue) and, where the site has a published daily cap, a daily limiter (`dailyCap`
 * points per 86,400 s) that is consumed without waiting and refuses when spent.
 *
 * There is no insurance (in-memory) limiter and no fallback. A limiter file that cannot be opened
 * refuses at creation, and a store error while taking a slot refuses the request, both naming the
 * file: a request is never sent outside the shared limit.
 */
import { Database, SQLiteError } from "bun:sqlite"
import { mkdirSync } from "node:fs"
import { dirname } from "node:path"
import { drizzle } from "drizzle-orm/bun-sqlite"
import { integer, sqliteTable, text } from "drizzle-orm/sqlite-core"
import pRetry from "p-retry"
import { RateLimiterDrizzle, RateLimiterQueue, RateLimiterRes } from "rate-limiter-flexible"
import type { SupplierName } from "../types.ts"
import type { SiteDefinition } from "./types.ts"

export interface SiteLimiters {
  /** Consumes one point of the site's daily budget (refusing at once, unsent, when it is spent),
   * then waits for the site's next interval slot. Call it immediately before each request sent. */
  take(site: SiteDefinition): Promise<void>
  close(): void
}

const BUSY_TIMEOUT_MS = 10_000
const WAL_SWITCH_RETRIES = 10
const DAY_SECONDS = 86_400
const DAILY_KEY = "budget"

/** The one table rate-limiter-flexible's Drizzle store reads and writes, as its documentation
 * sets it up: `expire` is a millisecond timestamp. Creating it is that store's setup, not policy. */
const TABLE = "rate_limiter_flexible"
const schema = sqliteTable(TABLE, {
  key: text("key").primaryKey(),
  points: integer("points").notNull(),
  expire: integer("expire", { mode: "timestamp_ms" }),
})
const CREATE_TABLE = `CREATE TABLE IF NOT EXISTS ${TABLE} (key TEXT PRIMARY KEY, points INTEGER NOT NULL, expire INTEGER)`

interface SiteLimiter {
  readonly interval: RateLimiterQueue
  readonly daily: RateLimiterDrizzle | null
  readonly dailyCap: number | null
}

function reason(error: unknown): string {
  return error instanceof Error ? error.message : String(error)
}

/** A zero interval is read by the engine as a window that never resets, so every slot after the
 * first would wait forever; a negative or non-finite one is no interval at all. A daily cap must be
 * a whole number of requests above zero, or null where the site publishes none. */
function checkLimits(site: SiteDefinition): void {
  if (!Number.isFinite(site.minIntervalMs) || site.minIntervalMs <= 0) {
    throw new Error(
      `${site.name}: minIntervalMs is ${site.minIntervalMs}; it must be greater than zero. The rate limiter reads a ` +
        "zero interval as a window that never resets, so it is refused rather than run; no request was sent.",
    )
  }
  if (site.dailyCap !== null && (!Number.isInteger(site.dailyCap) || site.dailyCap <= 0)) {
    throw new Error(
      `${site.name}: dailyCap is ${site.dailyCap}; it must be a whole number above zero, or null where the site ` +
        "publishes no daily cap. No request was sent.",
    )
  }
}

function freesIn(ms: number): string {
  const minutes = Math.ceil(ms / 60_000)
  return `${Math.floor(minutes / 60)} h ${minutes % 60} min`
}

export async function openSiteLimiters(file: string, sites: readonly SiteDefinition[]): Promise<SiteLimiters> {
  for (const site of sites) checkLimits(site)

  const refusal = (why: string): Error =>
    new Error(
      `supplier rate limiter ${file} could not be opened: ${why}. Delete or repair it; requests are never sent ` +
        "outside the shared rate limit.",
    )
  const storeFailure = (site: SupplierName, why: string): Error =>
    new Error(
      `supplier rate limiter ${file} failed while taking a ${site} slot: ${why}. Delete or repair it; the request ` +
        "was not sent, because requests are never sent outside the shared rate limit.",
    )

  let sqlite: Database
  try {
    mkdirSync(dirname(file), { recursive: true })
    sqlite = new Database(file, { create: true })
  } catch (error) {
    throw refusal(reason(error))
  }
  try {
    sqlite.exec(`PRAGMA busy_timeout = ${BUSY_TIMEOUT_MS}`)
    sqlite.exec(CREATE_TABLE)
    // Switching a file to WAL needs an exclusive lock, and when several processes open one new
    // file at once SQLite answers SQLITE_BUSY at once instead of waiting out the busy timeout
    // (the stress measurement is in docs/superpowers/plans/2026-12-28-shared-rate-limit-execution/).
    // p-retry waits that out; any other error, or a busy file that stays busy, still refuses.
    await pRetry(() => sqlite.exec("PRAGMA journal_mode = WAL"), {
      retries: WAL_SWITCH_RETRIES,
      minTimeout: 10,
      maxTimeout: 1_000,
      factor: 2,
      randomize: true,
      shouldRetry: ({ error }) => error instanceof SQLiteError && error.code === "SQLITE_BUSY",
    })
  } catch (error) {
    sqlite.close()
    throw refusal(reason(error))
  }
  const db = drizzle(sqlite)

  const limiters = new Map<SupplierName, SiteLimiter>()
  for (const site of sites) {
    const interval = new RateLimiterDrizzle({
      storeClient: db,
      schema,
      keyPrefix: `${site.name}:interval`,
      points: 1,
      duration: site.minIntervalMs / 1000,
      clearExpiredByTimeout: false,
    })
    const daily =
      site.dailyCap === null
        ? null
        : new RateLimiterDrizzle({
            storeClient: db,
            schema,
            keyPrefix: `${site.name}:daily`,
            points: site.dailyCap,
            duration: DAY_SECONDS,
            clearExpiredByTimeout: false,
          })
    limiters.set(site.name, { interval: new RateLimiterQueue(interval), daily, dailyCap: site.dailyCap })
  }

  return {
    async take(site) {
      const limiter = limiters.get(site.name)
      if (limiter === undefined) {
        throw new Error(
          `${site.name}: no rate limiter was opened for this site, so the request was not sent. The layer opens one ` +
            "for every site in its configuration; a site added afterwards has none.",
        )
      }
      if (limiter.daily !== null) {
        const spent = await limiter.daily.consume(DAILY_KEY).then(
          () => undefined,
          (rejection: unknown) => {
            if (rejection instanceof RateLimiterRes) return rejection
            throw storeFailure(site.name, reason(rejection))
          },
        )
        if (spent !== undefined) {
          throw new Error(
            `${site.name}: the daily request budget of ${limiter.dailyCap} is spent; it frees in ${freesIn(spent.msBeforeNext)} ` +
              `(at ${new Date(Date.now() + spent.msBeforeNext).toISOString()}). The request was not sent. The budget is ` +
              `shared by every process through ${file}.`,
          )
        }
      }
      try {
        await limiter.interval.removeTokens(1)
      } catch (error) {
        throw storeFailure(site.name, reason(error))
      }
    },
    close() {
      sqlite.close()
    },
  }
}
