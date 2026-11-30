Task 6 re-review, fix round 1 (2511ae1..6c45fef)

### Finding Verdicts

- **Important 1: open choices lacked a controller ruling** — ADDRESSED. CR-PEDAL-POWER-READINGS (decisions.md:2140ff) is labelled "Controller ruling (the owner may override)" (:2142) and has a "Costs if wrong" bullet. It covers R_VDIS order (:2145), both GND-source readings (:2146-2147), C_PEN (:2148), U_PRAIL "copied" scope (:2149), the bootstrap order and C_SS end (:2150), U_PFINV gates (:2151) and U_LDO pin 3 (:2152). Each module comment and part provenance (modsw.ts, prail.ts, pf.ts, ldo-vmid.ts) cites the ruling id. Each test expectation cites the ruling line. I confirmed the cited lines 2145-2152 on disk.
- **Minor 1: prail cited module/power.ts as a source** — ADDRESSED. prail.ts now cites the pinned pedals SCHEMATIC-CHECKLIST.md#L110 and VERIFICATION.md#L739 at 5b926d0. The prail test cites decisions.md:2150. A grep finds no remaining `module/power.ts` reference in pedal/ or the pedal tests.
- **Minor 3: data-sheet GND ends not checkable** — ADDRESSED. CR-PEDAL-POWER-DATASHEET-ENDS (decisions.md:2158ff) is labelled "Controller ruling (the owner may override)" (:2160) and has a cost-if-wrong line. Quotes are at :2163-2166, each naming document, revision (SBVS050N August 2026; SBVS121E May 2015), page and URL. The pf and ldo_vmid tests cite those lines. The revision is stated once per document, not on every line (:2164 and :2166 inherit it from :2163 and :2165).
- **FB_IN ruling: 3 uH cited to power.md:295, drawn value the 600 ohm rating, CR-PEDAL-FB-IN amended** — ADDRESSED. pedal-rulings.ts carries `modelHenries: 3e-6` and entry.ts uses it. The 0.955 uH computation (`ferriteHenries`) is deleted. The entry test expects 3e-6 and cites power.md:295 and decisions.md:1914. The CR-PEDAL-FB-IN bullet at decisions.md:1914 states 3 uH, power.md:295, the drawn rating (Murata JENF243A_0091C-01 p. 1) and that it replaces 0.955 uH. Its cost-if-wrong is extended.

### New Breakage in the Fix Diff

- Minor: the U_LDO pin 3 bullet quotes "TI SBVS121E p. 4" (decisions.md:2152) with no revision. The revision (May 2015) is given only in the other entry at :2165. Add "(revised May 2015)" to :2152.
- Minor: the FB_IN amendment is a bullet inside CR-PEDAL-FB-IN, not a new entry. It is marked "amended by the controller" and the entry already carries the label. This is acceptable.
- No Critical or Important breakage. The line renumbering of the test cites (1948-1952 to 1949-1953, 2126 to 2127) is consistent with the added bullet. The report shows `bun test tests/circuits/h7-pedal` at 94 pass and `tests/circuits/h7-module` at 145 pass. I did not re-run them.

### Out-of-Scope Observations

- SBVS050N is cited as "revised August 2026" (TPS3808). That date is later than any revision I can check, and it is the implementer's fetch result. Whoever opens the PDF should confirm it.

### Verdict

**Fix round:** All findings addressed, no new Critical/Important breakage. One Minor: the revision is missing from decisions.md:2152.
