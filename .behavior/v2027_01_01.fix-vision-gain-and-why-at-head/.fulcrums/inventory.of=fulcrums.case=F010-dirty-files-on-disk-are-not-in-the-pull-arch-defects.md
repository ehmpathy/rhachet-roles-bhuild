---
disputes: enroll-impl-arch-defects/i004/blocker.3
confidence: 75%
verdict: null
rework: clean
revoke: two-way
---
# F010: dispute — the dirty dependency files on disk are not in this pull (second lane)

- **the fork**: the same as F009, raised by the second level-3 lane, which adds that the reported test counts came from a mixed dependency set
- **taken**: dispute, for the cause of F009: no commit of this pull stages those files. on the test counts: the suites ran on the dependencies on disk, and the tests this pull adds do not read the bhrain version
- reachable: yes. a commit with `--unstaged include` would sweep them in
- rational: yes. a careless commit could
- relevant: no. the pull's diff has none of the files, and no test of the pull depends on the bump
- baseless: no. `git status` was read, and the tests that the pull adds were read
- orphaned: no. none, the files stay as the human left them, and the human is told in the report
- **rework, clean**: a human restores or commits them on their own, and the suites run again
- **revoke, two-way**: a concession puts the restore in this pull
- **confidence, 75%**: the bhrain bump could change how the new lane runs under review, which no test here proves
- **where**: `5.1.execution.from_vision.yield.md`
- **verdict**: null
