---
rework: clean
revoke: two-way
---
# F001: headers drop the lead dot

- **the fork**: `## .what we gain`, as issue #871 writes it, or `## what we gain`, bare
- **taken**: bare. every header in `templates/1.vision.stone` is bare (`## promise`, `## the outcome world`), and the dot form is how briefs name sections (`## .what`), not how yields do
- **rework, clean**: a rename across two templates, two guards, and two rules, before any of them ship
- **revoke, two-way**: a header in a template can be renamed in a later release; old visions stay readable
- **confidence, 88%**: the issue's author may have meant the dot as the brief convention on purpose
- **where**: `1.vision.yield.md`, section `what this builds`
- **verdict**: null
