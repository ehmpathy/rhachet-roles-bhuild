# F7 — `spawnedAt` shape is read from the pinned rhachet source, never from a live enrolled clone

## .the fork

- **a.** prove `spawnedAt` against real rhachet: enroll a clone in the sdk suite so `clone list`
  emits a record that carries it, then parse that record
- **b.** prove the parse against a stand-in roster (`genRosterBin`, `sdkRhachetClone` `[case3]`),
  and verify the real field name and shape from the rhachet source at the pinned version

## .taken: b

- `rhachet@1.54.4` `dist/contract/cli/invokeCloneList.js:28` emits `spawnedAt: clone.spawnedAt`
  in each `clone list --output json` entry
- `dist/domain.operations/clone/genCloneOndisk.js:177` stamps it `(0, iso_time_1.now)()`: an iso
  instant, the shape `asIsoTimeStamp` parses
- the sdk already reads it null-safe: an absent or unparseable `spawnedAt` reads null, and a null
  instant makes no stale-bundle claim (`isPhoneCloneOlderThanBundle`), so a drift in shape fails
  toward silence on the "may predate" line, never toward a false claim or a fault
- a real enrolled clone means a live claude spawn inside the sdk suite: a brain, a keyrack, and
  minutes per run, for a field whose drift costs one advisory line

## .rework: clean

a real-roster case is one new `given` in `sdkRhachetClone.integration.test.ts` once the suite can
enroll a clone cheaply; no caller changes.

## .confidence: 85%

low part: a future rhachet could rename the field; the pin and this citation must move together.

## .where

- `src/access/sdks/sdkRhachetClone.ts` (the parse)
- `src/access/sdks/sdkRhachetClone.integration.test.ts` `[case3]` (the stand-in)

## .verdict

ruled at 5.3, by three peer reviewers who each graded (b) a blocker: a stand-in authored by the
author proves the parse, never rhachet's real field. resolved via a third path: `[case5]` replays a
response rhachet 1.54.4 really printed (`rhx clone list --output json`, an enrolled tree), captured
verbatim as `ROSTER_CAPTURED_RHACHET_1_54_4`. the real field, nest, and form are pinned; no live
spawn is needed.
