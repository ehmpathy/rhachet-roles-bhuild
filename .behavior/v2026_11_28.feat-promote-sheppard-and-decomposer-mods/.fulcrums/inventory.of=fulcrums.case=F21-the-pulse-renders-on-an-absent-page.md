# F21 — the pulse renders whenever the page of the newest version is absent

- **fork**: render only when the version moved in this pulse, or whenever the newest version has no page
- **taken**: whenever the page is absent. a render that failed once is retried by the next pulse, and
  the render is an idempotent write of one page, so no branch guards it
- **rework**: clean — one condition in `roadmap.progress.pulse.sh`
- **confidence**: 88%; two reviewers named the silent skip, and the case 7 test clamps it
- **where**: `src/domain.roles/shepherd/skills/roadmap.progress.pulse.sh`
- **verdict**: open
