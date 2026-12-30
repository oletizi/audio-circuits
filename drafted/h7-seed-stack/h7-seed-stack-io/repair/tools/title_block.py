"""The h7-seed-stack-io board's title-block data for its io page, the board data `draughting/pages/page.py`'s op-list 02
writes. Copied from the bench's (`drafted/h7-seed-bench/h7-seed-bench/repair/tools/title_block.py`) with DATE changed
(h7 Seed stack plan 2, Task 7).

The io page is the bench's io page less J35, J36, J37 and J19 (plan 2 Task 7): its placement and wiring are the bench's
`layout.py` and `02-wire.py` with the four parts' placements and the wires that reached them removed and the regions
they ran through rewired, so the page's layout was changed on the date below; this is why DATE is not the bench's
2026-12-07, as it is on Task 4's block pages, which are the bench's pages with their title changed and nothing else. The
board's bus page takes its title block from the shared `drafted/h7-seed-stack/bus-page/title_block.py`, not from here.
Each value is a literal, never computed, so a replay writes the committed bytes.

- DATE: the date this page's layout was changed from the bench's (plan 2 Task 7).
- REV: the pages' revision.
- COMMENT1: the first comment line, saying the page is generated (the module's and pedal's wording).
"""

DATE = "2026-12-13"
REV = "A"
COMMENT1 = "generated - do not edit"
