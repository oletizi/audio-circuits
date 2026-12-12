"""The h7-seed-bench's title-block data, the board data `draughting/pages/page.py`'s op-list 02 writes.

`page.py` (`Wiring.op_list`) is shared by every board's pages, so what each page's title block
carries besides its title is the board's and lives here. Each value is a literal, never computed,
so a replay writes the committed bytes. Copied from the box version's (h7 Seed bench plan, Task 5).

- DATE: the date the bench's pages were drawn (h7 Seed bench plan, Task 5).
- REV: the pages' revision.
- COMMENT1: the first comment line, saying the page is generated (the module's and pedal's wording).
"""

DATE = "2026-12-07"
REV = "A"
COMMENT1 = "generated - do not edit"
