---
from: self
repo: ehmpathy/rhachet-roles-bhuild
task: dropped. not ours: #887 owns it, see CR001
hazardous: yes
pointless: no
bothersome: no
---
# what is owed

the `.checkpoint` section of `templates/1.vision.stone` and `templates/3.3.1.blueprint.product.stone` prescribes a `docs(behavior): …` header, "never behavioral". on a fresh branch, `rhx git.commit.set` refuses it: "first commit must be fix(<scope>): or feat(<scope>):". so every vision checkpoint on a new branch is refused.

- owner: #887 takes the whole `.checkpoint` section out of both stones, and does the commit by a command that works on a fresh branch
- why not here: two crews on the same lines would collide. the sponsor ruled the section stays as main has it in this pull, and F005 drops
