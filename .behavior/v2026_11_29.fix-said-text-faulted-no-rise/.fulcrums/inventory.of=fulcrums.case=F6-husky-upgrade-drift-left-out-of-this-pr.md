# F6 — the worktree's husky upgrade is left out of this pr

## .the fork

before this route began, the worktree already had an uncommitted husky practice upgrade. that
upgrade drops the `.eco/*` exempt arm from `.husky/check.timestamps.sh` and adds a blob-id lock,
`.husky/check.timestamps.lock.sh`. `rule.forbid.timestamps-in-tracked-files` still names the
`.eco/*` exemption. the same drift bumps `package.json` (rhachet 1.51.0 → 1.54.4, and peers),
`pnpm-lock.yaml`, and `.gitattributes`. a since-main review reads that drift as this route's change.

the rhachet bump is not owed by this pr. the story read runs the rhachet this package resolves
(`getRhachetBinDefault`), with the receiver tree as its cwd; in a consumer, that is the consumer's
install. `clone get --what story` first ships in rhachet 1.48.0 and its `--output json` in 1.51.0,
which `clone list` also reports `spawnedAt` in; the committed dev pin is 1.51.0. this pr raises the
peer floor from `>=1.43.1` to `>=1.51.0`, the one `package.json` line it stages (by hunk, apart from
the drift). an older rhachet faults the read, so the text stays FAULTED as before, and a roster with
no `spawnedAt` names no stale clause. each fails toward the old behavior, never a false DELIVERED.

- A. leave the drift out of this pr, unstaged; the pr ships only the phone fix
- B. restore the `.eco/*` arm and carve the lock (a hand edit the lock forbids)
- C. amend the rule to drop `.eco/*` (a call about the prioritizer's data, outside this wish)

## .taken

A. the wish is the said-text fault, the healed slug, and the stale-bundle reason. none needs a
hook change. B breaks the lock's own contract. C retires an exemption the route has no mandate to
retire.

## .rework

clean: the drift is unstaged, so this pr carries no hook bytes either way. the human lands or
reverts the upgrade in its own change.

## .confidence

80%, down from 90%. the doubt: the review guard reads the worktree, not the staged set. in 5.3
round i002, two reviewers (repo-rules, ergo-acceptance-journey-coverage) block on the drift itself:
its `.eco/*` drop contradicts the timestamps rule, and the yield calls it "not in this pr" while
their diff carries it. both points are true of the worktree and false of the commit. no `.taken` can
close them while the drift stays in the worktree, and only the human may move it. so the stone
halts on this fulcrum, with the two moves the human can choose from in
`5.3.verification.handoff.v2.to_foreman.md`.

## .where

`.husky/check.timestamps.sh` · `.husky/check.timestamps.lock.sh` ·
`.agent/repo=.this/role=any/briefs/rule.forbid.timestamps-in-tracked-files.md`

## .verdict

overturned, by the director, on a commander order in force: the first tree to bump rhachet commits
that bump (`package.json`, `pnpm-lock.yaml`, `.husky`, `.agent`, the `.claude` settings) in its own
pr. this pr carries it. the rhachet devDependency stays at 1.54.4, the release that ships the
`bin/hooks.dispatch.sh` the settings call; the peer floor stays `>=1.51.0`. the suites the bump broke
are cured in this pr (the gate's word pins, the commit fixture, the pattern copy, the manifest read).
one conflict the bump brings is not curable here: F14.
