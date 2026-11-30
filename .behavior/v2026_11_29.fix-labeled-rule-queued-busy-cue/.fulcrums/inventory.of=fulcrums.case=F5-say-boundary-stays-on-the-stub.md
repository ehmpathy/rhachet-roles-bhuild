# F5 — the say boundary stays on the stub rhachet

## .the fork

- **a.** add an automated test against a real rhachet `clone say` for the withheld path
- **b.** keep the suite's stub rhachet (`PHONE_RHACHET_BIN`), as its header records, and leave the real boundary to the byhand playtest

## .taken: b

- a live clone may not enroll another (rhachet's enroll depth budget), so the suite cannot boot a real receiver seat from inside a clone. the suite header records this exception
- this pull changes no field of rhachet's say json that the stub mimics. it adds one reason string for an extant `reason` value, and a read-time tag
- a real `focus-unrecognized` needs a seat drawn with a labeled box rule, which rhachet itself must produce. that read belongs to rhachet#735, where its clamp lives

## .rework: clean

a real-rhachet test would be a new suite. it touches none of this pull's code.

## .confidence: 85%, why low

the stub could drift from rhachet's json. no red test catches that drift today.

## .where

`blackbox/role=dispatcher/skill.phone.acceptance.test.ts` header · ergo-friction-hazards nitpick.2, round i001

## .verdict

open
