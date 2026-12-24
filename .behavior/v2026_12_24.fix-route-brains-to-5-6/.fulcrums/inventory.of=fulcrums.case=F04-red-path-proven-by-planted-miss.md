# F04 — the red path of a template miss is proven by a planted-miss test

## .the fork
slice B (a template left on 5-5 goes red and names the stone or lane) asks for proof that the guard bites. prove it once by hand, or add a test that plants the miss?

## .taken
a test. `initBehaviorDir.brain.integration.test.ts` `[case6]` inits a giga heavy route, plants 5-5 into the `1.vision` brain, the `5.5.playtest` brain, and the brain flag of one claude lane, then reads the route through bhrain's own parser. three tests assert the report: `{ stone, declared, landed, expected }` for each stone, and `route · stone · slug → brain` for the lane.
the real routes and the planted route share one filter (`getAllStoneBrainMismatches`, `getAllClaudeLanesOffSonnet`), so the red path cannot drift from the check it proves.
revert-prove: with `expected` dropped from the stone report and `slug` dropped from the lane report, exactly the 3 new tests went red (34 passed, 3 failed). restored: 37 passed.

## .rework
clean. the test is one case in one file.

## .confidence
85%. the open call is whether a planted-miss test per catalog critipath is the bar the rule sets; the test now exists either way.

## .where
`initBehaviorDir.brain.integration.test.ts`; `1.vision.experience.case=5.one-template-missed.md`.
