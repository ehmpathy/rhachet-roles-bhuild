# fulcrum F29 · the grove daemon runs in the grove dir

## .the fork

`genPhoneDaemon` spawns the detached grove daemon through `genProcessDetached`, which takes a
`cwd`. `rule.forbid.cwd-override` says src code never overrides cwd.

- (a) keep `cwd: daemonDir`: the daemon runs in the grove dir it serves
- (b) drop the override: the daemon inherits the cwd of the tree whose send woke it
- (c) amend the rule to name a detached worker's spawn as exempt

## .taken

(a), disputed in peer round i002 (r1 blocker.2).

- the seam predates this route: `genProcessDetached` on `origin/main` takes `cwd` "by design (fulcrum
  F1, as `sdkRhachetClone`)". this route changed the value from a tree dir to the grove dir, not
  the contract
- the rule guards the caller's own path assumptions: a cli's paths stay relative to the human's
  git root. a detached daemon is no such caller. it outlives the cli that starts it, and it serves
  every tree on the grove
- (b) is a hazard: the daemon would keep the cwd of the first tree that woke it. once that tree is
  pruned, the daemon runs in a deleted dir, and any `process.cwd()` read in it or its libs throws
  ENOENT
- the daemon needs no cwd: its program is an absolute path (`getPhoneDaemonProgram`), and its
  daemon dir comes from env (`getOnePhoneDaemonDir`). the grove dir is chosen because it outlives
  every tree, not for path resolution

## .rework

clean. (b) is one line removed from `genPhoneDaemon`, and the `cwd` field made optional in
`genProcessDetached`. (c) is one paragraph in the rule.

## .confidence

75%. the rule's text admits no exemption, so a strict read rules (b) or (c).

## .where

- `src/domain.operations/phone/daemon/genPhoneDaemon.ts`
- `src/infra/process/genProcessDetached.ts`
- `.agent/repo=.this/role=any/briefs/rule.forbid.cwd-override.md`

## .verdict

open, for the commander: keep (a), or rule (c) to record the exemption in the rule.
