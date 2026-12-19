# F9: the worktree sdk runs git in the cwd its caller names

## .the fork

`sdkGitWorktree.getAllTreeDirs({ cwd })` runs `git worktree list` with `cwd: input.cwd`. a reviewer reads `rule.forbid.cwd-override` as a ban on any `cwd` option in `src/`.

- A. read `process.cwd()` inside the sdk, and take no `cwd` input
- B. take `cwd` as an input; the one production caller passes `process.cwd()`; tests pass a temp repo

## .taken: B

- **the rule's own pattern is B.** it declares `const context = { cwd: process.cwd() }` at the contract layer and passes it down; the forbid is on a cwd that differs from the git root the human stands in. `cliBulletinWake` passes `process.cwd()`, so production never differs
- **precedent.** `sdkRhachetClone` runs rhachet with `cwd: input.treeDir`, recorded as fulcrum F1 of the phone route; a communicator that reads another tree must name it
- **testability.** A would force each test to chdir the jest process, which `rule.forbid.cwd-override` forbids outright in a shared runner

## .rework

clean: one input dropped, one `process.cwd()` read inside; no caller changes in production.

## .confidence: 85%

## .verdict

reversed on review (5.3 i002 r1.blocker.1): the reviewer showed that `git worktree list` reports every worktree from any cwd inside the repo, so the sdk needs no cwd. `sdkGitWorktree.getAllTreeDirs()` runs git in `process.cwd()`; `setBulletinWakes` takes the sdk by context, and its integration test injects one aimed at the temp repo.

## .where

`src/access/sdks/sdkGitWorktree.ts`.
