# F11 — the repo's pre-extant skips, outside this pr's diff, stay as they are

## .the fork

the verification scan finds ten off-by-design suites, none in a file this pr touches, all on
`origin/main` before this branch:

| suite | its own stated reason |
|---|---|
| `daoRadioTaskViaGhIssues.integration.test.ts` | needs `BHUILD_DEMO_REPO_ACCESS_GITHUB_TOKEN`, which keyrack does not yet provide |
| `skill.radio.task.pull.via-gh-issues.acceptance.test.ts` | the same github token |
| `skill.review.behavior*.acceptance.test.ts` (4) · `skill.review.deliverable.acceptance.test.ts` | shell the real `claude` binary, which ci does not install |
| `imaginePlan.brain.case1` · `decompose.behavior.brain.case1` | a live brain, paid per run |
| `initBehaviorDir.brain.claude` (`given.runIf(RUN_BRAIN_TEST)`) | a live brain, opt-in |

the stone says a found skip is fixed now, prior or not.

- A. unskip each here: provision the token, install claude in ci, pay for brain runs
- B. leave them; each needs a credential or ci provision only the human can grant, and none
  covers the phone or heal code this pr changes

## .taken

B. each skip waits on a key or a ci provision outside a clone's reach (a foreman-only wall, per the
stone's own handoff list), and each names its reason inline. none of the three fixes is covered by a
skipped suite: the phone legs run in `skill.phone.acceptance.test.ts` (190, none skipped), the heal
in `crewwork.husk.integration.test.ts`.

## .rework

clean: a later pr unskips each once its key or binary exists; no code here depends on the choice.

## .confidence

70%. the doubt: the stone's text reads as all skips, repo-wide, and the human may want them
gathered into one dispatched task rather than left.

## .where

the ten files above.

## .verdict

open — for the human at the commander review.
