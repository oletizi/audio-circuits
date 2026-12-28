Task 2 report: supplier status from live responses

Status: DONE_WITH_CONCERNS. Commit e3462737 on feature/digital-pedal-platform, pushed.

1. Live capture (Step 1)

`bun run parts capture <mpn> --supplier mouser|digikey --out <path>` (tools/suppliers/capture.ts,
wired in tools/cli/parts.ts). It runs the real client's `lookup` through a recording fetch, drops the
Digi-Key token exchange entirely, records each request only as its path (no host, no query string, so
no Mouser `apiKey=`), passes every body through `redactSecrets` with the client id, secret, apiKey and
the issued token as secrets, and before writing checks the whole file again for every secret and for
`apiKey=`; a hit throws and writes nothing. Network and credentials worked; no BLOCKED.

Captured 2026-12-27 and committed (tests/suppliers/fixtures/status/, 13 files): Digi-Key TLC2272ACP,
TL074CDBR, LM358FVM-GTR, RTE1600N44, TL074CDRG4; Mouser TLC2272ACP, MFR-25FBF52-1M5, LM358ST,
TL074ACD, STM32H745XIH6, MKS4-1/63/10P10, K17, CMF555K0000FHEA. Not committed: MFR-25FBF52-10K on
both sites (redundant), Mouser TL074 (207 KB, 33 listings; TL074ACD covers its Obsolete case).
Extra strings were surveyed with keyword searches (scratch script, status fields only printed).

Confirmed field names and exact strings:

Digi-Key (per product; all variations of a product share it):
- `ProductStatus: { Id, Status }`. Seen: "Active" (0), "Obsolete" (1), "Discontinued at DigiKey" (2),
  "Last Time Buy" (4), "Not For New Designs" (7).
- `NormallyStocking: boolean`. Seen true and false with "Active" (TL074CDBR: Active, false); false for
  every Obsolete / Discontinued product seen.
- Present, not read: `Discontinued`, `EndOfLife` (true on the Last Time Buy part), `BackOrderNotAllowed`,
  `Ncnr`, `ManufacturerLeadWeeks`.

Mouser (per listing):
- `LifecycleStatus`: null, "NRND", "End of Life", "Obsolete", "Factory Special Order", "New Product",
  "New At Mouser". `LifecycleDefinition` (null) also present.
- `Availability`: "<n> In Stock", "<n> On Order", "None", or absent altogether (Obsolete listing not
  sold in region; some "New At Mouser" listings).
- Present, not read: `AvailabilityInStock` (numeric string or null), `AvailabilityOnOrder` (dated
  quantities), `FactoryStock`, `LeadTime` ("70 Days", "0 Days" on EOL/obsolete), `InfoMessages`
  ("Mouser does not presently sell this product in your region."), `SuggestedReplacement`.
- Null lifecycle IS what Mouser sends for an active stocked part (MFR-25FBF52-10K, TLC2272ACP), but it
  is ALSO sent for out-of-stock listings that Digi-Key calls Discontinued (TL072ACDRE4, "None"). So the
  mapping is null -> active only beside "<n> In Stock".
- No response carried "Non-Stocked" anywhere (grep of all captures; 30+ keyword searches).

These are written in the header comment of tools/suppliers/status-map.ts.

Mapping as implemented:
- mapDigikeyStatus: Active->active, Not For New Designs->nrnd, Last Time Buy->last-time-buy,
  Obsolete->obsolete, Discontinued at DigiKey->obsolete, other->unknown. NormallyStocking
  true->normally-stocked, false->non-stocked, absent->unknown. text e.g.
  "ProductStatus: Active; NormallyStocking: true".
- mapMouserStatus: stocking factory-order when lifecycle is "Factory Special Order", else
  normally-stocked for /^[0-9][0-9,]* In Stock$/, else unknown. Lifecycle null -> active if in stock
  else unknown; NRND->nrnd, End of Life->last-time-buy, Obsolete->obsolete, anything else (incl. Factory
  Special Order, New Product, New At Mouser) -> unknown. text e.g.
  "LifecycleStatus: NRND; Availability: 2533 In Stock", only the stated parts.
- Nothing stated -> unknown/unknown, text "".

2. TDD evidence

RED (`bun test tests/suppliers`, before status-map.ts and parser changes):
  error: Cannot find module '../../tools/suppliers/status-map.ts' (status-map.test.ts)
  (fail) writes the offer's status, with its seen date, into the source
  (fail) Digi-Key TLC2272ACP / TL074CDBR / LM358FVM-GTR / RTE1600N44 / TL074CDRG4 ...
  (fail) Mouser TLC2272ACP / MFR-25FBF52-1M5 / LM358ST / TL074ACD / STM32H745XIH6 / Factory Special
         Order / CMF555K0000FHEA
  94 pass, 14 fail
(capture.test.ts was RED earlier on its own: "Cannot find module '../../tools/suppliers/capture.ts'".)

GREEN:
  bun test tests/suppliers tests/bom -> 474 pass, 0 fail (35 files)
  bun test tests/cli tests/suppliers tests/bom -> 615 pass, 0 fail
  bun run typecheck -> tsc --noEmit clean
  Both freeze guards exit 0 (freeze1=0, freeze2=0).
  fixtures-no-credentials.test.ts ran (not skipped) on this machine: 3 pass.

3. Files changed

Created: tools/suppliers/status-map.ts, tools/suppliers/capture.ts,
tests/suppliers/status-map.test.ts, tests/suppliers/status-parsers.test.ts (fixture replays, in their
own file because mouser.test.ts was already 460 lines), tests/suppliers/capture.test.ts,
tests/suppliers/fixtures-no-credentials.test.ts, tests/suppliers/fixtures/status/*.json (13).
Modified: tools/suppliers/types.ts (SupplierOffer.status), digikey-parse.ts, mouser.ts, source.ts,
refresh.ts, tools/cli/parts.ts (capture verb + usage), tests/suppliers/{digikey,mouser,source,refresh}
.test.ts, refresh-fixtures.ts, tests/cli/parts.test.ts, tests/cli/parts-test-helpers.ts (fake Mouser
listing now states LifecycleStatus null and Availability).

4. Self-review

- Credentials: read only through credentials.ts (capture.ts and the absence test call its readers);
  no key file opened by any other tool; the absence test compares booleans and reports only
  "<fixture> holds the <label>". It also scans the older tests/fixtures/suppliers/ and checks for
  `apiKey=` and `Bearer <token>` with no key file needed. On a machine without key files the credential
  check is a visible skip, named as such, never a pass.
- Malformed present values refuse (Digi-Key ProductStatus not an object / Status not a string /
  NormallyStocking not boolean; Mouser LifecycleStatus or Availability not a string). Absent, null and
  (Mouser) "" are "not stated".
- No part names in tools/ (Goal 6): status-map.ts header cites the fixtures directory instead.
- tools/cli/parts.ts is 466 lines (was 461); capture logic lives in capture.ts.
- Captured fixtures carry live prices; each says so in its own `comment` field (not invented), which
  differs from the "prices are invented" rule for hand-written fixtures.

5. Concerns (for the controller)

a) Deviations from the brief's strings, following "the test follows the capture":
   - Digi-Key sends "Discontinued at DigiKey", not "Discontinued at Digi-Key". The captured string maps
     to obsolete; the hyphenated one is tested as unknown.
   - Mouser sends "NRND", not "Not Recommended for New Designs". "NRND" maps to nrnd; the long form is
     tested as unknown.
   - Mouser "Non-Stocked" was never seen in any API response. It is NOT mapped (tested as unknown).
     Both non-stocked and unknown never qualify, so selection is the same either way; only the label
     differs. Add the mapping if you want the brief's literal behaviour.
b) "New Product" and "New At Mouser" map to unknown (Review Focus 2), so a new part at Mouser never
   qualifies, even when in stock (seen: M7G0224N "New Product", in stock). This is a real cost; the
   owner may want "New Product"+in stock -> active.
c) "Factory Special Order" is mapped to stocking factory-order (lifecycle unknown), even with stock on
   hand (MKS4-1/63/10P10: 4763 In Stock). That is my reading, not in the brief; it cannot make a part
   qualify.
d) Mouser out of stock ("None", "<n> On Order") gives stocking unknown and, with null lifecycle,
   lifecycle unknown. So a normally-stocked Mouser part that is temporarily out reads unknown. §6's
   live check would strike it anyway for lack of stock, but it no longer qualifies even as a candidate.
e) Task 1's parseSourceStatus refuses empty `text`, but the brief has unstated status as text "".
   offerToSource therefore refuses an offer whose status text is "" (new test), and refresh relies on
   its existing parseCatalogEntry check to refuse before writing. Consider whether Task 1 should allow
   empty text for unknown/unknown instead.
f) refresh leaves "no-price" and "not-listed" sources untouched, so their status is not updated (an
   obsolete listing losing its prices keeps its old status). Kept to the existing contract.
g) Digi-Key status is per product, so a Marketplace or Digi-Reel variation shares its product's status.

6. Fix report: the review's rulings (commit 6f326f91, pushed)

1) Empty text accepted. tools/bom/status.ts `parseSourceStatus` now requires `text` to be a
   string, which may be empty. The offerToSource refusal is removed.
   Tests: tests/bom/status.test.ts "accepts an empty text ..." and "still refuses a text that is not
   a string"; tests/suppliers/source.test.ts "offerToSource accepts an offer whose site states no
   status, and the result parses as a catalog source"; tests/suppliers/refresh.test.ts "accepts an
   offer whose site states no status: unknown/unknown with empty text is written".
2) Refresh status for no-price and not-listed sources. A no-price source's status is rewritten from
   the offer, and its breaks and checked are kept. A not-listed source's status becomes
   {unknown, unknown, seen: today, text: ""}, and its breaks and checked are kept. To supply the date,
   `refreshCatalog` takes a new required `today: () => string` argument; the CLI passes `deps.today`,
   and all 14 test calls pass `REFRESH_TODAY` (tests/suppliers/refresh-fixtures.ts). The two
   existing "left untouched" tests were rewritten as the covering tests: "reports not-listed, keeps
   breaks and checked, and sets the status to unknown seen today" and "reports no-price, keeps breaks
   and checked, and rewrites the status from the offer".
3) Mouser "New Product" and "New At Mouser" beside "<n> In Stock" with n > 0 now map to active, and
   to unknown otherwise. Test: "Mouser New Product and New At Mouser beside stock are active ...",
   "Mouser New Product without stock is unknown".
4) "0 In Stock" is never normally-stocked; with a null lifecycle it gives unknown/unknown. Test: "Mouser
   0 In Stock is not normally-stocked: with a null lifecycle it is unknown/unknown".
5) Mouser Availability "Non-Stocked" now maps to non-stocked. Test: "Mouser Non-Stocked is
   non-stocked ...". "Not Recommended for New Designs" and "Discontinued at Digi-Key" stay unknown.
6) The status-map.ts header now says that Mouser states no stocking flag, so its normally-stocked is
   inferred from current stock (n > 0), and that Mouser's lifecycle active is inferred the same way.
   It contrasts this with Digi-Key's own NormallyStocking flag.

RED: `bun test tests/suppliers tests/bom` gave 473 pass, 8 fail (the eight new or rewritten tests above).
GREEN:
  bun test tests/suppliers tests/bom -> 481 pass, 0 fail, Ran 481 tests across 35 files
  bun test tests/cli -> 142 pass, 0 fail
  bun run typecheck -> tsc --noEmit clean
  freeze1=0, freeze2=0
