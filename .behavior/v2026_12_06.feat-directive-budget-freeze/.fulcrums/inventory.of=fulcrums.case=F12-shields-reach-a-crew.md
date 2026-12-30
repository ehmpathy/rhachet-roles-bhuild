# F12 — how a shield reaches a crew

- **fork:** the sweep shields crews, yet the prioritizer keys entries by goal uri. options: route
  every shield through the crew's directive (so one watched crew shields its whole directive) · key
  👀 on the tree in a new table · resolve each crew to its own entry through `ref_tree`
- **taken:** resolve each crew to its own entry. an entry names at most one tree, and its slug's
  leaf matches that tree (`prioritizer/skills/work/ecowork.db.assert.mjs:223-239`, `assertTreeGrain`),
  so `ref_tree` is a 1:1 link from tree to entry. on that entry:
  - ⚡ urgent = its urg is `1h` and it is not done (derived, as today's render)
  - 🔥 fire = it is bound to an open `init.fire` route (F11)
  - 👀 eyes = an episode on it (who, since), set by `eco.priority set --slug <slug> --eyes on|off`,
    the shape `goal_sponsorship` already uses for ⭐
  - a crew whose tree no entry names has no flag shield; only turn in flight can keep it. `--eyes on`
    for such a crew is refused with the fix: name the tree on an entry first (`--ref-tree <tree>`)
- **why not the directive:** a directive spans many crews, so 👀 or ⚡ there would shield every crew
  of it and void the budget. the per-tree entry is the grain a human watches
- **the "kept only while shown live" bound on 👀** is a laptop fact the grove cannot see. this build
  stores the episode and its `since`; the decay that lifts it when the crew leaves the human's screen
  is caught as a dream, not built
- **rework:** clean. one reader, `getShieldsForTree`, behind the sweep's shield read
- **confidence:** 75%. grounded in the extant tree grain; the 👀 decay is the open part
- **where:** prioritizer `eco.priority set|get`; supervisor sweep's shield read; case 2, case 14
- **verdict:** best-guessed; awaits the wisher
