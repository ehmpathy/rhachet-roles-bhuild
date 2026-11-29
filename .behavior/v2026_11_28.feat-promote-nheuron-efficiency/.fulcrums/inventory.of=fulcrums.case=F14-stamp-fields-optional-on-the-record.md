# F14 — `ownerSeat`, `awaitingHuman`, `askRef` are optional (`?`) on `RadioTaskRecord`

- **the fork**: `rule.forbid.undefined-inputs` prefers `string | null` (r7.nitpick.3). options: (a) required `string | null`, so every record file gains three keys on its next write · (b) optional, absent on a record a prior version wrote
- **taken**: (b). a settled record a prior version wrote must rewrite byte-stable — `[case5.3]` asserts a prior-version DELIVERED file gains no `ownerSeat`, `awaitingHuman`, or `askRef` key. a required field would churn every tracked record file on its next touch, the very diff noise `rule.forbid.timestamps-in-tracked-files` guards against. every reader casts an absent field to `null` (`?? null`), so no caller branches on `undefined`
- **rework**: clean — make them required and accept one rewrite of each record file
- **confidence**: 80%
- **where**: item 34, `RadioTaskRecord.ts`
- **verdict**: —
