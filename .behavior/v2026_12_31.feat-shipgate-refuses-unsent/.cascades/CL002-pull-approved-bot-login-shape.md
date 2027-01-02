---
from: enroll-impl-arch-defects/r011/blocker.5
repo: ehmpathy/rhachet-roles-bhuild
task: dropped. cured in this pull: a login that ends in seaturtle is a robot, with both real shapes clamped in a test
hazardous: no. a bot review that counts needs a bot to approve a pull, and a human still owns the merge
pointless: no. the repair needs a real pull that carries a bot review, which does not exist yet on this route
bothersome: no. the roster read belongs to `CR002`; this is its check
---
# `pull-approved?` has not read the bot login shape of a real pull

from the route `feat-shipgate-refuses-unsent`, of `ehmpathy/rhachet-roles-bhuild`.

- **where**: `getShipVerdict.ts`, `judgeApproved`: a bot is a login that contains `[bot]`, and a robot is a login that opens with `seaturtle`
- **the cause**: the judge reads `gh pr view --json reviews`, and no pull this route can reach carries a bot review, so the shape of a bot login there is unchecked
- **the shape of the repair**: read one real pull with a bot review, record the login and its `authorAssociation`, and add a case with that shape; when `CR002` lands, the roster comes from ehmpathy and the prefix stand-in goes
- **why it is not done here**: it needs a pull with a bot review, which this change cannot make
