---
from: self
repo: ehmpathy/rhachet-roles-ehmpathy
task: null
---
# expose the read of a pull's approval as a skill

from the route `feat-shipgate-refuses-unsent`, of `ehmpathy/rhachet-roles-bhuild`.

🟡 this text will be public, and what is sent cannot be taken back. never a private fact.

**where**: `rhachet-roles-ehmpathy` v1.48.0, `skills/git.release/git.release.operations.sh` (`is_pr_approved`, `counts_as_approver`).

**why**: ehmpathy/rhachet-roles-ehmpathy#1838 settled which approval counts, but the rule is reachable only inside `git.release`. a peer gate (ehmpathy/rhachet-roles-bhuild#876, `pull-approved?`) must re-derive it, and two copies of one rule drift.

**why not here**: the rule is ehmpathy's.

**the shape of the repair**: a read-only `rhx git.pull.approval.get --which <pr>` beside `git.pull.approval.del`, that prints `approved: true|false`, the approver login, and the cause when false, by the same `is_pr_approved`.
