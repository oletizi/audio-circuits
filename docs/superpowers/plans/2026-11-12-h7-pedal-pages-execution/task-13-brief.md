### Task 13: Records

- [ ] `RECORD.md` lists every ruling the pedal pages rest on, linked to `decisions.md`, with the measurement set before and after each repair.
- [ ] After the owner's verdicts, the controller sends the rulings summary as a separate message.
- [ ] Commit the inventory to `docs/superpowers/plans/2026-11-12-h7-pedal-pages-inventory.md`, if it is not already committed with this plan. Commit the execution record to `docs/superpowers/plans/2026-11-12-h7-pedal-pages-execution/`.
- [ ] Commit and push.

## Risks the owner should know about

- **Data sheets not in the repository.** Five pedal parts have no matching stock symbol (OPA1688, TPS7A49, TPS7A24, AOD4185, PESD12VL1BA), and their data sheets are not in the repository. If one cannot be fetched, that part stays undrawn and its page says so, rather than being drawn from memory.
- **MIDI.** The documents disagree about MIDI. An owner decision makes it an unpopulated 4-pin header, while the MIDI OUT circuit drives the pins of a jack no document names. The plan draws what the sources name and leaves the rest visibly undrawn. The page that shows the gap is where the owner can rule.
- **The contract freeze may not complete in this plan.** Three of its rows need ST documents or LCSC data from outside the repository, and one needs the owner's answer to a report.
- **Page count and repair cost.** Nineteen block pages and a root, at up to about 28 symbols each. The module's largest repaired pages were of that size.
