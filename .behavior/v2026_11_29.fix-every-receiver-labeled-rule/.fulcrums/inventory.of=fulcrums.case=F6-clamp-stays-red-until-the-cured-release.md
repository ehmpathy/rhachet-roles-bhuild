# F6 — the clamp stays red until the cured release, with no skip

- **the fork:** on the pinned rhachet 1.54.4 the clamp's labeled cases fail. (a) leave it red, so
  the branch cannot merge until part 2 pins a cured release · (b) wrap it in `describe.skip` /
  `todo` with part 2 as its unlock · (c) gate it on a version check
- **taken:** (a)
  - (b) and (c) are the shapes `rule.forbid.failhide (tests)` names: a skip "passes" with no
    verification, and `philosophy.verification-strictness` calls a skip a hidden lie that passes ci
  - the wish's done-means need the cured release on the receiver; a merge before that release
    would ship a floor of `>=1.43.1` with no cure behind it. the red clamp is the one gate that
    keeps this pr from a merge that cannot meet the wish
  - the pr goes up at the commander's review with the red named in its body, never hidden
- **rework:** clean — a skip is one line to add, if the commander prefers a green branch while the
  release is awaited
- **confidence:** 80%. low part: a red branch can block a commander who wants the reason text
  (part 4) to ship ahead of the cure. that split is a clean rework too: part 4 alone in its own pr
- **where:** `src/.test/rhachetCloneInputState.integration.test.ts`; yield part 3
- **verdict:** awaits the commander at the pr
