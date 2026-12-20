# F48 — the branch rebases onto main at review, not mid-verification

## .the fork

the branch is two commits behind `origin/main` (`747fc2d`, `cc5a456`). main's `747fc2d` fixes the
`grovework` test for a box whose login is camper, and moves the radio auth default. stone 5.3 asks
every failure fixed, those outside this change included.

- **a.** rebase onto main now, force-push, and run the suites on the rebased tree
- **b.** leave the base; prove each outside failure's cause and that main or a credential cures it;
  rebase when the commander reviews

## .taken — b

- the rebase sets aside and restores the worktree's uncommitted `package.json` and `pnpm-lock.yaml`,
  another hand's rhachet bump this branch must not stage (F11). main's `cc5a456` bumps the same
  `package.json`, so the restore can conflict on a file this route may not touch
- a force-push rewrites the pr under the commander's review, and the bound on this change is the pr
  and its watch, with the next move the commander's
- each outside failure is proven apart from the rebase: main's `grovework` test passes on this tree
  (29/29, swapped in, then restored); `cliOfRepoSettingsHooks` reads the committed settings green
  and only the worktree's uncommitted copy drops its two cli hooks; the two radio-auth cases need
  `EHMPATH_BEAVER_GITHUB_TOKEN`, absent from the keyrack

## .rework — clean

`rhx git.branch.rebase begin --mode apply` once the worktree's foreign edits are settled by their
owner; no phone file conflicts with main's two commits.

## .confidence — 80%

## .where

- `src/domain.roles/supervisor/skills/work/grovework.integration.test.ts`
- `src/contract/cli/cliOfRepoSettingsHooks.integration.test.ts`
- `src/domain.operations/radio/auth/genAuthFromKeyrack.integration.test.ts`

## .verdict

—
