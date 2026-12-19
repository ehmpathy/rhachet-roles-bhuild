# F22 — the verdict's sub-operations stay private to its one file

- **the fork**: `asRadioHeldReminderVerdict.ts` has the bound, the `AgedRecord` shape, and private transformers for the block text, the message, and the stale-at (r11.blocker.3, i003). options: (a) one file per transformer, each exported · (b) one exported transformer with private sub-operations; the bound, its text, and the shape exported beside it, since callers read them
- **taken**: (b). each sub-operation has exactly one caller, the verdict; none is a domain operation a second caller composes (`rule.prefer.wet-over-dry`). the bound now has one source (`RADIO_HELD_BOUND`, with `RADIO_HELD_BOUND_TEXT` derived from it and interpolated into the cli help) and the age-source union one name (`RadioTaskRecordAgeBy`), which were the duplicates with a real drift hazard
- **rework**: clean — a move per transformer, no behavior change
- **confidence**: 85%
- **where**: item 35, `asRadioHeldReminderVerdict.ts`
- **verdict**: —
