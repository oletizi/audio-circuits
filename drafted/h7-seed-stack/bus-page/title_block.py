"""The bus page's title-block data, which `draughting/pages/page.py`'s op-list 02 writes (`Wiring.op_list`).

The bus page is drawn once for all seven h7 Seed stack boards (plan 2 Task 3), and the seven sheets must differ only
in their title, so the date, revision and first comment are the page's and live here, beside its layout, rather than
in each board's `repair/tools/title_block.py`. Each value is a literal, never computed, so a replay writes the same
bytes.

- DATE: the date the bus page was last drawn: plan 2 Task 3 drew it on 2026-12-13, and it was redrawn for the split
  header (G360, J38 2 x 14 and J39 2 x 32) on 2026-12-17.
- REV: the page's revision: A for the 2 x 20 + 2 x 19 header, B for the split header.
- COMMENT1: the first comment line, saying the page is generated (the bench's wording).
"""

DATE = "2026-12-17"
REV = "B"
COMMENT1 = "generated - do not edit"
