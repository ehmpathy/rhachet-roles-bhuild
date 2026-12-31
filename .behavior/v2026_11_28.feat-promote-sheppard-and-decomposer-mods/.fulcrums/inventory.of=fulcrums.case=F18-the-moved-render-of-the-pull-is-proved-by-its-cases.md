# F18 — the moved render of the pull is proved by its cases, not by a fixture repo

- **fork**: build a fixture of a second git repo with a bound route, so a task moves for real and the
  `moved` plan and apply renders are snapped, or prove the moved logic through the self-test cases
- **taken**: the self-test cases of `roadmap.progress.pull.cases.js` (`asRouteStatus`, `asPullStatus`)
  prove the moved logic and run in case 1. the fixture repo is real work that adds no sense the lift
  must keep
- **rework**: clean — add the fixture and two snapshots to the pull test, no change to the skill
- **confidence**: 70%; a reviewer reads the caller-visible moved bytes as a blind spot, and they are
- **where**: `src/domain.roles/shepherd/skills/roadmap.progress.pull.integration.test.ts`
- **verdict**: open
