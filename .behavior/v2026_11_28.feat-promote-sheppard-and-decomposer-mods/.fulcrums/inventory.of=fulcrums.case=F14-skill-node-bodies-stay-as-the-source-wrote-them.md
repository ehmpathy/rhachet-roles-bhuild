# F14 — the skills' node bodies stay as the source wrote them

- **fork**: split the inline node body of each shipped skill into named operations now, or promote the
  bodies and split later
- **taken**: half of each. the rules (what moved, what is stale, what alarms, what a task owes) are
  named functions in a `.js` beside each skill, with unit cases. the inline body that joins them stays
- **why not the rest now**: what is left reads files, spawns children, and prints. its cases run it
  whole, so a split would change its shape and prove no more
- **rework**: clean — the bodies move into `src/domain.operations/` behind the same cli
- **confidence**: 80%; an inline body is a weaker home than a module, as the reviewer said
- **where**: `src/domain.roles/shepherd/skills/roadmap.*.{sh,js}`
- **verdict**: half taken. the reviewer (5.1 peer r3) was right of the rules; the rest is a dream
  (`v2026_12_02.refactor.skill-node-bodies-into-operations`)
