---
rework: clean
revoke: two-way
---
# F005: the judge sits in the two guards that had the section, not in every approval guard

- **the fork**: add the judge to `1.vision.guard.{light,heavy}` and `3.3.1.blueprint.product.guard.{light,heavy}` · or to every guard with `approved?`, which adds `5.5.playtest.guard:128`
- **the concept**: a stone that halts for a human approval before `6.preship`. playtest fits it: its yield is read by a human before the pull exists
- **taken**: the two. the issue scopes the cure to the stones that carried the section, and says "rewrite naught else"; playtest never had an early push, so the judge there is new behavior no one asked for
- **rework, clean**: one judge line in one more guard, plus its case in the guard-variant test
- **revoke, two-way**: a judge line is removed with no consumer to break
- **confidence 70%, why low**: by the concept, playtest is the same moment; a reviewer who reads the concept, not the case, will ask why it is left out
- **where**: `1.vision.yield.md` `.what this builds`
- **verdict**: fell with the command, which F004 rules out
