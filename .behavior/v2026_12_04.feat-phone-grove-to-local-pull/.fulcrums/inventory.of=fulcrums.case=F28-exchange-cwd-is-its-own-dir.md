# F28 — the exchange spawns with `cwd` = its own dir, never the worktree that started it

## .the fork

`rule.forbid.cwd-override` grades a `cwd` in a `src/` spawn a blocker. `genPhoneExchange` spawns
the detached exchange with `cwd: input.exchangeDir`.

- **a.** drop the override; the exchange inherits the cwd of the `phone.daemon set` that started it
- **b.** keep it: the exchange's cwd is the dir it owns

## .taken — b

- the rule guards a short call whose paths are read against the caller's git root. the exchange is
  no such call: it is a detached, laptop-wide worker that outlives the call, every tree, and every
  worktree it was started from
- under a: the exchange inherits whichever worktree happened to run `set`. a `git worktree remove`
  of that tree leaves the exchange with a deleted cwd; node's `process.cwd()` then throws ENOENT,
  and every relative path and child spawn it makes is undefined. the laptop's only inbound phone
  would then rest on which tree started it
- the extant sanctioned pattern is the same: `genProcessDetached` names `cwd` as the dir the worker
  serves, by design (fulcrum F1 of the first phone route), and `genPhoneDaemon` passes `treeDir`.
  the exchange serves `exchangeDir`, so it passes that
- the cli module is found by an absolute path, and the log path is absolute, as the reviewer notes;
  so the override costs no lookup, and it buys a cwd that cannot vanish

## .rework — clean

drop one line in `genPhoneExchange.ts`; no caller changes.

## .confidence — 85%

the 15% is that the wisher would rather amend the rule with a detached-worker exception than leave
a second site that reads as a violation.

## .where

- `src/domain.operations/phone/exchange/genPhoneExchange.ts` — the spawn
- `src/infra/process/genProcessDetached.ts` — the `.note` on cwd
- `.agent/repo=.this/role=any/briefs/rule.forbid.cwd-override.md` — the rule

## .verdict

reversed to **a**, conceded (repo-rules blocker.1, round 2). a read of the exchange found no
`process.cwd()` call and no relative path or spawn in its code: the program is resolved to an
absolute path before the spawn, and the exchange, spool, forest, and log paths are all absolute.
so the vanished-cwd cost named above has naught to land on, and the rule's plain form wins:
`genPhoneExchange` now passes `cwd: process.cwd()`.
