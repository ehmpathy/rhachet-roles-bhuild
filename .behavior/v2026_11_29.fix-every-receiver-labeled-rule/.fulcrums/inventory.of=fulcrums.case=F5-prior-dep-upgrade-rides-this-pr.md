# F5 — the prior dep upgrade rides this pr

- **the fork:** the worktree came with unstaged changes no stone asked for: `declapract-typescript-
  ehmpathy` 0.50.0 → 0.51.1 and its husky checks (`check.secrets.sh`, `check.timestamps.lock.sh`,
  a pre-commit that runs without husky's runner), plus dep bumps (`rhachet` 1.51.0 → 1.54.4,
  `rhachet-roles-bhrain` 0.43.1 → 0.45.0, `rhachet-roles-ehmpathy` 1.42.0 → 1.44.1). (a) keep them in
  this pr · (b) split them into their own pr
- **taken:** (a). they are routine upgrade output (the same husky files rhachet#735 carries), and the
  `rhachet` bump is on the path this route must take anyway (`rule.require.git-release-confidence`:
  routine bumps ride along)
- **rework:** clean — the files are disjoint from the route's own diff; a split is one commit moved
- **confidence:** 80%. low part: i did not author them and have not run the new hooks yet
- **where:** the worktree, from the start of the route
- **verdict:** awaits the vision review
