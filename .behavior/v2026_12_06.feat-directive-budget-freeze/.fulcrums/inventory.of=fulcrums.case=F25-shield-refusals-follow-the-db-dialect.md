# F25 — shield refusals follow the db layer's shared dialect

- fork: should the new shield refusals (eyes needs a human, a tree is owed) read in their own words, or in the db layer's shared refusal dialect, which the sponsor refusal already uses?
- taken: the shared dialect. one header shape and one `fix:` shape per refusal across `eco.priority`.
- why: a caller who meets the sponsor refusal already reads this shape; a second dialect would split one surface in two.
- rework: clean. a change of words is a find-and-replace plus a resnap.
- confidence: 70%. r6 blocker.8 read the sponsor refusal as the odd one out.
- where: `src/domain.roles/prioritizer/skills/work/ecowork.db.verbs.mjs`
- verdict: open. awaits a wisher decision.
