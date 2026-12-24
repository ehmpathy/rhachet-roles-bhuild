# F7 — the `.husky` changes in the worktree are not this change's

## .the fork

the worktree carries edits to `.husky/*` and new hook files that no stone of this route made. reviewers graded them as part of the diff:

- **A** — treat them as prior work, exclude them from the pr, and dispute each reviewer concern that targets them
- **B** — fix each concern in this pr

## .taken — A

- they were present in the git status at the start of the session, before the first edit of this route
- none of them touches a temp dir, the slot, or the autoprune hooks
- the pr is cut from this route's files only, so the hook files never enter it

## .rework — clean

- if the human wants them in this pr, the concerns on them become this pr's to fix

## .confidence — 75%, why low

- the diff scope the reviewers read is since-main, so they see the hook files whether or not the pr does
- a gate that disagrees with a rule (the `.eco/*` exemption) is a real defect, but it is the hook author's to settle

## .where

- the pr body, under the pushback footnote

## .verdict

(open)
