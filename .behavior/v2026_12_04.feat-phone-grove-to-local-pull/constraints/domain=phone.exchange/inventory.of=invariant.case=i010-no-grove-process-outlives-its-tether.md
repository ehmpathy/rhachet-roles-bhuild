# i010 — no grove process outlives its tether

## .statement

the grove reader of a tether exists only while the tether is open, and is gone within 30 seconds of the tether's end, however the tether ends.

## .cases

| case | what is true |
|---|---|
| baseline | the laptop hangs up: the grove reader ends |
| boundary | the laptop vanishes with no goodbye (sleep, wifi): the grove reader ends within 30s |
| boundary | the grove is pruned from the laptop's forest: its tether closes, and the grove reader ends |

## .why

a grove reader that lingers is a daemon no one launched or owns: it eats the grove's processes and memory, one per dropped tether, forever.

## .governs

- the grove reader of a tether
