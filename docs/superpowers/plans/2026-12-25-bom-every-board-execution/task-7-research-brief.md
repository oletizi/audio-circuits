# Task 7 research brief (shared by every research batch)

You are the `part-researcher` (follow `.claude/agents/part-researcher.md` and `docs/parts/sourcing-notes.md` exactly),
working on the h7 Seed stack's six module boards: boards/h7-seed-stack-{power,seed,io,audio-in,audio-out,bypass}.
The owner will hand-fit one stack and order from Digi-Key or Mouser using upload files the tool generates.

## Departures from the agent file for this task (controller rulings; they win where they differ)

1. **Write catalog entries only.** Write `parts/<id>.json` for your batch. Do NOT edit any `bom.json`: other batches
   run at the same time and would collide. Instead write your line-to-part mapping to your batch's mapping file (path
   in your dispatch) as JSON keyed by the model's part number: `{ "parts": { "<model mpn>": "<catalog id>" },
   "extras": { "<catalog id>": "<why it fits>" } }`. The integration step turns these into line keys. To see a
   line's full requirement (footprint, minimum volts or watts, physical), run `make -C boards/h7-seed-stack-<board>
   bom` for any board except io and read its report; the io board currently refuses on one held-back resistor, so for
   io-only parts read the requirement from the circuit (tools/bom/line-input.ts derives it) and the io lines listed in
   your dispatch.
2. **Do not commit.** The integration step commits every entry with the bom.json changes. Do not run `git add`,
   `git commit`, `git stash` or anything that changes the index or HEAD.
3. **The model's order code is the part.** Each line's key carries the model's `part.mpn`. Research THAT part: confirm
   it with `bun run parts lookup <mpn>`, record its Digi-Key and Mouser sources (cut tape or bulk packaging for hobby
   quantities), and write evidence for every spec the line's fit needs (`tools/bom/fit.ts`). Reuse an existing
   `parts/` entry only when its `mpn` is the model's part number exactly (or the same part in a different packaging
   suffix, said in `why`). Choose a substitute only when neither site sells the model's part; then say so plainly in
   `why` and in your report.
4. **Both suppliers where possible.** Record a source at each of Digi-Key and Mouser that sells the part, each with
   its `sku`, so the owner can order from one site. If one site lacks it, say so in your report.
5. **`stock`**: true for resistors, ceramic capacitors, small diodes (1N4148, BAT43), pin headers and similar cheap
   commodity parts the owner will reuse (he asked for 100 of the small cheap parts); false for ICs, op-amps,
   regulators, relays, trimmers, electrolytics over a few cents, and sockets unless their price makes them commodity.
6. **Ids** follow the existing pattern (e.g. `resistor-1k-metal-film-0207`, `ceramic-100nf-50v-x7r-radial-2.5mm`).
   If an id you need already exists for a DIFFERENT part, make a distinct id (add the series or mpn) and never
   overwrite an existing file.
7. **Check your work** by running `make -C boards/h7-seed-stack-<board> bom` is NOT possible for your lines yet (no
   bom.json change); instead check each entry parses (`bun -e` with `parseCatalogEntry` from tools/bom/catalog.ts, or
   `loadCatalog('parts')`) and fits its line by reading tools/bom/fit.ts field by field. The integration step runs the
   real check and will send misfits back.
8. Credentials: `bun run parts` reads them; never print, log or copy a key or the files under ~/.config.
9. No `#` inside Bash heredocs or multi-line quoted arguments; no sed writes; no memory files; nothing added to
   docs/known-gaps.md. Do not dispatch subagents.

## Report

Write a report with the Write tool to your batch's report path: per line, the catalog id, reused or new, the
Digi-Key and Mouser SKUs and first price break, any spec you could not confirm, any substitute and why. Reply in under
10 lines: lines done, lines not done and why, the mapping and report paths.
