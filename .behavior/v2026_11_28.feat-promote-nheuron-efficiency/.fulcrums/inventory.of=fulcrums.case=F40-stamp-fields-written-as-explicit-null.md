# F40 — the stamp fields are written as explicit null on every record

- **the fork**: the 5.3 snapshot-blemishes lane (i004, nitpick 5) noted that each delivered record in the case5 snap carries three fields that read null: `ownerSeat`, `awaitingHuman`, `askRef`
- **taken**: they stay. each null is a fact the reader can act on: `ownerSeat: null` says no seat env named an owner (F02), and `awaitingHuman: null` / `askRef: null` say no human ask is on file. an absent key would leave a reader unable to tell a record written before this change from one with no owner. explicit null over an absent attribute is the repo's rule for domain records (`rule.forbid.undefined-attributes`)
- **rework**: clean. to omit null keys on write is a one-line change in the dao and a snap update
- **confidence**: 85%. the type keeps the fields optional only to read a record a prior version wrote (F14)
- **where**: `src/access/daos/daoRadioTaskRecord`, `blackbox/role=dispatcher/__snapshots__/skill.radio.task.recorder.acceptance.test.ts.snap` `[case5]`
- **verdict**: open for council
