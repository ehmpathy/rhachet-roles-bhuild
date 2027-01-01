---
from: self
repo: ehmpathy/rhachet-roles-bhuild
task: dropped. ehmpathy/rhachet-roles-bhuild#887 already takes the whole checkpoint section out of the stones
hazardous: no. the yield is intact on disk; only the remote copy waits
pointless: no. the repair is a template edit plus its test, more than this stone's scope
bothersome: no. the checkpoint text predates this route
---
# the vision checkpoint asks for a first commit the commit tool refuses

from the route `feat-shipgate-refuses-unsent`, of `ehmpathy/rhachet-roles-bhuild`.

- **where**: the `.checkpoint` section of the `1.vision.stone` template, step 3, which asks for a `docs(behavior): vision for <slug>` header
- **the cause**: on a branch with no commit yet, `rhx git.commit.set` refuses any first header but `fix(<scope>):` or `feat(<scope>):` ("the first commit establishes the branch purpose"). so on a fresh branch the checkpoint cannot commit as written, and the driver halts on a refusal no command of its own can clear
- **the case**: this route, first stone, branch `beav/feat-shipgate-refuses-unsent` with zero commits ahead of main
- **why it is not done here**: a template change with its own test, outside the vision stone
- **the shape of the repair**: the checkpoint says, at step 1, that a branch with no commit yet skips the commit and waits uncommitted, as a repo with no push opt-in waits unpushed; `6.preship`'s first behavioral commit carries the yield with the work
