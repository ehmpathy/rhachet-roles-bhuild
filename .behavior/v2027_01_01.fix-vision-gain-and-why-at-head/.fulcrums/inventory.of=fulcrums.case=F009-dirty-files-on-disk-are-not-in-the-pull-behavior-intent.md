---
disputes: enroll-impl-behavior-intent/i004/blocker.3
confidence: 80%
verdict: null
rework: clean
revoke: two-way
---
# F009: dispute — the dirty dependency files on disk are not in this pull

- **the fork**: restore `package.json`, `pnpm-lock.yaml`, `.gitignore` and the rest here, or dispute the concern as outside the pull
- **taken**: dispute. those files were dirty on disk before this route began, and no commit of this pull stages them: each commit names its paths with `rhx git.stage.add`, and the push rule is `--unstaged ignore`. they are not in the diff of the pull, so no review of the pull reads them
- reachable: yes. a commit with `--unstaged include` would sweep them in
- rational: yes. a careless commit could
- relevant: no. the pull's diff has no such file, and the push rule bars the flag that would add them
- baseless: no. `git status` was read: the files are modified and unstaged
- orphaned: no. none, the files stay as the human left them, and the human is told in the report
- **rework, clean**: a human restores or commits them on their own
- **revoke, two-way**: a concession puts the restore in this pull
- **confidence, 80%**: the human has not ruled on whether that dirt is theirs
- **where**: `5.1.execution.from_vision.yield.md`
- **verdict**: null
