# F5 — the story read rides the sdk's extant cwd bend

## .the fork

`rule.forbid.cwd-override` forbids a cwd override in `src/`. `sdkRhachetClone.execRhachet` already
spawns rhachet with `cwd: <the target tree>` (landed in #572), since rhachet reads a tree's clones
from `process.cwd()` and has no `--repo` flag. the new `getAllStoryTurns` (`clone get --what
story`) runs through that same communicator.

- **A** — route the story read through the extant bend, the one communicator that already owns it
- **B** — write the bend into the rule as a named exception
- **C** — block the story read until rhachet ships `--repo`

## .taken — A

- the bend predates this route, is confined to one function, and is documented at that function
- its root fix is dispatched: `.dream/2026_10_21.reseed-rhachet-clone-say-repo-flag.dream.md`
  names `clone say|get|list`, so the new verb is already inside its scope
- C would strand the wish's first fix (a delivered text read FAULTED) behind another repo's release
- B changes a rule to admit code this route wrote; that is a call for a human, not for the driver
  whose change the rule grades

## .rework — clean

if the human prefers B, it is a short exception section in the rule brief, no code change. if C,
the story read reverts behind a flag, and the vision's case=1 waits on rhachet.

## .confidence — 75%, why low

a reviewer reads the rule literally, and the rule has no exception today. the bend is sound; whether
the rule should say so is not mine to settle.

## .where

- `src/access/sdks/sdkRhachetClone.ts` `execRhachet` (`.note` names the bend and the dream)
- peer review `i002.r001` repo-rules, blocker.1

## .verdict

open — for the commander review
