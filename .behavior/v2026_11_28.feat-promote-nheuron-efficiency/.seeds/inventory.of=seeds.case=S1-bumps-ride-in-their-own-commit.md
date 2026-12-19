# seed S1 — the dependency bumps ride along, in their own commit

## .said

declined your package.json revert. the rhachet bumps already in the tree are routine role and rhachet bumps: they ride along. commit them in their own chore(deps) commit, then your rsync change in its own commit. never revert a version line to stage around it.

## .settled

- the rhachet + role version bumps in package.json (and their lockfile) ship in this pr
- they land as one `chore(deps)` commit, apart from the feature work
- the `build:complete:dist` rsync line lands in its own commit
- a mixed file is split by a staged hunk, never by an edit that reverts a line on disk

## .landed

| where | what |
|---|---|
| git history | `chore(deps)` commit, then the rsync commit |
