# F9 — a second demo org where the per-org meter needs two

## .the fork

- **A**: keep `surfbeat` as the second org in `[case4b]`, so one org's meter is allowed and the other's blocked
- **B**: stay inside `sandpine`, and show the mixed causes with two sandpine repos

## .taken

A. the meter is keyed by the repo owner. two sandpine repos share one meter, so both records read the same cause, and the case cannot show a set-aside task beside a task at a gate. the name sits in one test file and its snapshot, never in a shipped brief.

## .rework

clean: rename the org in the test and re-snap.

## .confidence — 75%, why low

`rule.forbid.private-business-in-published-roles` names a second demo business a nitpick. a reader may prefer a name from the demo table over a new one.

## .where

`src/contract/cli/radioTaskQueue.gate-release.integration.test.ts` `[case4b]` · its snapshot · peer report r001 nitpick.1

## .verdict

open
