# F25 — the daemon cases of the extant suite follow the grove dir

## .the fork

the blueprint calls the extant phone acceptance suite untouched, and it also moves the daemon from
one per tree to one per grove. both claims cannot be true at once:

- `[case3]` and `[case4]` snapshot the daemon's log path, which was per tree
- `[t5]` writes a crashed lock at the per-tree path, then asks the daemon to reclaim it

| option | what it costs |
|---|---|
| a. keep the suite byte for byte | the per-tree path must stay live beside the grove one: two daemons, the defect the move exists to cure |
| b. the three daemon cases follow the grove dir | three snapshots churn on the log path; `[t5]` writes its lock in the grove dir; one send in `[case10]` reads `the receiver's daemon says it` where it read `woke (was down)`, since a peer tree's send already woke the one grove daemon |

## .taken — b

the vision says a daemon's scope reads `this grove` where it read `this tree`, so a daemon case that
still names the tree is the stale half. every case of what a seat sees — send, thread, inbox, the
stop-hook notice — stays untouched; only the daemon's own lines move.

## .rework — clean

a revert is the three snapshots and one lock path in the suite. no caller leans on the per-tree path
once the grove dir lands.

## .confidence — 80%

the 20% is whether the commander read "untouched" to cover the daemon cases too. if so, the shape of
option a is still reachable as a later compat shim, at the cost the table names.

## .where

- `blackbox/role=dispatcher/skill.phone.acceptance.test.ts` — `[case3]`, `[case4]`, `[t5]`
- `src/contract/cli/phone/getPhoneDaemonProgram.ts` — `getPhoneDaemonDir`

## .verdict

open — for the commander at the end.
