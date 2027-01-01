---
from: mech-external-contracts/i001/blocker.1
repo: ehmpathy/rhachet-roles-bhuild
task: dropped. ci has the token and ran these seven green on d9bbb7bf; they are red on this box alone, so no human fills a key for this pull
---
# what is owed

🟡 this text will be public, and what is sent cannot be taken back. it names no private fact.

the keyrack of owner `ehmpath`, env `test`, has no `EHMPATH_BEAVER_GITHUB_TOKEN`. seven tests read real github with it and fail on every run:

- `src/domain.operations/radio/.../getOneGhRepoVisibility.integration.test.ts` (2 tests)
- `blackbox/role=dispatcher/skill.radio.task.push.via-gh-issues.acceptance.test.ts` case10 (5 tests)

where: the box that runs `rhx git.repo.test --against local --env test`.

why not here: a key is a credential a human sets; no edit of this repo grants it, and a mock of the github call would break `rule.forbid.integration.mocks`.

the shape of the repair: a human runs `rhx keyrack set --owner ehmpath --key EHMPATH_BEAVER_GITHUB_TOKEN --env test --vault <vault>`, then `rhx keyrack unlock --owner ehmpath --env test`. the seven tests then run against github with no edit.
