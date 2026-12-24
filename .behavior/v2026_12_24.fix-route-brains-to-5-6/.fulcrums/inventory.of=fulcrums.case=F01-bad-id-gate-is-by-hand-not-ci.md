# F01 — the bad-id gate is a by-hand live run, not a ci check

## .the fork
a brain id the claude cli rejects would halt every new route at its first stone. what bars that from release?
- (a) the extant live test, `initBehaviorDir.brain.claude.integration.test.ts`, run by hand with `BRAIN_LIVE=true` and the keyrack key before the pr is marked ready; its output cited in the pr
- (b) make ci run that test: an anthropic key in ci, a paid call per push, and a reversal of `RUN_BRAIN_TEST`'s deliberate opt-in (a vendor catalog shift should never red an unrelated ci push)
- (c) a free offline check in ci (an id-shape regex): catches a typo of shape, never a brain that does not exist

## .taken
(a), plus the shape clamps the brain suite already runs in ci (the phase rule and the lane check). (b) reverses a recorded decision for a one-off bump and is out of this wish's scope. (c) adds little: the brain suite already pins the exact strings, so a shape typo already goes red there.

## .rework
clean. to move to (b), flip `RUN_BRAIN_TEST`'s gate in ci and add the secret; no template or test shape changes.

## .confidence
80%. low because a by-hand gate depends on a human or clone to run it, where ci cannot forget. it is the gate the test's own author chose.

## .where
`1.vision.experience.case=4.cli-rejects-an-id.md`; `1.vision.experience.case=_.md` cell C2.

## .verdict
awaits the commander's review.
