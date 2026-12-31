# S21 — the shepherd's skills take `get` and `set`

## .said

> whats roadmap.pulse vs roadmap.progress.check? and why isnt it roadmap.get|set? e.g., roadmap.progress set --from xyz

> --self-test seems like an antipattern

> roadmap.progress vs roadmap.momentum ?

## .settled

- one noun, two verbs: `roadmap.progress.set --from <source>` and `roadmap.progress.get`
- a skill carries no test of itself; jest runs each case
- `momentum` was asked, not ruled

## .landed

| where | what |
|---|---|
| F28 | the two verbs, and why `pulse` stays its own skill |
| `src/domain.roles/shepherd/skills/roadmap.progress.{get,set}.*` | the names |
| `src/domain.roles/shepherd/.test/assets/` | the cases, out of the package |
| `term=roadmap.pulse._.choice.reason.md` | the open `momentum` question |
