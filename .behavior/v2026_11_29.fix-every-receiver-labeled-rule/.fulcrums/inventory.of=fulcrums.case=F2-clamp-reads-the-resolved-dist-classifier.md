# F2 — the clamp reads rhachet's dist classifier

- **the fork:** (a) a test that loads `dist/domain.operations/clone/screen/computeCloneInputState.js`
  from the phone's own rhachet root and feeds it the captured labeled screen · (b) a test that only
  asserts the installed rhachet version is at or above the floor · (c) a live clone delivery
- **taken:** (a), with (b) beside it. (a) proves the behavior; (b) alone proves a number. (c) is out of
  reach: a clone may not enroll another (`sdkRhachetClone.integration.test.ts:13-14`)
- **rework:** clean — once rhachet exports the classifier, the import path changes in one file
- **confidence:** 75%. low part: it reaches past rhachet's `exports`, a path rhachet never promised
- **where:** `1.vision.yield.md` part 3
- **verdict:** awaits the vision review
