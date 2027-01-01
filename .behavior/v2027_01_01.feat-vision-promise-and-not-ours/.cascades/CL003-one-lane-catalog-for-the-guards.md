---
from: enroll-impl-arch-defects/i002/nitpick.1
repo: ehmpathy/rhachet-roles-bhuild
task: null
hazardous: no
pointless: no
bothersome: no
---
# what is owed

the run strings of the `arch-hazards-maintenance` lane (about 900 characters) are pasted into five guards, and the expansion lane and judge into two or three each. one lane catalog that `init` expands would remove the drift risk.

where: `src/domain.operations/behavior/init/templates/*.guard*`.

why not here: the wish asks for two rules and their lane; a catalog and an expander change how every guard of the package is built, and pasted lanes are the extant way. `[case7]` and the lane pins of `templates.promise` catch the drift of this change's lanes until then.

the shape of the repair: a lane catalog file of slug, run string, and paths; `init` expands each lane of a guard from it; the pins read the catalog.
