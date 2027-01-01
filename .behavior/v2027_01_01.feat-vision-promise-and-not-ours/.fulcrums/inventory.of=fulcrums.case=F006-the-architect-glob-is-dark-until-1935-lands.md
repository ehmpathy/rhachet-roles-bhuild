---
rework: clean
revoke: two-way
disputes: enroll-impl-arch-defects/i002/blocker.1
confidence: 88%
verdict: null
---
# F006 — the architect glob matches no file until ehmpathy/rhachet-roles-ehmpathy#1935 lands

- **fork:** the `arch-hazards-maintenance` lane names the two architect rules by glob; the files are not in the linked architect role yet. a reviewer calls the lane inert. drop the glob, or keep it
- **taken:** keep it. the lane unions its `--rules` globs, and bhrain 0.46.0 drops a glob that matches no file when another glob of the lane matches (`stepReview.js:119`). the lane grades as it did before, and grades the two rules the day #1935 ships. no guard edit is owed then
- **rework:** clean — delete one glob
- **revoke:** two-way
- **confidence:** 88% — a reader may think the lane is green for a reason it lacks; F003 and the pinned glob in `templates.promise` keep the seam in view

## the three tests of a dispute

- reachable: yes, the glob is dark now. the harm it could do is a green lane read as a guard that grades the architect rules
- rational: no. the lane does not claim the rules today; the sponsor set the glob by name and issue (F003), and the same lane keeps every other rule it had
- relevant: no. the promise of this change is the two behaver rules; the architect pair is a peer the sponsor asked to cite, not a part of the promise

- baseless: no. the bhrain drop rule was read in `stepReview.js:119`, and both globsafe checks were run
- reckless: no. a wrong call costs one glob that grades no rule, and the glob returns to the lane by one line
- orphaned: no. none, the architect files are owned by ehmpathy/rhachet-roles-ehmpathy#1935, and the glob leaves no work here
