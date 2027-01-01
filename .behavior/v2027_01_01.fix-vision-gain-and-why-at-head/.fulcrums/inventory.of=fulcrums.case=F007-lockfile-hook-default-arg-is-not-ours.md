---
disputes: arch-hazards-behavior/i001/nitpick.1
confidence: 80%
verdict: null
rework: clean
revoke: two-way
---
# F007: dispute — the lockfile hook's default arg and globals are not this change's

- **the fork**: repair `.husky/check.lockfile.sh` here, or dispute the nitpick as another pull's defect
- **taken**: dispute, for the same cause as F006: the file is part of the practice upgrade that rode into the first commit
- reachable: no. no shipped behavior of this pull calls the hook
- rational: no. a style nitpick in a gate file outside the change's reach
- relevant: no. no line of the wish breaks
- baseless: no. the file was read; the default arg and the globals are there
- orphaned: no. the leftover is filed in `.cascades/CR002-husky-practice-upgrade-rode-into-this-pull.md`
- **rework, clean**: the same cure as F006
- **revoke, two-way**: taken back by a concession
- **confidence, 80%**: the file is in this pull's diff
- **where**: `5.1.execution.from_vision.yield.md`
- **verdict**: null
