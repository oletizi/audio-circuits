# The h7 Seed stack panel drawing (plan 3 Task 6). Every output is regenerated from the approved arrangement; the template
# test (integration/circuits/h7-seed-stack-panel-template.test.ts) re-exports them and compares by content.
ROOT := ../../..
BOARD := h7-seed-stack-panel.kicad_pcb
PDF := h7-seed-stack-panel-template.pdf
DXF := h7-seed-stack-panel.dxf

.PHONY: all panel-board panel-template panel-dxf panel-render
all: panel-board panel-template panel-dxf panel-render

panel-board:
	bun $(ROOT)/tools/stack/panel-board.ts > $(BOARD).tmp && mv $(BOARD).tmp $(BOARD)

panel-template: panel-board
	bun $(ROOT)/tools/stack/panel-export.ts pdf $(BOARD) $(PDF)

panel-dxf: panel-board
	bun $(ROOT)/tools/stack/panel-export.ts dxf $(BOARD) $(DXF)

panel-render: panel-template
	pdftocairo -png -r 150 -singlefile $(PDF) renders/panel
