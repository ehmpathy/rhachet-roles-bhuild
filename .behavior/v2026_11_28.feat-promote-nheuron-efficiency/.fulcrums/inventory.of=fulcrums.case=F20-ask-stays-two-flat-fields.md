# F20 — the ask stays two flat fields, guarded on its one write path

- **the fork**: `awaitingHuman` and `askRef` are two nullable fields on `RadioTaskRecord`; the pair rule (both or neither) is checked on the `set` amend path, and the verdict re-reads the pair as whole only when both are non-blank (r11.blocker.1, r11.nitpick.2 five field lists, i003). options: (a) one `ask: { human, ref } | null` literal, parsed from the flat disk fields · (b) keep two flat fields, one write path that refuses a half pair
- **taken**: (b). `set` is the only path that writes either field (push carries them through, never sets them), and it refuses a half pair with a ConstraintError. the verdict's `isRadioAskWhole` is a read, never a guard: a hand-edited half pair simply reads as not whole, so it blocks (fail toward the block, never toward the pass). (a) reshapes the record and every caller of the queue get output for no behavior gain in this pr
- **rework**: clean — one literal, one schema transform; no disk change
- **confidence**: 80%
- **where**: item 34, `RadioTaskRecord.ts`, `setRadioTaskRecordAmended.ts`
- **verdict**: —
