# F14 — the eco store meets the zero-exemption timestamp gate the rhachet bump brings

## .the fork

the bump this tree commits (by commander order) brings declapract-typescript-ehmpathy 0.51.1's
`.husky/check.timestamps.sh`, under `check.timestamps.lock.sh`. the gate declares zero exemptions,
and the lock refuses any edit that is not a practice upgrade. it drops this repo's `.eco/*` arm.

the prioritizer's store writes a `set_at` clock into each `.eco/*.csv` line by design, and its
invariant (`define.invariant.eco.the-store-is-plaintext-in-git`, axis 9, `[case46]`) says the
pre-commit hooks let the store through. this repo's `rule.forbid.timestamps-in-tracked-files` also
names `.eco/*` as a home a timestamp may live in. with the bump, every `.eco` commit halts:
`[case46]` fails on `.eco/priority.csv:2`.

- A. the store writes a datestamp, never a clock, in its tracked text (a store schema change)
- B. the practice gains an exemption for a declared data store (upstream, against its law)
- C. the store leaves tracked files (against the store's own invariant: git carries it)
- D. hand-edit the gate and the lock here (forbidden by the lock; not an option a driver takes)

## .taken

none. no option is a clean rework, and each moves a law another role owns: the practice's
(B), the prioritizer's (A, C), or the repo's timestamp rule (any). `[case46]` stays red, unedited,
as the honest signal. the best guess, if one must be named: A, since a datestamp keeps every
guarantee the store gives (diff, merge, restore) and drops only intra-day order.

## .rework

dirty: A changes the store's text and its readers; B is a release in another repo; C reverses an
invariant.

## .confidence

55% on A. the doubt: the store may order or version by `set_at` within a day
(`latest-version-wins`), and a datestamp would lose that.

## .where

`.husky/check.timestamps.sh` + `.husky/check.timestamps.lock.sh` (the practice) ·
`src/domain.roles/prioritizer/skills/work/ecowork.commit.integration.test.ts` `[case46]` ·
`src/domain.roles/prioritizer/briefs/store/define.invariant.eco.the-store-is-plaintext-in-git.md` ·
`.agent/repo=.this/role=any/briefs/rule.forbid.timestamps-in-tracked-files.md`.

## .verdict

open — the commander's call. the lean, sent to the director: A, with a per-file sequence beside the
datestamp to keep intra-day order (`rule.forbid.timestamps-in-tracked-files`: order by a sequence,
never by a clock), which answers the `set_at` doubt.
