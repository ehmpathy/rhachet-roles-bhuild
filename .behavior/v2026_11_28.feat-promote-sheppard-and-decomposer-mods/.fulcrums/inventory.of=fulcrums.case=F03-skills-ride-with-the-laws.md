# F03 — the skills ride with the laws

- **fork**: ship briefs only (the "general laws"), or ship the three skills the briefs cite
  (`roadmap.progress.check`, `roadmap.progress.pull`, `roadmap.render`)
- **taken**: ship them. the rules name the check as computed, never eyeballed, and cite each skill by
  name; a law that cites an absent tool is a broken pointer, and a strip of the citations would
  change the rules' sense. each skill carries its own clamp cases (`--self-test`); an integration
  test per skill runs them
- **rework**: clean — delete the skill files and their tests, and cut the citations
- **confidence**: 65%; "general laws" can read as briefs only, and the skills sit outside bhuild's
  `node -e import()` dispatch pattern
- **where**: `src/domain.roles/shepherd/skills/`, `src/domain.roles/shepherd/skills/roadmap.*`
- **verdict**: ship them, ruled by the wisher (S4): every mod comes in, skills with briefs
