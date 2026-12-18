# SoundSketch (GuitarML, MIT), pinned in soundsketch.pin to our fork.
# `make soundsketch` clones or updates .tools/soundsketch (gitignored) to the
# pinned commit; tools/soundsketch/acquire.ts does the work and refuses rather
# than overwrite uncommitted changes there.

ifndef SOUNDSKETCH_MK
SOUNDSKETCH_MK := 1

SOUNDSKETCH_ROOT := $(abspath $(dir $(lastword $(MAKEFILE_LIST)))..)

.PHONY: soundsketch
soundsketch:
	@bun "$(SOUNDSKETCH_ROOT)/tools/soundsketch/acquire.ts"

endif
