# F21 — the pulse renders whenever the page of the newest version is absent

- **fork**: render only when the version moved in this pulse, or whenever the newest version has no page
- **taken**: whenever the page is absent. a render that failed once is retried by the next pulse, and
  the render writes one page the same way each time
- **rework**: clean — one condition
- **where**: `src/domain.roles/shepherd/skills/roadmap.pulse.sh`
- **verdict**: answered by its case (`roadmap.pulse` `[case7]`). under the other choice, a failed render
  would leave that version with no page until some task moved
