# F8 — the husky hook changes ride the worktree, not this route

## .the fork

- **A**: treat the `.husky/*` diff in the worktree as this route's change: restore the `.eco/*` exemption in `check.timestamps.sh`, and add clamps for `check.secrets.sh` and `check.timestamps.lock.sh`
- **B**: leave `.husky/*` as found, refute the two reviewer concerns that grade it, and flag the contradiction to the human in the PR body

## .taken

B. the first `git status` of this session already listed `M .husky/check.timestamps.sh`, `M .husky/check.lockfile.sh`, `M .husky/pre-commit`, and the untracked `.husky/check.secrets.sh` and `.husky/check.timestamps.lock.sh`, before any edit of this route. a shared hook sync wrote them. this route edits no `.husky/*` file, so a repair here would be a second author on a file it does not own, and a revert would destroy a change a human may want.

the concern is still real in one respect: the gate drops the `.eco/*` exemption that `rule.forbid.timestamps-in-tracked-files` names. the PR body names it, so the commander decides which of the two (the hook or the rule) is amended.

## .rework

clean: a later commit restores the exemption, or amends the rule. no code of this route leans on either.

## .confidence — 70%, why low

the reviewers grade the diff since main, and that diff includes the hooks. a reader who sees the hooks in the PR may fairly ask the route to own them. the PR body cannot prove the origin beyond the first `git status` of the session.

## .where

`.husky/check.timestamps.sh` · `.husky/check.secrets.sh` · `.husky/check.timestamps.lock.sh` · peer reports r001 blocker.1, r009 nitpick.3

## .verdict

open
