# F18 — how the render of a moved tree is proved

- **fork**: build a crew's tree on disk, so a task moves for real and the plan and apply renders are
  snapped; or prove the moved logic through the unit cases alone
- **taken**: the tree on disk. a clone with a bound route and an open pull reads with real git and no
  network, so `roadmap.progress.set` plans, posts, and refuses to post twice, and `roadmap.pulse` draws
  the page of the version it posted
- **reversed**: the unit cases alone were taken first, on the ground that a tree on disk was real work
  that added no sense. the peer reviewers said it was cheap and that the renders were unproved. both true
- **rework**: clean — one test helper and five cases, no change to the skill
- **confidence**: settled
- **where**: `src/.test/utils/genCrewTreeOnDisk.ts`, `roadmap.progress.set.integration.test.ts` [case6],
  `roadmap.pulse.integration.test.ts` [case7][t1]
- **verdict**: settled for the peer reviewers
