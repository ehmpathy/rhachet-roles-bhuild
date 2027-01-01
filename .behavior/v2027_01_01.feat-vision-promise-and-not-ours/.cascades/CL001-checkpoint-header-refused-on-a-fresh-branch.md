---
from: self
repo: ehmpathy/rhachet-roles-bhuild
task: dropped. repaired in src/domain.operations/behavior/init/templates/{1.vision,3.3.1.blueprint.product}.stone, .checkpoint step 3; clamp in templates.tail.integration.test.ts (F3)
hazardous: yes
pointless: no
bothersome: no
---
# what was owed

the `.checkpoint` section of `templates/1.vision.stone` and `templates/3.3.1.blueprint.product.stone` prescribed a `docs(behavior): …` header, "never behavioral". on a fresh branch, `rhx git.commit.set` refuses it: "first commit must be fix(<scope>): or feat(<scope>):". so every vision checkpoint on a new branch was refused.

- repair: step 3 now says the branch's first commit carries the title the pull will wear, `feat(<scope>): <the wish's outcome>` (or `fix`), and a branch with a commit already takes `docs(behavior): …`. fulcrum F005
- why here, not later: `hazardous: yes` — every new route met the refusal at its first checkpoint
