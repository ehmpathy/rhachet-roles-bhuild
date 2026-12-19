# F7 — the gate refuses a cwd below the worktree root

## .the fork

- **A**: in `--when gate.release`, compare `cwd` to `getOneGitTreeDirOfCwd`; on a mismatch, exit 1 and name both paths
- **B**: read from the worktree root, whatever `cwd` is
- **C**: trust `cwd`, as `queue get` does today

## .taken

A. the read keys on `cwd/.behavior` (`daoRadioTaskRecord/index.ts` 360–371). under C, a release run from `src/` finds no `.behavior`, prints "drained", and passes: the exact false green the gate exists to stop. B reads from a dir other than `cwd`, which `rule.forbid.cwd-override` forbids, since every path in this repo is relative to a `cwd` that is the git root. A keeps that rule and turns the breach loud.

## .rework

clean: one comparison in one mode. if the seam always calls from the root, A never fires.

## .confidence — 95%

answered from code: the installed `git.release` (rhachet-roles-ehmpathy 1.46.1) never changes `cwd`; it resolves the root per use via `git rev-parse --show-toplevel` (`git.release._.guard_release_meter.sh:65`). a seam built in that skill calls gates with the caller's `cwd`, so a release run from a subdir reaches the gate from that subdir. A guards a real path, at one `git rev-parse` per call.

## .where

`1.vision.yield.md` § the contract · `1.vision.experience.case=_` D6

## .verdict

open
