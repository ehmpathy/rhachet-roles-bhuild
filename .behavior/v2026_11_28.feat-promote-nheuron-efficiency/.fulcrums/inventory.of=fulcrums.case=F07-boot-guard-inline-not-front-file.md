# F07 — the boot guard goes inside the stock hook, not a `.fast.sh` front beside it

- **the fork**: (a) add `sessionstart.boot-behavior.fast.sh` beside the stock hook, `exec` it on any flag, `mech.yml` `replaces: boot-behavior` — as #735 and #749 spec · (b) put the three guard lines at the top of `sessionstart.boot-behavior.sh`, ahead of its `node -e` line; `mech.yml` names that hook, no `replaces:`
- **taken**: (b). the front's fast path is three lines (pioneer `:22-24`); the rest of its 42 lines find and `exec` the stock hook, guard against it absent, and offer an env seam for the suite. all of that exists because a mod cannot edit an installed package. in-package the stock hook is ours: one file, the same one process and zero forks on the unbound path, the same node path on any flag, and no absent-stock cell to design or test. #735 §6 invites the mechanism review
- **cost**: the issue text names `.fast.sh` and `replaces:`; the pr body says why they differ. nheuron's cleanup ("diff each mod file against the released file") finds no `.fast.sh` in the release — its mod is deleted whole once the release lands, which that cleanup already does
- **rework**: clean — move the three lines into a new file and add the `exec`, if the commander wants the two-file shape
- **confidence**: 70% — the behavior is identical; the doubt is whether #858's renderer expects a `replaces:` line from a role's own `mech.yml`
- **where**: items 32, 33
- **verdict**: —
