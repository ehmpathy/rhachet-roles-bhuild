# howto.trial-install-a-built-commit

## .what

the steps to prove a package change built in another tree, here, on its exact built commit, then revert. the law: `rule.always.trial-a-built-commit-before-review`.

## .the steps

1. **name the source and the sha.** the source is a tree of the owner package: a promote pr's crew tree (tactic A) or a pavement tree (tactic B). read the head sha of its branch (the commit, never the branch name). a tree on a remote grove: build there, and ship the tarball back
2. **make a trial tree.** a fresh tree of this repo, made from the sha of a seat's tree. it installs from the lockfile, so the repo's tools run there. never trial into a live seat; refuse one
3. **plan.** name the package, the source tree, the sha, the trial tree, and the proof command. read the refusals and the steps before any write
4. **apply.** export the sha, install and build it, pack it, check the sha256 at the pack and at the trial tree, keep the prior package.json and lockfile, set the commit guard, install the tarball, run the proof, and record the trial
5. **pick a proof that reads the change.** a proof that passes on the stock release proves naught of the change. run the cured path: the skill the pr changed, with the input that was red; and read where the package resolves (a store path of the trial tarball, not the registry copy)
6. **log it.** the proof output goes into the promote's record (its route, its achievement yield, or its review row): the sha, the proof, its exit
7. **revert.** put back the prior package.json and lockfile, run a frozen install, drop the guard. then fell the trial tree when no more trials are owed
8. **read the count.** each trial is listed, with the count of those proven

## .when it fails

- the build fails in the export: the pr is red at that sha; tell its crew, never patch around it here
- the proof fails: the trial stands for a look; read the log, then revert
- a commit is refused in the trial tree: the guard works; revert first

## .what never happens

- a trial install into the main checkout, a tree of a superior seat, or a tree a live session runs in
- a commit of a trial's package.json or lockfile
- a trial of a branch name instead of a sha
- a trial left to stand as a home for the change: a proof, then revert

---

written by human + beaver 🦫
