# S34 — a role's config sits under its repo and role

## .said

> how about .agent/.config/repo=bhuild/role=shepherd/roadmap.brand.json

## .settled

- a consumer's config for a role sits at `.agent/.config/repo=$repo/role=$role/`
- the brand file is the shepherd's

## .landed

| where | what |
|---|---|
| `src/domain.roles/shepherd/skills/roadmap.render.sh` | reads the brand from that path |
| `src/domain.roles/shepherd/briefs/howto.render-a-roadmap.md` | the example names it |
| fulcrum F38 | the call |
