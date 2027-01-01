---
rework: clean
revoke: two-way
---
# F004: build the command, though no repo has opted in yet

- **the fork**: build `checkpoint.behavior` + its judge, as the issue's boxes 2–3 ask · or cut the section and ship no command until a repo opts in
- **the read**: `rhx git.repo.get lines --repos 'ehmpathy/*' --paths '.behavior/.checkpoint.jsonc' --words allow` → 0 matches. the opt-in shipped at v0.28.0 (#601)
- **taken**: build. the issue says "what is at stake is that this still works", and its done-when boxes 2–3 test it; the commander wrote both after the opt-in shipped
- **rework, clean**: a cut-only pull drops one skill, one judge line per guard, and their tests
- **revoke, two-way**: an unused skill is removed with no consumer to break
- **confidence 80%, why low**: zero users today; a cut-only pull is half the size, and the opt-in could return with its first user
- **where**: `1.vision.yield.md` `.evaluation`
- **verdict**: ruled the other way, by the sponsor: cut the section, build no command and no judge. the early push never ran in any repo, and each push costs a full cicd run; a draft pull that starts no cicd serves the want better (#589)
