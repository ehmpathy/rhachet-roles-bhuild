# F14 — the skills' node bodies stay as the source wrote them

- **fork**: split the inline node body of each shipped skill (`roadmap.progress.{pull,pulse,check}`,
  `roadmap.render`) into named transformers now, or promote the bodies as the source tested
  them and catch the split as a follow-up
- **taken**: promote them as written. the wish binds each rule to keep its sense, and each body is
  clamped today by its own self-test and its integration test. a split into modules re-opens that
  clamp across four skills in a change whose point is to promote
- **rework**: clean — each body splits into `src/domain.operations/` modules behind the same CLI, the
  tests unchanged; the skills become thin dispatchers (`portable-skills-pattern`)
- **confidence**: 70%; the reviewers' point is true of a pure orchestrator, and a heredoc is a
  weaker home than a module
- **where**: `src/domain.roles/shepherd/skills/roadmap.progress.{pull,pulse,check}.sh`,
  `src/domain.roles/shepherd/skills/roadmap.render.sh`
- **verdict**: open; caught as a dream (`v2026_12_02.refactor.skill-node-bodies-into-operations`)
