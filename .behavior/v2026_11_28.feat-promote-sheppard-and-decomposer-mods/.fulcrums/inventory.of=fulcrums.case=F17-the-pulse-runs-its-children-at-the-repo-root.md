# F17 — the pulse runs its children at the repo root

- **fork**: run the pulse's children at the caller's directory, or at the git root
- **taken**: the caller's directory. no shepherd skill passes `cwd`; each path a child needs is absolute
- **why**: `rule.forbid.cwd-override` allows no override in `src/`, and names no exception for a move
  to the root. the first guess read one into it. a relative `--clones` also lands where its caller
  meant only if the directory stays theirs
- **rework**: clean — one option
- **where**: `src/domain.roles/shepherd/skills/roadmap.pulse.sh`
- **verdict**: overturned. the reviewer was right (5.1 peer r1). the last override, on the review read
  through `gh api`, is gone
