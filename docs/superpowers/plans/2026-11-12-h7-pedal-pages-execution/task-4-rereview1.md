Task 4 re-review, fix round 1 (3b37ba6..9f95549)

### Finding Verdicts

1. **Docstrings in shared tools describe the h7-module as their subject** - ADDRESSED. root_erc.py:1-3 now reads "a board's ROOT ERC ... First written for the h7-module's root". root_flag_refs.py:1 reads "a board ROOT's PWR_FLAGs". root_tamper.py:1-2 reads "a board's root controls". render.sh:14 reads "(13 for the h7-module's root)". The other shared docstrings (hierarchy_flag_probe.py, flag_probe.py, counts.py, erc_counts.py, label_tamper.py, page.py's port-label comment) were also given "the h7-module's" qualifiers. The history clauses are kept.
2. **A module ruling is applied by the shared root check** - ADDRESSED. verify-root.sh step 6 now cites the C3 convention ("every C3 root is drawn on US Letter, TOOLING.md design change C3, Multi-page drawing") and names CR-MODULE-ROOT-FITS-LETTER only as where the rule was first ruled. root_tamper.py's move-sheet note was changed the same way.
3. **page.py hard-codes `rev: "A"` and `comment1`** - ADDRESSED. page.py op_list now takes a `title_block` module and reads DATE, REV and COMMENT1 from it, refusing any that is missing or empty and naming it (page.py:840-850, 889-890). title_block.py holds REV = "A" and COMMENT1 = "generated - do not edit", so the module's bytes do not change. The eleven 02-wire.py files now `import title_block` and pass it. port-label-control.sh P4 passes an inline object with all three values. REPLAY.md, RECORD.md and TOOLING.md wording is updated. The report's replay lists the same sha256 values as the baseline.
4. **The test covers each table loader but only one consuming tool** - ADDRESSED. tests/draught/pages-tables.test.ts:1081-1087 adds the CLI case `erc-allowances.ts <dir-without-table> <out>`. It asserts a non-zero exit, the named file path and "It is not defaulted".
5. **flag-check.ts repeats the block lookup** - ADDRESSED. flag-check.ts:718 and :736 now use `blockOf(board, block)` and the inline `find` and its less informative message are gone.
6. **The report cites the wrong commit (07f43ea) for the test re-run** - ADDRESSED. The report line now says 07f43ea is an older commit that added that test, not part of this task, and the fix-round section repeats the correction.

### New Breakage in the Fix Diff

None. I checked the following:
- All eleven 02-wire.py files change identically, as an import swap and the call argument.
- `getattr(title_block, name, None)` has no typing issue in the .py files.
- The new test has no `any` and no cast.
- The report shows the verification run: replay.sh exits 0 with every sha256 matching the baseline, verify-root.sh exits 0, erc-control.sh exits 0, typecheck is clean, and the 79 pass / 1 fail result is the pre-existing temp-scratch failure on comparator-controls.

### Out-of-Scope Observations

- title_block.py says "The power page's `power/02-wire.py` writes the same three in its own op-list." That file is not in this diff, so I did not confirm it from here. The replay's identical power sha256 suggests it holds.

### Verdict

**Fix round:** All findings addressed, no new Critical/Important breakage.
