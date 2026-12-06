# fulcrum F47 · the grove daemon runs in its grove dir

## .the fork

peer round i003 graded `cwd: daemonDir` in `genPhoneDaemon` a blocker under
`rule.forbid.cwd-override`.

- (a) keep the spawn's `cwd: daemonDir`
- (b) drop it, so the detached daemon inherits the cwd of the cli call that started it

## .taken

(a). the override is not new: `origin/main` already spawns the daemon with `cwd: treeDir`, and this
route moves it from one tree to the grove dir. the rule guards a cli call whose paths are relative
to the human's git root. a detached daemon is the opposite case: it outlives the call and serves
every tree on the grove. with (b) it would keep one tree's dir as its cwd, and the removal of that
worktree would pull its cwd away under it. each say the daemon runs still carries its own tree's
cwd, so no path in a say depends on the daemon's.

## .rework

clean. one spawn option, one line in `genProcessDetached`'s `.note`.

## .confidence

80%. a commander who wants the rule to stand without exception would pass the grove dir as an arg
and have the daemon `chdir` itself, which moves the same override one call later.

## .where

- `src/domain.operations/phone/daemon/genPhoneDaemon.ts`
- `src/infra/process/genProcessDetached.ts`

## .verdict

open, for the commander.
