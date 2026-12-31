# F17 — the pulse runs its children at the repo root

- **fork**: spawn the pulse's child skills at `process.cwd()`, or at the git root
- **taken**: the git root. `rule.forbid.cwd-override` aims at an override that moves work away from
  the user's root. the pulse is run from any depth of the repo, and its children read paths relative
  to the root (the data file, the render target), so the root is the user's root here
- **rework**: clean — pass absolute paths and drop the `cwd` option
- **confidence**: 80%
- **where**: `src/domain.roles/shepherd/skills/roadmap.progress.pulse.sh`
- **verdict**: open
