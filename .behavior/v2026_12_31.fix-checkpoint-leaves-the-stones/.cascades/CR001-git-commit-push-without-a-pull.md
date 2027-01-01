---
from: self
repo: ehmpathy/rhachet-roles-ehmpathy
task: dropped. no command is built
---
# what is owed

🟡 this text will be public, and what is sent cannot be taken back. never a private fact.

- **where**: `git.commit.push.sh:600-626` and `957-966` title a pull once, at creation, from the first `fix`/`feat` commit, else from HEAD. `git.commit.set.sh:763-779` refuses any first commit that is not `fix`/`feat`
- **why not here**: a docs-only commit that a human wants to read on github before the work has a behavioral commit cannot go through the paved pair: it is refused, and a push through `git.commit.push` would title the pull by it. rhachet-roles-bhuild's `checkpoint.behavior set` therefore commits and pushes with plain git, a second commit path beside the paved one
- **the shape of the repair**: a "push, open no pull" mode on `git.commit.push` (e.g. `--pull skip`), and admission of a non-behavioral commit ahead of the first behavioral one when no pull is opened. then `checkpoint.behavior set` could call the paved pair, and the grant would count its commit
