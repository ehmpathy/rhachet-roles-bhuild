---
rework: clean
revoke: two-way
---
# F001: commit on the work branch, not a side ref

- **the fork**: `set` commits the yields onto the work branch and pushes it (no pull) · or onto a side ref (`<branch>.checkpoint`) that leaves the work branch untouched
- **taken**: the work branch. one branch, one url, no ref to clean up at release; a `docs` commit is not behavioral, so `6.preship`'s first `fix`/`feat` still titles the pull (`git.commit.operations.sh:2543-2544`)
- **rework, clean**: the ref name is one constant in `set` and `get`
- **revoke, two-way**: a pushed branch is ours; no public promise is made
- **confidence 80%, why low**: a side ref keeps the pull's commit list free of checkpoint commits; the squash at merge merges them away, so the gain looks small, but the commander may weigh a clean commit list higher
- **where**: `1.vision.yield.md` `.what this builds`
- **verdict**: fell with the command, which F004 rules out
