# F29 — the uncommitted `.husky/check.lockfile.sh` edit is not this pr's

## .the fork

the failhide lane reads the worktree against main, so it sees an uncommitted edit to
`.husky/check.lockfile.sh` (an end-of-file newline) and re-raises the extant failhide in that file.

- **a.** repair the hook's failhide here
- **b.** revert the edit so the file drops out of the worktree diff
- **c.** leave both: the edit is not this pr's, and the hook is not this behavior's

## .taken — c

- `git diff --stat main...HEAD -- .husky` is empty: no commit on this branch touches `.husky/`. the
  pr the commander reviews does not contain the file
- the edit predates this route's work in the worktree, along with edits to the other `.husky/*`
  hooks, `package.json`, and `pnpm-lock.yaml`; each is unstaged on purpose and never committed
  here. a revert of another hand's edit is not this route's call
- the failhide in `changed()` is real and older than this branch; a repair belongs with the hook's
  owner, outside a phone behavior

## .rework — clean

a separate change to the hook, or a revert of the stray edit, at the owner's word.

## .confidence — 90%

## .where

- `.husky/check.lockfile.sh:5`

## .verdict

—
