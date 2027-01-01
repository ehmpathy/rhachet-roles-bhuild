---
from: self
repo: ehmpathy/rhachet-roles-bhuild
task: ehmpathy/rhachet-roles-bhuild#895
hazardous: no
pointless: no
bothersome: no
---
# what is owed

🟡 this text will be public, and what is sent cannot be taken back. it names no private fact.

**where.** tests that were skipped or red before this change, none read by it:

- `blackbox/role=behaver/skill.review.behavior*.acceptance.test.ts` (four files) and `skill.review.deliverable.acceptance.test.ts`: `describe.skip`
- `blackbox/role=dispatcher/skill.radio.task.pull.via-gh-issues.acceptance.test.ts`: `describe.skip`
- `blackbox/role=dispatcher/skill.radio.task.push.via-gh-issues.acceptance.test.ts`: `runIf(RUN_GITHUB_ROBOT_TEST)` on six cases, and five thens red for an absent `EHMPATH_BEAVER_GITHUB_TOKEN`
- `src/access/daos/daoRadioTask/daoRadioTaskViaGhIssues.integration.test.ts`: `describe.skip`, for an absent `BHUILD_DEMO_REPO_ACCESS_GITHUB_TOKEN`
- `src/access/daos/daoRadioTask/getOneGhRepoVisibility.integration.test.ts`: two thens red for the same absent token

**why not here.** the change under review is two stone templates and one test case. the fix for these is a credential only a human can fill in keyrack (`EHMPATH_BEAVER_GITHUB_TOKEN`, `BHUILD_DEMO_REPO_ACCESS_GITHUB_TOKEN`), plus a provision of the real `claude` binary in ci for the `review.*` acceptance files, whose own comment says "un-skip once ci provisions claude". none of it is a hazard of this change, and to explain and run it here costs more than this pull's own work.

**the shape of the repair.** fill the two tokens in keyrack; unskip `daoRadioTaskViaGhIssues` and the pull acceptance test; for the `review.*` acceptance files, provision `claude` in ci, then unskip each. a separate pull, so that this one stays a cut.
