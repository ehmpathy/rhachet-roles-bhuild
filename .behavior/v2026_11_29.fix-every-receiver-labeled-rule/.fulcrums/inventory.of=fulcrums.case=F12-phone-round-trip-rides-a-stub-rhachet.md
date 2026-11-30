# F12 — the phone round trip rides a stub rhachet; the real classifier is clamped apart

## .the fork

- **a)** add an automated test that dispatches a real `rhx clone say` into a live seat
- **b)** keep the extant phone acceptance suite on its stub rhachet (`PHONE_RACHET_BIN`), and clamp the real rhachet seam this pr depends on (the screen classifier) in `src/.test/rhachetCloneInputState.integration.test.ts`

## .taken

b.

## .why

- a live clone cannot enroll another (rhachet's enroll depth budget), so a test run from a clone cannot spawn the seat a real say needs. the stub design predates this pr; this pr adds no new say call, only a reason string and the help
- the one real rhachet behavior the phone's delivery turns on is the classifier's read of the box, and that is clamped against the installed rhachet dist, with no stub
- the full live leg (say → DELIVERED on a cured host) is owed with the labeled read itself, when the bump that brings rhachet#735 lands (F9)

## .rework

clean: a real-say test, once rhachet allows it from a clone, adds a file and touches no extant one.

## .confidence

80% — a reviewer may judge the classifier clamp too narrow a stand-in for the say.

## .where

`blackbox/role=dispatcher/skill.phone.acceptance.test.ts` (its `.note`) · `src/.test/rhachetCloneInputState.integration.test.ts`
