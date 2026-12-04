# F11 — the husky edits in the worktree stay out of this pr

## .the fork

the worktree carries edits to `.husky/*`, `package.json`, `pnpm-lock.yaml`, `.gitattributes`, and the
`.claude` settings that were there before the phone work. a reviewer graded `.husky/check.lockfile.sh`
because it shows in the diff against main.

- A: leave them out of the pr, and flag them to the human
- B: fix the reviewer's point in them, and add them to the commit with the phone work

## .taken: A

- they are not the phone work, and a pr that mixes them hides what the phone change does
- a fix of a hook the human is mid-edit on would collide with that edit
- the human is told they exist, in the route's close

## .rework: clean

what a commit includes is a choice at commit time; no code of the phone work reads those files.

## .confidence: 90%

## .where

`.husky/check.lockfile.sh` line 14, and the other unstaged files named above.
