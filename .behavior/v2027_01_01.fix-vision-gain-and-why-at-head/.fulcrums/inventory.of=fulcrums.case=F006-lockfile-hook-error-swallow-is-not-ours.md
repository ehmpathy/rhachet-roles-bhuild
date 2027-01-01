---
disputes: arch-hazards-maintenance/i001/blocker.1
confidence: 80%
verdict: null
rework: clean
revoke: two-way
---
# F006: dispute — the lockfile hook that swallows git errors is not this change's

- **the fork**: repair `.husky/check.lockfile.sh` here, or dispute the concern as another pull's defect
- **taken**: dispute. the hook came from a practice upgrade that rode into the first commit; this change wrote none of it. the defect is real in that file, and a cure belongs where the upgrade is re-landed (`.cascades/CR002`)
- reachable: no. the hook is not on the path of any behavior this pull ships; no vision, guard, or stone reads it
- rational: no. the concern names a git failure inside a commit gate; the gate is not part of this pull's promise
- relevant: no. the wish covers two vision sections and a rule against implicit background; the hook breaks no line of it
- baseless: no. the hook's source was read, and it does swallow the error the review names
- orphaned: no. the leftover is filed in `.cascades/CR002-husky-practice-upgrade-rode-into-this-pull.md`
- **rework, clean**: restore main's `.husky`, or re-land the upgrade in its own pull
- **revoke, two-way**: a dispute is taken back by a concession
- **confidence, 80%**: the hook did land in this pull's commit, so a reader may call it ours
- **where**: `5.1.execution.from_vision.yield.md`
- **verdict**: null
