# rule.always.trial-a-built-commit-before-review

> **a change built apart is proven here before a human reads it. pack its exact built commit, install it into a trial tree, prove the seat runs on it, revert in one call.**

## .the two tactics

| tactic | when | the steps |
|---|---|---|
| **A. trial a promote** | a pioneered fix went up-tree as a pr (a crew tree of the owner package) | before the pr joins the human's review queue: install the pr branch's head sha into a trial tree, with a proof that runs the cured path; log the proof in the promote's record; revert |
| **B. build apart, then install** | a new pioneer pavement too large for a pnpm patch (many files, new skills, a new role, a build step) | build it in its own tree of the owner package (its own package build); install that tree's sha into a trial tree, prove, revert; then promote that same tree up-tree |

## .when not

| case | path |
|---|---|
| a small diff of a released package (a few hunks of dist/ or bin/) | the pnpm patch stays the default (`rule.always.patch-the-package-when-a-mod-refuses-a-path`) |
| a brief or skill of a package role | a mod (`rule.always.pioneer-a-package-role-change-as-a-mod`) |
| a brief or skill of a role this repo holds | in-tree through the role link (`rule.always.pioneer-in-tree-or-promote-up-tree`) |
| a change that must stay live for days in a seat | a patch or a mod: a trial is a proof, never a home |

## .the bounds (law)

- **a trial tree, never a live seat.** a broken build there takes down every hook of that seat. the install refuses the main checkout, the tree it is called from, a tree of a superior seat, and a tree a live session runs in
- **never committed.** the package.json and lockfile change lives only until the revert. a pre-commit guard, scoped to the trial tree, refuses each commit while the trial stands
- **pinned to a sha.** the install takes a commit sha; a branch, a tag, or HEAD is refused. the build is an export of that sha, never the dirt of the source tree
- **one call to revert.** it puts back the prior package.json and lockfile byte for byte, runs a frozen install, and drops the guard

## .the count

each trial is listed with the count of those proven. a promote pr that reaches the human's queue with no proven trial of its head sha, where tactic A applies, is half a promote.

## .enforcement

- a promote pr put on the human's review queue with no trial of its built commit, where a trial tree could host it = **blocker**
- a trial install into a live seat, or a commit of a trial's package.json or lockfile = **blocker**
- a giant pnpm patch where tactic B applies = **nitpick**, the build apart owed

how: `howto.trial-install-a-built-commit`

---

written by human + beaver 🦫
