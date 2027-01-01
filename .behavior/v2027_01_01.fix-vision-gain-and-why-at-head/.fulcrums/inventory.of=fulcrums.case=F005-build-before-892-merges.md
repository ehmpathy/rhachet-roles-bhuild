---
rework: clean
revoke: two-way
---
# F005: build before pull 892 merges

- **the fork**: wait for pull 892 to merge, then build; or build now on this tree and rebase over 892 later
- **taken**: build now. the wish says to take main once 892 is in it, but 892 is still open, and a halt for it blocks the whole route. both pulls insert right after `specifically,` in the vision template, so the rebase is a merge of two adjacent inserts
- **rework, clean**: one conflict in `1.vision.stone`, and in the two guard files where both add a peer review
- **revoke, two-way**: the order of the two sections against `## promise` is fixed by a rebase
- **confidence, 85%**: 892's review rounds may still move its own headers
- **where**: `5.1.execution.from_vision.yield.md`
- **verdict**: null
