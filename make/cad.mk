# The repository's CAD environment (CadQuery / OpenCascade), pinned in cad.lock.
#
# `make cad` is a no-op once the environment under .tools/cad/ is built and its
# stamp agrees with cad.lock. All the work - venv, pip install, stamp - is
# tools/cad/acquire.ts; this file only names the entry point.

ifndef CAD_MK
CAD_MK := 1

CAD_REPO_ROOT := $(abspath $(dir $(lastword $(MAKEFILE_LIST)))..)

.PHONY: cad cad-models

cad:
	@bun "$(CAD_REPO_ROOT)/tools/cad/acquire.ts"

# Manufacturer 3D models, downloaded into .tools/cad-models/ and verified against
# the sha256 pinned in cad/models/vendor.json. Needs network access once. The models
# built from datasheets (tools/cad/generated-parts.ts) are regenerated into
# cad/models/generated/ and committed.
cad-models: cad
	@bun "$(CAD_REPO_ROOT)/tools/cad/vendor.ts" --all
	@bun "$(CAD_REPO_ROOT)/tools/cad/generated.ts" --all
	@bun "$(CAD_REPO_ROOT)/tools/cad/simple.ts" --all

# The SoundSketch fit model for one part set, end to end: assembly STEP, fit report, proposed
# drill template, one-solid STEP for Onshape, renders. PARTS names
# docs/soundsketch/enclosure/parts-$(PARTS).json; there is no default set. PUBLISH=1 also writes
# the committed copies of the report and the proposed template. See docs/cad.md.
.PHONY: soundsketch-enclosure
soundsketch-enclosure: cad
	@if [ -z "$(PARTS)" ]; then echo "make soundsketch-enclosure needs PARTS=<set>, naming docs/soundsketch/enclosure/parts-<set>.json (e.g. PARTS=digikey); there is no default part set" >&2; exit 2; fi
	@bun "$(CAD_REPO_ROOT)/tools/soundsketch/enclosure.ts" $(PARTS) $(if $(PUBLISH),--publish)

endif
