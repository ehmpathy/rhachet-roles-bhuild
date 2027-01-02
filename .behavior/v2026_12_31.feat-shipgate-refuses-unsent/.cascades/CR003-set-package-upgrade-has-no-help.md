---
from: self
repo: ehmpathy/rhachet-roles-ehmpathy
task: null
---
# set.package.upgrade refuses --help

from the route `feat-shipgate-refuses-unsent`, of `ehmpathy/rhachet-roles-bhuild`.

- **where**: `skills/set.package/set.package.upgrade.sh`, its argument parse
- **the cause**: `rhx set.package.upgrade --help` exits 2 with `✋ ConstraintError: unknown argument: --help`. a caller who wants the flags must read the skill's header
- **the case**: a judge here prints this command as the cure for an old bhrain; to check its flags, the driver read the source
- **why it is not done here**: the skill is ehmpathy's
- **the shape of the repair**: a `--help` and `-h` branch that prints the usage block already in the header (`--package <name> --to <version|@latest>`)
