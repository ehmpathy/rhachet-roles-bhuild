---
from: self
repo: ehmpathy/rhachet-roles-bhuild
task: dropped. the hooks are as on main
---
# what is owed: the husky upgrade that rode into this pull

🟡 this text will be public, and what is sent cannot be taken back. never a private fact.

- **where**: nine files under `.husky/`, committed in the first commit of this pull
- **why not here**: a practice upgrade was dirty on disk, and the commit gate required those files staged. this change did not write them. their own tests (`check.timestamps.integration.test.ts`, `check.secrets.integration.test.ts`) no longer match the upgraded hooks and are red
- **the shape of the repair**: restore main's `.husky` in this pull, or re-land the upgrade in its own pull with its tests updated. the review concerns on `check.lockfile.sh` go with it
