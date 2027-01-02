---
from: enroll-impl-behavior-intent/r010/blocker.1
repo: ehmpathy/rhachet-roles-bhrain
task: null
---
# a passed judge is served again while the pull, the tree, or the queue it read has changed

from the route `feat-shipgate-refuses-unsent`, of `ehmpathy/rhachet-roles-bhuild`.

- **where**: `runStoneGuardJudges`: a passed judge is reused when the hash of its input is unchanged; the hash covers the reviews, the approvals, and the artifact hash
- **the cause**: a judge may read data outside the route, such as the pull, the git tree, and a task queue. its pass then outlives that data
- **the shape of the repair**: a guard line may opt out of the cache (a flag on the judge), so it runs on each ask
- **why it is not done here**: the cache is of bhrain; the judges of this route run it as it is, and a stale pass is a risk the release stone accepts until the flag lands
